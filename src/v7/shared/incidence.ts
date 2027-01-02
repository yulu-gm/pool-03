import type {Survey} from './survey'
import {axes} from './charts'
import {betweenFrames,complete} from './work'

// A second, much coarser footprint for the directional derivative of
// diffuse irradiance. It is used by flat panels stationary in their light frame.
// 18 spare bits across three lamp indices give a 512² address space.
// Slots count from the bottom of the specular field so lobe UVs stay valid.
export type Incidence={rect:Int32Array;rows:number;checksum:string;faces:number;points:number;floorRows?:number;shell?:import('./kit').Surface['reflectionBox']}
export function incidence(s:Survey){return complete(plan(s))}
export function incidenceLive(s:Survey,yieldFrame:()=>Promise<void>){return betweenFrames(plan(s),yieldFrame)}
const reject=new Set(['glass','lamp','led','water','mirror','sky','hole','trace'])
function* plan(s:Survey):Generator<void,Incidence>{
  const rect=new Int32Array(s.parts.length*24)
  const heights=new Int32Array(513)
  const sizes=[0,0,0,0]
  let shell:Incidence['shell']
  let ground=false,sum=0x587c0185,points=0,faces=0
  function hash(i:number){sum=Math.imul(sum^i,16777619)}
  for(let i=0;i<s.parts.length;i++){
    if(i%512===511)yield
    const p=s.parts[i],m=p.mat
    if(m.reflectFloor)ground=true
    const q=m.reflectionBox
    if(q){
      if(m.mat!=='glass'||p.moving!==-1||q.length!==6||q.some((v,a)=>!Number.isFinite(v)||
        a<3&&(q[a+3]-v<=4||p.matrix.elements[12+a]<v||p.matrix.elements[12+a]>q[a+3])||
        shell&&shell[a]!==v))throw Error('Invalid static reflection box')
      shell=q
    }
    // Use the same physical receiver as the per-pixel lightmap. The
    // perforations are cut in the index buffer. Restrict the slab and
    // woven runner to the exposed face, never a chart under the drain.
    const punched=p.kind==='mesh'&&m.reflectFloor&&p.geometry?.userData.flatReceiver&&p.geometry.userData.lightFace===2
    const rug=p.kind==='box'&&m.mat==='carpet'&&m.mark
    if((p.kind!=='box'&&!punched)||m.emit||(m.mark&&!rug)||m.bakeOnly||reject.has(m.mat))continue
    // The ceiling lights and the car skin translate together. Exclude
    // doors and plungers that slide independently of this rest frame.
    if(p.moving>=0&&s.joints[p.moving].key!=='liftTravel')continue
    const a=p.matrix.elements
    for(let t=0;t<3;t++)sizes[t+1]=Math.hypot(a[t*4],a[t*4+1],a[t*4+2])
    for(let face=0;face<6;face++){
      if((punched||rug)&&face!==2)continue
      const [,b,c]=axes[face],x=sizes[Math.abs(b)],y=sizes[Math.abs(c)],area=x*y
      if(area<.002||Math.min(x,y)<.008)continue
      const rate=area>14?1.13:area>4?1.81:area>.47?2.5:3.2
      const w=x<.385?1:Math.max(2,1+Math.round(x*rate))
      const h=y<.385?1:Math.max(2,1+Math.round(y*rate))
      if(w>512||h>512)throw Error('Oversized directional chart')
      const j=i*24+face*4
      rect[j+2]=w;rect[j+3]=h
      heights[h]++;points+=w*h;faces++
    }
  }
  yield
  const order=new Int32Array(faces)
  let cursor=0
  for(let i=512;i>0;i--){const count=heights[i];heights[i]=cursor;cursor+=count}
  for(let i=0;i<rect.length;i+=4)if(rect[i+3])order[heights[rect[i+3]]++]=i
  // Address 0 is the sentinel. At most one partial shelf per height.
  let x=1,y=0,row=0
  for(let k=0;k<faces;k++){
    if(k%4096===4095)yield
    const i=order[k],w=rect[i+2],h=rect[i+3]
    if(w+x>512){y+=row;row=0;x=0}
    rect[i]=x;rect[i+1]=y
    row=Math.max(row,h);x+=w
    hash(i);hash(x);hash(y);hash(w);hash(h)
  }
  const rows=y+row
  if(rows>512)throw Error('Directional field overflow '+rows)
  const result:Incidence={rect,rows,faces,points,checksum:(sum>>>0).toString(16)}
  if(shell)result.shell=shell
  if(ground){
    // A single low receiver plane for sealed garage slabs. Byte addresses
    // match lightTable, so even a dormant source must keep its slot.
    if(!s.lights.length||s.lights.length>255||s.lights.some(l=>
      Math.abs(l.x)>31||Math.abs(l.z)>19||l.transfer||l.sun||l.y<1.7||l.y>3.3||
      ![0,7].includes(l.circuit??0)))throw Error('Floor light outside the coverage volume')
    result.floorRows=160+96*Math.ceil(s.lights.length/15)
  }
  return result
}
