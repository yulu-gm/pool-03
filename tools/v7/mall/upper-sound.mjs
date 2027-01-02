// Run the actual Web Audio graph without a renderer or a dev server.
// Compare an immediate click against all PCM slices finishing during load.
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { executablePath } from '../browser.mjs'
import { westBell } from '../../../src/v7/mall/plan.ts'
import times from '../../../src/calls.json' with {type:'json'}

const result=await build({entryPoints:['src/v7/shared/sound.ts'],bundle:true,format:'iife',
  globalName:'v7',target:'es2022',loader:{'.mp3':'dataurl'},write:false})
const browser=await chromium.launch({executablePath})
try {
  const page=await browser.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.setContent('<button>Play</button>')
  await page.addScriptTag({content:result.outputFiles[0].text})
  await page.evaluate(()=>{
    const test=window.probe={contexts:0,convolvers:0,kernels:[],tracks:{},pose:{floor:'M2',x:0,y:1.65,z:-9.96,yaw:0,pitch:0}}
    const pcm=new Map(),start=AudioBufferSourceNode.prototype.start
    const descriptor=Object.getOwnPropertyDescriptor(ConvolverNode.prototype,'buffer')
    Object.defineProperty(ConvolverNode.prototype,'buffer',{...descriptor,set(b){
      test.kernels.push([document.timeline.currentTime,b.sampleRate,b.length])
      if(test.rejectAt===test.kernels.length)throw Error('Kernel refused')
      descriptor.set.call(this,b)
    }})
    window.AudioContext=class extends AudioContext {
      constructor(options) {
        super({...options,sampleRate:test.rate})
        test.contexts++
        test.devices?.push(this)
      }
      createBuffer(...args){
        if(test.abortAt==='buffer')throw new DOMException('PCM allocation refused','NotSupportedError')
        return super.createBuffer(...args)
      }
      createAnalyser(){
        if(test.abortAt==='graph')throw Error('Graph allocation refused')
        return super.createAnalyser()
      }
      createConvolver(){
        test.convolvers++
        if(test.deny)throw Error('Refused room response')
        return super.createConvolver()
      }
      createStereoPanner(){
        const node=super.createStereoPanner()
        test.paths?.push(node)
        return node
      }
    }
    AudioBufferSourceNode.prototype.start=function(...args) {
      const b=this.buffer
      if(test.strikes && args[2]===.504)test.strikes.push([args[1],this.playbackRate.value])
      if(test.phones && !this.loop)test.phones.push([args[1],args[2],this.playbackRate.value])
      if(b && b.numberOfChannels===1 && (Math.abs(b.duration-1.91)<.0001 || Math.abs(b.duration-6.12)<.0001)) {
        const key=b.sampleRate+'/'+b.length, samples=b.getChannelData(0)
        if(!pcm.has(key))pcm.set(key,samples.slice())
        const reference=pcm.get(key)
        let different=0,power=0
        for(let i=0;i<b.length;i++){
          if(reference[i]!==samples[i])different++
          power+=samples[i]*samples[i]
        }
        test.tracks[key]={different,rms:Math.sqrt(power/b.length)}
      }
      return start.apply(this,args)
    }
    test.fresh=()=>v7.sound({...test.pose})
    document.querySelector('button').onclick=()=>{
      const q=test.audio??=test.fresh()
      q.set(true)
      test.immediate=test.convolvers
      for(const sound of ['projector','line'])q.emit({sound,at:[-1.448,3.219,-8.96]})
    }
  })
  for(const rate of [48000,44100])for(const warm of [false,true]){
    const contexts=await page.evaluate(async({rate,warm})=>{
      const p=probe
      p.rate=rate
      p.audio=warm?p.fresh():null
      p.convolvers=0
      p.kernels=[]
      p.tracks={}
      if(warm)for(let i=0;i<12;i++)await new Promise(requestAnimationFrame)
      return p.contexts
    },{rate,warm})
    await page.click('button')
    await page.waitForFunction(()=>{
      const a=probe.audio.stats()
      return a?.banks.length===6&&a.rms>0&&a.response==='ready'
    })
    const run=await page.evaluate(()=>{
      const p=probe,q=p.audio
      q.sync({dt:1/60,eye:1.586,speed:1.5},{surface:'carpet',outside:0,hum:.2,reverb:.35},{sight:()=>true},1,false)
      const stats=q.stats()
      q.set(false)
      return {...stats,contexts:p.contexts,immediate:p.immediate,convolvers:p.convolvers,kernels:p.kernels,tracks:p.tracks}
    })
    assert.equal(run.contexts,contexts+1,'Device opened before gesture')
    assert.equal(run.immediate,0,'Convolvers blocked play')
    assert.equal(run.convolvers,3)
    assert.equal(new Set(run.kernels.map(k=>k[0])).size,3,'Impulse kernels shared a refresh')
    assert.deepEqual(run.kernels.map(k=>k.slice(1)),[.32+.011,1.27+.021,3.52+.039].map(t=>[rate,Math.ceil(t*rate)]))
    assert.equal(run.failed,0)
    assert.equal(run.footfalls,1)
    assert.equal(run.events,2)
    assert.equal(Object.keys(run.tracks).length,2)
    for(const key of ['24000/146880',rate+'/'+Math.ceil(1.91*rate)]){
      const {different,rms}=run.tracks[key]
      assert.equal(different,0,'PCM changed between warm and cold playback')
      assert(rms>.01&&rms<.25)
    }
    await page.waitForFunction(()=>probe.audio.stats().state==='suspended')
    await page.evaluate(()=>probe.audio.set(true))
    await page.waitForFunction(()=>probe.audio.stats().state==='running')
    await page.evaluate(()=>probe.audio.dispose())
    console.log('M2',rate,warm?'prepared':'immediate',run.tracks)
  }
  // An immediate source cannot have decoded before the same JS task
  // ends. Hold the audio clock while it decodes so the test never relies
  // on the host completing an MP3 decode in a particular wall time.
  const delayed=await page.evaluate(async()=>{
    const pose={...probe.pose},q=v7.sound(pose)
    const point=[0,3.236,-9.96]
    q.set(true)
    q.emit({sound:'locker',at:point})
    const initial=q.stats().events
    q.set(false)
    pose.floor='M1'
    point[0]=300
    while(q.stats().banks.length<6 && !q.stats().failed)await new Promise(requestAnimationFrame)
    q.set(true)
    while(q.stats().state!=='running')await new Promise(requestAnimationFrame)
    q.sync({eye:1.586,speed:0},{surface:'carpet',outside:0,hum:.2,reverb:.35},{sight:()=>true},0,false)
    q.emit({sound:'locker',at:[0,3.236,-9.96]})
    const stats=q.stats(),echoes={}
    for(const floor of ['M2','H+2','P−1','00']){
      pose.floor=floor
      probe.paths=[]
      q.sync({eye:1.586,speed:1},{surface:'tile',outside:0,hum:.2,reverb:.35},{sight:()=>true},1,false)
      // First arrival is the strike. The next four are local wall returns.
      echoes[floor]=probe.paths.slice(1,5).map(n=>Math.round(n.pan.value*100)||0)
    }
    delete probe.paths
    q.dispose()
    return {initial,echoes,...stats}
  })
  assert.deepEqual(delayed.echoes,{
    M2:[-79,79,0,0], 'H+2':[79,-79,0,0], 'P−1':[79,-79,0,0], '00':[0,0,79,-79]
  })
  assert.equal(delayed.initial,0)
  assert.equal(delayed.failed,0)
  assert.equal(delayed.events,2)
  assert.deepEqual(delayed.sources.map(s=>s.floor),['M2','M1'])
  const [remote,near]=delayed.sources
  assert(remote.level>0.005 && remote.level<.1*near.level && remote.hz<near.hz)
  console.log('Delayed M2 latch retained its position and floor after crossing',remote,near)
  // Compare the actual buffer offsets and pitch of the cinema speaker,
  // the answer through the slab, and the telephone when standing near it.
  const calls=await page.evaluate(async at=>{
    const pose={...probe.pose},q=v7.sound(pose)
    q.mute(true)
    q.set(true)
    while((q.stats().banks.length<6 || q.stats().state!=='running') && !q.stats().failed)
      await new Promise(requestAnimationFrame)
    probe.phones=[]
    q.sync({eye:1.586,speed:0},{surface:'carpet',outside:0,hum:.2,reverb:.35},{sight:()=>true},0,false)
    q.emit({sound:'bell',at:[6.28,.947,-21.907],gain:1.6})
    q.emit({sound:'westEcho',floor:'M1',at})
    const above=q.stats()
    Object.assign(pose,{floor:'M1',x:at[0],y:0,z:at[2]+1.07})
    q.emit({sound:'westEcho',floor:'M1',at}) // late decode after crossing
    q.emit({sound:'ring',at})
    const below=q.stats(),phones=probe.phones
    delete probe.phones
    q.dispose()
    return {above,below,phones}
  },westBell)
  assert.equal(calls.above.state,'running')
  assert.equal(calls.above.rms,0)
  assert.deepEqual(calls.below.sources.map(s=>s.kind),['bell','westEcho','ring'])
  const [speaker,echo,phone]=calls.below.sources
  assert(speaker.pan>.35 && echo.pan<-.35 && Math.abs(phone.pan)<.001)
  assert(echo.floor==='M1' && echo.hz<speaker.hz && echo.level>speaker.level*.25 &&
    echo.level<speaker.level*.8 && speaker.level<phone.level)
  const [screen,answer,receiver]=calls.phones
  assert.deepEqual(screen,answer)
  assert.equal(screen[0],times.phone[0])
  assert.equal(receiver[0],screen[0])
  assert.equal(receiver[2],screen[2])
  assert(screen[1]/screen[2]>.5 && screen[1]/screen[2]<.68)
  console.log('Three related phone strokes',calls.phones,'cinema / downstairs',speaker,echo)
  // Answer as the first ring starts decoding, then answer an audible
  // ring. The film's pickup is a separate recording on another floor.
  const hook=await page.evaluate(async at=>{
    const pose={...probe.pose,floor:'M1',x:at[0],y:0,z:at[2]+1.07},q=v7.sound(pose)
    const ring={sound:'ring',at},pickup={sound:'pickup',at}
    const wait=async predicate=>{
      const start=performance.now()
      while(!predicate()){
        if(performance.now()-start>5000)throw Error('Hook test timeout')
        await new Promise(requestAnimationFrame)
      }
    }
    const devices=probe.devices=[]
    try{
      q.set(true)
      q.emit(ring)
      q.emit(pickup)
      q.set(false)
      const ac=devices[0]
      await wait(()=>ac.state==='suspended' && q.stats().banks.length===6)
      q.set(true)
      await wait(()=>ac.state==='running')
      q.sync({eye:1.586,speed:0},{surface:'tile',outside:0,hum:.2,reverb:.35},{sight:()=>true},0,false)
      const pending=q.stats().sources.map(s=>s.kind)
      q.emit(ring)
      const start=ac.currentTime
      await wait(()=>ac.currentTime-start>.13)
      q.emit({...pickup,floor:'M2'})
      q.emit({sound:'bell',floor:'M2',at:[6.28,.947,-21.907]})
      const voices=()=>q.stats().sources.map(s=>s.kind+'/'+s.floor)
      const before=voices()
      const answer=ac.currentTime
      q.emit(pickup)
      await wait(()=>!voices().includes('ring/M1'))
      return {pending,before,after:voices(),delay:ac.currentTime-answer}
    }finally{q.dispose();delete probe.devices}
  },westBell)
  assert.deepEqual(hook.pending,['pickup'])
  assert(hook.before.includes('ring/M1') && hook.delay>0 && hook.delay<.46)
  for(const voice of ['pickup/M1','pickup/M2','bell/M2'])assert(hook.after.includes(voice))
  console.log('West receiver cleared a delayed and a live ring without stopping the projection',hook)
  // Lose only the output device. Unlike a user pause the game continues
  // to send the 24 fps print, three bell marks and both walkers' strikes.
  const interrupted=await page.evaluate(async()=>{
    const devices=probe.devices=[],q=probe.fresh(),at=[-1.448,3.219,-8.96]
    const tick=(leg=0)=>q.sync({dt:1/60,eye:1.586,speed:1.5},
      {surface:'carpet',outside:0,hum:.2,reverb:.35},{sight:()=>true},leg,false)
    try{
      q.set(true)
      const ac=devices[0],start=performance.now()
      while(ac.state!=='running'||q.stats().banks.length<6){
        if(performance.now()-start>5000)throw Error('Missing audio before interruption')
        await new Promise(requestAnimationFrame)
      }
      tick()
      q.emit({sound:'projector',at})
      await ac.suspend()
      probe.phones=[]
      for(let i=1;i<=210;i++){
        if([27,107,188].includes(i))q.emit({sound:'bell',at})
        if(i%10===0)q.emit({sound:'heavy',at})
        tick(+(i%10===0))
      }
      const held=[q.stats().events,q.stats().footfalls,q.stats().playing,probe.phones.length]
      await ac.resume()
      tick()
      const resumed=probe.phones
      delete probe.phones
      q.emit({sound:'bell',at})
      q.emit({sound:'heavy',at})
      tick(1)
      const live=[q.stats().events,q.stats().footfalls]
      await ac.suspend()
      for(let i=0;i<180;i++)tick()
      await ac.resume()
      tick()
      return {held,resumed,live,after:q.stats().playing}
    }finally{q.dispose();delete probe.devices;delete probe.phones}
  })
  assert.deepEqual(interrupted.held,[1,0,0,0])
  assert.equal(interrupted.resumed.length,1)
  const [[seek,remaining,rate]]=interrupted.resumed
  assert(Math.abs(seek-211/60)<1e-6 && Math.abs(seek+remaining-6.12)<1e-6 && rate===1)
  assert.deepEqual(interrupted.live,[3,1])
  assert.equal(interrupted.after,0)
  console.log('No queued bells or footsteps after device interruption, projector resumed at',seek)
  // Sprint through L before the tail of the film. Its motor belongs to
  // the stopped gate, even if the sound device missed the entire trip.
  const across=await page.evaluate(async()=>{
    const devices=probe.devices=[],pose={...probe.pose},q=v7.sound(pose)
    const motor={sound:'projector',at:[-1.448,3.219,-8.96]}
    const tick=floor=>{
      pose.floor=floor
      q.sync({dt:1/60,eye:1.586,speed:0,pose},{surface:'carpet',outside:0,hum:.2,reverb:.35},
        {sight:()=>true},0,false)
    }
    const wait=async check=>{
      const start=performance.now()
      while(!check()){
        if(performance.now()-start>5000)throw Error('Missing audio crossing L')
        await new Promise(requestAnimationFrame)
      }
    }
    try{
      q.set(true)
      const ac=devices[0],voices=()=>q.stats().sources.map(s=>s.kind)
      await wait(()=>ac.state==='running' && q.stats().banks.length===6)
      tick('M2')
      q.emit(motor)
      await ac.suspend()
      tick('M2')
      probe.phones=[]
      tick('M1')
      tick('M2')
      await ac.resume()
      tick('M2')
      const stale=probe.phones.slice()
      q.emit(motor)
      const fresh=probe.phones.at(-1)
      q.emit({sound:'bell',at:[6.28,.947,-21.907]})
      const start=ac.currentTime
      tick('M1')
      await wait(()=>!voices().includes('projector')||ac.currentTime-start>.46)
      return {stale,fresh,playing:voices(),elapsed:ac.currentTime-start}
    }finally{q.dispose();delete probe.devices;delete probe.phones}
  })
  assert.deepEqual(across.stale,[],'Resurrected a stopped projector on return to M2')
  assert.deepEqual(across.fresh,[0,6.12,1])
  assert.deepEqual(across.playing,['bell'])
  assert(across.elapsed>0 && across.elapsed<.46)
  console.log('L crossing retired the old motor while preserving bell decay',across)
  const [normal,dry]=await page.evaluate(async()=>{
    const rows=[]
    for(const deny of [false,true]){
      probe.deny=deny
      const q=probe.fresh()
      q.set(true)
      const start=performance.now()
      while(q.stats().banks.length<6 || q.stats().state!=='running'){
        if(performance.now()-start>10000)throw Error('Missing step bank')
        await new Promise(requestAnimationFrame)
      }
      probe.strikes=[]
      for(const surface of ['carpet','metal','concrete','tile'])
        q.sync({eye:1.586,speed:1.4},{surface,outside:0,hum:.2,reverb:.32},{sight:()=>true},1,false)
      rows.push({...q.stats(),strikes:probe.strikes})
      q.dispose()
      delete probe.strikes
      delete probe.deny
    }
    return rows
  })
  assert.equal(normal.failed,0)
  assert.equal(dry.failed,1)
  assert.equal(dry.footfalls,4)
  assert.equal(dry.strikes.length,4*6)
  assert.deepEqual(normal.strikes,dry.strikes)
  assert(dry.strikes[0][1]<dry.strikes[18][1])
  console.log('Convolver refused, four material strikes and 20 early returns retained')
  // Keep the real audio clock and decoded MP3s. Hold only the preparation
  // queue, so the first foot can land before the first room impulse exists.
  const staged=await page.evaluate(async()=>{
    const rows=[],raf=window.requestAnimationFrame,cancel=window.cancelAnimationFrame
    const wait=()=>new Promise(resolve=>raf.call(window,resolve))
    try {
      for(const scenario of ['ready','fail2','stop1','stop2','latePCM']){
        const pending=new Map()
        let id=0
        window.requestAnimationFrame=fn=>{pending.set(++id,fn);return id}
        window.cancelAnimationFrame=n=>pending.delete(n)
        probe.kernels=[]
        probe.rejectAt=scenario==='fail2'?2:0
        const q=probe.fresh()
        q.set(true)
        try {
          const start=performance.now()
          while(q.stats().banks.length<6 || q.stats().state!=='running'){
            if(performance.now()-start>10000)throw Error('Missing audio before the first step')
            await wait()
          }
          const walk=()=>q.sync({eye:1.586,speed:1.4},{surface:'metal',outside:0,hum:.25,reverb:.32},{sight:()=>true},1,false)
          const advance=async()=>{
            await wait()
            if(pending.size!==1)throw Error('Expected one pending impulse, got '+pending.size)
            const [[i,fn]]=pending
            pending.delete(i)
            fn()
          }
          probe.strikes=[]
          if(scenario==='latePCM')probe.abortAt='buffer'
          walk()
          if(q.stats().footfalls!==1 || probe.strikes.length!==6 || probe.kernels.length)throw Error('First strike waited for reverb')
          if(scenario!=='latePCM')await advance()
          q.set(false)
          while(q.stats().state!=='suspended')await wait()
          if(scenario!=='stop1'&&scenario!=='latePCM')await advance()
          if(scenario==='ready')await advance()
          if(!scenario.startsWith('stop')){
            q.set(true)
            while(q.stats().state!=='running')await wait()
            walk()
          }
          const stats=q.stats()
          if(stats.footfalls*6!==probe.strikes.length)throw Error('Missing or duplicated early response')
          q.dispose()
          rows.push({scenario,kernels:probe.kernels.length,pending:pending.size,failed:stats.failed,
            footfalls:stats.footfalls,response:stats.response,strikes:probe.strikes})
        }finally{q.dispose();delete probe.strikes;delete probe.abortAt}
      }
    }finally {
      window.requestAnimationFrame=raf
      window.cancelAnimationFrame=cancel
      delete probe.rejectAt
    }
    return rows
  })
  assert.deepEqual(staged.map(r=>[r.scenario,r.kernels,r.pending,r.failed,r.footfalls,r.response]),[
    ['ready',3,0,0,2,'ready'],['fail2',2,0,1,2,'dry'],
    ['stop1',1,0,0,1,'loading'],['stop2',2,0,0,1,'loading'],['latePCM',0,0,1,2,'dry']
  ])
  assert.deepEqual(staged[0].strikes,staged[1].strikes,'Late kernel failure changed footstep sequence')
  assert.deepEqual(staged[0].strikes,staged[4].strikes,'Pad failure changed footstep sequence')
  console.log('First step before reverb, pause, pad and kernel failures and two partial releases OK')
  // The OS accepted the context, but an allocation failed before the
  // graph became playable. Retry on the same game session and PCM cache.
  const retries=await page.evaluate(async()=>{
    const devices=probe.devices=[],q=probe.fresh()
    const wait=async predicate=>{
      const start=performance.now()
      while(!predicate()){
        if(performance.now()-start>10000)throw Error('Audio device did not settle during retry')
        await new Promise(requestAnimationFrame)
      }
    }
    try{
      for(const phase of ['buffer','graph']){
        probe.abortAt=phase
        q.set(true)
        if(q.stats())throw Error('Published an incomplete audio graph')
        q.set(false)
        await wait(()=>devices.at(-1)?.state==='closed')
      }
      delete probe.abortAt
      q.set(true)
      q.emit({sound:'projector',at:[-1.448,3.219,-8.96]})
      await wait(()=>q.stats()?.state==='running'&&q.stats().response==='ready'&&q.stats().banks.length===6)
      const {events,failed}=q.stats()
      q.dispose()
      await wait(()=>devices.every(ac=>ac.state==='closed'))
      return [devices.length,events,failed]
    }finally{q.dispose();delete probe.devices;delete probe.abortAt}
  })
  assert.deepEqual(retries,[3,1,0])
  console.log('Two failed graph allocations closed their devices and playback recovered')
  const aborted=await page.evaluate(async()=>{
    const q=probe.fresh(),opened=probe.contexts
    // Exercise the URL fallback with all six transfers still in flight.
    const fetch=window.fetch,decode=Uint8Array.fromBase64
    let pending=0,cancelled=0
    probe.convolvers=0
    try{
      Uint8Array.fromBase64=undefined
      window.fetch=(_url,options)=>new Promise((_,reject)=>{
        pending++
        options?.signal?.addEventListener('abort',()=>{cancelled++;reject(options.signal.reason)},{once:true})
      })
      q.set(true)
      q.dispose()
      q.set(true)
      for(let i=0;i<3;i++)await new Promise(requestAnimationFrame)
      return [probe.contexts-opened,probe.convolvers,pending,cancelled]
    }finally{
      window.fetch=fetch
      Uint8Array.fromBase64=decode
    }
  })
  assert.deepEqual(aborted,[1,0,6,6],'Disposal left a room, extra device or pending transfer behind')
  assert.deepEqual(errors,[])
} finally {await browser.close()}
