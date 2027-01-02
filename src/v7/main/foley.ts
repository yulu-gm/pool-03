import {sumpPhase} from './pools/spout'
import {bleed,hits} from './plant/pressure'
import {fileLeak} from './continuity'
import type {XYZ} from '../shared/kit'
import type {Ambience} from '../shared/registry'
import {frame,rooms,roomAt,type Flags,type Floor,type MainRoom,type Pose} from '../shared/world'
import {locations} from './case'
import {hallLights} from './structure/ceiling'

export interface AcousticFrame {
  floor:Floor; room:string; flags:Flags; motion:Flags; dt:number; clock:number; lamps?:number[]
}
export type FloorSound='carpet'|'vinyl'|'hard'|'stone'
type Profile=[FloorSound,number,number,number] // contact, reflections, RT60 (s), room bed relative to the floor
// The floor finishes match structure/shell and the level overrides. Carpet and
// fittings absorb air; the two tall, hard courtyards have a longer decay.
export const profiles:Record<MainRoom,Profile>={
  desk:['carpet',.12,.60,1], west:['vinyl',.22,.93,.87], copy:['vinyl',.15,.71,1.03],
  wet:['vinyl',.24,1.12,.68], cloth:['vinyl',.09,.39,.70], hall:['carpet',.18,.83,.96],
  gate:['vinyl',.24,1.14,.80], meet:['carpet',.11,.45,.89], stair:['vinyl',.21,1.02,.74],
  ghost:['vinyl',.16,.82,.40], typing:['carpet',.102,.55,.91], tea:['vinyl',.19,.73,.92],
  wait:['carpet',.13,.58,.78],
  sun:['stone',.45,2.94,1], lock:['stone',.31,1.62,.67], well:['stone',.41,2.39,.87],
  lane:['stone',.46,2.92,.65], columns:['stone',.39,2.34,.83], deck:['stone',.32,1.96,.66],
  abyss:['stone',.51,3.75,1.03],
  bay:['hard',.41,2.38,.86], switch:['vinyl',.24,1.48,.67], tv:['vinyl',.19,1.04,.61],
  pipe:['hard',.36,1.89,1], ramp:['hard',.43,2.26,.80],
  post:['vinyl',.15,.76,.89], claim:['vinyl',.14,.82,.86], med:['stone',.24,1.12,.69],
  north:['carpet',.12,.59,.88], pbx:['stone',.195,.89,1.08], back:['hard',.29,1.41,.97],
  south:['carpet',.15,.83,.91],
  guest:['carpet',.13,.73,.91], party:['carpet',.17,.91,.69], court:['stone',.45,3.04,1],
  front:['stone',.27,1.16,.89], bridge:['stone',.39,2.43,.83], linen:['carpet',.09,.45,.72],
  clock:['stone',.27,1.39,.67], moon:['stone',.34,2.39,.88], camera:['stone',.25,1.52,.72],
  cord:['stone',.14,.79,1.26],
}
export function roomSound(a:Ambience,s?:AcousticFrame){
  const profile=s&&!s.floor.startsWith('M')&&profiles[s.room as MainRoom]
  if(!profile||!s)return a
  const {flags,motion}=s
  const [,wet,decay,gain]=profile
  let level=a.gain*gain
  if(s.floor==='L0'){
    if(s.room==='hall'&&s.lamps?.length)level*=.20+.80*s.lamps.reduce((sum,x)=>sum+x,0)/s.lamps.length
    if(s.room==='hall'||s.room==='typing'||s.room==='tea')level*=motion.fuse===0?.32:1
    if(flags.l0Hide)level*=.68
  }else if(s.floor==='B−2')level*=.56+.44*(motion.power||0)
  else if(s.room==='well')level*=1-.36*(motion.drain||0)
  return {bed:s.room==='clock'?'clock' as const:a.bed,wet,decay,gain:level}
}

const axes=new Map<Floor,ReturnType<typeof frame>>()
function axis(f:Floor){
  let r=axes.get(f)
  if(!r)axes.set(f,r=frame(f))
  return r
}
const open=(key:string,m:Flags)=>{
  switch(key){
    case 'ghosthall':case 'ghostcloth':case 'copywet':return (m[key]??0)>.29
    case 'welllane':return m.drain>.46
    case 'bayramp':return m.power>.39
    default:return true
  }
}
// A blocked ray can still be heard around a corner. Trace up to three actual
// door mouths. A muted sound through structure keeps its true direction.
// A louder sound coming through an aperture points to the first turn.
export function indirect(s:AcousticFrame,p:Pose,at:XYZ,mirror=false,eye=1.58){
  const room=rooms[s.room as MainRoom]
  if(!room||room.f!==s.floor)return null
  const f=axis(s.floor),[u,v,w]=f.local(...at)
  const source=roomAt(s.floor,u,w)
  if(!source||source===s.room)return null
  const [x,y,z]=f.local(p.x,p.y,p.z)
  if(mirror&&room.id==='bridge'&&source==='front'){
    // In 07 the regular path arrives through the atrium behind the visitor.
    // The anomalous cart instead reaches the gallery through the two *fixed*
    // transoms. Trace the virtual axle beyond the mirror, constrain each
    // crossing to its glazing and attenuate the upper band through both panes.
    const end=2*15.199-w
    const span=(t:number,a:number,b:number)=>Math.max(a,Math.min(b,t))
    const k=(.7-z)/(end-z)
    const X=span(x+(u-x)*k,12.12,17.33),Y=span(y+eye+(v-y-eye)*k,2.826,3.55)
    const h=(X-11.2)/(X-u)
    const Z=span(.7+(end-.7)*h,1.279,6.46),H=span(Y+(v-Y)*h,2.261,3.49)
    const length=Math.hypot(X-x,Y-y-eye,.7-z)+Math.hypot(11.2-X,H-Y,Z-.7)+Math.hypot(u-11.2,v-H,end-Z)
    return {mouth:f.world(X,Y,.7),length,bends:2,glazed:true}
  }
  let best=Infinity,mouth:XYZ|undefined,bends=1
  for(const d of room.doors){
    if(d.tag||!open(d.key,s.motion))continue
    const l=Math.hypot(d.x-x,d.z-z)
    const take=(length:number,n:number)=>{
      if(length>=best)return
      best=length;bends=n;mouth=f.world(d.x,1.6,d.z)
    }
    if(d.o===source)take(l+Math.hypot(d.x-u,d.z-w,v-1.6),1)
    else for(const e of rooms[d.o as MainRoom]?.doors??[]){
      if(e.tag||e.o===room.id||!open(e.key,s.motion))continue
      const next=l+Math.hypot(e.x-d.x,e.z-d.z)
      if(e.o===source)take(next+Math.hypot(e.x-u,e.z-w,v-1.6),2)
      // The test bell at the west stair is three portals from the fuse.
      else if(next<best)for(const k of rooms[e.o as MainRoom]?.doors??[]){
        if(k.o===source&&!k.tag&&open(k.key,s.motion))
          take(next+Math.hypot(k.x-e.x,k.z-e.z)+Math.hypot(k.x-u,k.z-w,v-1.6),3)
      }
    }
  }
  return mouth?{mouth,length:best,bends,glazed:false}:null
}

type Mechanism='fan'|'mains'|'deck'|'flow'|'shaft'
export type Plant={id:string;part:Mechanism;at:XYZ;level:number;rate:number}
export type Detail='telex'|'rub'|'wheel'|'drop'|'contacts'|'tick'|'stuck'|'vent'
type Emit=(event:Detail,at:XYZ,gain:number,reach?:number)=>void
// Drive phase and roughness share an integer number of turns. The low and
// high bands of turbulence use a wrapped noise table, with no splice click.
export function mechanicalLoop(ac:AudioContext,part:Mechanism){
  const rate=16000,n=rate*2
  const buffer=ac.createBuffer(1,n,rate),data=buffer.getChannelData(0)
  let seed=2194,high=0,low=0
  for(let i=0;i<n;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;data[i]=seed/2147483648-1
  }
  // Warm the filters from the end of the same cycle.
  for(let i=-420;i<n;i++){
    const x=data[(n+i)%n]
    high+=.48*(x-high);low+=.046*(x-low)
    if(i<0)continue
    const t=i*(2*Math.PI/n),air=high-low
    const fault=.05*Math.sin(7*t)+.114*Math.sin(3*t)
    let y:number
    switch(part){
      case 'fan':{
        const spin=39*t+fault
        y=.056*Math.sin(6*spin)+.32*air*(.82+.15*Math.sin(5*spin))+.44*low;break
      }
      case 'mains':{
        // North American mains and the buzz of the ballast housing.
        const h=240*t
        y=.105*Math.sin(h)+.036*Math.sin(2*h+.7)+.025*Math.sin(5*h)+.068*air*(1+Math.sin(h));break
      }
      case 'shaft':{
        const h=53*t+fault
        y=.084*Math.sin(3*h)+.046*Math.sin(7*h+.5)+1.06*low+.16*air;break
      }
      case 'deck':{
        const h=60*t+fault
        y=.043*Math.sin(6*h)+.065*Math.sin(15*h+.1)+.27*air*(1+.19*Math.sin(h));break
      }
      case 'flow':{
        const pocket=.5+.31*Math.sin(7*t)+.213*Math.sin(11*t)
        y=.84*low+(.167+.29*pocket*pocket)*air;break
      }
    }
    data[i]=y
  }
  return buffer
}

// The guide can be heard from 07 before the camera sees the glass.
// Once triggered, the cart's wheel axle uses the same motion as front.ts.
// A stationary image at the end of its travel makes no rolling sound.
export function reversedCart(s?:AcousticFrame){
  if(!s||s.floor!=='H+2'||!s.flags.cartAt||s.flags.mirror)return
  const p=s.motion.backwards
  if(!(p>0&&p<.999999))return
  return {stamp:s.flags.cartAt,p,clock:s.clock,at:axis(s.floor).world(1.769,.142,7.835+6.314*p)}
}

// Intermittent, story-aware sounds are scheduled in simulation time. No
// timers advance while the camera is paused or a floor is not resident.
export function fixtures(emit:Emit){
  const due=new Map<string,number>()
  let last='',time=0,arrived=0,atClock=0,wheel:XYZ|undefined,cast=0
  function update(s:AcousticFrame,p:Pose){
    const {floor,room,motion:m,flags:g,clock}=s
    const bleeder=floor==='P−1'&&!g.drain&&sumpPhase(time).cycle<sumpPhase(clock).cycle
    const purge=floor==='B−2'&&hits(time)<hits(clock)
    const strike=Math.floor(time/fileLeak.interval)<Math.floor(clock/fileLeak.interval)
    const reset=clock<time||clock-time>1
    if(reset){due.clear();atClock=0;wheel=undefined}
    time=clock
    if(room!==last||reset){
      arrived=clock;last=room
    }
    const list:Plant[]=[]
    if(!profiles[room as MainRoom]||floor.startsWith('M'))return list
    const f=axis(floor)
    const [x,y,z]=f.local(p.x,p.y,p.z)
    function part(id:string,kind:Mechanism,point:XYZ,level:number,rate=1){
      if(level<.001||Math.hypot(x-point[0],y-point[1],z-point[2])>14)return
      list.push({id,part:kind,at:f.world(...point),level,rate})
    }
    function sound(id:string,name:Detail,point:XYZ,gain:number,range:number,initial:number,repeat:number,reach=1){
      if(Math.hypot(x-point[0],y-point[1],z-point[2])>range)return
      if(!due.has(id))due.set(id,clock+initial)
      if(due.get(id)!>clock)return
      due.set(id,clock+repeat*(.74+.52*Math.random()))
      const at=f.world(...point)
      if(id==='trolley'){wheel=at;cast=clock}
      emit(name,at,gain,reach)
    }
    if(floor==='L0'){
      const live=m.fuse!==0
      if(live){
        for(const i of [1,2,4])part('lamp'+i,'mains',[hallLights[i],3,1.2],.089*(s.lamps?.[i]??1))
        part('type-bank','mains',[11.60,1.34,9.54],.105)
      }
      part('desk-return','fan',[-13.5192,3,2.4192],.109,.96)
      part('tea-return','fan',[24.5808,3,12.0192],live?.111:.03)
      part('copier','fan',[-11.25,1.16,-9.6],g.copy?.04:.128,1.06)
      sound('spout','drop',[26.74,1.026,6.88],.17,7,.69,4.1)
      if(!reset&&strike&&(g.copy||room==='wet')&&Math.hypot(x-fileLeak.x,z-fileLeak.z)<11)
        emit('drop',f.world(fileLeak.x,fileLeak.level+.016,fileLeak.z),.33,1)
      if(m.ghosthall>.5)sound('night','wheel',[13.98,.118,-5.02],.26,21,.38,24,1.4)
      if(room==='stair'&&!g.paper)sound('fold-air','vent',[0,2.5,15.41],.13,9,1.3,10)
    }else if(floor==='P−1'){
      const d=m.drain||0
      part('intake','flow',[17.21,-.08,5.98],.127)
      part('waste','flow',[8.465,.271,9.827],.043+.32*4*d*(1-d))
      part('well-return','flow',[-4.44,-.09-1.9*d,0],.146*(1-d)+.043)
      part('tile-drain','flow',[-21.52,.058,-6.01],.106,.93)
      if(bleeder&&!reset&&Math.hypot(x-8.465,y-.282,z-9.827)<15)
        emit('drop',f.world(8.465,.282,9.827),.32,1)
      if(g.drain&&g.power)part('salt-draft','fan',locations.waterdoor,.16,.71)
      if(!g.diving)sound('deep','drop',[-22.94,-.13,-21],.25,18,1.38,5.3)
    }else if(floor==='B−2'){
      const run=m.power||0
      part('pipe','flow',[12.564,1.73,-3.452],.14+.08*run)
      part('coil','mains',locations.power,.032+.125*run)
      part('vhs','deck',locations.record,run*(g.record?.065:.196))
      part('loading','shaft',[1.09,3,11.2],.41*4*run*(1-run))
      if(!g.power)sound('coil-fault','contacts',locations.power,.61,22,.68,5.8,1.57)
      if(purge&&!reset&&Math.hypot(x-bleed.x,z-bleed.z)<11)
        emit('drop',f.world(bleed.x,bleed.impact,bleed.z),.235,1)
    }else if(floor==='N+1'){
      for(const u of [-7,-3.282,4])part('air'+u,'fan',[7.41+u,.77,6.86],.141,1+u*.007)
      part('06','mains',[-9.15,1.5,5.67],.096)
      // The coded pair can be heard through the west opening in the service
      // corridor before the paper feed itself comes into view.
      if(!g.paper)sound('paper','telex',locations.paper,1,46,.23,5.33,2.53)
      if(!g.letter)sound('post','drop',[-25.68,.96,-7.49],.102,6,1.52,5.65)
    }else if(floor==='H+2'){
      // V7H F landing. A castor moves behind the latched bedroom,
      // catches low on the door, then stops. It is not the visible cart
      // in the passage and never claims an encounter with the mirror.
      if(room==='guest'&&!g.ledger&&!g.mirror)
        sound('behind501','rub',[-24.736,.151,10.053],.73,7.92,.53,Infinity,1.92)
      if(room==='bridge'&&!g.cartAt&&!g.cartBridge&&!g.mirror)sound('trolley','wheel',[1.769,.142,15.129],.91,42,.47,29,2.39)
      if(wheel){
        // Follow the two actual marks in front of the mirrored lift.
        const t=Math.min(1,(clock-cast)/3.83)
        wheel[2]=f.world(1.769,.142,15.129-2.066*t*t*(3-2*t))[2]
        if(t===1)wheel=undefined
      }
      if(room==='linen')sound('linen','drop',[18.945,.056,5.6],.132,8,.65,5.17)
      part('lift-drive','shaft',[1.76,2.61,15.07],g.mirror?.073:.029,.8)
      part('atrium','flow',[10.165,.023,-7.35],.063,.8)
    }else if(floor==='00'){
      if(room==='clock'&&!g.master&&atClock<3){
        // The clock is stalled at 23:10:32. Two attempted steps and a jam,
        // never a continuous ticking clock with frozen hands.
        if(clock-arrived>.36+atClock){
          emit(atClock<2?'tick':'stuck',f.world(-7.9,2.19,-3.711),1.94,2.5)
          atClock++
        }
      }
      if(!g.master)part('04-motor','deck',locations.master,.198,.85)
      if(!g.badge)sound('rope','contacts',[7.54,.92,14.02],.26,11,1.26,7.12)
    }
    list.sort((a,b)=>Math.hypot(p.x-a.at[0],p.z-a.at[2])-Math.hypot(p.x-b.at[0],p.z-b.at[2]))
    list.length=Math.min(3,list.length)
    return list
  }
  return {update}
}
