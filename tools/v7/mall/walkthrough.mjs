// One real-time DV take through the packed build. Drive the same collision
// sweep as keyboard input. The route sets gaze and intended stride only.
import { mkdir,writeFile,stat,readFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { openGame } from '../browser.mjs'

// Seconds, X, Z. The first wait allows the lens to settle. The gap at the
// record shop lets the operator see what comes down the unlit street.
const track=[
  [0,-2.79,-3.98],[1.25,-2.79,-3.98],[5.94,-9.68,1.73],[9.12,-9.68,1.73],
  [15.15,-10.15,-9.94],[21.54,2.35,-10],[24.91,2.35,-10],
  [27.69,2.35,-21.4],[31.03,-11.24,-20.9],[31.99,-15.08,-20.9],[32.66,-17.75,-21.35],
  [33.59,-17.75,-17.64],[34.66,-15.56,-13.94],[35.65,-15.65,-10],
  [37.04,-10.15,-9.94],[38.32,-10.15,-5.04],[40.93,-8.8,-.25],[43,-8.8,-.25],
]
// A smooth turn can start before the feet change direction. Head bob,
// focus, exposure, rolling motion and the audio listener remain in game.
const gaze=[
  [0,141.25,3.91],[1.45,140,5.1],[4.2,159,1],[6.46,174,-15],[7.18,176,-15],
  [9.58,2,.6],[12.72,2.5,3],[13.95,-3,1],[15.85,-82,2],[17.46,-60,0],
  [20.7,-88,1.6],[22.97,-90,1.25],[24.6,-90,-1],[25.34,0,-1.8],
  [26.12,-7,1],[27.31,1,.8],[28.09,87,-1],[30.2,94,.4],[32.18,87,-1.4],
  [32.98,179,-1],[33.72,202,1],[34.95,186,0],[35.36,182,-1.1],[36.15,269,.5],
  [36.72,268,1],[37.57,182,3.6],[38.91,168,7],[41.73,164,1.4],[43,165,.2],
]
const review='dist/v7-m1-review'
const game='dist/POOL-03-V7-M1.html'
const digest=async file=>createHash('sha256').update(await readFile(file)).digest('hex')
const sha256=await digest(game)
const out=process.env.OUT||review
const path=out+'/walkthrough.mp4'
await mkdir(out,{recursive:true})
const {page,browser,errors}=await openGame({width:1280,url:game})
try{
  // Copy the output of this game's audio bus only. Never request a
  // microphone, display capture or permission to read another tab.
  await page.evaluate(()=>{
    const q=window.__v7,connect=AudioNode.prototype.connect
    if(q.stats().bake!=='final'||q.stats().view!=='tape')throw Error('Wrong edition')
    AudioNode.prototype.connect=function(destination,...args){
      if(destination===this.context.destination){
        const tap=this.context.createMediaStreamDestination()
        connect.call(this,tap)
        window.gameAudio=tap.stream
      }
      return connect.call(this,destination,...args)
    }
    try {q.start()} finally {AudioNode.prototype.connect=connect}
  })
  await page.waitForFunction(()=>window.gameAudio && window.__v7.audio.stats().banks.length===6)
  const take=page.waitForEvent('download',{timeout:92000})
  // Keep a failed take's original error even if the browser closes first.
  take.catch(()=>{})
  const result=await page.evaluate(async({track,gaze})=>{
    const q=window.__v7,p=q.save.pose,stage=q.stage,lens=q.lens
    const view=document.querySelector('#view'),cut=document.querySelector('#cut')
    const gate=document.createElement('canvas')
    gate.width=view.width
    gate.height=view.height
    const ctx=gate.getContext('2d',{alpha:false})
    const stream=gate.captureStream(30)
    stream.addTrack(window.gameAudio.getAudioTracks()[0].clone())
    const recorder=new MediaRecorder(stream,{
      mimeType:'video/mp4;codecs=avc1.4D4028,mp4a.40.2',videoBitsPerSecond:14500000,audioBitsPerSecond:160000,
    })
    const data=[]
    recorder.ondataavailable=e=>{if(e.data.size)data.push(e.data)}
    const saved=new Promise((resolve,reject)=>{
      recorder.onerror=e=>reject(e.error)
      recorder.onstop=()=>{
        const link=document.createElement('a')
        const blob=new Blob(data,{type:recorder.mimeType})
        link.href=URL.createObjectURL(blob)
        link.download='walkthrough.mp4'
        link.click()
        stream.getTracks().forEach(t=>t.stop())
        resolve(blob.size)
      }
    })
    function sample(points,t,smooth){
      const i=points.findIndex(a=>a[0]>t)
      if(i===-1)return points.at(-1).slice(1)
      const a=points[i-1],b=points[i],r=(t-a[0])/(b[0]-a[0]),k=smooth?r*r*(3-2*r):r
      return [a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]
    }
    let t=0,dist=0,worst=0,frames=0,peak=0,problem=''
    const transitions=[],rooms=[],stamps=[],draw=lens.draw,walk=stage.move.bind(stage)
    const trace={transitions,rooms,width:gate.width,height:gate.height}
    const start=performance.now()
    recorder.start(1000)
    await new Promise((resolve,reject)=>{
      const guard=setTimeout(()=>reject(Error('No frame for the end of the take')),85000)
      stage.move=()=>{
        const dt=Math.max(.001,Math.min(.08,q.frame.dt))
        t=Math.min(track.at(-1)[0],t+dt)
        const [x,z]=sample(track,t,false),[yaw,pitch]=sample(gaze,t,true)
        p.yaw=yaw*Math.PI/180
        p.pitch=pitch*Math.PI/180
        const oldX=p.x,oldZ=p.z
        walk(x-oldX,z-oldZ)
        const error=Math.hypot(p.x-x,p.z-z)
        const d=Math.hypot(p.x-oldX,p.z-oldZ)
        dist+=d
        worst=Math.max(worst,error)
        peak=Math.max(peak,d/dt)
        if(error>.002||d>dt*4.3+.0001)problem='Blocked or over speed at '+t+' s'
      }
      lens.draw=(...args)=>{
        draw(...args)
        stamps.push(performance.now())
        const state=q.stats(),phase=state.game.phase
        if(transitions.at(-1)?.[1]!==phase)transitions.push([+t.toFixed(2),phase])
        if(rooms.at(-1)?.[1]!==state.room)rooms.push([+t.toFixed(2),state.room])
        if(state.hit || state.lost || !state.supported || phase==='caught')problem='Bad pose at '+t+' s'
        // As in V6.3, record the sensor before UI text is composited. Include
        // the blackout from the live game during the circuit interruption.
        ctx.drawImage(view,0,0)
        const shade=Number(cut.style.opacity)
        if(shade>0){
          ctx.fillStyle='rgba(5,6,6,'+shade+')'
          ctx.fillRect(0,0,gate.width,gate.height)
        }
        frames++
        if(problem || t>=track.at(-1)[0]){
          lens.draw=draw
          stage.move=walk
          recorder.stop()
          clearTimeout(guard)
          resolve()
        }
      }
    })
    const elapsed=(performance.now()-start)/1000
    const ms=stamps.slice(1).map((stamp,i)=>stamp-stamps[i]).sort((a,b)=>a-b)
    const pct=f=>Number(ms[Math.floor((ms.length-1)*f)].toFixed(2))
    trace.drawIntervalsMs={p50:pct(.5),p95:pct(.95),p99:pct(.99),max:pct(1),over50:ms.filter(t=>t>50).length}
    const audio=q.audio.stats()
    q.pause()
    const bytes=await saved
    if(problem)throw Error(problem)
    return {...trace,bytes,frames,duration:t,elapsed,dist,worst,peak,footfalls:audio.footfalls,cues:audio.events}
  },{track,gaze})
  assert.deepEqual(result.rooms.map(r=>r[1]),['foam','prom','disc','alley','optics','prom','foam'])
  for(const phase of ['warning','hunt','search'])assert(result.transitions.some(t=>t[1]===phase))
  assert.equal(result.transitions.at(-1)[1],'idle')
  assert(result.footfalls>80 && result.cues>6 && result.bytes>4000000)
  assert.equal(sha256,await digest(game),'Build changed during recording')
  const download=await take
  await download.saveAs(path)
  assert.equal((await stat(path)).size,result.bytes)
  assert.deepEqual(errors,[])
  result.build=sha256
  result.sha256=await digest(path)
  await writeFile(out+'/walkthrough.json',JSON.stringify(result,null,2)+'\n')
  console.log(path,result)
  if(out===review) {
    const meta=await readFile(review+'/build.json','utf8').catch(()=>null)
    if(meta && JSON.parse(meta).sha256===sha256)
      execFileSync(process.execPath,['tools/v7/review.mjs'],{stdio:'inherit'})
  }
} finally { await browser.close() }
