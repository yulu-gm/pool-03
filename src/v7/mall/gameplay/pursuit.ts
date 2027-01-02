import type { Frame, Pose } from '../../shared/contract.ts'
import { WALKER, type XZ } from '../../shared/space.ts'
import { chases as firstTrials, rooms as firstRooms } from '../plan.ts'
import { rows } from '../circuits.ts'
import type { shelter } from './cover.ts'
import { facing as face, steer } from './steer.ts'
import { at, dist, smooth, type Context } from './state.ts'

type Signal = { t:number; point:XZ; run:boolean }
export type Patrol={
  floor:'M1'|'M2'; rooms:typeof firstRooms; chases:typeof firstTrials; key:string
  height:(x:number,z:number)=>number
  trigger:(i:number,p:Pose)=>boolean
  bank:(i:number)=>{feed:XZ[]; h:number; wake:number; relay?: (i:number)=>void}
  searchTime:(i:number)=>number
}
// Keep trigger volumes, power circuits and progress local to the plate.
// Arrival, detection, body sweeps and pursuit memory are shared.
function first({ctx}:Context):Patrol {
  return {floor:'M1',chases:firstTrials,rooms:firstRooms,key:'chase.',height:()=>0,
    trigger:(i,p)=>(i!==2 || !!ctx.save.flags.film && !ctx.save.flags.call) &&
      dist(at(p),firstTrials[i].start)<1.6,
    bank(i){
      const row=i===1?rows.north:rows.prom
      const x=i===1?row.x.slice(0,4):row.x.slice(-6).reverse()
      return {feed:x.map(u=>[u,row.z]),h:4.69,wake:i===1?1.46:1.92}
    },
    searchTime:()=>8.6}
}
export function pursuit(context:Context, cover:Pick<ReturnType<typeof shelter>,'entrance'|'clearance'>, release:()=>void,
    patrol:Patrol=first(context)) {
  const {ctx,map,state}=context
  const {chases,rooms,height,key}=patrol
  const mall=ctx.save.areas.mall, graceKey=patrol.floor==='M2'?'upperGraceMs':'courtGraceMs'
  const onFloor=(p:Pose,tolerance:number)=>Math.abs(p.y-height(p.x,p.z))<=tolerance
  const who=state.hunter, nav=map.nav
  let trial=0, t=0, next=0, quiet=0, cooling=0, contact=0, stride=0
  let lastSeen=0, lastStep=0, inspect=0, lureUntil=0, wake=0
  const driver=steer(who,map,rooms)
  let goal:XZ=[0,0], memory:XZ=[0,0], heading=0
  const steps:Signal[]=[]
  let resume:Pose, sweep=false, inspecting=false
  const strip=state.circuit
  let bank:ReturnType<Patrol['bank']>,relay=0

  // A run of individual contactors trips from behind the next corner.
  // The inverters on the emergency fittings stay on. Briefly lose the
  // whole feed only at the instant the figure crosses the threshold.
  function feeders(cut:number) {
    const sequence=bank.feed
    const first=.29, interval=(wake-first-.28)/Math.max(1,sequence.length-1)
    while(relay<sequence.length && t>=first+relay*interval) {
      const [x,z]=sequence[relay++]
      strip.low=Math.min(x,sequence[0][0])
      strip.high=Math.max(x,sequence[0][0])
      strip.z=z
      ctx.emit({sound:'switch',at:[x,bank.h,z],gain:.39})
      bank.relay?.(relay)
    }
    strip.drop=relay ? 1-smooth(-.02,.152,cut) : 0
  }

  function cooldown(seconds:number){
    cooling=Math.max(0,seconds)
    if(cooling>0)mall[graceKey]=Math.ceil(cooling*1000)
    else if(graceKey in mall)delete mall[graceKey]
  }
  function reset(grace:number|'resume'=0) {
    // A safe checkpoint after capture carries the remaining time, not
    // the live actor. Walking out ends that visit, even on a cached floor.
    cooldown(grace==='resume'?Math.min(7000,mall[graceKey]??0)/1000:grace)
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
    if(!q || state.cover || state.phase!=='idle' || p.floor!==patrol.floor || !onFloor(p,.015))return false
    if(!nav.clear(q.hunter,q.hunter) || dist(at(p),q.hunter)<3)return false
    reset()
    trial=index
    state.phase='warning'
    resume={...p}
    who.x=q.hunter[0]
    who.z=q.hunter[1]
    goal=memory=at(p)
    who.yaw=heading=face(q.hunter,goal)
    bank=patrol.bank(trial)
    wake=bank.wake
    strip.z=bank.feed[0][1]
    ctx.emit({sound:'heavy',at:[who.x,height(who.x,who.z)+.08,who.z],gain:.58})
    return true
  }
  function lure(dest:XZ) {
    if(!['hunt','search','lured','warning'].includes(state.phase))return false
    if(t<lureUntil || !nav.clear(dest,dest))return false
    goal=dest
    lureUntil=t+6.8
    next=quiet=inspect=0
    inspecting=sweep=state.witnessed=false
    steps.length=0
    return true
  }
  function catchUp() {
    state.phase='caught'
    contact=t
    who.speed=0
    ctx.emit({sound:'caught',at:[who.x,height(who.x,who.z)+1.65,who.z]})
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
      reset(7)
    }
  }
  function retreat() {
    state.phase='retreat'
    quiet=next=0
    goal=chases[trial].hunter
    state.witnessed=false
    steps.length=0
  }
  function escaped(grace=4) {
    ctx.save.areas.mall[key+trial]=1
    reset(grace)
  }
  // Only emit sound at actual footfalls. A radius test attenuates movement
  // behind shelves, and an older sample can never supersede a newer sighting.
  function receive(f:Frame,p:XZ,clear:boolean,visible:boolean,d:number) {
    if(state.cover || !onFloor(f.pose,.12))steps.length=0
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
    const relative=[0,.79,-.79,1.57,-1.57,Math.PI].map(angle=>heading+angle)
    // From a narrow landing none of the memory-relative headings may
    // fit. Search along the actual row before stopping at the projector.
    const along=[0,Math.PI/2,-Math.PI/2,Math.PI]
    for(const length of [5,2.8,1.45])for(const yaw of length===5?relative:[...relative,...along]) {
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
    if(state.cabinet)speed=Math.min(speed,cover.clearance()/Math.max(.10,dt))
    if(driver.move(dt,speed) && dist(point(),goal)>.62)next=Math.min(next,t+.06)
    // On the rake the first 5.5% of the 1.62 m cycle is flight. Keep
    // the heel cue on the distance grid even at an 80 ms frame time.
    const rake=patrol.floor==='M2'
    if(rake?who.distance>=stride+.81+.09:who.distance>stride+.81) {
      stride=rake?stride+.81:who.distance
      ctx.emit({sound:'heavy',at:[who.x,height(who.x,who.z)+.11,who.z]})
    }
  }
  function update(f:Frame) {
    const p=at(f.pose),dt=f.dt
    if(state.phase==='idle') {
      if(cooling>0)cooldown(cooling-dt)
      // M2 trips as soon as the operator starts to leave after a print.
      // A short touch drag moves more slowly than the street threshold.
      if(cooling || state.cover || f.speed<(patrol.floor==='M2'?.001:.3) || !onFloor(f.pose,.015))return
      for(let i=0;i<chases.length;i++) {
        if(!ctx.save.areas.mall[key+i] && patrol.trigger(i,f.pose) && startChase(i))break
      }
      return
    }
    t+=dt
    if(state.phase==='caught'){recover(f);return}
    const d=dist(p,point())
    if(state.phase==='warning') {
      const cut=t-wake
      if(t>=.62 && t-dt<.62)ctx.emit({sound:'heavy',at:[who.x,height(who.x,who.z)+.11,who.z]})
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
    const clear=map.ground.sight(point(),p,height(who.x,who.z)+1.58,false,f.pose.y+Math.min(f.eye,1.58))
    const exposed=clear && onFloor(f.pose,.14) && !state.hidden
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
    const front=cover.entrance()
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
    const contactNow=()=>{
      if(!exposed || dist(point(),p)>=.76)return false
      const y=height(who.x,who.z)
      // Sweep the full span from knees to chest. A queue rope can
      // fall between two infinitely thin eye and waist rays.
      return Math.abs(y-f.pose.y)<.49 && map.ground.sight(point(),p,y+.91,true,f.pose.y+.91,.515)
    }
    if(contactNow()){catchUp();return}
    if(!inspecting && (quiet>patrol.searchTime(trial) || (d>1.25 && dist(p,chases[trial].dest)<1.48 && onFloor(f.pose,.15)))) {
      retreat()
      return
    }
    follow(dt,state.phase==='hunt'?3.6:state.phase==='lured'?3.4:2.89)
    if(contactNow())catchUp()
  }
  return { startChase, update, lure, reset, escape:escaped, trial:()=>trial }
}
