import { approachTimes,approachLength,approachTrack,approachTravel,approachUnit,brace,duration,relight,stamp,sway } from '../porter/stride'
import { hallLights } from '../structure/ceiling'
import type { StoryEvent, StoryFrame, Visitor } from './index'
import { clamp, smooth } from './pursuit'

// V7H blackout.js uses a locked-off study. Reconstruct its timing around the
// actual third fixture and the visitor's approach instead of cutting cameras.
const lamps=hallLights
export const eastRow=lamps
export const blackoutLength=10.72

export function incident(frame:StoryFrame,p:Visitor,previous:number,east:boolean,reduced:boolean,emit:(e:StoryEvent)=>void){
  const t=frame.time, during=(s:number)=>previous<s&&t>=s
  const direction=east?1:-1
  const altered=smooth((t-6.17)/.14)*(1-smooth((t-9.44)/.10))
  const wink=smooth((t-9.15)/.28)*(1-smooth((t-9.58)/.47))
  const restart=smooth((t-6.23)/.31)
  frame.hold=true
  frame.daze=wink*(reduced?.24:1)
  frame.changed=altered
  for(let i=0;i<lamps.length;i++){
    const order=east?5-i:i
    const cut=1.65+.69*order
    const drop=1-smooth((t-cut)/(reduced?.55:.238))
    const live=drop*(1-restart)+(.99-.13*altered)*restart
    frame.lamps[i]=live*(1-wink*(reduced?.35:.98))
    if(during(cut))emit({cue:'trip',x:lamps[i],y:3.05,z:1.2,gain:.67+.055*order})
  }
  // Before the relight the only position cues are a second cadence and
  // falling ballasts. The porter becomes visible on the same track.
  const range=east?Math.min(14,19.43-p.x):Math.min(14,p.x+4.9)
  // Follow a visitor near one side without letting an elbow graze the rail.
  const lane=1.20+Math.max(-.455,Math.min(.455,(p.z-1.20)*.924+direction*.216))
  const u=approachUnit(t),travel=approachTravel(t)
  const d=t<relight?range-(range-5.08)*(t/relight):5.08-travel
  const b=frame.porter
  b.visible=t>6.18&&t<9.475
  b.x=p.x+direction*d
  b.z=lane+sway(t)
  b.y=0
  b.yaw=direction*Math.PI/2
  b.bend=.13+.61*smooth((t-8.27)/1.0)
  b.stride=travel
  b.speed=t<relight?(range-5.08)/relight:approachLength*6*u*(1-u)/duration
  for(let i=0;i<approachTimes.length;i++){
    const step=approachTimes[i]
    if(!during(step))continue
    const x=p.x+direction*(step<relight?range-(range-5.08)*(step/relight):5.08-brace[i-8])
    const at=stamp(x,lane,b.yaw,i%2?1:-1,0,approachTrack)
    emit({cue:'foot',...at,y:.04,gain:.31+.88*clamp(step/8.7)})
  }
  if(during(6.23))emit({cue:'relight',x:b.x,y:2.86,z:b.z,gain:.84})
  if(during(8.92))emit({cue:'lunge',x:b.x,y:1.6,z:b.z,gain:1.0})
  if(during(9.43))emit({cue:'daze',x:p.x,y:1.58,z:p.z,gain:.8})
}

export function distress(frame:StoryFrame,reduced:boolean) {
  const b=frame.porter
  if(!b.visible||frame.pressure<=0)return
  const pulse=reduced?.48:.12+.88*Math.pow((1+Math.sin(frame.time*9.4+Math.sin(frame.time*3.2)))*.5,4)
  for(let i=0;i<lamps.length;i++){
    const weight=clamp(1-Math.hypot(lamps[i]-b.x,1.2-b.z)/11)
    frame.lamps[i]*=1-.84*weight*pulse*clamp(frame.pressure*1.7)
  }
}
