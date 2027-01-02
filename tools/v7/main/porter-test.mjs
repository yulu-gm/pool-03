// Exercise actual L0 navigation, pose and skinned vertices at the game tick.
// This samples static collision boxes, not triangle/triangle contact or props
// in motion. Run from the package root with node tools/v7/main/porter-test.mjs.
import assert from 'node:assert/strict'
import { modules } from '../import.mjs'

const {porter,gait,incident,Pursuit,navigation,distance,heading,measure,build,
       rooms,circuits,jointShape,left,right,hip,knee,ankle,Vector3,Line3}=await modules(`
  export { porter } from './src/v7/main/porter'
  export { gait } from './src/v7/main/porter/gait'
  export { incident } from './src/v7/main/story/blackout'
  export { Pursuit } from './src/v7/main/story/pursuit'
  export { navigation,distance,heading } from './src/v7/main/story/navigation'
  export { measure,jointShape } from './src/v7/shared/survey'
  export { rooms,circuits } from './src/v7/shared/world'
  export { build } from './src/v7/main/office'
  export { left,right,hip,knee,ankle } from './src/v7/main/porter/pattern'
  export { Vector3,Line3 } from 'three'
`)

const office=measure(build)
const blocks=office.solids.map(o=>jointShape(o,office.joints,{})).filter(Boolean)
const nav=navigation(blocks)
const solids=blocks.map(o=>({
  x:o.x,z:o.z,c:Math.cos(o.yaw),s:Math.sin(o.yaw),w:o.w/2,d:o.d/2,
  bottom:o.y-o.h/2,top:o.y+o.h/2,id:o.id
})).filter(o=>o.top>.0001&&o.bottom<2.85)

const model=porter(), [body,shadow]=model.root.children
assert.ok(body.isMesh&&shadow.isMesh)
const rig=gait(), {position,joints}=body.geometry.attributes
const point=new Vector3(),other=new Vector3()
function skin(i){
  const a=joints.getX(i), b=joints.getY(i), mix=joints.getZ(i)
  point.fromBufferAttribute(position,i)
  if(mix===0||a===b)return point.applyMatrix4(rig.palette[a])
  if(mix===1)return point.applyMatrix4(rig.palette[b])
  other.copy(point).applyMatrix4(rig.palette[b])
  return point.applyMatrix4(rig.palette[a]).lerp(other,mix)
}

// A turn can tuck the fingers into the supporting leg even though every
// vertex clears the room. Use inner leg capsules to catch those deep overlaps.
const closest=new Vector3()
const legsByJoint=[],limbs=[left,right].map(id=>{
  const limb={id,x:(id===left?-1:1)*.101,thigh:new Line3(),shin:new Line3()}
  for(const i of [id+4,id+5,id+6])legsByJoint[i]=limb
  return limb
})
function updateLegs(){
  for(const {id,x,thigh,shin} of limbs){
    thigh.start.set(x,hip,0).applyMatrix4(rig.palette[id])
    thigh.end.set(x,knee,0).applyMatrix4(rig.palette[id])
    shin.start.copy(thigh.end)
    shin.end.set(x,ankle,0).applyMatrix4(rig.palette[id+1])
  }
}
function checkHand(i,q){
  const limb=legsByJoint[joints.getX(i)]
  if(!limb||q.y>limb.thigh.start.y+.09)return
  const {thigh,shin}=limb
  if(q.distanceToSquared(thigh.closestPointToPoint(q,true,closest))<.085**2||
     q.distanceToSquared(shin.closestPointToPoint(q,true,closest))<.078**2)
    assert.fail('hand or sleeve penetrated leg at '+q.toArray().join(','))
}

const dt=1/60
let poses=0,legs=0,closeups=0
function clearance(v,speed){
  rig.pose(v,poses++*dt,0)
  updateLegs()
  const nearby=solids.filter(o=>{
    const x=v.x-o.x,z=v.z-o.z
    return Math.abs(x*o.c-z*o.s)<o.w+1.5&&Math.abs(x*o.s+z*o.c)<o.d+1.5
  })
  const c=Math.cos(v.yaw),s=Math.sin(v.yaw)
  for(let i=0;i<position.count;i++){
    const p=skin(i),y=p.y
    if(!(y>=-.0001&&y<2.85))assert.fail('invalid porter height '+y+' at pose '+poses)
    checkHand(i,p)
    if(!nearby.length)continue
    const px=p.x*c+p.z*s+v.x,pz=p.z*c-p.x*s+v.z
    for(const o of nearby){
      if(y<=o.bottom+.0001||y>=o.top-.0001)continue
      const dx=px-o.x,dz=pz-o.z
      if(Math.abs(dx*o.c-dz*o.s)>=o.w-.0001||Math.abs(dx*o.s+dz*o.c)>=o.d-.0001)continue
      assert.fail(o.id+' at '+[px,y,pz].map(n=>n.toFixed(4)).join(',')+
        ' speed '+speed+' pose '+poses+' joint '+joints.getX(i))
    }
  }
}

// Isolate the same follow and move routines used in Pursuit.update. Starting
// inside each first doorway requires the ducked pose from the preceding leg.
assert.equal(circuits.length,4)
for(const speed of [3.48,2.95,2.68]){
  const start=poses
  for(const circuit of circuits)for(const backwards of [false,true]){
    const doors=circuit.map((id,i)=>rooms[id].doors.find(d=>d.o===circuit[(i+1)%circuit.length]))
    if(backwards)doors.reverse()
    const hunter=new Pursuit(nav,()=>{}),v=hunter.body
    hunter.spawn({x:0,z:0,yaw:0})
    Object.assign(v,{x:doors[0].x,z:doors[0].z,yaw:heading(doors[0],doors[1]),bend:1})
    rig.reset()
    for(const goal of [...doors.slice(1),doors[0]]){
      assert(hunter.follow(goal,false),'no route to '+goal.o)
      for(let ticks=0;ticks<2000&&distance(v,goal)>.00001;ticks++){
        hunter.move(dt,speed,false)
        clearance(v,speed)
      }
      assert(distance(v,goal)<=.00001,'unreached '+goal.o)
      legs++
    }
  }
  console.log(speed,'m/s,',poses-start,'poses clear in both directions')
}

// Confirm the full head stays inside the 66 degree default framing of the
// blackout fixture in both directions, including all frames between shots.
for(const east of [true,false]){
  const v={},frame={porter:v,lamps:[]}
  const p={x:5.26,z:1.2,y:0,yaw:(east?-1:1)*Math.PI/2,pitch:-.013}
  const upper=Math.tan(33*Math.PI/180+p.pitch)
  rig.reset()
  let bend=0
  for(let tick=0;tick<580;tick++){
    frame.time=tick*dt
    incident(frame,p,frame.time-dt,east,false,()=>{})
    bend=Math.max(0,Math.min(1,bend+dt*(nav.bend(v,v.yaw)?6.1:-2.9)))
    v.bend=Math.max(v.bend,bend)
    if(!v.visible)continue
    rig.pose(v,9+frame.time,frame.changed,Math.abs(v.x-p.x))
    updateLegs()
    let front=Infinity,top=-Infinity,bottom=Infinity
    for(let i=0;i<position.count;i++){
      const q=skin(i),depth=Math.abs(v.x-p.x)+q.z
      checkHand(i,q)
      front=Math.min(front,depth)
      top=Math.max(top,(q.y-1.58)/depth)
      bottom=Math.min(bottom,q.y)
    }
    assert(front>.10,'near clip at '+frame.time)
    assert(top<upper,'cropped crown at '+frame.time+' ratio '+top)
    assert(bottom>=-.0001&&bottom<.0035,'unplanted feet at '+frame.time)
    closeups++
  }
}
assert(closeups>380)
const snapshot={x:0,y:0,z:0,yaw:0,visible:true,speed:3.48,stride:3,bend:0}
model.update(snapshot,1,1,0,0)
assert(model.root.visible)
const resources=[body.geometry,body.material,shadow.geometry,shadow.material]
const released=new Set()
for(const resource of resources)resource.addEventListener('dispose',()=>released.add(resource))
model.invalidate()
assert.equal(released.size,resources.length)
model.update(snapshot,2,1,0,0)
assert.equal(body.geometry.attributes.position,position)
assert(body.material.uniforms.bones.value.every(m=>m.elements.every(Number.isFinite)))
model.update(undefined,3,1,0,0)
assert(!model.root.visible)
model.dispose()
console.log(poses,'chase poses,',legs,'legs,',closeups,'blackout poses, invalidation OK')
