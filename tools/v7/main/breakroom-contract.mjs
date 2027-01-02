// node tools/v7/main/breakroom-contract.mjs
// Test manufactured parts on the same geometry emitted to the light baker.
// No browser, prebaked assets, generated fixtures or mall packages required.
import assert from 'node:assert/strict'
import * as T from 'three'
import {modules} from '../import.mjs'

const {measure,sink,bottle,tableTop,tea,typing}=await modules(`
  export {measure} from './src/v7/shared/survey'
  export {sink} from './src/v7/main/craft/scullery'
  export {bottle} from './src/v7/main/craft/pantry'
  export {tableTop} from './src/v7/main/craft/lunch'
  export {tea} from './src/v7/main/craft/breakroom'
  export {typing} from './src/v7/main/craft/office'
`)
const pos=p=>new T.Vector3().setFromMatrixPosition(p.matrix)
const size=p=>new T.Vector3().setFromMatrixScale(p.matrix)
const near=(a,b,eps=.0001)=>assert(Math.abs(a-b)<eps,a+' differs from '+b)
function triangles(g,visit){
  const v=g.attributes.position,ids=g.index.array
  const point=i=>new T.Vector3().fromBufferAttribute(v,i)
  for(let i=0;i<ids.length;i+=3){
    const a=ids[i],b=ids[i+1],c=ids[i+2]
    visit(point(a),point(b),point(c),a,b,c)
  }
}

// The deck and both bowls are a single connected stamping. Its only open
// contours are the rolled outer hem and two drain holes. Check the half
// edges, not the bounding boxes, so a missing flange or flipped lip fails.
const plumbing=measure(sink).parts
const steel=plumbing.find(p=>p.geometry?.attributes.color&&p.mat.mat==='steel').geometry
const edges=new Map(),loops=new Map()
triangles(steel,(a,b,c,u,v,w)=>{
  assert(new T.Triangle(a,b,c).getArea()>1e-12)
  for(const [i,j]of [[u,v],[v,w],[w,u]]){
    const key=i+','+j,other=j+','+i
    assert(!edges.has(key),'Coincident directed half-edge')
    edges.set(key,[i,j,other])
  }
})
for(const [i,j,other]of edges.values())if(!edges.has(other)){
  assert(!loops.has(i),'Branching rim')
  loops.set(i,j)
}
const rims=[]
while(loops.size){
  const [start]=loops.keys()
  let index=start
  const ring=[]
  do{
    assert(loops.has(index),'Open or unstitched edge')
    ring.push(new T.Vector3().fromBufferAttribute(steel.attributes.position,index))
    const next=loops.get(index);loops.delete(index);index=next
  }while(index!==start)
  rims.push(new T.Box3().setFromPoints(ring))
}
assert.equal(rims.length,3)
rims.sort((a,b)=>a.min.x-b.min.x)
const top=(x,z)=>{
  const ray=new T.Ray(new T.Vector3(x,1,z),new T.Vector3(0,-1,0))
  let y=-Infinity
  triangles(steel,(a,b,c)=>{
    const hit=ray.intersectTriangle(a,b,c,true,new T.Vector3())
    if(hit)y=Math.max(y,hit.y)
  })
  return y
}
near(top(0,0),.008)
for(const rim of rims.slice(1)){
  const c=rim.getCenter(new T.Vector3())
  near(Math.abs(c.x),.288);near(c.z,.012)
  near(rim.getSize(new T.Vector3()).x,.092)
  assert.equal(top(c.x,c.z),-Infinity,'False floor over drain')
  for(const s of [-1,1]){
    const inside=top(c.x,c.z+s*.064),outside=top(c.x,c.z+s*.156)
    assert(inside>-.172&&outside<-.16&&outside>inside,'Reverse drainage slope')
  }
}
const nozzle=pos(plumbing.find(p=>p.kind==='cyl'&&pos(p).y>.2&&size(p).x>.023))
const landing=top(nozzle.x,nozzle.z)
assert(nozzle.x>.17&&nozzle.x<.45&&landing<-.16&&landing>-.173,'Tap discharges outside the right bowl')

// Compute capacities from the lathe profiles. Surface thickness, shoulders,
// return ribs and recessed base all count against the nominal fill.
const turned=measure(bottle).parts.filter(p=>p.geometry?.type==='LatheGeometry')
function litres(p){
  const {points,segments}=p.geometry.parameters
  let v=0
  for(let j=1;j<points.length;j++){
    const {x:r,y:a}=points[j-1],{x:s,y:b}=points[j]
    v+=(b-a)*(r*r+r*s+s*s)
  }
  return Math.abs(v*segments*Math.sin(2*Math.PI/segments)/6)*1000
}
const dry=turned.filter(p=>p.mat.mat==='glass').map(litres).sort((a,b)=>a-b)
const water=litres(turned.find(p=>p.mat.mark?.key==='pa-spring-depth'))
assert(dry.length===2&&dry[0]>18.927&&dry[0]<20&&dry[1]>dry[0])
assert(water>dry[0]*.6&&water<dry[0]*.71)

// Preserve 788 mm table height, winding, area and local lighting samples.
const caps=[]
for(const [i,pads]of [
  [[-.24,.427],[.152,.267],[.21,-.496]],
  [[-.239,.388],[.172,.421],[.368,.161],[-.051,-.1]]
].entries()){
  const part=measure(k=>tableTop(k,i)).parts.find(p=>p.geometry?.userData.lightFace===2)
  near(pos(part).y,.788)
  const v=part.geometry.attributes.position
  let area=0
  triangles(part.geometry,(a,b,c)=>{
    const tri=new T.Triangle(a,b,c)
    assert(tri.getNormal(new T.Vector3()).y>.999)
    area+=tri.getArea()
  })
  near(area,Math.PI*.824**2,.004)
  assert(part.mat.density>=70&&v.count<2000)
  for(const [x,z]of pads){
    let count=0
    for(let j=0;j<v.count;j++)if(Math.hypot(v.getX(j)-x,v.getZ(j)-z)<.045)count++
    assert(count>=9,'Missing contact samples '+[i,x,z])
  }
  caps.push(v.count)
}

const a=measure(tea),b=measure(typing)
const count=(room,id)=>room.solids.filter(s=>s.id===id).length
assert.equal(count(a,'round-table'),12)
assert.equal(count(a,'upper-cabinet'),6)
assert.equal(count(b,'machine'),4)
assert.equal(count(b,'typing-bench'),2)
const marks=b.parts.map(p=>p.mat.mark?.key)
for(const id of ['pa-night-carbon','pa-night-handover','pa-lamp-stock','pa-machine-service','pa-mail-slip'])
  assert.equal(marks.filter(s=>s===id).length,1)
assert.equal(marks.filter(s=>s==='office-keytops').length,3,'A hidden keyboard is still rendered')
console.log({rims:rims.length,tapClearance:nozzle.y-landing,capacity:dry[0],water,caps})
