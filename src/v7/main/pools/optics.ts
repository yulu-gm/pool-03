import * as T from 'three'
import type {Part} from '../../shared/survey'
import {moonBed} from '../moon/bed'
import {floor03,visibleCasting} from './floor03'
import {waters,drawdown} from './data'
import {basinHeight,moonBasin} from '../moon/apertures'
export const opticalBeds=[waters.sun,waters.well,waters.columns,waters.abyss,moonBasin] as const

// Split only the camera mesh. The original physical object, lightmap,
// collision hull, normals and tile coordinates all remain under the water.
// Packed surface.z bits 0..4 are already used by circuits and the cab.
export function liquidId(p:Part,zone:string){
  if(p.mat.mat==='water'||p.mat.mat==='sky'||(zone!=='P−1'&&zone!=='00'))return 0
  const e=p.matrix.elements
  const ry=(Math.abs(e[1])+Math.abs(e[5])+Math.abs(e[9]))*.5
  if(e[13]-ry>.062)return 0
  const rx=(Math.abs(e[0])+Math.abs(e[4])+Math.abs(e[8]))*.5
  const rz=(Math.abs(e[2])+Math.abs(e[6])+Math.abs(e[10]))*.5
  for(let i=zone==='00'?4:0;i<(zone==='00'?5:4);i++){
    const {l,r,t,b,level,bottom}=opticalBeds[i]
    if(e[13]-ry>=level-.0001||e[13]+ry<bottom-.16)continue
    // A shared plane is not a volume of water. In particular the dry
    // 25 m bed touches the drain at x=-5.72. Only the deep shaft has
    // its structural lining flush with the outside of the water box.
    // The moving seal on the centreline is part of the barrier. Raising
    // its wet edge can pull the strip over the ribs of the dry gate.
    if(i===1&&p.moving>=0&&e[12]<=l+.00001&&e[12]-rx<l)continue
    // Jambs, threshold plates and the kerb around the 62 mm shallow
    // hall are dry structural members. Their inside faces meet the water,
    // but their outer edges stay bedded in the mortar of the next room.
    if(i===2&&(e[12]<l||e[12]>r||e[14]<t||e[14]>b))continue
    const tolerance=i===3?.0001:-.00001
    if(e[12]+rx>=l-tolerance&&e[12]-rx<=r+tolerance&&
       e[14]+rz>=t-tolerance&&e[14]-rz<=b+tolerance)return i+1
  }
  return 0
}

// Keep the deck end of a vertical tube still. Cut crossing triangles
// at the exact wet line, interpolate UV, normal and vertex colour there.
// Reuse edge vertices so the weld is the same on both sides.
function divide(g:T.BufferGeometry,m:T.Matrix4,level:number){
  const v=g.attributes.position
  const ids=g.index?.array??Array.from({length:v.count},(_,i)=>i)
  const y:number[]=[],tri:number[]=[],e=m.elements
  for(let i=0;i<v.count;i++)
    y.push(v.getX(i)*e[1]+v.getY(i)*e[5]+v.getZ(i)*e[9]+e[13]-level)
  const sections=new Map<number,number>(),added:number[]=[]
  function cut(i:number,j:number){
    if(y[i]===0)return i
    if(y[j]===0)return j
    if(i>j)[i,j]=[j,i]
    const hash=i*v.count+j
    const found=sections.get(hash)
    if(found!==undefined)return found
    const index=v.count+sections.size
    added.push(i,j,y[i]/(y[i]-y[j]))
    sections.set(hash,index)
    return index
  }
  for(let t=0;t<ids.length;t+=3){
    const a=ids[t],b=ids[t+1],c=ids[t+2]
    if(Math.min(y[a],y[b],y[c])>=0||Math.max(y[a],y[b],y[c])<=0){
      tri.push(a,b,c);continue
    }
    for(let s=-1;s<=1;s+=2){
      const chain:number[]=[]
      for(let n=0,prev=c;n<3;n++){
        const now=ids[t+n]
        if(y[prev]*y[now]<0)chain.push(cut(prev,now))
        if(y[now]*s>=0)chain.push(now)
        prev=now
      }
      for(let j=2;j<chain.length;j++)tri.push(chain[0],chain[j-1],chain[j])
    }
  }
  if(!sections.size)return g
  const dst=new T.BufferGeometry()
  for(const [key,src]of Object.entries(g.attributes)){
    const w=src.itemSize,x=new Float32Array((v.count+sections.size)*w)
    x.set(src.array)
    for(let j=0;j<sections.size;j++){
      const a=added[3*j]*w,b=added[3*j+1]*w,t=added[3*j+2]
      for(let k=0;k<w;k++)x[(j+v.count)*w+k]=x[a+k]*(1-t)+x[b+k]*t
    }
    dst.setAttribute(key,new T.BufferAttribute(x,w))
  }
  dst.setIndex(tri)
  return dst
}

// A narrow band of the colonnade slab extends past the shallow basin.
// Lock the outside ring to the neighbouring dry floor. The transition to
// optical height occurs inside the three kerbs, never in the doorway.
function shallowBed(e:number[],x:number,z:number){
  const w=waters.columns
  const g=new T.PlaneGeometry(1,1,x+4,z+4).rotateX(-Math.PI/2).translate(0,.5,0)
  const pos=g.attributes.position,rim=new Uint8Array(pos.count)
  const line=(k:number,n:number,min:number,max:number,centre:number,size:number)=>{
    if(k===0)return -.5
    if(k===n+4)return .5
    const p=k===1?min-.036:k===n+3?max+.036:min+.018+(max-min-.036)*(k-2)/n
    return (p-centre)/size
  }
  for(let j=0;j<=z+4;j++)for(let i=0;i<=x+4;i++){
    const v=j*(x+5)+i
    pos.setXYZ(v,line(i,x,w.l,w.r,e[12],e[0]),.5,line(j,z,w.t,w.b,e[14],e[10]))
    if(i<2||i>x+2||j<2||j>z+2)rim[v]=1
  }
  g.userData.dryRim=rim
  return g
}
export function refractionMesh(p:Part,template:T.BufferGeometry,id:number){
  const e=p.matrix.elements,level=opticalBeds[id-1].level
  const half=(Math.abs(e[1])+Math.abs(e[5])+Math.abs(e[9]))*.5
  const dry=e[13]+half>level
  let g=template
  if(p.kind==='box'){
    // The optical warp is smooth in horizontal directions. Subdivide
    // the top of each solid bed once, retaining the original light chart.
    // Its underside and edges are buried in the structural shell.
    const bed=opticalBeds[id-1],bottom=Math.abs(e[13]+half-bed.bottom)<.00001
    if(bottom&&e[5]>0&&Math.abs(e[0])>3&&Math.abs(e[10])>3){
      if(id===1)return floor03()
      if(id===5)return moonBed()
      const edge=id===3?1.13:id===4?2.15:.35
      const x=Math.ceil(Math.abs(e[0])/edge),z=Math.ceil(Math.abs(e[10])/edge)
      if(id===3)return shallowBed(e,x,z)
      return new T.PlaneGeometry(1,1,x,z).rotateX(-Math.PI/2).translate(0,.5,0)
    }
    const grate=id===1&&Math.abs(e[13]-waters.sun.bottom)<.003&&p.mat.mat==='steel'
    const pitch=grate?.122:id===3?1.05:id===4?Math.min(2.6,.93+Math.abs(e[13])*.117):.509
    const splits=(j:number)=>Math.max(1,Math.ceil(Math.hypot(e[j],e[j+1],e[j+2])/
      (Math.abs(e[j+1])>.05?id===2?.34:id===3?4:.64+.087*Math.abs(e[13]):pitch)))
    const x=splits(0),y=splits(4),z=splits(8)
    if(Math.max(x,y,z)>1&&p.mat.mat!=='tile')g=new T.BoxGeometry(1,1,1,x,y,z)
  }
  if(id===1&&p.mat.mat==='steel')g=visibleCasting(p,g)
  if(id===2&&e[13]-half<level-drawdown&&e[13]+half>level-drawdown)
    g=divide(g,p.original??p.matrix,level-drawdown)
  if(dry)g=divide(g,p.original??p.matrix,level)
  // The 02 gate spans the well and the dry 25 m pool. Keep the western
  // surface on the bed at both water levels. The opposite face still
  // refracts, as do the tracks and the rod seals inside the wet half.
  if(id===2&&e[12]-(Math.abs(e[0])+Math.abs(e[4])+Math.abs(e[8]))*.5<waters.well.l-.00001){
    // The shared print plane must stay dryRim-free. BufferGeometry.clone()
    // shares userData, so assign a fresh object as well.
    if(g===template)g=g.clone()
    const v=g.attributes.position,rim=new Uint8Array(v.count),point=new T.Vector3()
    for(let i=0;i<v.count;i++){
      point.fromBufferAttribute(v,i).applyMatrix4(p.original??p.matrix)
      if(point.x<=waters.well.l+.00001)rim[i]=1
    }
    g.userData={...g.userData,dryRim:rim}
  }
  return g
}

// Solve Snell's law in the vertical incident plane. The projection sees
// the apparent point, while shading uses the true physical position.
// Near a surface crossing the eye may be less than a centimetre above it.
export const apparentDepth=/* glsl */`
  float tank=floor(surface.z/32.);
  if(tank>.5){
    float h=tank<1.5?${waters.sun.level.toFixed(5)}:tank<2.5?${waters.well.level.toFixed(5)}-${drawdown}*drain:
            tank<3.5?${waters.columns.level.toFixed(5)}:tank<4.5?${waters.abyss.level.toFixed(5)}:${basinHeight};
    float depth=h-P.y;
    float height=localEye.y-h;
    if(depth>0.&&height>.012&&apparent>.5){
      vec2 radial=P.xz-localEye.xz;
      const float eta=.7502;
      float v=dot(radial,radial)*(1.-eta*eta);
      // Monotonic Newton steps, starting at the normal-incidence bound.
      // Fixed-point iteration stalls for long grazing rays near the steps.
      float d=depth*eta,lift=d;
      for(int i=0;i<6;i++){
        float y=height+lift,inv=inversesqrt(y*y+v);
        float factor=d*inv;
        lift-=(lift-factor*y)/max(.001,1.-factor*(v*inv*inv));
      }
      world.y+=(depth-clamp(lift,.0,d))*smoothstep(.012,.115,height);
    }
    kind.z-=32.*tank;
  }
`
