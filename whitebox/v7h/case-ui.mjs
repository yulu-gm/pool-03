import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {initial,advance,choices,levelOf} from './caseflow.js'
const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const p=await b.newPage({viewport:{width:1370,height:840},reducedMotion:'reduce',deviceScaleFactor:.74})
const errors=[],noPins=[]
p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url())})
p.setDefaultTimeout(25000)
// Advance the in-browser animation clock at 80 or 180 ms per frame during the
// playable sections. Input, rendering and collision logic are unchanged.
await p.addInitScript(()=>{
 const request=requestAnimationFrame.bind(window)
 let time=0,last=-1
 window.requestAnimationFrame=cb=>request(t=>{
    if(last!==t){time=Math.max(t,time+(document.getElementById('view')?.classList.contains('live')?80:180));last=t}
    cb(time)
 })
})
const wait=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))
const click=async sel=>{await p.locator(sel).first().click();await wait()}
let s=initial()
async function play(key,idx,pin=false){
 const a=choices(s)
 assert.ok(a.find(q=>q.key===key),s.at+' '+key)
 const expected=a.map(q=>q.key)
 const got=await p.locator('#panel .decisions [data-take]').evaluateAll(list=>list.map(q=>q.dataset.take))
 assert.deepEqual(got,expected)
 const pins=await p.locator('#marks .decision:visible').evaluateAll(list=>list.map(q=>q.dataset.take))
 if(pins.length!==got.length)noPins.push([s.at,got.filter(k=>!pins.includes(k))])
 await click((pin?'#marks':'#panel')+' [data-take="'+key+'"]')
 const clip=cmd=>'#panel [data-clip="'+cmd+'"]',move=cmd=>'#panel [data-move="'+cmd+'"]'
 if(key==='deep')await click(clip('return'))
 if(key==='waterdoor'){
    assert.equal(await p.locator(clip('enterTide')).count(),0)
    await click(clip('lamp'))
    if(process.env.CAPTURE)await p.screenshot({path:'qa-water.png'})
    await click(clip('enterTide'))
 }
 if(key==='dispatch'||key==='waterdoor'){
    await click(clip('run'))
    await p.waitForFunction(()=>document.querySelector('#panel [data-clip=return]')?.textContent.includes('继续调查'))
    assert.equal(await p.innerText('#filmHUD').then(s=>s.endsWith('02')),true)
    if(key==='waterdoor'){
       await p.waitForSelector(clip('behind'))
       assert.equal(await p.innerText('#doorStage'),'抵达对侧')
       await click(clip('behind'))
       assert.equal(await p.innerText('#doorStage'),'身后只剩墙')
    }
    await click(clip('return'))
 }
 if(key==='garage'&&!s.visited.includes('pipe')||key==='repair'){
    if(key==='garage'){
      await click(clip('4'))
      await click(clip('pursue'))
      await click(move('fuse'))
      await p.waitForSelector(move('copy'))
      await click(move('bell'))
      await p.locator(move('copy')).evaluate(b=>b.click())
      await p.locator(move('exit')).evaluate(b=>b.click())
    }else{
      await click(move('mains'))
      await p.locator(move('deck')).evaluate(b=>b.click())
      await p.waitForSelector(move('hatch')+', '+move('retry')+'.go')
      await p.locator(move('bell')).evaluate(b=>b.click())
      await p.locator(move('hatch')).evaluate(b=>b.click())
    }
    await p.waitForSelector(move('continue')+', '+move('retry')+'.go')
    console.log('result',await p.innerText('#risk'),await p.innerText('#clock'),await p.innerText('#update'))
    await click(move('continue'))
 }
 s=advance(s,key)
 assert.equal(await p.inputValue('#levels'),levelOf[s.at])
 assert.equal(await p.innerText('#panel p:first-of-type').then(v=>v.replaceAll(' ','').trim()),s.text.replaceAll(' ','').trim())
 assert(!/NaN|undefined/.test(await p.innerHTML('#paths')))
 if(process.env.CAPTURE&&['power','returnN','call','roller','north','mirror','badge','finish'].includes(key))await p.screenshot({path:'qa-'+key+'.png'})
}
try{
 await p.goto(pathToFileURL(resolve('./dist/POOL-03-V7H-Whitebox.html')).href)
 await p.waitForSelector('body[data-ready]')
 await click('#junction')
 assert.equal(await p.locator('#marks .pin:visible').count(),3)
 for(const [v,y] of [[0,-11.65],[600,0],[1000,4.3]]){
   await p.locator('#cross-time').fill(''+v);await wait()
   assert.equal(parseFloat(await p.innerText('#cross-depth')),y)
 }
 await click('#case')
 await play('fold');await click('#panel [data-take="undo"]');s=initial()
 let seq=[],seen=new Set(['L0'])
 for(let i=0;i<45&&!s.flags.done;i++){
  const key=choices(s)[0].key
  await play(key,i,i===0||key==='north')
  if(key==='shadow'||key==='roller'){
    assert(await p.locator('#view.nocturne').count())
    await click('#stack');await click('#case')
    assert(await p.locator('#view.nocturne').count())
  }
  if(key==='repair'){await click('#panel [data-live]');await click('#case')}
  seen.add(levelOf[s.at]);seq.push(key)
 }
 assert.equal(seen.size,9)
 assert(s.flags.done)
 console.log('Walked',seq.join(' → '),'\nMissing markers',noPins)
 await click('[data-take="restart"]');s=initial()
 for(const width of [320,375,390,535,645,705,800,870,950,1020,1160,1280,390]){
   await p.setViewportSize({width,height:840});await wait()
   const over=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
   assert(!over,'overflow '+width+' '+over)
 }
 for(const key of 'shadow miss garage power up north hotel mirror pool00 master badge desk05 backF paper hotel finish'.split(' '))await play(key,0)
 assert(s.flags.done&&!s.flags.night&&!s.flags.tape)
 console.log('Mobile recovery finished. Missing markers',noPins)
 await click('[data-take="restart"]');s=initial()
 for(const key of 'garage power up pool drain deep waterdoor mirror pool00'.split(' '))await play(key,0)
 assert.equal(s.at,'clock')
 console.log('Alternate high water route reached 00.')
 await click('#chase')
 for(const f of ['L0','M−1']){
   await click('[data-site="'+f+'"]')
   await click('[data-study="watch"]')
   await click('[data-study="edit"]')
   assert.equal(await p.locator('[data-command="scenario"].on').getAttribute('data-choice'),'2')
   const result=await p.innerText('.editresult')
   if(f==='L0')assert.match(result,/出口转身时/)
   console.log(f,result)
 }
 assert.deepEqual(errors,[])
}finally{if(errors.length)console.log(errors);await b.close()}
