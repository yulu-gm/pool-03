// A room mask may retain too much, but it must never discard a room
// connected by an unobstructed eye ray. Use independently swept solids
// from the actual fixtures and floor heights, not the portal graph.
import assert from 'node:assert/strict'
import { Box3, Group, PerspectiveCamera, Ray, Vector3 } from 'three'
import { modules } from '../modules.mjs'
import { batches } from '../../../src/v7/mall/batching.ts'
import { WALKER } from '../../../src/v7/shared/space.ts'
import { local, world } from '../../../src/v7/shared/world.ts'
import { staticSurvey, site as groundSite } from '../../../src/v7/mall/solids.ts'
import { byId, phoneToBridge, storeToBridge } from '../../../src/v7/mall/plan.ts'
import { geometry } from '../../../src/v7/mall/geometry.ts'
import { upperGeometry } from '../../../src/v7/mall/upper/geometry.ts'
import { upperSite } from '../../../src/v7/mall/upper/solids.ts'
import { bounds, film, rooms, roomAt } from '../../../src/v7/mall/upper/plan.ts'
import { upperViews } from '../../../src/v7/mall/upper/views.ts'

const { visibleRooms,seesLanding,screenFinder }=await modules(`
  export {visibleRooms,seesLanding} from './src/v7/mall/upper/visibility.ts'
  export {screenFinder} from './src/v7/mall/upper/print-room.ts'
`)
const survey=staticSurvey()
const batch=batches(new Group())
for(const _ of upperGeometry(batch.kit,survey.survey)){}
const {ground,height}=upperSite(survey)
const stations=[], targets=[]
const stress=process.argv.includes('--stress')
const bits=Object.fromEntries(rooms.map((r,i)=>[r.id,1<<i]))
function station(x,z,critical=false){
  const h=height(x,z),room=roomAt(x,z)
  if(!room||!Number.isFinite(ground.floor(x,z,h))||ground.hit(x,z,h)){
    assert(!critical,'Invalid view or doorway at '+[x,z])
    return
  }
  const mask=visibleRooms(x,z,rooms.indexOf(room))
  assert(mask&bits[room.id],'Lost camera room at '+[x,z])
  const site={point:[x,z],eye:h+WALKER.eye,id:room.id,mask}
  // Include all door centres and camera views as both origins and targets.
  if(critical||stress||stations.length%5===0)targets.push(site)
  stations.push(site)
  return mask
}
for(let z=bounds.z0+.3;z<bounds.z1;z+=.64)
  for(let x=bounds.x0+.25;x<bounds.x1;x+=.64)station(x,z)
const views={}
for(const [name,{x,z}] of Object.entries(upperViews))views[name]=station(x,z,true)
const doors=new Map(rooms.flatMap(r=>r.doors.filter(d=>!d.tag).map(d=>[d.key,d])))
for(const {x,z,s} of doors.values()){
  const horizontal=s==='N'||s==='S'
  for(const d of [-.11,0,.11])station(x+(horizontal?0:d),z+(horizontal?d:0),true)
}
assert.equal(new Set(stations.map(s=>s.id)).size,rooms.length)
assert.equal(new Set(targets.map(s=>s.id)).size,rooms.length)
// A disabled culler would trivially pass every negative visibility check.
assert(!(views.gallery&bits.film) && !(views.cinema&bits.promenade))
assert(views.gallery&bits.diner,'The long K sightline through food and kitchen was lost')
assert(views.landing2L&bits.promenade,'The east corridor was lost')

let pairs=0,culled=0
for(const a of stations)for(const b of targets){
  if(a.id===b.id)continue
  pairs++
  if(a.mask&bits[b.id])continue
  culled++
  if(ground.sight(a.point,b.point,a.eye,false,b.eye))
    assert.fail('Visible room culled: '+a.id+' '+a.point+' → '+b.id+' '+b.point)
}
console.log('M2 visibility', {stations:stations.length,targets:targets.length,doors:doors.size,pairs,culled})

// A low counter or a gap between furniture may let the camera see a
// sliver of a landing that the collision boxes hide. Intersect the real
// triangles, ignoring glass and other transmitting batches. Build a
// binary tree over panel bounds to avoid testing every triangle per ray.
function blockers(meshes,volume){
  const faces=[], a=new Vector3(),b=new Vector3(),c=new Vector3()
  for(const {buffer,material} of meshes){
    if(material==='glass'||!volume.intersectsBox(buffer.boundingBox))continue
    const p=buffer.attributes.position, ix=buffer.index.array
    assert.equal(ix.length%3,0,'Incomplete triangle in visibility mesh')
    // Static compaction can remove just one degenerate triangle from a
    // panel. The final group can therefore contain three indices, not six.
    for(let i=0;i<ix.length;i+=6){
      const box=new Box3(),limit=Math.min(i+6,ix.length)
      for(let j=i;j<limit;j++)box.expandByPoint(a.fromBufferAttribute(p,ix[j]))
      assert(Number.isFinite(box.min.lengthSq()+box.max.lengthSq()),'Invalid visibility bounds')
      if(!volume.intersectsBox(box))continue
      faces.push({box,p,ix,i,limit,double:material==='foliage'})
    }
  }
  function build(list){
    const box=new Box3()
    for(const f of list)box.union(f.box)
    if(list.length<=12)return {box,list}
    const size=box.getSize(a)
    const axis=size.x>size.z?(size.x>size.y?'x':'y'):(size.z>size.y?'z':'y')
    const mid=list.length>>1
    list.sort((u,v)=>u.box.min[axis]+u.box.max[axis]-v.box.min[axis]-v.box.max[axis])
    return {box,left:build(list.slice(0,mid)),right:build(list.slice(mid))}
  }
  const tree=build(faces),ray=new Ray(),hit=new Vector3()
  function blocked(node,end){
    if(!ray.intersectsBox(node.box))return false
    if(!node.list)return blocked(node.left,end)||blocked(node.right,end)
    for(const {p,ix,i,limit,double,box} of node.list){
      if(!ray.intersectsBox(box))continue
      for(let j=i;j<limit;j+=3){
        a.fromBufferAttribute(p,ix[j])
        b.fromBufferAttribute(p,ix[j+1])
        c.fromBufferAttribute(p,ix[j+2])
        if(ray.intersectTriangle(a,b,c,!double,hit)&&hit.distanceToSquared(ray.origin)<end)return true
      }
    }
    return false
  }
  return (site,target)=>{
    ray.origin.set(site.point[0],site.eye,site.point[1])
    ray.direction.subVectors(target,ray.origin).normalize()
    return blocked(tree,ray.origin.distanceToSquared(target)-1e-6)
  }
}
// K's casing belongs to M1. Include both sides of the finished opening
// and aim 20 cm past the seam, beyond the jamb returns and threshold.
const lower=batches(new Group())
const first=staticSurvey()
for(const _ of geometry(lower.kit,first.survey)){}
const offset=local('M2',world('M1',[0,0,0]))
for(const {buffer} of lower.meshes)buffer.translate(...offset)
const volume=new Box3(new Vector3(bounds.x0,0,bounds.z0),
  new Vector3(bounds.x1,Math.max(film.centre[1]+film.height/2,...stations.map(s=>s.eye)),bounds.z1+.21))
const blocked=blockers([...batch.meshes,...lower.meshes],volume)

// A view through the staff door can persist several metres into the
// vault. Check the actual matte and door meshes, independently of the
// room mask, and include both ends of the public exit dogleg.
{
  const dv=new PerspectiveCamera(360/Math.PI*Math.atan(.63707),4/3,.05,130)
  const playing=screenFinder(dv), hits=new Map(), centre=new Vector3(...world('M2',film.centre))
  const probes=[]
  for(const u of [-.495,-.25,0,.25,.495])for(const v of [-.49,0,.49])
    probes.push(new Vector3(film.centre[0]+u*film.aperture,film.centre[1]+v*film.height,film.centre[2]+.006))
  let hidden=0,beyond=0
  for(const site of stations){
    const [x,z]=site.point
    if(site.id==='film'||z<=film.centre[2]+.006)continue
    dv.position.set(...world('M2',[x,site.eye,z]))
    dv.lookAt(centre)
    dv.updateMatrixWorld()
    const lit=playing()
    if(!lit)hidden++
    if(!probes.some(p=>!blocked(site,p)))continue
    assert((site.mask&bits.film)&&lit,'Visible print frozen in '+site.id+' '+site.point)
    if(x>=13)beyond++
    hits.set(site.id,1+(hits.get(site.id)??0))
    dv.rotateY(Math.PI)
    dv.updateMatrixWorld()
    assert(!playing(),'Projection exposed behind DV at '+site.point)
  }
  assert(beyond>0 && hidden>0 && ['lightTrap','filmExit','filmStore'].every(id=>hits.has(id)))
  // At full zoom the centre misses the finder, but the right edge is
  // still on the tape. Turning to the adjacent wall removes it entirely.
  dv.position.set(...world('M2',[0,1.586,-20]))
  dv.zoom=4.4
  dv.updateProjectionMatrix()
  for(const [x,expected] of [[2.56,true],[6,false]]){
    dv.lookAt(...world('M2',[x,film.centre[1],film.centre[2]]))
    dv.updateMatrixWorld()
    assert.equal(playing(),expected,'Zoomed aperture at '+x)
  }
  console.log('M2 DV screen through side doors',{hits:Object.fromEntries(hits),beyond,hidden})
}
const landings=rooms.flatMap(r=>r.doors.filter(d=>d.tag))
assert.deepEqual(landings.map(d=>d.tag).sort(),['K','L'])
const failures=[]
for(const {tag,x,z,width,s} of landings){
  const bit=1<<(rooms.length+(tag==='K'?0:1))
  assert(!(views.cinema&bit),'Unneeded landing from the back row: '+tag)
  const probes=[]
  const half=width/2-.2,n=stress?4:2
  for(let j=-n;j<=n;j++)for(const y of [.08,.82,WALKER.eye,2.11,2.35])
    probes.push(new Vector3(x+half*j/n,y,z+(s==='S'?.2:-.2)))
  let visible=0,clear=0,hits=0,outsidePreload=0,missed=0,farthest
  for(const site of stations){
    const [u,v]=site.point,open=seesLanding(tag,u,v)
    assert.equal(open,!!(site.mask&bit),tag+' at '+site.point)
    if(open)visible++
    const free=probes.filter(p=>!blocked(site,p))
    if(!free.length)continue
    hits++
    clear+=free.length
    // M1 loads as one floor. Neither landing's proximity covers these rays.
    if(landings.every(d=>Math.hypot(d.x-u,d.z-v)>11.8))outsidePreload++
    const sample={room:site.id,x:+u.toFixed(3),z:+v.toFixed(3),
      metres:+Math.hypot(x-u,z-v).toFixed(3),rays:free.length}
    if(!farthest||sample.metres>farthest.metres)farthest=sample
    if(!open){
      missed++
      failures.push({tag,...sample,through:free.map(p=>p.toArray())})
    }
  }
  console.log(tag,{rays:probes.length*stations.length,clear,hits,visible,outsidePreload,farthest,missed})
  assert(visible<stations.length,'Landing always open: '+tag)
  assert(outsidePreload>0,'No long sightlines left at '+tag)
}
assert.deepEqual(failures,[],'Visible landing culled: '+JSON.stringify(failures))

// In the other direction the elevated K landing can be seen at a
// grazing angle through WHITECAP's freight doors. Ignore movable leaves
// to cover every slide position. Keep the actual stationary jambs.
const shop=byId.store, bridge=byId.foam.doors.find(d=>d.tag==='K')
const {ground:slab}=groundSite(first)
const shift=(x,y,z)=>new Vector3(x+offset[0],y+offset[1],z+offset[2])
const jambs=blockers([...batch.meshes,...lower.meshes],
  new Box3(shift(bridge.x-bridge.width/2,1.5,bridge.z-.25),shift(shop.right,bridge.up+2.4,shop.b)))
const aim=[]
for(let i=-4;i<=4;i++)for(const h of [.08,.82,WALKER.eye,2.11,2.35])
  aim.push(shift(bridge.x+i*(bridge.width/2-.2)/4,bridge.up+h,bridge.z-.09))
const pitch=stress?.12:.36
let checks=0,through=0,omitted=0
for(let x=shop.l+.05;x<shop.right;x+=pitch)for(let z=shop.t+.03;z<shop.b;z+=pitch){
  if(slab.hit(x,z,0)||slab.floor(x,z,0)!==0)continue
  const pt=shift(x,WALKER.eye,z),source={point:[pt.x,pt.z],eye:pt.y}
  const canSee=storeToBridge(x,z)
  if(!canSee)omitted++
  checks++
  if(aim.every(p=>jambs(source,p)))continue
  through++
  assert(canSee,'K disappeared through the freight glass at '+[x,z])
}
assert(through>0 && omitted>checks*.5,'Expected a bounded freight sightline')
console.log('M1 store to K',{checks,through,omitted})

// On the west side the top of K appears first in the wax. Trace both
// halves via the floor mirror, including the 9 mm clip plane, instead of
// treating an unobstructed line through the underside of a slab as a hit.
const west=byId.phone
const pane=blockers([...batch.meshes,...lower.meshes],
  new Box3(shift(west.l,-.02,bridge.z-.3),shift(bridge.x+bridge.width/2,bridge.up+2.4,west.b)))
const point=v=>({point:[v.x,v.z],eye:v.y})
let mirrors=0,reflections=0,distant=0
for(let x=west.right-.39;x>west.l;x-=pitch*2)for(let z=west.z-2;z<west.b;z+=pitch*2) {
  if(slab.hit(x,z,0)||slab.floor(x,z,0)!==0)continue
  for(const h of stress?[1.494,WALKER.eye,1.678]:[WALKER.eye]){
    const camera=point(shift(x,h,z)),virtual=shift(x,-h,z)
    for(const target of aim){
      const via=virtual.clone().lerp(target,h/(target.y-offset[1]+h))
      via.y+=.009
      mirrors++
      if(pane(camera,via)||pane(point(via),target))continue
      assert(phoneToBridge(x,z),'Lost K in the west lobby reflection at '+[x,z,h])
      assert(phoneToBridge(x,z,13.6))
      reflections++
      if(west.right-x>1.8)distant++
    }
  }
}
assert(distant>0,'No reflected control beyond the old west margin')
assert(!phoneToBridge(-35.45,-3.93,13.6),'Do not stage the cinema at the payphone')
console.log('M1 west lobby to K',{mirrors,reflections,distant})
lower.dispose()
batch.dispose()
