// One real-time DV take through the packed build. Drive the same collision
// sweep as keyboard input. Drive stride and gaze, then use the normal
// interaction once. No warps, scripted pursuer or injected progress.
import { mkdir,writeFile,stat,readFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { openGame } from '../browser.mjs'
import { capturePlan,routePage } from './route.mjs'
import { screenAt,track,gaze,verifyTake } from './take.mjs'

const review='dist/v7-m2-review'
const game='dist/POOL-03-V7-M2.html'
const digest=async file=>createHash('sha256').update(await readFile(file)).digest('hex')
const sha256=await digest(game)
const out=process.env.OUT||review
const path=out+'/walkthrough.mp4'
await mkdir(out,{recursive:true})
const {page,browser,errors}=await openGame({width:1280,url:game,query:'qa&entry=balcony'})
try{
  // Copy the output of this game's audio bus only. Never request a
  // microphone, display capture or permission to read another tab.
  await page.evaluate(()=>{
    const q=window.__v7,connect=AudioNode.prototype.connect
    if(q.stats().bake!=='final'||q.stats().view!=='tape')throw Error('Wrong edition')
    if(q.save.flags.film||q.save.areas.mall.projection)throw Error('Print already played')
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
  await page.waitForFunction(()=>{
    const audio=window.__v7.audio.stats()
    return window.gameAudio && audio.banks.length===6 && audio.response==='ready'
  })
  const take=page.waitForEvent('download',{timeout:150000})
  // Keep a failed take's original error even if the browser closes first.
  take.catch(()=>{})
  const result=await page.evaluate(async({track,gaze,screenAt})=>{
    const q=window.__v7,p=q.save.pose,stage=q.stage,lens=q.lens
    const view=document.querySelector('#view'),show=stage.active.root.userData.game.gate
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
    const bells=[],actor=lens.camera.position.clone(),local=actor.clone()
    const area=stage.active,walker=area.root.getObjectByName('floorwalker')
    const mask=walker.getObjectByName('runner:face')
    const trackLog=[]
    const trace={transitions,rooms,width:gate.width,height:gate.height,bells,trackLog}
    let closest=Infinity,inShot=0,blackout=0,rmsPeak=0,sounding=0,samples=0
    const start=performance.now()
    recorder.start(1000)
    await new Promise((resolve,reject)=>{
      const guard=setTimeout(()=>reject(Error('No frame for the end of the take')),132000)
      stage.move=()=>{
        // The frame object still holds the previous tick at input time.
        const dt=q.stats().time-q.frame.time,prev=t
        t=Math.min(track.at(-1)[0],t+dt)
        const [x,z]=sample(track,t,false),[yaw,pitch]=sample(gaze,t,true)
        p.yaw=yaw*Math.PI/180
        p.pitch=pitch*Math.PI/180
        // Sweep each side of a corner, even if a slow frame spans a turn.
        let d=0
        function stride(x,z){
          const ox=p.x,oz=p.z
          walk(x-ox,z-oz)
          d+=Math.hypot(p.x-ox,p.z-oz)
          worst=Math.max(worst,Math.hypot(p.x-x,p.z-z))
        }
        for(const [time,u,v] of track)if(time>prev && time<t)stride(u,v)
        stride(x,z)
        dist+=d
        peak=Math.max(peak,d/dt)
        if(worst>.002||d>dt*4.3+.0001)problem='Blocked or over speed at '+t+' s'
        if(prev<screenAt && t>=screenAt){
          q.invoke('action')
          if(show.time!==0||show.take!=='first')problem='Projection did not start'
        }
      }
      lens.draw=(...args)=>{
        draw(...args)
        stamps.push(performance.now())
        const state=q.stats(),phase=state.game.phase
        // Preserve enough context to locate a streaming cost in the take.
        const interval=frames ? stamps.at(-1)-stamps.at(-2) : 0
        if(interval>(trace.longestDrawInterval?.ms??0)){
          trace.longestDrawInterval={ms:interval,at:+t.toFixed(3),room:state.room,
            wallAt:+((stamps.at(-1)-start)/1000).toFixed(3),lastLoadPhase:document.getElementById('phase').textContent,
            visible:state.visible,resident:state.resident,calls:state.calls,triangles:state.triangles}
        }
        if(transitions.at(-1)?.[1]!==phase)transitions.push([+t.toFixed(2),phase])
        if(rooms.at(-1)?.[1]!==state.room)rooms.push([+t.toFixed(2),state.room])
        if(state.hit || state.lost || !state.supported || phase==='caught')problem='Bad pose at '+t+' s'
        if(show.bells>bells.length)bells.push(+t.toFixed(3))
        if(!!q.save.flags.film !== (bells.length===3))problem='Unexpected third bell at '+t+' s'
        const h=state.game.hunter
        let inFrame=false
        if(h.visible){
          // Check the projected face and the sight line to the operator.
          const g=stage.ground(),feet=walker.position.y
          if(!walker.visible||Math.abs(g.floor(h.x,h.z,feet)-feet)>.0001||g.hit(h.x,h.z,feet,2.1,.316))
            problem='Pursuer left the walking surface at '+t+' s'
          mask.getWorldPosition(actor)
          area.root.worldToLocal(local.copy(actor))
          actor.project(lens.camera)
          if(state.game.blackout<.95 && Math.abs(actor.x)<.88 && Math.abs(actor.y)<.88 && Math.abs(actor.z)<1 &&
              g.sight([p.x,p.z],[local.x,local.z],p.y+q.frame.eye,false,local.y)){
            closest=Math.min(closest,Math.hypot(h.x-p.x,h.z-p.z))
            inShot+=q.frame.dt
            inFrame=true
          }
        }
        // Keep both clocks. Seeking the movie uses elapsed time, whereas
        // the bells and room changes refer to the simulation clock.
        if(!trackLog.length || t-trackLog.at(-1)[1]>=.05 || t===track.at(-1)[0]){
          const sample=[(stamps.at(-1)-start)/1000,t,p.x,p.z,p.yaw,dist]
          if(h.visible)sample.push(h.x,h.z,+inFrame)
          trackLog.push(sample.map(v=>+v.toFixed(5)))
        }
        if(frames%10===0){
          const {rms}=q.audio.stats()
          samples++
          if(rms>.00001)sounding++
          rmsPeak=Math.max(rmsPeak,rms)
        }
        // Capture this frame's sensor and circuit interruption before the
        // DOM overlays. The CSS opacity is updated only after lens.draw.
        ctx.drawImage(view,0,0)
        const shade=state.game.blackout
        if(shade>.95)blackout+=q.frame.dt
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
    const geometry={blocks:area.blocks,supports:area.supports,dynamic:area.dynamic}
    return {...trace,geometry,bytes,frames,duration:t,elapsed,dist,worst,peak,inShot,closest,blackout,
      escape:!!q.save.areas.mall['chase.upper.0'],projection:!!q.save.areas.mall.projection,
      footfalls:audio.footfalls,cues:audio.events,rmsPeak,audible:sounding/samples}
  },{track,gaze,screenAt})
  verifyTake(result)
  assert.equal(sha256,await digest(game),'Build changed during recording')
  const download=await take
  await download.saveAs(path)
  assert.equal((await stat(path)).size,result.bytes)
  assert.deepEqual(errors,[])
  result.build=sha256
  result.sha256=await digest(path)
  result.plan=capturePlan(result)
  delete result.geometry
  const route=routePage(result)
  result.routeHash=createHash('sha256').update(route).digest('hex')
  await writeFile(out+'/route.html',route)
  await writeFile(out+'/walkthrough.json',JSON.stringify(result)+'\n')
  const {trackLog,plan,...report}=result
  console.log(path,report,trackLog.length,'measured positions,',plan.solids.length,'plan footprints')
  if(out===review) {
    const meta=await readFile(review+'/build.json','utf8').catch(()=>null)
    if(meta && JSON.parse(meta).sha256===sha256)
      execFileSync(process.execPath,['tools/v7/review.mjs'],{stdio:'inherit'})
  }
} finally { await browser.close() }
