import * as T from 'three'
import {bundle,rounded} from '../../../meshpack'
import type {V} from '../../../plan'

// Packed into one indexed draw. The five links on each side run from
// shoulder to wrist, then hip to heel. A dial and the hands that turn it
// share the optical axis as a single rigid grip.
export const torso=0,head=1,camera=2,left=3,right=8,count=13
export const cloth=0,jacket=1,sleeve=2,skin=3,hair=4,casework=5,metal=6,
  lens=7,tally=8,leather=9,rubber=10,brass=11,laces=12,webbing=13,finger=14,sole=15
export type Vec=V
export const pi=Math.PI
const {cos,sin}=Math
const zero:V=[0,0,0]

export function tailor(low:boolean){
  const xyz:number[]=[],normals:number[]=[],rgb:number[]=[],order:number[]=[],uv:number[]=[],faces:number[]=[]
  const p=new T.Vector3(),n=new T.Vector3(),color=new T.Color(),m=new T.Matrix4(),euler=new T.Euler()
  const a=new T.Vector3(),b=new T.Vector3(),axis=new T.Vector3(),u=new T.Vector3(),w=new T.Vector3()
  let bone=0
  function put(g:T.BufferGeometry,tint:number,kind:number,at:V=zero,turn:V=zero){
    const start=xyz.length/3
    m.makeRotationFromEuler(euler.set(...turn)).setPosition(...at)
    color.setHex(tint)
    const {position,normal}=g.attributes
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i).applyMatrix4(m)
      n.fromBufferAttribute(normal,i).transformDirection(m)
      xyz.push(p.x,p.y,p.z);normals.push(n.x,n.y,n.z)
      rgb.push(color.r,color.g,color.b);order.push(bone+kind*16);uv.push(0,1)
    }
    if(g.index)for(const i of g.index.array)faces.push(start+i)
    else for(let i=0;i<position.count;i++)faces.push(start+i)
    g.dispose()
  }
  function box(at:V,size:V,tint:number,kind=casework,radius=0,turn:V=zero){
    put(radius?rounded(size,radius):new T.BoxGeometry(...size),tint,kind,at,turn)
  }
  function oval(at:V,size:V,tint:number,kind:number,turn:V=zero,segments=low?8:12){
    // Recessed ear and nostril detail, the cap fasteners and press
    // studs never need the latitude count of an ear or a microphone.
    const small=Math.max(...size)<.021
    put(new T.SphereGeometry(1,small?Math.min(segments,8):segments,small?4:low?5:7).scale(...size),tint,kind,at,turn)
  }

  // A loop marks a cut through the garment. The second UV carries fixed
  // occlusion under flaps, at knuckles and along the inside of a fold.
  function loops(rows:number,segments:number,tint:number,kind:number,
    vertex:(i:number,angle:number,p:T.Vector3,color:T.Color)=>number|void,
    cap:boolean|'start'|'end'=true,bend?:(i:number)=>number){
    const start=xyz.length/3
    for(let i=0;i<rows;i++){
      const blend=bend?.(i)??0
      for(let j=0;j<segments;j++){
        color.setHex(tint)
        const occlusion=vertex(i,j*(2*pi/segments),p,color)??1
        xyz.push(p.x,p.y,p.z)
        order.push(bone+kind*16)
        if(kind===finger){
          // A curled finger has no hinge blend. Use its rest coordinates
          // for the skin folds and the nail, even at an oblique angle.
          color.multiplyScalar(occlusion)
          uv.push(i/(rows-1),.5+.5*cos(j*(2*pi/segments)))
        }else uv.push(blend,occlusion)
        rgb.push(color.r,color.g,color.b)
        if(i){
          const q=start+(i-1)*segments+j,r=start+(i-1)*segments+(j+1)%segments
          faces.push(q,r,q+segments,r,r+segments,q+segments)
        }
      }
    }
    // Central differences allow an arbitrarily shaped, smooth closed loop
    // with no seam in its normals and no rotation of a wrinkle in motion.
    for(let i=0;i<rows;i++)for(let j=0;j<segments;j++){
      const row=start+i*segments
      a.fromArray(xyz,3*(row+(j+1)%segments))
      b.fromArray(xyz,3*(row+(j+segments-1)%segments));a.sub(b)
      b.fromArray(xyz,3*(row+j+(i<rows-1?segments:0)))
      p.fromArray(xyz,3*(row+j-(i?segments:0)));b.sub(p)
      n.crossVectors(a,b).normalize()
      normals.push(n.x,n.y,n.z)
    }
    if(cap){
      const end=start+(rows-1)*segments
      for(let j=1;j<segments-1;j++){
        if(cap!=='end')faces.push(start,start+j+1,start+j)
        if(cap!=='start')faces.push(end,end+j,end+j+1)
      }
    }
  }
  // Radius along two axes, with optional shading down into a recessed fold.
  type Ring=[number,number,number,number,number?,number?]
  function sweep(path:Ring[],out:V,tint:number,kind:number,sides=low?6:8,
    grade?:(i:number,angle:number,c:T.Color)=>void){
    loops(path.length,sides,tint,kind,(i,angle,p,c)=>{
      const l=path[i],r=path[i+1]??l,h=path[i-1]??l
      axis.set(r[0]-h[0],r[1]-h[1],r[2]-h[2]).normalize()
      w.set(...out)
      u.crossVectors(axis,w).normalize()
      w.crossVectors(u,axis)
      p.set(l[0],l[1],l[2]).addScaledVector(w,(l[4]??l[3])*cos(angle)).addScaledVector(u,l[3]*sin(angle))
      grade?.(i,angle,c)
      return l[5]
    })
  }
  function finish(){
    return bundle(xyz,normals,rgb,order,uv,faces)
  }
  return {low,set(id:number){bone=id},box,oval,put,loops,sweep,finish}
}
export type Tailor=ReturnType<typeof tailor>
