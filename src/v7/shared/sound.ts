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
import { localStep,world,type Floor } from './world'
import type { Cue, Frame, Mix, Pose } from './contract'
import type { Ground } from './body'
import type { XYZ } from './space'

type Take=[clip:keyof typeof times,level:number,rate:number,length?:number,offset?:number]
const sheet:Record<string,Take>={
  ring:['phone',.77,.92],pickup:['liftPhone',.87,1],knock:['knock',.83,.89,.186],
  scrape:['drag',.59,.94,1.61,.087],shutter:['switch',.67,1.54,.43],
  gate:['door',.64,1.07,2.81],switch:['switch',.76,.89,.77],
  locker:['creak',.58,1.33,1.24],cloth:['rustle',.62,1.11],caught:['gasp',.42,1.04,2.34],
  // Both speaker channels and the distant answer use the same opening
  // stroke as the west phone. At this speed it dies before the 680 ms
  // first-floor ring delay, even when crossing right on the answer.
  record:['load',.53,1.12,.73],bell:['phone',.31,.92,.56],westEcho:['phone',.56,.92,.56],
  rewind:['rewind',.57,.99,2.17],alarm:['bell',.68,1,2.95],key:['brass',.66,1,1.21],
  search:['rustle',.62,.79],win:['brass',.71,.89],breath:['breath',.26,.83],
  door:['door',.62,.98],dial:['switch',.33,1.3,.26],
}
const sources={calls,steps,fan,casters,sky,drops}
type Source=keyof typeof sources

// A local HTML already holds the MP3 data. Parsing six data URLs through
// fetch on the opening click can block the first visible projector frame.
async function sourceBytes(url:string,signal:AbortSignal) {
  const prefix='data:audio/mpeg;base64,'
  const decoder=Uint8Array as typeof Uint8Array & {fromBase64?:(s:string)=>Uint8Array<ArrayBuffer>}
  if(url.startsWith(prefix)&&decoder.fromBase64)return decoder.fromBase64(url.slice(prefix.length)).buffer
  const res=await fetch(url,{signal})
  if(!res.ok)throw Error('HTTP '+res.status)
  return res.arrayBuffer()
}

type Voice={at:XYZ;floor:Floor;gain:GainNode;filter:BiquadFilterNode;pan:StereoPannerNode;
  level:number;ear:number;cut:number;kind:string;release?:()=>void;src:AudioBufferSourceNode}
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
  // Wall probes use floor-local axes. The listener's ears follow the
  // world camera, even on mirrored or rotated plates.
  const [rightX,rightZ]=localStep(p.floor,Math.cos(p.yaw),-Math.sin(p.yaw))
  const pans=[-rightX,rightX,-rightZ,rightZ]
  const returns=surfaces.map((d,i)=>{
    const path=Math.hypot(1.38,2*d)
    const pan=pans[i]
    return {seconds:(path-1.38)/343,level:(foot==='carpet'?.21:.47)/path,pan:pan*.79,cutoff:6150*brightness/(1+.038*path)}
  })
  returns.push({seconds:2*(height-1.54)/343,level:.247/height,pan:0,cutoff:4130*brightness})
  return {width,length,height,foot,volume:width*height*length,open,rt60:.271+3.33*mix.reverb,
    brightness,wetLevel:.169+mix.reverb*.68,returns}
}

// Keep the generator's final seed. Footsteps and wheel offsets consume
// the same sequence after the disconnected line has been synthesised.
function dialTone(rate:number) {
  const rng=random(9179)
  const tone=new Float32Array(Math.ceil(1.91*rate))
  for(let i=0;i<tone.length;i++){
    const t=i/rate, a=Math.PI*2*t
    const b=Math.max(0,Math.min(1,(Math.abs(t-.62)-.041)*96,(Math.abs(t-1.45)-.083)*91))
    tone[i]=.147*b*(Math.sin(350*a)+Math.sin(440*a))+.008*(rng()-.5)
  }
  return {rate,tone,rng}
}

type Samples={line:ReturnType<typeof dialTone>;motor:Float32Array}
// The 24 Hz drive, two claw strokes and registration click pass through
// the lamp house's spatial voice. Split its six seconds of PCM over the
// loading screen, keeping the drive phase continuous between slices.
function* samples():Generator<void,Samples> {
  const line=dialTone(48000)
  yield
  const sampleRate=24000, duration=6.12, rng=random(1887)
  const pcm=new Float32Array(Math.ceil(sampleRate*duration))
  let slow=0,phase=0
  for(let i=0;i<pcm.length;i++){
    if(i && i%sampleRate===0)yield
    const t=i/sampleRate
    const run=Math.min(1,t/.31,(duration-t)/.48)
    phase+=run*24/sampleRate
    const frame=phase%1
    const hiss=rng()-.5
    slow=.82*slow+.18*hiss
    const blow=Math.exp(-frame*28)+.58*Math.exp(-Math.abs(frame-.46)*37)+.25*Math.exp(-Math.abs(frame-.72)*39)
    pcm[i]=run*(hiss*.016+slow*.12+.021*Math.sin(phase*Math.PI*6)+
      blow*(.277*(hiss-slow)+.117*Math.sin(phase*167)+.042*Math.sin(phase*371)))
  }
  return {line,motor:pcm}
}

function system(ac:AudioContext,p:Pose,prepared:Samples,muted:boolean) {
  function buffer(data:Float32Array, rate:number) {
    const b=ac.createBuffer(1,data.length,rate)
    b.getChannelData(0).set(data)
    return b
  }
  const {tone,rng}=prepared.line.rate===ac.sampleRate?prepared.line:dialTone(ac.sampleRate)
  const line=buffer(tone,ac.sampleRate),transport=buffer(prepared.motor,24000)
  // Reserve a silent shoe pad while the hardware is accepting buffers.
  // A failed room allocation can also prevent allocating the fallback.
  const silent=ac.createBuffer(1,1,22050)
  const output=ac.createGain(),bus=ac.createGain(),level=ac.createDynamicsCompressor()
  output.gain.value=muted?0:1
  const meter=ac.createAnalyser()
  meter.fftSize=1024
  const block=new Float32Array(meter.fftSize)
  level.threshold.value=-10
  level.ratio.value=4
  level.knee.value=9
  bus.connect(level).connect(output).connect(meter).connect(ac.destination)
  // Keep the first direct voice on the gesture. Installing the three
  // convolver kernels in the same task as opening the hardware can
  // stall the entire first projected frame on ANGLE/Windows.
  const sends=ac.createGain()
  let room:ReturnType<typeof roomTone>|undefined
  const bank:Partial<Record<Source,AudioBuffer>>={}
  const voices=new Set<Voice>()
  const fanSend=ac.createGain(),skySend=ac.createGain(),motor=ac.createBiquadFilter()
  fanSend.gain.value=skySend.gain.value=0
  motor.type='lowpass'
  motor.Q.value=.33
  motor.frequency.value=930
  fanSend.connect(motor).connect(bus)
  skySend.connect(bus)
  let last=-1,ground:Ground|undefined,eye=1.586,step=-1,hidden=false
  let events=0,footfalls=0,failed=0,closed=false,roomFailed=false
  // ConvolverNode.buffer synchronously prepares its partitioned FFT.
  // Keep each decay on a separate refresh. A newly arrived footstep
  // can use the pads, direct strike and wall returns before all three
  // diffuse tails have been installed.
  const kernels:(()=>void)[]=[]
  let deferred=0
  function prepareRoom() {
    if(closed||roomFailed)return
    try {
      if(!room){
        room=roomTone(ac,bus,install=>kernels.push(install))
        sends.connect(room.input)
      }else kernels.shift()?.()
      if(kernels.length)deferred=requestAnimationFrame(prepareRoom)
    }catch {
      // A later kernel can fail after the first heel strike. Its dry
      // voice and all five early returns still belong on the direct bus.
      // Silence both wet inputs, retaining already generated sole pads.
      roomFailed=true
      kernels.length=0
      sends.disconnect()
      room?.input.disconnect()
      failed++
      const pair=[silent,silent]
      room={input:sends,tune(){},sole:room?.sole??{metal:pair,pile:pair,solid:pair}}
      console.warn('V7 room response unavailable')
    }
    last=-1
  }
  // Let the first live picture follow device opening immediately.
  deferred=requestAnimationFrame(()=>{deferred=requestAnimationFrame(prepareRoom)})
  const queue:{cue:Cue;floor:Floor;take:Source;t:number}[]=[]
  const maxDelay=.53
  let waking=0,reel:{cue:Cue;floor:Floor;offset:number;restart:boolean}|undefined
  let mixedFloor=p.floor
  const downloads=new AbortController()
  function loop(buffer:AudioBuffer,dest:AudioNode) {
    const src=ac.createBufferSource()
    src.buffer=buffer
    src.loop=true
    src.connect(dest)
    src.start()
  }
  async function load(key:Source,url:string) {
    try{
      const bytes=await sourceBytes(url,downloads.signal)
      if(closed)return
      const buffer=await ac.decodeAudioData(bytes)
      if(closed)return
      bank[key]=buffer
      if(key==='fan')loop(buffer,fanSend)
      if(key==='sky')loop(buffer,skySend)
    }catch{if(!closed){failed++;console.warn('V7 audio unavailable: '+key)}}
  }
  for(const [key,url] of Object.entries(sources))void load(key as Source,url)
  function locate(v:Voice, first=false) {
    const [ax,ay,az]=world(v.floor,v.at),[x,y,z]=world(p.floor,[p.x,p.y+eye,p.z])
    const dx=ax-x, dz=az-z, planar=Math.hypot(dx,dz)
    const distance=Math.hypot(planar,ay-y)
    const [u,,w]=v.at
    const short=Math.min(1,.47/Math.max(.01,planar))
    const other=v.floor!==p.floor
    const blocked=other||!ground?.sight([p.x,p.z],[u+(p.x-u)*short,w+(p.z-w)*short],p.y+Math.min(eye,1.45),true,v.floor==='M2'?v.at[1]:undefined)
    const near=v.ear!==0
    // An anomalous return from the disconnected line carries farther
    // through the slab than incidental sounds, with its top end lost.
    const answer=v.kind==='westEcho'
    const voice=v.kind==='ring'||v.kind==='alarm'||v.kind==='bell'
    const power=near?1:1/(1+Math.pow(distance/(answer?32:voice?11:5.61),1.3))
    const left=(dx*Math.cos(p.yaw)-dz*Math.sin(p.yaw))/Math.max(1.02,planar)
    const pan=near?v.ear:left*(blocked?.51:.87)
    const curtain=near?1:(answer?.52:other?.087:blocked?.43:1)*(hidden?.62:1)
    const cutoff=near?3620:hidden?836:answer?3140:blocked?1130:Math.min(14670,16350/(1+.038*distance))
    const set=(a:AudioParam,val:number)=>{
      if(first)a.value=val
      else a.setTargetAtTime(val,ac.currentTime,.036)
    }
    set(v.gain.gain,power*v.level*curtain)
    set(v.filter.frequency,Math.min(v.cut,cutoff))
    set(v.pan.pan,clamp(pan))
  }
  function emit(cue:Cue) {
    const floor=cue.floor??p.floor
    if(cue.sound==='projector')reel={cue,floor,offset:0,restart:false}
    else if(!waking && ac.state!=='running')return
    if(cue.sound==='pickup' && floor==='M1'){
      // Taking the receiver off the hook silences the bell before the
      // two knocks. A pending decode must not restart it afterwards.
      for(let i=queue.length-1;i>=0;i--)
        if(queue[i].floor===floor && queue[i].cue.sound==='ring')queue.splice(i,1)
      for(const voice of voices)if(voice.floor===floor && voice.kind==='ring')voice.release?.()
    }
    play(cue,floor)
  }
  function play(cue:Cue,floor:Floor,seek=0) {
    if(closed || (cue.sound==='westEcho' && floor===p.floor))return
    let take:Source='calls', rate=1, duration=0, offset=0, gain=1, cut=17800
    const kind=cue.sound
    if(kind==='projector'){
      duration=transport.duration
      offset=seek
      gain=1.68
      cut=6960
    }else if(kind==='line'){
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
    const buffer=kind==='line'?line:kind==='projector'?transport:bank[take]
    if(!buffer){
      // Decoding can span a doorway. Keep both the source floor and the
      // local coordinates of the original sound, even if its owner moved.
      if(queue.length<12)queue.push({cue:{...cue,at:[...cue.at]},floor,take,t:ac.currentTime})
      return
    }
    if(!seek)events++
    if(kind==='dial')dial()
    const src=ac.createBufferSource(),fade=ac.createGain()
    src.buffer=buffer
    src.playbackRate.value=rate
    const ear=cue.stereo??0
    const v:Voice={at:cue.at,floor,gain:ac.createGain(),filter:ac.createBiquadFilter(),
      pan:ac.createStereoPanner(),level:(cue.gain??1)*gain,ear,cut,kind,src}
    v.filter.type='lowpass'
    v.filter.Q.value=.46
    src.connect(fade).connect(v.filter).connect(v.gain).connect(v.pan).connect(bus)
    if(!ear)v.pan.connect(sends)
    locate(v,true)
    voices.add(v)
    const length=Math.min(duration,buffer.duration-offset),t=ac.currentTime
    if(length<=0){voices.delete(v);return}
    fade.gain.setValueAtTime(0,t)
    fade.gain.linearRampToValueAtTime(1,t+.008)
    fade.gain.setValueAtTime(1,t+Math.max(.01,length/rate-.036))
    fade.gain.linearRampToValueAtTime(0,t+length/rate)
    src.start(t,offset,length)
    if(kind==='ring'||kind==='projector')v.release=()=>{
      // Keep the current envelope even if the hook moves during attack.
      // Leave the existing room response to decay on its own.
      const now=ac.currentTime,end=t+length/rate
      if(now+.024>=end)return
      const level=Math.max(0,Math.min(1,(now-t)/.008,(end-now)/.036))
      fade.gain.cancelScheduledValues(now)
      fade.gain.setValueAtTime(level,now)
      fade.gain.linearRampToValueAtTime(0,now+.024)
      src.stop(now+.024)
    }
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
    if(closed)return
    // Crossing the seam parks the gate, even if audio is suspended.
    // Fade its motor once. Bells and room responses decay across floors.
    if(mixedFloor!==p.floor){
      mixedFloor=p.floor
      if(reel?.floor!==mixedFloor)reel=undefined
      for(const voice of voices)if(voice.floor!==mixedFloor && voice.kind==='projector')voice.release?.()
    }
    // A game pause freezes both clocks and never reaches sync. A device
    // interruption freezes only currentTime. Don't accumulate strikes on
    // one audio sample. The motor follows the same dt as the film gate.
    if(reel){
      reel.offset+=f.dt
      if(reel.offset>=transport.duration)reel=undefined
    }
    if(ac.state!=='running'){
      waking=Math.max(0,waking-f.dt)
      if(waking)return
      queue.length=0
      for(const v of voices)v.src.stop()
      voices.clear()
      if(reel)reel.restart=true
      last=-1
      return
    }
    waking=0
    ground=g;eye=f.eye;hidden=inCover
    if(reel?.restart){
      play(reel.cue,reel.floor,reel.offset)
      reel.restart=false
    }
    const t=ac.currentTime
    if(t-last>.044||leg) {
      const space=acoustic(p,mix,g)
      if(leg&&!room&&bank.steps&&!hidden){
        cancelAnimationFrame(deferred)
        prepareRoom()
      }
      room?.tune(space,+hidden)
      for(const v of voices)locate(v)
      fanSend.gain.setTargetAtTime((hidden?.111:.275)*mix.hum,t,.338)
      skySend.gain.setTargetAtTime(.131*mix.outside,t,.55)
      motor.frequency.setTargetAtTime(hidden?430:782+mix.hum*1370,t,.156)
      if(leg&&bank.steps&&!hidden&&room) {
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
        if(t-note.t>maxDelay)continue
        if(bank[note.take])play(note.cue,note.floor)
        else queue.push(note)
      }
    }
  }
  function stats() {
    meter.getFloatTimeDomainData(block)
    return {state:ac.state,banks:Object.keys(bank),failed,footfalls,events,playing:voices.size,
      response:roomFailed?'dry':room&&!kernels.length?'ready':'loading',
      sources:[...voices].map(v=>({kind:v.kind,floor:v.floor,pan:v.pan.pan.value,level:v.gain.gain.value,hz:v.filter.frequency.value})),
      rms:ac.state==='running'?Math.sqrt(block.reduce((s,v)=>s+v*v,0)/block.length):0}
  }
  return {sync,emit,stats,mute(value:boolean) {
    // Muting follows the live film clock. Suspending here would play a
    // stale motor, queued bells and footsteps when sound is restored.
    if(closed)return
    const level=output.gain,t=ac.currentTime
    level.cancelScheduledValues(t)
    if(ac.state==='running'){
      level.setValueAtTime(level.value,t)
      level.linearRampToValueAtTime(value?0:1,t+.012)
    }else level.setValueAtTime(value?0:1,t)
  },enable(active:boolean) {
    // Keep the first gesture's direct voices while resume() is pending.
    waking=active && ac.state==='suspended'?maxDelay:0
    if(!closed)void (active?ac.resume():ac.suspend()).catch(()=>{})
  },dispose(){
    closed=true
    downloads.abort()
    cancelAnimationFrame(deferred)
    kernels.length=0
    void ac.close().catch(()=>{})
  }}
}

export function sound(p:Pose) {
  let device:ReturnType<typeof system>|undefined,enabled=false,muted=false,disposed=false
  // No device, graph or decoder until the user's gesture. If play wins
  // the race, finish the remaining slices once, on that same gesture.
  const pcm=samples()
  let prepared:Samples|undefined,job=0
  function prepare() {
    const block=pcm.next()
    if(block.done)prepared=block.value
    else job=requestAnimationFrame(prepare)
  }
  if(typeof AudioContext!=='undefined')job=requestAnimationFrame(prepare)
  function set(on:boolean) {
    if(disposed)return
    enabled=on
    if(enabled && !device && typeof AudioContext!=='undefined') {
      cancelAnimationFrame(job)
      if(!prepared) {
        let block=pcm.next()
        while(!block.done)block=pcm.next()
        prepared=block.value
      }
      // Opening the hardware can succeed even when the first PCM buffer
      // or graph node cannot be allocated. Keep the prepared samples for
      // the next gesture and release the device that never reached play.
      let ac:AudioContext|undefined
      try{
        ac=new AudioContext({latencyHint:'interactive'})
        device=system(ac,p,prepared,muted)
        prepared=undefined
      }catch{
        void ac?.close().catch(()=>{})
        console.warn('V7 audio device unavailable')
      }
    }
    device?.enable(enabled)
  }
  return {set,mute(value:boolean){muted=value;device?.mute(value)},
    stats:()=>device?.stats(),emit:(q:Cue)=>{if(enabled)device?.emit(q)},
    sync:(...a:Parameters<ReturnType<typeof system>['sync']>)=>{if(enabled)device?.sync(...a)},
    dispose(){
      disposed=true
      cancelAnimationFrame(job)
      prepared=undefined
      device?.dispose()
      device=undefined
    }}
}
