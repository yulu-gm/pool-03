// Use only the controls available to a player in the extracted package.
// Each link owns a fresh, offline browser context, with no QA flag.
import assert from 'node:assert/strict'
import { mkdir,readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { executablePath } from '../browser.mjs'

const dir=resolve(process.env.REVIEW_DIR||'dist/v7-m2-review')
const out=process.env.OUT||'bake/tmp/v7-mall/entries'
const gallery=pathToFileURL(resolve(dir,'index.html')).href
const game=pathToFileURL(resolve(dir,'../POOL-03-V7-M2.html')).href
await mkdir(out,{recursive:true})
const browser=await chromium.launch({executablePath,headless:true,args:['--enable-webgl','--mute-audio']})
const errors=[]
async function open(){
  const page=await browser.newPage({viewport:{width:1280,height:960},offline:true})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  const mode=value=>page.waitForFunction(v=>document.body.dataset.mode===v,value,{timeout:75000})
  const sign=(id,hasText)=>page.locator('#'+id).filter({hasText}).waitFor({state:'visible',timeout:15000})
  async function ready(){
    await mode('ready')
    assert(await page.evaluate(()=>!('__v7' in window)&&!navigator.onLine&&document.body.dataset.view==='tape'))
  }
  // The DV counter advances only in live play. Avoid relying on wall
  // time while the driver is preparing the first frame after a crossing.
  async function walk(key,seconds,run=false){
    if(run)await page.keyboard.down('Shift')
    await page.keyboard.down(key)
    await page.waitForFunction(n=>Number(document.getElementById('time').textContent.split(':').at(-1))>=n,seconds)
    await page.keyboard.up(key)
    if(run)await page.keyboard.up('Shift')
  }
  return {page,mode,sign,ready,walk}
}
async function visit(entry){
  const {page,mode,sign,ready,walk}=await open()
  async function pause(at){
    await page.keyboard.press('Escape')
    await mode('paused')
    const location=await page.locator('#location').textContent()
    assert(location.startsWith(at),entry+' ended at '+location)
    assert.equal(await page.evaluate(()=>localStorage.getItem('pool03.v7.slot1')),null)
    console.log(entry,location)
  }
  const proof=entry==='samples'
  await page.goto(gallery+(proof?'#samples/tape':''))
  if(entry==='balcony')await page.locator('#route').click()
  await page.locator(proof?'#play':'footer a[href$="='+entry+'"]').click()
  await page.waitForURL(game+(proof?'?scene=samples&view=tape':'?entry='+entry))
  await ready()
  await page.locator('#start').click()
  await mode('live')
  if(proof){
    // Follow the public image link, not a forced QA pose. The label
    // changes with pitch at the table, and with yaw once underneath.
    const turn=async(key,label)=>{
      await page.keyboard.down(key)
      try {await sign('action',label)} finally {await page.keyboard.up(key)}
    }
    const use=async()=>{
      await page.keyboard.press('e')
      await page.locator('#action').waitFor({state:'hidden'})
    }
    const crawl='钻进影楼选片台下'
    await sign('action','翻看试拍样片')
    await use()
    await sign('message','售票窗里')
    await sign('action','翻看试拍样片')
    await turn('ArrowDown',crawl)
    await turn('ArrowUp','翻看试拍样片')
    await turn('ArrowUp',crawl)
    await use()
    await sign('action','从另一侧钻出')
    await page.locator('#finder').screenshot({path:resolve(out,'samples-inside.jpg'),quality:95})
    await use()
    await turn('ArrowLeft',crawl)
    await use()
    await sign('action','从另一侧钻出')
    await turn('ArrowLeft','原路退回')
    await use()
    await turn('ArrowRight',crawl)
    console.log('Photo carrier, crawl through, look back and retreat via the same entrance')
  }else if(entry==='cinema'){
    await sign('action','放映试片')
    await page.keyboard.press('e')
    await sign('message','楼下西门')
  }else if(entry==='night'){
    await page.keyboard.down('w')
    await sign('action','推开夜班背门')
    await page.keyboard.up('w')
    await page.keyboard.press('e')
    await sign('message','背门不见了')
    await page.waitForFunction(()=>!document.getElementById('cut').classList.contains('rift'))
  }else if(entry==='ramp')await walk('w',3,true)
  else await walk('w',1)
  await page.locator('#finder').screenshot({path:resolve(out,entry+'.jpg'),quality:95})
  await pause({cinema:'M2　潮汐影院',balcony:'M2　临空商廊',ramp:'M1　',night:'M−1　分拣间',samples:'M2　婚纱影楼'}[entry])
  if(entry==='ramp'){
    await page.locator('#continue').click()
    await mode('live')
    await walk('s',6,true)
    await pause('B−2　东侧卸货道')
  }
  await page.close()
}

// Resume a normal slot without entry parameters, game hooks or a simulated clock.
async function ordinary(pose,mall={}){
  const {page,mode,sign,ready,walk}=await open()
  const areas={main:{paper:1,check:2},mall},key='pool03.v7.slot1'
  const seed=JSON.stringify({version:1,pose,flags:{power:1,view:1},areas,visited:['L0.desk']})
  const read=()=>page.evaluate(k=>localStorage.getItem(k),key)
  const setup=await page.addInitScript(([k,v])=>localStorage.setItem(k,v),[key,seed])
  await page.goto(game)
  await setup.dispose() // Reload must read the player's save, never seed it again.
  async function start(expected){
    await ready()
    assert.equal(page.url(),game)
    assert.equal(await read(),expected)
    await sign('start','继续拍摄')
    await page.locator('#start').click()
    await mode('live')
  }
  async function save(at,allowed){
    await page.keyboard.press('Escape')
    await mode('paused')
    await page.waitForFunction(()=>!document.pointerLockElement)
    await sign('location',at)
    if(!allowed)assert.equal(await read(),seed,at+' pause replaced the last safe slot')
    await page.locator('#save').click()
    await sign('save',allowed?'已保存':'此时无法存档')
    return read()
  }
  await start(seed)
  return {page,mode,sign,walk,areas,seed,start,save}
}
// Standing still at the recorded seat keeps the chase unarmed.
async function cinemaCheckpoint(){
  const records=JSON.parse(await readFile(resolve(dir,'capture.json'),'utf8'))
  const {pose}=records.find(r=>r.file==='cinema-tape.jpg')
  const {page,mode,sign,areas,seed,start,save}=await ordinary(pose)
  const cinema='M2　潮汐影院'
  await sign('action','放映试片')
  await page.keyboard.press('e')
  // The return call follows the third bell, before the first tail leader.
  await sign('message','楼下西门')
  assert.equal(await save(cinema,false),seed,'Interrupted premiere replaced the last safe slot')
  await page.locator('#continue').click()
  await mode('live')
  await sign('action','重放第三声铃')
  const first=await save(cinema,true)
  await page.reload()
  await start(first)
  await sign('action','重放第三声铃')
  await page.keyboard.press('x')
  await sign('message','早动了半拍')
  await sign('action','重放第三声铃')
  const repeat=await save(cinema,true)
  for(const [raw,replay] of [[first,undefined],[repeat,1]]){
    const slot=JSON.parse(raw)
    assert.deepEqual(slot.areas.main,areas.main)
    assert(slot.visited.includes('L0.desk') && slot.visited.includes('M2.film'))
    assert.deepEqual([slot.flags.film,slot.areas.mall.projection,slot.areas.mall.replay],[1,1,replay])
  }
  await page.close()
  console.log('Ordinary cinema save protected during projection, persisted at tail, reloaded and replayed with main progress intact')
}
async function rampCheckpoint(){
  // One metre inside M1, facing west along the centre line of J.
  const pose={floor:'M1',x:-55.2,y:0,z:5.95,yaw:Math.PI/2,pitch:0}
  const {page,mode,walk,areas,seed,start,save}=await ordinary(pose,{prints:1})
  async function crossJ(){
    await walk('w',2)
    assert.equal(await save('B−2　东侧卸货道 · 接口白模',false),seed,'Manual ramp save replaced M1')
  }
  await crossJ()
  await page.reload() // pagehide must also leave the original M1 slot untouched.
  await start(seed)
  await crossJ()
  await page.locator('#continue').click()
  await mode('live')
  await walk('s',5)
  const slot=JSON.parse(await save('M1',true))
  assert.equal(slot.pose.floor,'M1')
  assert(slot.pose.x>pose.x+1 && slot.pose.x< -40.95 && Math.abs(slot.pose.z-pose.z)<.05)
  assert.deepEqual(slot.areas,areas)
  assert(slot.visited.includes('L0.desk') && slot.visited.includes('B−2.ramp'))
  await page.close()
  console.log('J protected the ordinary slot on ramp pause, manual save and reload, then saved a new M1 position with both wings intact')
}
try{
  for(const entry of ['cinema','balcony','night','ramp','samples'])await visit(entry)
  assert.deepEqual(errors,[])
  console.log('Four offline entries and a gallery scene, keyboard input, no network requests or writes to the normal slot')
  await cinemaCheckpoint()
  await rampCheckpoint()
  assert.deepEqual(errors,[])
}finally{await browser.close()}
