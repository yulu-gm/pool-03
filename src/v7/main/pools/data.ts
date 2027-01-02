import type { XYZ } from '../../shared/kit'

// The two low sashes light the 03 bed and the drained 25 m lane.
export const sill03=.752,sill25=.514,impactRail=1.043
// 03 opening directions in the local (reflected-X) floor. The three
// extinction coefficients are also used by the offline water transport.
export const sunDir:XYZ=[.711,.168,1]
// In the horizontal rooflights, linear prisms run along the X bars.
// Apply Snell at the plane face and the angled lower face. Preserve the
// X tangent and reduce delivered power when a grazing sun is turned down.
export const flutes={pitch:.0096,index:1.493,angle:.24} as const
const length=Math.hypot(...sunDir),{index,angle}=flutes
const x=sunDir[0]/length,z=sunDir[2]/length,h=sunDir[1]/length
const inside=Math.sqrt(index*index-x*x-z*z)
const c=Math.cos(angle),s=Math.sin(angle),proj=c*inside+s*z
const bend=Math.sqrt(1-index*index+proj*proj)-proj
export const prismRay:XYZ=[x,inside+c*bend,z+s*bend]
export const skylightPower=6.13*.834*h/prismRay[1]
// Separate the shallow, filtered hall from the tidal basin. Both are
// Beer absorption plus out-scattering per metre in linear RGB.
export const extinction03:XYZ=[.632,.184,.113]
export const extinction00:XYZ=[1.18,.238,.077]
// Feet, handles and still-water levels use P−1 local metres. Shared by the
// renderer, survey and interaction controller. The 25 m tank is already dry.
export const poolActions:Record<'tape'|'valve'|'tracks'|'gauge'|'waterdoor',XYZ>={
  tape:[2.809,1.097,14.458],valve:[8.77,1.55,9.52],tracks:[-2.30,-2,0],
  gauge:[-7.342,1.31,-39.36],waterdoor:[-5.45,1.03,-40.25],
}
// The tape clears the crease of the already-ajar door even before it
// opens further. Only the panel pauses when the player is in its swing.
// Use the same hinge and pressed panel as the drawing in locker.ts.
export const door17={x:2.52,z:14.86,pin:.495,front:.479,angle:.684,arc:.968,width:.986,depth:.044}
export function lockerTravel(current:number,target:number,x:number,z:number,dt:number,snap:boolean){
  const d=door17
  if(target===0||!snap&&current===target)return target
  const next=snap?target:Math.min(target,current+Math.max(0,dt)/.72)
  const dx=x-(d.x-d.pin),dz=z-(d.z-d.front)
  if(dx*dx+dz*dz>1.32**2)return next
  function clear(t:number){
    const a=d.angle+d.arc*t,c=Math.cos(a),s=Math.sin(a)
    const u=Math.abs(c*dx-s*dz-d.pin)-d.width/2
    const v=Math.abs(s*dx+c*dz)-d.depth/2
    // Leave six millimetres beyond the player's 301 mm capsule. The
    // character controller itself holds a 9 mm offset against a static door.
    return Math.max(0,u)**2+Math.max(0,v)**2>=.307**2
  }
  if(snap&&clear(target))return target
  const start=snap?0:current
  const steps=Math.ceil((next-start)*48)
  // Subdivide long frames as well as save restores. Jumping straight to
  // the end would let the free end cross a person between the two poses.
  for(let i=1;i<=steps;i++){
    if(!clear(start+(next-start)*i/steps))return start+(next-start)*(i-1)/steps
  }
  return next
}

export const waters={
  sun:{l:17.22,r:34.70,t:-.52,b:14.92,level:-.105,bottom:-1.555,clear:true},
  well:{l:-5.72,r:11.93,t:-3.86,b:3.86,level:-.082,bottom:-2.105},
  columns:{l:-37.19,r:-5.93,t:-17.065,b:-5.975,level:.062,bottom:0},
  abyss:{l:-33.9,r:-7.9,t:-53.38,b:-20.78,level:-.19,bottom:-24.19},
}
// n is the normal pointing from the coping into the water. The support
// poses stay outside the 262 mm tread projection and the rail sockets.
function poolLadder(x:number,z:number,nx:number,nz:number,back:number,reach:number,deep=false){
  const deck:XYZ=[x-nx*back,0,z-nz*back]
  const wet:XYZ=[x+nx*reach,deep?-1.48:waters.sun.bottom,z+nz*reach]
  return {x,z,nx,nz,deck,wet,deep}
}
export type PoolLadder=ReturnType<typeof poolLadder>
export const diveLadders=[
  poolLadder(-23.39,waters.abyss.b,0,-1,.62,.94,true),
  poolLadder(-12.30,waters.abyss.t,0,1,.62,.94,true)
]
export const sunLadders=[
  poolLadder(waters.sun.r,7.20,-1,0,.722,.846),
  poolLadder(31.78,waters.sun.t,0,1,.912,.846),
  poolLadder(28.86,waters.sun.b,0,-1,.912,.846)
]
export const drawdown=1.914
export const drawArch={spring:-.53,rise:.28}

// An upward-facing reflection clips the scene below the water plane.
// The entire 02 → 25 m passage, even with the blade fully raised, is
// below the 03 plane. A submerged camera flips the clip and must retain
// the ordinary portal graph. Never infer visibility from the lock state.
export function submergedPortal(virtualY:number,from:string,to:string){
  return from==='well'&&to==='lane'&&virtualY<waters.sun.level&&drawArch.spring+drawArch.rise<waters.sun.level-.026
}
export type Tank=keyof typeof waters
const basins=Object.keys(waters) as Tank[]
export function waterAt(x:number,z:number,drain=0){
  for(const room of basins){
    const {l,r,t,b,level,bottom}=waters[room]
    if(x>=l&&x<=r&&z>=t&&z<=b)return {room,level:room==='well'?level-drawdown*drain:level,bottom}
  }
  return undefined
}
