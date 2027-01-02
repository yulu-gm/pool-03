// P−1 contact and linkage regressions. No browser, asset bake or test
// collision boxes: the measurements come from the production module.
import assert from 'node:assert/strict'
import {modules} from '../import.mjs'

const {physics,measure,frame,build,poolActions,waterAt,lockerTravel,sumpPhase,
  Matrix4,Vector3,jointMatrix,jointShape,jointVisible}=await modules(`
  export {Matrix4,Vector3} from 'three'
  export {physics} from './src/v7/shared/physics'
  export {measure,jointMatrix,jointShape,jointVisible} from './src/v7/shared/survey'
  export {frame} from './src/v7/shared/world'
  export {build,poolActions,waterAt} from './src/v7/main/pools'
  export {lockerTravel} from './src/v7/main/pools/data'
  export {sumpPhase} from './src/v7/main/pools/spout'
`)
const s=measure(build),f=frame('P−1')
const pose=(x,z)=>f.pose({x,y:0,z,yaw:0,pitch:0})
const local=p=>f.local(p.x,p.y,p.z)
const xyz=(part,k=0)=>{
  const p=new Vector3().setFromMatrixPosition(part.original??part.matrix)
  if(part.moving>=0)p.applyMatrix4(jointMatrix(s.joints[part.moving],k,new Matrix4()))
  return p
}
const close=(v,expected,tol=.00001)=>assert(Math.abs(v-expected)<=tol,v+' != '+expected)
const marks=key=>s.parts.filter(p=>p.mat.mark?.key===key)
const jacket=marks('pool:17 jacket')[0]
close(xyz(jacket).distanceTo(new Vector3(...poolActions.tape)),0,.001)
assert(jointVisible(s.joints[jacket.moving],.499))
assert(!jointVisible(s.joints[jacket.moving],.50))
assert.equal(marks('pool:25 archive').length,4)

// Check the centre of the actual needle against the water simulation.
// On this X-reflected floor positive local roll reads clockwise.
const needle=s.parts.find(p=>p.kind==='mesh'&&s.joints[p.moving]?.key==='drain'&&p.geometry.type==='CylinderGeometry')
const pivot=new Vector3(...s.joints[needle.moving].origin)
const door=s.solids.find(b=>b.id==='locker-door-17')
for(let i=0;i<=120;i++){
  const k=i/120,dir=xyz(needle,k).sub(pivot)
  const head=(.5+Math.atan2(-dir.x,dir.y)/(1.5*Math.PI))*8*.3048
  const water=waterAt(-2,0,k)
  close(head,water.level-water.bottom)
  // A stalled door must still leave the recording accessible. Test its
  // sleeve against the most restrictive angle as well as the normal sweep.
  if(k>=.5)continue
  const p=xyz(jacket,k)
  assert(p.y+.071<1.367)
  for(const locker17 of [0,k,1]){
    const d=jointShape(door,s.joints,{locker17})
    const dist=Math.abs((p.x-d.x)*Math.sin(d.yaw)+(p.z-d.z)*Math.cos(d.yaw))
    assert(dist>d.d/2+.121,'Transfer clips the locker door')
  }
}
const bead=s.parts.find(p=>s.joints[p.moving]?.key==='sumpDrop')
close(xyz(bead).distanceTo(new Vector3(8.465,.695,9.827)),0)
close(xyz(bead,1).y,.273)
const fall=Math.sqrt(2*.422/9.81)
for(const hit of [.34,1.42,3.15,4.38,6.18]){
  const before=sumpPhase(hit-.000001),after=sumpPhase(hit+.000001)
  assert.equal(after.cycle,before.cycle+1)
  close(before.y,1)
  close(after.y,0)
  close(sumpPhase(hit-.5*fall).y,.25)
  close(sumpPhase(hit-fall).y,0)
}
console.log('P−1 · 121 dial and water levels · 180 sleeve clearances · 5 gravity drops across 2 cycles')

const scene=await physics()
const line=(from,to)=>scene.line(...f.world(...from),...f.world(...to))
try{
  scene.add('P−1',s)
  scene.sync({})
  assert(line([3.103,1.58,13.132],poolActions.tape))
  let stops=0,samples=0
  // A tangent ray just clears the edge of the ajar door, but its free end
  // used to cross a standing visitor on the way to the released position.
  const entries=[]
  for(let i=0;i<=10;i++)for(let j=0;j<=12;j++){
    const x=2.74+.02*i,z=13.32+.02*j
    if(scene.canStand(pose(x,z))&&line([x,1.58,z],poolActions.tape))entries.push([x,z])
  }
  for(const [x,z] of entries){
    const t=lockerTravel(0,1,x,z,.72,false)
    scene.sync({tape:1,locker17:t})
    assert(scene.canStand(pose(x,z)),[x,z,t].join(','))
    if(t<1)stops++
    close(lockerTravel(t,1,3.103,13.132,.72,false),1)
    samples++
  }
  assert(stops>0&&stops<samples)
  const restored=lockerTravel(0,1,2.043,13.3,0,true)
  assert(restored<1)
  scene.sync({tape:1,locker17:restored})
  assert(scene.canStand(pose(2.043,13.3)))
  let a=0
  for(let i=0;i<=44;i++){
    a=lockerTravel(a,Math.min(1,i/(.72*60)),3.103,13.132,1/60,false)
    scene.sync({tape:1,locker17:a})
    assert(scene.canStand(pose(3.103,13.132)))
  }
  close(a,1)
  // The original reports were reproducible after taking the tape and at
  // the glass face of the service record. Test a low capsule too: it can
  // slip beneath the plaque or the lower shelf without their cross-rails.
  for(const crouch of [false,true]){
    for(const x of [2.47,2.52,2.57,2.81]){
      const p=pose(3.103,13.132),q=pose(x,13.132)
      scene.move(p,q.x-p.x,0,crouch)
      close(local(p)[0],x,.003)
      scene.move(p,0,2.45,crouch)
      close(local(p)[2],14.09,.006)
      assert(scene.canStand(p))
      scene.move(p,0,-.95,crouch)
      close(local(p)[2],13.14,.007)
    }
    for(const z of [-39.48,-39.36,-39.24]){
      const p=pose(-6.77,z)
      assert(line([-6.77,crouch?.95:1.58,z],poolActions.gauge))
      scene.move(p,2.4,0,crouch)
      const x=local(p)[0]
      close(x,-7.009,.004)
      assert(scene.canStand(p))
      assert(line([x,crouch?.95:1.58,z],poolActions.gauge))
      scene.move(p,-.24,0,crouch)
      close(local(p)[0],-6.769,.005)
    }
  }
  scene.remove('P−1')
  assert.equal(scene.count,0)
  console.log('P−1 · 14 standing/crouched approaches · '+samples+' door-edge rays · '+stops+' safe stops · restore and resume clear')
} finally {scene.dispose()}
