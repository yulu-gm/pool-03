// User-facing sessions only. No QA hooks, pose injection or persistent profile.
// POOL03_V7_URL accepts a local file path, file URL or development server URL.
// --autosave waits for a real periodic checkpoint before the first pause.
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'

const source=process.env.POOL03_V7_URL || 'http://127.0.0.1:5177/v7.html'
const base=/^(?:https?|file):/i.test(source)?new URL(source):pathToFileURL(source)
base.search=base.hash=''
const browser=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']})
const key='pool03.v7.slot1', faults=[]
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const read=page=>page.evaluate(k=>localStorage.getItem(k),key)
const mode=(page,m)=>page.waitForFunction(v=>document.body.dataset.mode===v,m,{timeout:7000})
async function open(touch=false){
  const context=await browser.newContext({
    viewport:touch?{width:800,height:490}:{width:1024,height:768},deviceScaleFactor:1,
    hasTouch:touch,isMobile:touch,offline:base.protocol==='file:',
  })
  if(base.protocol!=='file:')await context.route('**/@vite/client',r=>r.fulfill({contentType:'text/javascript',body:''}))
  const page=await context.newPage()
  page.on('pageerror',e=>faults.push(e.message.slice(0,320)))
  page.on('console',m=>{
    if(m.type()==='error'||/WebGL: (INVALID_|OUT_OF_MEMORY)/.test(m.text()))faults.push(m.text().slice(0,320))
  })
  return page
}
async function visit(page,night=false){
  const url=new URL(base)
  if(night)url.searchParams.set('entry','night')
  await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:60000})
  await page.waitForFunction(()=>document.body.dataset.mode==='ready'||!document.querySelector('#retry')?.hidden,
    undefined,{timeout:90000})
  assert.equal(await page.locator('body').getAttribute('data-mode'),'ready',await page.locator('#phase').textContent())
  assert(await page.evaluate(()=>!('__v7' in window)))
  assert.equal(await page.locator('body').getAttribute('data-view'),'tape')
  assert(await page.locator('#overlay').isVisible())
  return page.locator('#start').textContent()
}
async function begin(page,button='#start',touch=false){
  const control=page.locator(button)
  if(touch)await control.tap()
  else await control.click()
  await mode(page,'live')
}
async function pause(page){
  await page.keyboard.press('Escape')
  await mode(page,'paused')
  await page.waitForFunction(()=>!document.pointerLockElement)
}
async function hold(page,code,ms){
  await page.keyboard.down(code)
  await page.waitForTimeout(ms)
  await page.keyboard.up(code)
}
async function switchView(page,name){
  await page.keyboard.press('v')
  assert.equal(await page.locator('body').getAttribute('data-view'),name)
  assert.equal(await page.locator('#overlay').isVisible(),name==='tape')
}
async function centre(page){
  // The lamp has no HUD icon. Sample the actual floor in the clean view,
  // after the game draws and before the framebuffer is discarded.
  return page.evaluate(async()=>{
    const gl=document.querySelector('#view').getContext('webgl2')
    const w=64,d=new Uint8Array(w*w*4)
    let sum=0
    for(let i=0;i<4;i++){
      await new Promise(requestAnimationFrame)
      gl.readPixels((gl.drawingBufferWidth-w)/2,(gl.drawingBufferHeight-w)/2,w,w,gl.RGBA,gl.UNSIGNED_BYTE,d)
      for(let j=1;j<d.length;j+=4)sum+=d[j]
    }
    if(gl.getError())throw Error('Could not sample the viewfinder')
    return Math.round(sum/(w*w*4))
  })
}
async function desktop(){
  const page=await open()
  assert.equal(await visit(page),'点击进入')
  assert.equal(await read(page),null)
  await begin(page)
  if(process.argv.includes('--autosave')){
    await page.waitForFunction(k=>localStorage.getItem(k)!==null,key,{timeout:35000})
    assert.equal(await page.locator('body').getAttribute('data-mode'),'live')
    console.log('Periodic save at',await page.locator('#time').textContent())
  }else await page.waitForTimeout(130)
  await pause(page)
  const initial=JSON.parse(await read(page))
  assert.equal(initial.pose.floor,'M1')
  assert.equal(initial.flags.power,1)
  assert(initial.visited.includes('M1.foam'))
  await begin(page,'#continue')
  await hold(page,'w',450)
  await hold(page,'ArrowRight',190)
  await switchView(page,'clean')
  await hold(page,'ArrowDown',1150)
  await page.waitForTimeout(450)
  const dim=await centre(page)
  await page.keyboard.press('f')
  await page.waitForTimeout(230)
  const lit=await centre(page)
  await page.keyboard.press('f')
  await page.waitForTimeout(420)
  const off=await centre(page)
  console.log('F, mean green code at centre',dim,lit,off)
  assert(dim>0 && off>0 && lit>Math.max(dim,off)+4,'Lamp did not illuminate the floor')
  await switchView(page,'clay')
  await switchView(page,'tape')
  await pause(page)
  const snapshot=await read(page), saved=JSON.parse(snapshot)
  assert(distance(initial.pose,saved.pose)>.3,'W did not advance')
  assert(initial.pose.yaw-saved.pose.yaw>.1 && saved.pose.pitch<-.9)
  const stopped=await page.locator('#time').textContent()
  await hold(page,'w',1110)
  assert.equal(await page.locator('#time').textContent(),stopped)
  await page.locator('#save').click()
  assert.equal(await page.locator('#save').textContent(),'已保存')
  assert.equal(await read(page),snapshot,'Paused time or movement changed the save')
  assert.equal(await visit(page),'继续拍摄')
  await begin(page)
  await page.waitForTimeout(160)
  await pause(page)
  assert.deepEqual(JSON.parse(await read(page)),saved,'Continue changed the slot')
  await visit(page,true)
  await begin(page)
  await page.waitForTimeout(130)
  await pause(page)
  assert.match(await page.locator('#location').textContent(),/L0.*夜班/)
  await page.locator('#save').click()
  assert.match(await page.locator('#save').textContent(),/不写入存档/)
  assert.equal(await read(page),snapshot)
  assert.equal(await visit(page),'继续拍摄')
  assert.equal(await read(page),snapshot,'Night session updated the normal save on pagehide')
  console.log('Pause, manual save, resume, V and isolated night entry passed')
  // Only the night page is allowed to navigate away without checkpointing.
  // Corrupt the private test slot there and verify recovery in a fresh load.
  for(const bad of ['{"version":1,',JSON.stringify({...saved,pose:{...saved.pose,x:9000,z:9000}})]){
    await visit(page,true)
    await page.evaluate(([k,v])=>localStorage.setItem(k,v),[key,bad])
    await visit(page)
    await begin(page)
    await page.waitForTimeout(120)
    await pause(page)
    const restored=JSON.parse(await read(page))
    assert.deepEqual(restored.pose,initial.pose,'Invalid save did not return to a safe opening')
    assert.equal(restored.version,1)
  }
  console.log('Truncated JSON and out-of-bounds pose recovered')
  await page.context().close()
  return initial.pose
}
async function touchscreen(origin){
  const page=await open(true)
  await visit(page)
  assert.equal(await read(page),null)
  assert(await page.evaluate(()=>matchMedia('(pointer: coarse)').matches))
  await begin(page,'#start',true)
  const box=await page.locator('#view').boundingBox()
  const cdp=await page.context().newCDPSession(page)
  const point=(id,u,v)=>({id,x:box.x+box.width*u,y:box.y+box.height*v})
  const gesture=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  const left=point(1,.23,.47)
  await gesture('touchStart',point(1,.23,.62))
  await gesture('touchMove',left)
  await page.waitForTimeout(250)
  await gesture('touchStart',left,point(2,.63,.43))
  await gesture('touchMove',left,point(2,.79,.53))
  await page.waitForTimeout(340)
  await gesture('touchEnd')
  await page.waitForTimeout(290)
  await page.locator('#hold').tap()
  await mode(page,'paused')
  await page.locator('#lamp').tap()
  assert.equal(await page.locator('#lamp span').textContent(),'开')
  await page.locator('#picture').tap()
  assert.equal(await page.locator('body').getAttribute('data-view'),'clean')
  await page.setViewportSize({width:375,height:812})
  await page.waitForTimeout(150)
  const fits=await page.locator('#pause').evaluate(p=>p.scrollHeight<=p.clientHeight+1)
  assert(fits,'Portrait touch pause controls clipped')
  await begin(page,'#continue',true)
  await page.locator('#hold').tap()
  await mode(page,'paused')
  await begin(page,'#continue',true)
  // Leaving the page exercises the actual background checkpoint.
  await visit(page,true)
  const {pose}=JSON.parse(await read(page))
  console.log('Simultaneous touch travel (m), yaw and pitch deltas',
    distance(origin,pose).toFixed(3),(pose.yaw-origin.yaw).toFixed(3),(pose.pitch-origin.pitch).toFixed(3))
  assert(distance(origin,pose)>.4)
  assert(origin.yaw-pose.yaw>.15 && origin.pitch-pose.pitch>.06)
  await page.context().close()
}
try {
  console.log('Edge',browser.version(),base.href)
  await touchscreen(await desktop())
  assert.deepEqual(faults,[])
} finally {
  if(faults.length)console.error(faults)
  await browser.close()
}
