// Exercise the resident-set handoff on D without a floor warp, loading
// pause, or API.wait between landings. Run each case in its own Chrome:
//   node tools/v7/main/landing-budget-test.mjs --case=win --rounds=10 --loss
//   node tools/v7/main/landing-budget-test.mjs --case=low --rounds=10 --loss
// "win" uses the Windows JS budget. The actual GL driver is the host's.
import {strict as assert} from 'node:assert'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {launch,local,errors} from '../browser.mjs'

const option=(name,fallback)=>process.argv.find(k=>k.startsWith('--'+name+'='))?.slice(name.length+3)??fallback
const mode=option('case','win'),rounds=Number(option('rounds',10)),pace=Number(option('pace',6))
assert(['desktop','win','low','serial'].includes(mode))
assert(Number.isInteger(rounds)&&rounds>0&&Number.isInteger(pace)&&pace>0&&pace<=10)
const file=process.env.V7_HTML||'dist/POOL-03-V7.html'
const out=process.env.V7_TEST_DIR||'checks/v7/landing-budget'
const {links}=JSON.parse(readFileSync('src/v7/shared/plan.json','utf8'))
const loss=process.argv.includes('--loss')
mkdirSync(out,{recursive:true})

function inspect(mode){
  const win=mode!=='desktop',low=mode==='low'
  if(win){
    Object.defineProperty(navigator,'platform',{get:()=>'Win32'})
    Object.defineProperty(navigator,'deviceMemory',{get:()=>low?4:8})
  }
  const gl=WebGL2RenderingContext.prototype
  const original=gl.getExtension
  if(low||mode==='serial')gl.getExtension=function(k){
    return k==='KHR_parallel_shader_compile'?null:original.call(this,k)
  }
  const data=window.landing={peak:{},slow:[],tasks:[],steps:0,lost:0,restored:0}
  for(const method of ['bufferData','texSubImage2D','getProgramInfoLog','linkProgram']){
    const fn=gl[method]
    gl[method]=function(){
      const start=performance.now()
      const result=fn.apply(this,arguments)
      const ms=+(performance.now()-start).toFixed(1)
      data.peak[method]=Math.max(data.peak[method]||0,ms)
      if(ms>=5)data.slow.push([+start.toFixed(1),method,ms,arguments[1]?.byteLength])
      return result
    }
  }
  if(PerformanceObserver.supportedEntryTypes.includes('longtask')){
    new PerformanceObserver(list=>{
      for(const e of list.getEntries())data.tasks.push([+e.startTime.toFixed(1),e.duration])
    }).observe({type:'longtask',buffered:true})
  }
}
async function traverse({link,rounds,pace,loss}){
  const q=window.poolQA,data=window.landing
  const canvas=document.getElementById('screen'),gl=canvas.getContext('webgl2')
  const adapter=gl.getExtension('WEBGL_debug_renderer_info')
  data.driver=gl.getParameter(adapter?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)
  data.parallel=!!gl.getExtension('KHR_parallel_shader_compile')
  const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
  const now=()=>+performance.now().toFixed(1)
  const flags={l0C:1,l0Chase:1,l0Seen:1,l0Key:1,l0Fuse:1,tape:1,power:1,record:1,shadow:3}
  const start=[link.a.local[0]-4.4,1.58,link.a.local[2],link.a.local[0],1.58,link.a.local[2]]
  let state=await q.place(link.a.f,start,flags,5,1.58)
  q.draw('dv')
  data.low=state.low;data.hdr=state.hdr;data.passes=[]
  canvas.addEventListener('webglcontextlost',()=>data.lost++)
  canvas.addEventListener('webglcontextrestored',()=>data.restored++)
  const verify=(ok,why)=>{
    if(!ok)throw Error(why+' '+JSON.stringify([state.floor,state.room,state.pose,state.active,state.wanted]))
  }
  verify(!state.active.includes(link.b.f),'spawn unexpectedly preloaded the other end')
  const farA=[link.a.world[0]-4.4,link.a.world[2]]
  const farB=[link.b.world[0],link.b.world[2]+5.525]
  const path=link.path.map(([x,,z])=>[x,z])
  let previous=0,queued=0
  const routeStart=data.start=now()
  const gaps=[]
  let pass
  async function refresh(){
    await frame()
    const stamp=now(),dt=+(stamp-previous).toFixed(1)
    if(previous){gaps.push(dt);pass.peakFrame=Math.max(pass.peakFrame,dt)}
    previous=stamp;queued=0;pass.frames++
    q.renderFrame()
  }
  async function recover(){
    const ext=gl.getExtension('WEBGL_lose_context')
    verify(ext,'missing context loss extension')
    canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),200),{once:true})
    const t=now()
    ext.loseContext()
    do{
      await frame()
      state=q.state()
      verify(now()-t<18000,'context restoration timed out')
    }while(!state.recoveries||state.lost||gl.isContextLost())
    pass.recoveryMs=+(now()-t).toFixed(1)
    previous=0
  }
  async function step(input){
    const prev=state
    state=await q.step(1,input)
    data.steps++
    const dy=Math.abs(state.pose.y-prev.pose.y)
    pass.rise=Math.max(pass.rise,dy)
    verify(dy<=.221&&state.ground,'outside a tread')
    pass.peakActive=Math.max(pass.peakActive,state.active.length)
    if(state.tag==='D')pass.onStair++
    const pending=state.wanted.includes(pass.to)&&!state.active.includes(pass.to)
    if(pending&&!pass.requested){
      pass.requested=now()
      if(loss&&!data.lost&&pass.index===rounds)await recover()
    }
    if(!pass.loaded&&state.active.includes(pass.to))pass.loaded=now()
    // Preserve 60 Hz input and give the actual loader a live DV frame at
    // every refresh while it runs. Only accelerate the clear approaches.
    if(++queued>=(pending?1:pace))await refresh()
  }
  for(let i=0;i<rounds*2;i++){
    const reverse=i%2===1,to=reverse?link.a:link.b
    const points=reverse?[...path].reverse().concat([farA]):[...path,farB]
    pass={index:i+1,to:to.f,frames:0,peakFrame:0,peakActive:0,rise:0,onStair:0}
    verify(!state.active.includes(to.f),'old layer was not released')
    for(let k=0;k<points.length;k++){
      const [x,z]=points[k],last=k===points.length-1
      let nearest=Infinity,misses=0
      for(let j=0;j<700;j++){
        const a=x-state.pose.x,b=z-state.pose.z,d=Math.hypot(a,b)
        if(d<(last?.05:.147))break
        if(nearest>d+.005){nearest=d;misses=0}
        else verify(++misses<62,'no progress on segment '+k)
        const dir=state.pose.yaw-Math.atan2(-a,-b)
        await step({forward:Math.min(1,d*(last?1.62:3.22)),sprint:true,dx:Math.atan2(Math.sin(dir),Math.cos(dir)),dy:state.pose.pitch})
        verify(j<699,'blocked on D')
      }
    }
    for(let j=0;j<44;j++)await step({})
    await refresh()
    verify(state.floor===to.f&&state.room===to.room,'wrong landing')
    verify(pass.onStair>0&&pass.requested&&pass.loaded,'missing live prefetch')
    verify(state.active.length===2&&state.active.includes('flights'),'stale landing')
    Object.assign(pass,{height:state.pose.y,rise:+pass.rise.toFixed(4),latency:+(pass.loaded-pass.requested).toFixed(1),solids:state.solids,
      active:state.active,programs:state.programs,buffers:state.buffers})
    data.passes.push(pass)
  }
  await frame()
  data.error=gl.getError()
  const sorted=gaps.sort((a,b)=>a-b)
  data.frameCount=sorted.length;data.p95=sorted[Math.floor(.95*sorted.length)]
  data.max=sorted.at(-1);data.runtimeMs=+(now()-routeStart).toFixed(1)
  return data
}

const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:1024,height:768},offline:true})
  const issues=errors(page)
  await page.addInitScript(inspect,mode)
  await page.goto(local(file)+'?qa')
  await page.waitForFunction(()=>window.poolQA&&document.body.dataset.ready==='1',null,{timeout:40000})
  const result=await page.evaluate(traverse,{link:links.D,rounds,pace,loss})
  const report={mode,rounds,pace,host:process.platform,browser:browser.version(),sha256:createHash('sha256').update(readFileSync(file)).digest('hex'),issues,...result}
  writeFileSync(out+'/'+mode+'.json',JSON.stringify(report,null,2))
  console.log(mode,report.passes.length,'landings',report.steps,'steps',report.p95,'p95',report.max,'max',report.peak,'GL peaks',report.tasks,'long tasks')
  assert.deepEqual(issues,[])
  assert.equal(report.error,0)
  assert.equal(report.lost,+loss)
  assert.equal(report.restored,+loss)
  assert.equal(report.low,mode==='low')
  if(['low','serial'].includes(mode))assert(!report.parallel)
  for(const id of ['L0','N+1']){
    const landings=report.passes.filter(p=>p.to===id)
    assert.equal(landings.length,rounds)
    assert.equal(new Set(landings.map(p=>p.solids)).size,1)
    assert(landings.every(p=>p.peakActive<=3))
  }
}finally{await browser.close()}
