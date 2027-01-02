import * as T from 'three'

// The light chart and physics see one slab. The camera sees a cut sheet
// in local box coordinates, with separately coloured vertices welded at
// their exact positions. A displaced decal can disappear under a refracted
// chord, even though the same decal is above the dry surface.
type Course=(x:number,z:number)=>boolean|undefined
type Inlay=(x:number,zEdge:number)=>boolean
const white=[1,1,1]
function levels(edges:number[],limit:number){
  edges.sort((a,b)=>a-b)
  const lines=[edges[0]]
  for(let i=1;i<edges.length;i++){
    const w=edges[i]-edges[i-1],count=Math.ceil(w/limit)
    for(let j=1;j<=count;j++)lines.push(edges[i-1]+w*j/count)
  }
  return lines
}
export function tileBed(xs:number[],zs:number[],dx:number,dz:number,dye:number[],course:Course,inlay?:Inlay){
  const x=levels(xs,dx),z=levels(zs,dz)
  const l=x[0],r=x[x.length-1],t=z[0],b=z[z.length-1]
  const pos:number[]=[],uv:number[]=[],nm:number[]=[],color:number[]=[],faces:number[]=[]
  // Only 03 needs three shorter chords along the lane. Include the new
  // points in the white cells across each boundary to avoid a hairline.
  const step=inlay?3:1,width=x.length*step
  const slots=new Int32Array(2*width*z.length).fill(-1)
  function corner(i:number,j:number,band:boolean){
    const k=2*(j*width+i)+Number(band)
    if(slots[k]>=0)return slots[k]
    const col=Math.floor(i/step)
    const X=i%step?x[col]+(x[col+1]-x[col])*(i%step)/step:x[col]
    const u=(X-l)/(r-l),v=(z[j]-t)/(b-t)
    const id=pos.length/3
    pos.push(u-.5,.5,v-.5);nm.push(0,1,0);uv.push(u,1-v)
    color.push(...(band?dye:white))
    return slots[k]=id
  }
  for(let j=1;j<z.length;j++)for(let i=1;i<x.length;i++){
    const u=(x[i]+x[i-1])/2,v=(z[j]+z[j-1])/2
    const band=course(u,v)
    if(band===undefined)continue // through aperture
    const left=step*(i-1),right=step*i
    const a=corner(left,j-1,band),c=corner(right,j-1,band)
    const d=corner(left,j,band),e=corner(right,j,band)
    const top=inlay?.(u,z[j-1]),bot=inlay?.(u,z[j])
    if(!top&&!bot){faces.push(a,d,c,d,e,c);continue}
    for(let k=left;k<right;k++){
      const p=top?corner(k,j-1,band):a,q=top?corner(k+1,j-1,band):c
      const s=bot?corner(k,j,band):d,h=bot?corner(k+1,j,band):e
      if(top||k===left)faces.push(p,s,q)
      if(bot||k===right-1)faces.push(s,h,q)
    }
  }
  const g=new T.BufferGeometry()
  for(const [name,array,dimension] of [['position',pos,3],['normal',nm,3],['uv',uv,2],['color',color,3]] as const)
    g.setAttribute(name,new T.Float32BufferAttribute(array,dimension))
  g.setIndex(faces)
  return g
}
