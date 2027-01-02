// 00 waiting hall in the assembled 90 degree frame. All poses are supported
// on the real floor. Append --play, --images, --low, --win or --loss.
// --target=prior.html --out=priorClock replays the earlier local package.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync,statSync} from 'node:fs'
import {launch,local,errors} from '../browser.mjs'
import {installMeter} from './linear.mjs'
import {modules} from '../import.mjs'
import {groups} from '../cameras.mjs'
const args=process.argv.slice(2),has=flag=>args.includes('--'+flag)
const param=(id,d)=>args.find(a=>a.startsWith('--'+id+'='))?.slice(3+id.length)||d
const low=has('low'),win=has('win'),images=has('images')
const prior=param('target','')
const file=prior||'dist/POOL-03-V7.html'
const label=param('out','terminalClock'+(low?'-low':'')+(win?'-win':''))
assert(/^[\w-]+$/.test(label))
const dir='checks/v7/'+label
const {measure,charts,build,clock,carriage,frame,rooms,physics,links,layout,trolleyGauge}=await modules(`
 export {measure} from './src/v7/shared/survey'
 export {charts} from './src/v7/shared/charts'
 export {build} from './src/v7/main/moon'
 export {clock} from './src/v7/main/moon/clock'
 export {build as carriage} from './src/v7/main/lift'
 export {frame,rooms,links} from './src/v7/shared/world'
 export {physics} from './src/v7/shared/physics'
 export {layout} from './src/v7/shared/print-layout'
 export {trolleyGauge} from './src/v7/main/continuity'
`)
const survey=measure(build),k=measure(clock),car=measure(carriage),f=frame('00'),r=rooms.clock
const a=charts(survey)
const marks=[...new Map(survey.parts.filter(p=>p.mat.mark).map(p=>[p.mat.mark.key,p.mat.mark])).values()]
const print=layout(marks,low),alpha=marks.reduce((t,m)=>t+m.w*m.h,0)
const report={shots:{},atlas:{id:a.checksum,height:a.height,marks:marks.length,pixels:alpha,print:[print.w,print.h,print.scale]},lights:k.lights.length,parts:k.parts.length}
assert(alpha<3000000)
assert(print.scale===(low?.79:1))
console.log('00',report.atlas,'hall',k.parts.length,'parts',k.lights.length,'lights')
function close(a,b,e=.00001){assert(Math.abs(a-b)<e,a+' ≠ '+b)}
function same(a,b){assert.equal(a.length,b.length);a.forEach((n,i)=>close(n,b[i]))}
same([r.w,r.h,r.d],[14.4,3.6,11])
same([r.x,r.z],[-8.4,1.2375])
same(f.world(r.x,0,r.z),[-41.25,-16.2,29.66])
same(f.local(...links.H.b.world),[-15.6,0,1.2375])
same(f.world(-1.2,0,1.2375),[-41.25,-16.2,36.86])
same(r.doors.map(d=>d.width),[3.1,2.4])
const station=k.solids.find(o=>o.id==='clock:drum'),seat=k.solids.find(o=>o.id==='clock:bench')
same([station.x,station.y,station.z+.073],[-7.90,2.19,-3.8825])
same([seat.x,seat.z+.003,seat.w],[-7.90,-3.2825,4.25])
const tracks=k.parts.filter(p=>p.mat.mark?.key.startsWith('00:tracks:'))
assert.equal(tracks.length,2)
close(Math.abs(tracks[1].matrix.elements[14]-tracks[0].matrix.elements[14]),trolleyGauge)
// Probe the same authoring pass as the renderer and the collision solver.
const centre=p=>p.matrix.elements.slice(12,15)
const size=p=>[0,4,8].map(i=>Math.hypot(...p.matrix.elements.slice(i,i+3)))
const hands=k.parts.filter(p=>p.geometry?.type==='ExtrudeGeometry')
const seconds=32,minutes=10+seconds/60,hours=11+minutes/60
assert.equal(hands.length,3)
for(const [i,turn] of [hours/12,minutes/60,seconds/60].entries()){
 const m=hands[i].original.elements,t=turn*2*Math.PI
 same([m[4],m[5],m[12],m[13],m[14]],[Math.sin(t),Math.cos(t),-7.9,2.19,-3.8825+.005+i*.022])
 assert.equal(hands[i].moving,-1)
}
const drum=k.parts.find(p=>p.kind==='cyl'&&size(p)[0]>1.49)
const dial=k.parts.find(p=>p.mat.mark?.key==='00:clock')
const lens=k.parts.find(p=>p.mat.mat==='glass')
assert(drum&&dial&&lens)
assert(!dial.mat.emit&&dial.mat.contact>=120)
const section=lens.geometry.parameters.points
for(let i=0;i<section.length/2;i++){
 const back=section[i],front=section[section.length-1-i]
 close(back.x,front.x)
 close(front.y-back.y,.006)
}
const seams=k.parts.filter(p=>p.mat.mat==='grout')
assert.equal(seams.length,12)
for(const {geometry,original} of seams){
 const v=geometry.attributes.position,e=original.elements
 const row=Math.abs(e[0])>.5?0:2
 for(let i=0;i<v.count;i+=4){
  const x=e[12+row]+e[row]*(v.getX(i)+v.getX(i+1))*.5
  close(x/.1016,Math.round(x/.1016))
 }
}
assert(centre(dial)[2]-centre(drum)[2]-size(drum)[1]/2>.006,'dial z-fighting')
assert(centre(lens)[2]-size(lens)[1]/2>hands[2].original.elements[14]+.026)
for(const p of k.parts)assert(!p.mat.emit||p.mat.mat==='lamp')
assert.equal(k.parts.filter(p=>p.mat.mat==='lamp').length,8)
assert.equal(k.solids.filter(p=>p.id==='lamp:cage').length,6)
assert.equal(k.solids.length,11)
assert.equal(k.joints.length,0)
assert.equal(k.walks.length,0)
for(const t of k.lights)assert(t.circuit===9&&t.power>0&&t.w>=.07&&t.d>.07)
for(const track of tracks)assert(track.mat.mat==='trace'&&centre(track)[1]>.003)
const boards=k.parts.filter(p=>p.mat.mat==='wood'&&size(p)[0]>4.24)
assert.equal(boards.length,14)
const seatBoards=boards.filter(p=>centre(p)[1]<.49)
assert.equal(seatBoards.length,7)
for(const p of seatBoards)close(centre(p)[1]+size(p)[1]/2,.485)
const shoes=k.parts.filter(p=>p.kind==='box'&&p.mat.mat==='rubber'&&centre(p)[1]<.003)
assert.equal(shoes.length,2)
for(const p of shoes)close(centre(p)[1]-size(p)[1]/2,0)
for(const s of [-1,1]){
 const pos=-7.9+s*1.68
 assert(shoes.some(p=>Math.abs(centre(p)[0]-pos)<1e-5))
 const bar=k.parts.find(p=>p.kind==='mesh'&&p.mat.mat==='steel'&&Math.abs(centre(p)[0]-pos)<1e-5)
 const block=k.solids.find(p=>p.id==='clock:arm'&&Math.abs(p.x-pos)<1e-5)
 assert(bar&&block)
 close(centre(bar)[1]-size(bar)[1]/2,.505)
 close(centre(bar)[2]-size(bar)[2]/2,seat.z+.003-.239)
 assert(centre(bar)[2]+size(bar)[2]/2<=block.z+block.d/2)
}
for(const p of k.parts){
 // Keep all permanent work on the hall side of the H threshold.
 const e=p.matrix.elements
 assert(e[12]-(Math.abs(e[0])+Math.abs(e[4])+Math.abs(e[8]))/2>=-15.6001)
}
console.log('Station 23:10:32 • drum, glass, seat, 2 floor contacts, 8 luminaires, H boundary')
const shots={
 clock:groups['00'].clock.slice(0,6),lift:groups['00'].lift.slice(0,6),
 arrival00:[-14.94,1.58,1.23,-1.2,1.65,1.23],
 queue00:[-7.9,1.58,5.826,-7.9,2.19,-3.821],
 oblique00:[-13.956,1.58,5.826,-7.77,2.19,-3.821],
 wait00:[-7.9,1.58,.88,-7.9,1.47,-4.04],
 second32:[-7.9,1.58,-2.481,-7.9,2.19,-3.84],
 minute10:[-6.69,1.58,-2.473,-7.93,2.31,-3.83],
 case00:[-10.392,1.58,-3.474,-7.85,2.24,-3.913],
 hub00:[-8.59,1.58,-2.578,-7.94,2.125,-3.857],
 cove00:[-6.31,1.58,-2.575,-7.91,3.317,-4.014],
 raking00:[-10.441,1.58,-2.831,-8.174,.808,-3.27],
 support00:[-6.112,.936,-2.396,-6.204,.239,-3.299],
 bolts00:[-10.479,.935,-3.573,-9.587,.243,-3.291],
 elbow00:[-9.315,.927,-2.607,-9.571,.709,-3.158],
 slats00:[-7.167,1.58,-2.405,-7.971,.598,-3.299],
 toes00:[-9.151,.932,-2.427,-9.631,.073,-3.114],
 bench00:[-5.398,.93,-3.069,-8.094,.59,-3.196],
 hall00:[-2.098,1.58,.752,-12.384,1.41,-1.923],
 quartz00:[-4.479,1.585,-3.427,-4.72,1.965,-4.081],
 visitor00:[-7.91,1.586,-2.48,-8.521,1.221,6.414],
 south00:[-4.662,1.58,5.918,-10.761,.944,-3.294],
 slot00:[-14.572,1.581,-.026,-15.446,1.174,-.106],
 cage00:[-14.852,1.581,3.363,-15.443,1.94,3.34],
 hotel00:[-13.891,1.581,1.24,-15.462,2.79,1.23],
 door00:[-14.912,.927,-1.301,-15.413,.441,-.129],
 hClosed00:[-11.027,1.58,1.2375,-15.48,1.446,1.2375],
 sill00:[-14.753,.925,.798,-15.48,.041,1.307],
 path00:[-12.216,1.58,.311,-15.138,.116,1.168],
 strip00:[-13.34,.921,1.7,-13.533,.054,1.585],
 trim00:[-14.422,1.584,-3.441,-15.357,1.072,-4.092],
 pool00:[-3.175,1.58,1.21,-.43,2.046,1.24],
 cover00:[-2.168,.94,-.168,-1.247,.417,.129],
 bar00:[-7.984,1.58,-.258,-8.36,3.439,-2.26],
}
const rig=await physics()
rig.add('00',survey);rig.add('lift',car)
rig.sync({liftTravel:1,liftBottom:1})
const at=([x,z])=>f.pose({x,y:0,z,yaw:0,pitch:0})
for(const [name,q] of Object.entries(shots)){
 const p=at([q[0],q[2]])
 assert(rig.canStand(p),'collision at '+name)
 assert(rig.support(p.x,0+p.y,p.z),'no support at '+name)
}
console.log(Object.keys(shots).length,'supported cameras')
const axis=r.z
let metres=0,samples=0
function traverse(points,crouch){
 const feet=at(points[0])
 for(const dest of points.slice(1)){
  const {x,z}=at(dest),u=feet.x,v=feet.z,len=Math.hypot(x-u,z-v),count=Math.ceil(len/.035)
  metres+=len;samples+=count
  for(let j=1;j<=count;j++){
   const a=u+(x-u)*j/count,b=v+(z-v)*j/count
   assert(rig.move(feet,a-feet.x,b-feet.z,crouch))
   assert(Math.hypot(feet.x-a,feet.z-b)<.004,'blocked at '+f.local(a,feet.y,b))
   close(feet.y,-16.2)
  }
 }
}
function stop(x,z,dx,dz,min,max,crouch){
 const p=at([x,z])
 const t=at([x+dx,z+dz])
 assert(rig.move(p,t.x-p.x,t.z-p.z,crouch))
 const end=f.pose(p,true),v=dx?end.x:end.z
 assert(v>=min&&v<=max,'unexpected stop at '+v)
}
function sight(a,b){return rig.line(...f.world(...a),...f.world(...b))}
for(const crouch of [false,true]){
 for(const edge of [0,-.425,.425]){
  const line=[[-17.73,axis+edge],[-15.6,axis+edge],[-1.2,axis+edge],[.9,axis+edge]]
  traverse(line,crouch);traverse(line.reverse(),crouch)
 }
 // The two nested car leaves are narrower than the landing. Test the
 // extra width of the walkway separately on the hall side of the sill.
 for(const edge of [-.693,.693]){
  const line=[[-15.346,axis+edge],[-1.2,axis+edge],[.9,axis+edge]]
  traverse(line,crouch);traverse(line.reverse(),crouch)
 }
 traverse([[-14.876,axis],[-14.88,-3.38],[-10.596,-3.38],[-10.596,-2.451],[-5.122,-2.451],
   [-5.122,-3.38],[-1.93,-3.38],[-1.93,5.853],[-14.88,5.853],[-14.88,axis]],crouch)
 for(const x of [-9.58,-7.9,-6.22])stop(x,-1.9,0,-1.8,-2.645,-2.61,crouch)
 for(const s of [-1,1]){
  stop(-2.46,axis+s*1.122,2.3,0,-1.711,-1.661,crouch)
  stop(-14.26,axis+s*1.418,-2.3,0,-15.16,-15.11,crouch)
 }
}
for(const id of ['second32','hub00','wait00','queue00','oblique00']){
 const q=shots[id]
 assert(sight(q.slice(0,3),[-7.9,2.19,-3.743]),'blocked dial from '+id)
}
assert(!sight([-7.9,.41,-2.53],[-7.9,.41,-4.04]))
assert(sight([-14,1.58,axis],[-17.7,1.58,axis]))
rig.sync({liftTravel:1,liftBottom:0})
for(const u of [-.428,-.001,.001,.428])assert(!sight([-14,1.58,axis+u],[-17.7,1.58,axis+u]))
report.thresholdSeam=sight([-14,1.58,axis],[-17.7,1.58,axis])
assert.equal(report.thresholdSeam,false,'H seal must stop a centreline ray')
for(const c of [false,true])stop(-14,axis,-3.1,0,-15.343,-15.30,c)
rig.remove('00');rig.remove('lift')
assert.equal(rig.count,0)
report.walkLines={metres:+metres.toFixed(3),samples}
console.log('Rapier',report.walkLines,'standing, crouch, bench, jambs, open and shut H')
rig.dispose()
if(!images&&!has('play')&&!has('profile')&&!has('loss'))process.exit()
mkdirSync(dir,{recursive:true})
report.file=file;report.bytes=statSync(file).size
const browser=await launch()
try{
 const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
 if(win)await page.addInitScript(low=>{
  Object.defineProperty(navigator,'platform',{get:()=>'Win32'})
  Object.defineProperty(navigator,'deviceMemory',{get:()=>low?4:8})
 },low)
 const issues=errors(page)
 const now=performance.now()
 await page.goto(local(file)+'?qa'+(low?'&low':''))
 await page.waitForFunction(()=>window.poolQA,null,{timeout:38000})
 await page.evaluate(installMeter)
 report.start=performance.now()-now
 const wanted=args.filter(v=>!v.startsWith('--'))
 for(const n of wanted)assert(n in shots,'unknown camera '+n)
 const fields={
   second32:{ink:[523,220,640,293],dial:[392,402,435,460],case:[221,398,252,458]},
   wait00:{near:[620,334,637,341],far:[517,334,531,341]},
   cage00:{glass:[529,259,591,381],wall:[389,330,465,440],edge:[103,410,177,486]},
   elbow00:{teak:[743,194,960,310],grip:[577,371,592,395]},
   lift:{sill:[539,468,612,515]}
 }
 if(images)for(const [id,q] of Object.entries(shots)){
   if(wanted.length&&!wanted.includes(id))continue
   const r=await page.evaluate(async({q,fields,closed})=>{
    const a=window.poolQA
    await a.place('00',q,{mirror:1,liftDown:closed?0:1},5,q[1])
    await a.wait()
    const s=a.draw('clean')
    const {platform}=navigator
    return {zone:s.room,floor:s.floor,calls:s.gpu.calls,tris:s.gpu.triangles,area:s.stats.find(l=>l.id==='00'),ev:inspectLight(fields),
      lost:s.lost,buffers:s.buffers,samples:s.samples,pass:s.lastPlane,programs:s.programs,platform}
   },{q,fields:fields[id],closed:id==='hClosed00'})
   report.shots[id]={q,...r}
   assert.equal(r.zone,'clock')
   assert(!r.lost&&r.tris&&r.calls)
   if(!prior){
    assert.equal(r.area.checksum,a.checksum)
    assert.equal(r.ev.hot,0,'hot sensor samples in '+id)
    const patch=r.ev.patch
    if(id==='second32'){
     assert(patch.dial.mid>patch.case.mid*3&&patch.ink.hi>2*patch.ink.lo,'washed out dial')
    }
    if(id==='wait00')for(const p of [patch.near,patch.far]){
     assert(p.lo>.046&&p.ripple<.19,'spikes on the mid-distance clock face')
    }
    if(id==='elbow00')assert(patch.teak.mid>.009&&patch.teak.hi>1.1*patch.teak.lo,'lost seat detail')
    if(id==='cage00')assert(patch.wall.mid>patch.edge.mid*1.65&&patch.glass.mid>patch.wall.mid,'cage spill')
   }
   if(win||low)assert.equal(r.samples,0)
   if(win)assert.equal(r.platform,'Win32')
   if(low)assert(!r.ev.hdr)
   console.log(id,r.calls,r.tris,r.ev.peak,r.ev.dark,r.pass)
   for(const mode of has('one')?['clean']:['clean','dv','clay']){
    const path=dir+'/'+id+'-'+mode+'.png'
    const png=await page.evaluate(mode=>{poolQA.draw(mode);return mode==='dv'?null:poolQA.image()},mode)
    if(png)writeFileSync(path,Buffer.from(png.split(',')[1],'base64'))
    else await page.screenshot({path})
   }
   assert.deepEqual(issues,[])
 }
 if(has('play')){
  report.play=await page.evaluate(async()=>{
   // One continuous route, interrupted only by deliberate local save loads.
   const api=window.poolQA
   let s=await api.place('00',[-17.73,1.58,1.2375,-8,1.58,1.2375],{mirror:1,liftDown:1},5,1.58)
   await api.wait()
   let distance=0,ticks=0,draws=0
   const rooms=[],captions=new Set()
   function check(ok,why){
    if(!ok||s.lost)throw Error(why+' in '+s.room+' '+JSON.stringify(s.local)+' '+s.prompt)
   }
   async function step(n=1,input={}){
    s=await api.step(n,input);ticks+=n
    if(s.caption)captions.add(s.caption)
    check(!s.lost,'context lost')
   }
   function render(){api.renderFrame();draws++}
   async function walk(list,crouch=false){
    for(const [x,z] of list){
     let i=0
     for(;i<542;i++){
      const {x:u,z:v,yaw,pitch}=s.local,d=Math.hypot(u-x,v-z)
      if(d<.028)break
      await step(1,{crouch,dx:yaw-Math.atan2(u-x,v-z),dy:pitch,sprint:!crouch,forward:Math.min(1,d*(crouch?4:1.77))})
      distance+=Math.hypot(s.local.x-u,s.local.z-v)
      if(i%23===0)render()
     }
     check(i<542,'blocked approaching '+[x,z])
    }
    await step(18,{crouch});render()
    rooms.push(s.room)
   }
   async function recall(save){
    const before=save.pose
    s=await api.load(save)
    await step(3,{crouch:!!save.crouched});render()
    check(s.room==='clock'&&s.flags.liftDown&&s.flags.mirror&&s.clues.includes('clock'),'reloaded destination')
    check(Math.hypot(s.pose.x-before.x,s.pose.z-before.z)<.015,'saved position drift')
    check((s.y<1.1)===!!save.crouched,'saved posture')
   }
   api.draw('dv')
   await walk([[-15.19,1.2375],[-7.9,1.2375],[-7.9,-2.37]])
   check(s.room==='clock'&&s.clues.includes('clock'),'clock clue')
   await step(1,{dy:s.local.pitch-Math.atan2(2.19-s.y,s.local.z+3.8825)})
   await step(63);render()
   check(!s.prompt&&[...captions].some(c=>c.includes('23:10:32')),'false interaction or wrong time')
   const upright=api.save()
   check(upright&&!upright.crouched,'could not save standing')
   await walk([[-9.49,-2.41],[-10.56,-2.41],[-10.56,-3.38]],true)
   const low=api.save()
   check(low?.crouched&&s.y<1.1,'could not save crouched')
   await walk([[-10.56,-1.91],[-7.91,1.2375],[-1.2,1.2375],[.9,1.2375]])
   check(s.room==='moon','east opening')
   await walk([[-3.77,1.2375],[-7.9,5.42]])
   check(s.room==='clock','west return')
   await recall(low)
   await walk([[-10.56,-2.317],[-7.871,-2.34]])
   await recall(upright)
   await walk([[-7.9,1.2375],[-15.31,1.2375],[-17.73,1.2375]])
   await step(3);await step(1,{use:true});await api.wait()
   check(s.ride&&s.tag==='H'&&!api.save(),'H departure interlock')
   for(let i=0;i<24;i++){await step(26);render()}
   check(!s.ride&&s.floor==='H+2'&&!s.flags.liftDown&&api.save(),'H upper stop')
   return {rooms,metres:+distance.toFixed(3),ticks,draws,clue:[...captions].find(c=>c.includes('23:10:32')),
     saves:['standing','crouched'],exit:s.floor}
  })
  console.log('60 Hz',JSON.stringify(report.play))
 }
 if(has('profile')){
  report.profile={}
  for(const id of ['wait00','lift','arrival00']){
   report.profile[id]=await page.evaluate(async q=>{
    const api=window.poolQA
    await api.place('00',q,{mirror:1,liftDown:1},5,q[1])
    await api.wait()
    const yaw=api.draw('dv').pose.yaw
    const frames=[],submit=[]
    let calls=0,triangles=0,previous,reflections=0
    for(let i=0;i<80;i++){
     const now=await new Promise(requestAnimationFrame),t=performance.now()
     api.point({yaw:yaw+Math.sin(i*Math.PI/32)*.472})
     const state=await api.step(1,{},true)
     if(state.lost)throw Error('lost context in sweep')
     if(i>=16){
      frames.push(now-previous);submit.push(performance.now()-t)
      calls=Math.max(calls,state.gpu.calls)
      triangles=Math.max(triangles,state.gpu.triangles)
      if(state.passCount)reflections++
     }
     previous=now
    }
    function percentiles(v){
     v.sort((a,b)=>a-b)
     return [31,60,63].map(i=>+v[i].toFixed(2))
    }
    return {frames:frames.length,frameMs:percentiles(frames),submitMs:percentiles(submit),calls,triangles,reflections}
   },shots[id])
   console.log('DV',id,report.profile[id])
   if(id==='wait00')assert.equal(report.profile[id].reflections,0)
  }
 }
 if(has('loss')){
  report.loss=await page.evaluate(async q=>{
   const api=window.poolQA
   await api.place('00',q,{mirror:1,liftDown:1},5,q[1]);await api.wait()
   const state=api.draw('clean'),before=api.image()
   const screen=document.querySelector('#screen'),gl=screen.getContext('webgl2'),loss=gl.getExtension('WEBGL_lose_context')
   if(!loss)throw Error('WEBGL_lose_context missing')
   const start=performance.now()
   screen.addEventListener('webglcontextlost',()=>setTimeout(()=>loss.restoreContext(),170),{once:true})
   loss.loseContext()
   while(gl.isContextLost()||api.state().lost||api.state().recoveries===state.recoveries){
    if(performance.now()-start>26000)throw Error('restore timed out')
    await new Promise(requestAnimationFrame)
   }
   const end=api.draw('clean')
   return {same:before===api.image(),room:end.room,flags:end.flags,ms:Math.round(performance.now()-start)}
  },shots.wait00)
  assert(report.loss.same&&report.loss.room==='clock'&&report.loss.flags.mirror&&report.loss.flags.liftDown)
  console.log('restore',report.loss)
 }
 assert.deepEqual(issues,[])
}finally{
 writeFileSync(dir+'/summary.json',JSON.stringify(report,null,2))
 await browser.close()
}
