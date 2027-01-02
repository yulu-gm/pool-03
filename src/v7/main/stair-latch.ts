import type {Pose} from '../shared/world'
import type {XYZ} from '../shared/kit'
import type {Physics} from '../shared/physics'
import {focusFrame} from './focus'

// World metres on the exchange side of the middle fire door. The lower
// flight is a different event. The leaf cannot be unlatched from here.
export const pullE:XYZ=[-49.561,3.19,16.463]
const sign:XYZ=[-49.492,3.763,17.04]
export function interlockVisible(p:Pose,eye:number,zoom:number,rig:Pick<Physics,'line'>){
  const dx=sign[0]-p.x
  if(dx<.02||dx>1.64||Math.abs(p.z-sign[2])>.95)return false
  const {visible,half,sy}=focusFrame(p,zoom)
  if(sy>-.29)return false
  const y=p.y+eye
  const sees=([x,v,z]:XYZ,h:number,w:number)=>
    visible(x-p.x,v-y,z-p.z,half,[.012,h,w])&&rig.line(p.x,y,p.z,x,v,z,.012)
  return sees(pullE,.16,.025)||sees(sign,.108,.376)
}
