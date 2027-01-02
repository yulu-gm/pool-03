// Only whole, opaque structural faces are candidates. Handrails, mesh
// trim, door panels, cut-outs and the moving returns are never screens.
// Extract plane interiors in world metres before releasing the survey.
import * as T from 'three'
import type {Part} from '../shared/survey'
type Slab={i:number;u:number;v:number;t:number;l:number;r:number;b:number;h:number}
export function flightScreens(parts:Part[],root:T.Matrix4){
  const screens:Slab[]=[],m=new T.Matrix4()
  for(const p of parts){
    if(p.kind!=='box'||p.moving>=0||p.mat.shadow===false||p.mat.bakeOnly||
      !['paint','concrete','plaster','tile','vinyl'].includes(p.mat.mat))continue
    const e=m.multiplyMatrices(root,p.matrix).elements
    // Axis alignment only. Ignore sloping deck undersides, even when
    // their measured AABB would span a large part of the shaft.
    const d=[0,0,0]
    let exact=true
    for(let j=0;j<3;j++){
      let axis=-1
      for(let k=0;k<3;k++)if(Math.abs(e[j*4+k])>.000001){
        if(axis>=0)exact=false
        axis=k
      }
      if(axis<0)exact=false
      else d[axis]=Math.abs(e[4*j+axis])
    }
    if(!exact)continue
    const i=d.indexOf(Math.min(...d)),u=(i+1)%3,v=(i+2)%3
    if(d[i]<.04||d[u]<.41||d[v]<.41)continue
    const w=d[u]*.5-.006,h=d[v]*.5-.006
    screens.push({i,u,v,t:e[i+12],l:e[u+12]-w,r:e[u+12]+w,b:e[v+12]-h,h:e[v+12]+h})
  }
  return screens
}
type Screen=Slab&{originU:number;originV:number}
// Each rejected box lies strictly in the convex shadow of one actual
// wall or floor. Test the supporting corner of each of its four side
// planes, avoiding per-box Vector3 allocation or division.
export function covers(eye:T.Vector3,faces:Slab[],frustum:T.Frustum){
  const vs=eye.toArray(),slabs:Screen[]=[],box=new T.Box3()
  const test=(a:number,b:number,t:number)=>a*t+b
  for(const w of faces){
    const {i,u,v,t,l,r,b,h}=w
    const z=t-vs[i]
    if(Math.abs(z)<.11)continue
    box.min.setComponent(i,t).setComponent(u,l).setComponent(v,b)
    box.max.setComponent(i,t).setComponent(u,r).setComponent(v,h)
    if(!frustum.intersectsBox(box))continue
    const a=(l-vs[u])/z,c=(r-vs[u])/z,f=(b-vs[v])/z,g=(h-vs[v])/z
    slabs.push({i,u,v,t,l:a,r:c,b:f,h:g,originU:vs[u],originV:vs[v]})
  }
  return (target:T.Box3)=>{
    const low=target.min,hi=target.max
    for(const s of slabs){
      const {i,u,v,t,l,r,b,h}=s
      const q=vs[i]
      if(t>q?low.getComponent(i)<=t+.016:hi.getComponent(i)>=t-.016)continue
      const start=low.getComponent(i)-q,end=hi.getComponent(i)-q
      if(low.getComponent(u)<=test(l,s.originU,l>0?end:start)||hi.getComponent(u)>=test(r,s.originU,r>0?start:end))continue
      if(low.getComponent(v)>test(b,s.originV,b>0?end:start)&&hi.getComponent(v)<test(h,s.originV,h>0?start:end))return true
    }
    return false
  }
}
