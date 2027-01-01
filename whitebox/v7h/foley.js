// All sound is generated locally. Only a user gesture calls enable().
const lights=[1.65,2.34,3.03,3.72,4.41,5.10]
const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(x,hi))
const vary=(a,b)=>a+Math.random()*(b-a)
const smooth=(param,value,t,lag=.027)=>param.setTargetAtTime(value,t,lag)

export function foley(){
 let ctx,noise,room,out,live,on=false
 function init(){
   const Audio=globalThis.AudioContext||globalThis.webkitAudioContext
   if(!Audio)return false
   ctx=new Audio({latencyHint:'interactive'})
   const hp=ctx.createBiquadFilter(),limiter=ctx.createDynamicsCompressor()
   hp.type='highpass';hp.frequency.value=34;hp.Q.value=.63
   limiter.threshold.value=-17;limiter.knee.value=8;limiter.ratio.value=7
   limiter.attack.value=.004;limiter.release.value=.25
   out=ctx.createGain();out.gain.value=.68
   out.connect(hp).connect(limiter).connect(ctx.destination)
   noise=ctx.createBuffer(1,96000,24000)
   const data=noise.getChannelData(0)
   for(let i=0;i<data.length;i++)data[i]=vary(-1,1)
   // Asymmetric early reflections, followed by a short diffuse decay.
   const ratio=ctx.sampleRate/24000
   room=ctx.createBuffer(2,Math.round(38400*ratio),ctx.sampleRate)
   const scale=.027/Math.sqrt(ratio)
   for(let ear=0;ear<2;ear++){
     const ir=room.getChannelData(ear)
     let last=0
     for(let i=Math.round(380*ratio);i<ir.length;i++){
       last=.61*last+.39*vary(-1,1)
       ir[i]=last*scale*Math.exp(-6*i/ir.length)
     }
     for(const [i,v] of [[464,.28],[835,-.19],[1384,.13],[2010,.083]])
       ir[Math.round((i+ear*57)*ratio)]+=v
   }
   globalThis.document?.addEventListener('visibilitychange',()=>{
     if(document.hidden)stop()
   })
   return true
 }
 function enable(value=true){
   if(!value){on=false;stop();return false}
   try{
     if(!ctx&&!init())return false
     if(ctx.state==='closed')return false
     if(ctx.state!=='running')ctx.resume().catch(()=>{on=false;stop()})
     return on=true
   }catch{on=false;stop();return false}
 }
 function session(){
   if(live)return live
   const input=ctx.createGain(),wet=ctx.createGain(),echo=ctx.createConvolver(),fade=ctx.createGain()
   echo.normalize=false;echo.buffer=room;wet.gain.value=.52
   input.connect(fade);input.connect(echo).connect(wet).connect(fade)
   fade.connect(out)
   live={input,wet,fade,voices:new Set(),played:new Map(),last:-1,dirty:-1,
     kind:'',stride:0,nextStep:0,nextOwn:0,nextArc:0,glitch:false}
   return live
 }
 function stop(){
   const s=live
   if(!s)return
   live=null
   const now=ctx.currentTime
   s.fade.gain.setValueAtTime(1,now)
   s.fade.gain.linearRampToValueAtTime(0,now+.042)
   if(!s.voices.size)s.fade.disconnect()
   for(const voice of s.voices)voice.stop(now+.05)
 }
 // A transient is either a decaying mechanical resonance or filtered friction.
 // Sustained room beds reuse the same nodes for the entire visit.
 function source(hz,level,pan,filter,when,duration,attack,tail){
   const s=session(),v=hz?ctx.createOscillator():ctx.createBufferSource()
   const g=ctx.createGain(),p=ctx.createStereoPanner()
   if(hz){
     v.frequency.setValueAtTime(hz,when)
     if(tail)v.frequency.exponentialRampToValueAtTime(tail,when+duration*.55)
   }else{v.buffer=noise;v.loop=true}
   let f
   if(filter){
     f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=filter;f.Q.value=1.1
     v.connect(f).connect(g)
   }else v.connect(g)
   p.pan.value=clamp(pan,-1,1)
   g.connect(p).connect(s.input)
   g.gain.value=0
   if(duration){
     g.gain.setValueAtTime(0,when)
     g.gain.linearRampToValueAtTime(level,when+attack)
     g.gain.exponentialRampToValueAtTime(.00001,when+duration)
   }
   s.voices.add(v)
   v.onended=()=>{
     s.voices.delete(v)
     if(s!==live&&!s.voices.size)s.fade.disconnect()
   }
   if(hz)v.start(when)
   else v.start(when,vary(0,3.9))
   if(duration)v.stop(when+duration+.01)
   return {gain:g.gain,pan:p.pan,freq:f?.frequency||v.frequency}
 }
 const hit=(freq,volume,length,pan=0,lag=0,attack=.004)=>
   source(0,volume,pan,freq,ctx.currentTime+lag,length,attack)
 const knock=(freq,tail,volume,length,pan=0,lag=0)=>
   source(freq,volume,pan,0,ctx.currentTime+lag,length,.004,tail)
 function arc(level,pan){
   hit(3200,.27*level,.09,pan)
   hit(1850,.18*level,.073,pan,.08)
   knock(193,116,.039*level,.17,pan,.026)
 }
 function step(level,pan,soft=false){
   const n=vary(.89,1.1)
   hit((soft?310:685)*n,.62*level,.21,pan)
   knock(108*n,49,.16*level,.28,pan)
   hit(soft?490:1540,.15*level,.29,pan,.064,.026)
 }
 function play(name){
   if(!on)return
   const s=session(),now=ctx.currentTime
   if(now-(s.played.get(name)??-1)<.09)return
   s.played.set(name,now)
   switch(name){
     case 'thirdBell':
       for(const delay of [0,.64,1.28]){
          hit(2600,.18,.069,.24,delay)
          knock(1067,1066,.069,.92,.29,delay)
          knock(1747,1744,.022,.7,.23,delay+.007)
       }
       break
     case 'westPhone':
       // A pair of mechanical gongs. The disconnected phone is west of
       // both entrances to the street in the investigation's fixed view.
       for(const start of [0,.71])for(let i=0;i<8;i++){
          const d=start+i*.055
          hit(3360,.044,.041,-.66,d)
          knock(i%2?1358:1071,i%2?1355:1066,.023,.226,-.69,d)
       }
       break
     case 'testHeadset':
     case 'pickup':{
       const ear=name==='testHeadset'?.77:0
       for(const d of [.09,.26]){
         hit(1740,.21,.105,ear,d)
         knock(604,588,.046,.2,ear,d)
       }
       hit(710,.33,.94,-ear,.56,.13)
       hit(1286,.14,.93,-ear,.61,.19)
       break
     }
     case 'switch':
       hit(850,.78,.16);hit(2930,.42,.09,0,.067);knock(169,88,.12,.26);break
     case 'key':
       for(let i=0;i<3;i++){
         hit(4200,.23,.11,0,.077*i)
         knock(vary(2120,2720),1980,.052,.25,0,.077*i)
       }
       break
     case 'alarm':
       hit(1150,.55,.4,0,0,.05);knock(532,461,.071,.68)
       hit(2440,.19,.18,0,.31);break
     case 'gate':
       hit(141,.94,1.37,0,0,.17)
       for(let i=0;i<6;i++)hit(803,.28,.11,0,i*.097)
       knock(139,52,.2,.45,0,.68);hit(435,.79,.27,0,.68);break
     case 'caught':
       hit(350,.86,.84,0,0,.025);knock(112,38,.24,.97)
       hit(1380,.21,.48,-.15,.1,.09);break
     case 'win':
       hit(780,.59,.24);hit(280,.71,.39,0,.2);knock(108,57,.125,.47,0,.22);break
     case 'wrong':
       hit(570,.69,.13);hit(572,.51,.22,0,.13);break
     case 'search':
       hit(1610,.24,.39,-.21,0,.058);hit(2410,.17,.53,.2,.16,.08);break
     case 'water':
       hit(493,.51,1.21,0,0,.096)
       for(let i=0;i<5;i++)knock(vary(220,525),vary(540,935),.052,.11,vary(-.5,.5),.089*i)
   }
 }
 function hall(s,t,prev,now){
   let lit=6
   for(let i=0;i<lights.length;i++){
     const at=lights[i]
     if(t>=at)lit--
     if(prev<at&&t>=at){
       const k=.28+i*.14
       hit(711,k*.69,.169,.03)
       knock(148,69,k*.115,.23)
       arc(k,.07)
     }
   }
   const factor=t<6.2?lit/6:t<9.35?.65+.26*Math.sin(13*t):t<9.8?.045:1
   smooth(s.air.gain,.017+.105*factor,now)
   smooth(s.hum.gain,.029*factor,now)
   smooth(s.floor.gain,t<5.32?.083:t<6.2?.008:t<9.35?.43:.061,now,.11)
   if(prev<5.47&&t>=5.47)step(.66,-.08,true)
   if(prev<6.2&&t>=6.2){play('switch');hit(167,.86,1.34);knock(131,41,.17,.99)}
   if(prev<7.14&&t>=7.14)step(.9,.16)
   if(prev<8.16&&t>=8.16){step(1.1,-.19);hit(1063,.15,1.09,.12,.02,.25)}
   if(prev<9.35&&t>=9.35){hit(2300,.25,.55,.08,0,.071);hit(480,.66,.55)}
   if(prev<9.81&&t>=9.81)play('switch')
 }
 function chase(s,t,p,now){
   const pan=clamp(p.pan||0,-1,1),near=clamp(1-(p.distance??40)/27)
   const roll=s.kind==='market',level=(.10+near*.91)*(p.exposed?1:.59)*(p.hidden?.59:1)
   smooth(s.air.gain,p.hidden?.024:p.power?.092:.063,now)
   smooth(s.hum.gain,p.power?.022:.004,now)
   smooth(s.floor.gain,roll?.52*level:.054+.028*near,now,.09)
   smooth(s.floor.pan,pan*.8,now,.051)
   smooth(s.floor.freq,roll?84+near*59:78,now,.056)
   if(t>=s.nextStep){
     const side=++s.stride%2?1:-1
     if(roll){
       hit(p.exposed?693:270,.48*level,.26,pan)
       knock(153,79,.112*level,.23,pan)
       if(s.stride%5===0)hit(1375,.152*level,.58,pan,.072,.14)
     }else step(level,clamp(pan+side*.071,-1,1),!p.exposed)
     s.nextStep=t+(roll?.53:.62)-.23*near+side*.018
   }
   if(p.walking&&!p.hidden&&t>=s.nextOwn){step(.185,0,true);s.nextOwn=t+.31}
   const glitch=p.flicker==null?near>.46:p.flicker>.16
   if(glitch&&t>=s.nextArc&&(p.flicker==null||!s.glitch)){
     arc(.32+near*.64,pan*.53)
     s.nextArc=t+(p.flicker==null?1.86-near*1.42:.22)
   }
   s.glitch=glitch
 }
 function update(kind,t,p={}){
   if(!on||!Number.isFinite(t))return
   if(live?.kind&&live.kind!==kind)stop()
   const s=session(),now=ctx.currentTime
   if(!s.kind){
     s.kind=kind
     s.air=source(0,0,-.06,kind==='pool'?530:921,now)
     s.floor=source(0,0,0,83,now)
     s.hum=source(kind==='pool'?61:119.8,0,.11,0,now)
     s.wet.gain.value=kind==='pool'?1.1:kind==='hall'?.84:.43
     s.nextStep=t+.21
   }
   if(t<s.last-.042||t-s.last>.48){
     // Seeking must neither replay missed cues nor rebuild a convolver for each pixel.
     s.last=t;s.nextStep=t+.21;s.nextOwn=t+.1;s.nextArc=t+.15;s.dirty=-1
   }
   if(s.dirty>=0&&now-s.dirty<.025&&t-s.last<.07)return
   const prev=s.last<0?t:s.last
   s.last=t;s.dirty=now
   if(kind==='hall')hall(s,t,prev,now)
   else if(kind==='pool'){
     const light=clamp(p.light||0)
     smooth(s.air.gain,p.dive?.21:.146,now,.18)
     smooth(s.air.freq,p.dive?214:832,now,.24)
     smooth(s.floor.gain,(p.dive?.4:.26)+.047*Math.sin(t*1.46),now,.22)
     smooth(s.hum.gain,.006+.022*light,now,.095)
     if(t>=s.nextStep){
       const k=p.dive?266:735
       knock(k*.74,k*vary(1.1,1.68),.036,.23,vary(-.63,.63))
       s.nextStep=t+vary(.9,3.5)
     }
   }else chase(s,t,p,now)
 }
 return {enable,get enabled(){return on},play,update,stop}
}
