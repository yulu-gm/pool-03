// Cinema regression. Test the production buffers against the seats, heads
// and projection lenses emitted by V7H, without instantiating a browser.
import assert from 'node:assert/strict'
import { BufferGeometry, DoubleSide, FrontSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, Raycaster, Sphere, Vector3 } from 'three'
import { upperMall } from '../../../whitebox/v7h/upperMall.js'
import { Joinery, k } from '../../../src/galleria/kit.ts'
import { Ground } from '../../../src/v7/shared/body.ts'
import { WALKER } from '../../../src/v7/shared/space.ts'
import { navigation } from '../../../src/v7/shared/navigation.ts'
import { auditorium, drawRoller, rollerMounts } from '../../../src/v7/mall/upper/auditorium/index.ts'
import { threading } from '../../../src/v7/mall/upper/auditorium/stock.ts'
import { upperViews } from '../../../src/v7/mall/upper/views.ts'
import { shell } from '../../../src/v7/mall/upper/shell/index.ts'
import upper from '../../../src/v7/mall/upper.json' with { type: 'json' }

const room=upper.rooms.find(r=>r.id==='film')
const centres=[],heads=[],lenses=[]
const close=(a,b,e=.001)=>Math.abs(a-b)<e
upperMall.decorate(room,{
  box(x,y,z,w,h,d) {
    if (w===.612 && h===1.082 && d===.133)
      centres.push(new Vector3(x+room.x,y-.631,z+room.z-.306))
  },
  rod(x,y,z,u,v,w,r) {
    if (r===.144) lenses.push(new Vector3(x+room.x,y,z+room.z-.006))
  },
  animate(name,draw) {
    if(name!=='audience')return
    draw({box(){},cyl(){},ball(x,y,z,r){
      heads.push(new Sphere(new Vector3(x+room.x,y,z+room.z),r))
    }})
  },
})
assert.equal(centres.length,96)
assert.equal(heads.length,96)
assert.equal(lenses.length,2)

const bounds={x0:room.l,x1:room.right,z0:room.t,z1:room.b}
const site={blocks:[],supports:[],
  block(b){this.blocks.push(b)},support(p){this.supports.push(p)}}
const parts=[],material=new MeshBasicMaterial({side:DoubleSide})
let triangles=0

// Same-facing rectangular planes must not overlap, even at the joint
// between the shell and a finish owned by the auditorium. Opposed faces
// are allowed where construction layers touch.
const planes=new Map(),tickets=[],web=[],markers=[],plaster=[],fabric=new Map()
const exitLenses=[],exitSigns=[],mounts=[]
let rectangles=0
function checkPlane(tag,pos,normals,i) {
  const axis=[0,1,2].find(a=>Math.abs(normals[i+a])>.99999)
  if(axis===undefined)return
  const values=a=>[0,3,6,9].map(j=>pos[i+j+a])
  const plane=values(axis)
  if(Math.max(...plane)-Math.min(...plane)>1e-6)return
  const x=values((axis+1)%3),y=values((axis+2)%3)
  const x0=Math.min(...x),x1=Math.max(...x),y0=Math.min(...y),y1=Math.max(...y)
  if(x1-x0<1e-5||y1-y0<1e-5)return
  const area=Math.abs(x.reduce((sum,u,j)=>sum+.5*u*(y[(j+1)%4]-y[(j+3)%4]),0))
  if(Math.abs((x1-x0)*(y1-y0)-area)>1e-8)return
  const key=[axis,Math.round(plane[0]*1e5),Math.sign(normals[i+axis])].join('/')
  if(!planes.has(key))planes.set(key,[])
  const peers=planes.get(key)
  if(tag.startsWith('film:'))for(const p of peers) {
    const u=Math.min(p.x1,x1)-Math.max(p.x0,x0),v=Math.min(p.y1,y1)-Math.max(p.y0,y0)
    assert.ok(u<1e-5 || v<1e-5,'overlap '+tag+' / '+p.tag+' at '+key+' face '+i/12)
  }
  peers.push({tag,x0,x1,y0,y1})
  rectangles++
}
function collect({tag,pos,ix,normals,light,material:paper,uv}) {
  assert.ok(pos.every(Number.isFinite) && light.every(Number.isFinite) && paper.every(Number.isFinite),tag)
  for(let i=0;i<normals.length;i+=3)
    assert.ok(close(Math.hypot(normals[i],normals[i+1],normals[i+2]),1,1e-4),tag+' normal')
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(pos,3))
  geometry.setIndex(ix)
  geometry.computeBoundingBox()
  const box=geometry.boundingBox
  if(!tag.startsWith('spool:')&&(box.max.x<room.l || box.min.x>room.right || box.max.z<room.t || box.min.z>room.b)) {
    geometry.dispose()
    return
  }
  if(!tag.startsWith('spool:')) for(let i=0;i<pos.length;i+=12)checkPlane(tag,pos,normals,i)
  if(tag==='film:wall'||tag==='upper:shell:film')for(let i=0;i<pos.length;i+=12){
    if(paper[i/3*4+3]!==k.neon || Math.abs(pos[i+2]+11.2)>1.05)continue
    assert.deepEqual(light.slice(i/3*2,i/3*2+8),[0,1,0,1,0,1,0,1],'EXIT not on the backup circuit')
    const quad=[0,3,6,9].map(j=>new Vector3().fromArray(pos,i+j))
    exitSigns.push({tag,quad,centre:quad[0].clone().lerp(quad[2],.5),print:uv.slice(i/3*2,i/3*2+8)})
  }
  if(tag==='film:rake') for(let i=0;i<pos.length;i+=12){
    if(paper[i/3*4+3]===k.backup && normals[i+1]>.95) {
      markers.push(new Vector3().fromArray(pos,i).lerp(new Vector3().fromArray(pos,i+6),.5))
    }
  }
  if(tag==='film:wall') for(let i=0;i<pos.length;i+=12){
    if(normals[i+1]<-.999 && pos[i+1]>2 && pos[i+1]<3)
      mounts.push([new Vector3().fromArray(pos,i),new Vector3().fromArray(pos,i+6)])
    if(paper[i/3*4+3]===k.backup && pos[i+1]<2.65)
      exitLenses.push(new Vector3().fromArray(pos,i).lerp(new Vector3().fromArray(pos,i+6),.5))
  }
  if(tag.startsWith('film:row:')) for(let i=0;i<pos.length;i+=12) {
    if(paper[i/3*4+3]===k.print && normals[i+1]>.95)tickets.push(pos.slice(i,i+12))
    // Only compare the moquette sides of joins with the vinyl and enamel.
    if(paper[i/3*4+3]===k.twill){
      for(let j=i;j<i+12;j+=3){
        const p=pos.slice(j,j+3).map(n=>Math.round(n*1e5)).join()
        const u=j/3*2,m=j/3*4
        const tex=uv.slice(u,u+2),chart=light.slice(u,u+2)
        assert(tex[0]<-2.5 && tex[1]>=0,'Cloth reached the shoe lighting mask')
        assert(chart[0]<0 && chart[1]>0,'Unlit upholstery at '+p)
        if(!fabric.has(p))fabric.set(p,[])
        fabric.get(p).push({tex,chart,normal:normals.slice(j,j+3),rgb:paper.slice(m,m+3)})
      }
    }
  }
  if(tag==='film:booth')for(let i=0;i<pos.length;i+=3){
    if(normals[i+2]>.999 && close(pos[i+2],-9.153,.00001) && paper[i/3*4+3]===k.render)
      plaster.push([pos[i],pos[i+1],light[i/3*2],light[i/3*2+1]])
  }
  if(tag==='film:booth') for(let i=0;i<ix.length;i+=3){
    const m=paper[ix[i]*4+3]
    if(m===k.print||m===k.vinyl)
      for(const j of ix.slice(i,i+3))web.push(...pos.slice(j*3,j*3+3))
  }
  const mesh=new Mesh(geometry,material)
  mesh.name=tag
  parts.push(mesh)
  triangles+=ix.length/3
}
// Generate the real physical shell too. Its door reveals, skirt and
// carpet are part of the tests but not of the auditorium asset budget.
const shellKit=new Joinery(collect)
for(const _ of shell(shellKit,site)) {}
triangles=0
const kit=new Joinery(collect,true)
kit.density=10
let cursor=site.blocks.length,seatSlices=0
for(const _ of auditorium(kit,site)) {
  const seats=site.blocks.slice(cursor).filter(b=>b.id.startsWith('film:seat:'))
  cursor=site.blocks.length
  if(seats.length)seatSlices++
  assert.ok(seats.length<=4,'more than four chairs built between yields')
}
assert.equal(parts.filter(p=>p.name.startsWith('film:row:')).length,6,'row generator split static batches')
assert.ok(kit.chartData.every(Number.isFinite))
assert.ok(kit.lampData.every(Number.isFinite))
assert.ok(kit.lampData.some((v,i)=>i%8===7 && Math.abs(v)===3),'battery supply')
assert.equal(parts.filter(p=>p.name==='film:booth').length,2,'extra booth batch')
// The mixed warm and cool illumination must not break into bands across
// the projectionist's side of the wall at the head or sill of the ports.
const piers=planes.get('2/-915300/1').filter(p=>p.tag==='film:booth')
for(const x of [-2.992,0,2.992]){
  const pier=piers.find(p=>p.x0<x && p.x1>x && close(p.y0,1.65) && close(p.y1,4.838))
  assert(pier,'Broken plaster surface beside the projector at '+x)
  assert(close(pier.x1-pier.x0,x===0?1.73:1.946))
}
// A single affine map over all three piers and four rails guarantees
// identical samples on every shared edge, including the T-junctions.
assert.equal(plaster.length,7*4)
for(const [p,u] of [[0,2],[1,3]]){
  const coords=plaster.map(v=>v[p]),texels=plaster.map(v=>v[u])
  const lo=Math.min(...coords),hi=Math.max(...coords),a=Math.min(...texels),b=Math.max(...texels)
  const slope=(b-a)/(hi-lo)
  assert(a>0 && slope>=16,'Low resolution near the projection ports')
  for(const v of plaster)assert(close(v[u],a+slope*(v[p]-lo),.00001),'Projection wall lighting seam')
}
const height=kit.map.height
let sharedPins=0
for(const [key,points] of fabric){
  for(let i=1;i<points.length;i++){
    assert.deepEqual(points[i],points[0],'Cloth seam at '+key)
    sharedPins++
  }
}
// 592 cloth corners per chair, sewn at 173 distinct positions.
assert.equal(sharedPins,centres.length*(592-173),'Missing upholstery joins')
// Follow the front centre of each back up through the shoulder seam.
// Its four incident patches must use the same piece of fabric.
const cuts=new Set()
for(const c of centres)for(const [y,z] of [[.819,.258-.097*.918],[1.023,.306-.093*.918],[1.126,.318-.085*.918]]){
  const key=[c.x,c.y+y,c.z+z].map(n=>Math.round(n*1e5)).join()
  const points=fabric.get(key)
  assert.equal(points?.length,4,'Open upholstery at '+key)
  if(y===.819)cuts.add(points[0].tex.join())
}
assert.equal(cuts.size,96,'Duplicated upholstery swatches')
const staticCount=triangles
kit.dynamic=true
assert.equal(rollerMounts.length,4)
for(const [i,{x,y,z,feed}] of rollerMounts.entries()) {
  const start=parts.length
  kit.group('spool:'+i)
  drawRoller(kit,feed)
  kit.group('end')
  assert.ok(parts.length>start,'missing film roll')
  for(const part of parts.slice(start)){
    part.position.set(x,y,z)
    part.rotation.x=i*.573
    part.updateMatrixWorld(true)
    assert.ok(part.geometry.boundingBox.max.x<.043)
  }
}
assert.equal(kit.map.height,height,'moving parts allocated static charts')
// The two generators share the same EXIT stencil in the production atlas.
assert.ok([...kit.plates.keys()].every(k=>k.startsWith('a2:')||k==='u2:exit'))
for(const book of [shellKit,kit]){
  const plate=book.plates.get('u2:exit')
  assert.ok(plate && plate.w===212 && plate.h===84,'missing EXIT stencil')
}
const area=[...kit.plates.values()].reduce((n,{w,h})=>n+w*h,0)
assert.ok(area<700000,'oversize print run')
assert.ok(staticCount<=150368+12000,'auditorium static budget')
assert.ok(triangles<175000,'cinema triangle budget exceeded')
const ray=new Raycaster(),up=new Vector3(0,1,0),down=new Vector3(0,-1,0)
const count={seats:0,heads:0,beams:0,steps:0,clearance:0,perforations:0,visibleRuns:0}

// Keep regular face culling for these tests. The web must be readable
// from the service aisle as well as the inboard side of the mechanism.
material.side=FrontSide
const stock=new Mesh(new BufferGeometry().setAttribute('position',new Float32BufferAttribute(web,3)),material)
for(const [i,mount] of rollerMounts.entries()){
  const {bank,x,y,z,feed}=mount
  const path=threading(feed)
  const shift=z+(feed?8.472:7.838)
  const at=p=>new Vector3(x,p.y,p.z+shift)
  const start=at(path[0]),axis=new Vector3(x,y,z)
  const d=start.clone().sub(axis).normalize()
  assert.ok(close(start.distanceTo(axis),feed?.208:.145,.00001))
  assert.ok(Math.abs(d.dot(at(path[1]).sub(start).normalize()))<1e-7,'film is not tangent')
  assert.ok(close(path.at(-1).y,3.286,.00001))
  const reel=parts.find(p=>p.name==='spool:'+i)
  ray.near=.00001;ray.far=.007
  ray.set(start.clone().addScaledVector(d,.004),d.clone().negate())
  const [pack]=ray.intersectObject(reel,false)
  assert.ok(pack && close(pack.distance,.004,.00035),'stock detached from pack')
  const view=bank?upperViews.spools:upperViews.projectionist
  const eye=new Vector3(view.x,view.y+1.586,view.z)
  for(const t of [.804,.832,.861]){
    const target=start.clone().lerp(at(path[1]),t)
    ray.far=eye.distanceTo(target)+.0004
    ray.set(eye,target.clone().sub(eye).normalize())
    const [hit]=ray.intersectObjects(parts,false)
    assert.ok(hit && hit.point.distanceTo(target)<.0004,'reel '+i+' obscured by '+hit?.object.name+' at '+hit?.point.toArray())
    count.visibleRuns++
  }
  for(let j=1;j<path.length;j++){
    const a=path[j-1],b=path[j]
    const n=new Vector3(0,b.z-a.z,a.y-b.y).normalize()
    ray.far=.0017
    function pierce(s,u,t){
      const p=at(a).lerp(at(b),(s-a.s)/(b.s-a.s))
      p.x+=u
      ray.set(p.addScaledVector(n,t*.001),n.clone().multiplyScalar(-t))
      return ray.intersectObject(stock,false).length!==0
    }
    for(const side of [-1,1]){
      assert.ok(pierce((a.s+b.s)/2,0,side),'one-sided film')
      for(let h=Math.floor(a.s/.00475);h*.00475<b.s;h++) {
        const centre=(h+.5)*.00475
        if(centre<a.s || centre>=b.s)continue
        assert.ok(!pierce(centre,side*.0147,1),'sealed sprocket hole')
        assert.ok(pierce(centre,side*.0167,-1),'broken outside rail')
        count.perforations++
      }
    }
  }
}
stock.geometry.dispose()

// Approach the signs from both directions on the flat carpet, then look
// across from the raised aisle. Check actual UV order against the stencil
// and the viewer's right: a readable front does not prove the reverse face.
const body=new Ground(site)
let signRays=0
function readExit(eye,forward,{tag,quad,centre,print}){
  const book=tag==='film:wall'?kit:shellKit
  assert.deepEqual(print,book.card('u2:exit',212,84))
  const right=forward.clone().cross(up), [a,b,,d]=quad
  assert.ok(b.clone().sub(a).dot(right)>.55 && d.y-a.y>.215,'reversed or undersized EXIT')
  const h=eye.y-WALKER.eye
  assert.ok(!body.hit(eye.x,eye.z,h) && close(body.floor(eye.x,eye.z,h),h),'invalid EXIT viewpoint '+eye.toArray())
  for(const corner of [...quad,centre]){
    const target=corner.clone().lerp(centre,.06)
    const dir=target.clone().sub(eye)
    const half=dir.dot(forward)*Math.tan(65*Math.PI/360)
    assert.ok(Math.abs(dir.y)<half && Math.abs(dir.dot(right))<half*4/3,'EXIT outside 4:3 view')
    ray.near=.001
    ray.far=dir.length()+.0003
    ray.set(eye,dir.normalize())
    const [hit]=ray.intersectObjects(parts,false)
    assert.ok(hit?.object.name===tag && hit.point.distanceTo(target)<.0003,
      'EXIT from '+eye.toArray()+' obscured by '+hit?.object.name+' at '+hit?.point.toArray())
    signRays++
  }
}
assert.equal(exitSigns.length,6)
for(const side of [-1,1]){
  const signs=exitSigns.filter(s=>s.centre.x*side>0)
  const [front,back]=signs.filter(s=>s.tag==='film:wall').sort((a,b)=>a.centre.z-b.centre.z)
  const flush=signs.find(s=>s.tag==='upper:shell:film')
  assert.ok(front && back && flush && front.centre.distanceTo(back.centre)<.125)
  // Cut through the box, feed arm and wall plate. Their undersides must
  // meet without a gap, clear the header and finish at the shell liner.
  const z=(front.centre.z+back.centre.z)/2, mounting=[]
  for(const [a,b] of mounts)if(a.x*side>8 && (a.z-z)*(b.z-z)<0){
    assert.ok(a.y>2.608,'EXIT below the door header')
    mounting.push([a.x*side,b.x*side].sort((u,v)=>u-v))
  }
  mounting.sort(([a],[b])=>a-b)
  assert.equal(mounting.length,3)
  let edge=mounting[0][0]
  for(const [lo,hi] of mounting){
    assert.ok(close(lo,edge,.0001),'detached EXIT at '+side*edge)
    edge=hi
  }
  assert.ok(close(edge,8.9,.0001),'EXIT plate detached from liner')
  for(const {quad} of [front,back])for(const p of quad)
    assert.ok(p.x*side>mounting[0][0] && p.x*side<mounting[0][1],'EXIT print outside case')
  // The first two positions are the two chase approaches. Include the
  // tight line against the dado and the blind return behind the doorway.
  for(const [x,z] of [[7.96,-19.28],[8.24,-17.45],[8.51,-14.25],[8.17,-13.26]])
    readExit(new Vector3(side*x,WALKER.eye,z),new Vector3(0,0,1),front)
  for(const x of [8.1,8.51])readExit(new Vector3(side*x,WALKER.eye,-7.72),new Vector3(0,0,-1),back)
  readExit(new Vector3(side*7.19,WALKER.eye+1.65,-11.2),new Vector3(side,0,0),flush)
}
material.side=DoubleSide
// The tickets turn around two different axles. Check every corner, not
// only each centre, against the triangles of the actual upholstered pan.
assert.equal(tickets.length,6)
let onFabric=0
for(const sheet of tickets)for(let i=0;i<12;i+=3){
  ray.near=.0001
  ray.far=.004
  ray.set(new Vector3().fromArray(sheet,i),down)
  const [cloth]=ray.intersectObjects(parts,false)
  assert.ok(cloth?.object.name.startsWith('film:row:'),'unsupported ticket')
  if(cloth.distance<.001)onFabric++
}
assert.equal(onFabric,16,'middle of ticket lifted off pan')

// A person descending each of the three aisles sees two amber windows
// on every nosing, including both sides of the break at C.
assert.equal(markers.length,11*3*2)
for(const marker of markers) {
  const from=new Vector3(Math.round(marker.x/7.19)*7.19,marker.y+1.736,marker.z+.78)
  ray.far=from.distanceTo(marker)+.0005
  ray.set(from,marker.clone().sub(from).normalize())
  const [hit]=ray.intersectObjects(parts,false)
  assert.ok(hit && hit.point.distanceTo(marker)<.0005,'hidden descending lamp at '+marker.toArray())
}
const lamps=[]
for(let i=0;i<kit.lampData.length;i+=8)lamps.push(new Vector3().fromArray(kit.lampData,i))
// Walkers outside the retaining cheeks have no direct view of the
// riser lights. Check their separate emergency circuit along each lane.
assert.equal(exitLenses.length,10)
assert.equal(lamps.filter((_,i)=>kit.lampData[8*i+7]===-3).length,33)
let exitRays=0
function wash(lamp,target) {
  const d=target.clone().sub(lamp)
  // Profile +3 in transport.cl has zero output beyond this cone.
  assert.ok(-d.y/d.length()>.42,'target outside emergency cone')
  ray.near=.0001
  ray.far=d.length()-.001
  ray.set(lamp,d.normalize())
  const [hit]=ray.intersectObjects(parts,false)
  assert.ok(!hit,'exit wash obstructed at '+hit?.point.toArray())
  exitRays++
}
for(const side of [-1,1]) {
  const circuit=lamps.filter((p,i)=>side*p.x>8.7 && kit.lampData[8*i+7]===3)
  const low=circuit.filter(p=>p.y<.6).sort((a,b)=>b.z-a.z)
  const high=circuit.filter(p=>p.y>2.45 && p.y<2.639)
  assert.equal(low.length,4)
  assert.equal(high.length,2)
  for(const [i,p] of low.entries()){
    assert.ok(close(p.z,-12.97-1.38*i,.06),'low lamp out of alignment')
    const lens=exitLenses.find(a=>a.x*side>0 && close(a.z,p.z))
    assert.ok(lens && lens.y<.5,'unlit dado fitting')
    const from=new Vector3(side*8.25,lens.y,p.z)
    ray.near=.001
    ray.far=from.distanceTo(lens)+.0005
    ray.set(from,lens.clone().sub(from).normalize())
    const [hit]=ray.intersectObjects(parts,false)
    assert.ok(hit && hit.point.distanceTo(lens)<.0005,'sealed louvre')
    for(const dz of [-.16,0,.16])wash(p,new Vector3(side*8.25,.003,p.z+dz))
  }
  for(const p of high){
    const lens=exitLenses.find(a=>a.x*side>0 && a.y>2.6)
    assert.ok(lens && lens.distanceTo(p)<.136,'missing downlight under exit sign')
    wash(p,new Vector3(side*8.91,.03,-11.2))
    wash(p,new Vector3(side*8.43,1.21,-12.62))
  }
  // Check the true envelope, including all four sheet metal returns,
  // against the existing collision. No extra blockers in the flat lane.
  const trim=site.blocks.find(b=>b.id==='film:dado' && b.x0*side>0 && b.z0<-16 && b.z1>-13)
  assert.ok(trim)
  for(const part of parts.filter(p=>p.name==='film:wall')){
    const pos=part.geometry.attributes.position
    for(let i=0;i<pos.count;i++) {
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
      if(side*x<8 || y<.3 || y>.52 || z<-18 || z>-12.45)continue
      assert.ok(x>=trim.x0 && x<=trim.x1,'footlight intrudes into lane at '+[x,y,z])
    }
  }
  const cove=lamps.filter(p=>close(p.y,6.045) && Math.sign(p.x)===side).sort((a,b)=>a.z-b.z)
  assert.equal(cove.length,18)
  for(let i=0;i<cove.length;i++) {
    if(i)assert.ok(cove[i].z-cove[i-1].z>.87 && cove[i].z-cove[i-1].z<.95)
    ray.near=.001
    ray.far=.15
    ray.set(cove[i],up)
    assert.equal(ray.intersectObjects(parts,false).length,0,'strip source eclipsed by beam')
  }
  const x=side*1.448
  const lamp=lamps.find(p=>close(p.y,4.128) && Math.sign(p.x)===side)
  assert.ok(lamp)
  // The fire shutter, metallic lip and feed spindle must not eclipse
  // the working side. Trace to both printed plates on each projector.
  for(const target of [new Vector3(x+.267,3.033,-8.526),new Vector3(x+.34,2.685,-8.381)]) {
    ray.near=.0001
    ray.far=lamp.distanceTo(target)-.0007
    ray.set(lamp,target.clone().sub(lamp).normalize())
    const [hit]=ray.intersectObjects(parts,false)
    assert.ok(!hit,'task light obstructed at '+hit?.point.toArray())
  }
}
function check(from,x,y,occupied,kind) {
  const dir=new Vector3(x,y,-23.8).sub(from)
  ray.far=dir.length()-.001
  ray.near=occupied?.01:.005
  ray.set(from,dir.normalize())
  const [hit]=ray.intersectObjects(parts,false)
  if(hit)assert.fail(kind+' from '+from.toArray()+' hit '+hit.object.name+' at '+hit.point.toArray())
  for(const head of heads) {
    if (head.containsPoint(from)) continue
    assert.ok(!ray.ray.intersectsSphere(head),'occupied '+from.toArray()+' vs '+head.center.toArray())
  }
  if(occupied) count.seats++
  else count.beams++
  count.heads++
}
for (const centre of centres){
  const {x,y,z}=centre
  const b=body.hit(x,z,y)
  assert.ok(b?.id.startsWith('film:seat:'),'missing cushion collision '+centre.toArray())
  assert.ok(close(body.floor(x,z,y),y))
  // The crown of the actual curved backing must still be where the
  // whitebox placed it. A count of procedural seat calls isn't enough.
  ray.set(new Vector3(x,y+1.5,z+.322),down)
  ray.near=.01;ray.far=1
  const [crown]=ray.intersectObjects(parts,false)
  assert.ok(crown?.object.name.startsWith('film:row:') && close(crown.point.y,y+1.172))
  const eye=new Vector3(x,y+1.15,z)
  for (const [u,v] of [[0,3.45],[0,1.45],[-4.79,1.45],[4.79,1.45],[-4.79,5.44],[4.79,5.44],[-2.66,5.44],[2.66,1.45]])
    check(eye,u,v,true,'seat')
}
for(const eye of lenses)for (const x of [-4.79,4.79]) for(const y of [1.45,5.45])
  check(eye,x,y,false,'projector')

const nav=navigation(body,bounds)
const doors=room.doors.map(d=>[d.x,d.z])
for(const start of doors)for(const end of [...doors,[0,-20]]){
  if(start===end)continue
  const route=nav.route(start,end)
  assert.ok(route,'door '+start+' → '+end)
  const p={x:start[0],y:0,z:start[1]}
  for (const [u,v] of route.slice(1)){
    body.move(p,u-p.x,v-p.z)
    assert.ok(close(p.x,u) && close(p.z,v) && close(p.y,0))
  }
}
function travel(p,x,z,h){
  const u=p.x,v=p.z, n=Math.ceil(Math.hypot(x-u,z-v)/.043)
  for(let i=1;i<=n;i++){
    const a=u+(x-u)*i/n,b=v+(z-v)*i/n,y=p.y
    assert.ok(body.step(p,a,b),'walk blocked at '+[a,b]+' by '+body.hit(a,b,y)?.id)
    assert.ok(Math.abs(p.y-y)<.150001,'excessive tread at '+[a,b])
    count.steps++
    if(i%5===0||i===n) {
      // A projecting nosing may be up to one 150 mm step above the
      // walking plane. Start the headroom measurement just beyond it.
      ray.near=.002;ray.far=1.835
      ray.set(new Vector3(p.x,p.y+.165,p.z),up)
      const [ceiling]=ray.intersectObjects(parts,false)
      assert.ok(!ceiling,'clearance '+ceiling?.object.name+' at '+[a,b])
      ray.far=.17
      ray.set(new Vector3(p.x,p.y+.165,p.z),down)
      const [tread]=ray.intersectObjects(parts,false)
      assert.ok(tread && close(tread.point.y,p.y,.16),'invisible tread at '+[a,b])
      count.clearance++
    }
  }
  assert.ok(close(p.y,h),'landing '+[x,p.y,z]+' expected '+h)
}
for(const x of [-7.19,0,7.19]) {
  const p={x,y:0,z:-19}
  travel(p,x,-10,1.65)
  travel(p,x,-19,0)
}
for(const z of [-14.46,-14.22,-13.98]){
  const p={x:-7.19,y:0,z:-19}
  travel(p,-7.19,z,.9)
  travel(p,7.19,z,.9)
  travel(p,-7.19,z,.9)
}
// The projectionist can actually reach both machines at the through
// landing and enter the booth from its single east side door.
const operator={x:0,y:0,z:-19}
for(const [x,z] of [[0,-9.95],[4.6,-9.95],[4.6,-7.83],[2.13,-7.83],
                    [2.13,-7.46],[0,-7.46],[0,-8.53],[0,-7.46],[-2.27,-7.46],[-2.27,-8.46]])
  travel(operator,x,z,1.65)
assert.ok(body.hit(1.448,-8.153,1.65)?.id.startsWith('film:projector'))
assert.equal(count.seats,768)
assert.equal(count.beams,8)
console.log('V7H cinema', {staticCount,rollers:triangles-staticCount,markers:markers.length,exitRays,signRays,area,lamps:lamps.length,rectangles,seatSlices,sharedPins,onFabric,...count})
for (const part of parts)part.geometry.dispose()
material.dispose()
