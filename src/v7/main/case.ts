import {dispatchReturn} from './dispatch'
import {focusFrame,type Focus} from './focus'
import {type Floor,type Flags,type Pose,allowed} from '../shared/world'
import type {XYZ} from '../shared/kit'
import {trailTargets} from './pools/trail'
import {button} from './hotel/service-call'
import {diveLadders,sunLadders,type PoolLadder,poolActions as pool} from './pools/data'

export const opening='7 月 18 日，清晨 6 时 40 分。丹尼尔·默瑟昨天进馆核查呼救线，整夜未归。门卫递来一张转存单。'
export const firstNote='「原带在 04 机。备份今早送到更衣室，17 号柜。」'
export const ending='两声敲击，一声刮擦。总机在 16 日收到的呼救，录下了默瑟 17 日落水时的声音。他赶来营救的人是自己。'
export const lastNote='你交回原带和铜牌，拔下 00 号线。搜救登记簿上，默瑟的归还栏仍空着。'
export const evidence=[
  ['tape','17 号转存带','7 月 18 日零点转存。带盒里卡着一截红绳，带脊上写着「B1 资料室」。'],
  ['night','隔夜派工单','背面写着「推车进梯，出来没有掉头」。'],
  ['deep','08 号检修记录','水深二十四米。水下留着一尊断像，水尺上的旧水痕却高过池沿。'],
  ['tracks','池底轮印','双轮从低拱下穿过去。轮距与门卫的录像车吻合，台阶上粘着湿透的档案纸。'],
  ['preview','资料室留底画面','默瑟推车转上办公层的检修梯。声道已被覆盖，得找 17 号柜的转存带。'],
  ['record','录像声道','7 月 16 日，两声急敲，一声长刮。第二天的画面里，默瑟才推着录像车经过卷门。'],
  ['repair','拆机回执','西门话机在四年前就已拆线。'],
  ['call','西门来电','7 月 16 日，23:10:32。听筒里传来两次金属撞击，一声刮擦。'],
  ['letter','退信','「041，丹尼尔·默瑟。」信封已经湿透。理赔科门口有一道水迹。'],
  ['clinic','急救登记簿','17 日送到医务室的，只有一台摄像机。签收人是默瑟。'],
  ['paper','06 总机纸带','7 月 16 日 23:10:32，00 号池呼救线来电。这条线停用了四年。'],
  ['ledger','值班簿第 142 页','默瑟独自签入，归还栏空白。「推车进梯，出来不用掉头。」镜边的扶手少了一截。'],
  ['master','04 机原带','17 日 23:10:32。默瑟俯身打捞，铜牌两次碰栏，红绳挂住了。他沉了下去，镜头里只剩一根绷直的绳子。'],
  ['badge','041 号铜牌','两道磕痕，一条长划痕。这里的水只有七十厘米深。'],
] as const
export const verified=(f:Flags)=>!!(f.record||f.call||f.paper)
export const complete=(f:Flags)=>!!(f.badge&&f.master&&verified(f))
const messages:Record<string,string>={
  power:'卸货卷帘开始上升。头顶也响了一次。办公东梯的上行灯由红转绿。',
  drain:'排水机启动了。天井池水线下露出低拱，淤泥里有两道很深的车辙。',
  mirror:'镜子向两边滑开。两道轮印直穿轿厢，没留下一点掉头的痕迹。',
  paper:'总机纸带上印着 7 月 16 日。回线接通，后梯防火门的锁舌弹开了。',
  waterdoor:'水痕在地毯边缘停住了。布草车的脚轮上缠着湿红绳。身后已经没有门。',
  redial:'最后一个数字刚落下，听筒里的脚步就出现在身后。这里又是访客登记处。',
  dispatch:'身后只剩一道墙。派工单上的桌号和面前的分拣台一模一样。',
}
export function evidenceText(key:string,f:Flags){
  const note=evidence.find(([k])=>k===key)?.[2]||''
  if(key==='night')return '背门通地下分拣台。'+dispatchReturn(f)+note
  if(key==='preview'&&f.tape)return '留底里，默瑟推车上了检修梯。现在能用 17 号转存带核对声道。'
  return key==='badge'&&f.master&&f.badge?note+'原带里那两声撞击，接着是长长的一声刮擦。':note
}
export function textFor(key:string,f:Flags={}){
  return messages[key]||evidenceText(key,f)
}
export const clues:Record<string,string>={
  party:'桌布下没有轮子。席卡背面写着「188 中庭，过连桥，认准 05 总台」。',
  bridge:'中庭里只有脚轮打颤的声音。从 05 总台那边传来的。',
  clock:'钟停在 23:10:32。',
  camera:'04 机的红灯还亮着。',
  linen:'红绳绞进了布草车的脚轮。轮子仍朝着前方。',
  wet:'档案纸泡得发胀。墙上那只双控开关接着复印间的灯。',
  back:'头顶的电传声响了两下，停住了。',
  med:'湿痕在床脚断了。急救登记簿还摊在桌上。',
  abyss:'08 号池。看向对岸，刻度一直延伸到二十四米。',
  switch:'橙色电缆一直通到带录像标记的闸箱。',
}
// Clues belong to the place, even if the last piece of evidence was
// collected in the next room. Retire instructions the player has followed.
const answered:Record<string,string>={
  party:'ledger',bridge:'ledger',camera:'master',wet:'copy',back:'paper',
  med:'clinic',abyss:'deep',switch:'power'
}
export function clueFor(room:string,f:Flags){
  const solved=answered[room]
  return Object.hasOwn(clues,room)&&!(solved&&f[solved])?clues[room]:''
}
export function nextNote(floor:Floor,f:Flags,room:string){
  if(f.done)return '搜救记录仍未结案。'
  if(floor==='P−1'&&f.diving)return '按空格上浮，按 C 下潜。池壁两端都有爬梯。'
  if(floor==='P−1'){
    if(!f.tape)return room==='lock'?'转存单上写着 17 号柜。':'日光大厅隔壁是 04 更衣室。转存带在 17 号柜。'
    if(!f.drain)return '更衣室里有只滴水的手轮。'
    if(f.power&&!f.master)return '08 号池水尺背后亮起了一条细缝。'
    if(!f.tracks)return room==='lane'?'台阶上粘着几张湿纸。回头看看从低拱下过来的轮印。':'下到天井池底，看看低拱下的车辙。'
    return '从高台的 B 梯回档案室，或走日光大厅旁的 A 梯。'
  }
  if(floor==='B−2'){
    if(!f.power)return room==='tv'?'穿过两排铁柜回配电通道。橙线尽头就是录像回路。':
      room==='switch'?'跟着橙线穿过铁柜间的空隙，找录像回路的闸箱。':'穿过管道间和车库，沿电缆去北侧配电通道。'
    if(!f.record&&(f.tape||!f.preview)){
      const door=room==='switch'?'闸箱右边的亮门通录像资料室。':room==='tv'?'':'配电通道尽头的黄牌写着 B1 VIDEO CONTROL。'
      return door+(f.tape?'把 17 号转存带放进录像机。':'录像机里还留着一段画面。')
    }
    if(room==='tv')return '先回闸箱，沿橙线回车库。穿过 02 管道间，上 C 梯。'
    if(room==='pipe')return '上 C 梯回办公室。同一个平台还有一扇通北楼的卷门。'
    return (room==='switch'?'沿橙线回车库，':'')+'穿过 02 管道间上 C 梯。平台的 D 梯通北楼。'
  }
  if(floor==='N+1'){
    if(!f.paper)return room==='pbx'?'电传机还在响。机柜背后有一卷纸带垂到了地上。':'沿电传声找 06 交换机房。'
    return '沿设备回廊走过 D 梯口，直行到 F 梯上旅馆。总机旁的 E 梯可回办公室。'
  }
  if(floor==='H+2')return complete(f)?'回 05 总台，把原带和来电时间对齐。':
    f.master&&f.badge?'从客房走 F 梯下北楼，核对 06 总机上的日期。':
    f.mirror?'走进镜墙后的电梯，查看背面的出口。':f.ledger||f.night?'沿镜墙摸到扶手中断的地方。':'在 05 总台找默瑟签过的值班簿。'
  if(floor==='00'){
    if(!f.master)return '取回北岸 04 机的原带。'
    if(!f.badge)return room==='cord'?'红绳系在临海扶手上，绳尾垂着一块铜牌。':'沿池边到南岸，穿过壁灯旁的门。临海扶手上缠着红绳。'
    return '坐贯通电梯回 05 总台。'
  }
  return ''
}
type Mark={id:string;room:string;at:XYZ;name:string;delay:number;range:number;hint?:string;ladder?:PoolLadder}
export const locations:Record<string,XYZ>={
  tape:pool.tape,drain:pool.valve,tracks:pool.tracks,deep:pool.gauge,waterdoor:pool.waterdoor,
  power:[-7.9,1.55,-11.67],record:[18.15,1.05,-10.45],paper:[-14.91,1.038,3.625],
  letter:[-25.756,.921,-7.386],clinic:[6.392,1.11,-1.935],
  hotelBell:button,ledger:[6,1.18,5.631],finish:[8.586,1.234,5.63],mirror:[3.82,1.167,15.17],
  master:[-8.48,1.55,-9.43],badge:[7.56,.46,13.86],
}
export const events:Record<string,string[]>={
  'P−1':['tape','drain','deep','waterdoor','tracks','dive','ladder'],
  'B−2':['power','record','preview'],'H+2':['ledger','mirror','finish','hotelBell'],'N+1':['paper','letter','clinic'],'00':['master','badge'],
}
// Use the parts a visitor can identify and operate. All boxes are in
// floor-local metres relative to the engagement points above. A view of
// the 041 knot, the 06 paper roll or the lower CRT can be enough even
// when the actual hand position is just below the edge of the film.
const controls={
  tape:[[.164,.128,.057],[.095,.14,.078,-.136,-.04,-.68],[.109,.081,.072,-.426,.726,-.421]],
  drain:[[.53,.53,.065]],deep:[[.012,.24,.419]],
  waterdoor:[[.071,.183,.143],[.065,.086,.35,.055,.525,-.469]],
  tracks:[],
  dive:[[.345,.43,.108,0,.42]],ladder:[[.345,.859,.089,0,-.164]],
  power:[[.178,.208,.111,0,.128,-.117]],
  record:[[.335,.092,.052],[.443,.305,.071,0,.51,-.063]],
  // A player facing 041 can see the gold edge of the jack without
  // seeing the socket. Start only with the jack or transport in frame.
  hotelBell:[[.063,.046,.063,0,-.036]],
  ledger:[[.326,.025,.209]],finish:[[0,0,0],[0,0,0,-.449,.047,.005]],
  paper:[[.194,.451,.048,0,-.39,.02],[.394,.073,.136,0,.146,-.347]],
  letter:[[.158,.021,.132]],clinic:[[.217,.034,.151]],
  mirror:[[.129,.155,.042]],
  master:[[.216,.095,.044]],badge:[[.096,.324,.102,0,.254,.054]]
} satisfies Record<string,Focus[]>
type Control=keyof typeof controls|'preview'
export function interaction(room:string,p:Pose,eye:number,f:Flags,clear:(v:XYZ)=>boolean,time=0,zoom=1,held=''):Mark|undefined{
  const {visible,cp,sp,sy,cy,half}=focusFrame(p,zoom)
  let nearest:Mark|undefined,score=Infinity
  function add(id:Control,name:string,delay=.53,hint='',range=1.91,at=locations[id],ladder?:PoolLadder,visibleParts?:Focus[]){
    if(!at)return
    const [x,y,z]=at,dx=x-p.x,dy=y-p.y-eye,dz=z-p.z
    const d=Math.hypot(dx,dz)
    const active=held===id
    if(d>range||Math.abs(dy)>2.23)return
    // Keep the climb on the ladder axis. Recessed buttons and tape
    // transports face +Z, the service record faces +X. From far enough
    // around the side their controls are hidden behind the end plates.
    if(ladder&&Math.abs(dx*ladder.nz-dz*ladder.nx)>.59)return
    const key=id==='preview'?'record':id
    if((key==='master'||key==='record'||key==='finish'||key==='paper')&&-dz<.25*d)return
    if(key==='deep'&&-dx<.2*d)return
    const below=id==='tracks'&&d<.72&&sp<-.85
    const aim=below?1:-(sy*dx+cy*dz)/Math.max(.001,d)
    if(aim<.42||key==='hotelBell'&&aim<.916)return
    const height=half*(active?1.08:1)
    const bounds=visibleParts??controls[key]
    if(!bounds.some(b=>visible(dx,dy,dz,height,b)))return
    // A nearby desk object should not steal a deliberate look across
    // the counter. Rank by 3D angular error with a small bias for reach,
    // keeping an existing grip until the target or sightline is lost.
    const alignment=(cp*aim*d+sp*dy)/Math.max(.001,Math.hypot(d,dy))
    // Holding prefers the same action, including its closest visible
    // fragment when the camera pans from the treads to the soaked paper.
    const candidate=(active?-4:0)+1-alignment+.04*d
    if(candidate>=score||!clear(at))return
    score=candidate;nearest={id,room,at,name,delay,hint,range,ladder}
  }
  if(room==='lock'){
    if(!f.tape)add('tape','打开 17 号柜，取出转存带')
    if(!f.drain)add('drain','转动排水手轮',1.32)
  }else if((room==='well'||room==='lane')&&f.drain&&!f.tracks){
    // Following the pair through the low arch is a single action. Its
    // progress can pass between two visible stamps while the eye moves.
    for(const t of trailTargets())add('tracks',t.paper?'核对湿纸和轮印':'查看池底的双轮印',.27,'',
      t.paper?2.1:3.22,t.at,undefined,t.bounds)
  }else if(room==='sun'){
    const wet=p.y<-.95
    for(const l of sunLadders){
      const side=l.nx*(p.x-l.x)+l.nz*(p.z-l.z)
      if((wet?1:-1)*side<.16||Math.abs(side)>1.995)continue
      // From the tank the front faces of the upper rungs are within reach,
      // even while submerged in a crouch. From dry tile aim at the hoops.
      const offset=wet?.268:.144,h=wet?Math.max(-.57,Math.min(.085,p.y+eye)):.69
      const at:XYZ=[l.x+l.nx*offset,h,l.z+l.nz*offset]
      const rise=wet?.83:.405,span=wet?.108:.322
      const focus:Focus=[l.nx?span:.337,rise,l.nz?span:.337,0,(wet?-.14:.425)-h]
      add(wet?'ladder':'dive',wet?'沿爬梯上岸':'沿爬梯下水',.44,'',wet?1.65:1.93,at,l,[focus])
    }
  }else if(room==='abyss'){
    if(!f.deep)add('deep','翻看 08 号检修记录',.4)
    add('waterdoor','推开旧水痕下的门缝',.77,allowed('waterdoor',f,room)?'':'旧水痕下刻着「泵房排水 · B1 录像回路」')
    for(const l of diveLadders){
      if(f.diving&&p.y<=-2.46)continue
      const at:XYZ=[l.x,-.08,f.diving?l.z+.268*l.nz:(l.deck[2]+l.wet[2])*.5]
      add(f.diving?'ladder':'dive',f.diving?'沿爬梯上岸':'沿爬梯下水',.44,'',1.76,at,l)
    }
  }else if(room==='switch'&&!f.power)add('power','合上录像回路',.93)
  else if(room==='tv'&&!f.record)add(f.tape?'record':'preview',f.tape?'播放 17 号转存带':'倒回监视器里的留底画面',.72,
    !f.power?'录像机断电 · 回配电通道找橙线':f.preview&&!f.tape?'缺少 17 号转存带':'',2.06,locations.record)
  else if(room==='tv'&&f.record&&f.power&&time-(f.deckStart??0)>8)add('record','重看 17 号转存带',.55,'',2.06)
  else if(room==='pbx'&&!f.paper)add('paper','抽出 06 总机纸带，接通回线',.79)
  else if(room==='post'&&!f.letter)add('letter','翻过湿透的信封')
  else if(room==='med'&&!f.clinic)add('clinic','查阅急救登记簿')
  else if(room==='front'){
    if(!f.done)add('hotelBell','按服务铃',0,'',1.44)
    if(!f.ledger)add('ledger','翻到值班簿第 142 页')
    if(!f.mirror)add('mirror','按下扶手旁的第二个开门键',.57)
    if(!f.done)add('finish','对齐两段录音，拔下 00 号线',1.43,
      complete(f)?'':!f.master?'放音机空着 · 还没有找到 04 机原带':!f.badge?'登记单上还少了 041 号铜牌':'来电日期不详 · 核对北楼总机纸带')
  }else if(room==='camera'&&!f.master)add('master','退下 04 机原带',.86)
  else if(room==='cord'&&!f.badge)add('badge','沿红绳捞起铜牌',.92)
  return nearest
}
