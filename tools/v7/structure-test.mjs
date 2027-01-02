// Architectural sweep. This tests the actual generated walls and flights,
// separately from the furnished mission / hide and browser movement tests.
import assert from 'node:assert/strict'
import { modules } from './import.mjs'

const {
  measure, jointMatrix, jointShape, jointVisible, structure, shell, flights,
  links, floors, rooms, frame, Matrix4, Box3, Vector3, office,
}=await modules(`
  export * from './src/v7/main/structure'
  export * from './src/v7/shared/survey'
  export * from './src/v7/shared/world'
  export { Matrix4, Box3, Vector3 } from 'three'
  export { office } from './whitebox/v7h/office.js'
`)

const building=frame('L0'), radius=.315, stride=.04
const data=measure(structure), flight=measure(flights)
const open={C:1,D:1,E:1,ghosthall:1,ghostcloth:1}
const solids=(m,settings)=>m.solids.map(s=>jointShape(s,m.joints,settings)).filter(Boolean)
const section=new Box3(new Vector3(-.5,-.5,-.5),new Vector3(.5,.5,.5))
const geometry=[]
function collect(m,id){
  const f=frame(id)
  const pose=new Matrix4().set(f.u[0],0,f.v[0],f.ox-building.ox,0,1,0,f.oy,f.u[2],0,f.v[2],f.oz,0,0,0,1)
  for(const [i,p] of m.parts.entries()){
    if(p.kind==='print'||p.mat.bakeOnly)continue
    const k=m.joints[p.moving], t=k?open[k.key]||0:0
    if(k&&!jointVisible(k,t))continue
    const matrix=p.matrix.clone()
    if(k)matrix.premultiply(jointMatrix(k,t,new Matrix4()))
    matrix.premultiply(pose)
    const {min,max}=section.clone().applyMatrix4(matrix).expandByScalar(.00001)
    geometry.push({min,max,e:matrix.invert().elements,name:id+' #'+i+' '+p.mat.mat})
  }
}
collect(data,'L0')
collect(flight,'flights')
// Surrounding floorplates are deliberately structural only. The B platform
// itself is part of the pool installation rather than this stair.
for(const floor of ['P−1','B−2','N+1','H+2']){
  collect(measure(k=>shell(k,floor)),floor)
}

function gap(p,o){
  const u=p[0]-o.x,v=p[2]-o.z,c=Math.cos(o.yaw),s=Math.sin(o.yaw)
  return Math.hypot(Math.max(0,Math.abs(c*u-s*v)-o.w/2),Math.max(0,Math.abs(s*u+c*v)-o.d/2))
}

// Intersect a vertical ray through an oriented box. Tube bounds are
// conservative. This catches mistakes on the underside of overlapping runs
// as well as larger fixtures, door hardware, rail seats and light fittings.
function limits(x,z,o) {
  if(x<o.min.x||x>o.max.x||z<o.min.z||z>o.max.z)return
  let lo=-Infinity, hi=Infinity
  for(let i=0;i<3;i++){
    const e=o.e, a=e[i]*x+e[8+i]*z+e[12+i],d=e[4+i]
    if(Math.abs(d)<1e-9){
      if(Math.abs(a)>.50001)return
    }else{
      const reach=(-.5-a)/d,leave=(.5-a)/d
      lo=Math.max(lo,Math.min(reach,leave))
      hi=Math.min(hi,Math.max(reach,leave))
      if(lo>hi)return
    }
  }
  return [lo,hi]
}

const offsets=[[0,0]]
for(const n of [12,24])for(let i=0;i<n;i++){
  const t=i*2*Math.PI/n,r=radius*n/24
  offsets.push([r*Math.cos(t),r*Math.sin(t)])
}
const unlocked=solids(data,open).concat(solids(flight,open))
const bugs=new Map()
function problem(tag,p,txt){
  const key=tag+' '+txt
  if(!bugs.has(key))bugs.set(key,p.map(c=>c.toFixed(3)).join(', '))
}
function sweep(tag,path,walks,checkGeometry){
  let count=0,length=0,head=Infinity,step=0,side=Infinity,last
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],distance=Math.hypot(...a.map((c,j)=>c-b[j]))
    length+=distance
    const n=Math.ceil(distance/stride)
    const search=new Box3().setFromPoints([new Vector3(...a),new Vector3(...b)]).expandByVector(new Vector3(radius,4,radius))
    const near=checkGeometry?geometry.filter(o=>search.intersectsBox(o)):[]
    const start=walks.filter(o=>gap(a,o)<=distance+.1)
    const checks=unlocked.filter(o=>gap(a,o)<=distance+1&&Math.abs(o.y-a[1])<distance+3)
    for(let j=0;j<=n;j++){
      count++
      const p=a.map((c,q)=>c+(b[q]-c)*j/n)
      let ground=-Infinity
      for(const o of start)if(o.y<=p[1]+.21&&gap(p,o)<1e-5)ground=Math.max(ground,o.y)
      if(!(Math.abs(p[1]-ground)<=.21))problem(tag,p,'no walk support')
      if(last!=null)step=Math.max(step,Math.abs(last-ground))
      if(last!=null&&Math.abs(last-ground)>.205)problem(tag,p,'high step '+Math.abs(last-ground).toFixed(3))
      last=ground
      for(const o of checks){
        if(o.y-o.h/2>=ground+2.1||o.y+o.h/2<=ground+.19)continue
        const clearance=gap(p,o)
        side=Math.min(side,clearance)
        if(clearance<radius-.0001)problem(tag,p,'blocked '+o.id)
      }
      if(!checkGeometry)continue
      const [x,y,z]=p
      const candidates=near.filter(o=>o.max.x>=x-radius&&o.min.x<=x+radius&&o.max.z>=z-radius&&o.min.z<=z+radius)
      let support=-Infinity
      for(const [dx,dz] of offsets){
        for(const r of candidates){
          const section=limits(x+dx,z+dz,r)
          if(!section)continue
          const [lo,hi]=section
          if(!dx&&!dz&&hi<=y+.22)support=Math.max(support,hi)
          if(hi<=y+(dx||dz?.42:.22))continue
          head=Math.min(head,lo-ground)
          if(lo-ground<2.1)problem(tag,p,'low clearance '+r.name)
        }
      }
      if(Math.abs(ground-support)>.016)problem(tag,p,'visual surface differs from walk')
    }
  }
  return {count,length,head,step,side}
}

let total=0
for(const tag of ['A','B','C','D','E','F']){
  const path=links[tag].path.map(q=>building.local(...q))
  const walks=flight.walks.filter(w=>w.id===tag)
  const there=sweep(tag,path,walks,true)
  const back=sweep(tag,[...path].reverse(),walks,false)
  assert.equal(there.count,back.count)
  total+=there.count
  console.log(tag,there.length.toFixed(2)+'m',there.count+' stations ×2', 'headroom '+there.head.toFixed(3)+'m', 'rise '+there.step.toFixed(3)+'m','axis gap '+there.side.toFixed(3)+'m')
}

const doors=new Set()
for(const id of floors.L0.rooms)for(const d of rooms[id].doors){
  if(d.tag||doors.has(d.key))continue
  doors.add(d.key)
  const across=d.s==='E'||d.s==='W'
  const points=[-.66,.66].map(s=>[d.x+(across?s:0),0,d.z+(across?0:s)])
  sweep(d.key,points,data.walks,true)
  sweep(d.key,points.reverse(),data.walks,false)
}
assert.equal(doors.size,17)
assert.equal(data.walks.length,13)
const closed=solids(data,{}).concat(solids(flight,{}))
for(const [key,p] of [
  ['C',[30.9,0,1.2]], ['D',[30.9,0,-1.90]], ['D',[32.77,0,-1.90]],
  ['E',[-6.42,2.15,17.04]],['ghostcloth',[5.7,0,-6.9]],['ghosthall',[14,0,-3.6]],
])assert(closed.some(o=>o.motion===key&&gap(p,o)<radius),'Unlatched '+key)

for(const r of office.runs)for(const who of ['player','enemy']){
  sweep(r.name+' '+who,r[who].map(([x,z])=>[x,0,z]),data.walks,false)
}
const hall=data.lights.filter(l=>l.id.startsWith('hall:')&&Math.abs(l.z-1.2)<.01)
assert.deepEqual(hall.map(l=>l.circuit),[1,2,3,4,5,6])
const through=flight.lights.filter(l=>l.transfer)
assert.equal(through.length,12)
const incoming=data.lights.filter(l=>l.transfer)
assert.deepEqual(incoming.map(l=>l.id),['landing:C','landing:D'])
for(const s of [data,flight])for(const l of s.lights){
  if(l.transfer){
    // A diffuse handoff must be aligned to an actual portal. Independently
    // verify its origin, direction and extent instead of counting it as a bulb.
    if(s===data){
      const match=flight.lights.find(k=>k.id==='flight:'+l.id.at(-1)&&
        Math.hypot(k.x-l.x,k.y-l.y,k.z-l.z)<.001)
      assert(match,'Unknown reverse transfer '+l.id)
      for(const key of ['w','d','color','power','circuit'])assert.equal(l[key],match[key],l.id+' '+key)
      continue
    }
    assert(s===flight,'Unknown lighting owner')
    const q=Object.values(links).flatMap(x=>[x.a,x.b]).find(p=>{
      if(l.id!=='opening:'+p.room)return false
      return Math.hypot(p.world[0]-(building.ox+l.x+.632*l.normal[0]),p.world[1]+1.39-l.y,p.world[2]-(l.z+.632*l.normal[2]))<.001
    })
    assert(q,l.id+' missing mouth')
    assert(l.w<=2.08&&l.d<=2.4&&l.power>0&&l.power<.8)
    continue
  }
  if(s===flight&&l.id.startsWith('daylight:')){
    const [nx,ny,nz]=l.normal
    assert(!ny&&l.circuit===8&&l.power>0)
    let area=0
    for(const p of s.parts){
      if(p.mat.mat!=='sky'||p.mat.mark?.key!=='stairs:wired')continue
      const e=p.matrix.elements,x=e[12]-l.x,z=e[14]-l.z
      const across=x*nz-z*nx,up=e[13]-l.y
      if(Math.abs(nx*x+nz*z+.004)>.0001||Math.abs(across)>l.w/2||Math.abs(up)>l.d/2)continue
      const w=Math.hypot(e[0],e[2]),h=e[5]
      assert(Math.abs(across)+w/2<l.w/2+.001&&Math.abs(up)+h/2<l.d/2+.001)
      assert(s.parts.some(q=>{
        if(q.mat.mat!=='glass')return false
        const g=q.matrix.elements
        return Math.abs(g[12]-e[12]-.019*nx)<.0001&&Math.abs(g[14]-e[14]-.019*nz)<.0001&&
          Math.abs(g[13]-e[13])<.0001&&Math.abs(Math.hypot(g[0],g[2])-w)<.002&&Math.abs(g[5]-h)<.002
      }),l.id+' missing wired face')
      area+=w*h
    }
    assert(area>.82*l.w*l.d&&area<=1.008*l.w*l.d,l.id+' missing daylight opening')
    continue
  }
  if(!s.parts.some(p=>{
    const e=p.matrix.elements
    if(s===flight&&p.mat.mat==='lamp'){
      if(l.id==='marker:C'){
        const [nx,,nz]=l.normal
        return Math.hypot(e[12]+e[8]/2-l.x,e[13]-l.y,e[14]+e[10]/2-l.z)<.001&&
          Math.abs(e[0]*nz-e[2]*nx-l.w)<.001&&Math.abs(e[5]-l.d)<.001
      }
      if(l.id.startsWith('flight:')&&Math.min(l.w,l.d)<.1&&p.kind==='mesh'){
        if(Math.hypot(e[12]-l.x,e[14]-l.z)>.041)return false
        const {position,color}=p.geometry.attributes
        let peak=0
        for(let j=1;j<color.count;j++)if(color.getX(j)>color.getX(peak))peak=j
        const live=new Vector3(position.getX(peak),0,0).applyMatrix4(p.original)
        return Math.hypot(live.x-l.x,live.y-l.y-.001,live.z-l.z)<.0001&&
          Math.abs(Math.hypot(e[0],e[2])/2-Math.min(l.w,l.d))<.0001
      }
    }
    return p.mat.mat==='lamp'&&Math.abs(e[12]-l.x)<.001&&Math.abs(e[14]-l.z)<.001&&Math.abs(e[13]-l.y-Math.abs(e[5])/2)<.002
  }))problem(l.id,[l.x,l.y,l.z],'unmatched emitter')
}
for(const [problem,loc] of bugs)console.error('FAIL',problem,'at',loc)
assert.equal(bugs.size,0)
console.log('PASS '+total+' stations each way · 17 doorways · 3 rehearsals × 2 bodies · 6 closed gates · '+(data.lights.length+flight.lights.length-through.length-incoming.length)+' fixtures · '+(through.length+incoming.length)+' diffuse transfers')

