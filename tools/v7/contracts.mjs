import assert from 'node:assert/strict'
import { Object3D, Vector3, Scene } from 'three'
import { floors } from '../../whitebox/v7h/model.js'
import { place, routes } from '../../whitebox/v7h/assembly.js'
import { choices, initial, advance } from '../../whitebox/v7h/caseflow.js'
import { modules } from './modules.mjs'
import { Timeline } from '../../src/v7/shared/timeline.ts'
const { origin, world, local, walkTo, riftTo, align, seams, crossing, transfer, fresh, deserialize, openSlot, Registry, Ground, Journey } = await modules(`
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
  assert(Math.abs(Math.hypot(s.nx,s.nz)-1)<1e-6)
  const q = { floor:s.basis,x:s.x - s.nx*.017,y:s.y,z:s.z - s.nz*.017,yaw:1.52,pitch:-.1 }
  const n = [s.x+s.nx*.017,s.y,s.z+s.nz*.017]
  const to = walkTo(s.id,s.basis,{power:1,repair:1})
  assert.ok(to)
  assert.equal(crossing(q,n),s.id)
  const back = transfer({...q,x:n[0],z:n[2]},to)
  assert.equal(crossing(back,local(to,world(s.basis,[q.x,q.y,q.z]))),s.id)
  assert.equal(walkTo(s.id,to,{power:1,repair:1}),s.basis)
  same(world(to,[back.x,back.y,back.z]),world(s.basis,n))
  assert.equal(back.yaw,q.yaw)
  assert.ok(routes[s.id])
}
{
  // Bundle a private floor pair in memory. The basis is mirrored and
  // second in the tuple. The far side is rotated through a quarter turn.
  const test=await modules(`
    import { passages } from './src/v7/shared/world.ts'
    import { seams } from './src/v7/shared/seams.ts'
    export { Journey } from './src/v7/shared/journey.ts'
    export { crossing } from './src/v7/shared/seams.ts'
    passages.test=['00','P−1']
    seams.push({id:'test',basis:'P−1',x:2.125,y:0,z:1.75,nx:1,nz:0,half:.9})
  `)
  const [x,y,z]=world('P−1',[2.125,0,1.75])
  for(const [floor,other,side,radius] of [['P−1','00',1,18],['00','P−1',-1,24]]) {
    const xyz=(d,w=0)=>local(floor,[x+side*d,y,z+w])
    const pose=(d,w=0)=>{
      const [x,y,z]=xyz(d,w)
      return {floor,x,y,z,yaw:.73,pitch:-.12}
    }
    assert.equal(test.crossing(pose(.01,.89),xyz(-.01,.89)),'test')
    assert.equal(test.crossing(pose(.01,.91),xyz(-.01,.91)),undefined)
    assert.equal(test.crossing(pose(-.01),xyz(.01)),undefined)
    const scene=new Scene(),save=fresh(pose(radius+.05))
    const trip=new test.Journey({scene,save},async()=>{},e=>{throw e})
    for(const id of [floor,other]){
      const [u,h,v]=local(id,[x,y,z])
      const support={id,x0:u-25,x1:u+25,z0:v-25,z1:v+25,y:h}
      trip.registry.register(id,async()=>({create:async()=>({
        floor:id,root:new Object3D(),blocks:[],supports:[support],dispose(){}
      })}))
    }
    assert(await trip.place({...save.pose}))
    await trip.prepare()
    assert.equal(scene.children.length,1)
    trip.move(-side*.1,0)
    await trip.prepare()
    assert(trip.registry.get(other)?.root.visible,'missing landing on '+other)
    trip.move(-side*(radius+.25),.31)
    const p=save.pose
    assert.equal(p.floor,other)
    same(world(other,[p.x,p.y,p.z]),[x-side*.30,y,z+.31])
    trip.move(side*.51,-.13)
    assert.equal(p.floor,floor)
    same(world(floor,[p.x,p.y,p.z]),[x+side*.21,y,z+.18])
    assert.deepEqual([p.yaw,p.pitch],[.73,-.12])
    trip.registry.dispose()
  }
  assert(!seams.some(s=>s.id==='test'))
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
// Power changes the way back, not access to the night sorting room.
for(const power of [0,1]){
  const s=path('shadow slip')
  s.flags.power=power
  assert.equal(riftTo('dispatch','L0',s.at,s.flags).to,advance(s,'dispatch').at)
  const call='dispatch repair returnN east film downE call'.split(' ').reduce(advance,s)
  const back=choices(call).map(option=>option.key)
  assert.equal(call.at,'phone')
  assert.equal(!!riftTo('redial','M1',call.at,call.flags),back.includes('redial'))
  assert.equal(walkTo('J','M1',call.flags)==='B−2',back.includes('return'))
  assert.notEqual(back.includes('redial'),back.includes('return'))
}
assert.equal(walkTo('J','M1',{}),undefined)
assert.equal(walkTo('J','B−2',{power:0}),undefined)
assert.equal(walkTo('J','M2',{power:1}),undefined)
assert.equal(walkTo('M','M−1',{}),undefined)
assert.equal(walkTo('N','M−1',{}),undefined)
const j=fresh({floor:'M1',x:-39.95,y:0,z:5.95,yaw:0,pitch:0},{power:1,film:1,roller:1})
j.areas.main.ledger=1
j.areas.mall.listen=1
assert.deepEqual(deserialize(JSON.stringify(j)),{...j,flags:{...j.flags,roller:3}})
for(const raw of ['','{','{}',JSON.stringify({...j,version:2}),JSON.stringify({...j,flags:{power:'yes'}})]) assert.equal(deserialize(raw),undefined)
for(const floor of [['M1'],null,0,'L1','__proto__'])assert.equal(deserialize(JSON.stringify({...j,pose:{...j.pose,floor}})),undefined)
// A different checkout can add a valid floor without changing schema.
// Even a direct checkpoint must not treat that slot as a fresh game.
{
  const prior=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  let raw
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:()=>raw,setItem:(_,v)=>{raw=v}
  }})
  try {
    for(const floor of ['M-1','main-annex','__proto__']){
      const original=raw=JSON.stringify({...j,pose:{...j.pose,floor}},null,2)
      const slot=openSlot()
      assert.equal(slot.stored,'unknown-floor')
      assert.equal(slot.write(j),false)
      assert.equal(raw,original)
      const reset=openSlot(true)
      assert.equal(reset.stored,undefined)
      assert.equal(reset.write(j),true)
      assert.equal(raw,JSON.stringify(j))
    }
    raw=JSON.stringify({...j,version:2})
    const pending=openSlot(true)
    assert.equal(openSlot().write(j),false)
    raw=JSON.stringify(j)
    assert.equal(pending.write(j),'changed')
  } finally {
    if(prior)Object.defineProperty(globalThis,'localStorage',prior)
    else delete globalThis.localStorage
  }
}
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
  // A failed resume inside a locked task must not fall back to a floor
  // beyond the lock. The designated arrival is validated just like a rift.
  const bad={...pose,floor:'M−1'},save=fresh(bad,{night:1}),entries=[]
  const journey=new Journey({scene,save},()=>assert.fail('Replayed an anomaly'),e=>{throw e})
  const good=Object.freeze({...bad,x:-2,y:.03,z:1})
  let anchor
  journey.registry.register('M−1',async()=>({create:async()=>({
    floor:'M−1',root:new Object3D(),blocks:[],supports:[plane],dispose(){},
    room:p=>p.x<0&&p.y===0?'sorting':'market',resumeRoom:'sorting',
    arrive:id=>id==='sorting'?anchor:undefined,entered:via=>entries.push(via)
  })}))
  anchor=good
  assert.equal(await journey.place({...bad}),false)
  assert.equal(scene.children.length,0)
  for(const invalid of [undefined,{...good,floor:'M1'},{...good,x:2},{...good,z:9},{...good,pitch:2}]){
    anchor=invalid
    await assert.rejects(journey.place({...bad},'resume'),/无效的续档落点/)
    assert.deepEqual(save.pose,bad)
    assert.equal(scene.children.length,0)
  }
  anchor=good
  assert(await journey.place({...bad},'resume'))
  assert.deepEqual(save.pose,{...good,y:0})
  assert.deepEqual(save.flags,{night:1})
  assert.deepEqual(entries,[undefined])
  journey.registry.dispose()
}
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
    finish=()=>resolve({...area('L0'),room:()=>'desk',arrive:room=>room==='desk'?{...pose,floor:'L0'}:undefined})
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
{
  // A main-building adapter can return a valid point on the wrong floor
  // or the wrong side of an office wall. Never overwrite the active save.
  const pose={floor:'M1',x:0,y:0,z:0,yaw:0,pitch:0}
  const save=fresh(pose,{night:1,film:1,call:1}),errors=[],entrances=[]
  const journey=new Journey({scene,save},async()=>{},e=>errors.push(e))
  const area=floor=>({floor,root:new Object3D(),blocks:[],supports:[plane],dispose(){}})
  journey.registry.register('M1',async()=>({create:async()=>({...area('M1'),room:()=>'phone'})}))
  const desk=Object.freeze({...pose,floor:'L0',y:.04,x:-1})
  let anchor
  journey.registry.register('L0',async()=>({create:async()=>({...area('L0'),
    room:p=>p.x<0&&p.y===0?'desk':'ghost',
    arrive:room=>{
      if(anchor instanceof Error)throw anchor
      return room==='desk'?anchor:undefined
    },entered:id=>entrances.push(id)})}))
  assert(await journey.place({...pose}))
  for(const bad of [undefined,{...desk,floor:'M1'},{...desk,x:1},{...desk,z:6},
      {...desk,yaw:NaN},{...desk,pitch:2}]) {
    anchor=bad
    await journey.rift('redial')
    assert.equal(errors.length,1)
    assert.match(errors.pop().message,/无效的异门落点 redial/)
    assert.equal(journey.active.floor,'M1')
    assert.deepEqual(save.pose,pose)
    assert.deepEqual(entrances,[])
    assert.equal(scene.children.length,1)
    assert(!journey.busy)
  }
  anchor=Error('office unavailable')
  await journey.rift('redial')
  assert.equal(errors.pop(),anchor)
  assert.equal(scene.children.length,1)
  assert.deepEqual(save.pose,pose)
  anchor=desk
  await journey.rift('redial')
  assert.deepEqual(entrances,['redial'])
  assert.deepEqual(save.pose,{...desk,y:0})
  assert.deepEqual(errors,[])
  journey.registry.dispose()
}
for(const closeAt of ['cut','create','reject']) {
  // Exit while the night door is fading to black, or after the destination
  // starts decoding. Both continuations must leave the retired scene empty.
  const pose={floor:'L0',x:0,y:0,z:0,yaw:0,pitch:0}
  const save=fresh(pose,{night:1}),errors=[],cuts=[],disposed=[]
  const gate=Promise.withResolvers(),start=Promise.withResolvers()
  const journey=new Journey({scene,save},async dark=>{
    cuts.push(dark)
    if(closeAt==='cut')await gate.promise
  },e=>errors.push(e))
  const area=floor=>({floor,root:new Object3D(),blocks:[],supports:[plane],dispose:()=>disposed.push(floor)})
  const {registry}=journey
  let imports=0
  registry.register('L0',async()=>({create:async()=>({...area('L0'),room:()=>'ghost'})}))
  registry.register('M−1',async()=>{
    imports++
    return {create:async({signal})=>{
      start.resolve(signal)
      await gate.promise
      return {...area('M−1'),room:()=>'sorting',arrive:()=>({...pose,floor:'M−1'})}
    }}
  })
  assert(await journey.place({...pose}))
  const trip=journey.rift('dispatch')
  const visit=closeAt==='cut'?undefined:await start.promise
  registry.dispose()
  if(visit)assert(visit.aborted)
  if(closeAt==='reject')gate.reject(Error('late decode'))
  else gate.resolve()
  await trip
  assert(!journey.busy)
  assert.equal(await journey.place({...pose}),false)
  assert.equal(await registry.load('M−1'),undefined)
  assert.equal(imports,visit?1:0)
  assert.deepEqual(disposed,closeAt==='create'?['L0','M−1']:['L0'])
  assert.equal(scene.children.length,0)
  assert.deepEqual(save.pose,pose)
  assert.deepEqual(cuts,[true])
  assert.deepEqual(errors,[])
}
{
  // Only K opts into explicit staging on M1. L still draws M2 inside
  // its default 18 m radius, even when K makes a hidden request too.
  const pose={floor:'M1',yaw:0,pitch:0}
  const approach=(id,d)=>{
    const {x,y,z,nx,nz}=seams.find(s=>s.id===id)
    return {...pose,x:x-d*nx,y,z:z-d*nz}
  }
  const start=approach('L',18.01)
  const journey=new Journey({scene,save:fresh(start)},()=>{},e=>{throw e})
  const landing={id:'landing',x0:-30,x1:30,z0:-45,z1:10,y:start.y}
  const area=floor=>({floor,root:new Object3D(),blocks:[],supports:[landing],dispose(){}})
  let warm=true,throughGlass=false
  journey.registry.register('M1',async()=>({create:async()=>({...area('M1'),
    preload:id=>id==='K'?warm:undefined,sightline:id=>id==='K'&&throughGlass})}))
  journey.registry.register('M2',async()=>({create:async()=>area('M2')}))
  assert(await journey.place(start))
  await journey.prepare()
  const upper=journey.registry.get('M2')
  assert.equal(upper.root.visible,false)
  journey.move(0,.02)
  journey.stream(.01)
  assert(upper.root.visible,'K staging suppressed L default radius')
  warm=false
  assert(await journey.place(approach('K',1.76)))
  journey.stream(.16)
  assert(!upper.root.visible,'explicit false inherited the default radius')
  journey.move(0,-.02)
  journey.stream(.01)
  assert(upper.root.visible,'explicit false suppressed the 1.75 m threshold')
  journey.move(0,2)
  journey.stream(.16)
  assert(!upper.root.visible)
  throughGlass=true
  journey.stream(.01)
  assert(upper.root.visible,'explicit false suppressed a clear sightline')
  journey.registry.dispose()
}
{
  const pose={floor:'M2',x:0,y:0,z:0,yaw:0,pitch:0}
  const journey=new Journey({scene,save:fresh(pose)},()=>{},e=>{throw e})
  let preheat=true,open=false,loads=0
  const area=floor=>({floor,root:new Object3D(),blocks:[],supports:[plane],dispose(){}})
  journey.registry.register('M1',async()=>({create:async()=>{loads++;return area('M1')}}))
  journey.registry.register('M2',async()=>({create:async()=>({...area('M2'),
    preload:()=>preheat,sightline:id=>open&&id==='K'})}))
  assert(await journey.place({...pose}))
  await journey.prepare()
  const ground=journey.registry.get('M1')
  assert.equal(ground.root.visible,false,'a staged area rendered behind the walls')
  open=true
  journey.stream(.1)
  assert.equal(ground.root.visible,true,'L prefetch hid the K view')
  open=false
  journey.stream(.14)
  assert.equal(ground.root.visible,true)
  journey.stream(.02)
  assert.equal(ground.root.visible,false)
  journey.stream(7)
  assert.equal(journey.registry.get('M1'),ground,'a warm area was rebuilt')
  assert.equal(loads,1)
  preheat=false
  journey.stream(6.01)
  assert.equal(journey.registry.get('M1'),undefined)
  journey.registry.dispose()
}
{
  // A failed decode from the last visit must not interrupt the cinema,
  // or clear a new request for the same floor when the player turns back.
  const pose={floor:'M2',x:0,y:0,z:0,yaw:0,pitch:0}
  const errors=[],decodes=[]
  const journey=new Journey({scene,save:fresh(pose)},()=>{},e=>errors.push(e))
  const registry=journey.registry
  const area=floor=>({floor,root:new Object3D(),blocks:[],supports:[plane],dispose(){}})
  let warm=true
  registry.register('M2',async()=>({create:async()=>({...area('M2'),preload:id=>id==='K'&&warm})}))
  registry.register('M1',async()=>({create:({signal})=>new Promise((resolve,reject)=>decodes.push({resolve,reject,signal}))}))
  assert(await journey.place({...pose}))
  journey.stream(0)
  await Promise.resolve()
  assert.equal(decodes.length,1)
  const retired=registry.load('M1')
  warm=false
  journey.stream(6.01)
  assert(decodes[0].signal.aborted)
  warm=true
  journey.stream(0)
  await Promise.resolve()
  assert.equal(decodes.length,2)
  const current=registry.load('M1')
  assert.notEqual(current,retired)
  decodes[0].reject(Error('retired image'))
  assert.equal(await retired,undefined)
  assert.deepEqual(errors,[])
  assert.equal(registry.load('M1'),current)
  assert(!decodes[1].signal.aborted)
  const ground=area('M1')
  decodes[1].resolve(ground)
  assert.equal(await current,ground)
  assert.equal(registry.get('M1'),ground)
  assert.equal(journey.active.floor,'M2')
  warm=false
  journey.stream(6.01)
  journey.prefetch('M1')
  const live=registry.load('M1'), failure=Error('active image')
  await Promise.resolve()
  decodes[2].reject(failure)
  await assert.rejects(live,e=>e===failure)
  assert.deepEqual(errors,[failure])
  registry.dispose()
  assert.equal(scene.children.length,0)
}
const ground=new Ground({blocks:[{...plane,id:'glass',x0:-.005,x1:.005,bottom:0,top:2,transparent:true}],supports:[plane]})
const p={x:-3,y:0,z:0}
ground.move(p,7,1.2)
assert.ok(p.x<=-.315 && p.z>1.19)
assert.ok(ground.sight([-1,0],[1,0]))
assert.ok(!ground.sight([-1,0],[1,0],1.58,true))
console.log('V7 contracts OK • 9 poses • 5 seams × 2 directions • mirror ↔ rotation • 2 one-way anomalies • 32 redial states • 7 bad rift arrivals • 5 bad resume anchors • 3 shutdown races • per-passage staging, persistence, async disposal, collision')
