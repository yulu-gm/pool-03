// User-facing sessions only. No QA hooks or persistent browser profile.
// POOL03_V7_URL accepts a local file path, file URL or development server URL.
// --autosave waits for a real periodic checkpoint before the first pause.
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { views } from '../../src/v7/mall/views.ts'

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
async function visit(page,entry,reset=false){
  const url=new URL(base)
  if(entry)url.searchParams.set('entry',entry)
  if(reset)url.searchParams.set('new','1')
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
async function recoverFailure(page){
  const before=await read(page),count=faults.length
  await begin(page,'#continue')
  await hold(page,'ArrowLeft',180)
  await page.evaluate(()=>{
    const gl=document.querySelector('#view').getContext('webgl2')
    const draw=gl.drawElements
    gl.drawElements=function(){
      gl.drawElements=draw
      throw Error('V7 interrupted draw')
    }
  })
  const retry=page.locator('#retry')
  await retry.waitFor({state:'visible',timeout:7000})
  await page.waitForFunction(()=>!document.pointerLockElement,null,{timeout:7000})
  await page.keyboard.press('Escape')
  await page.keyboard.press('Enter')
  assert.equal(await page.locator('body').getAttribute('data-mode'),'loading')
  assert.equal(await page.locator('#phase').textContent(),'V7 interrupted draw')
  assert.equal(faults.length,count+1)
  assert.match(faults.pop(),/V7 interrupted draw/)
  assert.equal(await read(page),before,'Interrupted frame changed the checkpoint')
  const url=new URL(base)
  url.searchParams.set('compat','1')
  assert.equal(await retry.getAttribute('href'),url.href)
  await Promise.all([page.waitForURL(url.href),retry.click()])
  await page.waitForFunction(()=>document.body.dataset.mode==='ready',null,{timeout:90000})
  assert.equal(await page.locator('#start').textContent(),'继续拍摄')
  assert.equal(await read(page),before,'Retry changed the checkpoint')
  console.log('Fatal draw released input, protected the save and reopened in compatibility mode')
}
// A completed link can still be invalid. Break the final DV pass only,
// after visiting with a valid save. A black frame under the REC overlay
// must not be mistaken for a completed warm-up.
async function retryShader(page){
  const previous=await read(page),count=faults.length
  await page.addInitScript(()=>{
    if(new URL(location.href).searchParams.has('compat'))return
    const gl=WebGL2RenderingContext.prototype,source=gl.shaderSource
    gl.shaderSource=function(shader,text){
      if(this.canvas.id==='view'&&/uniform\s+sampler2D\s+sensor\s*,\s*otherField\s*,\s*tAuto\s*;/.test(text)){
        text+='\n#error V7_TEST_DV_FAILURE\n'
        gl.shaderSource=source
      }
      source.call(this,shader,text)
    }
  })
  await page.goto(base.href,{waitUntil:'domcontentloaded',timeout:60000})
  await page.waitForFunction(()=>document.body.dataset.mode==='ready'||!document.querySelector('#retry').hidden,
    undefined,{timeout:90000})
  assert.equal(await page.locator('body').getAttribute('data-mode'),'loading')
  assert.match(await page.locator('#phase').textContent(),/着色器/)
  assert(!await page.locator('#start').isVisible())
  assert.equal(faults.length,count+1)
  assert.match(faults.pop(),/着色器/)
  assert.equal(await read(page),previous)
  await page.locator('#retry').click()
  await page.waitForSelector('body[data-mode=ready]',{timeout:90000})
  assert.equal(new URL(page.url()).searchParams.get('compat'),'1')
  assert.equal(await read(page),previous)
  await begin(page)
  assert(await centre(page)>12,'Blank DV after retry')
  await pause(page)
  console.log('Broken DV link rejected before play, save retained and compatibility retry rendered')
}
async function retryAfterLoss(page,previous){
  // Starting over only authorizes the next safe checkpoint. Lose the
  // device before a pause or an autosave. The link now has the very same
  // URL, including the fragment, so a hash navigation cannot rescue it.
  const target=new URL('?compat=1&view=clean#start',base)
  const reset=new URL(target)
  reset.searchParams.set('new','1')
  await page.goto(reset.href,{waitUntil:'domcontentloaded'})
  await page.waitForSelector('body[data-mode=ready]',{timeout:90000})
  assert.equal(await page.locator('#start').textContent(),'重新开始')
  await page.keyboard.press('Enter')
  await mode(page,'live')
  assert.equal(page.url(),target.href)
  assert.equal(await read(page),previous)
  const initial=await page.evaluate(()=>{
    const gl=document.getElementById('view').getContext('webgl2')
    gl.getExtension('WEBGL_lose_context').loseContext()
    return performance.timeOrigin
  })
  const retry=page.locator('#retry')
  await retry.waitFor({state:'visible',timeout:16000})
  assert.equal(await retry.getAttribute('href'),target.href)
  await retry.click()
  await page.waitForFunction(before=>performance.timeOrigin!==before,initial,{timeout:15000})
  await page.waitForSelector('body[data-mode=ready]',{timeout:90000})
  assert.equal(page.url(),target.href)
  assert.equal(await page.locator('body').getAttribute('data-view'),'clean')
  assert.equal(await page.locator('#start').textContent(),'继续拍摄')
  assert.equal(await read(page),previous,'Retry wrote an interrupted frame')
  await begin(page)
  await pause(page)
  assert.equal(await read(page),previous,'Retry did not resume the last safe position')
  console.log('Context lost during play, same-address retry, view and original save retained')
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
async function westCall(page,saved){
  // Simulate the arriving main-building save. Use the real normal slot
  // for the two visits, including Escape, manual save and pagehide.
  const ready=JSON.stringify({...saved,pose:views.phone,flags:{night:1,shadow:2,repair:1,film:1}})
  await page.evaluate(([k,v])=>localStorage.setItem(k,v),[key,ready])
  const action=name=>page.locator('#action').filter({hasText:name}).waitFor({state:'visible',timeout:9000})
  for(const early of [true,false]){
    assert.equal(await visit(page),'继续拍摄')
    assert.equal(await read(page),ready)
    await begin(page)
    await action('接起断线的电话')
    await page.keyboard.press('e')
    await page.locator('#message').filter({hasText:'两声急敲'}).waitFor({state:'visible'})
    if(!early)await action('回拨 041')
    await pause(page)
    await page.locator('#save').click()
    assert.equal(await page.locator('#save').textContent(),early?'此时无法存档':'已保存')
    if(early)assert.equal(await read(page),ready)
    else assert.equal(JSON.parse(await read(page)).flags.call,1)
  }
  console.log('West receiver preserved the previous slot until the two knocks and scrape finished')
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
  await visit(page,'night')
  await begin(page)
  await page.waitForTimeout(130)
  await pause(page)
  assert.match(await page.locator('#location').textContent(),/L0.*夜班/)
  await page.locator('#save').click()
  assert.match(await page.locator('#save').textContent(),/不写入存档/)
  assert.equal(await read(page),snapshot)
  // Let the two showings run at wall-clock speed in the actual player.
  // Do not access the gate or any QA hooks to issue/observe the cues.
  assert.equal(await visit(page,'cinema'),'点击进入')
  assert.equal(await read(page),snapshot,'Night session updated the normal save on pagehide')
  await begin(page)
  await page.locator('#action').filter({hasText:'放映试片'}).waitFor({state:'visible'})
  await page.keyboard.press('e')
  await page.locator('#message').filter({hasText:'楼下西门'}).waitFor({state:'visible',timeout:12000})
  await page.locator('#action').filter({hasText:'重放第三声铃'}).waitFor({state:'visible',timeout:9000})
  await page.keyboard.press('x')
  await page.locator('#message').filter({hasText:'早动了半拍'}).waitFor({state:'visible',timeout:12000})
  await pause(page)
  assert.match(await page.locator('#location').textContent(),/M2.*潮汐影院/)
  assert.equal(await visit(page,'balcony'),'点击进入')
  await begin(page)
  await hold(page,'w',270)
  await pause(page)
  assert.match(await page.locator('#location').textContent(),/M2.*临空商廊/)
  assert.equal(await visit(page),'继续拍摄')
  assert.equal(await read(page),snapshot,'M2 entries changed the ordinary slot')
  console.log('Pause, save, resume, V, isolated night, K bridge, E premiere and X replay passed')
  await westCall(page,saved)
  // A believable location can still belong to another developer's build.
  // One is inside the valid but sealed desk, one in the rest of B−2,
  // and one on an unregistered floor. The ASCII minus spelling of M−1
  // is foreign to this survey. Preserve that record just like a newer one.
  await visit(page,'night')
  for(const [floor,x,z,version] of [['N+1',-23.655,-5.525,1],['B−2',-13.9,6,1],
    ['L0',-12.3,1.2,1],['M-1',-6,1.2,1],['M2',8,-6.5,2]]){
    const value=JSON.stringify({...saved,version,pose:{...saved.pose,floor,x,z},flags:{night:1},
      areas:{main:{paper:1},mall:{projection:1}},visited:[floor+'.test']})
    await page.evaluate(([k,v])=>localStorage.setItem(k,v),[key,value])
    assert.equal(await visit(page),'从商场试玩')
    assert.match(await page.locator('#intro small').textContent(),version===1?/尚未接入/:/更新版本/)
    if(floor==='N+1'){
      // A pagehide before the first click used to replace the position.
      assert.equal(await visit(page),'从商场试玩')
      assert.equal(await read(page),value)
    }
    await begin(page)
    await hold(page,'w',170)
    if(floor==='L0' && process.argv.includes('--autosave'))
      await page.waitForFunction(()=>document.querySelector('#time').textContent.endsWith('14'),null,{timeout:30000})
    await pause(page)
    assert.match(await page.locator('#location').textContent(),/^M1/)
    await page.locator('#save').click()
    assert.equal(await page.locator('#save').textContent(),'试玩不写入存档')
    assert.equal(await read(page),value)
    await visit(page,'night')
    assert.equal(await read(page),value,'Read-only session changed the checkpoint on pagehide')
  }
  const untouched=await read(page)
  assert.equal(await visit(page,undefined,true),'重新开始')
  assert.match(await page.locator('#intro small').textContent(),/覆盖原进度/)
  await visit(page,'balcony')
  assert.equal(await read(page),untouched,'Leaving the reset prompt replaced a save')
  assert.equal(await visit(page,undefined,true),'重新开始')
  await begin(page)
  assert.equal(page.url(),base.href,'Reload will repeat the reset')
  assert(!new URL(await page.locator('#retry').getAttribute('href')).searchParams.has('new'),
    'Compatibility retry will repeat the reset')
  await pause(page)
  assert.deepEqual(JSON.parse(await read(page)).pose,initial.pose)
  console.log('Foreign floor, sealed stand-in and newer saves preserved. Explicit reset consumed on play')
  // Both tabs initially resume the same position. The second tab moves,
  // then the first tries to save and leaves the page.
  const other=await page.context().newPage()
  assert.equal(await visit(other),'继续拍摄')
  await begin(other)
  await hold(other,'w',430)
  await pause(other)
  const newer=await read(other)
  assert(distance(initial.pose,JSON.parse(newer).pose)>.3)
  await other.close()
  await page.bringToFront()
  await page.locator('#save').click()
  assert.equal(await page.locator('#save').textContent(),'存档已更新，请刷新')
  assert.equal(await read(page),newer)
  // Follow the actual instruction on the stale page. Navigating to a
  // hand-built URL here would hide a repeated ?new from the first start.
  await page.reload({waitUntil:'domcontentloaded'})
  await page.waitForSelector('body[data-mode=ready]',{timeout:90000})
  assert.equal(await page.locator('#start').textContent(),'继续拍摄')
  await begin(page)
  await pause(page)
  assert.equal(await read(page),newer,'Refreshing an older tab lost the new progress')
  console.log('Second tab progress retained on manual save, pagehide and actual reload')
  await retryAfterLoss(page,newer)
  // A named entry can navigate away without checkpointing.
  // Corrupt the private test slot there and verify recovery in a fresh load.
  for(const bad of ['{"version":1,',JSON.stringify({...saved,pose:{...saved.pose,floor:['M1']}}),
      JSON.stringify({...saved,pose:{...saved.pose,x:9000,z:9000}})]){
    await visit(page,'night')
    await page.evaluate(([k,v])=>localStorage.setItem(k,v),[key,bad])
    await visit(page)
    await begin(page)
    await page.waitForTimeout(120)
    await pause(page)
    const restored=JSON.parse(await read(page))
    assert.deepEqual(restored.pose,initial.pose,'Invalid save did not return to a safe opening')
    assert.equal(restored.version,1)
  }
  console.log('Truncated JSON, non-string floor and out-of-bounds pose recovered')
  // Out-of-bounds before collecting the receipt used to skip both
  // locked stairs by recovering on the ground floor.
  const lost={...saved,flags:{night:1,shadow:2},pose:{...saved.pose,floor:'M−1',x:9000,z:9000},
    areas:{main:{paper:1},mall:{lowerEntry:2}},visited:['M−1.escalator']}
  await visit(page,'night')
  await page.evaluate(([k,v])=>localStorage.setItem(k,v),[key,JSON.stringify(lost)])
  assert.equal(await visit(page),'继续拍摄')
  await begin(page)
  await page.waitForTimeout(150)
  await pause(page)
  const sorted=JSON.parse(await read(page))
  assert.match(await page.locator('#location').textContent(),/M−1.*分拣/)
  assert.equal(sorted.pose.floor,'M−1')
  assert.deepEqual(sorted.flags,lost.flags)
  assert.deepEqual(sorted.areas,lost.areas)
  assert(sorted.visited.includes('M−1.sorting'))
  console.log('Invalid basement position recovered in sorting, preserving the entrance and receipt lock')
  // This stood on open floor in the M2 greybox. With the final fit-out,
  // the price board occupies its former footprint.
  const previous={...saved,pose:{floor:'M2',x:8,y:0,z:-6.5,yaw:1.87,pitch:.126},
    visited:[...saved.visited,'M2.boxOffice'],flags:{...saved.flags,film:1,view:1},
    areas:{main:{check:2},mall:{projection:1,portrait:1}}}
  await visit(page,'night')
  await page.evaluate(([k,v])=>localStorage.setItem(k,v),[key,JSON.stringify(previous)])
  assert.equal(await visit(page),'继续拍摄')
  await begin(page)
  await page.waitForTimeout(150)
  await pause(page)
  assert.match(await page.locator('#location').textContent(),/M2.*售票前厅/)
  const recovered=JSON.parse(await read(page))
  const drift=distance(previous.pose,recovered.pose)
  assert(drift>0&&drift<=2.4)
  assert.deepEqual(recovered,{...previous,pose:{...previous.pose,x:recovered.pose.x,z:recovered.pose.z}})
  await visit(page)
  await begin(page)
  await page.waitForTimeout(140)
  await pause(page)
  assert.deepEqual(JSON.parse(await read(page)),recovered,'Repeated recovery moved a valid position')
  console.log('M2 greybox save recovered in the same room, moved',drift.toFixed(2),'m once')
  await recoverFailure(page)
  await retryShader(page)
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
  // Hold both thumbs still while two stray fingers swipe across the
  // same controls. Read the real checkpoint without exposing game hooks.
  const thumbs=[point(1,.23,.62),point(2,.63,.43)]
  const extra=[point(3,.32,.42),point(4,.83,.59)]
  const swiped=[point(3,.32,.24),point(4,.68,.45)]
  await gesture('touchStart',...thumbs)
  await gesture('touchStart',...thumbs,...extra)
  await gesture('touchMove',...thumbs,...swiped)
  await page.waitForTimeout(230)
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
  await mode(page,'paused')
  assert.deepEqual(JSON.parse(await read(page)).pose,origin,'Extra fingers stole the stick or camera')
  // Some devices do not send pointerup before blur. A held gesture must
  // not come back to life on resume, even if the old fingers still move.
  await page.keyboard.press('Enter')
  await mode(page,'live')
  await gesture('touchMove',point(1,.23,.37),point(2,.78,.52),...extra)
  await page.waitForTimeout(230)
  await gesture('touchCancel')
  await page.locator('#hold').tap()
  await mode(page,'paused')
  assert.deepEqual(JSON.parse(await read(page)).pose,origin,'Old touches survived interruption')
  console.log('Four touch points, same-side swipes, blur with fingers down and resume passed')
  await begin(page,'#continue',true)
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
  await visit(page,'night')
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
