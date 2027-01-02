// Tap the game's own speaker graph in an isolated, muted Chrome process.
// No microphone, OS recording, remote resource or alternate game bundle.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {launch,errors,local} from '../browser.mjs'
import {groups} from '../cameras.mjs'
import {modules} from '../import.mjs'
const {rooms,roomAt,frame,profiles,indirect,reversedCart,roomSound}=await modules(`
  export {rooms,roomAt,frame} from './src/v7/shared/world'
  export {profiles,indirect,reversedCart,roomSound} from './src/v7/main/foley'`)
const all=process.argv.includes('--all')
const target=process.argv.slice(2).find(q=>!q.startsWith('--'))||'dist/POOL-03-V7.html'
const dir='checks/v7/audio'
mkdirSync(dir,{recursive:true})
const result={version:'main',stages:{}}
assert.deepEqual(Object.keys(profiles).sort(),Object.keys(rooms).sort())
const peer={bed:'v7/mall/peer',gain:.11,wet:.2,decay:1.1}
assert.strictEqual(roomSound(peer,{floor:'M1',room:'clock'}),peer,'peer ambience was replaced by main room')
for(const [id,[material,wet,decay,gain]] of Object.entries(profiles)){
  assert(material&&wet>0&&wet<1&&decay>0&&decay<4&&gain>.2,id)
}
for(const [floor,room,point,source,exit,distance] of [
  ['L0','typing',[11.42,0,10.33],[-29,2.5,1.2],[10.56,1.6,6],3],
  ['N+1','back',[16.83,0,7.56],[-14.91,1.038,3.625],[-4.845,1.6,7.8],1],
  ['H+2','bridge',[20.05,2.4,-2.535],[1.769,.142,11.26],[11.2,1.6,-7.35],2],
]){
  const f=frame(floor),[x,y,z]=f.world(...point)
  const path=indirect({floor,room,motion:{}},{x,y,z},f.world(...source))
  assert.deepEqual(path.mouth,f.world(...exit));assert.equal(path.bends,distance)
}
{
  const f=frame('L0'),[x,y,z]=f.world(-14,0,-9.6)
  const path=copywet=>indirect({floor:'L0',room:'copy',motion:{copywet}},{x,y,z},f.world(-22.89,.03,-9.47))
  assert.equal(path(0),null);assert.equal(path(1).bends,1)
}
for(const p of [.0001,.27,.50,.75,.995,1]){
  const hit=reversedCart({floor:'H+2',clock:6,motion:{backwards:p},flags:{cartAt:4}})
  if(p===1)assert.equal(hit,undefined)
  else assert.deepEqual(hit.at,frame('H+2').world(1.769,.142,7.835+6.314*p))
}
function install(){
  const links=new WeakMap(),active=new Map(),events=[],taps=[]
  const connect=AudioNode.prototype.connect,start=AudioBufferSourceNode.prototype.start
  let ac,main,fx,probe,ids=0
  const meter=(ctx,node)=>{
    const split=ctx.createChannelSplitter(2)
    connect.call(node,split)
    const ch=[0,1].map(i=>{
      const a=ctx.createAnalyser()
      a.fftSize=2048;connect.call(split,a,i)
      return a
    })
    const buf=new Float32Array(ch[0].fftSize)
    return ()=>ch.map(a=>{
      a.getFloatTimeDomainData(buf)
      let peak=0,power=0
      for(const n of buf){power+=n*n;peak=Math.max(peak,Math.abs(n))}
      return {peak,rms:Math.sqrt(power/buf.length)}
    })
  }
  AudioNode.prototype.connect=function(target,...args){
    const value=connect.call(this,target,...args)
    if(!links.has(this))links.set(this,target)
    if(this instanceof DelayNode)taps.push(this)
    if(target===this.context.destination){
      ac=this.context;main=meter(ac,this)
      const b=ac.createGain(),out=ac.createGain();out.gain.value=0
      connect.call(b,out);connect.call(out,ac.destination)
      fx=meter(ac,b);probe=b
    }
    return value
  }
  AudioBufferSourceNode.prototype.start=function(...args){
    const ret=start.apply(this,args)
    const d=this.buffer.duration
    let node=links.get(this),gain,filter,pan
    const hz=node?.type==='bandpass'?Math.round(node.frequency.value):0
    const kind=d>15?'bed':hz?'hit':this.loop?'motor':d>10?'foot':d>7?'casters':this.buffer.sampleRate===16000?'bell':d>.87?'drop':'servo'
    for(let i=0;node&&i<7;i++,node=links.get(node)){
      if(node instanceof GainNode)gain=node.gain
      if(node instanceof BiquadFilterNode&&node.type==='lowpass')filter=node.frequency
      if(node instanceof StereoPannerNode){pan=node.pan;break}
      if(kind==='bed')break
    }
    // Tap only the first mechanical attack, or the wheel/drop itself.
    // Keep the probe separate from the production graph's reverb.
    if(node&&pan&&probe&&(hz===517||hz===930||kind==='casters'||kind==='drop'||kind==='bell'))connect.call(node,probe)
    const id=++ids
    const e={id,kind,hz,offset:args[1]||0,at:Math.max(ac.currentTime,args[0]||0),dur:d,
      pan:pan?.value,initial:gain?.value,cutoff:filter?.value}
    active.set(id,{node:this,e,gain,pan})
    events.push(e)
    this.addEventListener('ended',()=>{active.delete(id);e.end=ac.currentTime},{once:true})
    return ret
  }
  const frequencies=Float32Array.from({length:193},(_,i)=>i*100)
  const magnitude=new Float32Array(frequencies.length),phase=new Float32Array(frequencies.length)
  function feedback(tap){
    // A lowpass BiquadFilterNode uses Q in dB. A resonant shoulder above
    // unity made long gallery recordings oscillate around 3.8 kHz.
    const filter=links.get(tap),gain=links.get(filter).gain.value
    filter.getFrequencyResponse(frequencies,magnitude,phase)
    return gain*Math.max(...magnitude)
  }
  window.audioQA={
    snapshot:()=>({time:ac.currentTime,context:ac.state,rate:ac.sampleRate,
      // Estimate the nominal low-band RT60 from the actual delay lengths and
      // smoothed feedback gains, not the desired values in the room table.
      loopGain:taps.map(feedback),
      decay:taps.map(tap=>-6.908*tap.delayTime.value/Math.log(links.get(links.get(tap)).gain.value)),
      events:events.splice(0),active:[...active.values()].map(({e,gain,node,pan})=>({...e,gain:gain?.value,position:pan?.value,rate:node.playbackRate.value}))}),
    async record(seconds){
      const samples=[]
      const end=performance.now()+seconds*1000
      do{
        samples.push({time:ac.currentTime,main:main(),fx:fx()})
        await new Promise(done=>setTimeout(done,18))
      }while(performance.now()<end)
      return samples
    }
  }
}
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:768,height:576}})
  const failed=errors(page),network=[]
  await page.addInitScript(install)
  page.on('request',req=>{if(/^https?:/.test(req.url()))network.push(req.url())})
  await page.goto(local(target)+'?qa&low')
  await page.waitForSelector('body[data-ready="1"]',{timeout:26000})
  result.browser=await browser.version()
  const snap=()=>page.evaluate(()=>window.audioQA.snapshot())
  const play=()=>page.evaluate(()=>poolQA.play())
  const pause=()=>page.evaluate(()=>poolQA.pause())
  async function place(name,qry={}){
    const floor=Object.keys(groups).find(k=>groups[k][name])
    const [x,y,z,tx,ty,tz,feet=0,flags={}]=groups[floor][name]
    await pause()
    await page.evaluate(async args=>{
      await poolQA.place(...args)
      if(args[5]!==undefined)poolQA.point({yaw:args[5]})
      audioQA.snapshot()
      poolQA.play()
    },[floor,[x,y,z,tx,ty,tz],{...flags,...qry.flags},4,y-feet,qry.yaw])
  }
  async function take(name,seconds){
    const samples=await page.evaluate(t=>audioQA.record(t),seconds)
    const s=await snap()
    const state=await page.evaluate(()=>{const {floor,room,flags,prompt}=poolQA.state();return {floor,room,flags,prompt}})
    const rms=(kind,k)=>Math.sqrt(samples.reduce((v,a)=>v+a[kind][k].rms**2,0)/samples.length)
    const peak=Math.max(...samples.flatMap(x=>x.main.map(c=>c.peak)))
    const mean=[rms('main',0),rms('main',1)],solo=[rms('fx',0),rms('fx',1)]
    const bed=s.active.filter(x=>x.kind==='bed').sort((a,b)=>b.gain-a.gain)[0]
    const events=s.events
    const tokens=events.filter(e=>[517,930,85].includes(e.hz)||['drop','casters','foot','bell'].includes(e.kind))
    result.stages[name]={...state,mean,solo,peak,...s}
    const mark=arr=>arr.map(x=>x.toFixed(4)).join('/')
    const decay=s.decay.at(-1)
    console.log(name,state.room,'rms',mark(mean),'fx',mark(solo),'peak',peak.toFixed(3),'voices',s.active.length,'gain',bed?.gain?.toFixed(3),'decay',decay.toFixed(2),tokens.map(e=>e.hz||e.kind).join(','))
    assert.equal(s.decay.length,4)
    assert(s.loopGain.every(k=>k>=0&&k<.949),name+' unstable return '+s.loopGain)
    assert(s.decay.every(d=>Number.isFinite(d)&&d>0&&d<4))
    assert(peak<.985&&Number.isFinite(peak),name+' nonfinite or clipped')
    return {mean,solo,peak,s,tokens,bed,state,decay}
  }
  await play()
  const first=await take('desk',1.32)
  assert(first.bed&&first.bed.gain>.25&&first.mean.every(v=>v>.001))
  assert(Math.abs(first.decay-.60)<.03)
  await page.keyboard.down('w')
  const walking=await take('walking',.91)
  await page.keyboard.up('w')
  assert(walking.tokens.some(e=>e.kind==='foot'))
  await page.keyboard.press('m');await page.waitForTimeout(280)
  const muted=await take('muted',.25)
  assert(muted.peak<.00002)
  await page.keyboard.press('m');await page.waitForTimeout(190)
  await pause();await page.waitForTimeout(185)
  const suspended=await snap()
  assert.equal(suspended.context,'suspended')
  await page.waitForTimeout(130)
  assert(Math.abs((await snap()).time-suspended.time)<.01)
  for(let i=0;i<4;i++){await play();await pause()}
  await play();await page.waitForTimeout(150)
  assert.equal((await snap()).context,'running')

  for(const [yaw,ear] of [[0,0],[Math.PI,1]]){
    await place('back',{yaw})
    const shot=await take(ear?'telex-right':'telex-left',1.1)
    assert.equal(shot.state.room,'back')
    assert(shot.bed.gain<.236&&shot.bed.gain>.154)
    assert.equal(shot.tokens.filter(e=>e.hz===517).length,2)
    assert(shot.solo[ear]>.00003&&shot.solo[ear]>2*shot.solo[1-ear])
  }
  await place('paper')
  const feed=await take('pbx',.84)
  assert(feed.solo[0]+feed.solo[1]>.0004)
  await page.keyboard.down('e')
  await page.waitForFunction(()=>poolQA.state().flags.paper===1,null,{timeout:4200})
  await page.keyboard.up('e')
  // Advance past the longest possible interval. No further paper feed
  // should escape after the tape has been pulled.
  await page.evaluate(()=>poolQA.step(428))
  const quiet=await take('paper-removed',1.08)
  assert(!quiet.tokens.some(e=>e.hz===517))
  await place('bridge')
  const bridge=await take('bridge',1.65)
  assert(bridge.tokens.find(e=>e.kind==='casters'))
  assert(Math.max(...bridge.solo)>.0001)
  if(all){
    // Walk the lens from the guide to the transom without restarting the
    // clock. The previous cue must give way to a single moving axle.
    const sight=([x,y,z,u,v,w])=>frame('H+2').pose({x,y:y-1.58,z,
      yaw:Math.atan2(x-u,z-w),pitch:Math.atan2(v-y,Math.hypot(x-u,z-w))})
    const window=[15.16,3.98,-3.43,4.48,1.27,15.199]
    const desk=[3.171,1.58,8.1,1.769,.918,15.19]
    await page.evaluate(p=>poolQA.point(p),sight(window))
    for(const route of ['cartBridge','cartLobby']){
      if(route==='cartLobby'){
        await pause()
        await page.evaluate(async q=>{
          await poolQA.place('H+2',q,{ledger:1},4,1.58)
          audioQA.snapshot()
          poolQA.play()
        },desk)
      }
      await page.waitForFunction(key=>!!poolQA.state().flags[key],route,{timeout:3000})
      const block=await page.evaluate(async()=>{
        const rows=[],start=performance.now()
        let mid
        do{
          const g=poolQA.state(),a=audioQA.snapshot(),p=g.motion.backwards
          const wheels=a.active.filter(e=>e.kind==='casters')
          rows.push({p,t:g.time-g.flags.cartAt,wheels})
          if(!mid&&p>.35&&p<.62)mid=poolQA.save()
          if(g.time-g.flags.cartAt>5.47)break
          await new Promise(done=>setTimeout(done,95))
        }while(performance.now()-start<9000)
        return {rows,mid}
      })
      result.stages[route]=block.rows
      const moving=block.rows.filter(r=>r.p>.043&&r.p<.96)
      assert(moving.length>9&&moving.every(r=>r.wheels.length===1),route+' wheel hand-off')
      assert.equal(block.rows.at(-1).wheels.length,0,route+' stopped image still playing')
      const left=moving[0].wheels[0],right=moving.at(-1).wheels[0]
      assert.equal(left.id,right.id,route+' replayed the wheel sample')
      assert(Math.max(...moving.map(r=>r.wheels[0].rate))>1)
      console.log(route,'source',left.id,'pan',left.position.toFixed(3),'to',right.position.toFixed(3))
      if(route==='cartBridge'){
        assert(Math.abs(right.position-left.position)>.029&&Math.abs(left.position)<.35,'wheel points to wrong gallery opening')
      }else{
        assert(Math.abs(right.position-left.position)>.23)
        await pause()
        await page.evaluate(async save=>{await poolQA.load(save);audioQA.snapshot();poolQA.play()},block.mid)
        const resumed=await take('cart-resume',.82)
        assert(resumed.tokens.some(e=>e.kind==='casters'&&e.offset>1.95&&e.offset<3.95),'cart restarted at beginning')
      }
    }
  }
  // F landing. A caster behind a locked room should sound through
  // the door, then stop. Never grant credit for the 07 sighting.
  await place('hallway')
  const scratch=await take('behind501',2.35)
  const shoes=scratch.tokens.filter(e=>e.kind==='casters')
  assert.equal(shoes.length,1)
  assert(shoes[0].cutoff<2100&&Math.abs(shoes[0].pan)>.59)
  assert(!scratch.state.flags.cartAt&&!scratch.state.flags.cartNote)
  assert(scratch.s.events.some(e=>e.hz===418))
  assert(Math.max(...scratch.solo)>.0001)
  // The 05 desk answers once. This is not the six-strike west stair
  // relay. The optional answer is spatially detached from the plunger.
  await place('nightBell')
  await page.waitForFunction(()=>poolQA.state().prompt.includes('按服务铃'))
  await page.keyboard.down('e')
  const called=await take('call05',2.17)
  await page.keyboard.up('e')
  const hit=called.tokens.filter(e=>e.kind==='bell')
  const roll=called.tokens.filter(e=>e.kind==='casters')
  assert.equal(hit.length,1)
  assert.equal(roll.length,1)
  assert(roll[0].at-hit[0].at>.73&&roll[0].at-hit[0].at<1.76)
  assert(Math.abs(roll[0].pan-hit[0].pan)>.12)
  assert(!called.state.flags.cartAt&&!called.state.flags.ledger)
  const axle=called.s.active.find(e=>e.id===roll[0].id)
  assert(axle?.gain>.009)
  await place('clock')
  const clock=await take('clock',3.98)
  assert.equal(clock.tokens.filter(e=>e.hz===930).length,3)
  assert(Math.abs(clock.bed.dur-23.42)<.2)
  await place('valve')
  const valve=await take('valve',.93)
  assert(valve.tokens.find(e=>e.kind==='drop'))
  await page.keyboard.down('e')
  await page.waitForFunction(()=>poolQA.state().flags.drain===1,null,{timeout:4600})
  await page.keyboard.up('e')
  const drain=await take('drain',1.62)
  assert(!drain.tokens.some(e=>e.kind==='drop'&&e.at>drain.s.time-1.4))
  await place('dive')
  const dive=await take('dive',1.07)
  assert(dive.mean.every(v=>v>.0001))
  assert(Math.abs(dive.decay-.52)<.04)
  if(all){
    await place('abyss')
    const deep=await take('deep-decay',11.3)
    assert(Math.abs(deep.decay-3.75)<.05)
    assert(deep.mean.every(x=>x>.001&&x<.075))
    assert(deep.tokens.some(e=>e.kind==='drop'))
  }
  await place('video')
  const tv=await take('video',1.09)
  assert(tv.s.active.some(e=>e.kind==='motor'))
  for(const l0Wait of [0,1]){
    await place('switchbox',{flags:{l0Wait,l0Fuse:1,l0Chase:1,l0Seen:1}})
    await page.waitForTimeout(320)
    await page.keyboard.down('r')
    await page.waitForFunction(()=>poolQA.state().clip.signal>0,null,{timeout:3000})
    await page.keyboard.up('r')
    const lure=await take(l0Wait?'lure-linen':'lure-west',1.79)
    assert.equal(lure.tokens.filter(e=>e.kind==='bell').length,6)
    assert(Math.max(...lure.solo)>.001)
  }
  await place('court188')
  const court=await take('atrium',1.12)
  assert(Math.abs(court.decay-3.04)<.16&&court.decay>first.decay*4)
  await place('desk')
  await page.evaluate(async()=>{
    await poolQA.pause()
    await poolQA.place('L0',[5.37,1.58,1.2,18,1.58,1.2],{},4,1.58)
    audioQA.snapshot();poolQA.play()
  })
  await page.keyboard.down('w')
  await page.waitForFunction(()=>poolQA.state().clip.stage==='blackout')
  await page.keyboard.up('w')
  const early=await take('blackout-early',2.29)
  const late=await take('blackout-late',8.45)
  const contacts=[...early.tokens,...late.tokens].filter(e=>e.hz===85)
  assert.equal(contacts.length,18)
  assert(contacts.at(-1).initial>contacts[0].initial*1.5)
  assert.equal(late.s.active.filter(e=>e.kind==='bed').length,1)
  assert(late.s.active.filter(e=>e.kind==='motor').length<=3)
  if(all){
    const visited=new Set()
    for(const [floor,views] of Object.entries(groups)){
      for(const [name,[x,,z]] of Object.entries(views)){
        const expected=roomAt(floor,x,z)
        if(!expected||visited.has(expected))continue
        await place(name)
        const here=await take('room-'+expected,.52)
        assert.equal(here.state.room,expected,name)
        assert(here.mean.every(v=>v>.00045&&v<.16),expected+' listener level out of bounds')
        assert(here.s.active.filter(e=>e.kind==='bed').length<=2,expected+' stale bed')
        assert(here.s.active.filter(e=>e.kind==='motor').length<=3,expected+' stale machine')
        visited.add(here.state.room)
      }
    }
    assert.deepEqual([...visited].sort(),Object.keys(rooms).sort())
    console.log('PASS • 42 / 42 in-game stereo samples')
  }
  await pause()
  assert.deepEqual(failed,[])
  assert.deepEqual(network,[])
  console.log('PASS • 42 profiles, portal paths, live stereo, mute, pause, floor changes, timed evidence and blackout')
}finally{
  writeFileSync(dir+(all?'/all.json':'/measure.json'),JSON.stringify(result,null,2)+'\n')
  await browser.close()
}
