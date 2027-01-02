import {arrivals,frame,type Flags,type Pose} from './world'

// A one-way cut in an existing shelf, measured between the inside
// returns. Both local frames have the same axes. Crossing translates
// the lens and the body together, preserving pitch, stride and velocity.
export const hatch={x:13.95,z:-9.608,half:.578,head:2.313}
const door=arrivals.dispatch
export const landing={x:door.feet[0],z:door.feet[2]}
export const office=frame('L0'),sorting=frame('M−1')
const a=office.world(hatch.x,0,hatch.z),b=sorting.world(...door.feet)
export const offset=[b[0]-a[0],b[1]-a[1],b[2]-a[2]] as const
export function nearby(p:Pose,flags:Flags){
  if(!flags.night||flags.l0Posted)return false
  const q=office.pose(p,true)
  return q.z< -3.55&&q.z> -10.21&&q.x>5.65&&q.x<19.58
}
