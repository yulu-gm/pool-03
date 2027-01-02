// node tools/v7/stability.mjs [scenario ...]
// node tools/v7/stability.mjs --report   (regenerate report.md from JSON)
// V7_HTML selects a local build, V7_TEST_DIR selects the report directory.
// V7_PROFILE=1 also writes a Chromium CPU profile per selected scenario.
// Exercise the offline build. Changing navigator.platform selects the Windows
// budget in JavaScript, but does not change the host GPU driver or ANGLE backend.
// Run on actual Windows as well for vendor-specific shader and TDR behaviour.
import {strict as assert} from 'node:assert'
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {platform,arch,release} from 'node:os'
import {launch,local} from './browser.mjs'
import {groups} from './cameras.mjs'
const file=resolve(process.env.V7_HTML||'dist/POOL-03-V7.html')
const out=resolve(process.env.V7_TEST_DIR||'checks/v7/stability')
if(process.argv[2]==='--report'){
  summary(JSON.parse(readFileSync(out+'/stability.json','utf8')))
  process.exit(0)
}
const bytes=readFileSync(file)
const suite={
  file:file.split(/[\\/]/).at(-1),bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),
  host:[platform(),release(),arch()].join(' '),started:new Date().toISOString(),
  note:'Win32 and deviceMemory overrides exercise JS branches only. GL counters track requested texture, buffer and renderbuffer storage, not measured VRAM. They exclude driver padding, canvas swapchain and host data.',
  passes:{},
}
mkdirSync(out,{recursive:true})
const browser=await launch()
suite.chrome=browser.version()
const config={
  desktop:{all:true},
  win:{win:true,all:true,recover:true},
  cycling:{win:true,all:true,rounds:4},
  paced:{win:true,all:true,paced:true},
  low:{win:true,low:true,noParallel:true,all:true,recover:true},
  rgba8:{win:true,noParallel:true,noHDR:true,refuse:true},
  visibility:{live:true,win:true},
  timeout:{live:true,win:true,unrestored:true},
  interrupted:{win:true,throwDuringDraw:true},
  repeated:{win:true,twice:true},
  initial:{win:true,early:true},
  compiling:{win:true,whileCompiling:true},
  transfer:{win:true,inFlight:true},
  circuit:{win:true,stripLoss:true},
  delayed:{win:true,pollDelay:790,stuckFence:true},
  denied:{unavailable:true},
}
const names=process.argv.length>2?process.argv.slice(2):Object.keys(config)
const report=()=>writeFileSync(out+'/stability.json',JSON.stringify(suite,null,2)+'\n')
function init(o){
  const nav=(key,value)=>Object.defineProperty(navigator,key,{get(){return value},configurable:true})
  if(o.win){
    nav('platform','Win32')
    nav('deviceMemory',o.low?4:8)
    nav('userAgent',navigator.userAgent.replace(/\([^)]*\)/,'(Windows NT 10.0; Win64; x64)'))
  }
  const now=()=>Math.round(performance.now()*10)/10
  const test=window.hw={
    staleDeletes:{},staleStacks:{},links:[],uploads:[],circuitBands:[],bufferStalls:[],formats:{},queryMax:0,completionPolls:0,simulatedDelay:0,events:[],adapters:[],blocked:{},long:[],lost:0,restored:0,draws:0,frames:0,
    fences:{opened:0,closed:0,lost:0,polls:0,forced:0,blocking:0},
    totals:{texture:0,renderbuffer:0,buffer:0,program:0},allocated:{texture:0,renderbuffer:0,buffer:0},peak:0,maxEdge:0,
  }
  let phase='startup',previousRAF=0
  const record=(name)=>test.events.push({name,phase,t:now()})
  for(const k of ['visibilitychange','freeze','resume','pagehide','pageshow'])document.addEventListener(k,()=>record(k+': '+document.visibilityState))
  const loaded=new MutationObserver(()=>{
    if(document.body?.dataset.ready==='1'){
      loaded.disconnect();test.readyAt=now();record('ready')
    }
  })
  loaded.observe(document,{subtree:true,attributes:true,attributeFilter:['data-ready']})
  const delta=[]
  const raf=t=>{if(previousRAF)delta.push(t-previousRAF);previousRAF=t;test.frames++;requestAnimationFrame(raf)}
  requestAnimationFrame(raf)
  if(PerformanceObserver.supportedEntryTypes.includes('longtask')){
    new PerformanceObserver(list=>list.getEntries().forEach(v=>{
      const start=test.events.findLast(e=>e.t<=v.startTime+.05)
      test.long.push({t:v.startTime,duration:v.duration,phase:start?.phase||'startup'})
    })).observe({type:'longtask',buffered:true})
  }
  const handler=HTMLCanvasElement.prototype.getContext
  const glp=WebGL2RenderingContext.prototype
  const bindings=new Map(),alive=new WeakMap()
  let serial=0,generation=0,boundUnit=0,gfx=null,armed=false,circuit=null
  const key=(target)=>target===3553?'t'+boundUnit:target
  const resource=(item,size=0)=>{
    if(!item)return
    const saved=alive.get(item)
    if(!saved||saved.gen!==generation)return
    const type=saved.kind
    if(!(type in test.allocated))return
    test.allocated[type]+=size-saved.size
    saved.size=size
    test.peak=Math.max(test.peak,test.allocated.texture+test.allocated.renderbuffer+test.allocated.buffer)
  }
  const getExt=glp.getExtension
  glp.getExtension=function(name){
    if((o.noParallel&&name==='KHR_parallel_shader_compile')||(o.noHDR&&name==='EXT_color_buffer_float')){
      test.blocked[name]=(test.blocked[name]||0)+1
      return null
    }
    return getExt.call(this,name)
  }
  const inject=(gl,delay=220)=>{
    const ext=gl.getExtension('WEBGL_lose_context')
    if(!ext)throw Error('No WEBGL_lose_context')
    if(delay>=0)gl.canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),delay),{once:true})
    ext.loseContext()
  }
  HTMLCanvasElement.prototype.getContext=function(name,opts){
    if(this.id!=='screen'||name!=='webgl2')return handler.apply(this,arguments)
    test.adapters.push(opts?.powerPreference||'unspecified')
    if(o.unavailable||o.refuse&&opts?.powerPreference==='high-performance')return null
    const gl=handler.apply(this,arguments)
    if(!gl||gfx)return gl
    gfx=gl
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    const supported=gl.getSupportedExtensions()||[]
    const adapter={platform:navigator.platform,ram:navigator.deviceMemory,
      renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
      webgl:gl.getParameter(gl.VERSION),maxTexture:gl.getParameter(gl.MAX_TEXTURE_SIZE),
      KHR:supported.includes('KHR_parallel_shader_compile'),floatBuffer:supported.includes('EXT_color_buffer_float')}
    test.adapter=adapter
    this.addEventListener('webglcontextlost',()=>{
      test.lost++;record('lost');generation++;bindings.clear();boundUnit=0
      test.fences.lost=test.fences.opened-test.fences.closed
      for(const name in test.allocated)test.allocated[name]=0
      for(const name in test.totals)test.totals[name]=0
    })
    this.addEventListener('webglcontextrestored',()=>{
      test.restored++;record('restored')
      if(o.twice&&test.restored===1)setTimeout(()=>inject(gl,280),82)
    })
    // Fire while the decoded material images are still pending. The app must
    // be allowed to register its listeners before the event is dispatched.
    if(o.early)setTimeout(()=>inject(gl,400),2)
    return gl
  }
  for(const label of ['Texture','Buffer','Renderbuffer','Program','Framebuffer','VertexArray','Shader']){
    const type=label.toLowerCase(),newName='create'+label,delName='delete'+label,bindName='bind'+label
    const make=glp[newName],remove=glp[delName],bind=glp[bindName]
    glp[newName]=function(){
      const item=make.apply(this,arguments)
      if(item&&gfx===this){
        test.totals[type]=(test.totals[type]||0)+1
        alive.set(item,{kind:type,size:0,gen:generation,serial:++serial})
      }
      return item
    }
    glp[delName]=function(item){
      const a=alive.get(item)
      if(a&&a.gen===generation){resource(item);alive.delete(item);test.totals[type]--}
      else if(a&&!this.isContextLost()){
        test.staleDeletes[type]=(test.staleDeletes[type]||0)+1
        test.staleStacks[type]??=new Error('stale '+type).stack
      }
      return remove.apply(this,arguments)
    }
    if(bind)glp[bindName]=function(t,item){if(gfx===this)bindings.set(key(t),item);return bind.apply(this,arguments)}
  }
  const sync=glp.fenceSync,removeSync=glp.deleteSync,waitSync=glp.clientWaitSync
  const guards=new WeakMap()
  glp.fenceSync=function(){
    const handle=sync.apply(this,arguments)
    if(gfx===this&&handle){guards.set(handle,generation);test.fences.opened++}
    return handle
  }
  glp.deleteSync=function(handle){
    if(gfx===this&&guards.has(handle)){
      if(guards.get(handle)===generation)test.fences.closed++
      else if(!this.isContextLost())test.staleDeletes.sync=(test.staleDeletes.sync||0)+1
      guards.delete(handle)
    }
    return removeSync.apply(this,arguments)
  }
  glp.clientWaitSync=function(handle,flags,timeout){
    if(gfx===this&&guards.has(handle)){
      test.fences.polls++
      if(timeout)test.fences.blocking++
      if(o.stuckFence){test.fences.forced++;return this.TIMEOUT_EXPIRED}
    }
    return waitSync.apply(this,arguments)
  }
  const act=glp.activeTexture
  glp.activeTexture=function(unit){if(gfx===this)boundUnit=unit;return act.apply(this,arguments)}
  const store=glp.texStorage2D,upload=glp.texSubImage2D,buffer=glp.bufferData
  // Byte counts cover the internal formats used by this project, including
  // depth24 as a four-byte allocation and the RGBA32F fixture lookup table.
  const bpp=fmt=>fmt===34842?8:fmt===34836?16:fmt===33189?2:fmt===33321?1:4
  const allocate=(target,levels,format,w,h)=>{
    test.maxEdge=Math.max(test.maxEdge,w,h)
    test.formats[format]=(test.formats[format]||0)+1
    let n=0
    for(let i=0;i<levels;i++)n+=Math.max(1,w>>i)*Math.max(1,h>>i)*bpp(format)
    resource(bindings.get(key(target)),n)
  }
  const tex=glp.texImage2D
  glp.texImage2D=function(target,level,format,w,h){
    const result=tex.apply(this,arguments)
    if(gfx===this&&target===3553&&!level){
      if(arguments.length===6){w=arguments[5]?.width;h=arguments[5]?.height}
      if(w&&h)allocate(target,1,format,w,h)
    }
    return result
  }
  glp.texStorage2D=function(target,levels,format,w,h){
    const result=store.apply(this,arguments)
    if(gfx===this)allocate(target,levels,format,w,h)
    return result
  }
  glp.texSubImage2D=function(){
    const t=now(),result=upload.apply(this,arguments)
    const data=arguments[arguments.length-1]
    if(gfx===this&&data?.width>=512){
      const w=arguments.length>=9?arguments[4]:data.width,h=arguments.length>=9?arguments[5]:data.height
      test.uploads.push([phase,w,h,now()-t])
      if(data.width===4096)test.circuitBands.push({phase,width:w,height:h,y:arguments[3],rows:data.height,frame:test.frames,epoch:generation})
      if(o.stripLoss&&data.width===4096){
        if(!test.injected&&h<data.height&&arguments[3]>0){
          test.injected='circuit';setTimeout(()=>inject(this,260),1)
        }
        if(arguments[3]+h===data.height)circuit={image:data,handle:bindings.get(key(arguments[0]))}
      }
      if(o.inFlight&&phase==='stream-loss'&&data.width>=2048&&!test.injected){
        test.injected='texture';setTimeout(()=>inject(this,400),1)
      }
    }
    return result
  }
  glp.bufferData=function(target,size){
    const start=performance.now(),result=buffer.apply(this,arguments)
    if(gfx===this){
      const bytes=typeof size==='number'?size:size?.byteLength||0
      const ms=performance.now()-start
      if(ms>=3)test.bufferStalls.push([phase,bytes,ms])
      resource(bindings.get(key(target)),bytes)
    }
    return result
  }
  for(const method of ['renderbufferStorage','renderbufferStorageMultisample']){
    const old=glp[method]
    glp[method]=function(){
      const r=old.apply(this,arguments)
      const n=arguments.length,fmt=arguments[n-3],w=arguments[n-2],h=arguments[n-1]
      if(gfx===this)resource(bindings.get(key(arguments[0])),bpp(fmt)*w*h*(n===5?Math.max(1,arguments[1]):1))
      return r
    }
  }
  const query=glp.getProgramParameter
  let delayed=0
  glp.getProgramParameter=function(program,kind){
    const t=performance.now()
    if(gfx===this&&kind===0x91b1){
      test.completionPolls++
      if(o.whileCompiling&&!test.injected){
        test.injected='compile';setTimeout(()=>inject(this,400),1)
        return false
      }
      if(o.pollDelay){
        if(!delayed)delayed=t
        if(t-delayed<o.pollDelay){
          test.simulatedDelay=t-delayed
          return false
        }
      }
    }
    const r=query.apply(this,arguments)
    if(gfx===this)test.queryMax=Math.max(test.queryMax,performance.now()-t)
    return r
  }
  const link=glp.linkProgram
  glp.linkProgram=function(p){
    const t=now(),r=link.apply(this,arguments)
    if(gfx===this)test.links.push({phase,ms:now()-t,t,id:alive.get(p)?.serial,frame:test.frames})
    return r
  }
  for(const method of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
    const draw=glp[method]
    glp[method]=function(){
      if(this===gfx){
        if(armed){
          armed=false;inject(this)
          throw Error('Synthetic interruption inside draw')
        }
        if(test.draws===0)record('firstDraw')
        test.draws++
      }
      return draw.apply(this,arguments)
    }
  }
  // Compare split recovery with a single upload of the decoded bitmap.
  // A 2D canvas would premultiply the RGB weights by the two new wall
  // visibility masks. Use a temporary reference only in this untimed test.
  window.checkCircuit=()=>{
    if(!circuit)throw Error('No completed circuit texture')
    const gl=gfx,{image,handle}=circuit,{width,height}=image
    const old=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),fb=gl.createFramebuffer()
    const bound=gl.getParameter(gl.TEXTURE_BINDING_2D),ref=gl.createTexture()
    const rows=64,actual=new Uint8Array(width*rows*4),expected=new Uint8Array(actual.length)
    const read=(texture,y,h,data)=>{
      gl.framebufferTexture2D(gl.READ_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0)
      if(gl.checkFramebufferStatus(gl.READ_FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Cannot read circuit')
      gl.readPixels(0,y,width,h,gl.RGBA,gl.UNSIGNED_BYTE,data)
    }
    let diff=0,max=0,masked=0
    try{
      gl.bindTexture(gl.TEXTURE_2D,ref)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,image)
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb)
      for(let y=0;y<height;y+=rows){
        const h=Math.min(rows,height-y)
        read(ref,y,h,expected)
        read(handle,y,h,actual)
        for(let i=0;i<width*h*4;i++){
          const d=Math.abs(expected[i]-actual[i])
          if(d)diff++
          if(d>max)max=d
          if(i%4===3&&expected[i]<255)masked++
        }
      }
      if(gl.getError()!==gl.NO_ERROR)throw Error('Circuit readback failed')
      return {width,height,diff,max,masked}
    }finally{
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,old);gl.deleteFramebuffer(fb)
      gl.bindTexture(gl.TEXTURE_2D,bound);gl.deleteTexture(ref);circuit=null
    }
  }
  window.mark=(s)=>{phase=s;delta.length=0;record(s)}
  window.hwStats=()=>({
    t:now(),ram:{...test.allocated},totals:{...test.totals},peak:test.peak,created:serial,links:test.links.length,
    frames:test.frames,draws:test.draws,frameGap:Math.max(0,...delta),lost:test.lost,restored:test.restored,err:gfx?.getError(),
  })
  window.drop=(draw,delay)=>{if(draw)armed=true;else inject(gfx,delay)}
}
const round=n=>Math.round(n*10)/10
const percentile=(xs,k)=>round(xs.slice().sort((a,b)=>a-b)[Math.min(xs.length-1,Math.floor(xs.length*k))]||0)
const mib=n=>round(n/(1024*1024))
async function one(name,o){
  const ctx=await browser.newContext({viewport:{width:1024,height:768},deviceScaleFactor:1,offline:true})
  const p=await ctx.newPage()
  const profiler=process.env.V7_PROFILE==='1'?await ctx.newCDPSession(p):null
  const a=suite.passes[name]={options:o,errors:[],glErrors:[],warnings:[],requests:[],samples:[],timing:[]}
  const onerror=v=>a.errors.push(String(v).slice(0,1024))
  p.on('pageerror',e=>onerror(e.message))
  p.on('console',m=>{
    if(m.type()==='error')onerror(m.text())
    if(m.type()==='warning'&&a.warnings.length<12)a.warnings.push(m.text().slice(0,630))
  })
  p.on('request',r=>{if(/^https?:/.test(r.url()))a.requests.push(r.url().slice(0,100))})
  const mark=key=>p.evaluate(key=>window.mark(key),key)
  const snap=async key=>{
    const v=await p.evaluate(()=>{
      const s=window.poolQA?.state()
      const {floor,room,active,solids,wanted,w,h,hdr,samples,mode,low,buffers,programs,gpu,reflections,lastPlane,passCount,paused,recoveries,stats,pose,flags,time}=s||{}
      return {floor,room,active,solids,wanted,w,h,hdr,samples,mode,low,buffers,programs,gpu,reflections,lastPlane,passCount,paused,recoveries,pose,flags,time,
        levelBytes:stats?.reduce((n,l)=>n+l.storage+4*l.texels,0),hardware:window.hwStats()}
    })
    const ram=v.hardware.ram
    v.mib=mib(ram.texture+ram.buffer+ram.renderbuffer)
    a.samples.push({key,...v})
    if(v.hardware.err)a.glErrors.push([key,v.hardware.err])
    return v
  }
  const screenshot=async key=>{
    await mark('readback-'+key)
    const frame=await p.evaluate(()=>{
      const api=window.poolQA
      api.draw('clean')
      const input=document.getElementById('screen'),c=document.createElement('canvas')
      c.width=24;c.height=18
      const g=c.getContext('2d');g.drawImage(input,0,0,c.width,c.height)
      const d=g.getImageData(0,0,c.width,c.height).data
      let min=255,max=0,sum=0
      for(let i=0;i<d.length;i+=4){const y=d[i]*.213+d[i+1]*.715+d[i+2]*.072;min=Math.min(min,y);max=Math.max(max,y);sum+=y}
      return {value:[min,max,sum*4/d.length],png:api.image().split(',')[1]}
    })
    a[key+'Exposure']=frame.value
    assert(frame.value[1]-frame.value[0]>14,key+' flat frame')
    writeFileSync(out+'/'+name+'-'+key+'.png',Buffer.from(frame.png,'base64'))
  }
  // Tight loops stress driver backpressure. The paced pass submits one frame
  // per refresh and dwells for 10 frames before each change of location.
  const frames=count=>p.evaluate(async ({count,paced})=>{
    for(let i=0;i<count;i++){
      if(paced)await new Promise(done=>requestAnimationFrame(done))
      poolQA.renderFrame()
    }
  },{count,paced:!!o.paced})
  const place=async (floor,id,step)=>{
    if(o.paced)await frames(10)
    await mark(step)
    const q=Array.isArray(id)?id:groups[floor][id]
    await p.evaluate(async({floor,q,paced})=>{
      const api=window.poolQA
      await api.place(floor,q.slice(0,6),q[7]||{},5,q[1]-(q[6]||0))
      await api.wait()
      if(paced)await new Promise(done=>requestAnimationFrame(done))
      api.draw('dv')
    },{floor,q,paced:!!o.paced})
    const s=await snap(step)
    assert.equal(s.floor,floor)
    assert.deepEqual(s.active.slice().sort(),s.wanted.slice().sort())
    return s
  }
  const steady=async id=>{
    await mark('steady-'+id)
    await p.evaluate(()=>{poolQA.draw('dv');poolQA.play();poolQA.resetTiming()})
    await p.waitForFunction(()=>poolQA.state().samplesMs.length>=44,null,{timeout:19000})
    const data=await p.evaluate(()=>{poolQA.pause();return poolQA.state().samplesMs.slice(5)})
    const perf={id,n:data.length,p50:percentile(data,.5),p95:percentile(data,.95),max:round(Math.max(...data))}
    a.timing.push(perf)
    console.log(name,id,JSON.stringify(perf))
  }
  const lose=async duringDraw=>{
    await mark(duringDraw?'draw-loss':'loss')
    const before=await snap('before-loss')
    if(!duringDraw){
      await screenshot('before-'+(before.recoveries+1))
      await mark('loss')
    }
    if(duringDraw)await p.evaluate(()=>poolQA.play())
    await p.evaluate(draw=>window.drop(draw),duringDraw)
    await p.waitForFunction(k=>hw.lost>k,before.hardware.lost,{timeout:5500})
    await p.waitForFunction(([k,count])=>hw.restored>=count&&poolQA.state().recoveries>k&&!poolQA.state().lost,
      [before.recoveries,before.hardware.restored+(o.twice?2:1)],{timeout:22000})
    const after=await snap('after-loss')
    assert.equal(after.paused,true)
    assert.equal(after.floor,before.floor)
    assert.deepEqual(after.flags,before.flags)
    if(!duringDraw)assert.deepEqual(after.pose,before.pose)
    await screenshot('recovered-'+after.recoveries)
    if(!duringDraw){
      const a0=a['before-'+after.recoveries+'Exposure'],a1=a['recovered-'+after.recoveries+'Exposure']
      assert(Math.abs(a0[2]-a1[2])<3,'recovered scene exposure drift')
    }
    const prior=await p.evaluate(()=>{poolQA.play();return {frame:hw.draws,t:poolQA.state().time}})
    await p.waitForFunction(v=>hw.draws>v.frame&&poolQA.state().time>v.t+.083,prior,{timeout:3500})
    await p.evaluate(()=>poolQA.pause())
    console.log(name,'recovered',after.recoveries,after.room,after.mib+' MiB')
  }
  try{
    await p.addInitScript(init,o)
    if(profiler){
      await profiler.send('Profiler.enable')
      await profiler.send('Profiler.start')
    }
    await p.goto(local(file)+(o.live?'':'?qa'),{waitUntil:'domcontentloaded'})
    if(o.unavailable){
      await p.waitForSelector('#fault',{timeout:15000})
      assert.match(await p.locator('#fault').textContent(),/WebGL 2/)
      assert.equal(await p.locator('#again').isVisible(),true)
      return
    }
    await p.waitForFunction(()=>document.body.dataset.ready==='1'&&!window.poolQA?.state().lost,null,{timeout:26000})
    if((o.whileCompiling||o.pollDelay)&&!await p.evaluate(()=>hw.adapter?.KHR)){
      a.skipped='Host lacks KHR_parallel_shader_compile'
      return
    }
    if(o.early||o.whileCompiling)await p.waitForFunction(()=>hw.restored>0&&!poolQA.state().lost,null,{timeout:7000})
    await p.waitForTimeout(o.early||o.whileCompiling?650:90)
    const first=await snap('first')
    a.readyMs=await p.evaluate(()=>hw.readyAt)
    if(o.live){
      await p.click('#play')
      await p.waitForSelector('#osd')
      await p.waitForTimeout(240)
      if(o.unrestored){
        const t=Date.now()
        await p.evaluate(()=>window.drop(false,-1))
        await p.waitForFunction(()=>hw.lost===1)
        const frozen=await p.evaluate(()=>hwStats())
        await p.waitForSelector('#again',{state:'visible',timeout:12000})
        const lost=await p.evaluate(()=>({stats:hwStats(),save:JSON.parse(localStorage.getItem('pool03:v7:main:1'))}))
        a.retry={after:Date.now()-t,save:lost.save?.floor,draws:lost.stats.draws-frozen.draws}
        assert.equal(a.retry.draws,0)
        assert.equal(a.retry.save,'L0')
        assert.equal(lost.stats.restored,0)
        assert(await p.locator('#again').isEnabled())
        a.beforeReload=await p.evaluate(()=>hw)
        await Promise.all([p.waitForEvent('domcontentloaded',{timeout:12000}),p.click('#again')])
        await p.waitForFunction(()=>document.body.dataset.ready==='1',null,{timeout:26000})
        await p.waitForSelector('#play')
        assert.match(await p.locator('#play').textContent(),/读取记录|继续调查/)
        a.retry.low=new URL(p.url()).searchParams.has('low')
        assert(a.retry.low,'retry did not select low-memory mode')
        await p.click('#play')
        await p.waitForSelector('#osd')
        return
      }
      const cdp=await ctx.newCDPSession(p)
      await cdp.send('Page.setWebLifecycleState',{state:'frozen'})
      await new Promise(done=>setTimeout(done,625))
      await cdp.send('Page.setWebLifecycleState',{state:'active'})
      await p.waitForTimeout(260)
      if(!await p.evaluate(()=>hw.events.some(e=>e.name==='visibilitychange: hidden'))){
        // New headless Chrome may support actual window minimization.
        try{
          const {windowId}=await cdp.send('Browser.getWindowForTarget')
          await cdp.send('Browser.setWindowBounds',{windowId,bounds:{windowState:'minimized'}})
          await new Promise(done=>setTimeout(done,420))
          await cdp.send('Browser.setWindowBounds',{windowId,bounds:{windowState:'normal'}})
          await p.waitForTimeout(210)
        }catch(e){a.windowControl=e.message.slice(0,180)}
      }
      const realHidden=await p.evaluate(()=>hw.events.some(e=>e.name==='visibilitychange: hidden'))
      if(!realHidden){
        // A headless foreground page may stay visible even when lifecycle-frozen.
        // Fall back to simulating the browser's visibility event, and report it.
        await p.evaluate(()=>{
          Object.defineProperty(document,'hidden',{value:true,configurable:true})
          Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true})
          document.dispatchEvent(new Event('visibilitychange'))
        })
        await p.waitForTimeout(350)
        await p.evaluate(()=>{
          delete document.hidden;delete document.visibilityState
          document.dispatchEvent(new Event('visibilitychange'))
        })
        await p.waitForTimeout(180)
      }
      assert(await p.locator('#menu').isVisible(),'hidden tab did not pause')
      const x=await p.evaluate(()=>({stats:hwStats(),saved:JSON.parse(localStorage.getItem('pool03:v7:main:1'))}))
      await p.waitForTimeout(340)
      const y=await p.evaluate(()=>hwStats())
      a.visibility={realHidden,pause:x.stats.draws,after:y.draws,save:x.saved?.floor}
      assert.equal(y.draws,x.stats.draws)
      assert.equal(x.saved?.floor,'L0')
      await p.click('#play')
      await p.waitForFunction(x=>hw.draws>x,y.draws,{timeout:4000})
      return
    }
    console.log(name,'ready',a.readyMs,'ms',first.hdr?'HDR':'RGBA8',first.w+'x'+first.h,first.mib+' MiB')
    if(o.win)assert.equal(first.samples,0,'MSAA enabled on Win32')
    if(o.low||o.noHDR)assert.equal(first.hdr,false)
    if(o.low)assert.equal(first.low,true)
    assert.deepEqual(first.active.sort(),['L0','flights'])
    await screenshot('desk')
    if(o.stripLoss){
      const bands=await p.evaluate(()=>hw.circuitBands)
      assert.equal(first.hardware.lost,1)
      assert.equal(first.hardware.restored,1)
      const rows=bands.filter(b=>b.epoch===1)
      let y=0,prev=-1
      for(const row of rows){
        assert.equal(row.y,y)
        assert(row.frame>prev,'multiple strips in a single frame')
        prev=row.frame
        y+=row.height
      }
      await mark('readback-circuit')
      const pixels=a.pixels=await p.evaluate(()=>window.checkCircuit())
      assert.equal(y,pixels.height)
      assert(pixels.masked>0,'night wall visibility was lost')
      assert.equal(pixels.diff,0,'trimmed circuit pixels differ')
      await snap('verified-circuit')
      await steady('circuit')
      return
    }
    if(o.pollDelay){
      const result=await p.evaluate(()=>({active:hw.adapter.KHR,ms:hw.simulatedDelay,frames:hw.frames}))
      if(result.active){
        assert(result.ms>=o.pollDelay*.7,'KHR delay did not execute')
        assert(result.frames>=10,'KHR wait blocked animation frames')
      }
      return
    }
    if(o.inFlight){
      await mark('stream-loss')
      const q=groups['P−1'].pool
      await p.evaluate(q=>{
        window.moveStatus='pending'
        poolQA.place('P−1',q.slice(0,6),{},5,q[1]).then(()=>poolQA.wait())
          .then(()=>window.moveStatus='done',err=>window.moveStatus=String(err))
      },q)
      await p.waitForFunction(()=>hw.restored===1&&poolQA.state().recoveries===1&&!poolQA.state().lost&&moveStatus!=='pending',null,{timeout:13000})
      assert.equal(await p.evaluate(()=>moveStatus),'done')
      await p.evaluate(()=>poolQA.draw('dv'))
      const arrived=await snap('stream-restored')
      assert.equal(arrived.floor,'P−1')
      assert.equal(arrived.passCount,1)
      await screenshot('stream')
      await steady('stream')
      await place('L0','desk','returned')
      return
    }
    if(o.early||o.whileCompiling){
      assert.equal(first.hardware.lost,1)
      assert.equal(first.hardware.restored,1)
      const firstDraw=await p.evaluate(()=>hw.events.find(e=>e.name==='firstDraw')?.t)
      assert(firstDraw<=a.readyMs,'app signalled ready before rendering a frame')
      await steady('early')
      return
    }
    if(o.throwDuringDraw||o.twice){await lose(!!o.throwDuringDraw);return}
    await steady('desk')
    if(o.all){
      for(const [width,height] of [[2224,1668],[580,435],[1024,768]]){
        await mark('resize-'+width)
        await p.setViewportSize({width,height})
        await p.waitForTimeout(100)
        await p.evaluate(()=>poolQA.draw('dv'))
        const s=await snap('resize-'+width)
        const pixels=o.low?680000:o.win?1450000:2500000
        assert.equal(s.w*3,s.h*4)
        assert(s.w*s.h<=pixels*1.02)
      }
      const rounds=[]
      const metrics=o.rounds?await ctx.newCDPSession(p):null
      // Exercise real prefetch and retention at opposite sides of landing A.
      const nearby=await place('L0',[-29.4,1.6,1.2,-30.9,1.4,1.2],'landing-A')
      assert(nearby.active.includes('P−1'),'opposite landing not prefetched')
      assert.equal(nearby.passCount,0,'off-floor pool reflection')
      const remote=await place('L0','desk','leave-A')
      assert(!remote.active.includes('P−1'),'prefetched floor still active')
      const locked=await place('L0',[29.05,1.6,-1.9,30.9,1.4,-1.9],'locked-D')
      assert(!locked.active.includes('N+1'),'locked landing prefetched')
      const north=await place('L0',[29.05,1.6,-1.9,30.9,1.4,-1.9,0,{power:1}],'open-D')
      assert(north.active.includes('N+1'),'unlocked landing not prefetched')
      await place('L0','desk','leave-D')
      for(let i=0;i<(o.rounds||2);i++){
        const before=await place('P−1','pool','pool-'+i)
        assert.equal(before.passCount,1,'visible water rendered without its reflection')
        if(i===0){
          await screenshot('pool')
          await steady('pool')
          if(o.recover)await lose(false)
        }
        await place('P−1','lock','lock-'+i)
        // Both interlaced DV frame targets are lazy after a clean screenshot.
        await frames(3)
        const lock=await snap('idle-'+i)
        assert.equal(lock.passCount,0,'blocked water still rendered')
        await frames(16)
        const blocked=await snap('blocked-'+i)
        assert.equal(blocked.reflections,lock.reflections)
        assert.equal(blocked.hardware.created,lock.hardware.created,'steady room reallocated resources')
        await place('B−2','bay','garage-'+i)
        await place('N+1','pbx','north-'+i)
        const mirror=await place('H+2','mirror','mirror-'+i)
        assert.equal(mirror.passCount,1,'visible mirror did not render')
        const party=await place('H+2','party','party-'+i)
        assert.equal(party.passCount,0,'hidden mirror still rendered')
        await place('00','moon','moon-'+i)
        const back=await place('L0','desk','office-'+i)
        assert.equal(back.passCount,0)
        assert.equal(back.solids,first.solids)
        if(metrics){
          await mark('collect-'+i)
          await metrics.send('HeapProfiler.collectGarbage')
          const memory=await metrics.send('Runtime.getHeapUsage')
          a.heaps??=[]
          a.heaps.push({round:i+1,usedMiB:mib(memory.usedSize),backingMiB:mib(memory.backingStorageSize||0)})
        }
        rounds.push(back)
      }
      const a1=rounds[0],a2=rounds.at(-1)
      assert.deepEqual(a1.active,a2.active)
      assert(a2.mib-a1.mib<1.5,'unreleased GL storage between identical returns')
      assert(a2.buffers.textures<=a1.buffers.textures+1,'texture count growing')
      assert(a2.buffers.geometries<=a1.buffers.geometries+2,'geometry count growing')
      if(o.recover)await lose(false)
    }else{
      await place('P−1','pool','pool')
      await screenshot('pool')
      await place('H+2','mirror','mirror')
      await screenshot('mirror')
    }

  }finally{
    if(profiler){
      const result=await profiler.send('Profiler.stop').catch(()=>null)
      if(result)writeFileSync(out+'/'+name+'.cpuprofile',JSON.stringify(result.profile))
    }
    const detail=await p.evaluate(()=>window.hw).catch(()=>undefined)
    a.gl=detail
    if(detail){
      a.peakMiB=mib(detail.peak)
      const sameFrame={}
      for(const l of detail.links)sameFrame[l.frame]=(sameFrame[l.frame]||0)+1
      a.maxLinksInFrame=Math.max(0,...Object.values(sameFrame))
      a.readbackMax=Math.max(0,...detail.long.filter(x=>x.phase.startsWith('readback-')).map(x=>x.duration))
      a.taskMax=Math.max(0,...detail.long.filter(x=>!x.phase.startsWith('readback-')&&!x.phase.startsWith('collect-')).map(x=>x.duration))
      a.uploadMax=round(Math.max(0,...detail.uploads.map(x=>x[3])))
      console.log(name,'peak',a.peakMiB+' MiB','long tasks',detail.long.map(v=>v.duration),'lost',detail.lost,'errors',a.errors.length,'stale',detail.staleDeletes)
    }
    await ctx.close()
    report()
  }
}
try{
  for(const name of names){
    if(!config[name])throw Error('Unknown stability scenario '+name)
    try{
      await one(name,config[name])
      const a=suite.passes[name]
      assert.equal(a.requests.length,0)
      assert.deepEqual(a.glErrors,[])
      assert.deepEqual(a.gl?.staleDeletes,{})
      const f=a.gl.fences
      assert.equal(f.opened,f.closed+f.lost,'unreleased GPU sync objects')
      assert.equal(f.blocking,0,'nonzero clientWaitSync timeout')
      if(config[name].stuckFence&&!a.skipped)assert(f.forced>0,'stalled upload fence test did not run')
      if(config[name].noParallel)assert(a.gl.blocked.KHR_parallel_shader_compile>0)
      if(config[name].noHDR)assert(a.gl.blocked.EXT_color_buffer_float>0)
      if(config[name].noHDR||config[name].low)assert(!a.gl.formats[34842],'unexpected RGBA16F allocation')
      if(config[name].noParallel)assert.equal(a.gl.completionPolls,0)
      if(config[name].refuse)assert.equal(a.gl.adapters[1],'unspecified')
      assert.equal(a.warnings.filter(v=>/INVALID_|GL_(?:ERROR|OUT_OF_MEMORY)|CONTEXT_LOST_WEBGL/.test(v)).length,0,'WebGL warning')
      assert.deepEqual(a.errors.filter(msg=>!(config[name].unavailable&&msg.includes('无法启动 WebGL 2'))),[])
      a.passed=a.skipped?null:true
    }catch(e){
      console.error(name,e.message.slice(0,900))
      if(!suite.passes[name])suite.passes[name]={}
      Object.assign(suite.passes[name],{passed:false,reason:e.stack?.split('\n').slice(0,5).join('\n')})
      process.exitCode=1
    }
    report()
  }
}finally{await browser.close();summary(suite)}

function summary(s){
  const titles={
    desktop:'原生桌面、分辨率与双圈释放',win:'Win32 8 GB 分支、双圈切层与两次恢复',
    cycling:'四圈全楼压力测试',paced:'按显示帧率提交绘制并切层',low:'Win32 4 GB 分支、RGBA8 与禁用并行编译',
    rgba8:'拒绝高性能设备、浮点附件和并行编译',visibility:'后台暂停、存档与恢复',
    timeout:'永久中断后的低显存重试与读档',interrupted:'绘制期间抛错并丢失上下文',repeated:'恢复时再次中断',
    initial:'材质解码期间中断',compiling:'KHR 轮询期间中断',transfer:'跨层图像上传期间中断',
    circuit:'灯路图上传中断与逐字节比对',delayed:'延迟着色器链接并模拟 GPU 同步超时',denied:'WebGL 2 不可用时的提示和重试',
  }
  const cases=s.passes,items=Object.entries(cases),all=items.map(([,a])=>a)
  const adapter=all.find(a=>a.gl?.adapter)?.gl.adapter
  const outText=[
    '# POOL-03 V7 主楼图形稳定性回归','',
    '单文件 '+s.bytes.toLocaleString('en-US')+' B，合 '+(s.bytes/1048576).toFixed(2)+' MiB。SHA-256 为 `'+s.sha256+'`。','',
    '通过 '+all.filter(a=>a.passed).length+' 项，未通过 '+all.filter(a=>a.passed===false).length+' 项，跳过 '+all.filter(a=>a.skipped).length+' 项。网页发起 HTTP/HTTPS 请求 '+all.reduce((n,a)=>n+(a.requests?.length||0),0)+' 次。','',
    '宿主为 '+s.host+'，Chrome '+s.chrome+'，'+(adapter?.renderer||'图形设备不可用')+'。覆盖浏览器平台、用户代理及设备内存提示只会选择相应代码分支。实际驱动兼容性和硬件性能需在对应设备上验证。','',
    '## 实测开销','',
    '| 路径 | 就绪 ms | 默认内部尺寸 | 大窗口内部尺寸 | MSAA | GL 峰值 MiB | 登记处 P95 ms | 泳池 P95 ms |',
    '|---|---:|---|---|---:|---:|---:|---:|',
  ]
  for(const name of ['desktop','win','low','cycling','paced']){
    const a=cases[name]
    if(!a?.passed)continue
    const first=a.samples[0],large=a.samples.find(x=>x.key==='resize-2224')
    if(!large)continue
    outText.push(['',name,a.readyMs,first.w+'×'+first.h,large.w+'×'+large.h,first.samples,a.peakMiB,
      ...['desk','pool'].map(id=>a.timing.find(t=>t.id===id)?.p95??'—'),''].join(' | ').trim())
  }
  outText.push('','默认窗口 1024×768，大窗口 2224×1668。DV 帧间隔受显示刷新上限约束，每个机位舍弃起始 5 帧后统计约 39 帧。GL 峰值按纹理、缓冲和渲染缓冲申请量估算，未计驱动对齐、着色器、交换链和宿主数据。','')
  const cycle=cases.cycling
  if(cycle?.passed){
    const rounds=cycle.samples.filter(x=>x.key.startsWith('office-'))
    const peak=Math.max(0,...cycle.gl.uploads.filter(([,w])=>w===4096).map(x=>x[3]))
    const slow=cycle.gl.long.filter(x=>!x.phase.startsWith('readback-')&&!x.phase.startsWith('collect-'))
    outText.push('连续返回 L0 的 GL 申请量为 '+rounds.map(x=>x.mib).join('、')+' MiB，累计程序链接数为 '+rounds.map(x=>x.hardware.links).join('、')+'。强制回收后 V8 外部数据区为 '+cycle.heaps.map(x=>x.backingMiB).join('、')+' MiB，JS 堆为 '+cycle.heaps.map(x=>x.usedMiB).join('、')+' MiB。','',
      '4096 宽灯路图的单次上传最长 '+peak.toFixed(1)+' ms，所有受跟踪图像的单次上传最长 '+cycle.uploadMax+' ms。池面和酒店镜面可见时单次反射，遮挡时停止反射。泳池遮挡机位连续 16 帧无新增 GL 对象。','')
    if(slow.length)outText.push('压力测试的长任务包括 '+slow.map(x=>x.phase+' '+x.duration+' ms').join('、')+'。','')
  }
  const pixels=cases.circuit?.pixels,retry=cases.timeout?.retry,vis=cases.visibility?.visibility
  if(pixels)outText.push('上传中断并恢复后，读回 '+pixels.width+'×'+pixels.height+' 灯路图并逐字节比对 RGBA 数据，差异 '+pixels.diff+' 字节。','')
  if(retry)outText.push('永久丢失 '+(retry.after/1000).toFixed(2)+' s 后出现重试入口，等待期间 '+retry.draws+' 次绘制。低显存重启读档'+(cases.timeout.passed?'成功。':'未验证成功。'),'')
  if(vis)outText.push('后台测试采用'+(vis.realHidden?'浏览器真实可见性事件':'模拟页面隐藏事件')+'，暂停后绘制计数从 '+vis.pause+' 到 '+vis.after+'，存档所在层为 '+(vis.save||'未知')+'。','')
  outText.push('## 回归清单','','| 脚本参数 | 覆盖路径 | 结果 |','|---|---|---|')
  for(const [name,a] of items)outText.push('| '+name+' | '+(titles[name]||'')+' | '+(a.passed?'通过':a.skipped?'跳过':'失败')+' |')
  outText.push('','在仓库根目录执行 `node tools/v7/stability.mjs`。可在命令后附上表参数选择单项。逐帧数据和错误信息保存在同目录的 `stability.json`。','')
  writeFileSync(out+'/report.md',outText.join('\n'))
  console.log('Report',out+'/report.md')
}
