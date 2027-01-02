import assert from 'node:assert/strict'
import {modules} from './import.mjs'
import {atlasKey,zoneAudio} from './ownership.mjs'
// No partner checkout or retail scene is required. Register three empty
// test providers, then exercise the very same streaming service and frame
// transform used by the packaged game.
const {providers,frame,Regions,decodeSave,streaming}=await modules(`
  export {providers} from './src/v7/app/providers'
  export * from './src/v7/shared/registry'
  export * from './src/v7/shared/world'
  export * from './src/v7/app/stream'`)
assert.equal(atlasKey('L0','office'),'main/office')
assert.equal(atlasKey('M1','mall/west'),'mall/west')
for(const entry of [['M1','west'],['M1','main/office'],['M−1','mall/../x'],['L0','mall/west'],['M2','mall/a/b']]){
  assert.throws(()=>atlasKey(...entry))
}
const bed={bed:'v7/mall/test',wet:.14,gain:.19,decay:.64}
assert.deepEqual(zoneAudio('M1',{ambience:bed,beds:[bed.bed,'v7/mall/test2']}),['v7/mall/test.mp3','v7/mall/test2.mp3'])
assert.throws(()=>zoneAudio('P−1',{ambience:bed}))
const no=()=>{throw Error('unexpected anomaly')}
assert.throws(()=>providers(()=>{},no,add=>add('L0',no)),/owner/)
const ids=new Set(),out=[],drops=[],snap={}
const regions=new Regions(async def=>{
  const hooks=def.connect?.({rift:no})??{}
  hooks.restore?.(snap[def.id])
  out.push(def.id)
  return {def,hooks,dispose(){
    snap[def.id]=hooks.snapshot?.()
    hooks.dispose?.()
    drops.push(def.id)
  }}
})
const a=frame('M1'),b=frame('M2')
const landing=a.world(3.72,0,1.325)
providers((id,p)=>{regions.register(id,p);ids.add(id)},no,(add)=>{
  for(const id of ['M1','M2','M−1'])add(id,async()=>({
    id,build:()=>{},ambience:bed,
    approaches:id==='M1'?[{to:'M2',at:a.local(...landing),radius:4.46,when:f=>f.enabled}]:id==='M2'?[{to:'M1',at:b.local(...landing),radius:4.46}]:[],
    connect(){let n=0;return {
      restore:v=>{n=v?.pulses??0},update(){n++},snapshot:()=>({pulses:n})
    }}
  }))
})
assert.equal(ids.size,12)
const events=[]
const stream=streaming(regions,ids,e=>events.push(e.message))
const p={x:landing[0],y:landing[1],z:landing[2],yaw:1.15,pitch:-.07}
const before={...p}
await stream.load('M1')
stream.seek('M1',p,{},'',1)
assert.deepEqual([...regions.wanted],['M1','J'])
stream.seek('M1',p,{enabled:1},'',1.3)
assert(regions.wanted.has('M2'))
await regions.load('M2')
assert(!regions.active.has('M−1'))
assert.deepEqual(p,before)
regions.active.get('M1').hooks.update()
stream.seek('M2',p,{},'',1.64)
assert(regions.wanted.has('M1'))
stream.seek('M2',{...p,x:p.x+9},{},'',2.6)
assert(!regions.wanted.has('M1')&&!regions.active.has('J'))
assert.equal(snap.M1.pulses,1)
const s=decodeSave(JSON.stringify({version:7,floor:'M2',flags:{night:1},pose:p,visited:[],elapsed:4,scenes:snap}))
assert.deepEqual(s.scenes.M1,{pulses:1})
await stream.load('M1')
assert.deepEqual(regions.active.get('M1').hooks.snapshot(),snap.M1)
assert(!regions.wanted.has('L0'))
regions.dispose()
assert.equal(drops.length,out.length)
assert.deepEqual(events,[])
for(const [to,radius] of [['L0',3],['M1',1],['M2',0],['M3',3]]){
  const q=new Regions(no)
  for(const id of ['L0','M1','M2'])q.register(id,async()=>({id,approaches:[{to,radius,at:[0,0,0]}]}))
  await assert.rejects(q.load('M1'),/Invalid ordinary/)
}
console.log('PASS · provider ownership · atlas and audio namespaces · ordinary neighbour preload, filtering, unload and re-entry · hook snapshot')
