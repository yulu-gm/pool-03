// Verify the three west rooms in a built, offline V7. Use --play to exercise
// toggles, saves and a round trip through the meeting locker, --images to
// save aligned tripods, --profile for timings or --profile --survey to
// include selected sensor readbacks in the sideways passes.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {launch,local,errors} from '../browser.mjs'
import {modules} from '../import.mjs'
import {groups} from '../cameras.mjs'
import {installMeter} from './linear.mjs'
const args=process.argv.slice(2),low=args.includes('--low'),win=args.includes('--win')
const label=args.find(x=>x.startsWith('--out='))?.slice(6)||('west'+(low?'-low':win?'-win':''))
assert(/^[\w-]+$/.test(label))
const dir='checks/v7/'+label
mkdirSync(dir,{recursive:true})
const cams={
  copier:groups.L0.copier,
  panel:[-11.963,1.58,-9.918,-11.097,1.171,-9.665],
  feeder:[-10.814,1.58,-8.624,-10.351,1.248,-9.709],
  backside:[-8.697,1.506,-9.773,-10.426,.904,-9.751],
  input:[-11.891,1.58,-10.702,-10.321,.993,-9.497],
  duplex:[-9.071,1.566,-8.217,-10.364,1.038,-9.815],
  carts:[-7.358,1.55,-5.956,-9.913,1,-6.961],
  monitor:[-7.79,1.572,-12.517,-8.617,1.083,-13.411],
  dupDoor:[-12.33,1.589,-4.051,-11.49,1.229,-10.24],
  after:[-16.953,1.58,-9.382,-11.781,1.119,-8.99,{copy:1}],
  rail:[-16.41,.952,-9.473,-14.365,.206,-10.236,{copy:1}],
  roller:[-15.279,.925,-10.322,-14.403,.128,-10.345,{copy:1}],
  index:[-15.976,1.554,-8.677,-17.334,1.427,-9.455],
  cut:[-17.88,1.58,-6.38,-18.74,1.28,-6.88],
  wetCut:[-20.12,1.58,-6.88,-19.06,1.28,-6.88],
  haul:[-17.923,.93,-9.515,-14.39,.13,-9.51,{copy:1}],
  axle:[-15.418,.93,-7.533,-14.21,.235,-7.55,{copy:1}],
  rim:[-12.657,.929,-9.713,-13.873,.118,-10.303,{copy:1}],
  calendar:[-17.859,1.572,8.153,-18.761,1.644,7.869],
  seat:[-15.073,1.46,11.998,-15.408,.82,13.381],
  guide:[-21.191,1.52,10.664,-22.21,1.57,10.665],
  aperture:[-26.171,1.28,8.969,-25.71,1.441,9.822],
  hinge:[-17.479,.93,14.166,-16.982,.71,13.127],
  repair:[-11.833,.969,-9.726,-11.271,1.081,-9.609],
  wait:groups.L0.wait,
  box:[-24,1.58,8.74,-24,1.315,9.45],
  slot:[-23.44,1.48,8.905,-24.149,1.282,9.579],
  checkout:[-27.481,1.605,8.051,-26.313,1.575,9.934],
  booth:[-21.209,1.563,12.206,-24.712,1.491,10.392],
  aisle:[-25.36,1.51,13.08,-29.049,1.266,14.492],
  sides:[-29.388,1.65,11.598,-27.49,1.341,10.521],
  payDoor:[-19.311,1.58,10.871,-25.2,1.34,10.64],
  meeting:groups.L0.meeting,
  paper:[-14.821,1.58,10.192,-14.588,.906,8.044],
  records:[-15.17,1.58,6.633,-14.502,.858,8.158],
  chalk:[-17.861,1.572,8.576,-18.78,1.395,8.123],
  south:[-15.49,1.61,10.448,-16.812,1.337,13.984],
  chair:[-16.661,1.58,12.104,-17.354,1.038,13.289],
  reveal:[-11.323,1.58,10.231,-7.801,1.16,8.729],
  closet:[-7.84,1.58,8.93,-6.44,1.212,8.93],
}
const {physics,frame,measure,build}=await modules(`
  export {physics} from './src/v7/shared/physics'
  export {frame} from './src/v7/shared/world'
  export {measure} from './src/v7/shared/survey'
  export {build} from './src/v7/main/office'
`)
const f=frame('L0'),m=measure(build),rig=await physics(),faults=[]
try{
  rig.add('L0',m)
  for(const [name,q]of Object.entries(cams)){
    rig.sync({fuse:1,copywet:q[6]?.copy||0})
    const [x,y,z]=f.world(q[0],0,q[2])
    if(!rig.support(x,y,z)||!rig.canStand({x,y,z,yaw:0,pitch:0}))faults.push(name)
  }
}finally{rig.dispose()}
assert.deepEqual(faults,[],'Invalid viewpoint '+faults)
console.log(Object.keys(cams).length,'standing positions passed')
if(args.includes('--poses'))process.exit(0)
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:1152,height:864},offline:true,reducedMotion:'no-preference'})
  const issues=errors(page)
  if(args.includes('--profile'))await page.addInitScript(()=>{
    const p=WebGL2RenderingContext.prototype
    window.linksAndFrames={linkProgram:0,createFramebuffer:0}
    for(const method of Object.keys(linksAndFrames)){
      const invoke=p[method]
      p[method]=function(...args){linksAndFrames[method]++;return invoke.apply(this,args)}
    }
  })
  if(win)await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=>'Win32'}))
  const target=args.find(a=>a.startsWith('--target='))?.slice(9)||'POOL-03-V7'
  assert(/^[\w-]+$/.test(target))
  await page.goto(local('dist/'+target+'.html')+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA)
  await page.evaluate(installMeter)
  const place=(q,flags=q[6]||{})=>page.evaluate(async([q,flags])=>{
    await poolQA.place('L0',q.slice(0,6),flags,5,q[1])
    await poolQA.wait()
    return poolQA.draw('clean')
  },[q,flags])
  const checks=[]
  const snap=async(name,q)=>{
    for(const mode of (args.includes('--one')||!args.includes('--images'))?['clean']:['clean','dv','clay']){
      const {state,light,png}=await page.evaluate(([mode,img,roller])=>{
        const state=poolQA.draw(mode)
        return {state,light:mode==='clean'?inspectLight(roller?{sill:[285,459,376,475],floor:[285,701,376,720]}:{}):null,png:img&&mode!=='dv'?poolQA.image():null}
      },[mode,args.includes('--images'),name==='roller'])
      if(mode==='clean'){
        const s=state
        const drift=Math.hypot(s.local.x-q[0],s.local.z-q[2])
        console.log(name,s.room,'d'+drift.toFixed(3),s.gpu.triangles,'peak'+light.peak,s.prompt||'')
        assert(light.dark<.96&&light.ev>0&&light.peak<8&&light.hot===0,name+' luminance')
        checks.push({name,q,room:s.room,position:s.local,drift,prompt:s.prompt,light,gpu:s.gpu,samples:s.samples})
      }
      if(!args.includes('--images'))continue
      const path=dir+'/'+name+'-'+mode+'.png'
      if(png)writeFileSync(path,Buffer.from(png.split(',')[1],'base64'))
      else await page.screenshot({path})
    }
  }
  for(const [name,q]of Object.entries(cams)){
    if((args.includes('--play')||args.includes('--profile')||args.some(a=>!a.startsWith('--')))&&!args.includes(name))continue
    await place(q)
    await snap(name,q)
  }
  if(args.includes('--play')){
    const step=(n,k={})=>page.evaluate(([n,k])=>poolQA.step(n,k),[n,k])
    const save=()=>page.evaluate(()=>poolQA.save())
    const load=async data=>{
      await page.evaluate(data=>poolQA.load(data),data)
      return step(2)
    }
    const pose=q=>{
      const {x,y,z,yaw,pitch}=q.local
      return [x,y+q.y,z,x-Math.sin(yaw),y+q.y+Math.tan(pitch),z-Math.cos(yaw)]
    }
    const move=(points,crouch=false)=>page.evaluate(async({points,crouch})=>{
      let s=poolQA.state(),ticks=0,metres=0
      const rooms=[s.room]
      for(const [x,z]of points){
        for(let j=0;j<=680;j++){
          const from=s.local,dx=from.x-x,dz=from.z-z,d=Math.hypot(dx,dz)
          if(d<.049)break
          if(j===680)throw Error('Blocked walking to '+[x,z]+' at '+JSON.stringify(from))
          const yaw=Math.atan2(dx,dz)
          s=await poolQA.step(1,{dx:from.yaw-yaw,dy:from.pitch,forward:Math.min(1,d*(crouch?4:1.7)),crouch,sprint:!crouch})
          ticks++
          metres+=Math.hypot(from.x-s.local.x,from.z-s.local.z)
          if(s.room!==rooms.at(-1)){rooms.push(s.room);poolQA.renderFrame()}
          if(s.clip?.stage==='caught')throw Error('Caught during path')
        }
      }
      s=await poolQA.step(14,{crouch})
      // The west turn is 1.59 m from A. At 60x playback the return
      // otherwise overlaps the asynchronous P−1 sunlight warmup.
      const zones=(await poolQA.wait()).stats.map(v=>v.id)
      return {rooms,ticks,metres,local:s.local,eye:s.y,zones}
    },{points,crouch})
    const runs=[],swaps=[]
    await place([-20.23,1.58,-9.6,-16,1.36,-9.6])
    const blocked=await step(100,{forward:1,sprint:true})
    assert(Math.abs(blocked.local.x+18.3155)<.017,'Closed rack must stop the body')
    // The whitebox has one double switch. Both operating positions need
    // to leave the player outside the rack and the disappearing desks.
    const path=[[-20.22,-9.6],[-16.42,-9.6],[-14.68,-12.69],[-13.07,-12.52],[-12.3,-9.62]]
    for(const id of ['wetCut','cut']){
      await place(cams[id])
      let s=await step(2)
      assert.equal(s.clip.action,'cabinet',id+' '+s.prompt)
      s=await step(37,{use:true})
      assert(s.progress>.82&&!s.flags.copy&&!s.motion.copywet)
      s=await step(2)
      assert(!s.progress&&!s.flags.copy&&!s.motion.copywet)
      const run=await page.evaluate(async()=>{
        const frames=[],saves=[]
        let s=await poolQA.step(44,{use:true})
        for(let i=0;i<=73;i++){
          if(i>0)s=await poolQA.step(1)
          const f=s.clip
          frames.push({t:i,travel:s.motion.copywet,dark:f.copierDark,hold:f.hold,copy:!!s.flags.copy,p:[s.local.x,s.local.z]})
          if([0,17,24,29,31,36,43,53,71].includes(i)){
            saves.push({t:i,state:poolQA.save()})
            poolQA.renderFrame()
          }
        }
        return {frames,saves}
      })
      const frames=run.frames
      const first=frames.find(frame=>frame.copy)
      assert(first&&first.t>=29&&first.t<=32)
      let prior=0
      for(const frame of frames){
        assert(Math.hypot(frame.p[0]-cams[id][0],frame.p[1]-cams[id][2])<.005)
        assert(frame.travel>=prior&&frame.travel<=1)
        if(frame.travel>0&&frame.travel<1)assert(frame.hold&&frame.dark>.99)
        prior=frame.travel
      }
      assert(prior===1&&!frames.at(-1).dark&&!frames.at(-1).hold)
      // Loading mid-transition resolves to the last stable detent on the
      // corresponding side of the story flag. A partial pull is not saved.
      for(const {t,state}of run.saves){
        assert(state)
        s=await load(state)
        const committed=frames[t].copy
        assert.equal(s.motion.copywet,+committed)
        assert.equal(s.clip.action==='cabinet',!committed)
        assert(Math.hypot(s.local.x-cams[id][0],s.local.z-cams[id][2])<.005)
      }
      swaps.push({id,frames,loads:run.saves.length})
      const way=id==='wetCut'?path:[[-17.91,-5.2],[-15.32,-4.86],[-12.31,-5.064],path.at(-1)]
      const out=await move(way,id==='cut'),back=await move([...way.slice().reverse(),[cams[id][0],cams[id][2]]],id==='wetCut')
      assert(Math.hypot(back.local.x-cams[id][0],back.local.z-cams[id][2])<.132)
      if(id==='wetCut'){
        assert.deepEqual(out.rooms,['wet','copy'])
        assert.deepEqual(back.rooms,['copy','wet'])
      }
      runs.push({id,out,back})
      console.log(id,'archive flags at',first.t,'9 reloads',out.rooms.join(' → '),back.rooms.join(' → '))
    }
    // Stay physically at the archive-side switch. Mouse look remains live
    // after the press. The shutter and return must resolve from one eye.
    await place(cams.wetCut)
    await step(2)
    const active=await step(44,{use:true})
    const angle=-.647
    let turn=await step(1,{dx:active.local.yaw-angle,dy:active.local.pitch+.142})
    await snap('cutBefore',pose(turn))
    turn=await step(25)
    assert(turn.clip.copierDark===1&&turn.motion.copywet>.16&&turn.motion.copywet<.5)
    await snap('cutMove',pose(turn))
    turn=await step(50)
    assert(turn.motion.copywet===1&&!turn.clip.copierDark)
    await snap('cutAfter',pose(turn))
    await place(cams.closet)
    let s=await step(2)
    assert.equal(s.clip.action,'meetingLocker')
    await step(1,{use:true})
    s=await step(48)
    assert(s.motion.meetingLocker>.9&&s.clip.hold)
    assert.equal(await save(),null,'No save while entering the closet')
    s=await step(53)
    assert(s.clip.hidden&&s.clip.hide==='meetingLocker'&&s.motion.meetingLocker===0)
    const hidden=await save()
    assert(hidden)
    s=await load(hidden)
    assert(s.clip.hidden&&s.prompt.includes('离柜'))
    await snap('inside',pose(s))
    await step(1,{use:true})
    s=await step(96)
    assert(!s.clip.hide&&Math.hypot(s.local.x+7.84,s.local.z-8.93)<.005)
    const circuit=[[-7.84,10.78],[-19.84,10.78],[-20.58,10.2],[-20.58,8.21],[-24,8.22],[-28.63,8],[-29.31,7.3],[-29.31,1.2]]
    const outward=await move(circuit),reverse=await move([...circuit].reverse(),true)
    assert.deepEqual(outward.rooms,['meet','wait','west'])
    assert.deepEqual(reverse.rooms,['west','wait','meet'])
    assert(outward.zones.includes('P−1')&&!reverse.zones.includes('P−1'))
    runs.push({id:'meetingLocker',out:outward,back:reverse})
    console.log('Locker entry, hidden reload, exit and two-way south route',outward.ticks+reverse.ticks)
    for(const id of ['copy','wait'])for(const match of [false,true]){
      const wait=id==='wait',n=wait?111:102
      const q=wait?[-24,1.58,8.51,-24,1.24,9.39]:[-12.23,1.58,-9.64,-11.31,1.02,-9.6]
      await place(q,{l0Seen:1,l0Chase:1,l0Wait:+(wait===match),l0Fuse:1})
      s=await step(2)
      assert.equal(s.clip.action,id)
      s=await step(n-10,{use:true})
      const prize=s.motion[id+'Prize']
      assert(match?prize>.89:!prize)
      await snap(id+(match?'Key':'Empty'),q)
      s=await step(13,{use:true})
      assert.equal(!!s.flags.l0Key,match)
      assert(!s.motion.waitPrize&&!s.motion.copyPrize)
      assert(!s.motion.takeCopy&&!s.motion.takeWait)
    }
    console.log('Both C-key trays and empty variants, interrupted switch, return journeys passed')
    writeFileSync(dir+'/play.json',JSON.stringify({blocked:blocked.local,swaps,runs},null,2))
  }
  if(args.includes('--profile')){
    // Retain natural frame pacing for lateral movement. In a separate
    // test use a synchronous one-pixel readback to include GPU completion.
    const report=await page.evaluate(async ([cams,survey])=>{
      const gl=document.querySelector('#screen').getContext('webgl2')
      const api=poolQA,pixel=new Uint8Array(4),timed=[],walk=[]
      const quant=dt=>{
        dt.sort((a,b)=>a-b)
        return {p50:+dt[Math.floor(dt.length*.50)].toFixed(2),p95:+dt[Math.floor(dt.length*.95)].toFixed(2),max:+dt.at(-1).toFixed(2),n:dt.length}
      }
      const ready=async q=>{
        await api.place('L0',q.slice(0,6),q[6]||{},5,q[1])
        await api.wait()
        return api.draw('clean')
      }
      let initial
      for(const id of ['copier','panel','haul','wait','guide','meeting','hinge']){
        const s=await ready(cams[id])
        if(!initial)initial=s
        const ms=[]
        for(let i=0;i<86;i++){
          const t=performance.now()
          api.renderFrame()
          gl.readPixels(576,432,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
          if(i>9)ms.push(performance.now()-t)
        }
        timed.push({id,...quant(ms),triangles:s.gpu.triangles,calls:s.gpu.calls})
      }
      for(const [id,q,length] of [
        ['copier',[-12.29,1.58,-11.61,-10.46,1.21,-11.61],95],
        ['rear',[-16.13,1.58,-11.65,-14.36,1.05,-11.65,{copy:1}],95],
        ['cash',[-22.03,1.58,8.42,-22.03,1.22,10.67],130],
        ['conference',[-17.4,1.58,10.78,-17.4,1.28,8.39],108],
      ]){
        const start=await ready(q),times=[],gpu={...linksAndFrames}
        let tri=0,calls=0,metres=0
        for(let i=0;i<length;i++){
          times.push(await new Promise(resolve=>requestAnimationFrame(resolve)))
          const s=await api.step(1,{right:1},true)
          if(s.lost||s.programs!==start.programs||s.room!==start.room)throw Error('Unexpected pass or area at '+id+' '+i+' '+JSON.stringify({lost:s.lost,initial:start.programs,programs:s.programs,before:start.room,after:s.room}))
          const walk=Math.hypot(s.local.x-q[0],s.local.z-q[2])
          if(walk<metres+.001)throw Error('Blocked while moving sideways '+id+' '+i)
          if(survey&&i%23===2&&inspectLight().peak>8)throw Error('Glint on lateral pass '+id+' '+i)
          metres=walk
          tri=Math.max(tri,s.gpu.triangles)
          calls=Math.max(calls,s.gpu.calls)
        }
        const dt=times.slice(11).map((v,i)=>v-times[i+10])
        const linked=linksAndFrames.linkProgram-gpu.linkProgram
        const created=linksAndFrames.createFramebuffer-gpu.createFramebuffer
        // installMeter allocates one temporary readback FB for each probe.
        const probes=survey?Math.ceil((length-2)/23):0
        if(linked||created!==probes)throw Error('GL allocation during '+id+' '+JSON.stringify({linked,created,probes}))
        walk.push({id,...quant(dt),frames:length,metres:+metres.toFixed(3),tri,calls,linked,created,probes})
      }
      if(gl.getError()!==gl.NO_ERROR)throw Error('GL error in profile')
      const ext=gl.getExtension('WEBGL_debug_renderer_info')
      const renderer=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
      return {timed,walk,renderer,platform:navigator.platform,programs:initial.programs,samples:initial.samples,stats:initial.stats}
    },[cams,args.includes('--survey')])
    writeFileSync(dir+'/profile.json',JSON.stringify(report,null,2))
    console.log(report.renderer,report.samples,'samples, P95',report.walk.map(q=>q.id+' '+q.p95).join(' / '))
  }
  assert.deepEqual(issues,[])
  writeFileSync(dir+'/checks.json',JSON.stringify(checks,null,2))
}finally{await browser.close()}
