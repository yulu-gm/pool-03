import {recordingMeter} from '../recording'
import type {Flags} from '../../shared/world'

function ramp(x:number,start:number,stop:number){
  const k=Math.min(1,Math.max(0,(x-start)/(stop-start)))
  return k*k*(3-2*k)
}
// The front and back of one turning leaf share a hinge but receive their
// own incident lighting in their respective flat, readable positions.
// Only the transport heads use elapsed playback time. A restored, completed
// case comes up with the line open, the tape seated and the needles at rest.
export function consoleMotion(m:Flags,progress:number){
  const done=m.done??0
  const t=2.1*done
  const sync=m.syncTape=done>0?1:progress
  m.ledgerBack=1-(m.ledger??0)
  m.pullCord=ramp(done,.548,.905)
  m.seatTape=ramp(sync,.05,.50)
  m.consign=sync<.17?0:.5+.5*ramp(sync,.17,.74)
  m.reel=Math.min(1,.28*ramp(sync,.5,1)+.72*Math.min(1,t/1.39))
  // Use the same strike and friction timing as the source tape.
  m.meter=recordingMeter(t)
}
