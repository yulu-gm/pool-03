// L0 west and east towel racks. Check the actual folded meshes, pressed
// steel faces and navigation around each side, including the bell lure.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {launch,local,errors} from '../browser.mjs'
import {modules} from '../import.mjs'
import {installMeter} from './linear.mjs'

const args=process.argv.slice(2),low=args.includes('--low'),win=args.includes('--win')
const label=args.find(x=>x.startsWith('--out='))?.slice(6)||'shifts'+(low?'-low':win?'-win':'')
const target=args.find(x=>x.startsWith('--target='))?.slice(9)
assert(/^[\w-]+$/.test(label))
const dir='checks/v7/'+label
mkdirSync(dir,{recursive:true})
const {measure,linens,build,physics,frame,roomAt,charts,T}=await modules(`
  export {measure} from './src/v7/shared/survey'
  export {linens} from './src/v7/main/craft/linen-shelf'
  export {build} from './src/v7/main/office'
  export {physics} from './src/v7/shared/physics'
  export {roomAt,frame} from './src/v7/shared/world'
  export {charts} from './src/v7/shared/charts'
  export * as T from 'three'`)
const cams={
  cloth01:[-4.63,1.58,-9.6,5.11,1.38,-8.6],
  cloth02:[4.28,1.58,-4.31,-.76,1.3,-14.66],
  sheetFront:[2.739,1.58,-6.11,2.75,1.238,-8.55],
  sheetTurn:[3.551,1.58,-7.43,3.181,1.71,-8.22,0,{},1.92],
  sheetPins:[4.307,1.58,-7.807,3.661,1.489,-8.171,0,{},2.45],
  sheetLow:[1.7,.965,-7.65,2.181,.556,-8.45],
  handFront:[-2.832,1.58,-5.07,-2.758,1.41,-7.289],
  handHem:[-3.081,1.58,-6.35,-2.931,1.763,-6.981,0,{},1.84],
  handBack:[-2.177,1.58,-9.36,-2.53,1.446,-8.4],
  handLow:[-1.151,.944,-7.34,-2.084,.607,-7.616],
  handTray:[-2.883,.944,-6.383,-2.579,.963,-7.164,0,{},1.65],
  handHigh:[-4.379,1.58,-7.05,-3.707,2.113,-6.946,0,{},1.78],
  pressAisle:[-.089,1.58,-12.22,-.074,1.756,-6.738],
  pressBell:[1.43,1.58,-9.793,.122,2.5,-9.63,0,{},2.35],
}
writeFileSync(dir+'/cameras.json',JSON.stringify(cams,null,2))
const pieces=measure(linens),scene=measure(build),atlas=charts(scene),f=frame('L0')
const stats={checksum:atlas.checksum,faces:0,vertices:0,supported:0,minGap:Infinity,sweeps:0,stops:0,metres:0}
const stacks=pieces.parts.filter(p=>p.mat.mark?.key==='linen-return')
const stops=pieces.solids.filter(p=>p.id==='linen-shelf')
assert.equal(stacks.length,47)
assert.deepEqual(stops.map(({x,y,z,w,h,d})=>[x,y,+z.toFixed(3),w,h,d]),
    [[-2.75,1.12,-7.768,1.978,2.24,1.779],[2.75,1.12,-8.986,1.978,2.24,1.779]])
const boxes=pieces.parts.filter(p=>p.kind==='box').map(p=>p.matrix.clone().invert())
const t=new T.Triangle(),extents=[],mean=new T.Vector3(),v=mean.clone(),q=mean.clone()
for(const [index,p] of stacks.entries()){
  const g=p.geometry,points=g.attributes.position,normals=g.attributes.normal,ids=g.index.array
  assert.equal(g.boundingBox.min.y,0)
  const envelope=new T.Box3()
  for(let j=0;j<ids.length;j+=3){
    t.a.fromBufferAttribute(points,ids[j])
    t.b.fromBufferAttribute(points,ids[j+1])
    t.c.fromBufferAttribute(points,ids[j+2])
    mean.set(0,0,0)
    for(let r=0;r<3;r++)mean.add(q.fromBufferAttribute(normals,ids[j+r]))
    assert(t.getArea()>1e-10&&t.getNormal(q).dot(mean)>0,'inverted fold '+[index,j/3])
    stats.faces++
  }
  for(let j=0;j<points.count;j++){
    v.fromBufferAttribute(points,j).applyMatrix4(p.original)
    assert(Number.isFinite(v.lengthSq())&&Math.abs(q.fromBufferAttribute(normals,j).length()-1)<1e-5)
    envelope.expandByPoint(v)
    const stop=stops[+(v.x>0)]
    assert(Math.abs(v.x-stop.x)<stop.w/2&&Math.abs(v.z-stop.z)<stop.d/2)
    let seated=false
    for(const a of boxes){
      q.copy(v).applyMatrix4(a)
      if(Math.max(Math.abs(q.x),Math.abs(q.z))>.50001)continue
      assert(Math.max(Math.abs(q.x),Math.abs(q.y),Math.abs(q.z))>=.49999,'rack collision '+[index,...v.toArray()])
      if(Math.abs(q.y-.5)<1e-5)seated=true
    }
    stats.vertices++
    if(points.getY(j)===0){assert(seated,'unsupported towel '+index);stats.supported++}
  }
  for(const b of extents){
    const gap=b.distanceToPoint(envelope.clampPoint(b.getCenter(q),v))
    stats.minGap=Math.min(stats.minGap,gap)
    assert(!b.intersectsBox(envelope),'folds meet '+[extents.indexOf(b),index])
  }
  extents.push(envelope)
}
// Both direct and dogleg escapes around the two offset shelving units.
const escape=[[-6.4,-9.6],[-1.14,-9.6],[-.4,-8.953],[1.139,-7.144],[4.28,-6.91],[4.28,-2.9]]
const back=[[-6.4,-9.6],[-4.53,-9.6],[-4.53,-5.886],[4.28,-5.886],[4.28,-2.9]]
const pickup=[[-4.032,-11.82],[4.293,-11.82],[4.293,-6.921],[.641,-6.921],[0,-9.6],[-4.032,-9.6],[-4.032,-11.82]]
const rig=await physics()
const at=(x,z)=>f.pose({x,y:0,z,yaw:0,pitch:0})
try{
  rig.add('L0',scene)
  rig.sync({})
  for(const [name,q] of Object.entries(cams)){
    const p=at(q[0],q[2])
    assert.equal(roomAt('L0',q[0],q[2]),'cloth',name)
    assert(rig.canStand(p)&&rig.support(p.x,p.y,p.z),name+' camera blocked')
  }
  for(const crouch of [false,true]){
    rig.posture(crouch)
    for(const route of [escape,back,pickup])for(const path of [route,[...route].reverse()]){
      const p=at(...path[0])
      for(const [x,z] of path.slice(1)){
        const end=at(x,z),dx=end.x-p.x,dz=end.z-p.z
        const d=Math.hypot(dx,dz),n=Math.ceil(d/.035)
        for(let i=1;i<=n;i++){
          assert(rig.move(p,dx/n,dz/n,crouch)&&Math.abs(p.y)<.0001)
          stats.sweeps++
          const gap=Math.hypot(end.x-(n-i)*dx/n-p.x,end.z-(n-i)*dz/n-p.z)
          assert(gap<.002,'blocked '+JSON.stringify(f.pose(p,true)))
        }
        stats.metres+=d
      }
    }
    for(const {x,z,w,d} of stops)for(const sign of [-1,1]){
      const h=crouch?.86:1.55
      assert(!rig.line(...f.world(x-1.53,h,z),...f.world(x+1.53,h,z)))
      assert(!rig.line(...f.world(x,h,z-1.53),...f.world(x,h,z+1.53)))
      for(const [u,v] of [[0,sign],[sign,0]]){
        const p=at(x+1.43*u,z+1.43*v)
        for(let i=0;i<29;i++)rig.move(p,-.047*u,-.047*v,crouch)
        const q=f.pose(p,true)
        const gap=(q.x-x)*u+(q.z-z)*v-(u?w:d)/2
        assert(gap>.3008&&gap<.349,'body gap '+gap)
        stats.stops++
      }
    }
  }
}finally{rig.dispose()}
console.log('folds, seams, contacts, escape and retrieval',stats)
async function exercise(routes){
  const a=poolQA,{hypot,min,atan2}=Math,logs=[]
  for(const route of routes){
    const [[x,z],[u,v]]=route
    await a.place('L0',[x,1.58,z,u,1.58,v],{copy:1})
    let s=await a.wait(),n=0,total=0
    const rooms=[s.room]
    for(const [tx,tz] of route.slice(1)){
      while(++n<1350){
        const p=s.local,d=hypot(tx-p.x,tz-p.z)
        if(d<.095)break
        s=await a.step(1,{dx:p.yaw-atan2(p.x-tx,p.z-tz),dy:p.pitch,sprint:true,forward:min(1,d*3.4)})
        if(!s.ground||s.floor!=='L0'||s.lost||s.recoveries)throw Error('L0 transition')
        total+=hypot(s.local.x-p.x,s.local.z-p.z)
        if(rooms.at(-1)!==s.room){rooms.push(s.room);a.renderFrame()}
      }
      if(n>=1350)throw Error('blocked at '+JSON.stringify(s.local))
      a.renderFrame()
    }
    logs.push({rooms,n,metres:total})
  }
  // The waiting-room clue sends the porter to the test bell in this aisle.
  const lures=[]
  // First approach from the copy room, then from the far side of
  // the hall. The signal need not last for the whole of a long detour.
  for(const eye of [[-12.3,1.58,10.8,-10.5,1.58,10.8],[-15.11,1.58,1.2,-10.5,1.58,1.2]]){
    await a.place('L0',eye,{l0Chase:1,l0Seen:1,l0Wait:1,l0Fuse:1,shadow:3})
    await a.wait()
    let s=await a.step(1,{bell:true})
    const signal=s.clip.signal
    let nearest=Infinity,frame=-1,avoid=Infinity
    for(let j=1;j<=985;j++){
      s=await a.step(1,{},j%48===0)
      const {x,z}=s.clip.porter
      for(const [u,v] of [[-2.75,-7.768],[2.75,-8.986]])
        avoid=min(avoid,hypot(Math.max(0,Math.abs(x-u)-.989),Math.max(0,Math.abs(z-v)-.8895)))
      const gap=hypot(x,z+9.6)
      if(gap<nearest){nearest=gap;frame=j}
    }
    lures.push({signal,nearest,frame,avoid,stage:s.clip.stage})
  }
  return {logs,lures}
}
if(args.includes('--play')||args.includes('--images')){
  const browser=await launch()
  try{
    const p=await browser.newPage({offline:true,viewport:{width:1152,height:864}})
    const faults=errors(p)
    if(win)await p.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=>'Win32'}))
    await p.goto(local(target||'dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
    await p.waitForFunction(()=>window.poolQA)
    await p.evaluate(installMeter)
    const shots={}
    for(const [name,q] of Object.entries(cams)){
      const initial=await p.evaluate(async q=>{
        const a=poolQA
        await a.place('L0',q.slice(0,6),{},5,q[1]);await a.wait()
        if(q[8])await a.step(84,{zoom:q[8],crouch:q[1]<1.1})
        const s=a.draw('clean')
        return {room:s.room,pose:s.pose,optic:s.optic,calls:s.gpu.calls,triangles:s.gpu.triangles}
      },q)
      assert.equal(initial.room,'cloth')
      shots[name]=initial
      for(const mode of ['clean','clay','dv']){
        if(!args.includes('--images')&&mode==='dv')continue
        const r=await p.evaluate(({mode,images})=>{
          const a=poolQA,s=a.draw(mode)
          const v=inspectLight({middle:[416,332,736,532]})
          return {pose:s.pose,optic:s.optic,peak:v.peak,mid:v.patch.middle.mid,hot:v.hot,
            img:images&&mode!=='dv'?a.image().split(',')[1]:null}
        },{mode,images:args.includes('--images')})
        assert.deepEqual(r.pose,initial.pose)
        assert.deepEqual(r.optic,initial.optic)
        if(!target)assert(r.hot===0&&r.mid>.001,name+' undefined radiance '+r.peak)
        initial[mode]={peak:r.peak,mid:r.mid}
        if(args.includes('--images')){
          const path=dir+'/'+name+'-'+mode+'.png'
          if(mode==='dv')await p.screenshot({path})
          else writeFileSync(path,Buffer.from(r.img,'base64'))
        }
      }
      console.log(name,initial.calls,initial.triangles,initial.clean.peak)
    }
    const play=await p.evaluate(exercise,[escape,[...back].reverse(),pickup])
    console.log(play)
    writeFileSync(dir+'/report.json',JSON.stringify({stats,shots,play},null,2))
    assert.deepEqual(play.logs.map(t=>t.rooms),[['copy','cloth','hall'],['hall','cloth','copy'],['cloth']])
    for(const q of play.lures)assert(q.signal>10&&q.nearest<.6&&q.avoid>.19&&q.stage==='chase')
    assert(play.lures[0].frame<624)
    assert.deepEqual(faults,[])
  }finally{await browser.close()}
}
