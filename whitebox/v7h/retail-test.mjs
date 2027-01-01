// node retail-test.mjs to check the doors, staff links and common shortcuts
// against the settled whitebox with all four hide sites in place.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {resolve} from 'node:path'
import {survey,rehearsal} from './navigation.js'
import {footprints,nearest} from './clearance.js'
import {fronts} from './shelters.js'
import {retailHides} from './retailHides.js'
import {retail} from './retail.js'
import {circulation} from './revision.js'
import {circuits,ring} from './circuits.js'
const bundle=await build({stdin:{contents:"export {construct, floors, motion} from './model.js'; export {shopRuns,shopTests} from './mallRoutes.js'; export {Scene,Matrix4,Vector3} from 'three'",resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,nodePaths:[resolve('../../node_modules')]})
const T=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const scene=new T.Scene()
T.construct(scene)
scene.updateMatrixWorld(true)
const f=T.floors.M1,nav=survey(f,T),body=footprints(f,T,true)
const start=[-10.15,-10]
const length=path=>path.slice(1).reduce((s,p,i)=>s+Math.hypot(p[0]-path[i][0],p[1]-path[i][1]),0)
const print=path=>path.map(p=>p.map(v=>+v.toFixed(2)))
function clear(a,b=a,key='player',objects=body,limit=.315){
 let min=Infinity,hit
 for(const o of objects)if(o[key]){
  const d=nearest(a,b,o[key]).d
  if(d<min){min=d;hit=o}
 }
 assert(min>=limit,JSON.stringify({key,a,b,min,part:hit?.name,at:hit?.at}))
 return min
}
function test(a,b){
 const p=nav.route(a,b,false)
 assert(p,'Missing route '+a+' to '+b)
 for(let i=1;i<p.length;i++)clear(p[i-1],p[i],'enemy')
 return p
}
const area=f.list.reduce((sum,r)=>sum+r.w*r.d,0)
assert(Math.abs(area-3995.1)<.0001)
assert.equal(f.list.length,retail.rooms.length)
assert.equal(circulation('M1').loops,11)
assert.deepEqual(circulation('M1').bridges,[])
for(const [j,r] of f.list.entries()){
 for(const q of f.list.slice(j+1)){
   assert(Math.min(r.right,q.right)-Math.max(r.l,q.l)<.0001||Math.min(r.b,q.b)-Math.max(r.t,q.t)<.0001,r.id+' overlaps '+q.id)
 }
 const roomNav=survey({...f,list:[r]},T)
 const doors=r.doors.filter(d=>!d.tag&&d.key!=='foamstore')
 assert(doors.length>=2,r.id+' is a dead end')
 for(const [i,d] of doors.entries()){
   const to=[d.x,d.z]
   test(start,to);test(to,start)
   for(const q of doors.slice(i+1)){
     const leg=roomNav.route(to,[q.x,q.z],false)
     assert.ok(leg,'no interior route '+r.id+' from '+to+' to '+[q.x,q.z])
     const outside=leg.some(([x,z])=>x<r.l-.01||x>r.right+.01||z<r.t-.01||z>r.b+.01)
     assert(!outside,r.id+' requires detour '+JSON.stringify(leg))
   }
 }
}
for(const id of ['alley','stockRun']){
 const r=f.list.find(room=>room.id===id)
 assert(!nav.visible([r.l+.7,r.z],[r.right-.7,r.z]),'unbroken warehouse sightline '+id)
}
for(const ids of [
 ...circuits.M1.map(row=>row[2]),
 ['prom','lab','alley','disc'],['prom','gifts','alley','westCut'],
 ['prom','westCut','northWalk','eastCut'],['prom','lab','alley','northWalk','eastCut']
]){
 const p=ring(f,nav,ids)
 console.log(ids.join('–'),length(p).toFixed(1)+'m',process.argv.includes('--paths')?JSON.stringify(print(p)):'')
}
for(const h of retailHides){
 const p=[h.x,h.z],inlet=fronts(h)
 assert(body.some(o=>o.player&&nearest(inlet[0],p,o.player).d<.315))
 for(const edge of inlet){test(edge,start);test(start,edge)}
 if(h.kind==='locker'){
   for(let i=0;i<=8;i++){
     T.motion('hide-'+h.id,i/8);scene.updateMatrixWorld(true)
     const opened=footprints(f,T,true)
     clear(p,p,'locker',opened)
     clear(inlet[0],inlet[0],'player',opened)
     if(i===8)clear(p,inlet[0],'locker',opened)
   }
   T.motion('hide-'+h.id,0);scene.updateMatrixWorld(true)
 }else clear(inlet[0],inlet[1],'crawl')
 console.log(h.id,'reachable via',print(inlet))
}
for(const trial of T.shopTests){
 test(trial.start,trial.dest)
 test(trial.hunter,trial.dest)
}
for(const run of T.shopRuns(nav)){
 for(const role of ['enemy','player']){
   const p=run[role]
   for(let i=1;i<p.length;i++)clear(p[i-1],p[i],role)
 }
 const result=rehearsal(run,nav)
 console.log(run.name,result.duration.toFixed(2)+'s',result.closest.toFixed(2)+'m',result.hidden.toFixed(2)+'s out of sight',result.caught)
}
const a=[2,5.95],b=[11,5.95]
const around=test(b,a)
T.motion('weight',1);scene.updateMatrixWorld(true)
const through=survey(f,T).route(b,a,false)
assert.equal(length(through),9)
assert(length(around)>40)
console.log('Gate bypass',length(around).toFixed(2),JSON.stringify(print(around)),'open',length(through))
console.log(f.list.length+' rooms · '+area.toFixed(2)+' m² before stair cutouts · '+circulation('M1').loops+' permanent loops')
