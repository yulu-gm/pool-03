import {Frustum,Vector3,Vector4,type Matrix4,type WebGLRenderTarget} from 'three'
import {frame,rooms,type MainRoom} from '../shared/world'
import type {Game} from './game'
import {seaward,arcadeDepth,arcadeRadius,sill,oceanHeight,moonBasin} from '../main/moon/apertures'

import {drawdown,waters} from '../main/pools/data'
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
function visible(g:Game,eye:Vector3){
  middle.setScalar(0)
  for(let i=0;i<count;i++)middle.add(a[i])
  middle.multiplyScalar(1/count)
  const line=(p:Vector3)=>g.rig.line(eye.x,eye.y,eye.z,p.x,p.y+.025,p.z,.055,true)
  if(line(middle))return true
  // A centre pier or rail can hide the centroid without occluding the rim.
  for(let i=0;i<count;i++)
    if(line(sample.lerpVectors(a[i],middle,.034))||line(sample.lerpVectors(a[i],a[(i+1)%count],.5).lerp(middle,.034)))return true
  return false
}
type Bounds={l:number;r:number;t:number;b:number}
function sheet(location:ReturnType<typeof frame>,frustum:Frustum,w:Bounds,h:number){
  count=4
  a[0].set(...location.world(w.l,h,w.t));a[1].set(...location.world(w.r,h,w.t))
  a[2].set(...location.world(w.r,h,w.b));a[3].set(...location.world(w.l,h,w.b))
  for(const p of frustum.planes)if(!clip(p.normal.x,p.normal.y,p.normal.z,p.constant+.006))return false
  return true
}
// Use the finished interior faces for a ray on the wet vinyl. The
// survey grid runs through the middle of the 300 and 200 mm walls.
const spill={l:rooms.wet.l+.15,r:rooms.wet.right-.1,t:rooms.wet.t+.15,b:rooms.wet.b-.1,level:fileLeak.level}
const panels={'L0':[spill],'P−1':Object.values(waters),'00':[moonBasin]}
const ray=new Vector4(),office=frame('L0')
export function waterPanel(g:Game,y:number){
  const zone=g.floor
  if(zone!=='00'&&zone!=='P−1'&&zone!=='L0')return
  const location=zone==='00'?moon:zone==='L0'?office:pool
  for(const w of panels[zone]){
    const h=w.level-(w===waters.well?(g.motion.drain??0)*drawdown:0)
    if(Math.abs(location.oy+h-y)<.001)return {w,location,h}
  }
}
// The reflected room need only cover texels that an actual water fragment
// can read. Intersect in the *main* frustum, then project onto the oblique
// target. Always include both sides of the depth-aware lookup, plus two
// texels for linear filtering. Leave the camera projection untouched.
export function returnWindow(g:Game,frustum:Frustum,y:number,pv:Matrix4,target:WebGLRenderTarget){
  const panel=waterPanel(g,y)
  if(!panel||!sheet(panel.location,frustum,panel.w,panel.h))return
  let left=1,right=-1,top=-1,bottom=1
  for(let i=0;i<count;i++){
    const p=a[i]
    ray.set(p.x,p.y,p.z,1).applyMatrix4(pv)
    if(ray.w<.001)return
    const u=ray.x/ray.w,v=ray.y/ray.w
    left=Math.min(left,u);right=Math.max(right,u)
    top=Math.max(top,v);bottom=Math.min(bottom,v)
  }
  if(right>=left&&top>=bottom)return scissorWindow(target,left,right,bottom,top,.081)
}

export function seenWater(g:Game,eye:Vector3,frustum:Frustum,key:string,w:{l:number;r:number;t:number;b:number},h:number){
  const location=key==='court'?hotel:key==='moon'?moon:pool
  if(!sheet(location,frustum,w,h))return false
  const source=rooms[g.room as MainRoom]
  if(g.room===key||!source||source.f!==g.floor)return visible(g,eye)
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
    if(Math.abs(eye[side]-face)<.141)return visible(g,eye)
    const s=Math.sign(face-eye[side])
    if(!clip(along?0:s,0,along?s:0,-face*s+.02))continue
    if(!aperture(eye,x-(along?span:0),z-(along?0:span),x+(along?span:0),z+(along?0:span)))continue
    if(visible(g,eye))return true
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
