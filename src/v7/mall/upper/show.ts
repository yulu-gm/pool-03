import type { Action, Frame, Pose, Services } from '../../shared/contract.ts'
import { WALKER } from '../../shared/space.ts'
import { at, faces, smooth, type Site } from '../gameplay/state.ts'
import { westBell } from '../plan.ts'
import { film, hides, roomAt } from './plan.ts'

export const duration=6.12
export const frameRate=24
export type Take='first'|'repeat'|'proof'
export type Gate=ReturnType<typeof programme>['gate']

// Second print picks up the receiver earlier. Keep the three bells at
// their original marks, even when one simulation step spans two cues.
const cues={first:[.44,1.78,2.96,3.12],repeat:[.44,1.78,2.96-.47,3.12]}
const answerAt=4.46

// The clock owns the cues, save flags and shutter. It can run without a
// WebGL context. A dropped video frame must never skip or double a bell.
export function programme({save,emit,message}:Services,{ground,blocks}:Pick<Site,'ground'|'blocks'>) {
  const {flags,areas:{mall}}=save
  const proof=hides.find(h=>h.id==='proof-table')!
  const machines=blocks.filter(b=>b.id.startsWith('film:projector:'))
  function atReader(p:Pose){
    return p.z>proof.z && Math.hypot(p.x-proof.x,p.z-proof.z)<1.85 && roomAt(p.x,p.z)?.id==='bride'
  }
  // Match the unzoomed 4:3 finder, with a few degrees for handheld sway.
  function sees(p:Pose,x:number,y:number,z:number) {
    const eye=p.y+WALKER.eye
    return faces(p,x,z,.74) &&
      Math.abs(Math.atan2(y-eye,Math.hypot(x-p.x,z-p.z))-p.pitch)<.62 &&
      ground.sight(at(p),[x,z],eye,false,y)
  }
  function canStart(p:Pose) {
    if(roomAt(p.x,p.z)?.id!=='film')return false
    // Stop in front of the opaque matte. The low side aisles can see
    // the top of the picture across the raised seats and retaining wall.
    const [,y,z]=film.centre, front=z+.05, edge=film.aperture*.37
    if(sees(p,0,y,front)||sees(p,0,y-1.4,front)||
        sees(p,-edge,y+1.45,front)||sees(p,edge,y+1.45,front))return true
    // The operator can also run the projector from the controls on
    // either side of its housing. Do not reach through the port wall.
    return p.z>film.lens[2] && machines.some(b=>{
      const u=p.x<(b.x0+b.x1)/2?b.x0-.01:b.x1+.01, v=(b.z0+b.z1)/2
      return Math.hypot(u-p.x,v-p.z)<1.65 && sees(p,u,film.lens[1],v)
    })
  }
  const gate={
    time:-1,frame:-1,bells:0,take:'first' as Exclude<Take,'proof'>,
    dim:0,light:.31,shutter:.24,lens:film.lens[0],speed:0,turn:[0,0],sample:0,dowser:0
  }
  function park() {
    gate.time=gate.frame=-1
    gate.dim=gate.speed=0
    gate.light=.31
    gate.shutter=.24
  }
  // The last pair of relays knocks out the holding circuit. The safety
  // shutter closes over the stationary leader, not a running print. The
  // low aisle lamps remain on their own supply until the house recovers.
  function hold(dt:number,cut:boolean){
    gate.dowser=Math.max(0,Math.min(1,gate.dowser+dt*(cut?4.3:-1.9)))
    // The dowser cuts the idle lamp. Dimmed wall switches still feed
    // the seating banks after the moving trip has passed.
    const amount=smooth(0,1,gate.dowser),aisles=.57*amount
    if(gate.time<0){
      gate.dim=aisles
      gate.shutter=.24*(1-.977*amount)
      gate.light=.31*(1-.931*amount)
    }else gate.dim=Math.max(gate.dim,aisles)
  }
  function advance(f:Frame) {
    if(!f.active || f.dt<=0)return
    gate.sample=Math.max(0,gate.sample-f.dt)
    if(gate.time<0)return
    const last=gate.time,t=gate.time+=f.dt
    gate.frame=Math.floor(t*frameRate)
    const second=gate.take==='repeat'
    const run=smooth(0,.28,t)*(1-smooth(5.63,duration,t))
    gate.speed=run
    gate.turn[+second]+=run*f.dt
    gate.dim=.956*smooth(.06,1.08,t)*(1-smooth(5.21,duration,t))
    const open=smooth(.14,.26,t)*(1-smooth(5.29,5.53,t))
    const weave=.976+.021*Math.sin(gate.frame*1.93)
    gate.shutter=(.24+open*.76)*weave
    gate.light=(.31+open*(second?.426:.513))*weave
    const marks=cues[gate.take]
    for(let i=0;i<marks.length;i++){
      if(last>=marks[i] || t<marks[i])continue
      if(i===2){
        emit({sound:'pickup',at:[.22,2.1,-22.2],gain:1.41})
        continue
      }
      const left=gate.bells%2
      if(++gate.bells===3){
        flags.film=1
        if(second)message('玻璃里的人比我早动了半拍。',3.4)
      }
      emit({sound:'bell',at:[left?-6.28:6.28,.947,-21.907],gain:1.6})
    }
    // One beat after the last screen speaker the cut line answers
    // downstairs. The first-floor ringer takes over on arrival. Leaving
    // before this beat cancels the sound without undoing the story cue.
    if(!second && last<answerAt && t>=answerAt){
      emit({sound:'westEcho',floor:'M1',at:westBell})
      message('第三声。楼下西门也响了。',3.4)
    }
    if(t>=duration){
      mall.projection=1
      if(second)mall.replay=1
      park()
    }
  }
  function action(p:Pose,canHide=false):Action|undefined {
    if(gate.time>=0 || p.floor!=='M2')return
    if(p.pitch<=-.18 && atReader(p) && sees(p,proof.x,1.19,proof.z)) {
      // Split the sightline halfway between the proof and the crawl
      // eye height. Aiming below the apron should still select cover.
      if(canHide && p.pitch<Math.atan2(.90-p.y-WALKER.eye,Math.hypot(p.x-proof.x,p.z-proof.z)))return
      return {label:'翻看试拍样片',run(){
        if(gate.sample>0 || gate.time>=0)return
        gate.sample=3.52
        emit({sound:'cloth',at:[proof.x,1.19,proof.z]})
        mall.portrait=1
        message('售票窗里空无一人，玻璃上却映着拿起听筒的人。',4)
      }}
    }
    if(canStart(p)) {
      return {label:flags.film?'重放第三声铃':'放映试片',run(){
        if(gate.time>=0)return
        gate.time=gate.frame=gate.bells=0
        gate.take=flags.film?'repeat':'first'
        gate.lens=(flags.film?-1:1)*film.lens[0]
        emit({sound:'switch',at:[gate.lens,2.51,-8.4]})
        emit({sound:'projector',at:[gate.lens,3.21,-8.96]})
      }}
    }
  }
  return {gate,action,advance,hold,atReader,leave(){gate.sample=gate.bells=gate.dowser=0;park()}}
}
