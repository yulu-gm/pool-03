import type { Action, Frame, Pose, Services } from '../../shared/contract.ts'
import { Timeline } from '../../shared/timeline.ts'
import { WALKER, type XYZ } from '../../shared/space.ts'
import { riftTo, type Passage, type Rift } from '../../shared/world.ts'
import { westBell } from '../plan.ts'
import { shelter } from './cover.ts'
import { freight } from './freight.ts'
import { pursuit } from './pursuit.ts'
import { at, faces, initial, smooth, type Site } from './state.ts'

export type { State } from './state.ts'

const phone:XYZ=[westBell[0],1.5,westBell[2]]
const callSeconds=2.92
const enlarger:XYZ=[-26.071,1.53,-19.061]
const record:XYZ=[-1.976,1.025,-15.72]

export function gameplay(ctx:Services,map:Site,poseDoors:Site['set']) {
  const state=initial(), context={ctx,map,state}
  const cover=shelter(context), cargo=freight(context)
  const resetPhysical=()=>{cover.reset();cargo.reset();sync()}
  const pursuitAI=pursuit(context,cover,resetPhysical)
  const {flags,areas:{mall}}=ctx.save
  const beat=new Timeline()
  let ring=0, reading=0, eye:number=WALKER.eye
  let exposure=-10, motor=-10, pickedUp=-10, vibrating=-10
  let returning=0
  function sound(sound:string,at:XYZ,delay=0,stereo?:number) {
    const cue={sound,at,stereo}
    if(!delay)ctx.emit(cue)
    else beat.after(delay,()=>ctx.emit(cue))
  }
  function recording(source:XYZ,device:'headphones'|'speaker'|'receiver') {
    const headphones=device==='headphones'
    sound('knock',source,.46,headphones?.93:undefined)
    sound('knock',source,.72,headphones?.93:undefined)
    sound('scrape',source,1.15,headphones?-.93:undefined)
    reading=beat.now+(device==='receiver'?callSeconds:1.64)
  }
  function devices(f:Frame){
    const clock=beat.now
    const age=clock-exposure
    const elapsed=age>=1.05?age-1.05:age>=.41?age-.41:age
    state.printsFlash=1-smooth(.025,.16,elapsed)
    const drive=clock<motor
    state.discSpin+=(+drive-state.discSpin)*(1-Math.exp(-(drive?7.4:2.8)*f.dt))
    if(!drive&&state.discSpin<.001)state.discSpin=0
    if(mall.listen && !state.clockStopped && clock>=reading)state.clockStopped=true
    const shake=clock-vibrating
    state.rattle=Math.sin(shake*129)*(1-smooth(.62,.93,shake))
    // Put the instrument down early if the operator backs away.
    const lift=clock-pickedUp
    if(lift<2.86 && !returning && (Math.hypot(f.pose.x-phone[0],f.pose.z-phone[2])>1.93 ||
      !faces(f.pose,phone[0],phone[2],.13) || state.phase==='caught'))returning=clock
    const down=returning?Math.min(2.38,returning-pickedUp):2.38
    state.receiver=smooth(0,.45,lift)*(1-smooth(down,down+.48,lift))
    if(state.phase==='caught')state.dial=-1
    if(state.dial>=0) {
      state.dial+=f.dt
      if(state.dial>=.462) {
        state.dial=-1
        ctx.rift('redial')
      }
    }
  }
  function action(p:Pose):Action | undefined {
    const clock=beat.now
    if(p.floor!=='M1' || state.phase==='caught')return
    const hide=cover.action(p)
    if(state.cover || hide)return hide
    if(Math.abs(p.y)>.02 || clock<reading)return
    // Test the reachable face of each cabinet rather than asking a ray
    // to penetrate the appliance itself. The booth has no rear controls.
    const reach=([x,,z]:XYZ,u:number,v:number)=>
      Math.hypot(p.x-x,p.z-z)<1.85 && faces(p,x,z) && map.ground.sight(at(p),[u,v],1.48,true)
    if(p.z>-4.62 && reach(phone,phone[0],-4.595)) {
      if(riftTo('redial','M1','phone',flags))return {label:'回拨 041',run(){
        sound('dial',phone)
        state.dial=0
        reading=clock+.5
      }}
      if(flags.film && flags.roller!==1)return {label:flags.call?'重听西门来电':'接起断线的电话',run(){
        sound('pickup',phone)
        pickedUp=clock
        vibrating=-10
        returning=0
        recording(phone,'receiver')
        flags.call=1
        ctx.message('7 月 16 日 23:10:32。两声急敲，一声长刮。'+
          (flags.night && !flags.power?'「请回拨分机。」':''),4.7)
        if(flags.night && !flags.power)ctx.prefetch('L0')
      }}
      return {label:'查看维修单存根',run(){
        sound('cloth',phone)
        mall.stub=1
        ctx.message(flags.repair?'1994 年拆线。回执背面写着「二楼试映第三铃，西门接回线」。':
          '听筒还在，线却剪断了。维修单的另一联送去了地下寄存处。',4)
      }}
    }
    if(reach(enlarger,enlarger[0],-18.71))return {label:'查看连拍底片',run(){
      mall.prints=1
      exposure=clock
      sound('shutter',enlarger)
      sound('shutter',enlarger,.41)
      sound('shutter',enlarger,1.05)
      reading=clock+1.2
      ctx.message('货门一张比一张开得大。最后一张里，两只滚轮压在铜板上。',4.4)
      pursuitAI.lure([-26.071,-17.92])
    }}
    if(reach(record,-1.54,record[2]))return {label:state.phase==='idle'?'戴上试听耳机':'让唱机空转',run(){
      mall.listen=1
      motor=clock+7.35
      sound('record',record)
      recording(record,state.phase==='idle'?'headphones':'speaker')
      if(!pursuitAI.lure([-1.03,-15.72])) {
        ctx.message('右耳两声敲击，左耳一声拖响。拔了插头，声音还在。',4.4)
        pursuitAI.startChase(0)
      }
    }}
    return cargo.action(p)
  }
  function sync() {
    poseDoors(state.slide,state.cabinet,state.angle)
    cargo.sync()
  }
  function update(f:Frame) {
    if(f.pose.floor!=='M1')return
    if(!f.active || f.dt<=0) {
      if(state.cover)f.eye=eye
      return
    }
    beat.advance(f.dt)
    const clock=beat.now
    f.eye=WALKER.eye
    state.loss=state.blackout=0
    cover.update(f)
    cargo.update(f)
    sync()
    pursuitAI.update(f)
    if(flags.film && !flags.call) {
      if(cargo.nearMotor(f.pose)||state.phase==='warning'||state.phase==='caught'||clock<reading)
        ring=Math.max(ring,clock+.56)
      else if(clock>=ring) {
        sound('ring',westBell)
        vibrating=clock
        ring=clock+4.4
      }
    }
    devices(f)
    eye=f.eye
  }
  function resetVisit(resume=false) {
    resetPhysical()
    pursuitAI.reset(resume?'resume':0)
    state.loss=state.blackout=reading=0
    state.receiver=state.rattle=state.discSpin=state.printsFlash=returning=0
    state.clockStopped=!!mall.listen
    state.dial=-1
    exposure=motor=pickedUp=vibrating=-10
    beat.reset()
    eye=WALKER.eye
  }
  function entered(via?:Passage|Rift) {
    resetVisit(!via)
    ring=.68
    if(via==='K')flags.view=1
  }
  return {
    action, update, leave:resetVisit, entered, state, startChase:pursuitAI.startChase,
    locked:()=>!!state.cover || state.phase==='caught' || state.dial>=0,
    // The call flag silences the ringer immediately. Don't persist it
    // before both knocks and the scrape have finished on this visit.
    canSave:()=>!state.cover && !cargo.busy() && state.phase==='idle' && state.dial<0 && beat.now>=pickedUp+callSeconds,
  }
}
