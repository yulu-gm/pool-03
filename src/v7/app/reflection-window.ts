import * as T from 'three'
import {frame,type Zone} from '../shared/world'

// A polished ray starts at a *point on the slab*, not at the virtual
// eye below it. Prevent a rough tap from going under a wall to fetch a
// brightly lit chair (or the sky) on the other side. Project the slab's
// four half-spaces into UV and return signed distances in image units.
const localPV=new T.Matrix4(),map=new T.Matrix3()
export function planarEdges(pv:T.Matrix4,root:T.Matrix4,edges:T.Matrix4,bounds:{l:number;r:number;t:number;b:number},y=0){
  const e=localPV.multiplyMatrices(pv,root).elements
  const q=map.set(e[0],e[8],e[12]+y*e[4],e[1],e[9],e[13]+y*e[5],e[3],e[11],e[15]+y*e[7]).invert().elements
  function edge(k:number,i:number,at:number,s:number){
    const a=q[i]-q[2]*at,b=q[i+3]-q[5]*at,c=q[i+6]-q[8]*at
    const norm=s/Math.max(1e-7,2*Math.hypot(a,b))
    const out=edges.elements
    out[k]=2*a*norm;out[k+4]=2*b*norm;out[k+8]=(c-a-b)*norm;out[k+12]=0
  }
  edge(0,0,bounds.l,1);edge(1,0,bounds.r,-1)
  edge(2,1,bounds.t,1);edge(3,1,bounds.b,-1)
}

function aperture(zone:Zone,left:number,right:number,bottom:number,top:number,near:number,far:number){
  const f=frame(zone),corners:T.Vector3[]=[]
  for(const x of [left,right])for(const y of [bottom,top])for(const z of [near,far])
    corners.push(new T.Vector3(...f.world(x,y,z)))
  return corners
}
// Include the sliding elevator leaves at the back of the recess and
// the two stationary wall panes. Keep the second surface of the 9 mm
// counter glazing and the displaced pixels of its rear reflection.
const walls={
  'H+2':aperture('H+2',-2.34,5.84,0,2.86,15.17,15.55),
  'L0':aperture('L0',-16.73,-13.29,1.09,2.18,-.462,-.424),
}
const point=new T.Vector4(),crop=new T.Matrix4()
// Preserve the optical projection. Only fine culling and GPU rasterization
// use the smaller window. The material samples the original, undisturbed UV.
export function reflectionWindow(zone:Zone,eye:T.Vector3,pv:T.Matrix4,target:T.WebGLRenderTarget){
  const corners=zone==='L0'||zone==='H+2'?walls[zone]:null
  if(!corners)return
  let x0=1,y0=1,x1=-1,y1=-1
  for(const v of corners){
    point.set(v.x-eye.x,v.y-eye.y,eye.z-v.z,0).applyMatrix4(pv)
    if(point.w<.035)return // lens straddles the aperture
    const x=point.x/point.w,y=point.y/point.w
    x0=Math.min(x0,x);x1=Math.max(x1,x)
    y0=Math.min(y0,y);y1=Math.max(y1,y)
  }
  return scissorWindow(target,x0,x1,y0,y1,zone==='H+2'?.004:.01)
}
export function scissorWindow(target:T.WebGLRenderTarget,x0:number,x1:number,y0:number,y1:number,bleed:number){
  const {width:w,height:h}=target
  const pad=2+Math.ceil(bleed*w)
  const l=Math.max(0,Math.floor((.5+.5*x0)*w)-pad)
  const r=Math.min(w,Math.ceil((.5+.5*x1)*w)+pad)
  const b=Math.max(0,Math.floor((.5+.5*y0)*h)-pad)
  const t=Math.min(h,Math.ceil((.5+.5*y1)*h)+pad)
  if(l>=r||b>=t||(t-b)*(r-l)>.94*w*h)return
  target.scissorTest=true
  target.scissor.set(l,b,r-l,t-b)
  return crop.set(w/(r-l),0,0,(w-r-l)/(r-l),
    0,h/(t-b),0,(h-t-b)/(t-b),
    0,0,1,0,
    0,0,0,1)
}
