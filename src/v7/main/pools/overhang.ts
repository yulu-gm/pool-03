import {frame,rooms,floors,type MainRoom} from '../../shared/world'
import type {Source} from '../../shared/kit'

// Convert the overhead slab and the perimeter above it once. P−1 reverses
// world X. The roof test runs on the far side of the window plane, in
// P−1 metres. Do not make the office resident for a look through a sash.
const hall=frame('P−1'),office=frame('L0')
export const overhang:NonNullable<Source['canopy']>=floors.L0.rooms.map(key=>{
  const r=rooms[key as MainRoom]
  const [x,y,z]=hall.local(...office.world(r.right,-.25,r.t))
  const [u,v,w]=hall.local(...office.world(r.l,r.h+.19,r.b))
  return [x,y,z,u,v,w]
})
