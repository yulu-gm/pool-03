import { contactSound, roomTone } from '../../roomTone'
import type { AcousticRoom } from '../../acoustics'
import { random } from '../../galleria/kit'
import calls from '../../../assets/calls.mp3?url'
import steps from '../../../assets/steps.mp3?url'
import fan from '../../../assets/plant.mp3?url'
import casters from '../../../assets/casters.mp3?url'
import sky from '../../../assets/sea.mp3?url'
import drops from '../../../assets/droplets.mp3?url'
import times from '../../calls.json' with {type:'json'}
import { world,type Floor } from './world'
import type { Cue, Frame, Mix, Pose } from './contract'
import type { Ground } from './body'
import type { XYZ } from './space'

type Take=[clip:keyof typeof times,level:number,rate:number,length?:number,offset?:number]
const sheet:Record<string,Take>={
  ring:['phone',.77,.92],pickup:['liftPhone',.87,1],knock:['knock',.83,.89,.186],
  scrape:['drag',.59,.94,1.61,.087],shutter:['switch',.67,1.54,.43],
  gate:['door',.64,1.07,2.81],switch:['switch',.76,.89,.77],
  locker:['creak',.58,1.33,1.24],cloth:['rustle',.62,1.11],caught:['gasp',.42,1.04,2.34],
  record:['load',.53,1.12,.73],bell:['ringlet',.83,.914],
  rewind:['rewind',.57,.99,2.17],alarm:['bell',.68,1,2.95],key:['brass',.66,1,1.21],
  search:['rustle',.62,.79],win:['brass',.71,.89],breath:['breath',.26,.83],
  door:['door',.62,.98],dial:['switch',.33,1.3,.26],
}
const sources={calls,steps,fan,casters,sky,drops}
type Source=keyof typeof sources
type Voice={at:XYZ;floor:Floor;gain:GainNode;filter:BiquadFilterNode;pan:StereoPannerNode;
  level:number;ear:number;cut:number;kind:string}
const clamp=(x:number)=>Math.max(-1,Math.min(1,x))

// Use the V6.3 heel/toe impulse and the three measured decay bands. Early
// reflections are estimated along the four axes up to the first solid,
// so that a doorway lets the step ring into the next room.
function acoustic(p:Pose,mix:Mix,g:Ground):AcousticRoom {
  const span=(x:number,z:number)=>{
    const ahead=(d:number)=>g.sight([p.x,p.z],[p.x+x*d,p.z+z*d],p.y+1.21,true)
    let a=.0,b=1
    while(b<16&&ahead(b)){a=b;b*=2}
    for(let j=0;j<4;j++){const t=(a+b)/2;if(ahead(t))a=t;else b=t}
    return Math.max(.34,b)
  }
  const surfaces=[span(-1,0),span(1,0),span(0,-1),span(0,1)]
  const width=surfaces[0]+surfaces[1], length=surfaces[2]+surfaces[3]
  const height=Math.max(2.21,(mix.height??3.83)-p.y)
  const foot=mix.surface==='concrete'?'slab':mix.surface
  const open=mix.outside,brightness=foot==='carpet'?.39:.75
  const returns=surfaces.map((d,i)=>{
    const path=Math.hypot(1.38,2*d)
    const pan=[-Math.cos(p.yaw),Math.cos(p.yaw),Math.sin(p.yaw),-Math.sin(p.yaw)][i]
    return {seconds:(path-1.38)/343,level:(foot==='carpet'?.21:.47)/path,pan:pan*.79,cutoff:6150*brightness/(1+.038*path)}
  })
  returns.push({seconds:2*(height-1.54)/343,level:.247/height,pan:0,cutoff:4130*brightness})
  return {width,length,height,foot,volume:width*height*length,open,rt60:.271+3.33*mix.reverb,
    brightness,wetLevel:.169+mix.reverb*.68,returns}
}

function system(p:Pose) {
  const ac=new AudioContext({latencyHint:'interactive'})
  const output=ac.createGain(),bus=ac.createGain(),level=ac.createDynamicsCompressor()
  const meter=ac.createAnalyser()
  meter.fftSize=1024
  level.threshold.value=-10
  level.ratio.value=4
  level.knee.value=9
  bus.connect(level).connect(output).connect(meter).connect(ac.destination)
  const room=roomTone(ac,bus)
  const bank:Partial<Record<Source,AudioBuffer>>={}
  const voices=new Set<Voice>()
  const rng=random(9179)
  // Interrupted North American dial tone from the disused service set.
  const line=ac.createBuffer(1,Math.ceil(1.91*ac.sampleRate),ac.sampleRate)
  const tone=line.getChannelData(0)
  for(let i=0;i<tone.length;i++){
    const t=i/ac.sampleRate, a=Math.PI*2*t
    const b=Math.max(0,Math.min(1,(Math.abs(t-.62)-.041)*96,(Math.abs(t-1.45)-.083)*91))
    tone[i]=.147*b*(Math.sin(350*a)+Math.sin(440*a))+.008*(rng()-.5)
  }
  const fanSend=ac.createGain(),skySend=ac.createGain(),motor=ac.createBiquadFilter()
  fanSend.gain.value=skySend.gain.value=0
  motor.type='lowpass'
  motor.Q.value=.33
  motor.frequency.value=930
  fanSend.connect(motor).connect(bus)
  skySend.connect(bus)
  let last=-1,ground:Ground|undefined,eye=1.586,step=-1,hidden=false
  let events=0,footfalls=0,failed=0,closed=false
  const queue:{cue:Cue;t:number}[]=[]
  function loop(buffer:AudioBuffer,dest:AudioNode) {
    const src=ac.createBufferSource()
    src.buffer=buffer
    src.loop=true
    src.connect(dest)
    src.start()
  }
  for(const [key,url] of Object.entries(sources)) {
    void fetch(url).then(res=>{
      if(!res.ok)throw Error('HTTP '+res.status)
      return res.arrayBuffer()
    }).then(buf=>ac.decodeAudioData(buf)).then(buffer=>{
      if(closed)return
      bank[key as Source]=buffer
      if(key==='fan')loop(buffer,fanSend)
      if(key==='sky')loop(buffer,skySend)
    }).catch(()=>{if(!closed){failed++;console.warn('V7 audio unavailable: '+key)}})
  }
  function locate(v:Voice, first=false) {
    const [ax,ay,az]=world(v.floor,v.at),[x,y,z]=world(p.floor,[p.x,p.y+eye,p.z])
    const dx=ax-x, dz=az-z, planar=Math.hypot(dx,dz)
    const distance=Math.hypot(planar,ay-y)
    const [u,,w]=v.at
    const short=Math.min(1,.47/Math.max(.01,planar))
    const other=v.floor!==p.floor
    const blocked=other||!ground?.sight([p.x,p.z],[u+(p.x-u)*short,w+(p.z-w)*short],p.y+Math.min(eye,1.45),true)
    const near=v.ear!==0
    const voice=v.kind==='ring'||v.kind==='alarm'
    const power=near?1:1/(1+Math.pow(distance/(voice?11:5.61),1.3))
    const left=(dx*Math.cos(p.yaw)-dz*Math.sin(p.yaw))/Math.max(1.02,planar)
    const pan=near?v.ear:left*(blocked?.51:.87)
    const curtain=near?1:(other?.087:blocked?.43:1)*(hidden?.62:1)
    const cutoff=near?3620:hidden?836:blocked?1130:Math.min(14670,16350/(1+.038*distance))
    const set=(a:AudioParam,val:number)=>{
      if(first)a.value=val
      else a.setTargetAtTime(val,ac.currentTime,.036)
    }
    set(v.gain.gain,power*v.level*curtain)
    set(v.filter.frequency,Math.min(v.cut,cutoff))
    set(v.pan.pan,clamp(pan))
  }
  function emit(cue:Cue,retry=true) {
    if(closed)return
    let take:Source='calls', rate=1, duration=0, offset=0, gain=1, cut=17800
    const kind=cue.sound
    if(kind==='line'){
      duration=line.duration
      cut=2920
    } else if(kind==='wheels'){
      take='casters'
      duration=.91
      rate=.89+rng()*.09
      gain=.54
      offset=rng()*.54
    } else if(kind==='heavy'){
      take='steps'
      rate=.647+rng()*.063
      gain=.87
      offset=Math.floor(rng()*6)*.75+.011
      duration=.504
      cut=3100
    } else if(kind==='drip'){
      take='drops'
      rate=.69+rng()*.24
      gain=.28
      offset=Math.floor(rng()*4)*.25+.017
      duration=.204
    } else {
      const info=sheet[kind]
      if(!info)return
      const [clip,amp,pace,span,from=0]=info
      offset=times[clip][0]+from
      duration=span??times[clip][1]-from
      gain=amp
      rate=pace
    }
    const buffer=kind==='line'?line:bank[take]
    if(!buffer){
      if(retry&&queue.length<12)queue.push({cue,t:ac.currentTime})
      return
    }
    events++
    if(kind==='dial')dial()
    const src=ac.createBufferSource(),fade=ac.createGain()
    src.buffer=buffer
    src.playbackRate.value=rate
    const ear=cue.stereo??0
    const v:Voice={at:cue.at,floor:p.floor,gain:ac.createGain(),filter:ac.createBiquadFilter(),
      pan:ac.createStereoPanner(),level:(cue.gain??1)*gain,ear,cut,kind}
    v.filter.type='lowpass'
    v.filter.Q.value=.46
    src.connect(fade).connect(v.filter).connect(v.gain).connect(v.pan).connect(bus)
    if(!ear)v.pan.connect(room.input)
    locate(v,true)
    voices.add(v)
    const length=Math.min(duration,buffer.duration-offset),t=ac.currentTime
    if(length<=0){voices.delete(v);return}
    fade.gain.setValueAtTime(0,t)
    fade.gain.linearRampToValueAtTime(1,t+.008)
    fade.gain.setValueAtTime(1,t+Math.max(.01,length/rate-.036))
    fade.gain.linearRampToValueAtTime(0,t+length/rate)
    src.start(t,offset,length)
    src.onended=()=>{
      voices.delete(v)
      src.disconnect();fade.disconnect();v.gain.disconnect();v.pan.disconnect();v.filter.disconnect()
    }
  }
  // Telephone keypad row/column frequencies for the marked extension.
  function dial(){
    for(const [i,pair] of [[941,1336],[770,1209],[697,1209]].entries())for(const f of pair){
      const beep=ac.createOscillator(),amp=ac.createGain()
      const t=ac.currentTime+.152*i
      beep.frequency.value=f
      amp.gain.setValueAtTime(0,t)
      amp.gain.linearRampToValueAtTime(.047,t+.007)
      amp.gain.setValueAtTime(.047,t+.088)
      amp.gain.linearRampToValueAtTime(0,t+.1)
      beep.connect(amp).connect(bus)
      beep.start(t);beep.stop(t+.12)
      beep.onended=()=>{amp.disconnect();beep.disconnect()}
    }
  }
  function sync(f:Frame,mix:Mix,g:Ground,leg:number,inCover:boolean) {
    if(closed||ac.state!=='running')return
    ground=g;eye=f.eye;hidden=inCover
    const t=ac.currentTime
    if(t-last>.044||leg) {
      const space=acoustic(p,mix,g)
      room.tune(space,+hidden)
      for(const v of voices)locate(v)
      fanSend.gain.setTargetAtTime((hidden?.111:.275)*mix.hum,t,.338)
      skySend.gain.setTargetAtTime(.131*mix.outside,t,.55)
      motor.frequency.setTargetAtTime(hidden?430:782+mix.hum*1370,t,.156)
      if(leg&&bank.steps&&!hidden) {
        const pick=Math.floor(rng()*5)
        step=pick>=step?pick+1:pick
        contactSound(ac,bus,room,bank.steps,step,space.foot,space,
          {side:leg,pace:f.speed,impulse:.713+f.speed*.062,water:0},rng)
        footfalls++
      }
      last=t
      const pending=queue.length
      for(let i=0;i<pending;i++){
        const note=queue.shift()!
        if(t-note.t>.53)continue
        if(bank.calls&&bank.casters&&bank.steps)emit(note.cue,false)
        else queue.push(note)
      }
    }
  }
  const block=new Float32Array(meter.fftSize)
  function stats() {
    meter.getFloatTimeDomainData(block)
    return {state:ac.state,banks:Object.keys(bank),failed,footfalls,events,playing:voices.size,
      sources:[...voices].map(v=>({kind:v.kind,pan:v.pan.pan.value,level:v.gain.gain.value,hz:v.filter.frequency.value})),
      rms:ac.state==='running'?Math.sqrt(block.reduce((s,v)=>s+v*v,0)/block.length):0}
  }
  return {sync,emit,stats,enable(active:boolean) {
    if(!closed)void (active?ac.resume():ac.suspend()).catch(()=>{})
  },dispose(){closed=true;void ac.close().catch(()=>{})}}
}

export function sound(p:Pose) {
  let device:ReturnType<typeof system>|undefined,enabled=false
  function set(on:boolean) {
    enabled=on
    if(enabled && !device && typeof AudioContext!=='undefined') {
      try{device=system(p)}catch{console.warn('V7 audio device unavailable')}
    }
    device?.enable(enabled)
  }
  return {set,stats:()=>device?.stats(),emit:(q:Cue)=>{if(enabled)device?.emit(q)},
    sync:(...a:Parameters<ReturnType<typeof system>['sync']>)=>{if(enabled)device?.sync(...a)},
    dispose:()=>device?.dispose()}
}
