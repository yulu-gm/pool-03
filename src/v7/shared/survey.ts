// One pure authoring pass feeds the CPU light transport solver, geometry packer,
// Rapier and route tests. Coordinates here are always local to the module.
import * as T from 'three'
import {complete,betweenFrames} from './work'
import type {Block,Walk,Source,Motion,Kit,XYZ,Rotation,Surface,FinishSpec,Finish} from './kit'
const defaults:Record<Finish,number>={
  wallpaper:0xd2bd72,carpet:0x958167,tile:0xd3cbb3,concrete:0x928e82,ceiling:0xdedac7,
  enamel:0x999f90,steel:0xa6aba8,rubber:0x35312a,wood:0x845637,laminate:0xbaa988,
  glass:0x9daea4,paper:0xede6cc,lamp:0xfffcea,led:0xff732c,plastic:0xcfc5a7,paint:0xb9b29b,
  fabric:0x6d7466,vinyl:0x5e736b,ceramic:0xe7e2d1,plaster:0xd9d2c0,brass:0xbf9251,
  marble:0xd1c2a6,poolTile:0xccded8,stone:0xaaa293,grout:0x66665e,rust:0x9b5c33,
  leather:0x654438,mirror:0xbec2ba,sky:0xd6e5ef,water:0x54a7af,ash:0x726d60,hole:0x0c0d0e,trace:0x423023,terrazzo:0x849590,
}
function finish(s:FinishSpec):Surface {
  return typeof s==='string'?{mat:s,color:defaults[s]}:typeof s==='number'?{mat:'paint',color:s}:s
}
// Orthonormal basis used by the offline transport, reflection field and
// in-engine rectangular specular lights. Keep both tangents independent.
export function emitterFrame(l:Source){
  const n=new T.Vector3(...(l.normal??[0,-1,0])).normalize()
  const reference=Math.abs(n.y)<.99?new T.Vector3(0,1,0):new T.Vector3(0,0,1)
  const u=new T.Vector3().crossVectors(reference,n).normalize()
  const v=new T.Vector3().crossVectors(n,u).normalize()
  if(!(l.w>0&&l.d>0&&u.lengthSq()>.999999&&v.lengthSq()>.999999&&Math.abs(u.dot(v))<1e-6))
    throw Error('Invalid source aperture '+(l.id??[l.x,l.y,l.z].join(',')))
  return {n,u,v}
}
const V=T.Vector3
const Y=new V(0,1,0)
function rotation(q:Rotation=0){
  if(typeof q==='number')return new T.Quaternion().setFromAxisAngle(Y,q)
  return Array.isArray(q)?new T.Quaternion().setFromEuler(new T.Euler(...q)):q.clone()
}
export type Part={
  kind:'box'|'cyl'|'ball'|'mesh'|'print'
  mat:Surface
  // Unit cube [-.5,.5] mapped onto the component's oriented bounds.
  matrix:T.Matrix4; seg:number; geometry?:T.BufferGeometry; original?:T.Matrix4
  moving:number
  chart:number; opened?:Part
}
export type Joint=Motion & {origin:XYZ; delta:XYZ; axis:number}
export type MeasuredBlock=Block&{joint:number}
export type Survey={parts:Part[];solids:MeasuredBlock[];walks:Walk[];lights:Source[];joints:Joint[]}
type Stages=(b:Kit)=>Generator<void,void>
type Build=((b:Kit)=>void)&{stages?:Stages}

// A plan can offer the player safe yield points between whole rooms. The
// baker, the route tests and the runtime all use the same ordered commands.
export function staged(stages:Stages):Build{
  return Object.assign((b:Kit)=>complete(stages(b)),{stages})
}
export function measure(build:Build):Survey{
  const {kit,data}=recorder()
  build(kit)
  return receivers(data)
}
export async function measureLive(build:Build,next:()=>Promise<void>){
  if(!build.stages)return measure(build)
  const {kit,data}=recorder()
  await betweenFrames(build.stages(kit),next)
  return receivers(data)
}
// The open and closed door both receive the static room transport and
// the six independent failure banks. Neither can occlude the real hinge.
// Append receiver-only charts so unrelated detail keeps its seed/order.
function receivers(s:Survey){
  if(!s.joints.some(j=>j.swingLight))return s
  const end=s.joints.map(j=>{
    if(!j.swingLight)return
    if(!j.turn||j.turn[0]||j.turn[2]||Math.abs(Math.abs(j.turn[1])-Math.PI/2)>.08||j.clip!==undefined||j.carrier)
      throw Error('Not a quarter-turn hinge '+j.key)
    return jointMatrix(j,1,new T.Matrix4())
  })
  const count=s.parts.length
  for(let i=0;i<count;i++){
    const p=s.parts[i],m=end[p.moving]
    if(!m||p.mat.bakeOnly||p.mat.emit)continue
    p.opened={...p,mat:{...p.mat,bakeOnly:true,shadow:false,mark:undefined},
      matrix:p.matrix.clone().premultiply(m),original:p.original?.clone().premultiply(m)}
    s.parts.push(p.opened)
  }
  return s
}
function recorder(){
  const parts:Part[]=[],solids:MeasuredBlock[]=[],walks:Walk[]=[],lights:Source[]=[],joints:Joint[]=[]
  const unit=new V(1,1,1)
  function kit(o:T.Vector3, angle:number, moving=-1):Kit {
    const sa=Math.sin(angle),ca=Math.cos(angle),axis=rotation(angle)
    const pt=(x:number,y:number,z:number)=>new V(o.x+ca*x+sa*z,o.y+y,o.z-sa*x+ca*z)
    function add(kind:Part['kind'],x:number,y:number,z:number,w:number,h:number,d:number,s:FinishSpec,r?:Rotation,seg=0,g?:T.BufferGeometry){
      const mat=finish(s), q=rotation(r).premultiply(axis),p=pt(x,y,z)
      let original:T.Matrix4|undefined
      if(g){
        if(!g.boundingBox)g.computeBoundingBox()
        original=new T.Matrix4().compose(p,q,unit)
        const box=g.boundingBox!,dim=box.getSize(new V())
        p.add(box.getCenter(new V()).applyQuaternion(q))
        w=Math.max(.0005,dim.x);h=Math.max(.0005,dim.y);d=Math.max(.0005,dim.z)
      }
      if(!(w>0&&h>0&&d>0&&Number.isFinite(w*h*d+p.x+p.y+p.z+q.w+mat.color)))
        throw Error('Invalid '+kind+' at '+[x,y,z,w,h,d,mat.mat,mat.color])
      parts.push({kind,matrix:new T.Matrix4().compose(p,q,new V(w,h,d)),mat,moving,seg,chart:-1,geometry:g,original})
    }
    return {
      box:(x,y,z,w,h,d,s,r)=>add('box',x,y,z,w,h,d,s,r),
      ball:(x,y,z,r,s,n=12)=>add('ball',x,y,z,r*2,r*2,r*2,s,0,n),
      cyl:(x,y,z,r,h,s,n=12,rot=0)=>add('cyl',x,y,z,r*2,h,r*2,s,rot,n),
      rod(x,y,z,u,v,t,r,s,n=8){
        const dir=new V(u-x,v-y,t-z),h=dir.length()
        if(h<1e-6)return
        add('cyl',(x+u)*.5,(y+v)*.5,(z+t)*.5,r*2,h,r*2,s,new T.Quaternion().setFromUnitVectors(Y,dir.normalize()),n)
      },
      mesh:(g,x,y,z,s,r)=>add('mesh',x,y,z,1,1,1,s,r,0,g),
      print:(x,y,z,w,h,art,r,s=0xffffff)=>add('print',x,y,z,w,h,.0001,{...(s===0xffffff?{mat:'paper' as const,color:s}:finish(s)),mark:art,shadow:false},r),
      block(x,y,z,w,h,d,id='solid',yaw=0){
        if(!(w>0&&h>0&&d>0&&Number.isFinite(w*h*d+x+y+z+yaw)))throw Error('Invalid collision '+id)
        const p=pt(x,y,z)
        if(joints[moving]?.reflectionOnly)return
        solids.push({x:p.x,y:p.y,z:p.z,w,h,d,id,yaw:angle+yaw,joint:moving,motion:joints[moving]?.key})
      },
      walk(x,y,z,w,d,id='ground',yaw=0){
        if(!(w>0&&d>0&&Number.isFinite(w*d+x+y+z+yaw)))throw Error('Invalid tread '+id)
        const p=pt(x,y,z)
        walks.push({x:p.x,y:p.y,z:p.z,w,d,id,yaw:angle+yaw})
      },
      light(l){
        const p=pt(l.x,l.y,l.z),v=l.normal?new V(...l.normal).applyQuaternion(axis).normalize().toArray():undefined
        const swap=Math.abs(sa)>.7071&&(!v||Math.abs(v[1])>.98)
        lights.push({...l,x:p.x,y:p.y,z:p.z,normal:v,sun:l.sun?new V(...l.sun).applyQuaternion(axis).normalize().toArray():undefined,w:swap?l.d:l.w,d:swap?l.w:l.d})
      },
      group:(x,y,z,a,draw)=>draw(kit(pt(x,y,z),a+angle,moving)),
      motion(m,draw){
        if(moving>=0)throw Error('Nested motion '+m.key)
        const origin=pt(...(m.pivot??[0,0,0])).toArray(),delta=new V(...(m.move??[0,0,0])).applyQuaternion(axis).toArray()
        const i=joints.push({...m,origin,delta,axis:angle})-1
        draw(kit(o,angle,i))
      }
    }
  }
  return {kit:kit(new V(),0),data:{parts,solids,walks,lights,joints}}
}
export function jointMatrix(j:Joint,k:number,m:T.Matrix4,level=0){
  k=Math.min(k,j.clip??1)
  const q=new T.Quaternion()
  if(j.turn){
    const rot=rotation(j.axis)
    q.setFromEuler(new T.Euler(j.turn[0]*k,j.turn[1]*k,j.turn[2]*k)).premultiply(rot).multiply(rot.invert())
  }
  const p=new V(...j.origin),t=p.clone().applyQuaternion(q)
  if(j.carrier)p.y+=level*j.carrier.rise
  const offset=p.sub(t).addScaledVector(new V(...j.delta),k)
  // A panic bar travels in the moving leaf's frame. Use the same
  // hinge for the rendered hardware and the physical blocker.
  if(j.carrier?.yaw&&level){
    const hinge=rotation(level*j.carrier.yaw),origin=new V(...j.origin)
    offset.sub(origin).applyQuaternion(hinge).add(origin)
    q.premultiply(hinge)
  }
  return m.makeRotationFromQuaternion(q).setPosition(offset)
}
export function jointVisible(j:Joint,k:number){return !(j.hide&&k>=.5||j.show&&k<.5)}
export function jointShape(b:MeasuredBlock,joints:Joint[],values:Record<string,number>):Block|undefined{
  const j=joints[b.joint]
  if(!j)return b
  const k=Math.min(values[j.key]??0,j.clip??1)
  if(!jointVisible(j,k))return
  const level=j.carrier?values[j.carrier.key]??0:0
  if(!k&&!level)return b
  const m=jointMatrix(j,k,new T.Matrix4(),level)
  const {x,y,z}=new V(b.x,b.y,b.z).applyMatrix4(m)
  return {...b,x,y,z,yaw:b.yaw+(j.turn?.[1]??0)*k+(j.carrier?.yaw??0)*level}
}
