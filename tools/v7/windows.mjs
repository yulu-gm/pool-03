// Real Windows/ANGLE acceptance test. Requires Edge and a running local V7
// server, or --offline after build:v7. All results print to stdout.
// --compat    also check the lower memory mode
// --loss      interrupt both floors' uploads, remove the device in play, then resize
// --travel    walk J, K and L, unload each floor, verify shared maps and mirrors
// --memory    measure initial GL requests and a two-floor tour including the actors
// --projection measure three consecutive shows and restore during a fourth
// --no-khr    simulate a driver with no parallel shader compilation extension
// --all       run the entire suite
// --out=path  JSON report. Full offline runs go into the local review.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { chromium } from 'playwright-core'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { checkProjection, checkReflections } from './mall/upper-windows.mjs'

const args = process.argv.slice(2)
const has = name => args.includes('--' + name)
const opt = (key, initial) => args.find(s => s.startsWith('--' + key + '='))?.split('=')[1] ?? initial
const url = new URL(opt('url',has('offline') ? pathToFileURL('dist/POOL-03-V7-M2.html') :
  'http://127.0.0.1:5177/v7.html'))
url.searchParams.set('qa','1')
url.searchParams.set('scene','court')
const width = +opt('width',1280)
const frames = +opt('frames',120)
const shots = opt('scenes','court,prom,mezzanine,lab,phone,store,gallery,foyer,tickets,cinema,stalls,projectionist,studio,kitchen').split(',')
const view=opt('view','tape')
const out=opt('out',has('offline')&&has('all')&&view==='tape'?
  'dist/v7-m2-review/windows.json':'bake/tmp/v7-mall/phase2/windows.json')
assert(['tape','clean','clay'].includes(view))
assert(Number.isInteger(frames) && frames >= 20 && width >= 320)
const options={channel:opt('channel','msedge'),scenes:shots,all:has('all'),compat:has('compat'),
  memory:has('memory'),travel:has('travel'),projection:has('projection'),loss:has('loss'),noKHR:has('no-khr')}
let browser
const faults=[]
const report={startedAt:new Date().toISOString(),options,build:null,edge:null,view,width,frames,offline:url.protocol==='file:',
  boots:[],benchmarks:[],tours:[],restores:[],projections:[],faults,complete:false}

// Every page reopens the file. Bind the report to a single HTML even
// before its gallery exists. Keep disk reads outside all timed samples.
async function checkBuild(){
  if(!report.offline)return
  const sha=createHash('sha256').update(await readFile(fileURLToPath(url))).digest('hex')
  report.build??=sha
  assert.equal(sha,report.build,'Offline build changed during Windows tests')
}
function init({ memory, noKHR, refuseHigh, partial, blocked, fallback }) {
  if(partial)sessionStorage.v7Opens=String(1+Number(sessionStorage.v7Opens??0))
  const log = window.winTest = { long:[], phases:[], peak:0, mark:'opening', allocations:0, bytes:{tex:0,buf:0,depth:0},
    lost:0, restored:0, highs:0, attempts:0, bands:0, printBands:0, adapterMs:0 }
  new PerformanceObserver(records=>{
    for(const e of records.getEntries()) log.long.push([Math.round(e.startTime), Math.round(e.duration)])
  }).observe({ type:'longtask', buffered:true })
  document.addEventListener('DOMContentLoaded',()=>{
    const phase=document.getElementById('phase')
    if(!phase)return
    new MutationObserver(()=>{
      if(log.phases.at(-1)?.[1]!==phase.textContent)
        log.phases.push([Math.round(performance.now()),phase.textContent])
    }).observe(phase,{childList:true})
  })
  window.addEventListener('webglcontextlost',()=>{log.lost++},true)
  window.addEventListener('webglcontextrestored',()=>{
    log.restored++
    log.bytes={tex:0,buf:0,depth:0}
    log.allocations=0
  },true)
  const base = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (name,opts) {
    if(this.id==='view' && name==='webgl2'){
      log.attempts++
      if(opts?.powerPreference==='high-performance'){
        log.highs++
        if(refuseHigh)return null
      }
    }
    const start=performance.now()
    const result=base.call(this,name,opts)
    if(this.id==='view' && name==='webgl2')log.adapterMs+=Math.round(performance.now()-start)
    return result
  }
  const proto = WebGL2RenderingContext.prototype
  if(fallback){
    // Exercise older Edge's data-URL path. Reuse the compressed blobs,
    // never a WebGL texture or a closed bitmap from a previous visit.
    Object.defineProperty(Uint8Array,'fromBase64',{value:undefined})
    const read=window.fetch
    log.reads=0
    window.fetch=function(input,...args){
      if(typeof input==='string'&&input.startsWith('data:image/webp;base64,'))log.reads++
      return read.call(window,input,...args)
    }
  }
  if(memory){
    const decode=window.createImageBitmap, close=ImageBitmap.prototype.close
    const images=new WeakSet()
    log.images=log.peakImages=log.decodes=0
    window.createImageBitmap=async function(source,...args){
      const image=await decode.call(window,source,...args)
      if(source instanceof Blob&&source.type==='image/webp'){
        images.add(image)
        log.decodes++
        log.peakImages=Math.max(log.peakImages,++log.images)
      }
      return image
    }
    ImageBitmap.prototype.close=function(){
      if(images.delete(this))log.images--
      return close.call(this)
    }
  }
  if(blocked){
    Object.defineProperty(window,'sessionStorage',{get(){
      throw new DOMException('Storage blocked','SecurityError')
    }})
    // Disrupt only the first document, even on a build with an unbounded
    // retry bug. The manually opened compatibility page must boot normally.
    if(!window.name&&!new URL(location.href).searchParams.has('compat')){
      window.name='v7-storage-fault'
      const link=proto.linkProgram
      proto.linkProgram=function(...args){
        link.apply(this,args)
        proto.linkProgram=link
        const ext=this.getExtension('WEBGL_lose_context')
        this.canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),250),{once:true})
        setTimeout(()=>ext.loseContext(),0)
      }
    }
  }
  if (noKHR) {
    const get = proto.getExtension
    proto.getExtension = function(name) {
      if (name==='KHR_parallel_shader_compile')return null
      return get.call(this,name)
    }
  }
  if (!memory)return
  // Requested storage, not vendor VRAM. Only resources with explicit
  // allocations on this canvas count. Driver overhead, display buffers,
  // staging copies and shader caches aren't measurable through this API.
  const sizes=new WeakMap(), bound=new Map(), mutable=new WeakMap()
  let unit=0
  window.addEventListener('webglcontextrestored',()=>{unit=0;bound.clear()},true)
  function tap(name,fn) {
    const old=proto[name]
    proto[name]=function(...a) {
      const result=old.apply(this,a)
      if(this.canvas.id==='view')fn.apply(this,a)
      return result
    }
  }
  function bytes(obj,kind,n){
    if(!obj)return
    const prev=sizes.get(obj)??0
    if(n)log.allocations++
    log.bytes[kind]+=n-prev
    const total=log.bytes.tex+log.bytes.buf+log.bytes.depth
    if(total>log.peak){
      log.peak=total
      log.peakAt=log.mark
      log.peakBytes={...log.bytes}
    }
    sizes.set(obj,n)
  }
  function bpp(gl,format){
    if([gl.R8,gl.R8UI].includes(format))return 1
    if([gl.R16F,gl.RG8,gl.DEPTH_COMPONENT16].includes(format))return 2
    if(format===gl.RGBA32F)return 16
    if([gl.RG32F,gl.RGBA16F].includes(format))return 8
    return 4
  }
  for(const [type,kind] of [['Buffer','buf'],['Renderbuffer','depth']]){
    tap('bind'+type,(target,o)=>bound.set(target,o))
    tap('delete'+type,o=>bytes(o,kind,0))
  }
  tap('bufferData',function(target,data){
    bytes(bound.get(target),'buf',typeof data==='number'?data:data?.byteLength??0)
  })
  function surface(gl,target,levels,fmt,w,h){
    let n=0
    for(let i=0;i<levels;i++){
      n+=Math.max(w>>i,1)*Math.max(h>>i,1)*bpp(gl,fmt)
    }
    return n*(target===gl.TEXTURE_CUBE_MAP?6:1)
  }
  const tex=target=>bound.get((unit+1)*65536+target)
  tap('activeTexture',function(id){unit=id-this.TEXTURE0})
  tap('bindTexture',(target,o)=>bound.set((unit+1)*65536+target,o))
  tap('deleteTexture',o=>bytes(o,'tex',0))
  tap('texStorage2D',function(target,levels,fmt,w,h){
    bytes(tex(target),'tex',surface(this,target,levels,fmt,w,h))
  })
  // Three uses mutable storage for render targets, immutable storage for
  // uploaded maps. Include both, and count the reflection mip chain once.
  tap('texImage2D',function(target,level,fmt,w,h,...tail){
    const t=tex(target)
    if(!t||level!==0||tail.length!==4)return
    bytes(t,'tex',surface(this,target,1,fmt,w,h))
    mutable.set(t,{fmt,w,h})
  })
  tap('generateMipmap',function(target){
    const t=tex(target), info=mutable.get(t)
    if(!info)return
    const {fmt,w,h}=info
    bytes(t,'tex',surface(this,target,1+Math.floor(Math.log2(Math.max(w,h))),fmt,w,h))
    mutable.delete(t)
  })
  tap('texSubImage2D',function(t,level,x,y,w,h,format){
    if(level!==0 || w!==4096 || h>256)return
    log.bands++
    if(format===this.RED)log.printBands++
    // The second test interrupts the monochrome screen bounce, after
    // the M2 colour chart has already finished uploading.
    const n=partial==='screen'?log.printBands:log.bands
    if(!partial || n!==4 || sessionStorage.v7Partial)return
    const ext=this.getExtension('WEBGL_lose_context')
    sessionStorage.v7Partial=String(n)
    this.canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),230),{once:true})
    ext.loseContext()
  })
  tap('renderbufferStorage',function(t,fmt,w,h){bytes(bound.get(t),'depth',bpp(this,fmt)*w*h)})
  tap('renderbufferStorageMultisample',function(t,n,fmt,w,h){bytes(bound.get(t),'depth',bpp(this,fmt)*w*h*n)})
}
function round(n){return Math.round(n*100)/100}
function imageCount(resident) {
  // Six wall / ground / hardware maps are leased by both mall floors.
  const first=resident.includes('M1'), upper=resident.includes('M2')
  return (first||upper?6:0)+(first?2:0)+(upper?3:0)
}
function mem(d){
  const mib=n=>round(n/(1024*1024))
  return {texMiB:mib(d.bytes.tex),bufferMiB:mib(d.bytes.buf),depthMiB:mib(d.bytes.depth),
    totalMiB:mib(d.bytes.tex+d.bytes.buf+d.bytes.depth),peakMiB:mib(d.peak),allocations:d.allocations,
    lightBands:d.bands,screenBands:d.printBands,images:d.images,peakImages:d.peakImages}
}
async function visit(options={}) {
  const entry=new URL(url)
  if(options.scene)entry.searchParams.set('scene',options.scene)
  if(options.compat)entry.searchParams.set('compat','1')
  const page=await browser.newPage({viewport:{width,height:Math.round(.75*width)},deviceScaleFactor:1,
    offline:entry.protocol==='file:'})
  page.on('pageerror',e=>faults.push(e.message.slice(0,400)))
  page.on('console',m=>{
    if(m.type()==='error'||/WebGL: (INVALID_|OUT_OF_MEMORY)/.test(m.text()))faults.push(m.text().slice(0,400))
    else if(m.type()==='warning' && /shader|webgl|lighting|texture/i.test(m.text()))
      console.warn(m.text().slice(0,200))
  })
  await page.addInitScript(init,options)
  if(entry.protocol!=='file:')await page.route('**/@vite/client',route=>route.fulfill({contentType:'application/javascript',body:''}))
  await page.goto(entry.href,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.__v7 && !__v7.stats().lost &&
    document.body.dataset.mode!=='loading' || document.getElementById('retry')?.hidden===false,
    undefined,{timeout:90000})
  if(options.blocked){
    const state=await page.evaluate(()=>[winTest.lost,winTest.restored,!!window.__v7,document.getElementById('phase').textContent])
    assert.deepEqual(state.slice(0,3),[1,1,false],'Storage denial must wait for an explicit retry')
    assert.match(state[3],/手动重试/)
    entry.searchParams.set('compat','1')
    assert.equal(await page.locator('#retry').evaluate(el=>el.href),entry.href)
    await page.locator('#retry').click()
    await page.waitForURL(entry.href)
    await page.waitForFunction(()=>window.__v7?.stats().compat,null,{timeout:90000})
    console.log('Storage denied, no automatic reload. Manual retry preserved the entry URL')
  }
  const start=await page.evaluate(()=>{
    const q=window.__v7
    if(!q)throw Error(document.getElementById('phase')?.textContent)
    const s=q.stats(), gl=q.lens.renderer.getContext(), debug=gl.getExtension('WEBGL_debug_renderer_info')
    return { t:Math.round(performance.now()),load:Math.round(s.loaded), size:s.size, hdr:s.hdr,
      gpu:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
      msaa:gl.getContextAttributes().antialias,parallel:!!gl.getExtension('KHR_parallel_shader_compile'),
      bake:s.bake,floor:s.pose.floor,resident:s.resident,programs:s.programs,heapMB:Math.round(performance.memory.usedJSHeapSize/1e6),
      glError:gl.getError(), adapterMs:winTest.adapterMs, log:winTest }
  })
  const {log,...summary}=start
  report.boots.push({options,...summary,longTasks:log.long,phases:log.phases,storage:options.memory?mem(log):undefined})
  console.log('boot',options,summary,'long tasks [start,ms]',log.long,'phases',log.phases)
  if(options.memory)console.log('GL storage, opening frame',mem(log))
  assert.equal(start.glError,0)
  assert.equal(start.msaa,false)
  assert(start.bake && start.bake!=='preview','Requires a matching '+start.floor+' bake')
  if(entry.protocol==='file:')assert.equal(start.bake,'final','Offline acceptance requires final light data')
  if(options.memory)assert.equal(log.images,imageCount(start.resident),'Incorrect opening texture set')
  if (options.partial) {
    assert.equal(await page.evaluate(()=>sessionStorage.v7Partial),'4')
    assert.equal(await page.evaluate(()=>sessionStorage.v7Opens),'2','Expected a single clean retry')
    assert.equal(await page.evaluate(()=>sessionStorage.getItem('pool03.v7.retry')),null)
    assert(log.bands>=6,'Expected a full light chart after restart')
    if(options.partial==='screen')assert(log.printBands>=4,'Screen bounce missing after retry')
  }
  if (options.noKHR) assert.equal(start.parallel,false)
  if (options.refuseHigh) assert(log.highs===1&&log.attempts>=2)
  if (options.compat||options.blocked) assert(!start.hdr && start.size[0]*start.size[1] <= 785000)
  await checkBuild()
  return page
}

async function bench(page,scenes) {
  const out=[]
  for(const scene of scenes) {
    const sample=await page.evaluate(async ({scene,frames,view})=>{
      const q=__v7, s=await q.shot(scene,view)
      if(s.hit || !s.supported)throw Error('Invalid camera '+scene+' '+(s.hit??'unsupported'))
      const gl=q.lens.renderer.getContext()
      const next=()=>new Promise(resolve=>requestAnimationFrame(resolve))
      const read=()=>gl.readPixels(71,51,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
      q.start()
      for(let i=0;i<24;i++)await next()
      read()
      const data=[], base=q.stats().frame, yaw=s.pose.yaw
      const start=performance.now()
      let t=start, calls=0, triangles=0
      for(let i=0;i<frames;i++){
        q.save.pose.yaw=yaw+.32*Math.sin(i*.043)
        await next()
        if(i===frames-1)read()
        const now=performance.now()
        data.push(now-t)
        t=now
        calls+=q.lens.renderer.info.render.calls
        triangles+=q.lens.renderer.info.render.triangles
      }
      const end=q.stats()
      q.pause()
      return {data,floor:end.pose.floor,compat:end.compat,rendered:end.frame-base,calls:Math.round(calls/frames),
        tris:Math.round(triangles/frames),elapsed:t-start,glError:gl.getError(),
        textures:end.textures,visible:end.visible.join(','),heap:performance.memory.usedJSHeapSize}
    },{scene,frames,view})
    assert.equal(sample.glError,0)
    assert.equal(sample.rendered,frames,'Unexpected pause or lost frame')
    const data=sample.data.sort((a,b)=>a-b)
    const q=f=>round(data[Math.min(data.length-1,Math.floor(data.length*f))])
    out.push({scene,floor:sample.floor,compat:sample.compat,fps:round(1000*frames/sample.elapsed),ms:round(sample.elapsed/frames),
      p50:q(.5),p95:q(.95),p99:q(.99),max:q(1),long:data.filter(n=>n>=50).length,
      calls:sample.calls,triangles:sample.tris,textures:sample.textures,areas:sample.visible,
      heapMB:Math.round(sample.heap/1e6)})
  }
  console.table(out)
  report.benchmarks.push(...out)
}

// Three uploads vertex/index buffers lazily, including those belonging to
// the two figures. The opening view undercounts storage after exploration.
// Keep this survey separate from the frame-rate and repeated unload tests.
async function explore(page) {
  const data=await page.evaluate(async()=>{
    const q=__v7, log=winTest, gl=q.lens.renderer.getContext()
    const initial=log.bytes.tex+log.bytes.buf+log.bytes.depth
    const rooms=new Set(), views=Object.keys(q.views).filter(name=>q.views[name].floor==='M1')
    let labels=q.stage.active.titles
    const pose=(x,z,yaw)=>({floor:'M1',x,y:0,z,yaw,pitch:0})
    const shot=async(name,location=name)=>{
      log.mark=name
      const s=await q.shot(location,'tape')
      if(s.hit||!s.supported||s.lost||gl.getError()!==0)throw Error('Invalid GL survey at '+name)
      if(Object.hasOwn(labels,s.room))rooms.add(s.room)
      return s
    }
    for(const name of views)await shot(name)
    // Include rooms with no photographic bookmark. Find a standing
    // position on the installed floor, clear of the actual shelving.
    let extra=0
    const ground=q.stage.ground()
    for(const id of Object.keys(labels)){
      if(rooms.has(id))continue
      for(const slab of q.stage.active.supports){
        if(slab.id!==id)continue
        const {x0,x1,z0,z1}=slab
        for(const fx of [.25,.5,.75])for(const fz of [.75,.5,.25]){
          if(rooms.has(id))break
          const x=x0+(x1-x0)*fx, z=z0+(z1-z0)*fz
          if(ground.hit(x,z,0)||!(Math.abs(ground.floor(x,z,0))<.001))continue
          await shot(id,pose(x,z,Math.atan2(x-(x0+x1)/2,z-(z0+z1)/2)))
          extra++
        }
        if(rooms.has(id))break
      }
      if(!rooms.has(id))throw Error('No standing view for '+id)
    }
    const step=(count,x=0,z=0)=>{
      q.start()
      for(let i=0;i<count;i++)q.step(1/60,[x/count,z/count])
      q.pause()
    }
    const actor=async(kind,group)=>{
      const marked=new Set(), reset=[]
      q.stage.active.root.getObjectByName(group).traverse(node=>{
        if(!node.isMesh)return
        const old=node.onAfterRender
        node.onAfterRender=function(...args){
          if(args[2]===q.lens.camera)marked.add(node.geometry)
          old.apply(this,args)
        }
        reset.push(()=>{node.onAfterRender=old})
      })
      try {
        const s=await shot(kind,{...q.save.pose})
        if(!s.game[kind].visible||!marked.size)throw Error('No camera draw for '+kind)
        return marked.size
      } finally {for(const restore of reset)restore()}
    }
    await shot('street',pose(2.31,-10,-Math.PI/2))
    step(1,.04)
    step(248)
    const hunter=await actor('hunter','floorwalker')
    step(210)
    await shot('freight',pose(1.15,9.11,0))
    step(60,0,2.76)
    step(210)
    const cart=await actor('cart','effigy:chassis')
    const groundFloor={views:views.length+extra,rooms:rooms.size,hunter,cart,peakBytes:log.peak}
    // Cross the physical threshold. Starting a new M2 debug session here
    // would evict the first floor and hide the real two-floor peak.
    await shot('landingK')
    q.stage.move(0,-2.36)
    await q.stage.prepare()
    if(q.save.pose.floor!=='M2')throw Error('K blocked on memory tour')
    labels=q.stage.active.titles
    rooms.clear()
    const upstairs=Object.keys(q.views).filter(name=>q.views[name].floor==='M2')
    for(const name of upstairs)await shot(name)
    if(rooms.size!==Object.keys(labels).length)throw Error('M2 survey incomplete: '+[...rooms])
    // Trigger both actors in the print while the rest of the mall is
    // warm. The full playback and allocation test runs on a separate page.
    await shot('cinema')
    for(const name of ['first','repeat']){
      log.mark=name
      q.start()
      q.invoke('action')
      for(let i=0;i<240;i++)q.step(1/60)
      q.pause()
      await shot(name,{...q.save.pose})
      step(180)
    }
    const game=q.stage.active.root.userData.game
    if(!game.startChase(0))throw Error('Could not wake the M2 floorwalker')
    step(150)
    const h=game.state.hunter
    await shot('K return',{floor:'M2',x:-15.44,y:0,z:5.29,pitch:0,
      yaw:Math.atan2(-15.44-h.x,5.29-h.z)})
    const upper={views:upstairs.length,rooms:rooms.size,hunter:await actor('hunter','floorwalker')}
    return {initial,groundFloor,upper,log,compat:q.stats().compat}
  })
  const {initial,log,groundFloor,upper,compat}=data
  const footprint=mem({...log,bytes:log.peakBytes})
  assert(log.peak>initial && Object.values(log.peakBytes).every(n=>n>=0))
  assert.equal(upper.rooms,12)
  assert.equal(log.peakImages,11,'Shared maps must have one owner pool per renderer')
  const result={compat,groundFloor,upper,peakAt:log.peakAt,
    openingMiB:round(initial/1048576),peakMiB:footprint.peakMiB,
    texMiB:footprint.texMiB,bufferMiB:footprint.bufferMiB,depthMiB:footprint.depthMiB,
    peakImages:log.peakImages,decodes:log.decodes}
  report.tours.push(result)
  console.log('GL storage, tour high water mark',result)
}

async function brightness(page,scene='court'){
  return page.evaluate(async scene=>{
    const q=__v7
    await q.shot(scene,'clean')
    // Read inside the same rAF turn, before the default framebuffer is discarded.
    return new Promise(resolve=>{
      const draw=q.lens.draw
      q.lens.draw=(...a)=>{
        draw(...a)
        q.lens.draw=draw
        const gl=q.lens.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
        const data=new Uint8Array(w*h*4)
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data)
        let l=0
        for(let i=1;i<data.length;i+=4)l+=data[i]
        resolve(l/(w*h))
      }
      q.picture('clean')
    })
  },scene)
}
async function loss(page) {
  const reference=await brightness(page)
  assert(reference>10 && reference<245,'Unusable first image')
  for(let n=1;n<=2;n++) {
    await page.evaluate(()=>__v7.start())
    const before=await page.evaluate(()=>{
      const q=__v7, gl=q.lens.renderer.getContext()
      const ext=gl.getExtension('WEBGL_lose_context')
      if(!ext)throw Error('WEBGL_lose_context is unavailable')
      const snapshot=q.stats()
      gl.canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),280),{once:true})
      ext.loseContext()
      return snapshot
    })
    await page.waitForFunction(n=>winTest.restored===n && !__v7.stats().lost && document.body.dataset.mode==='paused',
      n,{timeout:30000})
    await page.evaluate(()=>__v7.start())
    await page.waitForFunction(f=>__v7.stats().frame>f+8,before.frame)
    const {after,error,log}=await page.evaluate(()=>({
      after:__v7.stats(),error:__v7.lens.renderer.getContext().getError(),log:winTest
    }))
    assert.equal(error,0)
    assert.deepEqual(after.pose,before.pose)
    assert.equal(after.programs,before.programs)
    assert.equal(after.hdr,before.hdr)
    const grey=await brightness(page)
    assert(Math.abs(grey-reference)<6,'Scene brightness changed after context loss')
    report.restores.push({n,floor:after.pose.floor,room:after.room,textures:after.textures,
      programs:after.programs,grey:round(grey),reference:round(reference),storage:mem(log)})
    console.log('restored',n,after.pose.floor,after.room,after.textures,'textures',round(grey),mem(log))
  }
  await page.evaluate(()=>__v7.start())
  for (const w of [Math.round(width*.76),width]){
    await page.setViewportSize({width:w,height:Math.round(.75*w)})
    await page.waitForTimeout(360)
    const state=await page.evaluate(()=>({size:__v7.stats().size,err:__v7.lens.renderer.getContext().getError()}))
    console.log('resized',state)
    assert.equal(state.err,0)
  }
}

async function travel(page){
  const cycles=await page.evaluate(async()=>{
    const q=__v7,{stage}=q,r=stage.registry,result=[]
    if(!r.has('B−2'))throw Error('J requires a registered B−2 ramp')
    const snap=()=>{
      const s=q.stats()
      if(!s.supported||s.hit)throw Error('Invalid crossing '+JSON.stringify(s.pose))
      return {floor:s.pose.floor,resident:s.resident,programs:s.programs,textures:s.textures,
        geometries:s.geometries,bytes:{...winTest.bytes},reads:winTest.reads,images:winTest.images,
        decodes:winTest.decodes,err:q.lens.renderer.getContext().getError()}
    }
    const settle=()=>{for(let i=0;i<96;i++)stage.stream(.08)}
    const survey=async()=>{
      settle()
      await q.shot({...q.save.pose},'tape')
      return snap()
    }
    const walk=points=>{
      if(!points)throw Error('Missing route between K, the stage and L')
      for(const [x,z] of points){
        const p=q.save.pose
        stage.move(x-p.x,z-p.z)
        if(Math.hypot(p.x-x,p.z-z)>.001)throw Error('M2 walk blocked at '+[x,z])
        stage.stream(.08)
      }
    }
    for(let n=0;n<3;n++){
      // Begin with the same cold upper floor on every lap. Warm GL
      // resources in the corridor through K are allowed to outlive J.
      await q.shot('phone','tape')
      settle()
      await q.shot({...q.views.J,x:-55.88},'tape')
      await r.load('B−2')
      stage.move(-.72,0)
      const across=snap()
      if(across.floor!=='B−2')throw Error('J blocked outbound')
      // The full ramp can see through J. Even after the eviction timeout
      // it must retain the corridor, including the view back to the mall.
      stage.move(-24.2,0)
      settle()
      await q.shot({...q.save.pose},'tape')
      if(!q.stats().visible.includes('M1'))throw Error('J long view retired')
      stage.move(24.2,0)
      stage.stream(.04)
      stage.move(.72,0)
      if(q.save.pose.floor!=='M1')throw Error('J blocked inbound')
      // Now take a real occluded route. Only move the camera to the
      // starting mark. Pass K, the food court and the light trap on foot.
      await q.shot({...q.views.K,x:-14.55,z:-7.65,y:5.8},'tape')
      stage.move(0,-.8)
      if(q.save.pose.floor!=='M2')throw Error('K blocked outbound')
      const joined=await survey()
      const path=stage.active.nav.route([-19.25,6.6],[-4,-21])
      const exit=stage.active.nav.route([-4,-21],[19.25,-6.6])
      walk(path)
      const away=await survey()
      // Cross L both ways. The first floor must be decoded again, but
      // the six common surfaces still belong to the second floor.
      walk(exit)
      await stage.prepare()
      stage.move(0,-.8)
      if(q.save.pose.floor!=='M1')throw Error('L blocked inbound')
      const east=await survey()
      stage.move(0,.8)
      if(q.save.pose.floor!=='M2')throw Error('L blocked outbound')
      walk(exit.reverse())
      const alone=await survey()
      walk(path.reverse())
      await stage.prepare()
      stage.move(0,.8)
      if(q.save.pose.floor!=='M1')throw Error('K blocked inbound')
      await q.shot('court','tape')
      const back=await survey()
      await q.shot('phone','tape')
      const west=await survey()
      result.push({across,joined,away,east,alone,back,west})
    }
    return result
  })
  report.cycles=cycles
  for(const lap of cycles){
    const {across,joined,away,east,alone,back,west}=lap
    console.log('J / K / L, live bitmaps and requested storage [MiB]',
      Object.fromEntries(Object.entries(lap).map(([k,s])=>[k,[s.images,mem(s).totalMiB]])))
    for(const [name,s] of Object.entries(lap)){
      assert.equal(s.err,0)
      assert(Object.values(s.bytes).every(n=>n>=0),'Resource retired in the wrong GL generation')
      assert.equal(s.images,imageCount(s.resident),'Incorrect surface leases at '+name)
      if(s.reads!==undefined && name!=='across')assert.equal(s.reads,11,'Reparsed an offline WebP data URL')
    }
    assert.equal(across.images,8)
    assert.equal(west.images,8)
    assert.equal(joined.images,11)
    assert.equal(east.images,11)
    assert.deepEqual(away.resident,['M2'])
    assert.deepEqual(alone.resident,['M2'])
    assert(!back.resident.includes('B−2'))
    assert.equal(joined.decodes-across.decodes,3,'K redecoded shared materials')
    assert.equal(east.decodes-away.decodes,2,'L redecoded shared materials')
    assert.equal(back.decodes-alone.decodes,2,'Returning via K redecoded shared materials')
    // The initial page may have extra buffers from the loss/resize test.
    // Every checkpoint after M1 is first evicted has a fresh allocation set.
    for(const key of ['away','east','alone','back','west']){
      const a=lap[key],b=cycles[0][key]
      for(const field of ['bytes','programs','geometries','textures'])
        assert.deepEqual(a[field],b[field],'Unstable '+field+' after '+key)
    }
  }
  // Cancel a prefetch after the bitmaps have arrived but before the new
  // floor is published. A late promise must release only its three charts.
  const cancelled=await page.evaluate(async()=>{
    const {stage}=__v7,r=stage.registry
    stage.prefetch('M2')
    const pending=r.load('M2'),start=performance.now()
    while(winTest.images<11 && performance.now()-start<15000)await new Promise(requestAnimationFrame)
    if(winTest.images!==11||r.get('M2'))throw Error('Missed incomplete upload')
    stage.stream(7)
    const late=await pending
    await new Promise(requestAnimationFrame)
    return {mounted:!!late||!!r.get('M2'),images:winTest.images,bytes:{...winTest.bytes},
      glError:__v7.lens.renderer.getContext().getError()}
  })
  report.cancelled=cancelled
  assert.equal(cancelled.mounted,false)
  assert.equal(cancelled.glError,0)
  assert.equal(cancelled.images,8)
  assert.deepEqual(cancelled.bytes,cycles.at(-1).west.bytes,'A retired prefetch retained GL storage')
  const retired=await page.evaluate(async()=>{
    __v7.dispose()
    await new Promise(requestAnimationFrame)
    return {images:winTest.images,peakImages:winTest.peakImages,bytes:winTest.bytes}
  })
  report.retired=retired
  assert.equal(retired.images,0,'Closing the game retained a decoded map')
  assert.equal(retired.peakImages,11,'Unbounded decoded map pool')
  assert(Object.values(retired.bytes).every(n=>n>=0 && n<65536),'Allocated scene data after teardown')
}

await mkdir(dirname(out),{recursive:true})
// A stopped launch must not leave a previous complete report in place.
await writeFile(out,JSON.stringify(report,null,2)+'\n')
try {
  await checkBuild()
  browser=await chromium.launch({
    channel:options.channel,
    args:['--mute-audio','--enable-webgl','--disable-background-timer-throttling',
      '--disable-renderer-backgrounding','--enable-precise-memory-info'],
  })
  report.edge=browser.version()
  console.log('Edge',browser.version(),url.href,view,frames,'frames each')
  const page=await visit()
  await bench(page,shots)
  await page.close()
  if(has('all')||has('compat')){
    const safe=await visit({compat:true})
    await bench(safe,[...new Set([...shots.slice(0,2),'foyer','cinema'])])
    await safe.close()
  }
  if(has('all')||has('memory')){
    for(const compat of has('all')?[false,true]:[has('compat')]){
      const survey=await visit({memory:true,compat})
      await explore(survey)
      await survey.close()
    }
  }
  if(has('all')||has('loss')||has('no-khr')||has('travel')){
    const p=await visit({memory:true,noKHR:has('all')||has('no-khr'),refuseHigh:true,
      fallback:url.protocol==='file:'&&(has('all')||has('travel'))})
    if(has('all')||has('loss'))await loss(p)
    if(has('all')||has('travel')){
      report.mirrors=await checkReflections(p)
      await travel(p)
    }
    await p.close()
  }
  if(has('all')||has('projection')){
    for(const compat of has('all')?[false,true]:[has('compat')]){
      const film=await visit({memory:true,scene:'cinema',compat})
      report.projections.push(await checkProjection(film))
      await film.close()
    }
  }
  if(has('all')||has('loss')){
    for(const [scene,kind] of [['court','colour'],['cinema','screen']]){
      const partial=await visit({memory:true,scene,partial:kind})
      assert(await brightness(partial,scene)>10)
      await partial.close()
      console.log('Interrupted '+kind+' upload retried once and rendered')
    }
    const blocked=await visit({blocked:true})
    assert(await brightness(blocked)>10)
    await blocked.close()
  }
  assert.deepEqual(faults,[])
  await checkBuild()
  report.complete=true
} catch(error) {
  report.error=error.message
  throw error
} finally {
  if(faults.length)console.error(faults)
  await browser?.close()
  report.finishedAt=new Date().toISOString()
  await writeFile(out,JSON.stringify(report,null,2)+'\n')
  console.log('Windows report',out)
}
