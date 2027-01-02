import type { Action, Frame, Pose, Services } from '../../shared/contract.ts'
import type { Passage, Rift } from '../../shared/world.ts'
import { WALKER, type XZ } from '../../shared/space.ts'
import { shelter } from '../gameplay/cover.ts'
import { at, dist, initial } from '../gameplay/state.ts'
import { pursuit, type Patrol } from '../gameplay/pursuit.ts'
import { byId, chases, hides, roomAt, rooms } from './plan.ts'
import { programme } from './show.ts'
import type { upperSite } from './solids.ts'

// Two pairs of downlights share each longitudinal circuit. For the L
// approach the supply follows the last three gallery bays round the bend.
const house:XZ[]=[-4.8,0,4.8].flatMap(x=>[[x,-12.4],[x,-19.6]] as XZ[])
const east:XZ[]=[[10.8,5.4],[15.6,5.4],[19.2,5.4],[19.2,1.8],[19.2,-1.8],[19.2,-5.4]]
export function upperGame(ctx:Services,map:ReturnType<typeof upperSite>,set:typeof map.set) {
  const state=initial(), context={ctx,map,state}
  const {flags,areas:{mall}}=ctx.save
  const cover=shelter(context,hides)
  const reel=programme(ctx,map)
  const {gate}=reel
  const approach=1.6
  let eye:number=WALKER.eye, upEast=false, landingOnly=false, houseTripped=false
  const inHouse=(p:Pose)=>roomAt(p.x,p.z)?.id==='film'
  const atStudioMark=(p:Pose)=>dist(at(p),chases[2].start)<=approach || reel.atReader(p)
  let wasInHouse=false,wasAtStudioMark=false
  const patrol:Patrol={
    floor:'M2',key:'chase.upper.',chases,rooms,height:map.height,
    trigger(i,p){
      // The third bell is the story cue. A runner can get down L before
      // the tail leader, in which case mall.projection is still unset.
      if(!flags.film || gate.time>=0)return false
      // A single sprint tick may put the feet beyond the door even
      // when the operator watched the last frame from inside the hall.
      if(i===0)return wasInHouse || inHouse(p)
      // Do not chain an ambush onto a successful retreat down L.
      if(i===1)return upEast && dist(at(p),chases[i].start)<=approach
      // Allow the same departure from either edge of the reader, even
      // when the first step after the print has parked clears the mark.
      return !!mall.portrait && !gate.sample && (wasAtStudioMark || atStudioMark(p))
    },
    bank(i){
      houseTripped=false
      landingOnly=i===1 && upEast
      if(i>0)return {feed:east,h:byId.promenade.h-.12,wake:i===2?2.16:1.88}
      return {feed:house,h:byId.film.h-.08,wake:1.88,relay(n){
        if(n===house.length)houseTripped=true
        // The soundtrack skips a step from one screen speaker to the
        // other. Actual footfalls continue to come from the west lobby.
        if(n===1 || n===4)ctx.emit({sound:'heavy',gain:.91,at:[n===1?-6.28:6.28,1.08,-21.89]})
      }}
    },
    // With the screen as the last audible signal the pursuer has time
    // to pass the ticket windows and negotiate both turns of the trap.
    searchTime:i=>i===0?16.7:9.8
  }
  const resetCover=()=>{cover.reset();set(0)}
  const hunt=pursuit(context,cover,resetCover,patrol)
  function action(p:Pose):Action|undefined {
    if(p.floor!=='M2'||state.phase==='caught')return
    const hide=cover.action(p)
    if(state.cover)return hide
    const projector=reel.action(p,!!hide)
    if(!projector)return hide
    // A second press while still aiming at the proof must neither
    // rewind the moving carrier nor drop the camera under the table.
    if(gate.sample>0)return
    if(!flags.film || state.phase==='idle')return projector
    if(roomAt(p.x,p.z)?.id!=='film')return projector
    return {label:projector.label,run(){
      projector.run()
      hunt.lure([gate.lens, -9.94])
    }}
  }
  function update(f:Frame) {
    if(!f.active||f.dt<=0){if(state.cover)f.eye=eye;return}
    f.eye=WALKER.eye
    state.loss=state.blackout=0
    cover.update(f)
    set(0,state.cabinet,state.angle)
    reel.advance(f)
    hunt.update(f)
    wasInHouse=inHouse(f.pose)
    wasAtStudioMark=!!mall.portrait && atStudioMark(f.pose)
    // Also remember the approach which armed the retry on the east stairs.
    if(upEast && state.phase==='idle' && !mall['chase.upper.1'])mall.eastRetry=1
    if(mall.eastRetry && mall['chase.upper.1'])delete mall.eastRetry
    // L opens directly into its trigger. Turning round on the threshold
    // must not spend the encounter while the pursuer is behind the bend.
    // Once in the gallery or spotted, either staircase is a valid escape.
    if(landingOnly && state.hunter.visible && (state.phase==='hunt' || state.phase==='retreat' ||
        dist(at(f.pose),chases[1].start)>approach))landingOnly=false
    reel.hold(f.dt,houseTripped && state.phase!=='idle')
    eye=f.eye
  }
  function leave() {
    if(!landingOnly && state.phase!=='idle' && state.phase!=='caught')hunt.escape(0)
    else hunt.reset()
    state.loss=state.blackout=0
    resetCover()
    reel.leave()
    eye=WALKER.eye
    upEast=landingOnly=houseTripped=wasInHouse=wasAtStudioMark=false
    delete mall.eastRetry
  }
  function entered(via?:Passage|Rift) {
    if(via==='K')flags.view=1
    wasInHouse=inHouse(ctx.save.pose)
    wasAtStudioMark=!!mall.portrait && atStudioMark(ctx.save.pose)
    upEast=!!flags.film && (via==='L' || (!via && mall.eastRetry===1))
    hunt.reset(via?0:'resume')
    // Crossing, even with only a few pixels of stick travel, is the
    // trigger. Do not permit a save between arrival and the warning:
    // a restored position alone cannot tell ascent from descent.
    if(via==='L' && upEast && !mall['chase.upper.1'] && patrol.trigger(1,ctx.save.pose))hunt.startChase(1)
  }
  return {action,update,leave,entered,state,gate,startChase:hunt.startChase,
    locked:()=>!!state.cover || state.phase==='caught',
    // The raised carrier delays the bridal studio encounter. A checkpoint
    // stores the clue but not the motion, so wait for the carrier to park.
    canSave:()=>!state.cover && state.phase==='idle' && gate.time<0 && !gate.sample}
}
