import {CatmullRomCurve3,Vector3} from 'three'
import type {XYZ} from '../../shared/kit'
import type {Focus} from '../focus'
import {rng} from '../craft/shop'
import {trolleyGauge} from '../continuity'
import {waters} from './data'

// The print geometry and investigation share a survey. The unmarked
// stretches between the cart's last damp streaks remain unmarked.
type Wheel={x:number;z:number;angle:number;length:number;seed:number}
type Target={at:XYZ;bounds:Focus[];paper:boolean}
const h=waters.well.bottom
const loc=(x:number,z:number,angle:number,length:number,seed:number):Wheel=>({x,z,angle,length,seed})
export const wellPrints:Wheel[]=[]
for(const side of [-1,1])for(let i=0;i<12;i++){
  const x=-5.396+i*.76,z=side*trolleyGauge/2+.085*Math.sin(i*.64)
  wellPrints.push(loc(x,z,.068*Math.cos(i),.723-.021*(i%4),(i+Number(side>0))%4))
}
function lane(){
  const pts=[[-5.72,0],[-8.58,-.05],[-12.72,.24],[-16.167,.31],
    [-19.389,1.433],[-20.844,1.563],[-21.56,.817]]
  const path=new CatmullRomCurve3(pts.map(([x,z])=>new Vector3(x,h,z)))
  const length=path.getLength(),n=Math.ceil(length/.706),step=length/n
  const r=rng(2112),prints:Wheel[]=[]
  for(let i=0;i<n;i++){
    if([8,9,10,12,15,17].includes(i))continue
    const u=(i+.5)/n,v=path.getPointAt(u),q=path.getTangentAt(u)
    const angle=Math.atan2(-q.z,q.x)
    for(const sign of [-1,1]){
      const wet=i<7?.87:i>18?.36:.49
      if(i>7&&i<19&&r()<.32)continue
      const dz=sign*trolleyGauge*.5
      prints.push(loc(v.x+Math.sin(angle)*dz,v.z+Math.cos(angle)*dz,angle,
        step*(wet+.065*r()),(i+Number(sign>0))%4))
    }
  }
  const notes=[0,2,7].map(k=>({
    x:k===0?-22.045:k===2?-21.961:-21.193,y:h+(k+1)*2.105/13,
    z:.79-(k+.5)*4.10/13-.021,angle:k===0?.197:k===2?-.129:.253,
    scraps:Array.from({length:5},()=>({x:(r()-.5)*.236,z:r()*.015+.052,w:.005+.016*r(),d:.01*r()+.004,angle:r()}))
  }))
  return {prints,notes}
}
let layout:ReturnType<typeof lane>|undefined,targets:Target[]|undefined
export function lanePrints(){return layout??=lane()}
export const filedSheet:XYZ=[-21.239,h+.0037,1.104]

export function trailTargets():readonly Target[]{
  if(targets)return targets
  targets=[]
  // Each target has the width of one inked tread including the silt
  // shoulder. Avoid treating the entire lane as one large control.
  for(const {x,z,angle,length}of [...wellPrints,...lanePrints().prints]){
    const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle))
    targets.push({at:[x,h+.0028,z],bounds:[[c*length/2+s*.08,.003,s*length/2+c*.08]],paper:false})
  }
  for(const {x,y,z}of lanePrints().notes)targets.push({at:[x,y+.0019,z],bounds:[[.087,.005,.099]],paper:true})
  targets.push({at:filedSheet,bounds:[[.154,.005,.169]],paper:true})
  return targets
}
