import {focusFrame} from '../focus'
import { hides } from '../../shared/world'
import type { HideId, StoryEvent, StoryFrame, Visitor } from './index'
import type { Navigation, Point } from './navigation'
import { distance, heading } from './navigation'
import { delta, facing, smooth } from './pursuit'

type Site = typeof hides[number]
const point = (a:number[]) => ({x:a[0],z:a[1]})
const lerp = (x:number,y:number,k:number) => x+(y-x)*k

export function availableHide(p:Visitor, nav:Navigation, lens=focusFrame(p),eye=p.y+1.58) {
  if(Math.abs(p.y)>.24)return null
  for(const h of hides) {
    if(distance(h,p)>2.26||facing(p,h)<.31)continue
    // The whole opening is a target while running. Exiting an occupied
    // shelter is intentionally independent of where the visitor looks.
    const locker=h.kind==='locker'
    if(!lens.visible(h.x-p.x,(locker?1.045:.466)-eye,h.z-p.z,lens.half,
      locker?[.477,.94,.418]:[.824,.338,.541]))continue
    for(let side=0;side<h.fronts.length;side++){
      const q=point(h.fronts[side])
      if(distance(p,q)>.88||!nav.clear(p,q,.276,undefined,undefined,1.75))continue
      return {site:h,side,id:h.id as HideId}
    }
  }
  return null
}

// The transfer has separate legs for lining up, moving through the aperture
// and closing it. Do not move the capsule through a partly open leaf.
export class Shelter {
  private phase: 'align' | 'enter' | 'stay' | 'leave' | 'rise'='align'
  private time=0
  private alignTime:number
  private readonly start:Point
  private readonly turn:number
  private readonly locker:boolean
  private entrySide:number
  private departure:Point
  readonly approach:Point
  readonly id:HideId

  constructor(readonly site:Site, side:number, private p:Visitor, private emit:(e:StoryEvent)=>void, resume=false) {
    this.id=site.id as HideId
    this.entrySide=side
    this.approach=this.departure=point(site.fronts[side])
    this.start={x:p.x,z:p.z}
    this.locker=site.kind==='locker'
    this.alignTime=.15+distance(p,this.approach)/2.25
    this.turn=this.locker?delta(heading(site,this.approach)-p.yaw):0
    if(resume)this.phase='stay'
  }
  get entering(){return this.phase==='align'||this.phase==='enter'}
  get settled(){return this.phase==='stay'}
  private cue(closed=false) {
    const door=this.locker,q=this.departure,h=this.site
    // The catch stays in the door plane. Under a desk the moving side
    // changes when the visitor chooses the opposite exit.
    const k=door?.36:.44
    this.emit({cue:door?(closed?'latch':'locker'):'crawl',x:lerp(h.x,q.x,k),y:door?1.09:.22,
      z:lerp(h.z,q.z,k),gain:door?.69:.81})
  }
  update(frame:StoryFrame,dt:number,act:boolean) {
    const h=this.site,p=this.p,closet=this.locker
    frame.hold=true;frame.hide=this.id
    frame.progress=0;frame.action=null;frame.prompt=''
    this.time+=dt
    if(this.phase==='rise'){
      frame.eye=lerp(.77,1.57,smooth(this.time/.23))
      if(this.time<.23)return false
      frame.hide=null;frame.hold=false;frame.eye=null
      return true
    }
    if(this.phase==='align'){
      const a=smooth(this.time/this.alignTime)
      p.x=lerp(this.start.x,this.approach.x,a)
      p.z=lerp(this.start.z,this.approach.z,a)
      if(!closet)frame.eye=lerp(1.57,.77,a)
      if(a===1){this.phase='enter';this.time=0;this.cue()}
      return false
    }
    if(this.phase==='stay'){
      // Both ends of each bench are usable. Turning back toward the
      // entrance changes the exit, without rotating the player by script.
      if(!closet){
        const same=facing(p,this.approach)>.16
        this.departure=point(h.fronts[same?this.entrySide:1-this.entrySide])
        frame.prompt=same?'E  原路退出桌下':'E  从另一侧钻出'
      }else frame.prompt='E  推门离柜'
      if(act){this.phase='leave';this.time=0;this.cue()}
    }
    const leaving=this.phase==='leave'
    const end=closet?1.37:1.08
    const t=this.phase==='stay'?end:leaving?Math.max(0,end-this.time):Math.min(end,this.time)
    const approach=leaving?this.departure:this.approach
    const depth=smooth(closet?(t-.31)/.74:(t-.13)/.94)
    p.x=lerp(approach.x,h.x,depth)
    p.z=lerp(approach.z,h.z,depth)
    p.y=closet?.15*smooth((depth-.35)/.18):0
    if(closet&&this.phase==='enter'){
      // Step in backwards and close the door from inside, adding to, rather
      // than overwriting, any live mouse movement during this turn.
      p.yaw+=this.turn*(smooth(t/.95)-smooth((t-dt)/.95))
    }
    frame.eye=closet?1.57-.09*depth:.77-.14*smooth(t/.25)
    frame.locker=closet?smooth(t/.31)*smooth((end-t)/.31):0
    frame.hidden=closet?t>1.07:depth>.64
    // Trigger on the actual end stop, including on exit. Scheduling the
    // second hit at entry would play through an interrupted doorway move.
    if(closet&&(this.phase==='enter'&&t>=end||leaving&&t<=0))this.cue(true)
    if(this.phase==='enter'&&t>=end){this.phase='stay';this.time=0}
    if(leaving&&t<=0){
      if(!closet){this.phase='rise';this.time=0;return false}
      frame.hide=null;frame.hidden=false;frame.hold=false;frame.eye=null;frame.locker=0
      return true
    }
    return false
  }
}

export function restoreHide(index:number,side:number,p:Visitor,emit:(e:StoryEvent)=>void){
  const h=hides[index-1]
  if(!h||distance(p,h)>2.35||Math.abs(p.y)>.3)return null
  return new Shelter(h,h.fronts[side]?side:0,p,emit,true)
}
