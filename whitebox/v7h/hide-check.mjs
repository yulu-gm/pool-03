// node hide-check.mjs [--office | --market] [--altered]
// Check the actual whitebox, including closed and open locker transforms.
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
import { footprints, nearest, project, sub, norm } from './clearance.js'
import { survey } from './navigation.js'
import { revisions } from './revision.js'

const cwd=fileURLToPath(new URL('.',import.meta.url))
const opt=k=>process.argv.includes('--'+k)
const plans=[['upper','M2',[-19.25,5.25]],['retail','M1',[2,5.95]],['office','L0',[-29.31,1.2]],['market','M−1',[7.28,.28]]]
  .filter(([id])=>!(opt('office')||opt('market')||opt('retail')||opt('upper'))||opt(id))
const src=[
  "export {shopRuns,upperRuns} from './mallRoutes.js'",
  "export {construct,motion,rooms,floors} from './model.js'",
  "export {Scene,Matrix4,Vector3} from 'three'",
  ...plans.map(([id])=>'export {'+id+'Hides as '+id+"} from './"+id+"Hides.js'")
].join('\n')
const result=await build({stdin:{contents:src,resolveDir:cwd},bundle:true,format:'esm',platform:'node',
  write:false,nodePaths:[resolve(cwd,'../../node_modules')]})
const T=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
const scene=new T.Scene()
T.construct(scene)
if(opt('altered'))T.motion('room',1)
scene.updateMatrixWorld(true)

const radius=.31
const coord=p=>'('+p.map(v=>v.toFixed(2)).join(', ')+')'
const dist=(a,b)=>norm(sub(a,b))
const length=path=>path.slice(1).reduce((s,p,i)=>s+dist(p,path[i]),0)
const fail=reason=>{console.error('  FAIL  '+reason);process.exitCode=1}
function clearance(solids,actor,a,b=a){
  let best=Infinity,near
  for(const o of solids)if(o[actor]){
    const {d,p}=nearest(a,b,o[actor])
    if(d<best){best=d;near={o,p}}
  }
  return {d:best,...near}
}
function requireGap(hit,test){
  if(hit.d<radius-1e-7){
    fail(test+'  '+hit.d.toFixed(3)+'m at '+coord(hit.p)+' vs '+hit.o.name+' #'+hit.o.id+' '+coord(hit.o.at))
  }
}
function roundTrip(nav,p,q){
  const there=nav.route(p,q,false),back=nav.route(q,p,false)
  // No snapping into a neighbouring room, or through a barrier.
  if(!there||!back||dist(q,there.at(-1))>.001||dist(p,back.at(-1))>.001)return null
  return length(there)+length(back)
}
// Each race has a different approach. Project to the closest position on
// every candidate leg, then use a real upright route in each direction.
function detours(nav,door,runs){
  let best=Infinity,name=''
  for(const run of runs){
    let connected=false
    const points=run.player.slice(1).map((b,i)=>project(run.player[i],b,door))
      .sort((a,b)=>dist(a,door)-dist(b,door))
    for(const p of points){
      if(connected&&2*dist(p,door)>=best)break
      const cost=roundTrip(nav,p,door)
      if(cost===null)continue
      connected=true
      if(cost<best){best=cost;name=run.name}
    }
    if(!connected)fail('no return from '+run.name+' to '+coord(door))
  }
  return name+' '+best.toFixed(2)+'m'
}

const seen=new Set()
let entrances=0
for(const [id,code,anchor] of plans){
  const f=T.floors[code],nav=survey(f,T),closed=footprints(f,T,true)
  const runs=id==='upper'?T.upperRuns(nav):id==='retail'?T.shopRuns(nav):revisions[code].runs
  assert(T[id].length>0)
  console.log(code+'  anchor '+coord(anchor)+'  radius '+radius+'m')
  for(const hide of T[id]){
    const {id:key,x,z,a,kind,room}=hide,c=[x,z],r=T.rooms[room]
    const locker=kind==='locker'
    console.log(' '+key+'  '+hide.name+' '+coord(c))
    assert(!seen.has(key)&&key)
    seen.add(key)
    assert([x,z,a].every(Number.isFinite)&&(locker||kind==='desk'))
    assert(r?.f===code&&x>=r.l&&x<=r.right&&z>=r.t&&z<=r.b)
    const forward=d=>[x+Math.sin(a)*d,z+Math.cos(a)*d]
    const points=locker?[forward(1.4)]:[forward(1.5),forward(-1.5)]
    let open=closed
    if(locker){
      // The closed door must block entry but leave sufficient interior room.
      if(clearance(closed,'player',points[0],c).d>=radius)fail('closed door does not block the player')
      const inside=clearance(closed,'locker',c)
      requireGap(inside,'standing inside closed locker')
      let sweep=Infinity
      for(let i=1;i<=8;i++){
        T.motion('hide-'+key,i/8)
        scene.updateMatrixWorld(true)
        open=footprints(f,T,true)
        const exit=clearance(open,'player',points[0]),stay=clearance(open,'locker',c)
        requireGap(exit,'outside door during swing')
        requireGap(stay,'inside during door swing')
        sweep=Math.min(sweep,exit.d,stay.d)
      }
      console.log('  closed axis '+inside.d.toFixed(3)+'m  minimum during door motion '+sweep.toFixed(3)+'m')
      T.motion('hide-'+key,0)
      scene.updateMatrixWorld(true)
    }else if(clearance(closed,'player',c).d>=radius){
      fail('desk does not require crouching')
    }
    for(const p of points){
      entrances++
      requireGap(clearance(closed,'player',p),'upright entry point')
      requireGap(clearance(open,'player',p),'upright exit point')
      const gap=clearance(open,'crawl',p,c)
      requireGap(gap,'0.80m crawl')
      if(locker)requireGap(clearance(open,'locker',p,c),'upright locker entry including plinth')
      const walked=roundTrip(nav,anchor,p)
      if(walked===null)fail('unreachable entry from '+coord(anchor)+' to '+coord(p))
      const detour=detours(nav,p,runs)
      console.log('  '+coord(p)+'  crawl axis '+gap.d.toFixed(3)+'m  anchor round trip '+(walked??Infinity).toFixed(1)+'m  shortest detour '+detour)
    }
  }
}
console.log(seen.size+' hiding places · '+entrances+' entrances · '+(process.exitCode?'FAILED':'passed'))
