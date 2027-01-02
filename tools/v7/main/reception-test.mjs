// First playable shot, remade in place. --images captures registered tripods
// from the local single-file game. --play runs the traversals and interactions.
// node tools/v7/main/reception-test.mjs --images --play --profile --loss
// Add --win --low for the Windows policy with the smaller texture budget.
// --target=... substitutes the browser build only. Measurements and path
// checks always belong to the source in this checkout.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync,statSync} from 'node:fs'
import {launch,local,errors} from '../browser.mjs'
import {modules} from '../import.mjs'
import {groups} from '../cameras.mjs'
import {installMeter} from './linear.mjs'
const args=process.argv.slice(2),sel=args.filter(v=>!v.startsWith('--'))
const low=args.includes('--low'),win=args.includes('--win')
const job=args.find(s=>s.startsWith('--out='))?.slice(6)||('reception'+(win?'-win':'')+(low?'-low':''))
assert(/^[\w-]+$/.test(job))
const dir='checks/v7/'+job
const file=args.find(s=>s.startsWith('--target='))?.slice(9)||'dist/POOL-03-V7.html'
const {physics,frame,rooms,hides,stations,visitorPhone,clock,issueBoard,build,measure,layout,charts,T}=await modules(`
  export {measure} from './src/v7/shared/survey'
  export {clock} from './src/v7/main/craft/occupation/stationery'
  export {visitorPhone} from './src/v7/main/craft/desk-line'
  export {issueBoard} from './src/v7/main/craft/desk-board'
  export {stations} from './src/v7/main/story/stations'
  export {frame,rooms,hides} from './src/v7/shared/world'
  export {physics} from './src/v7/shared/physics'
  export {layout} from './src/v7/shared/print-layout'
  export {charts} from './src/v7/shared/charts'
  export {build} from './src/v7/main/office'
  export * as T from 'three'`)
const id='L0',f=frame(id),g=groups.L0
const cameras={
  startup:[-16.27,1.58,2.35,-16.27+Math.sin(1.351),1.58-Math.tan(.031),2.35-Math.cos(1.351)],
  desk:g.desk,stamp:g.stamp,plunger:g.plunger,ballast:g.ballast,
  wide:[-12.38,1.58,5.327,-14.456,1.165,-.68],
  enter:[-16.27,1.58,2.35,-15.187,1.436,-.293],
  board:[-14.949,1.58,-2.776,-15.825,1.546,-3.46],
  counter:[-15.118,1.58,-1.826,-15.259,1.204,-.426],
  press:[-15.29,1.58,.521,-15.346,1.143,-.256,0,{},3.74],
  trayback:[-16.299,1.58,-2.898,-16.23,1.525,-.431,0,{},2.76],
  turn:[-12.42,1.58,-3.181,-14.912,1.299,-.402],
  teller:[-15.48,1.58,-1.934,-15.04,1.459,-.1],
  spare:[-15.295,.929,-1.937,-15.494,.746,-1.106],
  cabinet:[-15.455,1.58,-2.544,-15.594,1.638,-3.446],
  book:[-15.733,1.58,-2.898,-16.177,1.634,-3.417,0,{},2.72],
  brass:[-15.16,1.58,-2.558,-15.357,1.553,-3.414,0,{},3],
  paper:[-15.533,1.58,.604,-15.389,1.135,-.127,0,{},2.52],
  tray:[-16.015,1.163,.597,-15.434,1.143,-.309],
  ringing:[-14.756,1.58,.564,-14.802,1.145,-.08,0,{},3.19],
  receiver:[-13.911,1.58,.652,-14.07,1.203,-.131],
  line041:[-13.911,1.58,.652,-14.061,1.194,-.104,0,{},2.69],
  handpiece:[-14.466,1.58,.634,-14.138,1.213,-.129,0,{},3.56],
  keypad:[-14.046,1.58,.515,-14.011,1.201,-.067,0,{},3.61],
  cord:[-14.435,1.58,.532,-14.217,1.133,-.121,0,{},3.11],
  offer:[-13.213,1.58,.712,-13.711,1.21,-.155,0,{},2.3],
  lip:[-13.267,.929,.674,-14.331,1.061,.16,0,{},2.21],
  form:[-16.365,1.58,.602,-16.23,1.593,-.431,0,{},1.98],
  reverse:[-6.327,1.58,1.383,-14.897,1.49,.847],
  queue:[-8.066,1.58,2.655,-9.597,.681,5.037],
  shell:[-9.299,.929,3.843,-9.523,.554,5.178,0,{},1.82],
  cover:[-9.283,1.58,1.18,-9.285,.611,-.418],
  opening:[-7.931,1.58,.67,-7.445,2.915,-1.25],
  capital:[-8.64,1.58,3.978,-7.544,3.051,3.815],
  socket:[-7.452,.929,2.481,-7.499,.392,3.574,0,{},2.1],
  frame:[-7.933,1.58,1.846,-5.35,1.885,2.375],
  clocked:[-6.754,1.58,2.876,-5.889,2.16,3.43],
  second:[-6.728,1.58,3.265,-5.874,2.145,3.458,0,{},2.26],
  rim:[-6.351,1.58,2.657,-5.839,2.143,3.436,0,{},2.36],
  waiting:[-6.33,1.58,4.417,-10.14,1.176,4.483],
  powered:[-13.354,1.58,1.276,-14.908,1.365,-.189,0,{l0Fuse:1,l0Seen:1,l0C:1,l0Key:1,power:1}],
}
for(const n of sel)assert(Object.hasOwn(cameras,n),'Unknown camera '+n)
if(args.includes('--camera-list')){console.log(JSON.stringify(cameras));process.exit()}
const survey=measure(build),rig=await physics(),bad=[]
assert.deepEqual([rooms.desk.w,rooms.desk.d,rooms.desk.h],[13.2,9.6,3.15])
assert.deepEqual(rooms.desk.doors.map(d=>[d.o,d.width,d.x,d.z]),[
  ['west',2.4,-18.9,1.2],['copy',2.4,-12.3,-3.6],['hall',2.4,-5.7,1.2],['meet',2.4,-12.3,6]])
const routes=[
  [[-19.78,1.2],[-4.82,1.2]],
  [[-12.3,-4.47],[-12.3,6.81]],
  [[-16.27,2.35],[-16.27,1.08],[-18.035,1.08],[-18.035,-2.926],[-12.3,-2.926],[-12.3,1.08],[-16.27,1.08]],
  [[-13.949,.619],[-15.508,.619],[-15.508,1.2],[-12.266,1.2],[-12.266,-2.823],[-15.344,-2.823]]
]
let samples=0,metres=0
function walk(path,low){
  rig.posture(low)
  const from=([x,z])=>f.pose({x,y:0,z,yaw:0,pitch:0})
  let prev=from(path[0])
  const p={...prev}
  assert(rig.canStand(p)&&rig.support(p.x,p.y,p.z))
  for(const dest of path.slice(1).map(from)){
    const d=Math.hypot(dest.x-prev.x,dest.z-prev.z),n=Math.ceil(d/.037)
    const dx=(dest.x-prev.x)/n,dz=(dest.z-prev.z)/n
    for(let j=1;j<=n;j++){
      assert(rig.move(p,dx,dz,low)&&Math.abs(p.y)<.001)
      const gap=Math.hypot(p.x-prev.x-j*dx,p.z-prev.z-j*dz)
      assert(gap<.003,'stuck '+JSON.stringify(f.pose(p,true)))
      samples++
    }
    prev=dest;metres+=d
  }
}
mkdirSync(dir,{recursive:true})
try{
  rig.add(id,survey);rig.sync({})
  for(const path of routes)for(const q of [path,path.slice().reverse()])for(const low of [false,true])walk(q,low)
  rig.posture(false)
  for(const [name,q] of Object.entries(cameras)){
    const [x,y,z]=f.world(q[0],0,q[2]),support=rig.support(x,y,z)
    if(!support||Math.abs(support.y-y)>.001||!rig.canStand({x,y,z,yaw:0,pitch:0}))bad.push(name)
  }
}finally{rig.dispose()}
assert.deepEqual(bad,[],'Unsupported views '+bad)
// Work on transformed survey dimensions in metres, independent of the
// material preview. Sample the real tube vertices after contact flattening.
const pos=p=>new T.Vector3().setFromMatrixPosition(p.matrix)
const size=p=>new T.Vector3().setFromMatrixScale(p.matrix)
const near=(n,ref,tol=.00002)=>Math.abs(n-ref)<=tol
const phone=measure(visitorPhone).parts,wire=[]
const keys=phone.filter(p=>p.mat.mark?.key.startsWith('visitor-key-'))
assert.equal(keys.map(p=>p.mat.mark.key.at(-1)).join(''),'123456789*0#')
for(const p of keys){
  const n=new T.Vector3(0,0,1).transformDirection(p.matrix)
  assert(n.y>.96&&n.z>.22&&n.z<.25)
}
assert.equal(phone.filter(p=>p.kind==='cyl'&&near(pos(p).y,.003)&&near(size(p).y,.006)).length,4)
for(const p of phone.filter(p=>p.geometry?.type==='TubeGeometry')){
  const g=p.geometry,{path,radius}=g.parameters,v=g.attributes.position
  let min=1,contacts=0,gap=1
  for(let i=0;i<v.count;i++){
    const y=new T.Vector3().fromBufferAttribute(v,i).applyMatrix4(p.original).y
    min=Math.min(min,y);contacts+=y<.0004
  }
  assert(min>=0&&min<.00015&&contacts>=5)
  const points=path.getSpacedPoints(720),length=path.getLength()
  for(let i=0;i<points.length;i++)for(let j=0;j<i-4*radius*720/length;j++)
    gap=Math.min(gap,points[i].distanceTo(points[j])-2*radius)
  assert(gap>.001,'wound lead intersects itself')
  wire.push({radius,min,contacts,gap,length})
}
assert.equal(wire.length,2)
assert(wire[0].length>1.18&&wire[1].length>.14)
const t=stations.deskBell,plunger=survey.joints.find(j=>j.key==='deskBell')
assert.deepEqual(plunger.delta,[0,-.011,0])
assert(near(plunger.origin[0],t.x)&&near(plunger.origin[1]+.09,t.y)&&near(plunger.origin[2],t.z))
const hands=measure(clock).parts.filter(p=>p.kind==='box'&&near(size(p).z,.0017))
assert.equal(hands.length,3)
const minute=10+32/60
for(const [j,q] of [(11+minute/60)/12,minute/60,32/60].entries()){
  const p=hands[j],v=new T.Vector3(0,1,0).transformDirection(p.matrix)
  assert(near(v.x,Math.sin(2*Math.PI*q))&&near(v.y,Math.cos(2*Math.PI*q)))
  assert(near(pos(p).z,.055+.004*j))
}
const board=measure(issueBoard).parts
const pins=board.filter(p=>p.kind==='cyl'&&near(size(p).y,.031))
const loops=board.filter(p=>p.geometry?.type==='TorusGeometry')
const digits=board.filter(p=>p.mat.mark?.key.startsWith('reception-digit-'))
assert.equal(pins.length,24);assert.equal(loops.length,16)
const missing=[]
for(const [j,p] of pins.entries()){
  const {x,y,z}=pos(p),q=loops.find(a=>Math.abs(pos(a).x-x)<.001&&near(pos(a).y,y-.0118))
  if(q){
    const {radius,tube}=q.geometry.parameters
    assert(near(pos(q).y+radius-tube,y+size(p).x/2)&&Math.abs(pos(q).z-z)<.0001)
  }else missing.push(j+31)
  const texts=digits.filter(a=>Math.abs(pos(a).x-x)<.04&&Math.abs(pos(a).y-y)<.14)
  assert.equal(texts.map(a=>a.mat.mark.key.at(-1)).join(''),('0'+(31+j)).repeat(q?2:1))
}
assert.deepEqual(missing,[33,35,37,41,44,46,48,52])
const posts=survey.solids.filter(p=>p.id==='desk:column')
const lights=survey.lights.filter(p=>p.id?.startsWith('desk:'))
assert.equal(posts.length,4);assert(lights.length>=6)
for(const p of posts){
  const cap=survey.parts.find(a=>near(size(a).x,.524)&&near(pos(a).x,p.x)&&near(pos(a).z,p.z))
  assert(cap&&near(pos(cap).y+size(cap).y/2,3.144))
  for(const l of lights)assert(Math.abs(l.x-p.x)>.262+l.w/2||Math.abs(l.z-p.z)>.262+l.d/2)
}
const atlas=charts(survey)
const marks=new Map()
for(const {mat} of survey.parts)if(mat.mark)marks.set(mat.mark.key,mat.mark)
const {w,h,scale}=layout([...marks.values()],low)
assert.equal(scale,low?.79:1)
const report={target:file,samples,metres:+metres.toFixed(3),wire,missing,atlas:[atlas.width,atlas.height,atlas.checksum],paper:[w,h,scale],marks:marks.size,
  parts:survey.parts.length,blocks:survey.solids.length,sources:survey.lights.length,poses:Object.keys(cameras).length,shots:{}}
console.log(id,JSON.stringify(report))
if(!args.some(v=>['--play','--images','--profile','--loss'].includes(v)))process.exit()
report.bytes=statSync(file).size
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
  const faults=errors(page)
  if(win)await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=> 'Win32'}))
  const start=Date.now()
  await page.goto(local(file)+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA)
  report.init=Date.now()-start
  await page.evaluate(installMeter)
  report.host=await page.evaluate(()=>{
    const gl=document.querySelector('#screen').getContext('webgl2')
    const info=gl.getExtension('WEBGL_debug_renderer_info')
    return {platform:navigator.platform,renderer:gl.getParameter(info?.UNMASKED_RENDERER_WEBGL??gl.RENDERER),
      parallel:!!gl.getExtension('KHR_parallel_shader_compile')}
  })
  const place=q=>page.evaluate(async q=>{
    const a=poolQA
    await a.place('L0',q.slice(0,6),q[7]||{},5,q[1])
    await a.wait()
    if(q[8])await a.step(84,{zoom:q[8],crouch:q[1]<1.1})
    return a.draw('clean')
  },q)
  if(args.includes('--images'))for(const [name,q] of Object.entries(cameras)){
    if(sel.length&&!sel.includes(name))continue
    const base=await place(q)
    assert.equal(base.room,'desk')
    const checksum=base.stats.find(z=>z.id==='L0').checksum
    if(!args.some(s=>s.startsWith('--target=')))assert.equal(checksum,atlas.checksum,'stale L0 charts')
    report.loaded=checksum
    assert(Math.hypot(base.local.x-q[0],base.local.z-q[2])<.003)
    const take=report.shots[name]={q,pose:base.pose,time:base.time,eye:base.y,calls:base.gpu.calls,triangles:base.gpu.triangles,pass:base.lastPlane,programs:base.programs}
    for(const mode of (args.includes('--one')?['clean']:['clean','clay','dv'])){
      const {pose,time,eye,light,png}=await page.evaluate(mode=>{
        const s=poolQA.draw(mode)
        return {pose:s.pose,time:s.time,eye:s.y,light:mode==='dv'?null:inspectLight(),png:mode==='dv'?null:poolQA.image()}
      },mode)
      assert.deepEqual([pose,time,eye],[take.pose,take.time,take.eye])
      if(light){
        assert(light.hot===0&&light.peak>.02&&light.peak<8&&light.ev>0&&light.dark<.07,name+' peak '+light.peak)
        take[mode]=light
      }
      writeFileSync(dir+'/'+name+'-'+mode+'.png',png?Buffer.from(png.split(',')[1],'base64'):await page.screenshot())
    }
    console.log(name,take.calls,take.triangles,take.clean.peak)
  }
  if(args.includes('--play')){
    const step=(n,k={},r=false)=>page.evaluate(([n,k,r])=>poolQA.step(n,k,r),[n,k,r])
    report.walk=[]
    // Normal walking with inertia, no pose changes between the two
    // doorways. Feed the same Intent as movement keys, at 60 Hz.
    for(const [[x,z],[u,v]] of routes.slice(0,2)){
      const d=Math.hypot(u-x,v-z)
      const seen=new Set()
      await place([x,1.58,z,x,1.58,z-1])
      let last
      for(let i=0;i<Math.ceil(d*60/2.68+4);i+=10){
        last=await step(10,{right:(u-x)/d,forward:(z-v)/d},true)
        assert.equal(last.floor,'L0')
        seen.add(last.room)
      }
      const rooms=[...seen]
      assert.deepEqual(rooms,x===u?['copy','desk','meet']:['west','desk','hall'])
      assert(Math.hypot(last.local.x-u,last.local.z-v)<.55)
      report.walk.push({rooms,end:last.local})
    }
    // Walk into the service ledge and confirm that both the solid and
    // prompt survive the close approach without pushing the eye through.
    const t=stations.deskBell
    await place([t.x,1.58,1.05,t.x,t.y,t.z])
    let s=await step(50,{forward:1},true)
    assert(s.local.z>.47&&s.local.z<.54&&s.clip.action==='deskBell',JSON.stringify([s.local,s.clip.action]))
    s=await step(2,{use:true},true)
    assert(s.motion.deskBell>.9)
    report.bell=[s.motion.deskBell]
    s=await step(50)
    report.bell.push(s.motion.deskBell)
    assert.equal(s.motion.deskBell,0)
    report.hide=[]
    const h=hides.find(t=>t.id==='registryDesk')
    for(const [x,z] of h.fronts){
      await place([x,1.58,z,h.x,.694,h.z])
      const aim=await step(2)
      assert.equal(aim.clip.action,h.id)
      await step(1,{use:true})
      const inside=await step(130)
      assert(inside.clip.hidden&&inside.flags.l0Hide)
      await step(1,{dy:-1.3})
      await step(1,{use:true})
      const out=await step(165)
      assert(!out.flags.l0Hide&&!out.clip.hidden&&!out.clip.hold)
      report.hide.push({from:[x,z],inside:inside.local,to:out.local})
    }
    console.log('walking, bell travel and hiding',report.walk,report.bell,report.hide.length)
  }
  if(args.includes('--profile')){
    report.profile={}
    for(const name of ['startup','enter','plunger','line041','cabinet']){
      await place(cameras[name])
      await page.evaluate(()=>{poolQA.draw('dv');poolQA.play();poolQA.resetTiming()})
      await page.waitForFunction(()=>poolQA.state().samplesMs.length>=80,null,{timeout:30000})
      const data=report.profile[name]=await page.evaluate(()=>{
        poolQA.pause()
        const s=poolQA.state(),t=s.samplesMs.slice(16).sort((a,b)=>a-b)
        const q=k=>+t[Math.ceil(k*t.length)-1].toFixed(2)
        return {p50:q(.5),p95:q(.95),max:q(1),frames:t.length,programs:s.programs,
          buffers:s.buffers,pass:s.passCount,calls:s.gpu.calls,tris:s.gpu.triangles,
          recoveries:s.recoveries,lost:s.lost}
      })
      assert(data.frames>=64&&data.p50>0&&!data.recoveries&&!data.lost)
      console.log(name,data.p50,data.p95,data.calls,data.tris)
    }
  }
  if(args.includes('--loss')){
    const before=await place(cameras.line041)
    await page.evaluate(()=>{
      const gl=document.querySelector('#screen').getContext('webgl2')
      const ext=gl.getExtension('WEBGL_lose_context')
      gl.canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),250),{once:true})
      ext.loseContext()
    })
    await page.waitForFunction(n=>poolQA.state().recoveries>n&&!poolQA.state().lost,before.recoveries,{timeout:30000})
    const after=report.loss=await page.evaluate(()=>{
      const s=poolQA.draw('clean')
      return {room:s.room,pose:s.pose,n:s.recoveries,light:inspectLight()}
    })
    assert.deepEqual([after.room,after.pose],[before.room,before.pose])
    assert(after.light.peak>.02&&after.light.dark<.07&&!after.light.hot)
    console.log('restored',after.n)
  }
  assert.deepEqual(faults,[])
}finally{writeFileSync(dir+'/report.json',JSON.stringify(report,null,2));await browser.close()}
