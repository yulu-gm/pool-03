// Interrupt the 08 → linen transfer while its first bitmap is pending.
// Real keyboard/menu and local file save path, no QA stepping or server.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
import {launch,local,errors} from '../browser.mjs'
import {modules} from '../import.mjs'
import {landingRecords} from './transfer-shots.mjs'

const {frame,links,saveKey,locations}=await modules(`
  export {frame,links} from './src/v7/shared/world'
  export {saveKey} from './src/v7/shared/registry'
  export {locations} from './src/v7/main/case'`)
const {atDoor}=landingRecords(links)
const [u,v,z]=locations.waterdoor
const start={...atDoor,crouched:false,floor:'P−1',visited:[...atDoor.visited,'abyss'],
  pose:frame('P−1').pose({x:u-1.32,y:0,z,yaw:-Math.PI/2,pitch:Math.atan2(v-1.58,1.32)})}
const file=local(process.env.V7_HTML||'dist/POOL-03-V7.html')
const low=process.argv.includes('--low'),images=process.argv.includes('--images')
const out=process.env.V7_TEST_DIR||'checks/v7/portal-pause'+(low?'-low':'')
if(images)mkdirSync(out,{recursive:true})

function hold({saveKey,start,low}){
  Object.defineProperty(navigator,'platform',{get:()=> 'Win32'})
  Object.defineProperty(navigator,'deviceMemory',{get:()=>low?4:8})
  if(!localStorage.getItem(saveKey))localStorage.setItem(saveKey,JSON.stringify(start))
  const decode=window.createImageBitmap
  window.createImageBitmap=async function(...args){
    const img=await decode.apply(this,args)
    if(window.armed&&img.width>=1024){
      window.armed=false
      await new Promise(resolve=>window.releaseBitmap=resolve)
    }
    return img
  }
}

const browser=await launch()
try{
 for(const how of ['settings','journal','loss']){
   const page=await browser.newPage({viewport:{width:920,height:690},offline:true,acceptDownloads:true})
   const faults=errors(page)
   page.on('request',r=>{if(/^https?:/.test(r.url()))faults.push(r.url())})
   await page.addInitScript(hold,{saveKey,start,low})
   const ready=()=>page.waitForSelector('body[data-ready="1"]',{timeout:40000})
   const shot=async name=>{if(images)await page.screenshot({path:out+'/'+how+'-'+name+'.jpg',quality:86})}
   const stored=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),saveKey)
   await page.goto(file)
   await ready()
   assert(!await page.evaluate(()=>window.poolQA))
   await page.click('#play')
   await page.waitForSelector('#hint:visible')
   await page.evaluate(()=>window.armed=true)
   await page.keyboard.down('e')
   await page.waitForFunction(()=>!!window.releaseBitmap)
   await page.keyboard.up('e')
   if(how==='loss'){
     await page.evaluate(()=>{
       const c=document.getElementById('screen'),ext=c.getContext('webgl2').getExtension('WEBGL_lose_context')
       c.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),150),{once:true})
       ext.loseContext()
     })
     await page.waitForSelector('#menu:visible')
   }else await page.keyboard.press(how==='settings'?'p':'j')
   assert(await page.isVisible('#splice'))
   assert.equal((await stored()).floor,start.floor)
   if(how==='settings'){
     await page.click('#settings')
     assert(await page.isDisabled('#import'))
     assert.match(await page.textContent('#saved'),/过场/)
   }
   await shot('pending')
   const focus=()=>page.evaluate(()=>document.activeElement.id)
   const before=await focus()
   await page.evaluate(()=>window.releaseBitmap())
   await page.waitForFunction(()=>document.getElementById('splice').hidden,null,{timeout:18000})
   assert.equal(await focus(),before)
   const saved=await stored()
   assert.equal(saved.floor,'H+2')
   assert(saved.visited.includes('linen'))
   for(const key in start.flags)assert.equal(saved.flags[key],start.flags[key])
   assert.match(await page.textContent('#intro'),/布草间/)
   await shot('complete')
   if(how==='settings'){
     assert(await page.isVisible('#keys')&&await page.isEnabled('#import'))
     assert.doesNotMatch(await page.textContent('#saved'),/过场/)
     const [download]=await Promise.all([page.waitForEvent('download'),page.click('#export')])
     assert.deepEqual(JSON.parse(readFileSync(await download.path(),'utf8')),saved)
     await page.setInputFiles('#file',{name:'entry.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(start))})
     await page.waitForSelector('#importSheet:visible')
     assert.match(await page.textContent('#stamp'),/深潜大厅/)
     assert.deepEqual(await stored(),saved)
     await shot('preview')
     await page.click('#keep')
     assert(await page.isVisible('#keys'))
     await page.click('#close')
   }else if(how==='journal'){
     assert(await page.isVisible('#record'))
     assert((await page.textContent('#intro')).includes(await page.textContent('#objective')))
     await page.keyboard.press('j')
     await page.waitForSelector('#osd:visible')
     await page.keyboard.press('p')
   }
   assert(await page.isVisible('#menu'))
   await shot('menu')
   await page.reload()
   await ready()
   assert.match(await page.textContent('#intro'),/布草间/)
   assert.deepEqual((await stored()).pose,saved.pose)
   assert.deepEqual(faults,[])
   console.log('PASS',how,saved.floor,saved.elapsed,await page.textContent('#intro'))
   await page.close()
 }
}finally{await browser.close()}
