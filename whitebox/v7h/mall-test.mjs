import { build } from 'esbuild'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {initial,advance,choices,levelOf} from './caseflow.js'
import {data,circulation} from './revision.js'
import {circuits,ring} from './circuits.js'
const js=await build({stdin:{contents:"export {construct, floors,rooms,motion} from './model.js';export * from './mallRoutes.js';export {survey,rehearsal} from './navigation.js';export {Scene,Matrix4,Vector3} from 'three'",resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,nodePaths:[resolve('../../node_modules')]})
const T=await import('data:text/javascript;base64,'+Buffer.from(js.outputFiles[0].contents).toString('base64'))
const scene=new T.Scene();T.construct(scene);scene.updateMatrixWorld(true)
T.prepareMall()
const issues=[]
let total=0
for(const code of ['M1','M2','M−1']){
 const f=T.floors[code],nav=T.mallNav(code),rooms=f.list,base=T.anchors[code==='M1'?'foam':code==='M2'?'promenade':'market']
 const area=rooms.reduce((s,r)=>s+r.w*r.d,0)+(code==='M1'?-35.19:code==='M2'?372.162:0)
 console.log(code,rooms.length,area.toFixed(2),circulation(code).loops)
 total+=area
 for (const r of rooms){
  for(const b of rooms)if(r!==b&&Math.min(b.right,r.right)-Math.max(r.l,b.l)>.00001&&Math.min(b.b,r.b)-Math.max(b.t,r.t)>.00001)issues.push('overlap '+r.id+' '+b.id)
  for(const d of r.doors){
    if(d.tag||d.key==='foamstore')continue
    if(!nav.route(base,[d.x,d.z],false))issues.push('blocked '+d.key)
  }
 }
 for(const [name,p] of Object.entries({...T.anchors,...T.landings[code]})){
    if(name.length>1&&(name==='call'?code!=='M1':T.rooms[name]?.f!==code))continue
    if(!nav.route(base,p,false))issues.push(code+' bad anchor '+name+' '+p)
 }
 for (const [i,s] of T.attraction[code].entries()){
    try{console.log(s[0],T.trail(code,i).end.toFixed(1))}catch(e){issues.push(e.message)}
 }
 for (const [title,,ids] of circuits[code]||[])try{ring(f,nav,ids)}catch(e){issues.push(title+' '+e.message)}
 if(code==='M2'){
    for(const r of T.upperRuns(nav))if(!r.player||!r.enemy)issues.push('upper '+r.name)
    for(const s of T.upperTests)if(!nav.route(s.start,s.dest,false)||!nav.route(s.hunter,s.dest,false))issues.push('upper '+s.label)
 }
 if(code==='M1'){
    try{
     for(const run of T.shopRuns(nav))console.log(run.name, T.rehearsal(run,nav,3.6,false).caught)
     for(const s of T.shopTests)assert(nav.route(s.start,s.dest,false)&&nav.route(s.hunter,s.dest,false),s.label)
    }catch(e){issues.push(e.message)}
    for(const t of [0,1]){
      T.motion('weight',t);f.group.updateWorldMatrix(true,true)
      const path=T.survey(f,T).route(...T.westTrack,false)
      if(!path||((path.length===2)!==!!t))issues.push('gate '+t)
      console.log('gate',t,path?.length)
    }
    T.motion('weight',0)
 }
}
const tested=new Set()
function inspect(s){
 const id=levelOf[s.at]
 if(!T.landings[id])return
 const from=T.standAt(s)
 for(const c of choices(s)){
   const key=[s.at,from,c.key,c.path].join('/')
   if(tested.has(key))continue
   tested.add(key)
   try{
     assert.ok(from)
     const walk=T.storyWalk(id,from,c)
     assert.ok(walk?.length)
     assert.deepEqual(walk[0],from)
     assert.deepEqual(walk.at(-1),T.goalFor(id,c))
     if(!c.link&&!c.rift)assert.deepEqual(walk.at(-1),T.standAt(advance(s,c.key)))
   }catch(e){issues.push(key+' '+e.message)}
 }
}
for(const at of 'phone foam store east lab disc promenade eastLink film bride market escalator sorting parcel serviceLab'.split(' ')){
  for(const flags of [{},{night:1,call:1,repair:1},{power:1,repair:1,film:1},...(['store','foam'].includes(at)?[{roller:1}]:[])]){
    inspect({...initial(),at,flags})
  }
}
let state=initial()
for(const key of 'pool tape drain tracks deep archive copy shadow slip dispatch repair returnN east film downE roller through call redial garage power record mall cinema downK belts returnM'.split(' ')){
 state=advance(state,key)
 inspect(state)
}
console.log(tested.size,'mall guide paths')
console.log('Total',total,'rooms',Object.keys(T.rooms).length)
if(issues.length){console.log('Issues',issues);process.exitCode=1}
