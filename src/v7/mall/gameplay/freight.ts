import type { Action, Frame, Pose } from '../../shared/contract.ts'
import { overlaps } from '../../shared/body.ts'
import { obstacle, WALKER } from '../../shared/space.ts'
import { gate, leafZ } from '../concourse/cargo.ts'
import { paths } from '../plan.ts'
import { faces, smooth, type Context } from './state.ts'

const start=-.75, run=gate.padZ-start, tread=2.08
const onRail=(x:number,z:number) =>
  Math.abs(x-gate.rail)<.76 && Math.abs(z-gate.z)<tread+.36
// The clear part of the K footbridge, before the two upper newels.
function watching(p:Pose) {
  const [x,y]=paths.K[5]
  return Math.abs(p.y-y)<.02 && Math.abs(p.x-x)<1.58 &&
    p.z>paths.K[6][2] && p.z<paths.K[2][2] &&
    p.pitch>-.8 && p.pitch<.15 && faces(p,gate.padX,gate.z,.84)
}

// pressure.js has a plate offset from the walking line. Only the cart can
// actuate the two track leaves. Keep the optical strip live during closure.
export function freight({ctx,map,state}:Context) {
  const cart=state.cart, hunter=state.hunter
  // ±.424 m wheel tracks. The 1.06 m carriage clears the operator at
  // the whitebox test mark x=2 by 1 cm, including their .31 m radius.
  const body=obstacle('trolley-effigy',gate.padX,start,1.06,1.14,3.48)
  cart.x=gate.padX
  cart.z=start
  let phase:'idle'|'cut'|'rolling'|'hold'|'return'|'clear'='idle'
  let time=0, passed=false, sound=0, armed=true, previous=0, crossing=0
  let preview=false,glance=0
  function reset() {
    if(ctx.save.flags.roller===1)ctx.save.flags.roller=3
    phase='idle'
    state.weight=state.slide=cart.distance=cart.speed=0
    cart.z=start
    cart.visible=false
    armed=true
    preview=false
    glance=0
  }
  // poseDoors rebuilds the dynamic array if either slider or a locker
  // changed. The same body instance is used by both movement and routing.
  function sync() {
    const i=map.dynamic.indexOf(body)
    if(!cart.visible && i>=0)map.dynamic.splice(i,1)
    else if(cart.visible && i<0)map.dynamic.push(body)
  }
  function blocked(z:number,p:Pose) {
    const a={...body,z0:z-.57,z1:z+.57}
    return overlaps(a,p.x,p.z,p.y,WALKER.height,WALKER.radius) ||
      (hunter.visible && overlaps(a,hunter.x,hunter.z,0,2.1,.318))
  }
  function jammed(slide:number,p:Pose) {
    for(const side of [-1,1]) {
      const leaf=obstacle('',gate.rail,leafZ(side,slide),.164,tread,2.979,.09)
      if(overlaps(leaf,p.x,p.z,p.y,WALKER.height,WALKER.radius) ||
        hunter.visible && overlaps(leaf,hunter.x,hunter.z,0,2.1,.316))return true
    }
    return false
  }
  function begin(p:Pose,fromBridge=false) {
    const {flags}=ctx.save
    if(phase!=='idle' || blocked(start,p) || (!fromBridge&&flags.roller===2))return
    preview=fromBridge
    armed=false
    phase='cut'
    time=sound=crossing=glance=0
    passed=false
    previous=p.x
    // Leave the first footfall audible on the westbound phone chase.
    if(fromBridge || !(flags.film&&!flags.call&&p.x>gate.x))
      ctx.emit({sound:'switch',at:[gate.rail,3.15,gate.z]})
  }
  function action(p:Pose):Action | undefined {
    if(phase!=='idle' || Math.abs(p.y)>.01)return
    if(Math.hypot(gate.padX-p.x,gate.padZ-p.z)<1.79 &&
      (faces(p,gate.padX,gate.padZ) || p.pitch<-.45)) {
      return {label:'检查铜板',run(){
        ctx.message('脚踩不动。凹槽里嵌着两道黑色轮印。')
        begin(p)
      }}
    }
    if(Math.abs(gate.x-p.x)<2 && Math.abs(gate.z-p.z)<2 && faces(p,gate.x,gate.z)){
      return {label:'查看货门',run(){
        ctx.message(ctx.save.flags.roller===2?'门关上了。穿过内街也能回去。':'压板在喷泉这边。玻璃上倒映着一双滚轮。')
        begin(p)
      }}
    }
  }
  function update({pose:p,dt,speed}:Frame) {
    const flags=ctx.save.flags
    if(phase==='idle') {
      const near=p.x>.2 && p.x<12.6 && Math.abs(p.z-gate.z)<3.25 && Math.abs(p.y)<.01
      if(!near)armed=true
      glance=state.phase==='idle'&&!ctx.save.areas.mall.plateView&&watching(p)?glance+dt:0
      if(glance>=.62)begin(p,true)
      if(near && speed>.25 && armed && !state.cover)begin(p)
      return
    }
    const last=cart.z
    time+=dt
    if(phase==='cut' || phase==='clear') {
      const blink=smooth(0,.13,time)*(1-smooth(.32,.58,time))
      state.blackout=Math.max(state.blackout,blink)
      const dip=phase==='cut'?smooth(0,.14,time):1-smooth(.31,.58,time)
      state.loss=Math.max(state.loss,preview?.32*dip:dip)
      if(time>=.17) {
        if(phase==='cut' && blocked(start,p)) {
          reset()
          return
        }
        cart.visible=phase==='cut'
        body.z0=start-.57
        body.z1=start+.57
      }
      if(time>=.58) {
        if(phase==='clear'&&preview)armed=true
        phase=phase==='cut'?'rolling':'idle'
        time=0
        cart.distance=cart.speed=0
      }
      return
    }
    state.loss=Math.max(state.loss,(preview?.32:.83)+.07*Math.sin(time*6))
    const safe=(Math.abs(p.y)<.16 && onRail(p.x,p.z)) || (hunter.visible && onRail(hunter.x,hunter.z))
    if(phase==='rolling' || phase==='return') {
      const forward=phase==='rolling'
      const next=Math.min(1,Math.max(0,state.weight+(forward?1:-1)*dt/3.67))
      const z=start+run*next
      const leaves=smooth(.854,1,next)
      if(!blocked(z,p) && (forward || !safe || state.slide===0) &&
        (leaves===state.slide || !jammed(leaves,p))) {
        state.weight=next
        cart.z=z
        body.z0=z-.57
        body.z1=z+.57
        cart.distance+=Math.abs(z-last)
        if(cart.distance>=sound) {
          ctx.emit({sound:'wheels',at:[cart.x,.25,z]})
          sound=cart.distance+1.76
        }
      }
      const before=state.slide
      state.slide=smooth(.854,1,state.weight)
      if(forward && state.slide>0 && before===0) {
        ctx.emit({sound:'switch',at:[cart.x,.05,gate.padZ]})
        ctx.emit({sound:'gate',at:[gate.rail,2.6,gate.z]})
      }
      if(!preview && forward && !passed && state.slide>.17)flags.roller=1
      if(forward && state.weight===1) {
        phase='hold'
        time=0
      }
      if(!forward && state.weight===0) {
        phase='clear'
        time=0
      }
    }
    cart.speed=Math.abs(cart.z-last)/dt
    // Surveying the mechanism must not spend the later timed crossing.
    if(preview && phase==='hold' && watching(p)) {
      flags.view=1
      ctx.save.areas.mall.plateView=1
    }
    // Centre must cross the actual opening, then both feet must clear.
    // Crossing the same X in the inner street is always a bypass.
    if(!preview && Math.abs(p.z-gate.z)<tread && Math.abs(p.y)<.01 && state.slide>.15) {
      if((previous<gate.x)!==(p.x<gate.x))crossing=Math.sign(p.x-previous)
      if(crossing && (p.x-gate.x)*crossing>.53) {
        flags.roller=2
        passed=true
      }
    } else crossing=0
    previous=p.x
    if(phase==='hold' && !safe && (passed || time>4.6)) {
      if(flags.roller===1)flags.roller=3
      phase='return'
      ctx.emit({sound:'gate',at:[gate.rail,2.6,gate.z]})
    }
  }
  // Once the operator has put the inner street between the two sound
  // sources, the west phone can ring over the distant carriage again.
  const nearMotor=(p:Pose)=>phase!=='idle'&&(preview||Math.hypot(p.x-gate.x,p.z-gate.z)<23)
  return { update, action, reset, sync, nearMotor, busy:()=>phase!=='idle' }
}
