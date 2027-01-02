// Gap-zero assembly, generated from the whitebox. A local X reflection is not a yaw!
import data from './plan.json'
import type { XYZ,Block,Walk } from './kit'
export type Floor = keyof typeof data.floors
export type MainRoom = keyof typeof data.rooms
export type Link = keyof typeof data.links
export type Zone = Floor | 'flights' | 'lift' | 'J'
export type Flags = Record<string,number>
export type Pose = {x:number;y:number;z:number;yaw:number;pitch:number}
export const { floors, links, rooms, hides, circuits, anomalies } = data
export const mainFloors = Object.keys(floors).filter(f=>!f.startsWith('M')) as Floor[]
export function floorOf(z:Zone):Floor {return z==='flights'?'L0':z==='J'||z==='lift'?'L0':z}
export function frame(id:Zone){
  const {origin:o,axisX:u,axisZ:v} = floors[floorOf(id)]
  const ox=id==='J'||id==='lift'?0:o[0], oy=o[1], oz=o[2]
  const flip=u[0]*v[2]-v[0]*u[2]<0
  function world(x:number,y:number,z:number):XYZ {return [ox+u[0]*x+v[0]*z,oy+y,oz+u[2]*x+v[2]*z]}
  function local(x:number,y:number,z:number):XYZ {return [(x-ox)*u[0]+(z-oz)*u[2],y-oy,(x-ox)*v[0]+(z-oz)*v[2]]}
  function heading(yaw:number,inverse=false){
    const x=Math.sin(yaw),z=Math.cos(yaw)
    return inverse?Math.atan2(x*u[0]+z*u[2],x*v[0]+z*v[2]):Math.atan2(x*u[0]+z*v[0],x*u[2]+z*v[2])
  }
  function pose(p:Pose,inverse=false):Pose {
    const [x,y,z]=(inverse?local:world)(p.x,p.y,p.z)
    return {x,y,z,yaw:heading(p.yaw,inverse),pitch:p.pitch}
  }
  function shape<T extends Block|Walk>(b:T):T{
    const [x,y,z]=world(b.x,b.y,b.z)
    return {...b,x,y,z,yaw:heading(b.yaw)}
  }
  return {world,local,pose,heading,shape,flip,u,v,ox,oy,oz}
}
export function roomAt(f:Floor,x:number,z:number){
  for(const key of floors[f].rooms){
    const r=rooms[key as MainRoom]
    if(r&&x>=r.l&&x<=r.right&&z>=r.t&&z<=r.b)return r.id
  }
  return ''
}
export function allowed(tag:string,f:Flags,from:string){
  switch(tag){
    case 'C':return !!f.l0C
    case 'D':case 'bayramp':return !!f.power
    case 'E':return !!f.paper
    case 'H':return !!f.mirror
    case 'J':return from==='ramp'||(from==='phone'&&!!f.power)
    case 'ghosthall':return from==='hall'&&f.shadow===1
    case 'ghostcloth':return from==='ghost'
    case 'copywet':return !!f.copy
    case 'welllane':return !!f.drain
    case 'dispatch':return from==='ghost'&&!!f.night&&!!f.l0Hatch&&!f.l0Posted
    case 'redial':return from==='phone'&&!!f.night&&!!f.call&&!f.power
    case 'waterdoor':return from==='abyss'&&!!f.power&&!!f.drain
    default:return ['A','B','F'].includes(tag)
  }
}
export type Rift = keyof typeof anomalies
export const arrivals: Record<Rift,{floor:Floor;feet:XYZ;yaw:number}> = {
  dispatch:{floor:'M−1',feet:[-8.15,0,9.8],yaw:0},
  redial:{floor:'L0',feet:[-12.3,0,1.2],yaw:-Math.PI/2},
  waterdoor:{floor:'H+2',feet:[rooms.linen.x,0,rooms.linen.z],yaw:0}
}
export function crossRift(key:Rift,room:string,flags:Flags){
  if(!allowed(key,flags,room))return null
  const {floor,feet:[x,y,z],yaw}=arrivals[key]
  return {floor,room:anomalies[key].to,pose:frame(floor).pose({x,y,z,yaw,pitch:0}),cut:key!=='dispatch'}
}
