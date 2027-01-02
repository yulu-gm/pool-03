import {frame,type Flags,type Pose} from '../../shared/world'
import type {Physics} from '../../shared/physics'

const lobby=frame('H+2')
const z=15.199
// The witness can see the image through two closed service transoms on 07,
// or looking up from the signed register in 05. The glass passes an optical
// ray but does not pass an interaction ray or a swept body.
export function seesWall(rig:Physics,x:number,y:number,w:number){
  for(const u of [1.77,4.39,-.95,3.598,5.22,2.45,.81]){
    if(rig.line(x,y,w,...lobby.world(u,1.235,z-.01),.197,true))return true
  }
  return false
}
const travel=5.07
const halfHeight=Math.tan(33*Math.PI/180) // 66° vertical at 1×, 4:3
// Both ends of the 05 trolley and the linen on top. A mullion or the
// operator's handrail can hide one sample without hiding the whole cart.
const samples=[
  [0,.57,.586],[.27,.71,.586],[-.27,.71,.586],
  [0,1.066,.26],[.28,.47,-.41],[-.28,.47,-.41],[0,.23,.586]
]
// Keep the kick plates, brass frames and handrails out of the two
// mirrored landing leaves and the fixed panes beside them.
function pane(x:number,y:number){
  const u=Math.abs(x-1.75)
  if(u<1.13)return u>.022&&y>.224&&y<2.27&&(y<1.005||y>1.061)
  return Math.abs(u-2.76)<1.12&&y>.133&&y<2.72&&Math.abs(y-.9)>.036
}
function seesCart(rig:Physics,p:Pose,eye:number,zoom:number,k:number,margin:number){
  if(p.z>=z-.05)return false
  const y=p.y+eye,cz=7.835+6.314*k
  const cy=Math.cos(p.yaw),sy=Math.sin(p.yaw),cp=Math.cos(p.pitch),sp=Math.sin(p.pitch)
  for(const [u,h,v] of samples){
    // Reflect the cart across the actual wall, project the virtual point in
    // the live lens, then intersect the ray with the glass. Facing a visible
    // strip of mirror somewhere else is insufficient.
    const dx=1.769+u-p.x,dy=h-y,dz=2*z-(cz+v)-p.z
    const flat=-sy*dx-cy*dz,depth=flat*cp+sp*dy
    const half=halfHeight*margin*depth/zoom
    if(depth<=0||Math.abs(cp*dy-sp*flat)>half||Math.abs(cy*dx-sy*dz)>half*4/3)continue
    const a=(z-p.z)/dz,x=p.x+a*dx,b=y+a*dy
    if(!pane(x,b))continue
    const hit=lobby.world(x,b,z-.01)
    if(rig.line(...lobby.world(p.x,y,p.z),...hit,.035,true)&&
       rig.line(...lobby.world(1.769+u,h,cz+v),...hit,.035,true))
      return seesWall(rig,...lobby.world(p.x,y,p.z))
  }
  return false
}
// From 07 the trolley starts beyond the edge of the mirror and rolls
// into the glazing. Require a real sightline along its path.
function seesRoute(rig:Physics,p:Pose,eye:number,zoom:number,margin:number){
  return seesCart(rig,p,eye,zoom,.39,margin)||seesCart(rig,p,eye,zoom,.71,margin)
}
export function reversal(flags:Flags,t:number,room:string,p:Pose,eye:number,rig:Physics,zoom=1){
  if(flags.mirror){
    if(flags.cartAt)flags.cartAt=flags.cartLook=flags.cartPending=0
    return
  }
  const high=room==='bridge'&&p.y>2&&p.z> -4
  const near=room==='front'&&flags.ledger&&p.z<12.67
  const key=high?'cartBridge':'cartLobby'
  if(!flags.cartAt){
    if(!(high||near)||flags[key]||!seesRoute(rig,p,eye,zoom,.89))return
    flags[key]=1
    flags.cartAt=flags.cartLook=Math.max(.0001,t)
    flags.cartPending=high?1:2
    return
  }
  // Stay on the same uninterrupted wheel track even if the lens swings
  // away. Credit the sighting only while the cart is visibly moving.
  const age=t-flags.cartAt
  const here=room==='front'||room==='bridge'||room==='linen'||room==='court'
  if(age>5.76){
    // Do not reset in view. A glance cut short before the rolling cart was
    // seen can be repeated on the next approach from the same side.
    if(here&&seesCart(rig,p,eye,zoom,1,1.12))return
    if(here&&flags.cartPending&&seesRoute(rig,p,eye,zoom,1.12))return
    if(flags.cartPending)flags[flags.cartPending===1?'cartBridge':'cartLobby']=0
    flags.cartAt=flags.cartLook=flags.cartPending=0
    return
  }
  if(age>=travel||flags.cartNote&&!flags.cartPending)return
  if(!here||!seesCart(rig,p,eye,zoom,imagePosition(flags,t),.97)){
    flags.cartLook=0
    return
  }
  if(!flags.cartLook)flags.cartLook=t
  if(age>=2&&t-flags.cartLook>.3){
    flags.cartPending=0
    if(!flags.cartNote){
      flags.cartNote=1
      return '那辆车在倒行。镜子外面，地上只有两道轮印。'
    }
  }
}
export function imagePosition(flags:Flags,t:number){
  if(!flags.cartAt||flags.mirror)return 0
  const u=Math.max(.0001,Math.min(1,(t-flags.cartAt)/travel))
  return .0001+.9999*(u<.16?u*u/.32:u>.84?.84-(1-u)*(1-u)/.32:u-.08)/.84
}
