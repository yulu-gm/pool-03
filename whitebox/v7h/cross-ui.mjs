import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {data,revisions} from './revision.js'
import {circuits} from './circuits.js'
import {hides} from './shelters.js'
const levels=new Map(data.levels.flatMap(l=>l.rooms.map(([id])=>[id,l.code])))
const portals=new Map(data.edges.filter(e=>e[2]).map(([a,b,id])=>[id,[levels.get(a),levels.get(b)]]))
assert.deepEqual([...portals.keys()].sort(),[...'ABCDEFHJKLMN'])
const br=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const p=await br.newPage({viewport:{width:1220,height:880},deviceScaleFactor:.7})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))})
p.setDefaultTimeout(8000)
const click=q=>p.locator(q).first().click()
const tx=q=>p.locator(q).first().textContent()
const wait=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))
const label=(sel,value)=>p.waitForFunction(([s,v])=>document.querySelector(s)?.textContent.includes(v),[sel,value])
try{
 await p.goto(pathToFileURL(resolve('./dist/POOL-03-V7H-Whitebox.html')).href)
 await p.waitForSelector('body[data-ready]')
 await p.waitForSelector('#mall.sel, #mall[aria-pressed="true"]')
 await click('#junction')
 const grid=await p.locator('.cross-grid [data-core]').evaluateAll(list=>list.map(b=>b.dataset.core))
 assert.deepEqual(grid.sort(),[...portals.keys()].sort())
 for(const [id,expectedLevels] of portals){
   await click('.cross-grid button[data-core="'+id+'"]')
   await wait()
   assert.equal(await p.locator('#marks .pin:visible').count(),2,id)
   const h0=parseFloat(await tx('#cross-depth')),rise=parseFloat(await tx('.core-data b'))
   await p.locator('#cross-time').fill('1000')
   await wait()
   const h1=parseFloat(await tx('#cross-depth'))
   assert(Math.abs(Math.abs(h1-h0)-rise)<.02,id+': end elevation')
   for(let i=0;i<2;i++){
     await click('#cross-room')
     await wait()
     assert(!/NaN/.test(await p.locator('#paths').innerHTML()))
   }
   const targets=await p.locator('#panel [data-level]').evaluateAll(list=>list.map(el=>el.dataset.level))
   assert.deepEqual(targets,expectedLevels,id+': linked levels')
   await click('#panel [data-level]')
   await wait()
   assert.equal(await p.inputValue('#levels'),targets[0])
   await click('#panel .link[data-pair="'+id+'"]')
   await wait()
   assert.equal(await p.inputValue('#levels'),targets[1])
   assert.equal(await p.locator('#marks .selected[data-pair="'+id+'"]:visible').count(),1)
   await click('.back-section')
   assert((await tx('#panel h2')).startsWith(id))
   console.log(id,h0,h1,targets.join('↔'))
 }
 await click('#cross-play')
 await p.waitForFunction(()=>{const t=+document.querySelector('#cross-time').value;return t>0&&t<1000})
 await click('#cross-play')
 await click('#chase')
 for(const s of ['L0','M−1']){
   const {runs,scenarios}=revisions[s]
   assert.deepEqual([runs.length,circuits[s].length,hides[s].length,scenarios.length],s==='L0'?[3,4,4,3]:[6,7,7,5])
   await click('button[data-site="'+s+'"]')
   await click('[data-study="watch"]')
   assert.equal(await p.locator('#panel [data-run]').count(),runs.length)
   for(const i of runs.keys()){
     await click('[data-run="'+i+'"]')
     await click('[data-command="closest"]')
     await wait()
     assert((await tx('#clock')).includes('/'))
   }
   await click('[data-study="loops"]')
   assert.equal(await p.locator('#panel [data-ring]').count(),circuits[s].length)
   for(const [i,[name]] of circuits[s].entries()){
     await click('[data-ring="'+i+'"]')
     await label('#panel h2',name)
     await wait()
   }
   await click('[data-study="hide"]')
   for(const i of hides[s].keys()){
     await click('#paths [data-hide="'+i+'"]')
     await click('[data-command="inside"]')
     await label('#see','追兵经过')
     await click('#back')
   }
   const j=s==='L0'?2:0
   await click('button[data-hide="'+j+'"]')
   await click('button[data-usehide="'+j+'"]')
   await click('[data-pace="3.6"]')
   await label('.editresult','可以抵达')
   await click('[data-pace="4.8"]')
   await label('.editresult','被截住')
   console.log(s,await tx('.editresult'))
   await click('[data-command="clear"]')
   await click('[data-pace="3.6"]')
   await label('.editresult','被截住')
   await click('#paths [data-usehide="'+j+'"]')
   await label('.editresult','可以抵达')
   // Exercise the alternative starts and exits with a clean route, then
   // check that reversing a desk visit can be reset to the nearest side.
   await click('[data-command="clear"]')
   assert.equal(await p.locator('#panel [data-command="scenario"]').count(),scenarios.length)
   for(const [i,scenario] of scenarios.entries()){
     await click('[data-command="scenario"][data-choice="'+i+'"]')
     await label('#panel h2',scenario.title)
     assert.match(await tx('.editresult'),/可以抵达|被截住/)
   }
   await click('[data-command="scenario"][data-choice="0"]')
   const desk=hides[s].findIndex(h=>h.kind==='desk')
   await click('button[data-usehide="'+desk+'"]')
   const normal=await tx('.crossing b')
   assert.match(normal,/就近/)
   await click('[data-command="reverse"][data-step="0"]')
   const reversed=await tx('.crossing b')
   assert.notEqual(reversed.slice(0,4),normal.slice(0,4))
   await click('[data-command="automatic"][data-step="0"]')
   assert.equal(await tx('.crossing b'),normal)
 }
 for(const w of [360,390,834,1024]){
   await p.setViewportSize({width:w,height:860})
   for(const q of ['#case','#junction','#chase']){
     await click(q);await wait()
     assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+w+' '+q)
   }
 }
 assert.deepEqual(errors,[])
 console.log('12 sections, 11 hide details, 8 free-route scenarios, desk reversals, 9 preset chases, 11 loops and responsive layouts passed.')
}finally{await br.close()}
