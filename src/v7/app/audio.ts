import {embedded,inlineBytes} from './resources'
import {contact,type Contact} from '../main/contact'
import type {Ambience} from '../shared/registry'
import type {Pose,Floor,MainRoom} from '../shared/world'
import type {XYZ} from '../shared/kit'
import type {Physics} from '../shared/physics'
import {stampRate,stampLength,railRecording,playback} from '../main/recording'
import {fixtures,mechanicalLoop,profiles,roomSound,indirect,reversedCart,type AcousticFrame,type Detail,type Plant} from '../main/foley'

type Loop={src:AudioBufferSourceNode;gain:GainNode;stop:number}
type Feed={gain:GainNode;filter?:BiquadFilterNode;pan?:StereoPannerNode;at?:XYZ;floor?:Floor;reach:number;level:number;mirror:boolean}
type Motor={src:AudioBufferSourceNode;feed:Feed}
const offset=(k:number)=>k*.75+.01
const ramp=(v:AudioParam,x:number,t:number,tau=.18)=>v.setTargetAtTime(x,t,tau)
const random=(base:number,amount:number)=>base+amount*(Math.random()-.5)
const clamp=(x:number)=>Math.max(-1,Math.min(1,x))
const shortFiles=['steps','servo','casters','droplets']

// Cross the last 63 ms of each long location recording into its unmodified
// head, looping to the first sample *after* the overlap. Do this once before
// connecting the buffer to a source, never in the animation loop.
const overlap=(b:AudioBuffer)=>Math.min(Math.round(.063*b.sampleRate),Math.floor(b.length*.25))
function splice(b:AudioBuffer){
  const n=overlap(b)
  if(n<2)return b
  for(let ch=0;ch<b.numberOfChannels;ch++){
    const a=b.getChannelData(ch),end=b.length-n
    for(let i=0;i<n;i++){
      const k=.5-.5*Math.cos(Math.PI*i/(n-1))
      a[end+i]+=k*(a[i]-a[end+i])
    }
  }
  return b
}

// A four-line feedback network. The common -1/2 return and the four local
// +1 returns implement a lossless Householder reflection before damping.
// Existing recordings already have their own room response. Only the dry
// foreground (steps, hardware, machines) is sent into this network.
function room(ac:AudioContext,dry:AudioNode,wet:AudioNode){
  const lines:[GainNode,BiquadFilterNode,number][]=[]
  const sum=ac.createGain(),send=ac.createBiquadFilter()
  send.channelCount=1;send.channelCountMode='explicit';send.type='highpass';send.frequency.value=61;send.Q.value=-4.7
  dry.connect(send);sum.gain.value=-.5
  for(const [i,d] of [.0293,.0427,.0631,.0929].entries()){
    const tap=ac.createGain(),delay=ac.createDelay(.12),roll=ac.createBiquadFilter()
    const feedback=ac.createGain(),pan=ac.createStereoPanner()
    // Lowpass Q here is in dB. Keep every frequency at or below unity
    // before recirculation, even at the longest decay in the deep tank.
    delay.delayTime.value=d;roll.type='lowpass';roll.Q.value=-5.5;roll.frequency.value=3900
    tap.gain.value=[1,-.78,.72,.56][i];pan.pan.value=[-.82,.91,.54,-.64][i]
    feedback.gain.value=.38
    send.connect(tap);tap.connect(delay);delay.connect(roll);roll.connect(feedback)
    feedback.connect(sum);sum.connect(delay);feedback.connect(delay);feedback.connect(pan);pan.connect(wet)
    lines.push([feedback,roll,d])
  }
  return (decay:number,t:number)=>{
    for(const [g,roll,sec] of lines){
      ramp(g.gain,Math.min(.947,Math.exp(-6.908*sec/Math.max(.08,decay))),t,.135)
      ramp(roll.frequency,Math.min(6900,2340+decay*1250),t,.18)
    }
  }
}

// A motor hammer hits one steel gong. Two slightly split rim modes beat
// against one another, followed by the dull return stroke of the armature.
function gong(ac:AudioContext){
  const rate=16000,buffer=ac.createBuffer(1,Math.round(rate*.94),rate),out=buffer.getChannelData(0)
  const {sin,exp,PI}=Math
  let seed=7799
  for(let i=0;i<out.length;i++){
    const t=i/rate,a=t*2*PI
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const knock=(seed/2147483648-1)*.372*exp(-167*t)+.27*sin(356*a)*exp(-56*t)
    const body=.204*sin(985*a)*exp(-5.11*t)+.064*sin(982.3*a)*exp(-6.14*t)
    const rim=.227*sin(1448*a)*exp(-3.98*t)+.153*sin(2489*a+.31)*exp(-8.06*t)
    out[i]=(knock+body+rim+.109*sin(3718*a)*exp(-11.92*t))*Math.min(1,t*1470,(.94-t)*42)
  }
  return buffer
}

// Opening a browser's audio service on the first key press can stall the
// picture. Let a muted, detached element prepare one small local effect in
// parallel with the graphics load. Only start Web Audio on player input.
export function primeAudio(){
  if(!window.AudioContext||!window.Audio)return
  const url=embedded('servo.mp3')
  if(!url.startsWith('data:audio/'))return
  const primer=new Audio()
  primer.preload='auto';primer.muted=true
  primer.oncanplay=primer.onerror=()=>{
    primer.oncanplay=primer.onerror=null
    primer.removeAttribute('src');primer.load()
  }
  primer.src=url
}
async function recording(file:string){
  const url=embedded(file+'.mp3'),data=inlineBytes(url)
  if(data)return data.buffer
  const r=await fetch(url)
  if(!r.ok)throw Error('Sound unavailable '+file)
  return r.arrayBuffer()
}

export function soundscape(rig:Physics){
  const buffers=new Map<string,Promise<AudioBuffer>>(),loops=new Map<string,Loop>()
  const motors=new Map<string,Motor>(),parts=new Map<Plant['part'],AudioBuffer>()
  const voices=new Set<AudioScheduledSourceNode>(),feeds=new Set<Feed>()
  const paths=new Map<XYZ,{d:number;pan:number;cut:number;gain:number;glazing:boolean}>()
  let guide:Motor|undefined,rollers:AudioBuffer|undefined
  let cart:(Motor&{stamp:number;p:number;clock:number})|undefined
  let ctx:AudioContext,master:GainNode,dry:GainNode,wet:GainNode,low:BiquadFilterNode
  let listener:Pose,eye=1.58,enabled=true,active=false,current='',lastWet=-1,steps=0,heavy=0,drips=0
  let clicks:AudioBuffer,bell:AudioBuffer,lastTime=-1,decay=-1,underwater=false,state:AcousticFrame|undefined
  let tune:ReturnType<typeof room>,fade=0,bedGain=-1,closed=false,started=0,lastRoom='',lastClock=-1
  const contacts=new Map<string,AudioBuffer>()
  let hand=false
  function touch(name:Contact,at:XYZ|undefined,level:number){
    if(voices.size>=48)return
    const water=name==='upstroke'||name==='downstroke'
    if(water)hand=!hand
    const key=water&&hand?name+'-b':name
    if(!contacts.has(key))contacts.set(key,contact(ctx,name,water&&hand))
    const src=ctx.createBufferSource(),f=output(at,level)
    src.buffer=contacts.get(key)!
    src.playbackRate.value=random(1,water?.142:.056)
    src.connect(f.gain);track(src,f);src.start()
  }
  const sites=fixtures(detail)
  function load(file:string){
    if(!buffers.has(file)){
      const data=recording(file).then(a=>ctx.decodeAudioData(a)).then(b=>shortFiles.includes(file)?b:splice(b))
      data.catch(()=>{if(buffers.get(file)===data)buffers.delete(file)})
      buffers.set(file,data)
    }
    return buffers.get(file)!
  }
  function volume(){
    if(!ctx||closed)return
    const t=ctx.currentTime
    master.gain.cancelScheduledValues(t)
    ramp(master.gain,active&&enabled?.84:0,t,.012)
  }
  // Fill the one mono tape in short slices. Nothing is synthesized or
  // decoded on a press of E, even on a first visit to the video archive.
  let reel:AudioBuffer|undefined,writing:Generator|undefined
  function prepareTape(){
    if(closed||!writing)return
    const until=performance.now()+2.35
    do{if(writing.next().done){writing=undefined;return}}while(performance.now()<until)
    setTimeout(prepareTape,4)
  }
  function start(){
    if(!window.AudioContext||closed)return
    if(!ctx){
      try{ctx=new AudioContext({latencyHint:'interactive'})}catch{return}
      low=ctx.createBiquadFilter();low.type='lowpass';low.Q.value=.44
      low.frequency.value=Math.min(19000,ctx.sampleRate*.47)
      master=ctx.createGain();master.gain.value=0
      const limit=ctx.createDynamicsCompressor()
      limit.threshold.value=-10;limit.knee.value=8;limit.attack.value=.003;limit.release.value=.16;limit.ratio.value=7
      dry=ctx.createGain();wet=ctx.createGain();wet.gain.value=.077
      // Preserve the linear mix up to -2.6 dB. Catch any leading overshoot
      // before the compressor's attack closes on coincident metal strikes.
      const peak=ctx.createWaveShaper(),curve=new Float32Array(2049)
      for(let i=0;i<curve.length;i++){
        const x=i/1024-1,v=Math.abs(x)
        curve[i]=v<=.74?x:Math.sign(x)*(.74+.194*(1-Math.exp(-5.155*(v-.74))))
      }
      peak.curve=curve
      dry.connect(low);wet.connect(low);low.connect(master);master.connect(limit);limit.connect(peak);peak.connect(ctx.destination)
      tune=room(ctx,dry,wet)
      clicks=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
      const data=clicks.getChannelData(0)
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
      reel=ctx.createBuffer(1,stampLength,stampRate)
      writing=railRecording(reel.getChannelData(0))
      setTimeout(prepareTape,0)
      for(const name of shortFiles)load(name).then(b=>{if(name==='casters'&&!closed)rollers=b}).catch(()=>{})
    }
    clearTimeout(fade);active=true
    ctx.resume().catch(()=>{})
    volume()
  }
  function pause(){
    active=false
    if(!ctx||closed)return
    volume();clearTimeout(fade)
    // Fade before suspending. A rapid return to live view cancels the stop.
    fade=window.setTimeout(()=>{if(!active&&!closed)ctx.suspend().catch(()=>{})},87)
  }
  function mute(value:boolean){enabled=!value;started++;volume()}
  function ambience(a:Ambience,t:number){
    if(lastWet!==a.wet){ramp(wet.gain,a.wet*.76,t);lastWet=a.wet}
    if(decay!==a.decay){tune(a.decay,t);decay=a.decay}
    if(current!==a.bed){
      current=a.bed;bedGain=a.gain
      // One long crossfade at a time. A rapid third threshold retires the
      // oldest tail promptly, without cutting a nonzero waveform.
      for(const [key,node] of loops)if(key!==current){
        if(node.stop){
          loops.delete(key);ramp(node.gain.gain,0,t,.024)
          node.src.onended=()=>{node.src.disconnect();node.gain.disconnect()}
          node.src.stop(t+.127)
        }else{node.stop=t+1.95;ramp(node.gain.gain,0,t,.292)}
      }
      const name=current
      load(name).then(buffer=>{
        if(closed||current!==name)return
        if(!loops.has(name)){
          const src=ctx.createBufferSource(),gain=ctx.createGain()
          src.buffer=buffer;src.loop=true;src.loopStart=overlap(buffer)/buffer.sampleRate;src.connect(gain);gain.connect(low);gain.gain.value=0
          src.start(0,src.loopStart+Math.random()*.4*buffer.duration);loops.set(name,{src,gain,stop:0})
        }
        const node=loops.get(name)!
        node.stop=0;ramp(node.gain.gain,bedGain,ctx.currentTime,.293)
      }).catch(()=>{if(current===name&&!closed)current=''})
    }else if(Math.abs(bedGain-a.gain)>.0001){
      // An identical recording can have very different gains in two rooms.
      bedGain=a.gain
      const bed=loops.get(current)
      if(bed)ramp(bed.gain.gain,bedGain,t,.195)
    }
    for(const [key,n] of loops)if(n.stop>0&&n.stop<t){
      n.src.stop();n.src.disconnect();n.gain.disconnect();loops.delete(key)
    }
    for(const key of buffers.keys())if(!loops.has(key)&&key!==current&&!shortFiles.includes(key))buffers.delete(key)
  }
  function project(at:XYZ,mirror:boolean){
    const p=listener,[x,y,z]=at
    let dx=x-p.x,dy=y-p.y-eye,dz=z-p.z,d=Math.hypot(dx,dy,dz)
    let gain=1,cut=16400,glazing=false
    if(d>1.17&&!rig.line(p.x,p.y+eye,p.z,x,y,z,.295)){
      const bend=state&&indirect(state,p,at,mirror,eye)
      if(bend&&bend.length<d*1.95+3.5){
        const [a,h,b]=bend.mouth
        dx=a-p.x;dz=b-p.z;dy=h-p.y-eye;d=Math.max(d,bend.length)
        glazing=bend.glazed
        gain=glazing?.586:bend.bends===1?.72:bend.bends===2?.56:.456
        cut=bend.glazed?1840:bend.bends===1?4100:bend.bends===2?2730:2130
      }else{
        gain=d>13?.31:.51;cut=d>13?1060:1580
      }
    }
    const length=Math.hypot(dx,dy,dz)+.043
    const pan=(dx*Math.cos(p.yaw)-dz*Math.sin(p.yaw))/length
    const forward=-(dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw))/length
    const path={d,pan,cut:cut*(1+.54*Math.min(0,forward)),gain,glazing}
    paths.set(at,path)
    return path
  }
  function locate(f:Feed,immediate=false){
    if(!listener||!f.at||!f.pan||!f.filter)return
    const t=ctx.currentTime
    if(f.floor&&state&&state.floor!==f.floor){ramp(f.gain.gain,0,t,.045);return}
    // All overlapping strikes of one bell need one ray per acoustic update.
    const {d,pan,cut,gain,glazing}=paths.get(f.at)??project(f.at,f.mirror)
    const fall=Math.max(0,d-1.25)/f.reach
    // A long strip of vibrating glazing re-radiates into gallery 07.
    // Keep the transom direction and band limit. Do not apply the full
    // point-source spreading loss to that extended strip a second time.
    const spread=1+.158*fall+.0034*fall*fall
    const value=f.level*gain/(glazing?Math.sqrt(spread):spread)
    const hz=cut/(1+.039*fall)
    const set=(a:AudioParam,v:number)=>{if(immediate)a.value=v;else ramp(a,v,t,.049)}
    set(f.pan.pan,.93*clamp(pan));set(f.filter.frequency,hz);set(f.gain.gain,value)
  }
  function output(at:XYZ|undefined,level:number,reach=1,mirror=false){
    const gain=ctx.createGain()
    const f:Feed={gain,at,level,reach,mirror,floor:state?.floor}
    if(!at||!listener){gain.gain.value=level;gain.connect(dry);return f}
    f.pan=ctx.createStereoPanner();f.filter=ctx.createBiquadFilter()
    f.filter.type='lowpass';f.filter.Q.value=.34
    gain.connect(f.filter);f.filter.connect(f.pan);f.pan.connect(dry)
    locate(f,true);feeds.add(f)
    return f
  }
  function retire(f:Feed){
    feeds.delete(f);f.gain.disconnect();f.filter?.disconnect();f.pan?.disconnect()
  }
  function track(n:AudioScheduledSourceNode,f:Feed,...nodes:AudioNode[]){
    voices.add(n)
    n.onended=()=>{
      if(guide?.src===n)guide=undefined
      if(cart?.src===n)cart=undefined
      voices.delete(n);n.disconnect();for(const node of nodes)node.disconnect();retire(f)
    }
  }
  function loop(part:Plant['part']){
    if(!parts.has(part))parts.set(part,mechanicalLoop(ctx,part))
    return parts.get(part)!
  }
  function response(next:Plant[],t:number){
    for(const [id,e] of motors)if(!next.some(s=>s.id===id)){
      motors.delete(id);feeds.delete(e.feed)
      ramp(e.feed.gain.gain,0,t,.043)
      e.src.stop(t+.27)
    }
    for(const q of next){
      const old=motors.get(q.id)
      if(old){old.feed.level=q.level;old.feed.at=q.at;continue}
      const src=ctx.createBufferSource(),feed=output(q.at,0)
      feed.level=q.level
      src.loop=true;src.buffer=loop(q.part);src.playbackRate.value=q.rate
      src.connect(feed.gain);src.start(t,Math.random()*src.buffer.duration)
      src.onended=()=>{src.disconnect();retire(feed)}
      motors.set(q.id,{src,feed})
    }
  }
  function rolling(q:ReturnType<typeof reversedCart>,t:number){
    const fade=(v:Motor)=>{
      feeds.delete(v.feed);ramp(v.feed.gain.gain,0,t,.024);v.src.stop(t+.139)
    }
    if(cart&&(!q||cart.stamp!==q.stamp||q.p<cart.p-.002)){
      fade(cart);cart=undefined
    }
    if(!q||!rollers)return
    if(guide){fade(guide);guide=undefined}
    // Seek to the corresponding part of the recording when resuming a save
    // mid-travel. The stalled image cannot retrigger an already finished roll.
    if(!cart){
      const src=ctx.createBufferSource(),feed=output(q.at,0,2.62,true)
      src.buffer=rollers;src.connect(feed.gain);track(src,feed)
      src.playbackRate.value=q.p<.03?.53:1.1
      src.start(t,.286+5.03*q.p)
      cart={src,feed,p:q.p,clock:q.clock,stamp:q.stamp}
    }
    const elapsed=q.clock-cart.clock
    if(elapsed>.001){
      const speed=Math.max(0,Math.min(1.26,(q.p-cart.p)*5.03/elapsed))
      ramp(cart.src.playbackRate,Math.max(.44,speed),t,.073)
      cart.feed.level=.72*Math.min(1,speed*1.35)
    }
    cart.feed.at=q.at;cart.p=q.p;cart.clock=q.clock
  }
  function update(p:Pose,y:number,a:Ambience,under:boolean,s?:AcousticFrame){
    if(state&&state.floor!==s?.floor)started++
    listener=p;eye=y;state=s
    if(!ctx||!active||closed)return
    const t=ctx.currentTime
    if(under!==underwater){
      ramp(low.frequency,under?640:Math.min(19000,ctx.sampleRate*.47),t,under?.028:.086)
      underwater=under
    }
    const r=s?.room??'',clock=s?.clock??t
    if(t-lastTime<.037&&lastRoom===r&&clock>=lastClock)return
    paths.clear()
    if(clock<lastClock){
      // Starting a fresh investigation after pausing a lift ride must not
      // restart the motor, bell or delayed search cues at the front desk.
      started++
      for(const src of voices)src.stop(t+.006)
      response([],t);rolling(undefined,t)
    }
    lastTime=t;lastRoom=r;lastClock=clock
    const mix=roomSound(a,s)
    if(under){ambience({...mix,wet:.15,decay:.52,gain:mix.gain*.52},t)}
    else ambience(mix,t)
    rolling(enabled?reversedCart(s):undefined,t)
    response(enabled&&s?sites.update(s,p):[],t)
    for(const f of feeds)locate(f)
  }
  function clip(file:string,level:number,at?:XYZ,pitch=1,start=0,length=.67,delay=0,reach=1){
    if(!active||!ctx||!enabled||voices.size>=48||closed)return
    const time=ctx.currentTime,epoch=started
    load(file).then(buffer=>{
      if(!active||!enabled||closed||epoch!==started||voices.size>=48||ctx.currentTime-time>.22||start>=buffer.duration)return
      if(file==='casters'&&cart)return
      const source=ctx.createBufferSource(),gate=ctx.createGain(),duration=Math.min(buffer.duration-start,length)/pitch
      source.buffer=buffer;source.playbackRate.value=pitch
      const now=ctx.currentTime+delay
      gate.gain.setValueAtTime(0,now);gate.gain.linearRampToValueAtTime(1,now+.006)
      gate.gain.setValueAtTime(1,now+duration*.8);gate.gain.linearRampToValueAtTime(0,now+duration)
      const f=output(at,level,reach,file==='casters'&&state?.floor==='H+2')
      source.connect(gate);gate.connect(f.gain)
      if(file==='casters'&&state?.floor==='H+2')guide={src:source,feed:f}
      track(source,f,gate);source.start(now,start,length)
    }).catch(()=>{})
  }
  // Short mechanical transients. A noise impulse excites the housing, then
  // the spring or suspended panel rebounds under a separate envelope.
  function impact(at:XYZ|undefined,level:number,hz:number,tail:number,delay=0,resonance=1.1,reach=1){
    if(!active||!ctx||!enabled||voices.size>=48||closed)return
    const src=ctx.createBufferSource(),gate=ctx.createGain(),filter=ctx.createBiquadFilter()
    src.buffer=clicks;src.loop=true
    const t=ctx.currentTime+delay
    filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=resonance
    gate.gain.setValueAtTime(.0001,t);gate.gain.exponentialRampToValueAtTime(Math.max(.0002,level),t+Math.min(.026,.05*tail))
    gate.gain.exponentialRampToValueAtTime(.0001,t+tail)
    const f=output(at,1,reach)
    src.connect(filter);filter.connect(gate);gate.connect(f.gain)
    track(src,f,filter,gate);src.start(t,Math.random());src.stop(t+tail+.01)
  }
  function detail(name:Detail,at:XYZ,gain:number,reach=1){
    const strike=(level:number,hz:number,tail:number,delay=0,q=1.1)=>impact(at,level*gain,hz,tail,delay,q,reach)
    switch(name){
      case 'drop':{
        const i=drips++%4
        clip('droplets',gain*[.91,.85,1.94,.388][i],at,random(.91,.23),.02+.25*i,.199);break
      }
      case 'wheel':clip('casters',gain,at,.91,.31,3.48,0,reach);break
      case 'rub':
        clip('casters',gain*.93,at,.81,1.52,1.22,0,reach)
        strike(.296,183,.287,1.13)
        strike(.367,418,.139,1.143,3.1)
        strike(.319,353,.138,1.193,4.1)
        strike(.283,267,.186,1.234,5.9)
        strike(.453,113,.18,1.361)
        break
      case 'telex':
        for(const d of [0,.239]){
          strike(.95,517,.156,d,2.1);strike(1.09,1843,.105,d+.009,4.8)
          strike(.78,339,.097,d+.042);strike(.53,3087,.086,d+.073,2.4)
        }
        strike(.4,1013,.34,.326,1.9);break
      case 'tick':case 'stuck':
        strike(.66,930,.081);strike(.51,2745,.106,.018,5.9)
        if(name==='stuck'){strike(.73,349,.28,.11);strike(.33,1917,.091,.144)}break
      case 'contacts':strike(.86,434,.154);strike(.87,2114,.155,.043,4.2);break
      case 'vent':strike(.77,176,1.4);strike(.38,898,.636,.061);break
    }
  }
  function knocks(source:keyof typeof playback,at?:XYZ,gain=1){
    if(!reel||voices.size>=48)return
    // Forced early use in a development capture can beat the warmup.
    if(writing){while(!writing.next().done){}writing=undefined}
    const [bottom,top,level]=playback[source]
    const deck=ctx.createBufferSource(),lo=ctx.createBiquadFilter(),hi=ctx.createBiquadFilter()
    const f=output(at,gain*level)
    lo.type='highpass';lo.frequency.value=bottom;lo.Q.value=-3
    hi.type='lowpass';hi.frequency.value=top;hi.Q.value=-3
    deck.buffer=reel
    deck.connect(lo);lo.connect(hi);hi.connect(f.gain)
    track(deck,f,lo,hi);deck.start(ctx.currentTime)
  }
  function step(carpet:boolean,water:boolean,amount:number){
    const kind=state&&!state.floor.startsWith('M')&&profiles[state.room as MainRoom]?.[0]
    const rug=carpet&&(!kind||kind==='carpet')
    const level=water?.57:rug?.286:kind==='vinyl'?.381:kind==='stone'?.492:.456
    const index=steps++%(water?10:6)+(water?6:0)
    const weight=steps%2?1.023:.965
    clip('steps',amount*level*weight,undefined,random(rug?.89:1,.102),offset(index))
    if(!water){
      impact(undefined,amount*(rug?.12:.202),kind==='hard'?89:114,.176)
      if(kind==='stone')impact(undefined,amount*.17,1326,.103,.024,3.4)
      if(kind==='vinyl')impact(undefined,amount*.09,793,.14,.037,1.55)
    }
  }
  function travel(){
    const src=ctx.createBufferSource(),f=output(undefined,0),t=ctx.currentTime
    src.buffer=loop('shaft');src.loop=true;src.connect(f.gain)
    const v=src.playbackRate,g=f.gain.gain
    v.setValueAtTime(.32,t);v.linearRampToValueAtTime(1.07,t+1.13)
    v.setValueAtTime(1.07,t+6.4);v.linearRampToValueAtTime(.32,t+7.53)
    g.setValueAtTime(0,t);g.linearRampToValueAtTime(.207,t+1.13)
    g.setValueAtTime(.207,t+6.4);g.linearRampToValueAtTime(0,t+7.58)
    track(src,f);src.start(t);src.stop(t+7.62)
  }
  function cue(name:string,at?:XYZ,k=1){
    if(!active||!enabled||!ctx||closed)return
    switch(name){
      case 'foot':
        clip('steps',k*1.02,at,random(.686,.067),offset(heavy++%6))
        impact(at,1.79*k,85,.44);impact(at,k*.39,486,.36,.048)
        // Quiet search, telephone echoes and retreat retain their own levels.
        if(at&&k>.63&&state?.flags.l0Chase&&!state.flags.l0Hide){
          // Reuse the same door mouth, listener filter and occlusion as
          // the heel impact. Do not give a distant search a second voice.
          const q=paths.get(at)
          if(q&&q.d<17){
            const amount=Math.min(1,(17-q.d)/6)*(q.gain<1?1.2:.35)
            touch('sole',at,k*amount)
          }
        }
        break
      case 'bell':
        bell??=gong(ctx)
        for(const t of [0,.248,.53,.76,1.06,1.34]){
          if(voices.size>=48)break
          const source=ctx.createBufferSource(),f=output(at,k*random(.905,.084),3.19)
          source.buffer=bell;source.connect(f.gain);track(source,f)
          source.start(ctx.currentTime+t)
        }break
      case 'ring':{
        if(voices.size>=48)break
        bell??=gong(ctx)
        const source=ctx.createBufferSource(),f=output(at,k*.46,1.09)
        source.playbackRate.value=1.37
        source.buffer=bell;source.connect(f.gain);track(source,f)
        source.start(ctx.currentTime)
        impact(at,k*.63,335,.046,.012)
        break
      }
      case 'answerWheels':
        if(at&&!guide&&!cart)detail('wheel',at,k,2.39)
        break
      case 'arrive':
        impact(at,k*2.67,1448,.97,0,77);impact(at,k*1.63,2489,.55,0,66);impact(at,k*.68,356,.085);break
      case 'unplug':
        impact(at,k*.52,710,.037,0,85)
        impact(at,k*.91,2147,.063,.013,41)
        impact(at,k*.47,361,.088,.216,72)
        impact(at,k*.159,1390,.138,.313,18)
        break
      case 'record':case 'call':case 'master':case 'finish':case 'badge':knocks(name,at,k);break
      case 'key':
        // The two small pieces turn against one another after the lift.
        for(const [t,v] of [[0,1],[.046,.72],[.139,.47],[.188,.24]]){
          impact(at,k*v*.76,1815,.107,t,6)
          impact(at,k*v*1.28,3947,.197,t+.005,31)
          impact(at,k*v*.94,5321,.144,t+.014,23)
        }
        break
      case 'empty':
        impact(at,.61*k,419,.238);impact(at,.27*k,1126,.248,.042,1.5)
        impact(at,.67*k,336,.146,.206);break
      case 'interlock':
        // The pull bottoms against the stop, then the leaf settles back
        // against the rebate. No opening click from the strike.
        impact(at,.63*k,911,.109,0,2.1);impact(at,.32*k,2468,.076,.013,6.3)
        impact(at,1.29*k,129,.24,.05);impact(at,.63*k,316,.164,.224)
        impact(at,.25*k,934,.113,.231,2.1);break
      case 'unlock':
        impact(at,1.07*k,840,.112,0,1.74);impact(at,k*1.09,3372,.09,.012,6.3)
        impact(at,k*.66,432,.194,.033);impact(at,k*.74,187,.38,.176)
        impact(at,k*.89,712,.168,.183,3.1);impact(at,k*.46,3222,.126,.228,7);break
      case 'paper':
        impact(at,.53*k,368,.15);impact(at,.29*k,2796,.43,.102)
        impact(at,.46*k,649,.191,.297);impact(at,.31*k,2374,.095,.348);break
      case 'preview':case 'tape':
        clip('servo',.237,at,.82)
        impact(at,.57*k,562,.194,.341);impact(at,.46*k,244,.154,.405);break
      case 'lunge':case 'impact':
        impact(at,2.64*k,87,.8);impact(at,1.73*k,169,.649);impact(at,.754*k,843,.8,.06);break
      case 'daze':case 'fold':case 'retry':case 'dispatch':case 'waterdoor':case 'redial':
        impact(at,.47*k,1230,1.16);impact(at,.76*k,287,1.3,.07);break
      case 'trip':case 'relight':case 'fuse':case 'power':
        impact(at,k*.88,368,.15);impact(at,.54*k,2290,.09,.051);impact(at,.82*k,169,.48,.07);break
      case 'motor':travel();break
      case 'drain':
        impact(at,k*.39,161,.43);impact(at,k*.27,768,.23,.17)
        for(let i=0;i<3;i++)impact(at,k*.31,298,1.13,.31+i*2.22,8);break
      case 'servo':clip('servo',.25,at,.86);break
      case 'grip':
        impact(at,k*.3,273,.121);impact(at,k*.21,1128,.182,.044,7);break
      case 'rung':
        impact(at,k*.201,129,.195);impact(at,k*.235,719,.122,.018,6.2)
        impact(at,k*.126,1534,.078,.021,12);break
      case 'dive':case 'ladder':clip('steps',.61,at,.71,offset(10));break
      case 'locker':case 'latch':case 'crawl':case 'downstroke':case 'upstroke':
        touch(name,at,k);break
      case 'slide':case 'seal':case 'open':case 'mirror':
        impact(at,.81*k,242,1.04);impact(at,.33*k,907,.82,.045)
        impact(at,.69*k,177,.39,.51);break
      default:impact(at,k*.61,871,.164);impact(at,k*.39,3237,.093,.097)
    }
  }
  return {start,pause,mute,step,cue,update,get live(){return !!ctx&&active&&enabled&&ctx.state==='running'},get activeVoices(){return voices.size},
    dispose(){
      clearTimeout(fade);active=false;closed=true;started++
      contacts.clear()
      if(ctx)ctx.close().catch(()=>{})
      cart=guide=undefined;rollers=reel=writing=undefined
      voices.clear();feeds.clear();paths.clear();motors.clear();parts.clear();buffers.clear();loops.clear()
    }}
}
export type Soundscape=ReturnType<typeof soundscape>
