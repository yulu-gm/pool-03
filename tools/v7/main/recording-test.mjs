// Measure the single 041 contact on the way out of five different
// playback paths. No sample files or microphone access are needed.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {modules} from '../import.mjs'
import {launch,local,errors} from '../browser.mjs'
const {railRecording,recordingMeter,stampLength,stampRate,playback}=await modules("export * from './src/v7/main/recording'")
const tape=()=>{
  const pcm=new Float32Array(stampLength)
  assert.equal([...railRecording(pcm)].length,Math.floor(stampLength/1024))
  return pcm
}
const a=tape()
assert.deepEqual(tape(),a)
const rms=(t,d)=>Math.sqrt(a.slice(t*stampRate,(t+d)*stampRate).reduce((s,f)=>s+f*f,0)/(stampRate*d))
assert(Math.max(...a.map(Math.abs))<.87)
for(const t of [0,.29]){
  assert(rms(t,.06)>.086&&recordingMeter(t+.043)>.75)
  assert(rms(t+.22,.05)<.0022&&recordingMeter(t+.23)<.32)
}
for(let j=0;j<19;j++){
  const t=.762+j*.033
  assert(rms(t,.046)>.015&&recordingMeter(t+.034)>.115)
}
assert(rms(1.57,.1)<.001&&recordingMeter(1.7)===0)
console.log(stampLength,'samples, 2 distinct knocks and sustained friction, both VU pointers synchronized')
if(!process.argv.includes('--play'))process.exit(0)
const out='checks/v7/recording'
mkdirSync(out,{recursive:true})
function instrument(){
  const original=AudioNode.prototype.connect,begin=AudioBufferSourceNode.prototype.start
  const links=new WeakMap(),events=[],slices=[]
  let ready,meter,first
  AudioNode.prototype.connect=function(to,...rest){
    const r=original.call(this,to,...rest)
    if(!links.has(this))links.set(this,to)
    if(!ready&&to===this.context.destination){
      const ctx=this.context
      const src=`registerProcessor('envelope',class extends AudioWorkletProcessor{
        process(ins){
          if(!ins[0]?.length)return true
          let e=0,p=0,n=0
          for(const channel of ins[0])for(const x of channel){e+=x*x;p=Math.max(p,Math.abs(x));n++}
          if(e>1.e-16)this.port.postMessage([currentTime,e/n,p])
          return true
        }
      })`
      const url='data:text/javascript;base64,'+btoa(src)
      ready=ctx.audioWorklet.addModule(url).then(()=>{
        meter=new AudioWorkletNode(ctx,'envelope')
        meter.port.onmessage=({data})=>slices.push(data)
        original.call(meter,ctx.destination)
      })
    }
    return r
  }
  AudioBufferSourceNode.prototype.start=function(...args){
    const cut=[],buffer=this.buffer
    const at=Math.max(this.context.currentTime,args[0]||0)
    const match=buffer.sampleRate===24000&&buffer.length===40800
    let pan=null,gain
    for(let n=links.get(this),i=0;n&&i<8;i++,n=links.get(n)){
      if(n instanceof GainNode)gain=n.gain.value
      if(n instanceof BiquadFilterNode)cut.push([n.type,n.frequency.value])
      if(n instanceof StereoPannerNode){
        pan=n.pan.value
        if(match)original.call(n,meter)
        break
      }
    }
    if(match)first??=buffer
    const note=cut[0]?.[0]==='bandpass'?cut[0][1]:0
    if(match||note)events.push({match,same:first===buffer,at,note,pan,cut,gain})
    return begin.apply(this,args)
  }
  window.contact={ready:()=>ready,clear(){slices.length=0;events.length=0},
    report(){
      const track=events.filter(e=>e.match)
      function level(t,d){
        const rows=slices.filter(([p])=>p>=track[0].at+t&&p<track[0].at+t+d)
        return +(10*Math.log10(1e-12+rows.reduce((n,r)=>n+r[1],0)/Math.max(1,rows.length))).toFixed(2)
      }
      const db=track.length?[[0,.158],[.29,.158],[.703,.14],[.9,.2],[1.15,.25]].map(args=>level(...args)):[]
      const peak=slices.reduce((p,r)=>Math.max(p,r[2]),0)
      return {track,db,peak,attacks:events.filter(e=>e.note)}
    }}
}
const tests=[
  ['record','B−2',[18.15,1.58,-9.22,18.15,1.05,-10.45],{tape:1,power:1}],
  ['master','00',[-8.4,1.58,-8.47,-8.48,1.55,-9.43],{mirror:1,liftDown:1}],
  ['badge','00',[7.56,1.58,12.72,7.56,.46,13.86],{mirror:1,liftDown:1,master:1}],
  ['call','M1',[-35.45,1.58,-3.62,-35.45,1.41,-5],{night:1,shadow:2}],
  ['finish','H+2',[8.586,1.58,6.87,8.586,1.234,5.63],{paper:1,master:1,badge:1,ledger:1,record:1,mirror:1}]
]
const browser=await launch()
try{
 const page=await browser.newPage({offline:true,viewport:{width:800,height:600}})
 const problems=errors(page)
 await page.addInitScript(instrument)
 await page.goto(local('dist/POOL-03-V7.html')+'?qa')
 await page.waitForFunction(()=>window.poolQA)
 await page.evaluate(async()=>{poolQA.play();await contact.ready()})
 const run=async(floor,q,flags)=>{
   await page.evaluate(async({floor,q,flags})=>{
     poolQA.pause()
     await poolQA.place(floor,q,flags,5)
     await poolQA.wait()
     contact.clear()
     poolQA.play()
   },{floor,q,flags})
   await page.waitForTimeout(274)
 }
 const play=async flag=>{
   await page.keyboard.down('e')
   await page.waitForFunction(key=>key==='call'?poolQA.state().prompt.includes('回拨'):!!poolQA.state().flags[key],flag,{timeout:5000})
   await page.keyboard.up('e')
 }
 const inspect=()=>page.evaluate(()=>contact.report())
 const report={}
 for(const [key,floor,q,flags] of tests){
   if(key==='call'&&process.argv.includes('--main-only'))continue
   await run(floor,q,flags)
   await play(key==='finish'?'done':key)
   await page.waitForTimeout(1750)
   const r=report[key]=await inspect()
   console.log(key,'dBFS after spatialization',r.db,'peak',r.peak.toFixed(3))
   assert.equal(r.track.length,1)
   const [v]=r.track
   assert(v.same&&v.pan!==null&&v.gain>0)
   assert.deepEqual(v.cut.slice(0,2).map(s=>s[1]),playback[key].slice(0,2))
   assert(r.peak>.085&&r.peak<.82)
   assert(r.db.every(x=>x> -43&&x< -12))
   assert(Math.abs(r.db[3]-r.db[4])<3.5)
   if(key==='call'){
     await page.keyboard.press('e')
     await page.waitForFunction(()=>poolQA.state().room==='desk',null,{timeout:10000})
     await page.waitForTimeout(1220)
     const knocks=(await inspect()).attacks
     const feet=knocks.filter(e=>e.note===85)
     assert.equal(knocks.filter(e=>e.note===1230).length,1)
     assert.equal(feet.length,2)
     assert(feet.every(e=>e.pan>.06&&e.cut[1][1]<9700&&e.gain>0))
     assert(Math.abs(feet[1].at-feet[0].at-.497)<.145)
     report.redial=feet
   }
 }
 for(const [flag,wait,frequency] of [['l0Key',0,3947],['l0Checked',1,419],['l0C',0,3372],['night',0,1230]]){
   if(flag==='night'&&process.argv.includes('--main-only'))continue
   const gate=flag==='l0C',ghost=flag==='night'
   const q=ghost?[13.95,1.58,-7.955,13.95,1.06,-9.03]:gate?[29.63,1.58,1.24,30.71,.95,1.2]:[-12.3,1.58,-9.6,-11.31,1.02,-9.6]
   await run('L0',q,ghost?{night:1,shadow:2,l0Seen:1}:{l0Seen:1,l0Fuse:1,l0Chase:1,copy:1,l0Wait:wait,l0Key:+gate})
   if(!ghost)await play(flag)
   else{
     await page.keyboard.down('e')
     try{await page.waitForFunction(()=>poolQA.state().motion.dispatchSwing>0,null,{timeout:10000})}
     finally{await page.keyboard.up('e')}
     await page.waitForFunction(()=>poolQA.state().motion.dispatchSwing>=.999,null,{timeout:10000})
     assert.equal(await page.evaluate(()=>poolQA.state().room),'ghost')
     assert.equal((await inspect()).attacks.filter(e=>e.note===frequency).length,0,'Early dispatch sound')
     await page.keyboard.down('w')
     try{await page.waitForFunction(()=>poolQA.state().room==='sorting',null,{timeout:10000})}
     finally{await page.keyboard.up('w')}
   }
   const notes=(await inspect()).attacks.filter(e=>e.note===frequency)
   assert.equal(notes.length,flag==='l0Key'?4:1)
   report[flag]=notes
 }
 assert.deepEqual(problems,[])
 writeFileSync(out+'/report.json',JSON.stringify(report,null,2))
 console.log('PASS · return footsteps, single dispatch, key, empty tray and latch')
}finally{await browser.close()}
