// Replay the final sprint and the approaches from M1. All frames still come
// from the browser. --hz only cuts the callback rate for a slow-display test.
import assert from 'node:assert/strict'
import { readFile,writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { exitsFrom } from '../../../src/v7/shared/seams.ts'
import { openGame } from '../browser.mjs'
import { routes,measureRun,summarize,checkDraws } from './approaches.mjs'

const option=key=>process.argv.find(a=>a.startsWith('--'+key+'='))?.split('=').slice(1).join('=')
const runs=Number(option('runs')??3),hz=Number(option('hz')??0),out=option('out')
assert(Number.isInteger(runs)&&runs>=1 && Number.isFinite(hz) && (!hz||hz>=15))
const route=option('route')||'east'
assert(route==='all'||Object.hasOwn(routes,route))
const url=process.env.POOL03_V7_URL||'dist/POOL-03-V7-M2.html'
const digest=async()=>/^https?:/.test(url)?undefined:createHash('sha256')
  .update(await readFile(url.startsWith('file:')?new URL(url):url)).digest('hex')
const compat=process.argv.includes('--compat')
async function check(route){
  const floor=routes[route].floor??'M2'
  const portal=exitsFrom(floor).find(v=>v.seam.id===routes[route].door)
  const {other}=portal
  const rays=Array.from({length:23},(_,i)=>[portal.x+(i-11)*.1,portal.z])
  const {page,browser,errors}=await openGame({url,query:'qa&'+(floor==='M2'?'entry=balcony':'scene=phone')+(compat?'&compat':'')})
  const series=[]
  try {
    if(hz){
      await page.addInitScript(hz=>{
        const native=requestAnimationFrame.bind(window),period=1000/hz
        let queue=new Map(),id=0,next=0
        function present(t){
          native(present)
          if(t+1<next)return
          next=(next && t-next<period?next:t)+period
          const jobs=queue
          queue=new Map()
          for(const run of jobs.values())run(t)
        }
        native(present)
        window.requestAnimationFrame=run=>{queue.set(++id,run);return id}
        window.cancelAnimationFrame=id=>queue.delete(id)
      },hz)
      await page.reload()
      await page.waitForFunction(()=>window.__v7,null,{timeout:60000})
    }
    // Identify the device of each independent launch, before timing.
    const gpu=await page.evaluate(()=>{
      const gl=window.__v7.lens.renderer.getContext()
      const debug=gl.getExtension('WEBGL_debug_renderer_info')
      return gl.getParameter(debug?debug.UNMASKED_RENDERER_WEBGL:gl.RENDERER)
    })
    for(let i=0;i<runs;i++){
      const run=await page.evaluate(async({track,gaze,door,start,end,rays,floor,other,level})=>{
        const q=window.__v7,stage=q.stage,reg=stage.registry,p=q.save.pose
        await q.shot(floor==='M2'?'cinema':'phone','tape')
        stage.stream(7) // let the previous lease expire before every sprint
        const [,x,z]=track.find(a=>a[0]===start)
        const origin=await q.shot({floor,x,z,y:0,pitch:.025,yaw:sample(gaze,start,true)[0]*Math.PI/180},'tape')
        if(origin.hit || !origin.supported || origin.pose.floor!==floor ||
          Math.hypot(origin.pose.x-x,origin.pose.z-z)>.001)throw Error('Invalid take-off '+[x,z])
        if(reg.get(other))throw Error(other+' was already resident')
        const {progress}=reg.services,{draw}=q.lens,{move}=stage
        const events=[],intervals=[],gaps=[]
        let firstAt
        let t=start,last=0,loaded=0,seen=0,missed=0,clear=0,error=0,firstDraw=0,arrived=0
        const begin=performance.now(),stamp=()=>performance.now()-begin
        const ms=n=>+n.toFixed(2)
        function sample(points,t,smooth){
          const i=points.findIndex(a=>a[0]>t),a=points[i-1],b=points[i]
          const r=(t-a[0])/(b[0]-a[0]),k=smooth?r*r*(3-2*r):r
          return [a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]
        }
        const first=other==='M2'?'装配影院及二层商廊':'装配商场'
        reg.services.progress=name=>{
          if(events.length||name===first)events.push([ms(stamp()),name])
          progress(name)
        }
        stage.move=()=>{
          const prev=t
          const current=q.stats()
          if(current.hit||current.lost||!current.supported||current.pose.floor!==floor)
            throw Error('Invalid step '+JSON.stringify(current.pose))
          t=Math.min(end,t+current.time-q.frame.time)
          const [yaw,pitch]=sample(gaze,t,true)
          p.yaw=yaw*Math.PI/180
          p.pitch=pitch*Math.PI/180
          function stride(x,z){
            move.call(stage,x-p.x,z-p.z)
            error=Math.max(error,Math.hypot(x-p.x,z-p.z))
          }
          for(const [time,u,v] of track)if(time>prev&&time<t)stride(u,v)
          stride(...sample(track,t,false))
        }
        q.lens.draw=(...args)=>{
          draw(...args)
          const at=stamp(),adjacent=reg.get(other)
          if(!loaded&&adjacent)loaded=ms(at)
          if(!arrived&&t>=end)arrived=ms(at)
          if(!firstDraw&&adjacent?.root.visible)firstDraw=ms(at)
          if(stage.active.sightline(door,p)){
            if(!seen)seen=ms(at)
            // A conservative portal may still be behind a baffle. Probe
            // collision visibility too. Pixel checks live in stream-ui.
            if(!clear||!adjacent?.root.visible){
              const heights=floor==='M1'?[.08,.82,1.586,2.11,2.35]:[q.frame.eye]
              const open=rays.filter(v=>heights.some(y=>stage.ground().sight([p.x,p.z],v,p.y+q.frame.eye,false,level+y))).length
              if(open && !clear)clear=ms(at)
              if(open && !adjacent?.root.visible)gaps.push({at:ms(at),open,pose:{...p}})
            }
            if(!adjacent?.root.visible)missed++
          }
          // Draw end and interval in ms, simulation time in ms, actual feet in mm.
          if(last)intervals.push([ms(at),ms(at-last),ms(t*1000),Math.round(p.x*1000),Math.round(p.z*1000)])
          else firstAt=ms(at)
          last=at
        }
        try {
          q.start()
          // Hold the final gaze after a late arrival. Preserve every missed
          // draw, including any gap during the hold, in the failing report.
          while(t<end||!loaded||!firstDraw){
            await new Promise(resolve=>requestAnimationFrame(resolve))
            if(stamp()>15000)throw Error('Stalled at '+t+' '+JSON.stringify(events))
          }
        } finally {
          q.pause()
          stage.move=move
          q.lens.draw=draw
          reg.services.progress=progress
        }
        const {hit,lost,supported,pose,bake,compat,hdr,size}=q.stats()
        if(hit||lost||!supported||pose.floor!==floor)throw Error('Invalid finish '+JSON.stringify(pose))
        const glError=q.lens.renderer.getContext().getError(),neighbour=reg.get(other)?.root.userData.bake
        return {events,intervals,firstAt,loaded,seen,firstDraw,arrived,missed,clear,gaps,error,
          glError,bake,neighbour,compat,hdr,size}
      },{...routes[route],rays,floor,other,level:portal.y})
      const begin=run.events[0]?.[0]
      assert.equal(run.glError,0)
      assert.equal(run.compat,compat)
      assert.equal(run.bake,'final')
      assert.equal(run.neighbour,'final')
      assert(run.error<.002 && begin>0 && run.loaded>begin && run.seen>0 && run.clear>0,JSON.stringify({...run,intervals:undefined}))
      Object.assign(run,measureRun(run))
      console.log(i+1,run.buildMs,'ms to load,',run.leadMs,'ms spare,',run.missed,'missing,',run.frames)
      series.push(run)
    }
    const summary=summarize(route,hz,compat,series)
    console.log(summary)
    return {version:browser.version(),gpu,summary,series,errors}
  } finally {await browser.close()}
}

// Open a new browser per direction. Finish the set and keep the evidence
// even when one direction requested its landing too early.
const build=await digest(),results=[]
for(const name of route==='all'?Object.keys(routes):[route]){
  console.log('Sprint',name)
  results.push(await check(name))
}
assert.equal(build,await digest(),'Changed game during test')
const report=route==='all'?{url,build,results}:{url,build,...results[0]}
if(out)await writeFile(out,JSON.stringify(report)+'\n')
for(const {summary,errors} of results){
  assert.deepEqual(errors,[])
  assert.equal(summary.missed,0,summary.route+' requested its landing before the neighbour was ready')
}
for(const {summary,series} of results)for(const run of series)checkDraws(run,routes[summary.route],hz)
