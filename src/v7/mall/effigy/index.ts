import { Group } from 'three'
import type { XYZ } from '../../shared/space'
import { type Joinery,k } from '../../../galleria/kit'
import { type State } from '../gameplay/state'
import { gate } from '../concourse/cargo'
import { both } from '../concourse/hardware'
import { mask } from './carving'
import { footing } from './footing'
import { cartFrame, effigyCoat } from './float'
import { smock, sleeve, wrist, thigh, shin, shoe, tunic, drape } from './runner'

type Part=(tag:string,draw:(g:Joinery)=>void)=>Group
const limit=(t:number,a=0,b=1)=>Math.min(b,Math.max(a,t))
const smooth=(t:number)=>{const x=limit(t);return x*x*(3-2*x)}
const leg=(node:Group,y:number,z:number,down:number,forward:number,side=0)=>{
  node.position.y=y
  node.position.z=z
  node.rotation.set(Math.atan2(-forward,Math.hypot(down,side)),0,Math.atan2(side,down),'ZXY')
  node.scale.y=Math.hypot(down,forward,side)/.49
}

// This rig only owns part transforms. Materials, the actor's contact
// attenuation and the volume probes belong to the same renderer as M1.
export async function figures(root:Group,part:Part,yieldFrame:()=>Promise<void>) {
  const trolley=part('effigy:chassis',cartFrame)
  const robe=part('effigy:robe',effigyCoat)
  await yieldFrame()
  const head=part('effigy:head',g=>mask(g,true))
  trolley.add(robe)
  robe.add(head)
  head.position.set(-.034,3.023,.085)
  const relay=part('freight:live',g=>{
    for(const s of both)for(const t of both) {
      const x=gate.x-.116+t*.35
      const z=gate.z+s*.804
      g.rod([x+.066*t,3.106,z],[x+.068*t,3.106,z],.057,0xff9f37,k.backup,12,.054,true)
    }
    // Three inset amber windows per terminal. The buried copper feed
    // between the pressure plate and the receiver is entirely passive.
    for(const s of both)for(const j of [4,5,6]){
      const x=gate.padX+s*1.051, z=gate.padZ-.628+j*.114
      g.flat(x-.009,x+.009,z-.037,z+.037,.0368,0xff983b,k.backup)
    }
  })
  await yieldFrame()
  trolley.visible=relay.visible=false
  const actor=await floorwalker(root,part,yieldFrame)
  function update(state:State,time:number,dt:number) {
    const {cart,weight}=state
    trolley.visible=cart.visible
    relay.visible=state.slide>.02
    if(cart.visible) {
      const front=.048*smooth((cart.z+.385-7.31)/.197),rear=.048*smooth((cart.z-.385-7.31)/.197)
      trolley.position.set(cart.x,(front+rear)/2,cart.z)
      trolley.rotation.x=-Math.atan((front-rear)/.77)
      robe.rotation.z=.0023*Math.sin(cart.distance*8.3)
      head.rotation.set(-.143+.127*smooth((weight-.66)/.33),-.239-.28*smooth((weight-.735)/.25),
        .135+.012*Math.sin(1.38*time),'YXZ')
    }
    actor.update(state,time,dt)
  }
  return {update,soles:actor.soles}
}

// The projection floor has its own set of stairs but no goods trolley.
// On the stepped rake, place each shoe on its own sampled tread.
export async function floorwalker(root:Group,part:Part,yieldFrame:()=>Promise<void>,
    height?:(x:number,z:number)=>number) {
  const runner=new Group()
  runner.name='floorwalker'
  root.add(runner)
  const coat=part('runner:coat',smock)
  const face=part('runner:face',g=>mask(g,false))
  const waist=part('runner:tunic',tunic),fold=drape(waist)
  face.scale.set(.307,.394,.345)
  runner.add(coat,waist)
  coat.add(face)
  face.position.set(0,.749,.098)
  await yieldFrame()
  const legs=both.map(s=>{
    const upper=part('runner:hip'+s,thigh),lower=part('runner:calf'+s,shin),foot=part('runner:sole'+s,shoe)
    const arm=part('runner:sleeve'+s,g=>sleeve(g,s)),hand=part('runner:hand'+s,g=>wrist(g,s))
    arm.position.set(s*.204,.446,.005)
    arm.add(hand)
    hand.position.y=-.35
    runner.add(upper,lower,foot)
    coat.add(arm)
    upper.position.x=lower.position.x=foot.position.x=s*.098
    return {s,upper,lower,foot,arm,hand}
  })
  runner.visible=false
  const soles:[XYZ,XYZ]=[[0,0,0],[0,0,0]]
  const step=height&&footing(height)
  let activity=0,watching=0,base=NaN,previous=NaN
  function update(state:State,time:number,dt:number) {
    const {hunter}=state
    runner.visible=hunter.visible
    if(!runner.visible){activity=0;watching=0;base=previous=NaN;return}
    const elevation=height?.(hunter.x,hunter.z)??0
    runner.position.set(hunter.x,elevation,hunter.z)
    runner.rotation.y=hunter.yaw
    activity+=(limit(hunter.speed/2.4)-activity)*(1-Math.exp(-dt*18))
    watching+=((state.phase==='search'?1:0)-watching)*(1-Math.exp(-dt*4))
    // One full cycle per 1.62 m. During stance the sole cancels root
    // velocity. A two-link solve raises only the free foot over the tiles.
    const distance=hunter.distance/1.62,phase=distance*Math.PI*2
    const bob=(.5-.5*Math.cos(phase*2))*activity
    const c=Math.cos(hunter.yaw),u=Math.sin(hunter.yaw)
    // The root stays on the exact occupied step for navigation and the
    // actor's support probe. Anticipate the drop farther ahead when
    // descending so the knee can extend without snapping the pelvis.
    const level=height?.(hunter.x+.247*u,hunter.z+.247*c)??elevation
    const ahead=height?.(hunter.x+.68*u,hunter.z+.68*c)??elevation
    const support=elevation+activity*(.5*limit(level-elevation,-.15,.15)+.76*limit(ahead-elevation,-.15,0))
    base=Number.isFinite(base)?base+(support-base)*(1-Math.exp(-dt*18)):elevation
    let hip=.992-.085*activity+.057*bob+base-elevation
    for(const {s,foot} of legs){
      const wave=(distance+(s>0?0:.5))%1
      if(step){
        step(foot,hunter,elevation,wave,activity,dt,previous,s*.098)
        // A bent knee may straighten on the last part of a push. Lower
        // the pelvis rather than lengthening the two 490 mm bones.
        hip=Math.min(hip,foot.position.y+Math.sqrt(.98*.98-foot.position.z**2-(foot.position.x-.098*s)**2))
      }else{
        const t=limit((wave-.5)*2)
        const lift=Math.sin(t*Math.PI)*activity
        foot.position.set(.098*s,.08+.219*lift,.81*(wave<.5?.5-wave*2:smooth(t)-.5)*activity)
        foot.rotation.x=.53*Math.cos(t*Math.PI)*lift
      }
    }
    if(step&&Number.isFinite(previous))hip=Math.min(hip,previous+waist.position.y-elevation+dt*2.3)
    previous=elevation
    waist.position.y=hip
    coat.position.set(.008*Math.sin(phase)*activity,hip,0)
    // The arm opposite the planted heel leads. Let the shoulders twist
    // above the fixed waistband while the mask holds its line of sight.
    const twist=.159*activity*Math.cos(phase-.11)
    coat.rotation.set(.046+.154*activity+.007*Math.sin(time*4.8),twist,
      -.031*Math.sin(phase)*activity,'YXZ')
    face.rotation.set(-.1-.146*activity+.031*Math.sin(time*2.68),-.92*twist+
      .57*watching*Math.sin(3.88*time),-.132+Math.sin(time*1.7)*.024,'YXZ')
    let left=0, right=0
    for(const {s,upper,lower,foot,arm,hand} of legs) {
      const {x,z,y:ankle}=foot.position,side=(x-.098*s)*.5
      const down=hip-ankle, length=Math.hypot(down,z)
      const knee=Math.sqrt(Math.max(0,.465*.465-.25*length*length-side*side))/length
      const drop=.5*down-z*knee, forward=.5*z+down*knee
      // At a high step the thigh can go horizontal. Fabric can fold
      // over a knee but cannot follow an unbounded tangent.
      const foldAngle=step?limit(forward/Math.max(.2,drop),-1.25,1.48):forward/drop
      if(s<0)left=foldAngle
      else right=foldAngle
      lower.position.x=s*.098+side
      leg(upper,hip,0,drop,forward,side)
      leg(lower,hip-drop,forward,down-drop,z-forward,side)
      const sole=soles[s>0?1:0]
      const ca=step?Math.cos(foot.rotation.x):1,sa=step?Math.sin(foot.rotation.x):0
      const centre=z+.058*ca-.08*sa
      sole[0]=hunter.x+x*c+centre*u
      sole[2]=hunter.z-x*u+centre*c
      sole[1]=elevation+ankle-.08*ca-.058*sa
      const swing=s*activity*Math.cos(phase-.16)
      arm.rotation.set(.128+.582*swing,.018*s,s*(.083+.062*activity))
      // Bend at the elbow on the forward stroke. The inside of each
      // wrist turns towards the chest, then rolls out on the return.
      hand.rotation.set(-.305-.668*activity+.192*swing-.07*activity*s*Math.sin(phase),
        -s*(.107+.126*activity-.11*swing),-.055*s*activity,'YXZ')
    }
    fold(left,right)
  }
  return {update,soles}
}
