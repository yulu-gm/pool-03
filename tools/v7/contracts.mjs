import assert from 'node:assert/strict'
import { Object3D, Vector3, Scene } from 'three'
import { floors } from '../../whitebox/v7h/model.js'
import { place, routes } from '../../whitebox/v7h/assembly.js'
import { choices, initial, advance } from '../../whitebox/v7h/caseflow.js'
import { modules } from './modules.mjs'
import { Timeline } from '../../src/v7/shared/timeline.ts'
const { origin, world, local, walkTo, riftTo, align, seams, crossing, transfer, fresh, deserialize, Registry, Ground, Journey } = await modules(`
  export * from './src/v7/shared/world.ts'
  export * from './src/v7/shared/seams.ts'
  export * from './src/v7/shared/save.ts'
  export * from './src/v7/shared/registry.ts'
  export * from './src/v7/shared/body.ts'
  export * from './src/v7/shared/journey.ts'
`)
const same = (a,b) => assert.ok(new Vector3(...a).distanceTo(new Vector3(...b)) < 1e-6, a+' vs '+b)
{
  const events=new Timeline(), fired=[]
  events.after(.9,()=>fired.push(4))
  events.after(.2,()=>fired.push(1))
  const cancel=events.after(.52,()=>fired.push('cancelled'))
  events.after(.2,()=>{cancel();fired.push(2)})
  events.after(.6,()=>fired.push(3))
  events.advance(0)
  assert.deepEqual(fired,[])
  events.advance(.7)
  assert.deepEqual(fired,[1,2,3])
  events.advance(.5)
  assert.deepEqual(fired,[1,2,3,4])
  events.after(.05,()=>fired.push('stale'))
  events.reset()
  events.advance(2)
  assert.equal(fired.length,4)
  events.after(0,()=>events.after(0,()=>fired.push(5)))
  events.after(4,()=>fired.push('future'))
  events.advance(.01)
  assert.equal(fired.length,4)
  events.advance(.01)
  assert.deepEqual(fired,[1,2,3,4,5])
  assert.throws(()=>events.after(NaN,()=>{}),RangeError)
}
for (const floor of Object.keys(origin)) {
  place(floors[floor],0)
  const root = new Object3D()
  align(root,floor)
  for(const v of [[0,0,0],[1.23,4.56,-7.89]]) {
    const a = world(floor,v)
    same(a,floors[floor].group.localToWorld(new Vector3(...v)).toArray())
    same(a,root.localToWorld(new Vector3(...v)).toArray())
    same(local(floor,a),v)
  }
}
for(const s of seams) {
  const q = { floor:'M1',x:s.x - s.nx*.017,y:s.y,z:s.z - s.nz*.017,yaw:1.52,pitch:-.1 }
  const n = [s.x+s.nx*.017,s.y,s.z+s.nz*.017]
  const to = walkTo(s.id,'M1',{power:1})
  assert.ok(to)
  assert.equal(crossing(q,n),s.id)
  const back = transfer({...q,x:n[0],z:n[2]},to)
  assert.equal(crossing(back,local(to,world('M1',[q.x,q.y,q.z]))),s.id)
  assert.equal(walkTo(s.id,to,{power:1,repair:1}),'M1')
  same(world(to,[back.x,back.y,back.z]),world('M1',n))
  assert.equal(back.yaw,q.yaw)
  assert.ok(routes[s.id])
}
const path = keys => keys.split(' ').reduce(advance,initial())
for (const [route, id, room, floor] of [
  ['shadow slip','dispatch','ghost','L0'],
  ['shadow slip dispatch repair returnN east film downE call','redial','phone','M1']
]) {
  const s=path(route)
  assert.equal(advance(s,id).at, riftTo(id,floor,room,s.flags).to)
  assert.equal(riftTo(id,floor,'wrong',s.flags),undefined)
  assert.equal(riftTo(id,floor,room,{}),undefined)
}
for(const night of [0,1]) for(const power of [0,1]) for(const call of [0,1]) for(const roller of [0,1,2,3]) {
  const flags={night,power,call,roller}
  const ref=choices({...initial(),at:'phone',flags})
  assert.equal(!!riftTo('redial','M1','phone',flags),ref.some(c=>c.key==='redial'))
}
assert.equal(walkTo('J','M1',{}),undefined)
assert.equal(walkTo('J','M2',{power:1}),undefined)
assert.equal(walkTo('N','M−1',{}),undefined)
const j=fresh({floor:'M1',x:-39.95,y:0,z:5.95,yaw:0,pitch:0},{power:1,film:1,roller:1})
j.areas.main.ledger=1
j.areas.mall.listen=1
assert.deepEqual(deserialize(JSON.stringify(j)),{...j,flags:{...j.flags,roller:3}})
for(const raw of ['','{','{}',JSON.stringify({...j,version:2}),JSON.stringify({...j,flags:{power:'yes'}})]) assert.equal(deserialize(raw),undefined)
const scene=new Scene(), registry = new Registry({scene})
let disposed=0, attempts=0, release
const recipe=async()=>({create:async()=>{ attempts++; return {floor:'M1',root:new Object3D(),dispose:()=>disposed++} }})
registry.register('M1',recipe)
assert.throws(()=>registry.register('M1',recipe),/Duplicate/)
const [a,b]=await Promise.all([registry.load('M1'),registry.load('M1')])
assert.equal(a,b)
assert.equal(attempts,1)
assert.equal(scene.children.length,1)
registry.unload('M1')
assert.equal(disposed,1)
assert.equal(scene.children.length,0)
registry.register('L0', async()=>({create:()=>new Promise(done=>{release=()=>done({floor:'L0',root:new Object3D(),dispose:()=>disposed++})})}))
const late=registry.load('L0')
await Promise.resolve()
registry.unload('L0')
release()
assert.equal(await late,undefined)
assert.equal(disposed,2)
assert.equal(scene.children.length,0)
const plane={id:'test',x0:-5,x1:5,z0:-5,z1:5,y:0}
const stages=[],pose={floor:'L0',x:1e4,y:0,z:1e4,yaw:0,pitch:0}
const travelSave=fresh(pose)
const trip=new Journey({scene,save:travelSave},()=>{},e=>{throw e})
for (const floor of Object.keys(origin)) trip.registry.register(floor,async()=>({
  create:async()=>({floor,blocks:[],supports:[plane],root:new Object3D(),dispose:()=>stages.push(floor)})
}))
assert.equal(await trip.place({...pose}),false)
assert.deepEqual(stages,['L0'])
assert.equal(scene.children.length,0)
for(const floor of Object.keys(origin)){
  assert(await trip.place({...pose,floor,x:0,z:0}))
  trip.move(.47,-.81)
  const p=travelSave.pose
  same(world(floor,[p.x,p.y,p.z]),new Vector3(...origin[floor]).add(new Vector3(.47,0,-.81)).toArray())
  assert.equal(scene.children.length,1)
}
trip.registry.dispose()
assert.equal(scene.children.length,0)
{
  // A slowly decoding office may be in the last frame of its prefetch
  // retention period when the operator dials. Do not cancel the landing.
  let finish,starts=0
  const pose={floor:'M1',x:0,y:0,z:0,yaw:0,pitch:0}
  const save=fresh(pose,{night:1,film:1,call:1})
  const cuts=[]
  const journey=new Journey({scene,save},dark=>cuts.push(dark),e=>{throw e})
  const area=floor=>({floor,root:new Object3D(),blocks:[],supports:[plane],dispose(){}})
  journey.registry.register('M1',async()=>({create:async()=>({...area('M1'),room:()=>'phone'})}))
  journey.registry.register('L0',async()=>({create:()=>new Promise(resolve=>{
    starts++
    finish=()=>resolve({...area('L0'),arrive:room=>room==='desk'?{...pose,floor:'L0'}:undefined})
  })}))
  assert(await journey.place({...pose}))
  journey.prefetch('L0')
  await Promise.resolve()
  journey.stream(5.99)
  const landing=journey.rift('redial')
  await Promise.resolve()
  assert(journey.busy)
  journey.stream(.4)
  finish()
  await landing
  assert.equal(starts,1)
  assert.equal(save.pose.floor,'L0')
  assert.deepEqual(cuts,[true,false])
  assert.equal(scene.children.length,1)
  journey.registry.dispose()
}
const ground=new Ground({blocks:[{...plane,id:'glass',x0:-.005,x1:.005,bottom:0,top:2,transparent:true}],supports:[plane]})
const p={x:-3,y:0,z:0}
ground.move(p,7,1.2)
assert.ok(p.x<=-.315 && p.z>1.19)
assert.ok(ground.sight([-1,0],[1,0]))
assert.ok(!ground.sight([-1,0],[1,0],1.58,true))
console.log('V7 contracts OK • 9 poses • 5 seams × 2 directions • 2 one-way anomalies • 32 redial states • persistence, async disposal, collision')
