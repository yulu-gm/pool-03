import type {StoryFrame} from './story'
import type {Flags} from '../shared/world'
export function officeMotion(m:Flags,f:StoryFrame|undefined,s:Flags,dt=0,snap=false){
  m.deskBell=Math.max(0,Math.min(1,((f?.deskBell??0)-1.49)/.103))
  m.C=f?.c??+(!!s.l0C);m.D=f?.d??+(!!s.power);m.E=f?.e??+(!!s.paper)
  m.ghosthall=f?.gap??+(s.shadow===1);m.ghostcloth=f?.escape??0
  m.copywet=f?.archive??+(!!s.copy);m.dispatch=+(!!s.night&&!s.l0Posted)
  m.redShift=+(!!f&&f.changed>.4)
  // Papers and cords disappear during the blink. The wet footprints
  // are the persistent clue that leads from the relight to the opening.
  m.tracks041=+(!!m.redShift||m.ghosthall>.5||f?.stage==='blackout'&&f.time>=9.44)
  m.fuse=f?+!!f.power:1
  // The handle can be felt travelling against the return spring before
  // the contact snaps shut. Release early and it falls back to OFF. The
  // receipt cover has a separate hinge and opens only with line power.
  const travel=(key:string,target:number,seconds:number)=>{
    const now=m[key]??target
    m[key]=snap||!dt?target:now+Math.max(-dt/seconds,Math.min(dt/seconds,target-now))
  }
  // The cabinet-to-door swap uses the same visibility detent for both
  // rods. Below .5 both are absent, .5 is the released crash rail.
  const press=f?.action==='dispatch'&&s.night?Math.max(0,Math.min(1,(f.progress-.086)/.795)):0
  travel('dispatchSpring',press*press*(3-2*press),.173)
  m.dispatchPull=m.dispatch?.5+.5*m.dispatchSpring:0
  const effort=f?.action==='fuse'?Math.max(0,(f.progress-.1)/.9):0
  travel('fuseHandle',m.fuse||.48*effort*effort*(3-2*effort),.174)
  travel('fuseCover',m.fuse,.306)
  travel('testRadio',+(!!s.l0Fuse),.533)
  // The plug must spring back before a key can be withdrawn.
  const p=f?.action==='exit'&&f.key&&!s.l0C?f.progress:0
  const phase=(a:number,b:number)=>{
    const t=Math.max(0,Math.min(1,(p-a)/(b-a)))
    return t*t*(3-2*t)
  }
  const insert=phase(.05,.278)-phase(.939,1)
  const turn=phase(.32,.705)-phase(.779,.923)
  m.keyTag=insert>0?.5+.5*insert:0
  m.keySlide=insert<1?m.keyTag:0
  m.keyTurn=insert===1?.5+.5*turn:0
  m.waitKey=f?+(f.clue==='wait'):+!!s.l0Wait
  m.takeCopy=f?.action==='copy'?f.progress:0
  m.takeWait=f?.action==='wait'?f.progress:0
  m.copyPrize=!s.l0Key&&!m.waitKey?m.takeCopy:0
  m.waitPrize=!s.l0Key&&m.waitKey?m.takeWait:0
  m.linenLocker=f?.hide==='linenLocker'?f.locker:0
  m.meetingLocker=f?.hide==='meetingLocker'?f.locker:0
}
