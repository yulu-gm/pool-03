// The shell survey checks the architecture. This independent pass uses
// the finished faces of the fixtures, including the shared M1 cabinets.
import assert from 'node:assert/strict'
import { Joinery, k } from '../../../src/galleria/kit.ts'
import { hides as lower } from '../../../src/v7/mall/plan.ts'
import { hides, byId } from '../../../src/v7/mall/upper/plan.ts'
import { shelters } from '../../../src/v7/mall/concourse/hides.ts'
import { passages } from '../../../src/v7/mall/upper/foyer/passages.ts'
import { paintUpper } from '../../../src/v7/mall/upper/foyer/lettering.ts'
import { ticketPane } from '../../../src/v7/mall/upper/foyer/furnish.ts'

const fixtures=new Map(), survey={block(){}}
const lockers=[...lower,...hides].filter(h=>h.kind==='locker')
const tol=1e-6, close=(a,b)=>Math.abs(a-b)<tol
const stats={lockers:0,racks:0,labels:0,lamps:0,faces:0,rectangles:0,assemblies:0}
const lids=new Map(),reels=[-.344,.344].map(u=>({x:13.047+u,pack:[],flanges:new Set()}))
const kit=new Joinery(({tag,pos,normals,material,light})=>{
  if(!fixtures.has(tag))fixtures.set(tag,[])
  const faces=fixtures.get(tag)
  for(let i=0;i<pos.length;i+=12) {
    const xyz=[0,1,2].map(axis=>[0,3,6,9].map(j=>pos[i+j+axis]))
    const lo=xyz.map(a=>Math.min(...a)),hi=xyz.map(a=>Math.max(...a))
    const axis=lo.findIndex((v,j)=>close(v,hi[j]))
    let plane=0
    if(axis>=0) {
      // Ignore bevels and triangular caps. Their bounding rectangles
      // can intersect without any overlap of the projected triangles.
      const u=(axis+1)%3,v=(axis+2)%3
      const edge=(a,j)=>close(xyz[a][j],lo[a])?0:close(xyz[a][j],hi[a])?1:NaN
      const corners=[0,1,2,3].map(j=>edge(u,j)*2+edge(v,j))
      if(corners.every(Number.isFinite)&&new Set(corners).size===4){
        plane=(axis+1)*Math.sign(normals[i+axis])
        stats.rectangles++
      }
    }
    const m=material[i/12*16+3]
    faces.push({lo,hi,plane,material:m})
    const [x,y,z]=xyz
    if(tag.startsWith('upper:archive') && axis===1 && normals[i+1]>.99 && m===k.steel){
      // A pie slice with its own rectangular lighting domain puts its
      // outside samples off the lid, towards the shelf or the next can.
      const radius=Math.hypot(x[1]-x[0],z[1]-z[0])
      if(radius>.2 && radius<.24){
        const id=[x[0],y[0],z[0]].join()
        if(!lids.has(id))lids.set(id,[])
        lids.get(id).push(light.slice(i/3*2,i/3*2+8))
      }
    }
    if(tag==='upper:rewinder')for(const reel of reels){
      const radius=Math.hypot(x[0]-reel.x,y[0]-1.263)
      if(m===k.rubber && close(radius,.17))reel.pack.push([lo[2],hi[2]])
      if(axis===2 && close(radius,.157) && [k.steel,k.stainless].includes(m))
        reel.flanges.add(z[0])
    }
    stats.faces++
  }
})
for(const _ of passages(kit,survey)){}
shelters(kit,survey,lockers)
kit.group('end')

for(const [id,wedges] of lids){
  assert.equal(wedges.length,7,id+' incomplete lid')
  for(const [i,q] of wedges.entries()){
    const next=wedges[(i+1)%wedges.length]
    assert(q.every(t=>t>0) && Math.hypot(q[0]-q[4],q[1]-q[5])>1,id+' missing planar chart')
    assert.deepEqual(q.slice(0,2),next.slice(0,2),id+' split centre light sample')
    assert.deepEqual(q.slice(-2),next.slice(2,4),id+' lid lighting seam')
  }
}
const labels=[...fixtures].filter(([tag])=>tag.startsWith('upper:archive'))
  .flatMap(([,faces])=>faces.filter(f=>f.material===k.print&&close(f.hi[1]-f.lo[1],.051)))
assert(lids.size>=64 && lids.size*2===labels.length,'Missing film box lids')
const web=fixtures.get('upper:rewinder').find(f=>f.material===k.vinyl&&f.plane===2)
assert(close(web.hi[2]-web.lo[2],.035),'Rewind ribbon is not 35 mm')
for(const {pack,flanges} of reels){
  const planes=[...flanges].sort((a,b)=>a-b)
  assert.equal(planes.length,4)
  assert.equal(pack.length,36)
  for(const [a,b] of pack){
    assert(close(a,web.lo[2])&&close(b,web.hi[2]),'Film pack and web misaligned')
    assert(close(a-planes[1],.0005)&&close(planes[2]-b,.0005),'Incorrect flange spacing')
  }
}
const forms=[-1,1].map(side=>{
  const {key,w,h}=kit.plates.get('f2:sheet'+side),lines=[]
  paintUpper({fillRect(){},strokeRect(){},fillText:s=>lines.push(s)},key,w,h)
  return lines
})
assert.notDeepEqual(...forms,'Duplicated reel logs')
console.log('M2 shared lid charts',lids.size,'rewind packs',reels.length,'and two distinct film logs')

// Measure the hole in the centre bay from the final glazing polygons.
// The talk port and its mask in the film use this same geometry.
for(let bay=0;bay<3;bay++){
  const rings=[new Map(),new Map()],bars=[0,0],fabric=[0,0]
  let glassArea=0
  const pane=new Joinery(({pos,material,light,normals})=>{
    for(let i=0;i<pos.length;i+=12){
      const m=material[i/12*16+3],side=normals[i+2]<0?1:0
      const vertices=[0,3,6,9].map(j=>pos.slice(i+j,i+j+3))
      const radius=([x,y])=>Math.hypot(x,y-1.475)
      const flat=z=>vertices.every(v=>close(v[2],z))
      if(m===k.glass && flat(0) && vertices.every(v=>Math.abs(v[0])<.231)){
        for(const [j,[x,y]] of vertices.entries()){
          const [u,v]=vertices[(j+1)%4]
          glassArea+=(x*v-u*y)/2
          const t=Math.max(0,Math.min(1,(-x*(u-x)+(1.475-y)*(v-y))/((u-x)**2+(v-y)**2)))
          assert(radius([x+t*(u-x),y+t*(v-y)])>.076,'Glass through speech grille')
        }
      }
      const lip=side?-.032:.024
      if(m===k.stainless && flat(lip))for(const [j,v] of vertices.entries()){
        const key=v.join(),t=i/3*2+j*2,uv=light.slice(t,t+2)
        assert(close(radius(v),.066)||close(radius(v),.083))
        assert(uv.every(n=>n>0),'Missing faceplate light')
        if(rings[side].has(key))assert.deepEqual(uv,rings[side].get(key),'Split faceplate light')
        rings[side].set(key,uv)
      }
      if(m===k.steel && flat(lip+(side?.001:-.001)) && vertices.every(v=>close(radius(v),.0666)))bars[side]++
      if(m===k.cloth && flat(lip+(side?.009:-.009)))fabric[side]++
    }
  })
  ticketPane(pane,bay)
  pane.group('end')
  const bore=16*.077**2*Math.sin(Math.PI/16)
  assert(close(glassArea,.461*1.002-bore),'Unsealed ticket glass')
  assert.deepEqual(rings.map(m=>m.size),[64,64])
  assert.deepEqual(bars,[9,9])
  assert.deepEqual(fabric,[16,16])
}
console.log('M2 ticket panes: three clear bores, six continuous bezels and 54 supported slats')

// Sweep the bounds of the actual patches. Under 4.1 mm covers the
// intentional offsets of a decal and the card behind a poster glass.
// The previous detached lamp cases, label plates, levers and rails
// were 9–17 mm away from the nearest surface in their assemblies.
const gap=.0041
function inspect(tag,faces) {
  const axis=tag.startsWith('upper:archive')?2:0
  faces.sort((a,b)=>a.lo[axis]-b.lo[axis])
  const parent=Int32Array.from(faces.keys())
  function root(i){
    while(parent[i]!==i)i=parent[i]=parent[parent[i]]
    return i
  }
  for(const [i,a] of faces.entries())for(let j=i+1;j<faces.length;j++){
    const b=faces[j]
    if(b.lo[axis]>a.hi[axis]+gap)break
    const dx=Math.min(a.hi[0],b.hi[0])-Math.max(a.lo[0],b.lo[0])
    const dy=Math.min(a.hi[1],b.hi[1])-Math.max(a.lo[1],b.lo[1])
    const dz=Math.min(a.hi[2],b.hi[2])-Math.max(a.lo[2],b.lo[2])
    const near=Math.min(dx,dy,dz)
    if(near < -gap)continue
    parent[root(i)]=root(j)
    if(!a.plane||a.plane!==b.plane||near < -tol)continue
    const area=Math.max(dx*dy,dy*dz,dz*dx)
    if(area>.0001)assert.fail(tag+' duplicate skin at '+a.lo+' / '+b.lo+' area '+area)
  }
  const wall={ 'upper:lightTrap':byId.lightTrap, 'upper:filmExit':byId.filmExit,
    'upper:promenade':byId.eastLink }[tag]
  const groups=new Map()
  for(const [i,{lo}] of faces.entries()){
    const id=root(i)
    // The freestanding racks must not borrow support from adjacent
    // cabinets. Only the light boxes and rewind notices hang on walls.
    const attached=close(lo[1],0)||wall&&Math.abs(lo[0]-wall.l-.1)<=gap||
      tag==='upper:rewinder'&&close(lo[2],byId.filmStore.t+.1)
    groups.set(id,groups.get(id)||attached)
  }
  for(const [id,attached] of groups){
    assert.ok(attached,tag+' detached fitting near '+faces[id].lo)
    stats.assemblies++
  }
  if(tag.startsWith('upper:archive:')) {
    // One identification plate must face each end of every film rack.
    const labels=faces.filter(p=>p.material===k.print&&close(p.hi[0]-p.lo[0],.411))
    assert.deepEqual(labels.map(p=>p.plane).sort(),[-3,3])
    stats.labels+=labels.length
    stats.racks++
  }
  stats.lamps+=faces.filter(p=>p.material===k.backup).length
  if(tag.startsWith('hide:')){
    // The clothes rail runs east-west in cabinet space. Both ends
    // must actually reach the opposing inner walls, not just the trim.
    const rail=faces.find(p=>p.material===k.stainless&&p.hi[2]-p.lo[2]>.95)
    assert.ok(rail,tag+' missing rail')
    for(const z of [rail.lo[2],rail.hi[2]]){
      assert.ok(faces.some(p=>p.material===k.enamel&&Math.abs(p.plane)===3&&close(p.lo[2],z)&&
        p.lo[0]<=rail.lo[0]&&p.hi[0]>=rail.hi[0]&&p.lo[1]<rail.lo[1]&&p.hi[1]>rail.hi[1]),
        tag+' unsupported rail at '+z)
    }
    stats.lockers++
  }
}
for(const [tag,faces] of fixtures)inspect(tag,faces)
assert.equal(stats.lockers,4)
assert.equal(stats.racks,4)
assert.equal(stats.lamps,12)
console.log('M1/M2 locker skins and M2 passage fittings',stats)
