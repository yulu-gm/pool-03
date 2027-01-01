import type { Frame, Pose } from '../../shared/contract.ts'
import { WALKER, type XZ } from '../../shared/space.ts'
import { chases, rooms } from '../plan.ts'
import { rows } from '../circuits.ts'
import { facing as face, steer } from './steer.ts'
import { at, dist, smooth, type Context } from './state.ts'

type Signal = { t:number; point:XZ; run:boolean }
// The M1 studies are not the mission in M−1. Keep the large effigy on
// the plate track, and steer the smaller pursuer using the M1 shop tests.
export function pursuit({ctx,map,state}:Context, entrance:()=>XZ|undefined, release:()=>void) {
  const who=state.hunter, nav=map.nav
  let trial=0, t=0, next=0, quiet=0, cooling=0, contact=0, stride=0
  let lastSeen=0, lastStep=0, inspect=0, lureUntil=0, wake=0
  const driver=steer(who,map,rooms)
  let goal:XZ=[0,0], memory:XZ=[0,0], heading=0
  const steps:Signal[]=[]
  let resume:Pose, sweep=false, inspecting=false
  const strip=state.circuit
  let sequence:number[]=[],relay=0

  // A run of individual contactors trips from behind the next corner.
  // The inverters on the emergency fittings stay on. Briefly lose the
  // whole feed only at the instant the figure crosses the threshold.
  function feeders(cut:number) {
    const first=.29, interval=(wake-first-.28)/Math.max(1,sequence.length-1)
    while(relay<sequence.length && t>=first+relay*interval) {
      const x=sequence[relay++]
      strip.low=Math.min(x,sequence[0])
      strip.high=Math.max(x,sequence[0])
      ctx.emit({sound:'switch',at:[x,4.69,strip.z],gain:.39})
    }
    strip.drop=relay ? 1-smooth(-.02,.152,cut) : 0
  }

  function reset() {
    who.visible=false
    who.speed=who.distance=0
    state.phase='idle'
    state.pressure=0
    state.witnessed=false
    quiet=contact=inspect=lastStep=lastSeen=next=stride=lureUntil=t=0
    driver.reset()
    relay=strip.drop=0
    steps.length=0
    sweep=inspecting=false
  }
  const point=()=>at(who)
  function startChase(index=0) {
    const p=ctx.save.pose, q=chases[index]
    if(!q || state.cover || state.phase!=='idle' || p.floor!=='M1' || Math.abs(p.y)>.015)return false
    if(!nav.clear(q.hunter,q.hunter) || dist(at(p),q.hunter)<3)return false
    reset()
    trial=index
    state.phase='warning'
    resume={...p}
    who.x=q.hunter[0]
    who.z=q.hunter[1]
    goal=memory=at(p)
    who.yaw=heading=face(q.hunter,goal)
    // The shorter north-street head start needs an audible warning too.
    wake=trial===1?1.46:1.92
    const row=trial===1?rows.north:rows.prom
    strip.z=row.z
    sequence=trial===1?row.x.slice(0,4):row.x.slice(-6).reverse()
    ctx.emit({sound:'heavy',at:[who.x,.08,who.z],gain:.58})
    return true
  }
  function lure(dest:XZ) {
    if(!['hunt','search','lured','warning'].includes(state.phase))return false
    if(t<lureUntil || !nav.clear(dest,dest))return false
    goal=dest
    lureUntil=t+6.8
    next=quiet=inspect=0
    inspecting=state.witnessed=false
    steps.length=0
    return true
  }
  function catchUp() {
    state.phase='caught'
    contact=t
    who.speed=0
    ctx.emit({sound:'caught',at:[who.x,1.65,who.z]})
  }
  function recover(f:Frame) {
    const d=t-contact
    state.blackout=Math.max(state.blackout,smooth(.08,.35,d)*(1-smooth(.81,1.56,d)))
    if(d>=.4 && who.visible) {
      release()
      who.visible=false
      Object.assign(f.pose,resume)
      f.eye=WALKER.eye
      ctx.message(inspecting?'它看见我躲进去了。':'刚才那段磁带又转了回来。',2.6)
    }
    if(d>=1.56) {
      reset()
      cooling=7
    }
  }
  function retreat() {
    state.phase='retreat'
    quiet=next=0
    goal=chases[trial].hunter
    state.witnessed=false
    steps.length=0
  }
  function escaped() {
    ctx.save.areas.mall['chase.'+trial]=1
    reset()
    cooling=4
  }
  // Only emit sound at actual footfalls. A radius test attenuates movement
  // behind shelves, and an older sample can never supersede a newer sighting.
  function receive(f:Frame,p:XZ,clear:boolean,visible:boolean,d:number) {
    if(state.cover || Math.abs(f.pose.y)>.12)steps.length=0
    else if(f.speed>.66 && (t-lastStep)*f.speed>.78) {
      lastStep=t
      const run=f.speed>2.9
      if(d<(run?23:8)*(clear?1:.72))steps.push({point:p,t,run})
    }
    let sample:XZ|undefined
    while(steps.length && t-steps[0].t>=(steps[0].run?.76:.95)) {
      const foot=steps.shift()!
      if(foot.t>lastSeen)sample=foot.point
    }
    if(visible) {
      sample=p
      lastSeen=t
    }
    if(!sample)return
    if(dist(memory,sample)>.025)heading=face(memory,sample)
    goal=memory=sample
    quiet=0
    sweep=false
  }
  // Walk past the last signal in its old direction. No player query is
  // used to choose a search turn or a hiding-place exit.
  function investigate() {
    sweep=true
    for(const length of [5,2.8])for(const angle of [0,.79,-.79,1.57,-1.57,Math.PI]) {
      const yaw=heading+angle
      const end:XZ=[who.x+Math.sin(yaw)*length,who.z+Math.cos(yaw)*length]
      if(nav.clear(point(),end)) {
        goal=end
        next=0
        return
      }
    }
  }
  function follow(dt:number,speed:number) {
    if(t>=next) {
      driver.plan(goal,state.slide>.22)
      next=t+(state.phase==='hunt'?.28:state.phase==='search'?.62:.91)
    }
    if(driver.move(dt,speed) && dist(point(),goal)>.62)next=Math.min(next,t+.06)
    if(who.distance>stride+.81) {
      stride=who.distance
      ctx.emit({sound:'heavy',at:[who.x,.11,who.z]})
    }
  }
  function update(f:Frame) {
    const p=at(f.pose),dt=f.dt
    if(state.phase==='idle') {
      cooling=Math.max(0,cooling-dt)
      if(cooling || state.cover || f.speed<.3 || Math.abs(f.pose.y)>.015)return
      for(const [i,q] of chases.entries()) {
        if(i===2 && (!ctx.save.flags.film || ctx.save.flags.call))continue
        if(!ctx.save.areas.mall['chase.'+i] && dist(p,q.start)<1.6 && startChase(i))break
      }
      return
    }
    t+=dt
    if(state.phase==='caught'){recover(f);return}
    const d=dist(p,point())
    if(state.phase==='warning') {
      const cut=t-wake
      if(t>=.62 && t-dt<.62)ctx.emit({sound:'heavy',at:[who.x,.11,who.z]})
      feeders(cut)
      const sag=.11*smooth(.54,.7,t)+.87*smooth(-.24,-.02,cut)
      state.loss=Math.max(state.loss,sag*(1-smooth(.025,.198,cut)))
      state.blackout=Math.max(state.blackout,smooth(-.15,-.04,cut)*(1-smooth(.04,.22,cut)))
      if(cut<0)return
      if(!who.visible && (d<2.5 || !nav.clear(point(),point()))) {
        // A runner may already be at the announced opening. Never create
        // a body inside them. Move the entrance behind the next bend.
        const alt=chases.find(q=>dist(q.hunter,p)>5 && !nav.visible(q.hunter,p) && nav.clear(q.hunter,q.hunter))
        if(!alt){escaped();return}
        who.x=alt.hunter[0]
        who.z=alt.hunter[1]
        who.yaw=face(alt.hunter,p)
      }
      who.visible=true
      // The north corner starts only 5.75 m from the operator. Let the
      // lit silhouette stay in sight before its first moving footfall.
      if(cut<(trial===1?.81:.23))return
      state.phase='hunt'
    }
    const clear=nav.visible(point(),p)
    const exposed=clear && Math.abs(f.pose.y)<.14 && !state.hidden
    const visible=exposed && d<32 && (d<2.5 || Math.cos(who.yaw-face(point(),p))>-.05)
    quiet+=dt
    state.pressure=Math.max(0,1-d/20)*(exposed?1:.65)
    if(state.phase==='retreat') {
      // Halt if the retreat would walk straight through the operator.
      // Let the power cut take the figure away instead.
      if(exposed && d<1.16) {
        who.speed=0
        quiet=Math.max(quiet,6)
      } else follow(dt,2.55)
      if(!clear && quiet>1.1 || d>27 && quiet>2){escaped();return}
      // If the operator follows it all the way back down an open aisle,
      // hide the cut during a short power interruption.
      if(quiet>6) {
        state.loss=1
        state.blackout=smooth(6,6.18,quiet)*(1-smooth(6.31,6.52,quiet))
        if(quiet>6.23)who.visible=false
        if(quiet>6.52)escaped()
      }
      return
    }
    const front=entrance()
    if(t<lureUntil) {
      state.phase='lured'
      quiet=0
    } else {
      if(!front)inspecting=false
      if(front && visible && d<17)state.witnessed=true
      if(front && state.witnessed && state.hidden) {
        if(!inspecting)next=0
        inspecting=true
        goal=front
        state.phase='search'
        if(dist(point(),front)<.55 && nav.clear(point(),front)) {
          if(inspect===0)ctx.emit({sound:state.cabinet?'locker':'cloth',at:[front[0],.8,front[1]]})
          inspect+=dt
          if(inspect>.48){catchUp();return}
        } else inspect=0
      } else {
        inspect=0
        inspecting=false
        receive(f,p,clear,visible,d)
        state.phase=visible?'hunt':'search'
        if(!visible && !sweep && dist(point(),goal)<.63)investigate()
      }
    }
    // Physical reach matters as well as vision. Glass can reveal a player
    // but the hunter must still get to the same side of it.
    const contactNow=()=>exposed && dist(point(),p)<.76 && map.ground.sight(point(),p,.52,true) &&
      map.ground.sight(point(),p,1.35,true)
    if(contactNow()){catchUp();return}
    if(!inspecting && (quiet>8.6 || (d>1.25 && dist(p,chases[trial].dest)<1.48 && Math.abs(f.pose.y)<.15))) {
      retreat()
      return
    }
    follow(dt,state.phase==='hunt'?3.6:state.phase==='lured'?3.4:2.89)
    if(contactNow())catchUp()
  }
  return { startChase, update, lure, reset }
}
