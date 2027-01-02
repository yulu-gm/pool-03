import raw from './m1.json' with { type: 'json' }
import type { XZ, XYZ } from '../shared/space'

export type ShopLink = 'J'|'K'|'L'|'M'|'N'
export type Door = {
  key: string; o: string; x: number; z: number; width: number
  s: 'E'|'W'|'N'|'S'; up?: number; internal?: boolean; tag?: ShopLink
}
export type Room = {
  id: string; title: string; x: number; z: number; w: number; d: number; h: number
  l: number; t: number; right: number; b: number; doors: Door[]
}
export type Hide = {
  id: string; room: string; kind: 'desk'|'locker'; name: string
  x: number; z: number; a: number; fronts: XZ[]; note: string
}
export const rooms = raw.rooms as Room[]
export const byId = Object.fromEntries(rooms.map(r => [r.id, r]))
export const paths = raw.paths as Record<ShopLink, XYZ[]>
export const hides = raw.hides as Hide[]
export const circuits = raw.circuits
export const anchors = raw.anchors as Record<keyof typeof raw.anchors, XZ>
// Sound source in the cabinet, behind the point players stand on.
export const westBell:XYZ=[anchors.call[0],1.36,-5]
export const landings = raw.landings as Record<ShopLink, XZ>
export const chases = raw.chases as Array<{label:string;title:string;start:XZ;hunter:XZ;dest:XZ;exit:string;tip:string}>
export const roomAt = (x: number, z: number) => rooms.find(r => x >= r.l && x <= r.right && z >= r.t && z <= r.b)

// The glass cargo leaves don't end the sightline, and the west tiles
// can see K in reflection before the camera sees it directly. Project
// both edges of the high opening through each door's opposite jambs.
const bridge=byId.foam.doors.find(d=>d.tag==='K')!
function throughDoor(id:'store'|'phone'){
  const door=byId.foam.doors.find(d=>d.o===id)!
  const sign=Math.sign(door.x-bridge.x),span=Math.abs(door.x-bridge.x)
  const north=door.z-door.width/2,south=door.z+door.width/2
  const shallow=(north-bridge.z)/(span+bridge.width/2)
  const steep=(south-bridge.z)/(span-bridge.width/2)
  return (x:number,z:number,pad=.25)=>{
    const dx=sign*(x-door.x)
    return dx>=0 && dx<=byId[id].w+pad &&
      z>=north+shallow*dx-pad && z<=south+steep*dx+pad
  }
}
export const storeToBridge=throughDoor('store'),phoneToBridge=throughDoor('phone')

// At the south turn of K the camera can see down the N well through
// the glazed freight door. The slab cuts off the far edge of this view,
// the door head the near edge. Stage the basement before the turn.
export function seesShaft(x:number,y:number,z:number) {
  const {watch,foam}=byId
  return (z>watch.t-1.8 && z<foam.t+2 && x>watch.l-1.8 && x<watch.right+1.8) ||
    (y>5.5 && z>15.8 && x> -19 && x< -1)
}
export function warmShaft(x:number,y:number,z:number) {
  return y>5 && z>11.5 && x> -24 && x<4
}
