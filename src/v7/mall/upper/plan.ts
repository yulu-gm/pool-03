import source from '../upper.json' with {type:'json'}
import type { Hide, Room, chases as first } from '../plan.ts'
import type { XZ, XYZ } from '../../shared/space.ts'

// All coordinates on this plate are local, including the raised booth.
// K and L are the boundaries owned by the lower flight.
export const rooms=source.rooms as Room[]
export const byId=Object.fromEntries(rooms.map(r=>[r.id,r]))
export const roomAt=(x:number,z:number)=>rooms.find(r=>x>=r.l&&x<=r.right&&z>=r.t&&z<=r.b)
export const anchors=source.anchors as Record<keyof typeof source.anchors,XZ>
export const landings=source.landings as Record<'K'|'L',XZ>
export const hides=source.hides as Hide[]
export const chases=source.chases as typeof first
export const bounds={x0:Math.min(...rooms.map(r=>r.l)),x1:Math.max(...rooms.map(r=>r.right)),
  z0:Math.min(...rooms.map(r=>r.t)),z1:Math.max(...rooms.map(r=>r.b))}
export const film={centre:[0,3.45,-23.8] as XYZ, width:9.6,height:4,aperture:4*4/3,
  lens:[-1.448,3.219,-8.96] as XYZ}
export const boothGlass=-3.61, boothCentre=-2.825
export const phone:[number,number,number]=[-2.232,.965,-3.905]
