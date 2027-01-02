// Audit the measured, fully furnished building in the V7H zero-gap assembly.
// Unlike the per-room tests, register the six floors and all three link
// providers simultaneously. This catches a floor passing through another one.
// Run node tools/v7/main/clearance.mjs from the repository root. Optional
// diagnostics: --verbose, --lattice, --motion and --intrusion.
import assert from 'node:assert/strict'
import { modules } from '../import.mjs'
const { measure, jointShape, jointMatrix, jointVisible, rooms, floors, links, mainFloors,
        frame, roomAt, physics, mainModules, Matrix4, Box3, Vector3 }=await modules(`
  export * from './src/v7/shared/survey'
  export * from './src/v7/shared/world'
  export { physics } from './src/v7/shared/physics'
  export { mainModules } from './src/v7/main'
  export { Matrix4, Box3, Vector3 } from 'three'
`)
const scene=await physics(),providers=new Map(),data=new Map()
mainModules((id,p)=>providers.set(id,p))
for(const [id,load] of providers){
  const {build}=await load()
  const m=measure(build)
  data.set(id,m)
  scene.add(id,m)
  if(process.argv.includes('--verbose')){
    console.log(id,m.parts.length,'parts',m.solids.length,'colliders',m.walks.length,'walks')
  }
}

assert.equal(mainFloors.length,6)
assert.equal(data.size,9)
const open={C:1,D:1,E:1,ghosthall:1,ghostcloth:1,copywet:1,power:1,drain:1,liftTop:1}
const fmt=p=>p.map(v=>v.toFixed(3)).join(',')
const issues=new Map(),verbose=process.argv.includes('--verbose')
const warn=(k,p)=>{ if(!issues.has(k))issues.set(k,fmt(p)) }
const cube=new Box3(new Vector3(-.5,-.5,-.5),new Vector3(.5,.5,.5))
const maps={}
for(const [id] of data){
  const f=frame(id)
  maps[id]=new Matrix4().set(f.u[0],0,f.v[0],f.ox,0,1,0,f.oy,f.u[2],0,f.v[2],f.oz,0,0,0,1)
}
const fixed=[],moving=[]
for(const [id,m] of data)for(const [i,p] of m.parts.entries()){
  if(p.kind==='print'||p.mat.bakeOnly||p.mat.mat==='water')continue
  const j=m.joints[p.moving],name=id+'#'+i+' '+p.mat.mat
  const transform=motion=>{
    const t=j?motion[j.key]??0:0
    if(j&&!jointVisible(j,t))return
    const mtx=maps[id].clone()
    if(j)mtx.multiply(jointMatrix(j,t,new Matrix4(),j.carrier?motion[j.carrier.key]??0:0))
    const m=mtx.clone().multiply(p.matrix),bounds=cube.clone().applyMatrix4(m)
    return {p,id,j,name,bounds,inv:m.invert().elements,mtx}
  }
  if(j)moving.push(transform)
  else fixed.push(transform({}))
}
const geometry=motion=>fixed.concat(moving.map(f=>f(motion)).filter(Boolean))
const sealed=geometry(open)
console.log(mainFloors.length,'floors,',data.size,'providers,',sealed.length,'visible solids,',scene.count,'colliders')
// Intersect XZ with actual triangle faces for custom arches, roof openings
// and sloped surfaces. An AABB would misdiagnose every arch as a low door.
function profile(o,x,z){
  if(!o.tris){
    const m=o.mtx.clone().multiply(o.p.original),g=o.p.geometry
    const pts=Array.from({length:g.attributes.position.count},(_,i)=>
      new Vector3().fromBufferAttribute(g.attributes.position,i).applyMatrix4(m))
    const v=g.index?Array.from(g.index.array,n=>pts[n]):pts
    const tris=[]
    for(let i=0;i<v.length;i+=3){
      const a=v[i],b=v[i+1],c=v[i+2],dx=b.x-a.x,dz=b.z-a.z,du=c.x-a.x,dv=c.z-a.z
      const det=dx*dv-dz*du
      if(Math.abs(det)>1e-10)tris.push({a,b,c,dx,dz,du,dv,det})
    }
    o.tris=tris
  }
  let l=Infinity,h=-Infinity
  for(const {a,b,c,dx,dz,du,dv,det} of o.tris){
    const u=((x-a.x)*dv-(z-a.z)*du)/det,v=(dx*(z-a.z)-dz*(x-a.x))/det
    if(u<-.00001||v<-.00001||u+v>1.00001)continue
    const y=a.y+(b.y-a.y)*u+(c.y-a.y)*v
    l=Math.min(l,y);h=Math.max(h,y)
  }
  if(l<=h)return [l,h]
}
const heightAt=(x,z,o)=>{
  const {bounds:{min,max},inv:e}=o
  if(x<min.x-1e-6||x>max.x+1e-6||z<min.z-1e-6||z>max.z+1e-6)return
  if(o.p.kind==='mesh')return profile(o,x,z)
  let low=-Infinity,high=Infinity
  for(let k=0;k<3;k++){
    const c=e[k]*x+e[k+8]*z+e[k+12],d=e[k+4]
    if(Math.abs(d)<1e-10){
      if(Math.abs(c)>.500005)return
    }else{
      const a=(-.5-c)/d,b=(.5-c)/d
      low=Math.max(low,Math.min(a,b));high=Math.min(high,Math.max(a,b))
      if(low>high)return
    }
  }
  return [low,high]
}
const directions={W:[-1,0],E:[1,0],N:[0,-1],S:[0,1]}
const tests=[]
const doorKeys=new Set()
const portals=new Map()
for(const f of mainFloors)for(const key of floors[f].rooms){
  for(const d of rooms[key].doors){
    const [dx,dz]=directions[d.s],y=d.key==='welllane'?-2.105:d.up
    if(d.tag){
      const p=frame(f).world(d.x,y,d.z),q=frame(f).world(d.x-dx*1.12,y,d.z-dz*1.12)
      portals.set(fmt(p),q)
      continue
    }
    if(doorKeys.has(d.key))continue
    doorKeys.add(d.key)
    const path=[-.85,.85].map(t=>frame(f).world(d.x+t*dx,y,d.z+t*dz))
    tests.push({tag:d.key,path})
  }
}
for(const [tag,link] of Object.entries(links)){
  const p=link.path
  const path=[portals.get(fmt(p[0])),...p]
  if(tag!=='J')path.push(portals.get(fmt(p.at(-1))))
  if(tag==='H'){
    tests.push({tag:'H upper',path:path.slice(0,3)},{tag:'H lower',path:path.slice(-3),lower:true})
  }else tests.push({tag,path})
}
assert.equal(doorKeys.size,44)
assert.equal(portals.size,15)
const shoe=[[0,0]]
for(let j=0;j<16;j++)shoe.push([.301*Math.cos(Math.PI*j/8),.301*Math.sin(Math.PI*j/8)])
let checks=0,tallest=0
for(const {tag,path,lower} of tests){
  const pose=lower?{...open,liftTop:0,liftTravel:1,liftBottom:1}:open
  scene.sync(pose)
  const parts=lower?geometry(pose):sealed
  const box=new Box3().setFromPoints(path.map(p=>new Vector3(...p))).expandByVector(new Vector3(.32,4,.32))
  const near=parts.filter(o=>box.intersectsBox(o.bounds))
  let head=Infinity,gap=0,step=0,under=0,ground='?',hit='?',snag=false
  for(const rev of [false,true]){
    const route=rev?path.slice().reverse():path
    const [x,y,z]=route[0],p={x,y,z,yaw:0,pitch:0}
    for(let i=1;i<route.length;i++){
      const a=route[i-1],b=route[i],len=Math.hypot(a[0]-b[0],a[2]-b[2]),n=Math.ceil(len/.04)
      for(let j=0;j<=n;j++){
        const q=a.map((u,k)=>u+(b[k]-u)*j/n)
        const prev=p.y
        const support=scene.move(p,q[0]-p.x,q[2]-p.z)
        const mismatch=Math.hypot(q[0]-p.x,q[2]-p.z)
        checks++
        gap=Math.max(gap,mismatch)
        step=Math.max(step,Math.abs(prev-p.y))
        if(!support||mismatch>.007||Math.abs(p.y-q[1])>.223){
          warn(tag+(rev?' reverse':' forward')+' support or collision',q)
          snag=true
          p.x=q[0];p.z=q[2];p.y=q[1]
        }
        if(rev)continue
        let foot=-Infinity
        for(const o of near){
          const {min,max}=o.bounds
          if(max.y<p.y-.30||min.y>p.y+4||min.x>p.x+.31||max.x<p.x-.31||min.z>p.z+.31||max.z<p.z-.31)continue
          for(const [dx,dz] of shoe){
            const h=heightAt(p.x+dx,p.z+dz,o)
            if(!h)continue
            const [lo,hi]=h
            if(!dx&&!dz&&hi<=p.y+.221&&hi>foot){foot=hi;ground=o.name}
            if(hi-p.y<((dx||dz) ? .42 : .22))continue
            if(lo-p.y<head){head=lo-p.y;hit=o.name}
            if(lo-p.y<(tag==='welllane'?1.746:2.10)-.001)warn(tag+' obstruction '+o.name,[p.x,p.y,p.z])
          }
        }
        // The two mechanical sills each leave a 30 mm live gap. A real
        // threshold must lie within 15.5 mm on at least one side of it.
        if(tag.startsWith('H ')&&foot<p.y-.018)for(const side of [-.0155,.0155]){
          for(const o of near){
            const y=heightAt(p.x,p.z+side,o)?.[1]
            if(Math.abs(y-p.y)<.02)foot=Math.max(foot,y)
          }
        }
        // Raised trim, the column-pool kerbs and a 62 mm rubber cable
        // do not change the body controller's walk height.
        if(foot-p.y>.068||p.y-foot>.018)warn(tag+' visual support deviation '+ground,[p.x,p.y,p.z])
        under=Math.max(under,Math.abs(foot-p.y))
      }
    }
  }
  if(verbose||snag||head<2.10||under>.06||tag.length===1||tag.startsWith('H '))console.log(tag,'axis error',gap.toFixed(4),'step',step.toFixed(3),'clear',head.toFixed(3),hit,'floor',under.toFixed(3))
  tallest=Math.max(tallest,step)
}
assert(tallest<=.221)
console.log(doorKeys.size,'internal portals + A–F/H/J,',checks,'Rapier samples, largest rise',tallest.toFixed(4))

// Verify the actual three-dimensional barriers in both states, including
// the second D shutter after the shared landing and the E return door.
const l0=frame('L0'),[north,,,south]=links.H.path
const barriers=[
  ['C',l0.world(30.9,0,1.2)],['D',l0.world(30.9,0,-1.9)],
  ['D',l0.world(32.77,0,-1.9)],['E',l0.world(-6.42,2.15,17.04)],
  ['ghosthall',l0.world(14,0,-3.6),true],['ghostcloth',l0.world(5.7,0,-6.9)],
  ['copywet',l0.world(-17.67,0,-9.6)],
  ['power',frame('B−2').world(0,0,11.2)],['drain',frame('P−1').world(-5.72,-2.105,0)],
  ['liftTop',north,true],['liftBottom',south,true],
]
for(const [key,[x,y,z],axisZ] of barriers){
  const dx=axisZ ? 0 : .63,dz=axisZ ? .63 : 0
  for(const k of [0,1]){
    scene.sync({[key]:k,liftTravel:key==='liftBottom'?1:0})
    for(const s of [-.22,.22]){
      // Test both leaves. A mathematical ray down the centre can fit
      // through the 10 mm gasket gap of a closed double door.
      const u=x+s*dz,v=z+s*dx
      if(scene.line(u-dx,y+1.11,v-dz,u+dx,y+1.11,v+dz)!==!!k)
        warn(key+(k?' obstructed':' unlocked'),[u,y,v])
    }
  }
}
console.log(barriers.length,'closed and released barriers')

// The wing slabs close the short returns between wide jambs and narrower
// stair decks. Portal-axis sweeps alone miss gaps on either side of a sill.
const deck=sealed.filter(o=>o.id==='flights'&&o.p.kind==='box')
for(const [key,inner] of portals){
  const [x,y,z]=key.split(',').map(Number)
  if([north,south,links.J.path[0]].some(p=>fmt(p)===key))continue
  const dx=Math.sign(x-inner[0]),dz=Math.sign(z-inner[2])
  for(const side of [-1,1])for(const inset of [.074,.124,.17]){
    const a=x+dx*inset+dz*side*.958,b=z+dz*inset-dx*side*.958
    if(!deck.some(o=>Math.abs(heightAt(a,b,o)?.[1]-y)<.008))warn('Unfilled stair threshold',[a,y,b])
  }
}

function index(objects){
  const cells=new Map()
  const at=(i,j)=>(i+1000)*2000+j
  function query(x,z){return cells.get(at(Math.floor(x),Math.floor(z)))??[]}
  function range(left,right,top,bottom,callback){
    for(let i=Math.floor(left);i<=Math.floor(right);i++)
      for(let j=Math.floor(top);j<=Math.floor(bottom);j++)callback(at(i,j))
  }
  for(const o of objects){
    const {min,max}=o.bounds
    range(min.x,max.x,min.z,max.z,key=>{
      let list=cells.get(key)
      if(!list)cells.set(key,list=[])
      list.push(o)
    })
  }
  function all(bounds){
    const out=new Set()
    const {min,max}=bounds
    range(min.x,max.x,min.z,max.z,key=>{
      const group=cells.get(key)
      if(group)for(const o of group)if(o.bounds.intersectsBox(bounds))out.add(o)
    })
    return [...out]
  }
  return {query,all}
}
// Sweep the entire car envelope, including its closed telescoping leaves.
// A collision between the cab and a landing can be invisible at either stop.
{
  const centre=new Vector3(...links.H.path[1]),drop=centre.y-links.H.path[2][1]
  const all=geometry({})
  const cab=all.filter(o=>o.id==='lift'&&(o.j?.key==='liftTravel'||o.j?.carrier))
  const shaft=new Box3().setFromPoints(links.H.path.map(p=>new Vector3(...p))).expandByVector(new Vector3(1.5,3,0))
  const station=all.filter(o=>o.p.kind==='box'&&shaft.intersectsBox(o.bounds)&&!cab.includes(o))
  // Look into the running gaps from both landings. A stationary cap and
  // a pit must remain beyond the car, even with both sets of doors hidden.
  const shell=fixed.filter(o=>o.id==='lift'&&o.p.kind==='box')
  for(const dx of [-1.22,0,1.22])for(const z of [north[2]+.21,centre.z,south[2]-.21]){
    const x=centre.x+dx
    const spans=shell.map(o=>heightAt(x,z,o)).filter(Boolean)
    if(!spans.some(([lo])=>lo>centre.y+2.54&&lo<centre.y+3.2))warn('H open roof',[x,centre.y,z])
    if(!spans.some(([,hi])=>hi<south[1]-.185&&hi>south[1]-.81))warn('H open pit',[x,south[1],z])
  }
  const overlaps=[]
  for(const p of cab)for(const q of station){
    const sweep=p.bounds.clone()
    sweep.min.y-=drop
    if(!sweep.intersectsBox(q.bounds))continue
    const b=sweep.intersect(q.bounds),v=b.getSize(new Vector3())
    if(Math.min(...v.toArray())<.003)continue
    const t=Math.min(1,Math.max(0,(p.bounds.getCenter(new Vector3()).y-q.bounds.getCenter(new Vector3()).y)/drop))
    const hit=p.bounds.clone().translate(new Vector3(0,-t*drop,0)).intersect(q.bounds).getSize(new Vector3())
    overlaps.push({v:hit.x*hit.y*hit.z,txt:p.name+' x '+q.name+' '+fmt(hit.toArray())+' t='+t.toFixed(4)+' z='+fmt([b.min.z,b.max.z])})
  }
  console.log(overlaps.length,'shaft overlaps')
  if(overlaps.length)warn('H shaft '+overlaps.sort((a,b)=>b.v-a.v)[0].txt,centre.toArray())
}

// Approximate the player's swept body at a lattice of standing points over
// every walk surface. The capsule on each real journey is tested above.
function footprint(s,extra=0){
  const c=Math.cos(s.yaw),v=Math.sin(s.yaw)
  const w=(s.w*Math.abs(c)+s.d*Math.abs(v))*.5+extra,d=(s.w*Math.abs(v)+s.d*Math.abs(c))*.5+extra
  const bounds=new Box3(new Vector3(s.x-w,s.y-(s.h||0)*.5,s.z-d),new Vector3(s.x+w,s.y+(s.h||0)*.5,s.z+d))
  return {...s,c,s:v,bounds}
}
const gap2=(x,z,b)=>{
  const dx=x-b.x,dz=z-b.z
  const u=Math.max(0,Math.abs(dx*b.c-dz*b.s)-b.w/2),v=Math.max(0,Math.abs(dx*b.s+dz*b.c)-b.d/2)
  return u*u+v*v
}
function solidsAt(motion){
  const out=[]
  for(const [zone,m] of data)for(const solid of m.solids){
    const shape=jointShape(solid,m.joints,motion)
    if(shape)out.push(footprint({...frame(zone).shape(shape),zone},.324))
  }
  return out
}
function canStand(x,y,z,colliders,rad=.307){
  for(const b of colliders){
    const dh=Math.max(b.bounds.min.y-(y+1.426),y+.32-b.bounds.max.y,0)
    if(dh<rad&&gap2(x,z,b)+dh*dh<rad*rad)return false
  }
  return true
}
const lin=(u,v)=>(u+2000)*5000+v
function survey(motion,step=.14){
  const bodies=index(solidsAt(motion)),walks=[]
  for(const [zone,m] of data)for(const w of m.walks){
    walks.push(footprint({...frame(zone).shape(w),zone}))
  }
  const lattice=new Map(),all=[]
  for(const w of walks){
    const {min,max}=w.bounds
    for(let i=Math.ceil((min.x-1e-5)/step);i<=Math.floor((max.x+1e-5)/step);i++)for(let j=Math.ceil((min.z-1e-5)/step);j<=Math.floor((max.z+1e-5)/step);j++){
      const x=i*step,z=j*step,y=w.y
      if(gap2(x,z,w)>1e-8||!canStand(x,y,z,bodies.query(x,z)))continue
      const id=lin(i,j)
      let list=lattice.get(id)
      if(!list)lattice.set(id,list=[])
      // Only a single exposed top counts in a stair skin.
      const equal=list.find(p=>Math.abs(p.y-y)<.221)
      if(equal){
        if(y>equal.y){equal.y=y;equal.w=w}
        continue
      }
      const p={x,y,z,i,j,w,visited:false}
      list.push(p)
      all.push(p)
    }
  }
  function flood(zone,id,local){
    const [x,y,z]=frame(zone).world(...local)
    const point=lin(Math.round(x/step),Math.round(z/step))
    const start=lattice.get(point)?.find(p=>p.w.zone===zone&&p.w.id===id&&Math.abs(p.y-y)<.01)
    assert(start,'No seed for '+id)
    const queue=[start],reached=new Set(),surface=new Set()
    start.visited=true
    for(let k=0;k<queue.length;k++){
      const p=queue[k],{i,j,y,w}=p,key=lin(i,j)
      if(mainFloors.includes(w.zone)){
        const [x,,z]=frame(w.zone).local(p.x,y,p.z)
        const room=roomAt(w.zone,x,z)
        if(room)reached.add(room)
      }
      surface.add(w.id)
      for(const neighbour of [key+5000,key-5000,key+1,key-1]){
        const list=lattice.get(neighbour)
        if(!list)continue
        // As in physics.support, use the highest tread in the 221 mm
        // envelope. A lower slab below that tread is not a way through it.
        let best
        for(const q of list)if(Math.abs(y-q.y)<=.221&&(!best||q.y>best.y))best=q
        if(best&&!best.visited){best.visited=true;queue.push(best)}
      }
    }
    return {reached,surface,n:queue.length}
  }
  const start=flood('L0','desk',[-16.27,0,2.35])
  if(process.argv.includes('--lattice'))console.log([...start.reached].join(' '),[...start.surface].join(' '))
  if(!motion.C){
    const accessible=['L0','P−1'].flatMap(id=>floors[id].rooms).filter(id=>id!=='ghost')
    assert.deepEqual([...start.reached].sort(),accessible.sort(),'Unexpected initial room access')
    console.log('Initial topology',start.reached.size,'rooms from reception,',start.n,'connected samples')
    return
  }
  const stop=flood('00','clock',[-14.5,0,1.2375])
  const reached=new Set([...start.reached,...stop.reached])
  assert.deepEqual([...reached].sort(),mainFloors.flatMap(id=>floors[id].rooms).sort(),'Disconnected room')
  for(const station of ['bridge-landing','01-board','08-landing','02-pan','25-pan','banquet-rostrum'])
    assert(start.surface.has(station),'Missing raised or depressed surface '+station)
  console.log('Unlocked topology',reached.size,'rooms,',all.length,'standing samples at',step,'m')
}
survey({})
survey(open)

{
  scene.sync(open)
  const probes=[
    ['bridge','H+2',[23,0,-7.35],[13.20,0,-7.35]],
    ['banquet','H+2',[-17.17,0,-11.7],[-17.17,0,-14.9]],
  ]
  for(const [name,zone,a,b] of probes){
    const F=frame(zone),[x,y,z]=F.world(...a),[u,v,t]=F.world(...b)
    const p={x,y,z,yaw:0,pitch:0},n=Math.ceil(Math.hypot(x-u,z-t)/.04)
    for(let i=1;i<=n;i++){
      const q=scene.move(p,(u-x)/n,(t-z)/n)
      if(process.argv.includes('--intrusion')&&(i%32===0||i===n))console.log(name,fmt(F.local(p.x,p.y,p.z)),q?.id,scene.canStand(p))
    }
    if(name==='bridge'&&F.local(p.x,p.y,p.z)[0]<18.16)warn('H+2 bridge rear stair penetration',[p.x,p.y,p.z])
    if(name==='banquet'&&Math.abs(F.local(p.x,p.y,p.z)[1]-.328)>.001)warn('H+2 party dais inaccessible',[p.x,p.y,p.z])
  }
}

// Separating-axis checks against the static collision fixtures at 41
// intermediate poses. The car is checked continuously above.
{
  const raw=solidsAt({})
  const statics=raw.filter(o=>!o.motion)
  const fixedIndex=index(statics)
  const overlaps=new Map()
  for(let k=0;k<=40;k++){
    const t=k/40,m=Object.fromEntries(raw.filter(o=>o.motion).map(o=>[o.motion,t]))
    for(const p of solidsAt(m)){
      if(!p.motion||p.zone==='lift')continue
      for(const q of fixedIndex.all(p.bounds)){
        const dy=Math.min(p.bounds.max.y,q.bounds.max.y)-Math.max(p.bounds.min.y,q.bounds.min.y)
        if(dy<.015)continue
        let min=Infinity
        for(const [x,z] of [[p.c,-p.s],[p.s,p.c],[q.c,-q.s],[q.s,q.c]]){
          const radius=r=>(Math.abs(x*r.c-z*r.s)*r.w+Math.abs(x*r.s+z*r.c)*r.d)/2
          const d=radius(p)+radius(q)-Math.abs(x*(p.x-q.x)+z*(p.z-q.z))
          min=Math.min(min,d)
        }
        if(min<.0005)continue
        const key=p.zone+' '+p.motion+' ('+p.id+') vs '+q.zone+' '+q.id
        if(!overlaps.has(key)||overlaps.get(key).min<min)overlaps.set(key,{min,t,dy,x:p.x,y:p.y,z:p.z})
      }
    }
  }
  // The retracting screens and tray enter their own pocket or casing.
  const housings=new Set([
    'L0 takeWait (tray) vs L0 ticket-box',
    'P−1 drain (welllane) vs P−1 02-throat',
    'B−2 power (roller:lath) vs B−2 roller:case',
    'B−2 power (roller:seal) vs B−2 roller:case'
  ])
  for(const [k,q] of overlaps){
    if(process.argv.includes('--motion'))console.log(k,'t',q.t,'at',fmt([q.x,q.y,q.z]))
    if(housings.has(k))continue
    warn(k+' at t='+q.t,[q.x,q.y,q.z])
  }
  console.log('Dynamic sweeps at 41 poses,',overlaps.size,'housing contacts')
}

scene.dispose()
for(const [k,p] of issues)console.error('FAIL',k,'at',p)
assert.equal(issues.size,0,'Clearance issues')
console.log('PASS assembled building clearance')
