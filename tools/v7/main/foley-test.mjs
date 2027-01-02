// Real-time regression for the three close sounds. No microphone or system
// playback. Read the live spatial feeds, not a second rendering of the mix.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {launch,local,errors} from '../browser.mjs'
import {modules} from '../import.mjs'
const args=process.argv.slice(2),win=args.includes('--win'),low=args.includes('--low')
const dir='checks/v7/'+(args.find(s=>s.startsWith('--out='))?.slice(6)||'foley'+(win?'-win':'')+(low?'-low':''))
assert(/^checks\/v7\/[\w-]+$/.test(dir))
mkdirSync(dir,{recursive:true})
const target=args.find(q=>q.startsWith('--target='))?.slice(9)||'dist/POOL-03-V7.html'
const {contact,hides}=await modules("export {contact} from './src/v7/main/contact';export {hides} from './src/v7/shared/world'")
const signatures={}
for(const name of ['locker','latch','crawl','sole','downstroke','upstroke']){
  // Match the source lengths produced by this build, without instrumenting
  // the game itself or confusing unrelated one-shots on the same audio bus.
  const ac={createBuffer(ch,n,hz){
    assert.equal(ch,1)
    const data=new Float32Array(n)
    return {hz,n,getChannelData:()=>data}
  }}
  const b=contact(ac,name)
  assert(Math.max(...b.getChannelData(0).map(Math.abs))<1)
  signatures[b.hz+':'+b.n]=name
}
function tap({signatures,win}){
  if(win)Object.defineProperty(navigator,'platform',{get:()=> 'Win32'})
  const path=new WeakMap(),created=new WeakMap(),buffers=new Set(),hits=[]
  const connect=AudioNode.prototype.connect,start=AudioBufferSourceNode.prototype.start,make=AudioContext.prototype.createBuffer
  AudioNode.prototype.connect=function(to){
    if(!path.has(this))path.set(this,to)
    return connect.apply(this,arguments)
  }
  AudioContext.prototype.createBuffer=function(){
    const b=make.apply(this,arguments)
    created.set(b,performance.now())
    return b
  }
  AudioBufferSourceNode.prototype.start=function(){
    const ret=start.apply(this,arguments)
    const b=this.buffer,name=signatures[b.sampleRate+':'+b.length]
    if(!name||this.loop)return ret
    const fresh=!buffers.has(b)
    buffers.add(b)
    const ac=this.context,feed=path.get(this),lp=path.get(feed),spatial=lp instanceof BiquadFilterNode
    const pan=spatial?path.get(lp):null
    const g=poolQA.state()
    const e={name,t:g.time,y:g.local.y,under:g.under,ac:ac.currentTime,hidden:g.clip?.hidden,
      gain:feed.gain.value,cut:spatial?lp.frequency.value:null,pan:pan?.pan.value,l:0,r:0,
      buildMs:fresh?performance.now()-created.get(b):undefined}
    hits.push(e)
    const split=ac.createChannelSplitter(2)
    // A player's own wake is mono. Duplicate it only on the measurement
    // side, preserving the real listener's low-pass and room return.
    const side=ac.createGain()
    side.channelCount=2;side.channelCountMode='explicit'
    connect.call(pan||feed,side);connect.call(side,split)
    const pair=['l','r'].map((key,i)=>{
      const meter=ac.createAnalyser(),frame=new Float32Array(2048)
      meter.fftSize=frame.length;connect.call(split,meter,i)
      return ()=>{
        meter.getFloatTimeDomainData(frame)
        let power=0
        for(const v of frame)power+=v*v
        e[key]=Math.max(e[key],Math.sqrt(power/frame.length))
      }
    })
    const timer=setInterval(()=>pair.forEach(read=>read()),13)
    this.addEventListener('ended',()=>{clearInterval(timer);side.disconnect();split.disconnect()},{once:true})
    return ret
  }
  window.contacts=()=>({hits:hits.splice(0),count:buffers.size,
    bytes:[...buffers].reduce((sum,b)=>sum+4*b.length*b.numberOfChannels,0)})
}
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:768,height:576},offline:true})
  const failed=errors(page),report={browser:browser.version(),win,low,takes:{}}
  page.setDefaultTimeout(30000)
  await page.addInitScript(tap,{signatures,win})
  await page.goto(local(target)+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA)
  async function place(q,spawn,water=false){
    await page.evaluate(async({q,spawn,water})=>{
      const a=poolQA
      a.pause()
      await a.place(water?'P−1':'L0',q,water?{diving:1}:{l0Chase:1,l0Fuse:1,l0Seen:1,copy:1},5)
      await a.wait()
      if(spawn){
        await a.step(2)
        const save=a.save(),h=save.scenes.L0.hunter
        Object.assign(h.body,spawn,{yaw:Math.atan2(spawn.x-q[0],spawn.z-q[2])})
        h.path=[];h.age=1.21;h.replan=0
        await a.load(save);await a.wait()
      }
      contacts();a.draw('dv',false);a.play()
    },{q,spawn,water})
  }
  async function take(name){
    const s=await page.evaluate(()=>{poolQA.pause();return contacts()})
    report.takes[name]=s
    writeFileSync(dir+'/events.json',JSON.stringify(report,null,2)+'\n')
    console.log(name,s.hits.map(e=>e.name+' '+e.t.toFixed(2)+' '+Math.max(e.l,e.r).toFixed(4)).join(', '))
    assert(s.bytes<=512*1024&&s.count<=8,'unbounded contact cache')
    for(const e of s.hits)assert(Math.max(e.l,e.r)>.001&&Math.max(e.l,e.r)<.54,'inaudible or hot '+e.name)
    return s.hits
  }
  const press=()=>page.keyboard.press('e')
  for(const h of hides){
    const [x,z]=h.fronts[0],door=h.kind==='locker'
    await place([x,1.58,z,h.x,door?1.45:.65,h.z])
    await page.waitForFunction(()=>poolQA.state().prompt.includes('E'))
    await press()
    await page.waitForFunction(()=>poolQA.state().clip.hidden&&poolQA.state().prompt.includes('E'))
    await page.waitForTimeout(270)
    await press()
    await page.waitForFunction(()=>!poolQA.state().flags.l0Hide)
    await page.waitForTimeout(280)
    const events=await take(h.id)
    assert(!events.some(e=>e.hidden&&e.name==='sole'),'extra foot layer inside a hide')
    const e=events.filter(e=>e.name!=='sole')
    assert.deepEqual(e.map(a=>a.name),door?['locker','latch','locker','latch']:['crawl','crawl'])
    if(door)for(const i of [0,2]){
      assert(Math.abs(e[i+1].t-e[i].t-1.37)<.035,'latch missed the physical stop')
    }
  }
  for(const dir of [1,-1]){
    // Opposite headings at the same cloth-room crossing. The initial
    // position and the path are legal points on the live pursuit graph.
    await place([-5.292,1.58,-9.253,dir*10,1.48,-9.253],{x:4.665,z:-2.606})
    await page.waitForFunction(()=>poolQA.state().time>6.53)
    const e=(await take(dir===1?'right':'left')).find(e=>e.name==='sole')
    assert(e&&e.cut<5300&&e.pan*dir>.19&&e.gain>.077,'missing obstructed contact')
    assert((e.r-e.l)*dir>.002,'incorrect measured stereo direction')
  }
  await place([-23.39,-1.42,-28,-23.39,-1.42,-35],null,true)
  await page.waitForFunction(()=>poolQA.state().under)
  await page.keyboard.down('Shift');await page.keyboard.down('c')
  await page.waitForFunction(()=>poolQA.state().local.y< -24.04)
  await page.waitForTimeout(1050)
  await page.keyboard.up('c');await page.keyboard.down('Space')
  await page.waitForFunction(()=>!poolQA.state().under)
  await page.waitForTimeout(920)
  await page.keyboard.up('Space');await page.keyboard.up('Shift')
  const strokes=await take('dive')
  for(const [name,dir] of [['downstroke',-1],['upstroke',1]]){
    const side=strokes.filter(e=>e.name===name)
    assert(side.length>=6&&side.length<=10,name+' count')
    for(const [i,e] of side.entries()){
      assert(e.under&&e.y> -24.06&&e.y< -1.5)
      if(i)assert((e.y-side[i-1].y)*dir>2.3,'movement sound without travel')
    }
  }
  // At a shallow pitch the horizontal component dominates. Counting
  // only the change in depth would leave several metres without a stroke.
  await place([-23.39,-1.42,-27,-23.39,-3.42,-37],null,true)
  await page.waitForFunction(()=>poolQA.state().under)
  await page.keyboard.down('Shift');await page.keyboard.down('w')
  await page.waitForFunction(()=>poolQA.state().local.z< -35.5)
  await page.keyboard.up('w');await page.keyboard.up('Shift')
  await page.waitForTimeout(300)
  const shallow=await take('diagonal')
  assert(shallow.length>=3&&shallow.length<=5&&shallow.every(e=>e.name==='downstroke'&&e.under))
  assert.deepEqual(failed,[])
}finally{await browser.close()}
