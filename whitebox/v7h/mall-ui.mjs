import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
 const [w,h,name,...extra]=process.argv.slice(2)
 const p=await b.newPage({viewport:{width:+w||1360,height:+h||836},reducedMotion:'reduce'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(r.url().startsWith('http'))errors.push('remote '+r.url().slice(0,90))})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,145))})
 p.setDefaultTimeout(5500)
 const frame=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
 const click=async s=>{await p.locator(s).first().click();await frame()}
 const test=async()=>{
    await frame()
    assert.deepEqual(errors,[])
    assert(!await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1||/NaN|undefined/.test(document.getElementById('paths').innerHTML+document.getElementById('panel').innerHTML)),await p.innerText('#title'))
 }
 await p.goto(pathToFileURL(resolve('./dist/POOL-03-V7H-Whitebox.html')).href+'#'+(name||''))
 assert.deepEqual(errors,[])
 await p.waitForSelector('body[data-ready]')
 await frame()
 if(name){
   for(const action of extra)await click(action)
   await p.waitForTimeout(280)
   console.log((await p.screenshot({type:'jpeg',quality:84})).toString('base64'))
 }else{
   for(const [i,key] of ['M1','M2','M−1'].entries()){
     await click('#mall')
     await click('[data-mall="'+key+'"]')
     await test()
     for(let k=0;k<2;k++){
        await click('[data-detail="'+k+'"]');await test()
        if(key==='M2'&&k===0)for(const option of ['audience','dvMask']){
          const selector='[data-cinema="'+option+'"]'
          await click(selector);await test()
          assert.equal(await p.getAttribute(selector,'aria-pressed'),'true')
        }
        await click('#back')
     }
     for(let k=0;k<3;k++){
        await click('[data-tour="'+k+'"]');await test()
        await click('#tourPlay');await p.waitForTimeout(400)
        assert(+(await p.inputValue('#tourProgress'))>0)
        await p.locator('#tourProgress').fill('0.55');await test()
     }
     await click('[data-practice="loops"]')
     const sites=[4,4,7][i],loops=[11,6,7][i],runs=[3,2,6][i]
     assert.equal(await p.locator('[data-ring]').count(),loops)
     for(let k=0;k<loops;k++){await click('[data-ring="'+k+'"]');await test()}
     await click('[data-study="watch"]')
     assert.equal(await p.locator('[data-run]').count(),runs)
     for(let k=0;k<runs;k++){await click('[data-run="'+k+'"]');await test();await click('[data-command="closest"]');await test()}
     for(let k=0;k<sites;k++){
       await click('[data-study="hide"]')
       await click('#panel [data-hide="'+k+'"]')
       await click('[data-command="inside"]')
       await test()
       await click('#panel [data-usehide="'+k+'"]')
       await test()
       assert(!/过不去|被挡住|走不通/.test(await p.innerText('.editresult')))
       await click('[data-command=clear]')
     }
     await click('[data-study="edit"]')
     for(const item of await p.locator('[data-command=scenario]').all()){await item.click();await test()}
     console.log(key,'walks, loops, pursuit, hide and detour passed')
   }
   await click('#mall')
   await click('[data-assembly=mall]')
   await test()
   await click('[data-space="0"]')
   await test()
   for(const tag of ['K','L','M','N']){
     await click('#junction');await click('[data-core="'+tag+'"]');await test()
   }
   for(const width of [1280,1060,921,770,681,661,610,390,320]){
     await p.setViewportSize({width,height:850})
     await click('#mall');await test()
     await click('[data-mall=M2]');await test()
     await click('[data-mall="M−1"]');await test()
   }
   await click('[data-live="M−1"]');await click('[data-move=annex]');await test()
   assert(await p.locator('[data-move=feed]').count())
   console.log('assembly, KLMN, mobile, annex OK')
 }
}finally{await b.close()}
