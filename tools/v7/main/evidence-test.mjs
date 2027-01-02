// Default mode exercises Rapier, survey and joint transforms only.
// Add --play to test an offline build in Chrome, --images to save
// DV, clean and clay frames. --low and --win select renderer paths.
// The latter simulates navigator.platform; it does not test a D3D driver.
import * as T from 'three'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {launch,errors,local} from '../browser.mjs'
import {modules} from '../import.mjs'
import {groups} from '../cameras.mjs'

const {physics,measure,frame,moon,jointVisible,jointMatrix}=await modules(`
  export {physics} from './src/v7/shared/physics'
  export {measure,jointVisible,jointMatrix} from './src/v7/shared/survey'
  export {frame} from './src/v7/shared/world'
  export {build as moon} from './src/v7/main/moon'
`)
const closeUps=['iris04','rack04','drive04','end04','visor04','clamp04','chain041','knot041','scrape041','tapeOut','after041']
const shots=Object.fromEntries(closeUps.map(id=>[id,groups['00'][id]]))
const f=frame('00'),s=measure(moon),scene=await physics()
try{
  scene.add('00',s)
  for(const [key,[x,y,z]] of Object.entries(shots)){
    const p=f.pose({x,y:0,z,yaw:0,pitch:0})
    assert(scene.canStand(p),key+' cannot stand')
    assert(scene.support(p.x,p.y,p.z),key+' missing surface')
  }
  // Walk a complete circle in either stance, then press into each
  // splayed leg and the guard. Exercise Rapier in 00's rotated frame.
  const toe=(angle,r=1.28)=>f.pose({x:-8.4+r*Math.sin(angle),y:0,z:-9.7625+r*Math.cos(angle),yaw:0,pitch:0})
  const toward=(p,to,short)=>scene.move(p,to.x-p.x,to.z-p.z,short)
  for(const crouch of [false,true]){
    const p=toe(0)
    for(let j=1;j<=256;j++){
      const to=toe(2*Math.PI*j/256)
      assert(toward(p,to,crouch))
      assert(Math.hypot(p.x-to.x,p.z-to.z)<.001,'blocked tripod route')
    }
    const hub=toe(0,0)
    for(let j=0;j<3;j++){
      const foot=toe(2*Math.PI*j/3)
      assert(toward(foot,hub,crouch))
      assert(Math.hypot(foot.x-hub.x,foot.z-hub.z)>1.1,'tripod foot penetration')
    }
    const edge=z=>f.pose({x:7.56,y:0,z,yaw:0,pitch:0}),visitor=edge(12.7)
    assert(toward(visitor,edge(15),crouch))
    assert(f.pose(visitor,true).z<13.68,'cord guard penetration')
  }
  console.log('PASS 00 • two 8.04 m circuits, 512 steps, eight pushes')
}finally{scene.dispose()}

// Motion happens in floor-local coordinates. Inspect the same surfaces the
// game uses, including the tray when the label is no longer present.
const unit=new T.Box3(new T.Vector3(-.5,-.5,-.5),new T.Vector3(.5,.5,.5))
function bounds(part,u=0){
  const j=s.joints[part.moving]
  if(j&&!jointVisible(j,u))return
  const matrix=part.matrix.clone()
  if(j)matrix.premultiply(jointMatrix(j,u,new T.Matrix4()))
  return unit.clone().applyMatrix4(matrix)
}
function named(key){return s.parts.find(p=>p.mat.mark?.key===key)}
const cassette=named('00:master'),tag=named('00:badge-041')
const shell=s.parts.find(p=>p.moving===cassette.moving&&p.mat.mat==='plastic'&&p.kind==='box')
const carriage=s.parts.find(p=>s.joints[p.moving]?.key==='master'&&p.mat.mat==='steel'&&p.matrix.elements[0]>.2)
const guard=s.solids.find(b=>b.id==='cord:rail'&&b.w>9)
const guide=s.parts.find(p=>p.kind==='cyl'&&Math.abs(p.matrix.elements[12]+8.397)<.0001)
const slide=s.parts.find(p=>p.kind==='box'&&Math.abs(p.matrix.elements[12]+8.3602)<.0001)
const back=s.parts.find(p=>p.kind==='box'&&Math.abs(p.matrix.elements[12]+8.479)<.0001&&
  Math.abs(p.matrix.elements[14]+9.5575)<.0001)
const rope=s.parts.find(p=>p.moving===tag.moving&&p.geometry?.attributes.color)
const light=s.parts.find(p=>p.mat.mat==='led'&&s.joints[p.moving]?.key==='master')
assert(guard&&guide&&slide&&back&&carriage&&rope&&light&&shell&&named('00:zoom-rim')&&named('00:control'))
const size=bounds(shell).getSize(new T.Vector3())
assert(size.distanceTo(new T.Vector3(.219,.091,.037))<1e-5)
const frameT=f.world(-8.4,0,-9.7625),frameB=f.world(7.2,0,11)
assert.deepEqual([frameT,frameB].map(p=>p.map(v=>+v.toFixed(4))),[[-30.25,-16.2,29.66],[-51.0125,-16.2,45.26]])
const feet=s.parts.filter(p=>p.kind==='cyl'&&p.mat.mat==='rubber'&&p.matrix.elements[13]<.013&&
  Math.abs(Math.hypot(p.matrix.elements[12]+8.4,p.matrix.elements[14]+9.7625)-.82)<.001)
assert.equal(feet.length,3)
for(const p of feet)assert(Math.abs(bounds(p).min.y)<.0001)
const railY=guard.y*2,railZ=guard.z
const loop=s.parts.find(p=>p.moving===tag.moving&&p.geometry?.type==='TorusGeometry')
const loopFromFloor=loop.original.clone().invert()
const point=new T.Vector3(),step=new T.Matrix4()
let leastRail=1,leastLoop=1,leastGuide=1,leastShoe=1,visited=0
const line=rope.geometry.attributes.position
const metal=bounds(guide),start=bounds(tag),floor=bounds(back),runner=bounds(slide)
// The crimp and the lower loop move with the rope. Measure them once
// in their own coordinates. Also cover the interior of every face.
const clamps=s.parts.filter(p=>p.moving===tag.moving&&p.mat.mat==='steel'&&p.kind==='box'&&
  Math.abs(p.matrix.elements[13]-.644)<1e-5&&p.matrix.elements[5]>.03).map(p=>p.matrix.clone().invert())
assert.equal(clamps.length,4)
const inPart=new T.Vector3()
function sample(rest){
  leastRail=Math.min(leastRail,Math.hypot(point.y-railY,point.z-railZ)-.042)
  if(rest){
    for(const m of clamps){
      inPart.copy(point).applyMatrix4(m)
      assert(Math.max(Math.abs(inPart.x),Math.abs(inPart.y),Math.abs(inPart.z))>=.5,'rope penetrates clamp')
    }
    inPart.copy(point).applyMatrix4(loopFromFloor)
    leastLoop=Math.min(leastLoop,Math.hypot(Math.hypot(inPart.x,inPart.y)-.027,inPart.z)-.004)
  }
  visited++
}
for(let i=0;i<=180;i++){
  const u=i/180,deck=bounds(carriage,u),tape=bounds(shell,u),c=bounds(cassette,u)
  leastGuide=Math.min(leastGuide,metal.max.z-deck.min.z)
  assert(deck.min.y>metal.max.y&&deck.min.y-metal.max.y<.0002,'carrier misses the lower rail')
  assert(deck.min.z>floor.max.z&&deck.max.x<runner.min.x,'carrier fouls the well')
  const label=bounds(tag,u)
  assert.equal(!!label,u<.5);assert.equal(!!c,!!label);assert.equal(!!bounds(light,u),!!c)
  if(!c)continue
  assert(tape.min.y>=deck.max.y&&tape.max.y<1.611&&tape.min.x>deck.min.x&&tape.max.x<deck.max.x,'tape fouls guides')
  leastShoe=Math.min(leastShoe,deck.max.z-tape.min.z)
  if(u>.46)assert(label.min.z<start.min.z-.18&&label.min.y>start.min.y+.055,'no lift')
  const j=s.joints[rope.moving]
  step.copy(jointMatrix(j,u,new T.Matrix4())).multiply(rope.original)
  for(let n=0;n<line.count;n++){
    point.fromBufferAttribute(line,n).applyMatrix4(step)
    sample(i===0)
  }
}
// The chord between two outward-facing vertices can also strike the
// handrail. Check all three edge midpoints and the centroid of every face
// at rest. The subsequent transform remains rigid about the rail axis.
const vertices=[new T.Vector3(),new T.Vector3(),new T.Vector3()]
const indices=rope.geometry.index
for(let i=0;i<indices.count;i+=3){
  for(let j=0;j<3;j++)vertices[j].fromBufferAttribute(line,indices.getX(i+j)).applyMatrix4(rope.original)
  for(let j=0;j<4;j++){
    if(j<3)point.addVectors(vertices[j],vertices[(j+1)%3]).multiplyScalar(.5)
    else point.addVectors(vertices[0],vertices[1]).add(vertices[2]).multiplyScalar(1/3)
    sample(true)
  }
}
console.log('00 • 181 poses, '+visited+' braid samples, mm',Object.fromEntries(
  Object.entries({leastGuide,leastShoe,leastRail,leastLoop}).map(([key,v])=>[key,+(v*1000).toFixed(3)])))
assert(leastGuide>.020&&leastShoe>.016)
assert(leastRail>.00001&&leastRail<.0015)
assert(leastLoop>.00001&&leastLoop<.0015)

const args=process.argv.slice(2),low=args.includes('--low'),images=args.includes('--images')
const win=args.includes('--win')
const label=args.find(a=>a.startsWith('--out='))?.slice(6)||('evidence'+(low?'-low':win?'-win':''))
const dir='checks/v7/'+label
assert(/^[\w-]+$/.test(label))
if(!images&&!args.includes('--play'))process.exit(0)
if(images)mkdirSync(dir,{recursive:true})
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
  if(win)await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=> 'Win32'}))
  const faults=errors(page)
  await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA,null,{timeout:36000})
  const original=groups['00']
  const poses={...shots,...Object.fromEntries(['camera','original','badge','cord'].map(id=>[id,original[id]]))}
  const frames=[]
  const place=q=>page.evaluate(async q=>{
    const a=window.poolQA
    await a.place('00',q.slice(0,6),q[7]||{},5,q[1])
    await a.wait()
    const s=a.draw('clean')
    return {room:s.room,programs:s.programs,samples:s.samples,low:s.low,pass:s.lastPlane,
      triangles:s.gpu.triangles,calls:s.gpu.calls,stats:s.stats}
  },q)
  async function photograph(id,mode='clean'){
    const png=await page.evaluate(mode=>{
      const a=window.poolQA
      a.draw(mode)
      return mode==='dv'?null:a.image()
    },mode)
    const path=dir+'/'+id+'-'+mode+'.png'
    if(png)writeFileSync(path,Buffer.from(png.split(',')[1],'base64'))
    else await page.screenshot({path})
  }
  const modes=args.includes('--one')?['clean']:['clean','dv','clay']
  if(images)for(const [name,q] of Object.entries(poses)){
    const p=await place(q)
    console.log(name,p.room,p.triangles,p.calls,p.pass)
    frames.push({name,q,...p})
    for(const v of modes)await photograph(name,v)
  }
  // Play through both orders. Partial holds must not consume the prop,
  // reveal the other clue or alter the pose after loading.
  const tick=(count,use=false)=>page.evaluate(([n,use])=>window.poolQA.step(n,{use}),[count,use])
  const reach={master:shots.drive04,badge:original.badge}
  for(const order of [['master','badge'],['badge','master']]){
    const flags={}
    for(const id of order){
      const tape=id==='master'
      await place([...reach[id].slice(0,6),0,flags])
      let p=await tick(3)
      assert.match(p.prompt,tape?/04 机原带/:/铜牌/)
      p=await tick(tape?51:55,true)
      assert(p.progress>.95&&p.progress<1&&!p.flags[id]&&!p.motion[id])
      p=await tick(3)
      assert(!p.progress&&!p.flags[id])
      p=await tick(tape?52:56,true)
      assert.equal(p.flags[id],1)
      if(!tape)assert.equal(p.caption.includes('撞击'),!!flags.master)
      p=await tick(tape?12:16)
      assert(p.motion[id]>.34&&p.motion[id]<.48)
      if(images&&id===order[0]){
        for(const v of modes)await photograph(id+'-moving',v)
      }else await page.evaluate(()=>window.poolQA.draw('clean'))
      const saved=await page.evaluate(()=>window.poolQA.save())
      p=await tick(47)
      assert.equal(p.motion[id],1)
      const loaded=await page.evaluate(s=>window.poolQA.load(s),saved)
      flags[id]=1
      for(const k of Object.keys(flags))assert.equal(loaded.motion[k],1)
      assert.equal((await tick(3)).prompt,'')
      if(flags.master&&flags.badge)assert.match(p.objective,/05 总台/)
    }
    console.log('PASS 00',order.join(' → '),'• hold, cancel, collect, motion, save, reload')
  }
  // Sidestep across the objective at walking speed. The current room
  // probe covers the full arc without an extra planar reflection pass.
  await place(shots.iris04)
  const movement=await page.evaluate(async()=>{
    const a=window.poolQA,rows=[]
    const add=()=>{
      const s=a.draw('clean')
      rows.push({programs:s.programs,samples:s.samples,low:s.low,buffers:s.buffers,
        passes:s.passCount,z:s.local.z,lost:s.lost})
    }
    add()
    for(let i=0;i<32;i++){
      await a.step(2,{right:i<8||i>=24?1:-1})
      add()
    }
    return rows
  })
  const path=movement.map(m=>m.z),span=Math.max(...path)-Math.min(...path)
  assert(span>.7)
  for(const p of movement){
    assert(!p.lost&&!p.passes)
    if(win||low)assert(p.samples<=1)
    if(low)assert(p.low)
    assert.equal(p.programs,movement[0].programs)
    assert.deepEqual(p.buffers,movement[0].buffers)
  }
  console.log('PASS 00 side step',span.toFixed(3),'m',movement[0])
  assert.deepEqual(faults,[])
  if(images)writeFileSync(dir+'/measure.json',JSON.stringify(frames,null,2))
}finally{await browser.close()}
