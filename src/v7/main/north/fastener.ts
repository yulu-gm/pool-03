import * as T from 'three'
import type { Kit, Surface } from '../../shared/kit'
import { api as a, pi, small } from '../craft/shop'

// A flush slotted head. The screw body and back of each cap are embedded.
// Share the stamped profile between the many bolts of the two partitions.
// No extra marks, cylinder bases or separate draw geometry for the slot.
const cache=new Map<number,T.BufferGeometry>()
function head(r:number){
  const found=cache.get(r)
  if(found)return found
  const p:number[]=[],n:number[]=[],rgb:number[]=[],ix:number[]=[]
  const N=9,h=r*.31
  for(const i of [0,1]){
    const d=i?.783*r:r
    for(let j=0;j<N;j++){
      const t=j*2*pi/N,x=Math.cos(t),y=Math.sin(t),b=.55+.45*i
      p.push(x*d,y*d,i*h);n.push(i?0:.8*x,i?0:.8*y,i?1:.6)
      rgb.push(b,b,b)
      const u=(j+1)%N
      if(i)ix.push(j,u,u+N,j,u+N,j+N)
    }
  }
  for(let j=2;j<N;j++)ix.push(N,N+j-1,N+j)
  for(const j of [-1,1])for(const i of [-1,1]){
    p.push(i*.624*r,j*.108*r,h+.0002);n.push(0,0,1);rgb.push(.047,.046,.041)
  }
  const m=N*2
  ix.push(m,m+1,m+2,m+1,m+3,m+2)
  const g=new T.BufferGeometry()
  for(const [key,list]of [['position',p],['normal',n],['color',rgb]] as const)
    g.setAttribute(key,new T.Float32BufferAttribute(list,3))
  g.setIndex(ix)
  g.userData.lightFace=4
  g.userData.flushHead=true
  cache.set(r,g)
  return g
}

export function screw(k:Kit,x:number,y:number,z:number,r=.0045,metal:Surface=a.steel,tilt=0){
  k.mesh(head(r),x,y,z,small(metal),[tilt,0,31*x+7*y+19*z])
}
