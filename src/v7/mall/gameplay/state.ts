import type { Pose, Services } from '../../shared/contract.ts'
import type { XZ } from '../../shared/space.ts'
import type { site } from '../solids.ts'

export type Site = ReturnType<typeof site>
export type Phase = 'idle' | 'warning' | 'hunt' | 'search' | 'lured' | 'retreat' | 'caught'
const actor = () => ({ visible:false, x:0, z:0, yaw:0, speed:0, distance:0 })
export function initial() {
  return {
    hunter:actor(), cart:actor(), phase:'idle' as Phase, pressure:0, loss:0, blackout:0,
    circuit:{low:0,high:0,z:0,drop:0},
    slide:0, weight:0, cover:'', hidden:false, cabinet:'', angle:0, witnessed:false,
    discSpin:0, printsFlash:0, clockStopped:false,
    receiver:0, rattle:0, dial:-1,
  }
}
export type State = ReturnType<typeof initial>
export type Context = { ctx:Services; map:Site; state:State }
export const at = (p:{x:number,z:number}):XZ => [p.x,p.z]
export const dist = (a:XZ,b:XZ) => Math.hypot(a[0]-b[0],a[1]-b[1])
export const mix = (a:number,b:number,t:number) => a+(b-a)*t
export function smooth(a:number,b:number,t:number) {
  const v=Math.min(1, Math.max(0,(t-a)/(b-a)))
  return v*v*(3-2*v)
}
export const angleDelta = (a:number,b:number) => Math.atan2(Math.sin(b-a),Math.cos(b-a))
export const faces = (p:Pose,x:number,z:number,cosine=.48) =>
  -Math.sin(p.yaw)*(x-p.x)-Math.cos(p.yaw)*(z-p.z) >= cosine*Math.hypot(x-p.x,z-p.z)
