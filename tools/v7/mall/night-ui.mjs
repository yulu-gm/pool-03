// One browser, one save created by the night entry. Arrow keys turn the
// lens and X operates every device. Acceleration only supplies measured
// strides to the normal game loop, never a new pose or a scripted flag.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { openGame } from '../browser.mjs'
import main from '../../../src/v7/mall/m1.json' with {type:'json'}
import upper from '../../../src/v7/mall/upper.json' with {type:'json'}
import lower from '../../../src/v7/mall/basement.json' with {type:'json'}
import survey from '../../../src/v7/shared/survey.json' with {type:'json'}

const images=process.argv.includes('--images')
const out=process.env.OUT || 'bake/tmp/v7-mall/night'
if(images)await mkdir(out,{recursive:true})
const frames=[]
const {page,browser,errors}=await openGame({width:+process.env.WIDTH || (images?1280:960),query:'qa&entry=night'})
const wait=fn=>page.waitForFunction(fn,null,{timeout:45000})
const status=()=>page.evaluate(()=>{
  const q=window.__v7
  return {...q.stats(),flags:q.save.flags,mall:q.save.areas.mall,visited:q.save.visited,busy:q.stage.busy}
})
const check=async (floor,room)=>{
  const s=await status()
  assert(s.active && !s.busy && !s.hit && s.supported && !s.lost)
  assert.equal(s.pose.floor,floor)
  if(room)assert.equal(s.room,room)
  assert(s.flags.night && !s.flags.power)
  return s
}
const labels=[]
// Pause a naturally triggered cue without changing position or the clock.
async function telephone(id) {
  if(!images)return
  const first=await page.evaluate(async id=>{
    const q=window.__v7
    const started=performance.now()
    while(true) {
      const s=q.stats()
      if((id==='pickup'? s.game.receiver>.25 : s.game.dial>.13)){
        q.expectedAudioPause=true
        q.pause()
        return s
      }
      if(performance.now()-started>3000)throw Error('Missing cue '+id)
      await new Promise(requestAnimationFrame)
    }
  },id)
  for(const mode of ['tape','clean','clay']){
    const s=await page.evaluate(([p,m])=>window.__v7.shot(p,m),[first.pose,mode])
    const {pose,eye,room,size,bake,time,game}=s
    assert.deepEqual([pose,eye,game.dial,game.receiver],[first.pose,first.eye,first.game.dial,first.game.receiver])
    assert(s.supported && !s.hit && !s.lost && room==='phone')
    if(process.env.FINAL)assert.equal(bake,'final')
    const file=id+'-'+mode+'.jpg'
    await page.locator('#finder').screenshot({path:out+'/'+file,quality:95})
    frames.push({file,pose,eye,room,size,bake,time,dial:game.dial,receiver:game.receiver})
  }
  assert.equal(await page.evaluate(()=>window.__v7.audio.stats().state),'suspended')
  await page.evaluate(mode=>{window.__v7.picture(mode);window.__v7.start()},first.view)
  await wait(()=>window.__v7.audio.stats().state==='running')
  await page.evaluate(()=>{delete window.__v7.expectedAudioPause})
}
// Test the leader on the actual cinema cloth before and after the reel.
// Sample the camera target before exposure, then the DV frame after the
// lens distortion. Points outside the 4:3 aperture should read as masking.
async function checkLeader(){
  const {paper,ink,left,right,frame,error}=await page.evaluate(async()=>{
    const {stage,lens}=window.__v7,{camera,target,renderer,hdr}=lens
    const screen=stage.active.root.getObjectByName('M2/film/screen')
    const gl=renderer.getContext(),{width,height}=screen.geometry.parameters
    await new Promise(requestAnimationFrame)
    const pixel=(u,v)=>{
      const p=screen.position.clone().set((u-.5)*width,(v-.5)*height,0)
        .applyMatrix4(screen.matrixWorld).project(camera)
      const x=Math.floor((p.x+1)*target.width/2)-2,y=Math.floor((p.y+1)*target.height/2)-2
      if(x<0||y<0||x+5>target.width||y+5>target.height)throw Error('Lost the screen aperture')
      const dv=new Uint8Array(100), raw=hdr?new Uint16Array(100):new Uint8Array(100)
      gl.readPixels(x,y,5,5,gl.RGBA,gl.UNSIGNED_BYTE,dv)
      renderer.readRenderTargetPixels(target,x,y,5,5,raw)
      const median=data=>data.filter((_,i)=>i%4===1).sort()[12]
      return [hdr?median(new Float16Array(raw.buffer)):median(raw)/255,median(dv)]
    }
    return {paper:pixel(.32,.58),ink:pixel(.54,.58),left:pixel(-.094,.58),right:pixel(1.094,.58),
      frame:screen.material.uniforms.number.value,error:gl.getError()}
  })
  assert.equal(error,0)
  assert.equal(frame,-1)
  assert(paper[0]>.16 && paper[1]>165 && ink[0]<.03 && ink[1]<80 &&
    [left,right].every(([raw,dv])=>raw<.03 && dv<84),
    'Missing countdown leader or masking '+JSON.stringify({paper,ink,left,right}))
}
// An empty render target would still advance the clock and ring the bells.
async function checkPrint(proof=false){
  const result=await page.evaluate(async proof=>{
    const {stage,lens}=window.__v7,{root}=stage.active
    await new Promise(requestAnimationFrame)
    const mesh=root.getObjectByName(proof?'M2/bride/contact':'M2/film/screen')
    const u=mesh.material.uniforms,{gate}=root.userData.game
    function plate(texture) {
      const target=texture.renderTarget,{width,height}=target
      const data=new Uint8Array(width*height*4)
      lens.renderer.readRenderTargetPixels(target,0,0,width,height,data)
      let low=255, high=0, opaque=0
      for(let i=0;i<data.length;i+=32) {
        if(data[i+3]===255)opaque++
        const green=data[i+1]
        low=Math.min(low,green)
        high=Math.max(high,green)
      }
      return {low,high,opaque:opaque*32/data.length}
    }
    return {picture:plate(u.picture.value),reflection:u.reflection.value&&plate(u.reflection.value),
      number:u.number.value, frame:proof?111:gate.frame,visible:mesh.visible,
      error:lens.renderer.getContext().getError()}
  },proof)
  assert.equal(result.error,0)
  assert(result.visible && result.frame>=0 && result.frame===result.number)
  assert(result.picture.high-result.picture.low>50 && result.picture.opaque>.95,JSON.stringify(result))
  if(proof)assert(result.reflection.opaque>.005 && result.reflection.opaque<.7,JSON.stringify(result))
  else assert.equal(result.reflection,null)
}
async function use(label){
  await page.waitForFunction(text=>{
    const button=document.getElementById('action')
    return !button.hidden && button.textContent.includes(text) && window.__v7.stats().action===text
  },label,{timeout:7000})
  labels.push(label)
  await page.keyboard.press('KeyX')
}
async function aim(x,z){
  const {pose:p}=await status()
  const delta=Math.atan2(p.x-x,p.z-z)-p.yaw
  const angle=Math.atan2(Math.sin(delta),Math.cos(delta))
  if(Math.abs(angle)<.16)return
  const key=angle>0?'ArrowLeft':'ArrowRight'
  await page.keyboard.down(key)
  try{
    await page.evaluate(([x,z,sign])=>{
      const q=window.__v7,p=q.save.pose
      for(let i=0;i<90;i++){
        const d=Math.atan2(p.x-x,p.z-z)-p.yaw
        if(sign*Math.atan2(Math.sin(d),Math.cos(d))<.04)break
        q.step(1/40)
      }
    },[x,z,Math.sign(angle)])
  }finally{await page.keyboard.up(key)}
}
async function tilt(angle){
  const delta=angle-(await status()).pose.pitch
  if(Math.abs(delta)<.015)return
  const sign=Math.sign(delta)
  const key=sign>0?'ArrowUp':'ArrowDown'
  await page.keyboard.down(key)
  try {
    await page.evaluate(([angle,sign])=>{
      const q=window.__v7
      for(let i=0;i<100 && (angle-q.save.pose.pitch)*sign>.015;i++)q.step(1/50)
    },[angle,sign])
  }finally{await page.keyboard.up(key)}
}
function doorway(a,b){
  const d=upper.rooms.find(r=>r.id===a).doors.find(d=>d.o===b)
  return [d.x,d.z]
}
try {
  await page.evaluate(()=>window.__v7.start())
  await wait(()=>{
    const a=window.__v7.audio.stats()
    return a?.state==='running' && (a.banks.length===6||a.failed)
  })
  const start=await check('L0','ghost')
  assert.equal(start.view,'tape')
  assert(!start.flags.film&&!start.flags.call&&!start.flags.repair)
  const run=await page.evaluateHandle(origins=>{
    const q=window.__v7,p=q.save.pose
    const log={strides:0,metres:0,changes:[],sounds:[],power:false,caught:false,held:0,latched:0,
      upperWarning:false,upperTravel:0}
    let count=0
    function sample(){
      const a=q.audio.stats(),s=q.stage.active.root.userData.game?.state
      // Both the dispatch blur and the three-view capture suspend audio.
      // The caller checks suspension and explicit resume on each pause.
      const paused=q.expectedAudioPause && a.state==='suspended'
      if(a.failed || (!paused && a.state!=='running'))throw Error('Audio unavailable '+JSON.stringify(a))
      if(a.events>count){
        for(const v of a.sources.slice(count-a.events))
          log.sounds.push({sound:v.kind,floor:v.floor,t:q.frame.time,film:!!q.save.flags.film})
        count=a.events
      }
      if(p.floor==='M−1' && s?.holding){
        log.held||=s.holding
        if(s.latched)log.latched||=s.t
      }
      if(p.floor==='M2' && s){
        log.upperWarning||=s.phase==='warning'
        if(s.hunter.visible)log.upperTravel=Math.max(log.upperTravel,s.hunter.distance)
      }
      log.power||=!!q.save.flags.power
      log.caught||=s?.phase==='caught'
    }
    function listen(){sample();requestAnimationFrame(listen)}
    listen()
    const xyz=()=>{
      const [x,y,z]=origins[p.floor]
      return [p.x+x,p.y+y,p.z+z]
    }
    async function leg(points,floor,route){
      for(const target of points){
        const path=route?q.stage.active.nav.route([p.x,p.z],target):[target]
        if(!path)throw Error('No path on '+p.floor+' from '+[p.x,p.z]+' to '+target)
        const [ox,oy,oz]=origins[floor??p.floor]
        for(const point of path){
          const x=point[0]+ox,z=point.at(-1)+oz
          while(true){
            const [u,h,v]=xyz(),dx=x-u,dz=z-v,d=Math.hypot(dx,dz)
            if(d<.0001)break
            const before=p.floor,step=Math.min(4.3/30,d)
            q.step(1/30,[dx*step/d,dz*step/d])
            const [a,y,b]=xyz()
            const g=q.stage.ground(),hit=g.hit(p.x,p.z,p.y)
            if(hit || !Number.isFinite(g.floor(p.x,p.z,p.y)) || Math.abs(y-h)>.221 ||
              Math.hypot(a-u-dx*step/d,b-v-dz*step/d)>.0001)
              throw Error('Stride blocked or discontinuous '+before+' '+[u,h,v]+' → '+[a,y,b]+' ('+hit?.id+') goal '+point)
            if(before!==p.floor)log.changes.push([before,p.floor])
            log.strides++
            log.metres+=step
            sample()
            if(log.caught||log.power||log.strides>4200)throw Error('Invalid journey '+JSON.stringify(log))
            if(log.strides%48===0)await new Promise(requestAnimationFrame)
          }
          if(point.length===3 && Math.abs(xyz()[1]-point[1]-oy)>.045)
            throw Error('Missing tread at '+point+' from '+floor)
        }
      }
    }
    return {log,leg,sample}
  },survey.origin)
  const route=(...points)=>run.evaluate((r,points)=>r.leg(points,null,true),points)
  const walk=(floor,...points)=>run.evaluate((r,{floor,points})=>r.leg(points,floor,false),{floor,points})
  // Streaming remains proximity-driven. At a threshold, let the game
  // finish the same neighbour load as a slower, real-time walker.
  const prepare=()=>page.evaluate(()=>window.__v7.stage.prepare())
  const report=()=>run.evaluate(r=>r.log)
  await page.keyboard.down('KeyW')
  await wait(()=>window.__v7.stats().action==='推开夜班背门')
  await page.keyboard.up('KeyW')
  await use('推开夜班背门')
  const interruption=await run.evaluate(r=>{
    const q=window.__v7
    if(!q.stage.busy)throw Error('Missed the cut')
    // Capture the latch on its emitting floor before the cut can complete.
    r.sample()
    q.expectedAudioPause=true
    window.dispatchEvent(new Event('blur'))
    return q.stats()
  })
  assert(!interruption.active&&interruption.mode==='paused')
  await wait(()=>!window.__v7.stage.busy && window.__v7.save.pose.floor==='M−1')
  await wait(()=>window.__v7.audio.stats().state==='suspended')
  const paused=await status()
  assert(!paused.active&&paused.mode==='paused'&&paused.elapsed===interruption.elapsed)
  assert.match(await page.locator('#location').textContent(),/M−1.*分拣/)
  await page.evaluate(()=>window.__v7.start())
  await wait(()=>window.__v7.audio.stats().state==='running')
  await page.evaluate(()=>{delete window.__v7.expectedAudioPause})
  console.log('Blur during dispatch stopped audio and gameplay until explicit resume')
  const arrived=await check('M−1','sorting')
  assert.deepEqual([arrived.pose.x,arrived.pose.z],lower.anchors.sorting)
  assert(!arrived.resident.includes('L0'))
  await aim(-7.14,10.13)
  await use('查看接线牌')
  await route(lower.landings.N)
  await prepare()
  await page.evaluate(()=>{
    const q=window.__v7
    for(let i=0;i<9;i++)q.step(1/30,[0,-4.3/30])
  })
  const blocked=await check('M−1','escalator')
  assert(!blocked.flags.repair&&!blocked.game.power&&Math.abs(blocked.pose.z+.53)<.05)
  assert.match(blocked.notice,/维修单/)
  console.log('dispatch → sorting, N correctly locked without repair')

  await walk('M−1',lower.landings.N)
  await route([-20.8,11.25])
  await aim(-21.46,12.01)
  await use('接通广播电源')
  await wait(()=>window.__v7.stats().game.power)
  assert(!(await check('M−1','receiving')).game.annex)
  await route(lower.anchors.sorting)
  await aim(-7.14,10.13)
  await use('接入试音带')
  await wait(()=>window.__v7.stats().game.item)
  assert(!(await check('M−1','sorting')).game.signal)
  await use('播送试音带')
  await route(lower.anchors.parcel)
  await aim(16.01,13.19)
  await wait(()=>window.__v7.stats().game.latched)
  assert(!(await check('M−1','parcel')).flags.repair)
  const {held,latched}=await report()
  assert(held>0 && latched-held>=1.25 && latched-held<1.34)
  await use('抽出维修单')
  await wait(()=>window.__v7.save.flags.repair)
  const ticket=await check('M−1','parcel')
  assert.equal(ticket.game.phase,'won')
  assert.match(ticket.notice,/1994/)
  assert(!ticket.flags.film&&!ticket.flags.call)
  console.log('Local broadcast power → tape → actor hold', (latched-held).toFixed(2),'s → receipt')

  await route(lower.landings.N)
  await prepare()
  await walk('M1',...main.paths.N,main.landings.N)
  await check('M1','store')
  await route(main.landings.L)
  await walk('M1',...main.paths.L)
  await prepare()
  await walk('M2',upper.landings.L)
  await check('M2','eastLink')
  await route(upper.anchors.bride)
  const table=upper.hides.find(h=>h.id==='proof-table')
  await route(table.fronts[0])
  await aim(table.x,table.z)
  await tilt(0)
  assert.equal((await check('M2','bride')).action,'钻进影楼选片台下')
  await tilt(-.32)
  await use('翻看试拍样片')
  assert((await check('M2','bride')).mall.portrait)
  await checkPrint(true)
  await route(upper.anchors.eastLink,doorway('eastLink','promenade'),doorway('promenade','boxOffice'),
    doorway('boxOffice','lightTrap'),doorway('lightTrap','film'),upper.anchors.film)
  await aim(0,-23.8)
  await tilt(.41)
  const cinema=await check('M2','film')
  if(process.env.FINAL)assert.equal(cinema.bake,'final')
  assert(!cinema.flags.film&&!cinema.flags.call&&!cinema.flags.view)
  assert.equal((await report()).upperWarning,false,'Pursuit began before the screening')
  await checkLeader()
  await use('放映试片')
  await wait(()=>window.__v7.stage.active.root.userData.game.gate.time>1)
  await checkPrint()
  // M only closes the output bus. Leave it muted across the distant
  // answer and motor tail, then make sure neither starts up belatedly.
  await wait(()=>window.__v7.stage.active.root.userData.game.gate.time>3.93)
  await page.keyboard.press('KeyM')
  await wait(()=>document.querySelector('#sound span').textContent==='关' &&
    window.__v7.audio.stats().state==='running' && window.__v7.audio.stats().rms<1e-7)
  assert(!await page.evaluate(()=>window.__v7.save.areas.mall.projection))
  await wait(()=>window.__v7.save.areas.mall.projection===1)
  await wait(()=>!window.__v7.audio.stats().sources.some(s=>s.kind==='projector'||s.kind==='westEcho'))
  await page.keyboard.press('KeyM')
  await wait(()=>document.querySelector('#sound span').textContent==='开' && window.__v7.audio.stats().rms>.00001)
  assert(!await page.evaluate(()=>window.__v7.audio.stats().sources.some(s=>s.kind==='projector'||s.kind==='westEcho')))
  await checkLeader()
  const {sounds}=await report()
  const bells=sounds.filter(v=>v.sound==='bell')
  assert.deepEqual(bells.map(v=>v.film),[false,false,true])
  for(const i of [1,2])assert(Math.abs(bells[i].t-bells[i-1].t-1.34)<.1)
  const reply=sounds.filter(v=>v.sound==='westEcho')
  assert.equal(reply.length,1)
  assert(reply[0].floor==='M1' && reply[0].film && Math.abs(reply[0].t-bells[2].t-1.34)<.1)
  console.log('N → store → L → portrait → screen, three bells',bells.map(v=>v.t.toFixed(2)),
    'M1 reply',reply[0].t.toFixed(2),'muted and resumed on time')

  await route(doorway('film','filmExit'),doorway('filmExit','promenade'),upper.landings.K)
  await prepare()
  await walk('M1',...main.paths.K.toReversed(),main.landings.K)
  const court=await check('M1','foam')
  assert(court.flags.view&&court.flags.film&&!court.flags.call)
  assert(court.mall['chase.upper.0'])
  await route(main.anchors.call)
  await aim(-35.45,-5)
  await tilt(await page.evaluate(()=>window.__v7.views.phone.pitch))
  await check('M1','phone')
  await use('接起断线的电话')
  const phone=await check('M1','phone')
  assert(phone.flags.call && !phone.action)
  assert.match(phone.notice,/23:10:32/)
  await telephone('pickup')
  await use('回拨 041')
  await telephone('redial')
  await wait(()=>!window.__v7.stage.busy && window.__v7.stats().room==='desk')
  const desk=await check('L0','desk')
  assert.match(desk.notice,/041/)
  assert(desk.flags.film && desk.flags.call && desk.flags.repair && desk.flags.view)
  assert.deepEqual(desk.resident,['L0'])
  await wait(()=>window.__v7.save.visited.includes('L0.desk'))
  await page.waitForFunction(t=>window.__v7.frame.time>t+1,desk.time)
  await use('查看登记簿')
  const end=await check('L0','desk')
  assert.match(end.notice,/访客登记处/)
  assert(end.visited.includes('M2.lightTrap')&&end.visited.includes('M2.filmExit'))
  const trace=await report()
  assert(!trace.caught&&!trace.power)
  assert(trace.upperWarning&&trace.upperTravel>1,'The pursuer did not follow the exit')
  assert.deepEqual(trace.changes,[['M−1','M1'],['M1','M2'],['M2','M1']])
  const cues=floor=>trace.sounds.filter(v=>v.floor===floor).map(v=>v.sound)
  assert(cues('M−1').includes('wheels')&&cues('M−1').includes('gate'))
  assert.deepEqual(cues('M2').filter(x=>['projector','bell','pickup'].includes(x)),
    ['projector','bell','bell','pickup','bell'])
  const recording=cues('M1').filter(x=>['pickup','knock','scrape','dial'].includes(x))
  assert(cues('M1').includes('ring'))
  assert.deepEqual(recording,['pickup','knock','knock','scrape','dial'])
  assert.deepEqual(cues('L0'),['locker','knock','knock'])
  const audio=await page.evaluate(()=>window.__v7.audio.stats())
  assert(audio.footfalls>0 && !audio.failed && audio.events===trace.sounds.length)
  assert.deepEqual(errors,[])
  if(images)await writeFile(out+'/night.json',JSON.stringify(frames,null,2)+'\n')
  console.log('K → phone → 041 → desk',labels.join(' → '))
  console.log({metres:+trace.metres.toFixed(2),strides:trace.strides,flags:end.flags,
    cues:audio.events,footfalls:audio.footfalls,rooms:end.visited.length})
} catch(e) {
  console.error(await status())
  throw e
} finally {
  await browser.close()
}
