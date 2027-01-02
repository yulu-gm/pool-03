import { hallLights } from '../structure/ceiling'
import type { Action, StoryFrame, StoryInput, Visitor } from './index'
import {focusFrame,type Focus} from '../focus'
import type { Navigation } from './navigation'
import { facing } from './pursuit'
import { availableHide } from './shelter'

// Hardware locations, distinct from the unoccupied operating stations in
// pursuit.js. Approach vectors are outward normals of the controls.
function site(x:number,y:number,z:number,nx:number,nz:number,range:number,focus:Focus){
  return {x,y,z,nx,nz,range,focus}
}
export const stations = {
  deskBell:site(-14.795,1.1985,-.081,0,1,1.36,[.069,.045,.069,0,-.045]),
  fuse:site(11.60,1.197,9.433,0,1,2.13,[.135,.21,.099,0,0,-.056]),
  receipt:site(11.955,1.485,9.205,0,1,1.98,[.112,.16,.024]),
  copy:site(-11.31,1.02,-9.60,-1,0,1.70,[.066,.075,.177,-.015,-.017]),
  wait:site(-24,1.24,9.39,0,-1,1.91,[.199,.143,.037,0,.069]),
  // The C keyhole is 108 mm inside the right leaf. The crash bars are
  // far wider than their latches and may enter at either side of a shot.
  exit:site(30.71,.95,1.20,-1,0,1.85,[.056,.166,.066,.116,.009,.108]),
  east:site(30.74,1.25,-1.90,-1,0,1.88,[.079,.252,.721,.077]),
  shutter:site(32.77,1.17,-1.90,-1,0,2.14,[.09,.261,.721]),
  dispatch:site(13.95,1.06,-9.03,0,1,1.86,[.454,.056,.051]),
  escape:site(5.84,1.03,-6.90,1,0,1.81,[.056,.076,.921,-.038]),
  copySwitch:site(-18.74,1.28,-6.88,1,0,1.65,[.029,.076,.048,-.029]),
  wetSwitch:site(-19.06,1.28,-6.88,-1,0,1.65,[.029,.076,.048,.029])
}
const press = (label:string) => '按住 E  '+label
const asHide = (h:NonNullable<ReturnType<typeof availableHide>>) =>
  ({id:h.id, text:'E  '+(h.site.kind==='locker'?'躲入':'钻到')+h.site.name+(h.site.kind==='desk'?'下':''),duration:0,hide:h})

export function station(p:Visitor, f:StoryFrame, input:StoryInput, nav:Navigation, flags:Record<string,number>, held:Action|null=null) {
  if(Math.abs(p.y)>.24)return null
  const eye=p.y+(input.eye??(input.crouch?.929:1.58))
  const lens=focusFrame(p,input.zoom)
  function aimed(name:keyof typeof stations){
    const s=stations[name]
    const dx=p.x-s.x,dz=p.z-s.z
    const d=Math.hypot(dx,dz)
    const grip=s===stations.fuse
    // The red bail sticks out 233 mm beyond its enclosure. Both sides
    // of this handle are accessible from the aisle. The back of the
    // panel still has to stop the hand, even if the eye is higher.
    if(d>s.range||facing(p,s)<.48)return false
    if(grip?p.z<9.005:dx*s.nx+dz*s.nz<-.005)return false
    const active=held===(name==='copySwitch'||name==='wetSwitch'?'cabinet':name)
    const half=lens.half*(active?1.08:1)
    if(!lens.visible(-dx,s.y-eye,-dz,half,s.focus)){
      // Running up to a locked C leaf brings the cylinder just below
      // the picture. A grip already made in view can finish while the
      // lens still frames its stile. Looking up, turning or zooming
      // away lets go. This never acquires an unseen keyhole.
      if(!active||s!==stations.exit||d>.72||p.pitch>.045||(input.zoom??1)>1.27||
         !lens.visible(-dx,s.y-eye,-dz,half,[.055,.335,.089,.116,.224,.108]))return false
    }
    if(grip||s===stations.receipt)
      return nav.visible(p,s,eye,s.y)&&nav.visible(p,s,Math.min(1.21,eye),s.y)
    // The last few centimetres are the lever, latch, or projecting tray
    // itself. Test up to its face, not through its own collision box.
    const shorten=Math.min(.7,.24/Math.max(.001,d))
    return nav.visible(p,{x:s.x+dx*shorten,z:s.z+dz*shorten},eye,s.y+(eye-s.y)*shorten)
  }
  const h=availableHide(p,nav,lens,eye)
  if(h)return asHide(h)
  const idle=(text:string)=>({id:null,text,duration:0})
  if((f.stage==='quiet'||f.stage==='escaped')&&aimed('deskBell'))
    return {id:'deskBell',text:'E  按登记铃',duration:0} as const
  if(!flags.copy&&(p.x> -18.9?aimed('copySwitch'):aimed('wetSwitch')))
    return {id:'cabinet',text:press('切断复印间照明'),duration:.72} as const
  if(flags.night&&p.x>5.7&&p.z< -3.6){
    if(!flags.l0Posted&&!flags.l0Hatch&&aimed('dispatch'))return {id:'dispatch',text:press('推开夜班背门'),duration:.58} as const
    if(aimed('escape'))return {id:'escape',text:'E  压下推杆，回布草间',duration:0} as const
  }
  if(!flags.power&&(aimed('east')||aimed('shutter')))return idle('D 梯上行卷闸断电 · B1 录像回路')
  if(!flags.l0C&&aimed('exit')){
    if(f.key)return {id:'exit',text:press('转动 C 梯钥匙'),duration:1.25} as const
    if(f.stage==='quiet')return {id:'exit',text:'E  试拉 C 梯门锁',duration:0} as const
    if(!flags.l0Fuse)return idle('C 梯上锁 · 去打字室恢复供电')
    return idle(f.clue==='copy'?'C 梯上锁 · 检查复印间托盘':'C 梯上锁 · 检查等候区取号盒')
  }
  if(flags.l0Seen&&f.stage!=='window'&&Math.abs(p.x-hallLights[2])<1.28&&Math.abs(p.z-1.2)<1.05)
    return {id:'repeat',text:flags.l0Chase?'E  再听脚步，重开北墙':'E  在第三盏灯下听脚步',duration:0} as const
  if(!flags.l0C&&(aimed('fuse')||flags.l0Fuse&&aimed('receipt'))){
    if(flags.l0Fuse)return idle(f.clue==='copy'?'借用单背面有复印机墨粉印':'借用单背面粘着一张取号小票')
    if(f.stage==='chase'||f.stage==='window')return {id:'fuse',text:press('合闸送电，查看借用单'),duration:1.35} as const
    return idle('东廊配电箱 · 正常供电')
  }
  if(flags.l0Fuse&&!f.key&&!flags.l0C){
    if(aimed('copy'))return flags.l0Checked&&f.clue!=='copy'?idle('托盘已空'):
      {id:'copy',text:press('检查复印机托盘'),duration:1.70} as const
    if(aimed('wait'))return flags.l0Checked&&f.clue!=='wait'?idle('取号盒已空'):
      {id:'wait',text:press('翻检取号盒'),duration:1.85} as const
  }
  return null
}
