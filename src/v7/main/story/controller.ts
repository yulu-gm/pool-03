import { dispatchReturn } from '../dispatch'
import { allowed, hides, rooms } from '../../shared/world'
import type { Action, CreateStory, Stage, StoryBox, StoryCue, StoryFrame, StoryInput } from './index'
import { blackoutLength, distress, eastRow, incident } from './blackout'
import { distance, heading, navigation } from './navigation'
import { clamp, delta, facing, Pursuit, smooth } from './pursuit'
import { restoreHide, Shelter } from './shelter'
import { station, stations } from './stations'

const gapBox: StoryBox={x:14,y:1.575,z:-3.60,w:2.48,h:3.15,d:.25,yaw:0,id:'ghosthall'}
const fixedStep=1/60
const even=(n:number)=>Number(!!n)

// The garage supply, copier interlock, hall circuit and C key are independent.
// Progress lives in the world flags so an excursion through A/B or an anomalous
// transfer never destroys a clue. Active light cues and AI are local to L0.
export const createStory:CreateStory = options=>{
  const {player:p,flags}=options
  const emit=options.emit??(()=>{})
  let reduced=!!options.reduced
  const cue=(name:StoryCue,x=p.x,y=1.2,z=p.z,gain=1)=>emit({cue:name,x,y,z,gain})
  let nav=navigation(options.solids)
  const hunter=new Pursuit(nav,emit)
  const save=options.saved
  if(save?.version===1){
    flags.l0C=+save.complete
    flags.l0Seen=+save.seen
    flags.l0Fuse=+save.fuse
    flags.l0Key=+save.key
    flags.l0Checked=+save.checked
    flags.l0Chase=+save.chase
    flags.l0Wait=+(save.clue==='wait')
  }
  if(options.clue)flags.l0Wait=+(options.clue==='wait')
  if(flags.l0Chase||flags.l0C)flags.l0Seen=1
  if(flags.l0C)flags.l0Chase=0
  const clue=flags.l0Wait?'wait':'copy'
  const bell=clue==='wait'?{x:0,z:-9.6}:{x:-29,z:1.2}
  const inGhost=()=>p.x>5.7&&p.x<19.5&&p.z< -3.6&&p.z> -10.2&&Math.abs(p.y)<.32
  const clearedWall= -4.035
  if(inGhost()&&p.z<clearedWall&&flags.shadow===1){
    flags.night=flags.l0Seal=1;flags.shadow=2;flags.l0Chase=flags.l0Window=0
  }
  // The isolation lasts only on the dispatch side. Starting in the lobby
  // after a redial or reloading an older save must respect the same rule.
  const exposed=()=>flags.night&&flags.l0Fuse&&!flags.l0C&&!inGhost()&&
    !(flags.l0Bar&&p.x>5.65&&p.x<8.46&&Math.abs(p.z+6.9)<2.2)
  if(exposed())flags.l0Chase=1
  if(!inGhost()||flags.shadow!==2)delete flags.l0Seal
  const resumeBar=!!(flags.night&&flags.l0Bar&&p.x>4.18&&p.x<8.46&&Math.abs(p.z+6.90)<2.2)
  const powered=()=>!!(flags.l0Fuse||flags.l0C)||!(flags.l0Chase||flags.shadow===1)
  const f: StoryFrame={
    stage:flags.shadow===1?'window':flags.l0C?'escaped':flags.l0Chase?'chase':'quiet',
    time:flags.shadow===1?8-clamp((flags.l0Window||8)/8)*8:0,
    hold:false,eye:null,hide:null,hidden:false,locker:0,
    c:even(flags.l0C),d:even(flags.power),e:even(flags.paper),
    archive:even(flags.copy),gap:+(flags.shadow===1||!!flags.l0Seal),escape:+resumeBar,
    power:powered(),key:!!flags.l0Key,clue,
    deskBell:0,bell:0,signal:0,porter:hunter.body,pressure:0,lamps:eastRow.map(()=>1),
    changed:0,daze:0,copierDark:0,prompt:'',action:null,progress:0,caption:'',objective:''
  }
  if(flags.l0Chase){
    const resume=save?.active??options.resume
    if(resume&&[resume.time,resume.bell,resume.signal].every(Number.isFinite)&&hunter.restore(resume.hunter)){
      if(f.stage==='chase')f.time=Math.max(0,resume.time)
      f.bell=Math.max(0,Math.min(13,resume.bell))
      f.signal=Math.max(0,Math.min(f.bell,clue==='wait'?10.4:8,resume.signal))
      f.pressure=hunter.pressure
    }else hunter.spawn(p)
  }
  let hiding=restoreHide(flags.l0Hide,flags.l0Side,p,emit)
  if(hiding)hiding.update(f,0,false)
  else flags.l0Hide=0
  let wasUse=false, wasBell=false, release=false
  let action:Action|null=null, work=0, speak=0, clock=0
  let glance=0,glanceStart=0,initialYaw=0,initialPitch=0
  let east=true, bend=0, swap=-1, escape=resumeBar, goBack=!!flags.l0Seal
  let crossedBar=resumeBar&&p.x<=5.65
  let lastX=p.x, lastZ=p.z
  const say=(text:string,seconds=4)=>{f.caption=text;speak=seconds}
  function stage(next:Stage){
    const continueHold=f.stage==='window'&&next==='chase'
    f.stage=next
    f.time=0
    // The fifth panel closing changes the hunter state, not the hand.
    // control() still checks use, line of sight and reach on this tick.
    if(continueHold)return
    work=0
    action=null
    f.progress=0
    f.prompt=''
    f.action=null
  }
  function beginChase(){
    if(flags.l0C){stage('escaped');return}
    stage('chase')
    if(!flags.l0Chase){
      flags.l0Chase=1
      flags.l0Seen=1
      hunter.spawn(p)
      say(flags.l0Fuse?'脚步又跟上来了。':'按住 Shift 冲刺。东廊南门里的打字室跳闸了。',5.2)
    }
    f.power=!!flags.l0Fuse
  }
  function windowOpen(){
    stage('window')
    flags.shadow=1;flags.l0Window=8;flags.l0Seen=1;f.power=powered()
    f.gap=1
    cue('open',14,.12,-3.60)
    say(flags.l0Chase?'第五盏灯下的北墙又开了。身后的脚步还没停。':'第五盏灯下多了一行湿脚印。它们穿过了北墙。',4.6)
  }
  function retry(){
    // V7H's retry is local to this chase. Do not rewind archive, night shift,
    // garage power, visited rooms or evidence from any other floor.
    if(flags.l0C)return
    flags.l0Chase=flags.l0Fuse=flags.l0Key=flags.l0Checked=flags.l0Hide=0
    flags.shadow=3;flags.l0Window=0
    Object.assign(p,{x:6.3,y:0,z:1.2,pitch:0})
    // Aim past the cubicle end. A sprint slides along the partition
    // before reaching the threshold, so aiming at the sill hits the jamb.
    p.yaw=heading(p,{x:10.56,z:rooms.typing.z})
    f.hold=f.key=f.hidden=false
    f.eye=f.hide=null
    f.bell=f.signal=f.pressure=f.locker=f.gap=f.daze=0
    f.lamps.fill(1)
    hiding=null
    release=true
    cue('retry')
    beginChase()
  }
  function lensSeesPanel() {
    if(options.visible)return options.visible(gapBox)
    const d=distance(p,gapBox)
    // Conservative 4:3 fallback for deterministic non-rendering tests.
    return d<1.46||facing(p,gapBox)>.55-1.54/d
  }
  function crossThreshold(dt:number){
    // First clear the full body, including when backing through. The physical
    // panel and the reveal swap together on the first frame outside the lens.
    if(f.stage==='window'){
      if(inGhost()&&p.z<clearedWall){
        flags.night=flags.l0Seal=1;flags.shadow=2;flags.l0Chase=0
        flags.l0Window=0
        f.signal=0
        stage(flags.l0C?'escaped':'quiet')
        goBack=true
        say('隔夜派工单 · 商场地下分拣台。'+dispatchReturn(flags),5.8)
      }else if(f.time>=8&&!(Math.abs(p.z+3.6)<.44&&Math.abs(p.x-14)<1.57)){
        flags.shadow=3;flags.l0Window=0
        f.gap=0
        cue('seal',14,1.2,-3.60)
        beginChase()
      }else {
        flags.l0Window=Math.max(.001,8-f.time)
        f.lamps[4]*=.68+.31*Math.cos(f.time*2.3)
      }
    }
    if(goBack){
      if(p.x>12.4&&p.x<15.6&&p.z>clearedWall)p.z=clearedWall
      if(!lensSeesPanel()){
        f.gap=0;goBack=false;delete flags.l0Seal
        cue('seal',14,1.2,-3.60)
      }
    }
    if(escape){
      // The original panic bar is one-way even while its closer is still
      // travelling. Keep it open on reload if the visitor straddles the sill.
      if(p.x<=5.65)crossedBar=true
      if(crossedBar&&Math.abs(p.z+6.90)<1.4)p.x=Math.min(p.x,5.65)
      if(p.x<4.20||p.x>8.45||Math.abs(p.z+6.90)>2.2){
        escape=crossedBar=false
        flags.l0Bar=0
      }
    }
    if(f.stage==='quiet'&&exposed())beginChase()
    f.escape=clamp(f.escape+dt*(escape?2.3:-1.8))
    if(!escape&&f.escape>0&&p.x<5.7&&Math.abs(p.z+6.90)<1.40)p.x=Math.min(5.36-1.08*f.escape,p.x)
  }
  function lightsAndDoors(dt:number){
    f.c=clamp(f.c+dt*(flags.l0C?1.05:-1))
    f.d=clamp(f.d+dt*(flags.power?.65:-1))
    f.e=even(flags.paper)
    f.power=powered()
    if(swap>=0){
      swap+=dt
      f.copierDark=smooth(swap/.18)*smooth((1.15-swap)/.26)
      f.hold=swap<.89
      f.archive=smooth((swap-.23)/.57)
      if(swap>=.50&&!flags.copy){
        flags.copy=1
        cue('slide',-17.67,1.28,-9.6)
      }
      if(swap>=1.15){
        swap=-1; f.copierDark=0;f.archive=1
        say('柜底退回旧压痕上。档案室里传来了水声。')
      }
    }
  }
  function use(act:Action) {
    switch(act){
      case 'fuse':
        flags.l0Fuse=1;f.power=true
        // Let a fast player work the lever and sound the bell during the
        // eight-second opening without shortening that optional route.
        if(f.stage==='window'&&!flags.l0Chase){
          flags.l0Chase=1
          hunter.spawn(p)
        }
        cue('fuse',stations.fuse.x,stations.fuse.y,stations.fuse.z)
        say(clue==='copy'?'借用单上有墨粉印。带上试铃器，按 R 试响西梯铃，再去复印间。':'借用单粘着取号小票。带上试铃器，按 R 试响布草间的铃，再去等候区。',6.4)
        break
      case 'copy':case 'wait':
        const at=stations[act]
        if(act===clue){
          flags.l0Key=1;f.key=true
          cue('key',at.x,at.y,at.z)
          say('铜钥匙上刻着 C。回到东廊尽头的检修梯。')
        }else{
          flags.l0Checked=1
          cue('empty',at.x,at.y,at.z)
          hunter.sound(p,1.5)
          say(clue==='copy'?'空的。借用单上是复印机的墨粉印。':'空的。借用单背面粘着等候区的小票。')
        }
        break
      case 'exit':
        if(!f.key){
          if(flags.l0Seen)beginChase()
          else{
            flags.l0Armed=1
            cue('impact',30.71,.95,1.2,.49)
            say('门锁没有响应。回到东廊，听第三盏灯下的脚步。')
          }
          break
        }
        flags.l0C=1;flags.l0Chase=0
        if(flags.shadow===1){f.gap=0;flags.shadow=3;flags.l0Window=0}
        f.signal=0
        stage('escaped')
        cue('unlock',30.71,.95,1.20)
        say('锁舌弹开了。C 梯通向 02 管道间。')
        break
      case 'escape':
        escape=true;flags.l0Bar=1;cue('open',5.84,1.03,-6.90)
        say('推杆只在这一面。')
        break
      case 'dispatch':
        cue('dispatch',13.95,1.06,-9.03)
        break
      case 'cabinet':
        swap=0;cue('trip',-18.74,1.28,-6.88)
        break
      case 'deskBell':{
        if(f.deskBell>1.29)break
        const q=stations.deskBell
        f.deskBell=1.68
        cue('ring',q.x,q.y,q.z,.71)
        break
      }
      case 'repeat':windowOpen();break
    }
  }
  function control(dt:number,input:StoryInput,pressed:boolean) {
    if(!input.use)release=false
    if(input.bell&&!wasBell&&flags.l0Fuse&&!flags.l0C&&flags.l0Chase){
      if(!f.bell){
        f.bell=13
        f.signal=clue==='copy'?8:10.4
        cue('bell',bell.x,2.50,bell.z)
        say(clue==='copy'?'西梯响铃。它转身了。':'布草间响铃。趁现在绕到南侧。',2.4)
      }else say('试铃尚未复位。',1.15)
    }
    if(hiding){
      if(hiding.update(f,dt,pressed&&!release)){
        hiding=null;flags.l0Hide=0
      }
      return
    }
    if(swap>=0)return
    const mark=station(p,f,input,nav,flags,input.use?action:null)
    f.action=mark?.id??null
    f.prompt=mark?.text??''
    if(action!==f.action||!input.use||release){action=null; work=f.progress=0}
    if(!mark||!mark.id||release||!input.use)return
    if('hide' in mark){
      if(!pressed)return
      const {site,side}=mark.hide
      hiding=new Shelter(site,side,p,emit)
      flags.l0Hide=hides.indexOf(site)+1;flags.l0Side=side
      release=true
      hiding.update(f,0,false)
      return
    }
    if(!action&&mark.duration){
      cue('search',p.x,1.1,p.z,.54)
      if(mark.id==='fuse'||mark.id==='wait'||mark.id==='copy')hunter.sound(p)
    }
    action=mark.id
    work+=dt
    f.progress=mark.duration?clamp(work/mark.duration):1
    if(work+1e-6>=mark.duration){
      use(mark.id)
      release=true
      action=null;work=0;f.progress=0
    }
  }
  function note(){
    if(f.stage==='caught')return 'E  重试东廊追逐'
    if(inGhost()&&flags.night)return flags.l0Posted?'推杆门回布草间。':flags.l0Hatch?'穿过打开的背门。':'蓝门通商场地下。推杆门回布草间。'
    if(f.stage==='blackout')return ''
    if(f.stage==='window')return '沿第五格的水印穿过北墙，或继续调查。'
    const w=rooms.wet
    if(!flags.copy&&p.x>w.l&&p.z>w.t-.14&&p.z<w.b&&
       (p.x<w.right||p.x<w.right+.62&&Math.abs(p.z-w.z)<1.21))
      return '档案柜背后的墙上，有一只标着「复印间照明」的双控开关。'
    if(f.stage==='escaped'&&flags.power&&flags.preview&&flags.tape&&!flags.record)
      return '沿 C 梯回 B1 资料室核对转存带，或上 D 梯去北楼。'
    if(f.stage==='escaped')return flags.power?'D 梯上段已经通电。':'从检修梯 C 下楼，沿电缆查录像回路。'
    if(f.stage==='chase'){
      if(f.key)return '回到东廊东端，用钥匙打开 C 梯。'
      if(!flags.l0Fuse)return '到打字室合闸。电箱在东廊南门左手边。'
      return (clue==='copy'?'复印间 · 检查托盘':'缴费等候区 · 检查取号盒')+(f.signal?'  ·  试铃中':f.bell?'  ·  试铃复位中':'  ·  R 试铃')
    }
    if(flags.l0Armed||flags.night)return '回东廊第三盏灯下听脚步。'
    if(flags.tape)return '转存带上写着 B1 资料室。从东廊尽头的 C 梯下楼。'
    return '转存单上写着 17 号柜。走西梯 A 去泳池更衣室。'
  }
  function tick(dt:number,input:StoryInput) {
    const pressed=!!input.use&&!wasUse
    const previous=f.time
    clock+=dt; f.time+=dt
    f.lamps.fill(1); f.daze=f.changed=0
    f.action=null; f.prompt=''; f.hold=false
    f.eye=null; f.hidden=false; f.hide=null
    if((speak-=dt)<=0)f.caption=''
    if(f.deskBell>0){
      const remaining=f.deskBell
      f.deskBell=Math.max(0,remaining-dt)
      if(remaining>.46&&f.deskBell<=.46&&f.stage==='quiet'&&!flags.l0Seen){
        if(flags.tape){
          cue('impact',-3.33,1.03,1.24,.49)
          say('东廊里传来一声门响。',2.74)
        }else{
          cue('impact',-20.03,.93,1.25,.47)
          say('西边有回音。门上的牌子写着「A · 泳池层」。',3.56)
        }
      }
    }
    f.bell=Math.max(0,f.bell-dt)
    f.signal=Math.max(0,f.signal-dt)
    if(f.stage==='caught'){
      if(hiding)hiding.update(f,0,false)
      f.hold=true
      f.daze=smooth(f.time/.24)
      f.prompt=f.time>.68?'E  重新进入东廊':''
      if(pressed&&f.time>.68)retry()
      return
    }
    if(f.stage==='quiet'&&!hiding&&swap<0&&Math.abs(p.y)<.22&&Math.abs(p.z-1.2)<1.07&&
       Math.abs(p.x-eastRow[2])<.68&&(input.moving||Math.hypot(p.x-lastX,p.z-lastZ)>.001||pressed)){
      if(!flags.l0Seen){
        east=Math.abs(Math.sin(p.yaw))>.3?-Math.sin(p.yaw)>0:p.x>=lastX
        stage('blackout')
        glance=1;glanceStart=.34
        say('……我停下了。',2.4)
      }else if(!pressed)beginChase()
    }
    if(f.stage==='blackout'){
      // A visitor entering sideways can face a blank wall throughout the
      // blackout. A single glance follows the first audible steps. Never
      // fight manual input or take control from a steady or reduced view.
      const steering=!!input.dx||!!input.dy
      if(reduced||input.steady||f.time>3.16||steering&&glance===2)glance=0
      if(glance===1){
        if(steering)glanceStart=f.time+.43
        if(f.time>=glanceStart){
          initialYaw=p.yaw;initialPitch=p.pitch
          glance=Math.abs(delta((east?-1:1)*Math.PI*.5-p.yaw))>.53||Math.abs(p.pitch)>.42?2:0
        }
      }
      if(glance===2){
        const target=heading(p,{x:p.x+(east?1:-1)*6.7,z:1.2})
        const yaw=delta(target-initialYaw)
        const ease=smooth((f.time-glanceStart)/Math.max(.84,Math.abs(yaw)*.91,Math.abs(initialPitch)*.91))
        p.yaw=delta(initialYaw+ease*yaw)
        p.pitch=initialPitch+ease*(-.031-initialPitch)
        if(ease===1)glance=0
      }
      incident(f,p,previous,east,reduced,emit)
      bend=clamp(bend+dt*(nav.bend(f.porter,f.porter.yaw)?6.1:-2.9))
      f.porter.bend=Math.max(f.porter.bend,bend)
      if(f.time>=blackoutLength){
        f.hold=false;f.porter.visible=false;f.porter.speed=0
        windowOpen()
      }
      return
    }
    if(!allowed('E',flags,'stair')&&p.x< -4.46&&p.x> -7.1&&Math.abs(p.z-17.04)<.98&&p.y>1.88&&p.y<2.62){
      Object.assign(p,{x:0,y:0,z:14.5,yaw:0,pitch:0})
      flags.fold=1
      cue('fold')
      say('又是同一截胶带。总机指示灯停在「回线中断」。',5.0)
    }
    lightsAndDoors(dt)
    crossThreshold(dt)
    control(dt,input,pressed)
    if(flags.l0Chase){
      // Keep a genuine witnessed entry searchable while the door is
      // closed. On emerging, a new sighting can only reveal where the
      // visitor is now, even if they crawl out through the other side.
      const entrance=hiding&&(hiding.entering||f.hidden)?hiding.approach:null
      const known=hunter.witnessed
      const lost=hunter.update(dt,p,input,{
        concealed:f.hidden, entrance,
        eye:f.eye??(input.crouch?.88:1.58),
        attraction:f.signal?bell:null
      })
      if(entrance&&hunter.witnessed&&!known){
        say('它看见你躲进去了！',2.3)
      }
      if(lost){
        stage('caught')
        f.hold=true;f.porter.speed=0
        cue('impact',p.x,1.46,p.z)
        const direction=facing(p,f.porter)
        const caught=direction<-.28?'它从背后追上来了。':direction>.38?'迎面被截住了。':'它从侧面拦住了我。'
        const advice=flags.l0Fuse?'绕过高柜，再按 R 试铃。':'先绕过高柜，甩开它再去合闸。'
        say(lost==='found'?'它搜了你刚进的藏身处。先切断视线。':caught+advice,30)
      }
      f.pressure=hunter.pressure
      distress(f,reduced)
    }else if(f.porter.visible){
      hunter.withdraw(dt,p)
      f.pressure=hunter.pressure
    }else f.pressure=0
    if(f.stage==='quiet'&&flags.l0Armed)f.lamps[2]=.84+.16*Math.cos(clock*2.1)
  }
  function step(dt:number,input:StoryInput={}) {
    if(!Number.isFinite(dt)||dt<=0)return f
    // Browser frame gaps are handled by the host clock. Fixed substeps keep
    // interaction edges and interception tests stable at either 30 or 120 Hz.
    while(dt>1e-8){
      const d=Math.min(fixedStep,dt)
      tick(d,input)
      wasUse=!!input.use;wasBell=!!input.bell
      lastX=p.x;lastZ=p.z;dt-=d
    }
    f.objective=note()
    return f
  }
  f.objective=note()
  return {
    get changingShelter(){return !!hiding&&!hiding.settled},
    frame:f, step, retry,reduce(value){reduced=value},
    setSolids(boxes) {nav=navigation(boxes);hunter.setNav(nav)},
    save:()=>({version:1,clue,complete:!!flags.l0C,seen:!!flags.l0Seen,chase:!!flags.l0Chase,fuse:!!flags.l0Fuse,key:!!flags.l0Key,checked:!!flags.l0Checked,
      active:flags.l0Chase?{time:f.time,bell:f.bell,signal:f.signal,hunter:hunter.snapshot()}:undefined})
  }
}
