// Run from any directory: node chase-check.mjs [--office | --market] [--altered] [--self]
// Headless, measures the actual instanced geometry, independent of the plan overlays.
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'

const cwd=fileURLToPath(new URL('.',import.meta.url))
const arg=s=>process.argv.includes('--'+s)
const self=arg('self')
const plans=[['office','L0'],['market','M−1']].filter(([id])=>!(arg('office')||arg('market'))||arg(id))
const src=[
  "export {construct,floors,motion} from './model.js'",
  "export {Scene,Matrix4,Vector3} from 'three'",
  ...self ? [] : plans.map(([id])=>"export {"+id+"} from './"+id+".js'")
].join('\n')
const js=await build({stdin:{contents:src,resolveDir:cwd},bundle:true,format:'esm',platform:'node',
  write:false,nodePaths:[resolve(cwd,'../../node_modules')]})
const api=await import('data:text/javascript;base64,'+Buffer.from(js.outputFiles[0].contents).toString('base64'))
const scene=new api.Scene()
api.construct(scene)
if(arg('altered')) api.motion('room',1)
scene.updateMatrixWorld(true)

const xy=p=>'('+p.map(v=>v.toFixed(2)).join(', ')+')'
import {mix,sub,norm,dot,turn,eps,footprints,enters,nearest,project} from "./clearance.js"
function track(path,speed){
  assert(path.length>1&&path.every(p=>p.length===2&&p.every(Number.isFinite)))
  const times=[0]
  for(let i=1;i<path.length;i++)times.push(times[i-1]+norm(sub(path[i],path[i-1]))/speed)
  const end=times.at(-1)
  function at(t){
    const i=times.findIndex(v=>v>t)
    return i<1?path.at(-1):mix(path[i-1],path[i],(t-times[i-1])/(times[i]-times[i-1]))
  }
  return {at,end,times}
}
const radius=.31
// A route may leave important shortcut doors untested. Check whether each
// ordinary inter-room opening joins the main walkable islands of BOTH rooms.
// Flood each room separately: a long detour around the floor must not mask
// obstructed furniture immediately behind a portal.
function openings(f,obstacles){
  const step=.10,pad=radius+.01
  const candidates=obstacles.filter(q=>q.player).map(({player:poly})=>{
    const xs=poly.map(p=>p[0]),zs=poly.map(p=>p[1])
    return {poly,x0:Math.min(...xs)-pad,x1:Math.max(...xs)+pad,z0:Math.min(...zs)-pad,z1:Math.max(...zs)+pad}
  })
  const roomGrids=new Map()
  for(const r of f.list){
    const nx=Math.round(r.w/step),nz=Math.round(r.d/step),dx=r.w/nx,dz=r.d/nz
    const cells=new Int32Array(nx*nz)
    const ix=x=>Math.min(nx-1,Math.max(0,Math.floor((x-r.l)/dx)))
    const iz=z=>Math.min(nz-1,Math.max(0,Math.floor((z-r.t)/dz)))
    for(const {poly,x0,x1,z0,z1} of candidates){
      if(x0>r.right||x1<r.l||z0>r.b||z1<r.t)continue
      for(let i=ix(x0);i<=ix(x1);i++)for(let j=iz(z0);j<=iz(z1);j++){
        const k=j*nx+i
        if(cells[k])continue
        const p=[r.l+dx*(i+.5),r.t+dz*(j+.5)]
        if(nearest(p,p,poly).d<pad)cells[k]=-1
      }
    }
    let label=0,big=0,count=0
    for(let i=0;i<cells.length;i++)if(!cells[i]){
      const queue=[i];cells[i]=++label
      function add(k){if(cells[k]===0){cells[k]=label;queue.push(k)}}
      for(const k of queue){
        if(k%nx>0)add(k-1)
        if(k%nx<nx-1)add(k+1)
        add(k-nx);add(k+nx)
      }
      if(queue.length>count){big=label;count=queue.length}
    }
    roomGrids.set(r.id,(x,z)=>!!big&&cells[iz(z)*nx+ix(x)]===big)
  }
  const checked=new Set()
  for(const d of f.doors){
    if(d.tag||checked.has(d.key)||d.key.startsWith('ghost')||d.key==='copywet'&&!arg('altered'))continue
    checked.add(d.key)
    const horizontal=d.s==='N'||d.s==='S'
    let ok=false
    for(let u=radius-d.width/2;u<=d.width/2-radius;u+=step){
      const x=d.x+(horizontal?u:0),z=d.z+(horizontal?0:u)
      if(roomGrids.get(d.id)(x,z)&&roomGrids.get(d.o)(x,z)){ok=true;break}
    }
    if(!ok){
      console.error('  Obstructed inter-room opening '+d.id+' ↔ '+d.o+' at '+xy([d.x,d.z]))
      process.exitCode=1
    }
  }
  console.log('  '+checked.size+' ordinary inter-room openings tested at '+step+'m grid spacing')
}
function sweep(path,actor,obstacles,f){
  const hits=[],test=track(path,actor==='player'?4.3:3.6)
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i]
    let best={d:Infinity}
    for(const item of obstacles){
      if(!item[actor])continue
      const q=nearest(a,b,item[actor])
      if(q.d<best.d)best={...q,item,i}
    }
    hits.push(best)
    const steps=Math.max(1,Math.ceil(norm(sub(b,a))/.05))
    for(let j=0;j<=steps;j++){
      const [x,z]=mix(a,b,j/steps)
      if(!f.list.some(r=>x>=r.l-eps&&x<=r.right+eps&&z>=r.t-eps&&z<=r.b+eps)){
        console.error('  '+actor+' outside floor at '+xy([x,z]))
        process.exitCode=1
        break
      }
    }
  }
  const worst=hits.slice().sort((a,b)=>a.d-b.d)[0]
  console.log('  '+actor+' '+test.end.toFixed(2)+'s  closest obstacle '+worst.d.toFixed(3)+'m')
  for(const hit of hits)if(hit===worst||hit.d<radius){
    console.log('    leg '+hit.i+' at '+xy(hit.p)+' → '+hit.item.name+' #'+hit.item.id+' '+xy(hit.item.at)+'  '+hit.d.toFixed(3)+'m')
    if(hit.d<radius-eps)process.exitCode=1
  }
  return test
}
// Exact closest approach along piecewise constant velocity tracks.
// Stop counting when the player escapes; a pursuer that finishes early waits.
function encounter(player,enemy){
  const times=[...new Set([...player.times,...enemy.times.filter(t=>t<=player.end)])].sort((a,b)=>a-b)
  const delta=t=>sub(player.at(t),enemy.at(t))
  let closest=Infinity,time=0
  for(let i=1;i<times.length;i++){
    const t=times[i-1],s=times[i],p=delta(t),v=sub(delta(s),p)
    const k=Math.max(0,Math.min(1,-dot(p,v)/(dot(v,v)||1)))
    const at=t+(s-t)*k,dist=norm(delta(at))
    if(dist<closest){closest=dist;time=at}
  }
  return {closest,time}
}

if(self){
  const polygon=[[0,0],[2,0],[2,1],[0,1]]
  assert.equal(nearest([-1,-1],[3,-1],polygon).d,1)
  assert.equal(nearest([-1,.5],[3,.5],polygon).d,0)
  assert.equal(nearest([.5,.5],[1.5,.5],polygon).d,0)
  assert.equal(nearest([3,2],[5,4],polygon).d,Math.SQRT2)
  assert.equal(encounter(track([[0,0],[5,0]],1),track([[1,-1],[1,1]],1)).closest,0)
  assert.equal(encounter(track([[0,0],[5,0]],1),track([[2,-1],[2,0]],1)).time,2)
}
console.log('Clearance to body axis  ≥ '+radius+'m · player 4.3m/s · pursuer 3.6m/s · '+(arg('altered')?'swapped':'normal')+' copier')
for(const [id,code] of plans){
  const f=api.floors[code],obstacles=footprints(f,api)
  console.log(code+'  '+obstacles.length+' solid instances')
  if(self){
    const wall=obstacles.find(q=>q.name==='wall'&&q.player)
    assert(wall&&obstacles.some(q=>q.name!=='wall'&&q.eye))
    assert.equal(nearest(wall.at,wall.at,wall.player).d,0)
    const path=code==='L0'?[[6,1.2],[15,1.2]]:[[-24,0],[-16,0]]
    sweep(path,'player',obstacles,f)
    continue
  }
  openings(f,obstacles)
  assert(api[id].runs.length>=2)
  for(const run of api[id].runs){
    console.log(' '+run.name)
    const p=sweep(run.player,'player',obstacles,f),e=sweep(run.enemy,'enemy',obstacles,f)
    const {closest,time}=encounter(p,e)
    let longest=0,streak=0,hidden=0
    // Sample occlusion at 20 Hz. Treat glass as opaque, so this is an upper bound.
    for(let tick=0;tick<Math.floor(20*p.end);tick++){
      const t=tick/20,a=p.at(t),b=e.at(t)
      if(obstacles.some(q=>q.eye&&enters(a,b,q.eye)!==null)){
        hidden++;streak++;longest=Math.max(longest,streak)
      }else streak=0
    }
    console.log('  min centre gap '+closest.toFixed(2)+'m at '+time.toFixed(2)+'s '+xy(p.at(time))+' / '+xy(e.at(time)))
    console.log('  blocked sightline (est.) '+hidden/20+'s · longest '+longest/20+'s')
    if(closest<2*radius-eps)process.exitCode=1
  }
}
