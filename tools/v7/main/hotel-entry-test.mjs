// H+2 reception and 07 gallery. Use --images for paired stills,
// --play for first-person traversal and --profile for post-warmup frames.
// Optional shot names select stills. Test the RGBA8 fallback with --low,
// Win32 browser policy with --win and intentional GL loss with --loss.
// Ground level, flags and lens zoom may follow the six camera coordinates.
import {launch,local,errors} from '../browser.mjs'
import {groups} from '../cameras.mjs'
import {modules} from '../import.mjs'
import {walkTest} from './hotel-walk.mjs'
import {installMeter} from './linear.mjs'
import {mkdirSync,statSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const args=process.argv.slice(2),sel=args.filter(v=>!v.startsWith('--'))
const low=args.includes('--low'),win=args.includes('--win')
const job=args.find(s=>s.startsWith('--out='))?.slice(6)||('hotel-entry'+(win?'-win':'')+(low?'-low':''))
assert(/^[\w-]+$/.test(job))
const dir='checks/v7/'+job
const file=args.find(s=>s.startsWith('--target='))?.slice(9)||'dist/POOL-03-V7.html'
const {physics,frame,build,measure,layout,charts,T,workShelf,liftPlate,eastSash,bridge,baggage,nightMail}=await modules(`
  export {measure} from './src/v7/shared/survey'
  export {frame} from './src/v7/shared/world'
  export {physics} from './src/v7/shared/physics'
  export {layout} from './src/v7/shared/print-layout'
  export {charts} from './src/v7/shared/charts'
  export {build} from './src/v7/main/hotel'
  export {nightMail} from './src/v7/main/hotel/night-mail'
  export {workShelf} from './src/v7/main/hotel/lobby'
  export {liftPlate} from './src/v7/main/hotel/lift-plate'
  export {baggage} from './src/v7/main/hotel/baggage'
  export {eastSash} from './src/v7/main/hotel/gallery-glass'
  export {bridge} from './src/v7/main/hotel/bridge'
  export * as T from 'three'`)
const id='H+2',f=frame(id),g=groups[id]
const cameras={
  front:g.front,nightBell:g.nightBell,ledger142:g.ledger142,checkout:g.checkout,
  lobby:[-6.773,1.578,8.017,7.651,1.527,6.78],
  wing:[10.583,1.58,7.849,4.697,1.364,5.389],
  counterEnd:[2.384,1.576,5.023,4.632,1.19,5.432],
  rail05:[5.926,.929,6.639,6.919,.681,6.063],
  post05:[6.778,1.578,3.657,6.517,1.473,1.442],
  pigeons:[9.811,1.578,2.561,6.231,1.526,1.411],
  key05:[5.523,1.578,2.188,5.341,1.991,1.345],
  hook05:[5.523,1.578,2.188,5.341,1.991,1.345,0,{},2.44],
  letters05:[7.684,1.58,2.258,7.579,1.368,1.381],
  tray05:[7.813,.929,2.261,7.59,.458,1.423],
  clerk:[6.263,1.579,2.763,6.671,1.001,5.32],
  apron05:[5.913,.929,3.646,5.594,.525,5.172],
  teaTable:[-.232,1.579,11.564,-3.875,.641,12.45],
  eastWall:[4.351,1.579,10.168,8.575,1.154,13.142],
  baggage:[6.821,1.58,12.439,7.44,.938,13.116],
  case05:[8.534,1.58,12.243,8.463,1.062,13.14],
  mirror:g.mirror,glide:g.glide,mirrorEdge:g.mirrorEdge,
  lamp05:[3.512,1.586,14.58,3.839,1.163,15.158],
  push05:[3.889,1.58,14.706,3.82,1.196,15.15,0,{},2.2],
  release05:[3.889,1.58,14.706,3.82,1.196,15.15,0,{mirror:1},2.2],
  opened:[3.656,1.58,13.329,2.351,1.235,15.563,0,{mirror:1}],
  transom:g.transom,stair07:g.stair07,noon07:g.noon07,turn07:g.turn07,hand07:g.hand07,bridge:g.bridge,
  landing07:[13.989,2.179,-7.437,16.862,2.07,-6.13,.6],
  foot07:[17.663,3.829,-7.193,16.592,1.764,-6.026,2.25],
  well07:[19.546,3.98,-7.468,12.24,1.236,-7.286,2.4],
  loft07:[20.15,3.98,-11.178,14.596,3.174,-11.125,2.4],
  hinge07:[18.796,3.331,-3.701,18.241,2.427,-3.829,2.4],
  edge07:[19.293,3.987,-6.881,18.316,3.417,-6.077,2.4],
  cup07:[19.293,3.987,-6.881,18.281,3.394,-6.078,2.4,{},3.7],
  sill07:[20.369,3.977,-7.871,26.45,4.202,-7.428,2.4,{},2.8],
  light07:[17.267,3.977,-2.264,24.751,4.1,-5.228,2.4],
  east07:[23.181,1.58,-11.763,26.46,4.12,-11.863],
  under07:[24.441,1.573,-7.666,16.232,1.421,-8.836],
  aisle07:[13.406,1.578,-9.729,23.121,1.637,-9.745],
  low07:[18.352,1.58,-4.912,16.907,1.875,-2.532],
  exit07:[15.771,1.58,-5.091,11.272,1.534,-7.252]
}
for(const name of sel)assert(Object.hasOwn(cameras,name),'unknown camera '+name)
if(args.includes('--camera-list')){console.log(JSON.stringify(cameras));process.exit()}
const m=measure(build),rig=await physics()
const bad=[]
try{
  rig.add(id,m);rig.sync({})
  for(const [name,q] of Object.entries(cameras)){
    const [x,y,z]=f.world(q[0],q[6]??0,q[2])
    const support=rig.support(x,y,z)
    if(!support||Math.abs(support.y-y)>.004||!rig.canStand({x,y,z,yaw:0,pitch:0}))bad.push([name,support])
  }
}finally{rig.dispose()}
assert.deepEqual(bad,[],'unsupported views '+JSON.stringify(bad))
// Follow the installed work. In particular, a picture of two overlapping
// rings is insufficient evidence that a key can actually hang from a hook.
const close=(x,y,e=.00001)=>Math.abs(x-y)<=e
const origin=p=>new T.Vector3().setFromMatrixPosition(p.matrix)
const dims=p=>new T.Vector3().setFromMatrixScale(p.matrix)
const mail=measure(nightMail),rings=mail.parts.filter(p=>p.geometry?.type==='TorusGeometry')
assert.equal(rings.length,30)
const gaps=[]
for(let i=0;i<rings.length;i+=3){
  const [main,link,bow]=rings.slice(i,i+3)
  const L=link.geometry.parameters
  for(const ring of [main,bow]){
    const M=ring.original.clone().invert().multiply(link.original)
    const C=ring.geometry.parameters
    const p=new T.Vector3()
    let distance=Infinity,prev,inside=0
    for(let j=0;j<=720;j++){
      const t=j*Math.PI/360
      p.set(L.radius*Math.cos(t),L.radius*Math.sin(t),0).applyMatrix4(M)
      const d=Math.hypot(p.x,p.y)-C.radius
      distance=Math.min(distance,Math.hypot(d,p.z))
      if(j&&p.z*prev<=0&&d<0)inside++
      prev=p.z
    }
    assert.equal(inside,1,'not threaded')
    const gap=distance-C.tube-L.tube
    assert(Math.abs(gap)<.0002,'key ring clearance '+gap)
    gaps.push(gap)
  }
}
const stacks=mail.parts.filter(p=>p.kind==='box'&&close(dims(p).x,.278)&&close(dims(p).z,.202))
assert.equal(stacks.length,32)
for(const p of stacks){
  const h=origin(p).y-dims(p).y*.5
  assert([0,1,2,3].some(j=>close(h,.667+j*.298)),'loose stationery')
}
const unit=new T.Box3(new T.Vector3(-.5,-.5,-.5),new T.Vector3(.5,.5,.5))
for(let i=0;i<2;i++){
  const parts=measure(baggage(i)).parts
  const box=new T.Box3()
  for(const p of parts)box.union(unit.clone().applyMatrix4(p.matrix))
  assert(close(box.min.y,.875)&&box.max.y<=1.182)
  assert(box.min.x>-.56&&box.max.x<.56&&box.min.z>-.3&&box.max.z<.3)
  const feet=parts.filter(p=>p.kind==='cyl'&&close(dims(p).x,.036)&&close(dims(p).y,.008))
  assert.equal(feet.length,8)
  for(const part of feet)assert(close(origin(part).y-.004,.875))
}
const flex=measure(workShelf).parts.filter(p=>p.geometry?.type==='TubeGeometry'&&origin(p).y>1)
assert.equal(flex.length,2)
for(const cord of flex){
  const min=cord.geometry.boundingBox.clone().applyMatrix4(cord.original).min.y
  assert(min>=1.144&&min<=1.1447,'lamp flex at '+min)
}
const plates=measure(liftPlate)
const press=plates.joints.findIndex(j=>j.move)
assert.deepEqual(plates.joints[press].delta,[0,0,-.01])
const key=plates.parts.find(p=>p.moving===press&&p.geometry)
const bezel=plates.parts.find(p=>p.geometry?.parameters?.radius===.0368&&close(origin(p).y,0))
const {radius,tube}=bezel.geometry.parameters
const point=new T.Vector3()
const attr=key.geometry.attributes.position
for(let i=0;i<attr.count;i++){
  point.fromBufferAttribute(attr,i).applyMatrix4(key.original)
  assert(Math.hypot(point.x,point.y)+.0005<radius-tube,'button rubs inner ring')
}
const sashes=measure(eastSash).parts.filter(p=>p.mat.mat==='glass')
assert.equal(sashes.length,30)
assert.equal(sashes.filter(p=>Math.abs(p.matrix.elements[6])>.01).length,3)
for(const p of sashes)assert(close(dims(p).z,.009))
const flight=measure(bridge)
const steps=flight.walks.filter(w=>w.id.startsWith('07-step-'))
assert.equal(steps.length,16)
const trim=flight.parts.filter(p=>p.kind==='box'&&close(dims(p).x,.052)&&close(dims(p).y,.004))
assert.equal(trim.length,steps.length)
const posts=flight.parts.filter(p=>p.kind==='cyl'&&close(dims(p).x,.132)&&close(dims(p).y,.01))
assert.equal(posts.length,59)
for(const [i,t] of trim.entries()){
  const pos=origin(t),s=steps[i]
  assert(close(s.y,.15*(i+1))&&close(s.w,.334))
  assert(close(pos.y,s.y+.001)&&close(pos.x-s.x,.024-s.w/2))
  for(const p of posts){
    const v=origin(p)
    if(Math.abs(v.x-s.x)<s.w/2&&v.y<s.y+.02)assert(Math.abs(v.z)-.066-dims(t).z*.5>.02)
  }
}
await walkTest(id,'hotel',{
  '05 desk return':[[1.75,8.05],[10.64,8.05],[10.64,2.291],[3.1,2.291],[3.1,3.626]],
  '05 west to service':[[1.75,6.68],[10.64,6.68],[10.64,8.05],[12.46,8.05]],
  '05 baggage':[[1.75,12.19],[10.58,12.19],[10.58,14.46],[3.82,14.46]],
  '07 north landing':[[12.12,-7.35],[19.38,-7.35,2.4],[19.38,-12,2.4],[12.91,-12,2.4]],
  '07 south landing':[[19.38,-7.35,2.4],[19.38,-2.71,2.4],[12.91,-2.71,2.4]],
  '07 undercroft':[[12.08,-9.77],[24.4,-9.77],[24.4,-4.998],[12.08,-4.998]]
},{
  mirror:[[3.82,14.1],[3.82,1.167,15.17]],
  ledger:[[6,6.87],[6,1.18,5.631]],
  keyCabinetLip:[[5.523,2.188],[5.341,1.991,1.518]]
},[
  ['05 drawer',[5.65,3.36],[5.65,5.55]],
  ['05 luggage',[8.53,12.14],[8.53,13.58]],
  ['05 post',[7.6,2.24],[7.6,1]],
  ['07 east rail',[19.28,-7.35,2.4],[21.34,-7.35,2.4]],
  ['07 inner return',[15.16,-2.69,2.4],[15.16,-4.5,2.4]],
  ['07 glass wall',[24.44,-7.35],[26.9,-7.35]]
])
const a=charts(m),marks=[...new Map(m.parts.filter(p=>p.mat.mark).map(p=>[p.mat.mark.key,p.mat.mark])).values()]
const size=layout(marks,low)
assert.equal(size.scale,low?.79:1)
assert(a.height<=2048)
const info={atlas:[a.width,a.height,a.checksum],print:[size.w,size.h,size.scale],pixels:marks.reduce((s,t)=>s+t.w*t.h,0),
  hardware:{keyLoops:gaps.length,clearanceMicrons:gaps.length?[Math.round(1e6*Math.min(...gaps)),Math.round(1e6*Math.max(...gaps))]:[],
    stacks:stacks.length,sashes:sashes.length,posts:posts.length,steps:steps.length},
  parts:m.parts.length,solids:m.solids.length,walks:m.walks.length,lights:m.lights.length,views:Object.keys(cameras).length,shots:{}}
console.log(id,JSON.stringify(info))
if(!args.some(a=>['--images','--play','--profile','--loss'].includes(a)))process.exit()
mkdirSync(dir,{recursive:true})
info.bytes=statSync(file).size
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
  if(win)await page.addInitScript(low=>{
    Object.defineProperty(navigator,'platform',{get:()=> 'Win32'})
    Object.defineProperty(navigator,'deviceMemory',{get:()=>low?4:8})
  },low)
  const faults=errors(page)
  await page.goto(local(file)+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA,null,{timeout:35000})
  await page.evaluate(installMeter)
  const place=q=>page.evaluate(async q=>{
    const a=poolQA
    await a.place('H+2',q.slice(0,6),q[7]||{},5,q[1]-(q[6]||0));await a.wait()
    if(q[8])await a.step(108,{zoom:q[8],crouch:q[1]-(q[6]||0)<1})
    const s=a.draw('clean')
    return {calls:s.gpu.calls,tris:s.gpu.triangles,pass:s.passCount,room:s.room,light:inspectLight()}
  },q)
  if(args.includes('--images'))for(const [name,q] of Object.entries(cameras)){
    if(sel.length&&!sel.includes(name))continue
    const v=await place(q);info.shots[name]={q,...v}
    assert(!v.light.hot,'sensor hot pixel at '+name)
    console.log(name,v.room,v.calls,v.tris,v.pass,v.light.peak)
    for(const mode of args.includes('--one')?['clean']:['clean','dv','clay']){
      const path=dir+'/'+name+'-'+mode+'.png'
      const png=await page.evaluate(mode=>{
        poolQA.draw(mode)
        return mode==='dv'?null:poolQA.image()
      },mode)
      if(png)writeFileSync(path,Buffer.from(png.split(',')[1],'base64'))
      else await page.screenshot({path})
    }
  }
  if(args.includes('--play')){
    // Enter through 188, walk on foot with real acceleration, look down the
    // transom, return into 05 and operate the desk and the mirror from here.
    // Only yaw and pitch are steered after the initial placement.
    info.walk=await page.evaluate(async()=>{
      const a=poolQA,steps=new Set(),rooms=new Set()
      await a.place('H+2',[9.84,1.58,-7.35,19.3,2.985,-7.35],{},5)
      await a.wait()
      a.draw('dv')
      let frames=0,metres=0,moving
      const look=(x,y,z)=>{
        const s=a.state(),p=s.local
        a.point({yaw:Math.atan2(x-p.x,p.z-z),pitch:Math.atan2(y-p.y-s.y,Math.hypot(x-p.x,z-p.z))})
      }
      async function go(x,z,rise=0){
        const p=a.state().local,d=Math.hypot(x-p.x,z-p.z)
        look(x,1.58+rise,z)
        metres+=d
        const n=Math.ceil(d*60/2.68)
        for(let j=1;j<=n;j++){
          const s=await a.step(1,{forward:d*60/(2.68*n)},j%5===1)
          if(!s.ground)throw Error('unsupported at '+JSON.stringify(s.local))
          if(s.ground.startsWith('07-step'))steps.add(s.ground)
          rooms.add(s.room)
          if(!moving&&s.passCount===1&&s.motion.backwards>0&&s.motion.backwards<1)
            moving={x:s.local.x,z:s.local.z,progress:s.motion.backwards}
        }
        frames+=n+32
        const out=await a.step(32)
        a.draw('dv')
        if(Math.hypot(x-out.local.x,z-out.local.z,rise-out.local.y)>.02)
          throw Error('blocked before '+[x,z,rise]+' at '+JSON.stringify(out.local))
      }
      await go(19.38,-7.35,2.4)
      await go(19.38,-2.85,2.4)
      await go(15.16,-3.43,2.4)
      look(4.48,1.27,15.199)
      await a.step(48,{zoom:3.8},true)
      const early=a.draw('dv')
      await a.step(120,{zoom:3.8},true)
      const transom=a.draw('dv')
      await go(19.38,-2.85,2.4)
      await go(19.38,-7.35,2.4)
      await go(12.12,-7.35)
      await go(1.75,-7.35)
      await go(1.75,6.68)
      await go(6,6.68)
      look(6,1.18,5.631)
      const log=await a.step(10)
      await a.step(80,{use:true})
      const signed=a.draw('dv')
      await go(10.64,6.68)
      await go(10.64,2.29)
      await go(5.523,2.188)
      look(5.341,1.991,1.345)
      await a.step(84,{zoom:2.44},true)
      await go(10.64,2.29)
      await go(10.64,8.05)
      await go(3.82,8.05)
      await go(3.82,14.1)
      look(3.82,1.167,15.17)
      const off=await a.step(12)
      const mid=await a.step(46,{use:true},true)
      const opened=await a.step(58,{},true)
      const restore=await a.load(a.save())
      await a.wait()
      await go(1.75,14.1)
      await go(1.75,15.92)
      const car=a.draw('dv')
      return {steps:[...steps],rooms:[...rooms],frames,metres,transom:{note:transom.flags.cartNote,moving,
        early:early.motion.backwards,
        mirrorPass:transom.passCount,progress:transom.motion.backwards},ledger:[log.prompt,signed.flags.ledger],
        lift:[off.prompt,off.motion.mirror,mid.motion.mirror,opened.motion.mirror,restore.flags.mirror,car.tag]}
    })
    const {steps,rooms,transom,ledger,lift}=info.walk
    console.log(JSON.stringify(info.walk))
    assert.equal(steps.length,16)
    assert(['court','front','bridge'].every(k=>rooms.includes(k)))
    assert(transom.note&&transom.mirrorPass===1&&transom.progress>0)
    assert(transom.moving&&transom.early>0&&transom.early<1)
    assert(ledger[0].includes('142')&&ledger[1])
    assert(lift[0].includes('第二个开门键')&&lift[1]===0&&lift[2]>0&&lift[2]<1)
    assert(lift[3]===1&&lift[4]===1&&lift[5]==='H')
  }
  if(args.includes('--profile')){
    info.profile={}
    for(const name of ['front','key05','mirror','stair07','bridge','hand07','transom']){
      await place(cameras[name])
      await page.evaluate(()=>{
        const a=poolQA
        a.draw('dv');a.play();a.resetTiming()
      })
      await page.waitForFunction(()=>poolQA.state().samplesMs.length>=80,null,{timeout:30000})
      const data=await page.evaluate(()=>{
        const a=poolQA
        a.pause()
        const s=a.state(),t=s.samplesMs.slice(16).sort((a,b)=>a-b)
        const quantile=k=>+t[Math.ceil(t.length*k)-1].toFixed(2)
        return {p50:quantile(.5),p95:quantile(.95),max:quantile(1),frames:t.length,
          programs:s.programs,buffers:s.buffers,pass:s.passCount,calls:s.gpu.calls,tris:s.gpu.triangles,
          lost:s.lost,recoveries:s.recoveries}
      })
      assert(data.frames>=64&&data.p50>0&&!data.lost&&!data.recoveries)
      info.profile[name]=data
      console.log(name,'p50',data.p50,'p95',data.p95,'calls',data.calls,'tris',data.tris)
    }
  }
  if(args.includes('--loss')){
    info.recovery={}
    for(const name of ['mirror','bridge']){
      await place(cameras[name])
      const before=await page.evaluate(()=>{
        const gl=document.getElementById('screen').getContext('webgl2')
        const ext=gl.getExtension('WEBGL_lose_context')
        const s=poolQA.draw('clean')
        gl.canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),255),{once:true})
        ext.loseContext()
        return {room:s.room,pose:s.pose,n:s.recoveries}
      })
      await page.waitForFunction(n=>poolQA.state().recoveries>n&&!poolQA.state().lost,before.n,{timeout:30000})
      const after=await page.evaluate(()=>{
        const s=poolQA.draw('clean')
        return {room:s.room,pose:s.pose,n:s.recoveries,light:inspectLight()}
      })
      assert.equal(after.room,before.room)
      assert.deepEqual(after.pose,before.pose)
      assert(after.light.peak>.02&&after.light.dark<.07&&!after.light.hot)
      info.recovery[name]={before,after}
      console.log('WebGL restored',name,after.n)
    }
  }
  assert.deepEqual(faults,[])
}finally{
  await browser.close()
  writeFileSync(dir+'/results.json',JSON.stringify(info,null,2))
}
