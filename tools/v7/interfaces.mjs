import assert from 'node:assert/strict'
import {modules} from './import.mjs'
const {floors,frame,allowed,crossRift,links,Regions,decodeSave}=await modules("export * from './src/v7/shared/world';export * from './src/v7/shared/registry'")
for(const name of Object.keys(floors)){
  const f=frame(name)
  for(const [x,y,z] of [[0,0,0],[.2,4,-5],[3,-4,6.7]]){
    const a=f.local(...f.world(x,y,z))
    assert(Math.hypot(a[0]-x,a[1]-y,a[2]-z)<1e-5)
  }
  for(const yaw of [-2,0,.7,2.6])assert(Math.abs(f.heading(f.heading(yaw),true)-yaw)<1e-6)
}
for(const {a,b,path} of Object.values(links)){
  assert.deepEqual(a.world,path[0]);assert.deepEqual(b.world,path.at(-1))
  for(const {f,local,world} of [a,b])assert(frame(f).world(...local).every((n,i)=>Math.abs(n-world[i])<1e-4))
}
assert.deepEqual(links.J.path,[[-9.2,-11.65,12.2],[6.05,-11.65,12.2]])
assert(!allowed('bayramp',{l0Fuse:1},'bay'))
assert(!allowed('J',{},'phone')); assert(allowed('J',{power:1},'phone'))
assert(allowed('J',{power:1},'ramp')); assert(!allowed('J',{power:1},'desk'))
for(const flags of [{night:1},{l0Hatch:1},{night:1,l0Hatch:1,l0Posted:1}])assert(!crossRift('dispatch','ghost',flags))
for(const [k,from,to,flags] of [['dispatch','ghost','sorting',{night:1,l0Hatch:1}],['redial','phone','desk',{night:1,call:1}],['waterdoor','abyss','linen',{drain:1,power:1}]]){
  assert(!crossRift(k,to,flags));assert(!crossRift(k,from,{}))
  const result=crossRift(k,from,flags);assert.equal(result.room,to);assert.equal(result.cut,k!=='dispatch')
  if(k==='dispatch'){
    // The reference point is not a forced camera pose. The input tests
    // check actual yaw, pitch and stride on each side of the threshold.
    assert.equal(result.floor,'M−1')
    const p=frame(result.floor).pose(result.pose,true)
    assert(Math.hypot(p.x+8.15,p.y,p.z-9.8)<1e-5)
  }
}
assert(!crossRift('redial','phone',{call:1,night:1,power:1}))
assert(!allowed('D',{l0Fuse:1},'gate'))
assert(!allowed('E',{power:1},'stair'))
let n=0,disposals=0
const r=new Regions(async def=>{n++;await new Promise(done=>setTimeout(done,3));return{def,dispose:()=>disposals++}})
r.register('L0',async()=>({id:'L0'}));assert.throws(()=>r.register('L0',null))
await Promise.all([r.load('L0'),r.load('L0')]);assert.equal(n,1)
r.dispose();r.dispose();assert.equal(disposals,1)
const late=r.load('L0');await new Promise(resolve=>setTimeout(resolve,1));r.release('L0')
await late;assert.equal(r.active.size,0);assert.equal(disposals,2)
// Release while a provider owns temporary state, then immediately ask
// for it again. Old clear()/dispose() must finish before the second
// generation installs geometry, colliders or an event handler.
let begin,stop,peak=0,held=0,started=0,clean=0,draws=0,dropped=0
let entered=new Promise(r=>{begin=r})
let hold=new Promise(r=>{stop=r})
const bounce=new Regions(async(def,signal)=>{
  peak=Math.max(peak,++held)
  const pass=++started
  try{
    if(pass===1){begin();await hold}
    signal.throwIfAborted()
    draws++
    return {def,dispose(){dropped++}}
  }finally{clean++;held--}
})
bounce.register('L0',async()=>({id:'L0'}))
const originally=bounce.load('L0')
await entered
bounce.release('L0')
const again=Array.from({length:12},()=>bounce.load('L0'))
stop()
assert.equal(await originally,undefined)
const values=await Promise.all(again)
assert(values.every(item=>item===values[0]&&item===bounce.active.get('L0')))
bounce.dispose()
assert.deepEqual([started,peak,clean,draws,dropped],[2,1,2,1,1])
// A last-second acquisition cannot resurrect a defunct load, and an
// unrelated exception in the real provider must still reach the user.
const flips=[]
for(let i=0;i<33;i++){flips.push(bounce.load('L0'));bounce.release('L0')}
assert((await Promise.all(flips)).every(v=>!v))
assert.equal(draws,1)
bounce.register('00',async()=>{throw Error('broken feed')})
await assert.rejects(bounce.load('00'),/broken feed/)
bounce.dispose()
const save={version:7,flags:{l0C:1,power:1},floor:'L0',pose:{x:2,y:0,z:0,pitch:0,yaw:1},visited:['desk'],elapsed:33}
assert.deepEqual(decodeSave(JSON.stringify(save)),save)
assert.deepEqual(decodeSave(JSON.stringify({...save,clues:['med']})).clues,['med'])
for(const clues of [null,{},'med',[false]])assert.equal(decodeSave(JSON.stringify({...save,clues})),null)
for(const s of ['{"version":7}','broken',JSON.stringify({...save,flags:[]}),JSON.stringify({...save,version:6})])assert.equal(decodeSave(s),null)
console.log('PASS coordinate and yaw round-trip · thresholds ×16 · J / 3 rifts · gates · load races & dispose · save v7')
