import {Frustum,Vector3,Vector4,type Box3,type Matrix4,type WebGLRenderTarget} from 'three'
import {frame,rooms,links,type MainRoom,type Zone} from '../shared/world'
import type {Game} from './game'
import {seaward,arcadeDepth,arcadeRadius,sill,oceanHeight,moonBasin} from '../main/moon/apertures'

import {waters,type Tank} from '../main/pools/data'
import {fileLeak} from '../main/continuity'
import {scissorWindow} from './reflection-window'

// Clip one horizontal sheet to the lens before asking for an optical ray.
// Looking north at a valve with the door on the east cannot justify a
// reflection of a different portion of the same pool behind the operator.
// The work arrays are reused by the sequential reflection selection pass.
const pool=frame('P−1'),hotel=frame('H+2'),moon=frame('00')
const polygon=()=>Array.from({length:24},()=>new Vector3())
let a=polygon(),b=polygon(),count=0
function clip(nx:number,ny:number,nz:number,k:number){
  let i=0,prev=a[count-1],d=nx*prev.x+ny*prev.y+nz*prev.z+k
  for(let j=0;j<count;j++){
    const cur=a[j],v=nx*cur.x+ny*cur.y+nz*cur.z+k
    if((v>=0)!==(d>=0))b[i++].lerpVectors(prev,cur,d/(d-v))
    if(v>=0)b[i++].copy(cur)
    prev=cur;d=v
  }
  const tmp=b;b=a;a=tmp;count=i
  return count>=3
}
function aperture(eye:Vector3,x:number,z:number,u:number,v:number){
  const ax=x-eye.x,az=z-eye.z,bx=u-eye.x,bz=v-eye.z
  const det=ax*bz-az*bx
  if(Math.abs(det)<1e-6)return true
  const sign=Math.sign(det)
  return clip(-az*sign,0,ax*sign,(az*eye.x-ax*eye.z)*sign)&&
    clip(bz*sign,0,-bx*sign,(bx*eye.z-bz*eye.x)*sign)
}
const rim=polygon(),middle=new Vector3(),sample=new Vector3()
function visible(g:Game,eye:Vector3,wet=false){
  middle.setScalar(0)
  for(let i=0;i<count;i++)middle.add(a[i])
  middle.multiplyScalar(1/count)
  const line=(p:Vector3)=>g.rig.line(eye.x,eye.y,eye.z,p.x,p.y+.025,p.z,.055,wet?'water':true)
  if(line(middle))return true
  // A centre pier or rail can hide the centroid without occluding the rim.
  for(let i=0;i<count;i++)
    if(line(sample.lerpVectors(a[i],middle,.034))||line(sample.lerpVectors(a[i],a[(i+1)%count],.5).lerp(middle,.034)))return true
  // A narrow slice beside the end post or top step can cover every
  // corner and the centroid. Test the inside of each rim triangle too.
  if(wet)for(let i=0;i<count;i++){
    const left=a[i],right=a[(i+1)%count]
    if(line(sample.lerpVectors(left,right,.25).lerp(middle,.17))||
       line(sample.lerpVectors(left,right,.75).lerp(middle,.17)))return true
  }
  return false
}
export const waterRange=21
type Bounds={l:number;r:number;t:number;b:number}
function outline(location:ReturnType<typeof frame>,w:Bounds,h:number){
  count=4
  a[0].set(...location.world(w.l,h,w.t));a[1].set(...location.world(w.r,h,w.t))
  a[2].set(...location.world(w.r,h,w.b));a[3].set(...location.world(w.l,h,w.b))
}
function sheet(location:ReturnType<typeof frame>,frustum:Frustum,w:Bounds,h:number){
  outline(location,w,h)
  for(const p of frustum.planes)if(!clip(p.normal.x,p.normal.y,p.normal.z,p.constant+.006))return false
  return true
}
// Use the finished interior faces for a ray on the wet vinyl. The
// survey grid runs through the middle of the 300 and 200 mm walls.
export const spill={l:rooms.wet.l+.15,r:rooms.wet.right-.1,t:rooms.wet.t+.15,b:rooms.wet.b-.1,level:fileLeak.level}
const ray=new Vector4(),office=frame('L0')
type Receiver={zone:Zone;h:number;anchor?:Tank}
// A and B hold the departure save floor all the way across. Bind the
// actual receiving layer and tank. During a drawdown, 02 crosses the
// heights of both 03 and 08 without ever sharing their banks.
export function waterPanel(plane:Receiver){
  const {zone,anchor}=plane
  if(zone==='L0')return {w:spill,location:office,h:fileLeak.level}
  if(zone==='00')return {w:moonBasin,location:moon,h:moonBasin.level}
  if(zone==='P−1'&&anchor)return {w:waters[anchor],location:pool,h:plane.h-pool.oy}
}
// A physical sightline must enter the correct landing, in front of
// its tread, through the width of its door. In particular, the top of
// B is above 03 in plan. A ray down through the office slab is invalid.
function landing(g:Game,eye:Vector3,location:typeof pool,h:number){
  if(g.tag!=='A'&&g.tag!=='B')return true
  const link=links[g.tag],entry=link.a.f===(location===office?'L0':'P−1')?link.a:link.b
  const r=rooms[entry.room as MainRoom],d=r.doors.find(v=>v.tag===g.tag)!
  const along=d.s==='N'||d.s==='S',axis=along?'z':'x'
  const [x,y,z]=entry.world,k=along?z:x,spread=.5*d.width+.022
  const side=Math.sign(location.world(r.x,0,r.z)[along?2:0]-k)
  const away=(k-eye[axis])*side
  if(away<-.18||location===office&&eye.y<=y+h)return false
  // The upper leg of A passes the X coordinate of its lower door.
  // A near-zero axial gap only counts inside the opening itself.
  if(away<.018)return Math.abs(along?eye.x-x:eye.z-z)<=spread
  if(!aperture(eye,x-(along?spread:0),z-(along?0:spread),x+(along?spread:0),z+(along?0:spread)))return false
  // A view across the preceding dogleg must also clear the inner
  // corner of the final straight. The nominal doorway encloses the
  // narrower stair width. Ignore the very short high-board landing.
  const corner=link.path[entry===link.a?1:link.path.length-2]
  const run=side*(k-corner[along?2:0])
  if(run>2*spread&&away>run-spread+.02){
    const q=k-side*(run-spread)
    if(along?!aperture(eye,x-spread,q,x+spread,q):!aperture(eye,q,z-spread,q,z+spread))return false
  }
  const below=y-location.oy-h
  if(below<=.0)return true
  const height=eye.y-y+.024
  if(height<=0)return false
  // Project the edge of the top step onto the receiver in world space.
  const edge=k+side*away*below/height
  return clip(along?0:side,0,along?side:0,-side*edge+.035)
}
// A deck visually reaches its finished level. Its movement collider
// stops a step below that level. Project the support edge so the optical
// test cannot see beneath the slab at the foot of a balcony. The drained
// lane instead has an open tunnel below the deck.
function poolWindow(g:Game,eye:Vector3,key:Tank,h:number){
  const w=waters[key],height=eye.y-pool.oy
  const tunnel=key==='well'&&g.room==='lane'
  if(!tunnel&&height<0&&key!==g.room)return false
  if(h<0&&height>.024&&!tunnel){
    const q=-h/height
    const l=pool.ox-w.r,r=pool.ox-w.l,t=pool.oz+w.t,b=pool.oz+w.b
    if(!clip( 1,0, 0,.026-l+(eye.x-l)*q)||!clip(-1,0, 0,.026+r+(r-eye.x)*q)||
       !clip( 0,0, 1,.026-t+(eye.z-t)*q)||!clip( 0,0,-1,.026+b+(b-eye.z)*q))return false
  }
  const source=g.tag==='A'?links.A.b.room:g.tag==='B'?links.B.a.room:g.room
  if(source===key)return true
  const doors=rooms[key].doors
  let d=doors.find(d=>!d.tag&&d.o===source)
  if(!d){
    // A room corner can be within range while all its openings are
    // beyond it. If only one door is near enough, cut to that door
    // too. Two successive arches frame 08 from the 25 m passage.
    const x=pool.ox-eye.x,z=eye.z-pool.oz
    for(const v of doors){
      if(v.tag)continue
      const along=v.s==='N'||v.s==='S',half=.5*v.width
      const dx=Math.max(0,Math.abs(x-v.x)-(along?half:0))
      const dz=Math.max(0,Math.abs(z-v.z)-(along?0:half))
      if(dx*dx+dz*dz>waterRange*waterRange)continue
      if(d)return true
      d=v
    }
    if(!d)return false
  }
  // The tiled arches have two 160 mm piers and at least 461 mm of
  // depth. Leave 5 mm at the reveals. From a side aisle a single cut at
  // the wall centre can place every sample behind a pier. Trim against
  // both faces, stopping at the actual bank in the flooded corridor.
  const along=d.s==='N'||d.s==='S',span=.5*d.width-.155
  const [x,,z]=pool.world(d.x,0,d.z)
  const gap=along?eye.z-z:eye.x-x
  if(Math.abs(gap)<.14)return true
  const bank=along?Math.max(w.t-d.z,d.z-w.b,0):Math.max(w.l-d.x,d.x-w.r,0)
  const depth=Math.min(.226,bank,Math.abs(gap)-.012)
  const u=along?span:0,v=along?0:span
  const dx=along?0:depth,dz=along?depth:0
  // The drain water begins on the door axis. Keep its original single
  // opening and let the moving blade decide visibility.
  return (!depth||aperture(eye,x+dx-u,z+dz-v,x+dx+u,z+dz+v))&&
    aperture(eye,x-dx-u,z-dz-v,x-dx+u,z-dz+v)
}
// A water tap is guarded against all four projected edges. A rectangle
// around those edges can still submit the entire 08 statue to the 62 mm
// puddle across the sill. Intersect each world box with the cone from the
// *virtual* eye to the physical banks. Test the supporting corner of each
// inward plane; no division, even when the eye lies below the surface.
export function poolCone(key:Tank,h:number,eye:Vector3){
  const w=waters[key],s=Math.sign(h-eye.y),d=Math.abs(h-eye.y)
  const l=s*(eye.x-pool.ox+w.r+.026),r=s*(pool.ox-w.l-eye.x+.026)
  const t=s*(eye.z-pool.oz-w.t+.026),b=s*(pool.oz+w.b-eye.z+.026)
  return ({min,max}:Box3)=>{
    const low=min.y-eye.y,high=max.y-eye.y
    return d*(max.x-eye.x)+l*(l<0?low:high)>=0&&d*(eye.x-min.x)+r*(r<0?low:high)>=0&&
      d*(max.z-eye.z)+t*(t<0?low:high)>=0&&d*(eye.z-min.z)+b*(b<0?low:high)>=0
  }
}
// The reflected room need only cover texels that an actual water fragment
// can read. Intersect in the *main* frustum, then project onto the oblique
// target. Always include both sides of the depth-aware lookup, plus two
// texels for linear filtering. Leave the camera projection untouched.
export function returnWindow(g:Game,eye:Vector3,frustum:Frustum,plane:Receiver,pv:Matrix4,target:WebGLRenderTarget){
  const panel=waterPanel(plane)
  if(!panel||!sheet(panel.location,frustum,panel.w,panel.h)||!landing(g,eye,panel.location,panel.h))return
  if(plane.anchor&&!poolWindow(g,eye,plane.anchor,panel.h))return
  let left=1,right=-1,top=-1,bottom=1
  for(let i=0;i<count;i++){
    const p=a[i]
    ray.set(p.x,p.y,p.z,1).applyMatrix4(pv)
    if(ray.w<.001)return
    const u=ray.x/ray.w,v=ray.y/ray.w
    left=Math.min(left,u);right=Math.max(right,u)
    top=Math.max(top,v);bottom=Math.min(bottom,v)
  }
  if(right<left||top<bottom)return
  if(!plane.anchor)return scissorWindow(target,left,right,bottom,top,.081)
  // The wave can bend by 8% of the image but its lookup may never run
  // past a projected bank (planarEdges). At a distant entrance that
  // distinction avoids drawing an entire storey around a narrow strip.
  // Clip only at positive homogeneous W; the bank itself may be behind us.
  outline(panel.location,panel.w,panel.h)
  const e=pv.elements
  if(!clip(e[3],e[7],e[11],e[15]-.0001))return
  let l=1,r=-1,t=-1,b=1
  for(let i=0;i<count;i++){
    const p=a[i]
    ray.set(p.x,p.y,p.z,1).applyMatrix4(pv)
    const u=ray.x/ray.w,v=ray.y/ray.w
    l=Math.min(l,u);r=Math.max(r,u);t=Math.max(t,v);b=Math.min(b,v)
  }
  return scissorWindow(target,Math.max(left-.162,l),Math.min(right+.162,r),
    Math.max(bottom-.162,b),Math.min(top+.162,t),0)
}

export function seenWater(g:Game,eye:Vector3,frustum:Frustum,key:string,w:Bounds,h:number,inside=false){
  const location=key==='court'?hotel:key==='moon'?moon:key==='wet'?office:pool
  if(!sheet(location,frustum,w,h))return false
  if(location===pool&&!poolWindow(g,eye,key as Tank,h))return false
  if(inside)return true
  if(g.tag==='A'||g.tag==='B')return landing(g,eye,location,h)&&visible(g,eye,location===pool)
  const source=rooms[g.room as MainRoom]
  if(g.room===key||!source||source.f!==g.floor)return visible(g,eye,location===pool)
  // Every room in this wing is enclosed. Restrict the candidate area to
  // rays through the first aperture, then use the actual remaining solids.
  const n=count
  for(let i=0;i<n;i++)rim[i].copy(a[i])
  for(const d of source.doors){
    if(d.tag)continue
    const along=(d.s==='N'||d.s==='S')!==(location.u[0]===0),span=.5*d.width+.022
    const [x,,z]=location.world(d.x,0,d.z)
    const side=along?'z':'x',face=along?z:x
    count=n
    for(let i=0;i<n;i++)a[i].copy(rim[i])
    if(Math.abs(eye[side]-face)<.141)return visible(g,eye,location===pool)
    const s=Math.sign(face-eye[side])
    if(!clip(along?0:s,0,along?s:0,-face*s+.02))continue
    if(!aperture(eye,x-(along?span:0),z-(along?0:span),x+(along?span:0),z+(along?0:span)))continue
    if(visible(g,eye,location===pool))return true
  }
  return false
}

// Clip a view of the open sea against both faces of the masonry and
// each intervening door. The thin posts have a solid collision envelope,
// so a physics ray into that envelope would report a false opaque wall.
function opening(eye:Vector3,x:number,z:number,u:number,v:number){
  const [x0,,z0]=moon.world(x,0,z),[x1,,z1]=moon.world(u,0,v)
  return aperture(eye,x0,z0,x1,z1)
}
function through(eye:Vector3,id:'cord'|'camera'|'clock'){
  const d=rooms[id].doors.find(v=>v.o==='moon')!
  const half=d.width*.5+.018
  const along=d.s==='N'||d.s==='S'
  const u=along?half:0,v=along?0:half
  const [x,,z]=moon.world(d.x,0,d.z)
  if(Math.abs(along?eye.x-x:eye.z-z)<.145)return true
  return opening(eye,d.x-u,d.z-v,d.x+u,d.z+v)
}
export function seenSea(g:Game,eye:Vector3,frustum:Frustum,point?:(p:Vector3)=>void){
  let found=false
  if(g.floor!=='00'||!['moon','cord','camera','clock'].includes(g.room))return false
  const [x,y,z]=moon.local(eye.x,eye.y,eye.z)
  if(y<=sill-.02)return false
  for(const wall of seaward){
    const east=wall.room==='moon',d=east?wall.x-x:wall.z-z
    if(d<=-arcadeDepth*.5)continue
    // The sea ends before the lens far plane. A ray above this band can
    // see sky or hills, never the water, even at the farthest azimuth.
    const maxY=y-(y-oceanHeight)*Math.max(0,d)/126+.018
    if(maxY<sill-.015)continue
    const pitch=wall.span/wall.count
    const X=east?0:1,Z=1-X
    for(let i=0;i<wall.count;i++){
      const center=pitch*(i+.5)-wall.span*.5,half=arcadeRadius+.011
      const u=wall.x+center*X,v=wall.z+center*Z
      const l=u-half*X,r=u+half*X,t=v-half*Z,b=v+half*Z
      // Use the outer face, then trim its projected polygon at the
      // inside reveals. A peek at an almost tangential angle still works.
      const depth=arcadeDepth*.5
      count=4
      a[0].set(...moon.world(l+Z*depth,sill-.015,t+X*depth))
      a[1].set(...moon.world(r+Z*depth,sill-.015,b+X*depth))
      a[2].set(...moon.world(r+Z*depth,maxY,b+X*depth))
      a[3].set(...moon.world(l+Z*depth,maxY,t+X*depth))
      for(const p of frustum.planes)if(!clip(p.normal.x,p.normal.y,p.normal.z,p.constant+.008))break
      if(count<3)continue
      if(d>depth+.01&&!opening(eye,l-Z*depth,t-X*depth,r-Z*depth,b-X*depth))continue
      if((g.room==='clock'||g.room==='camera')&&!through(eye,g.room))continue
      const crosses=(g.room==='cord')!== (wall.room==='cord')
      if(crosses&&!through(eye,'cord'))continue
      if(!point)return true
      found=true
      for(let j=0;j<count;j++)point(a[j])
    }
  }
  return found
}
