// The C landing is in range at x=22.55. Walk there, turn back during
// measurement, or hold a decoded circuit map until the return walk is
// complete. Detect a stale upload even if the next level is never mounted.
import assert from 'node:assert/strict'
import {launch,local,errors} from '../browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
const args=process.argv.slice(2)
const low=args.includes('--low'),win=args.includes('--win'),loss=args.includes('--loss')
const source=args.find(v=>v.startsWith('--target='))?.slice(9)||'dist/POOL-03-V7.html'
const out='checks/v7/turnback'+(win?'-win':'')+(low?'-low':'')
mkdirSync(out,{recursive:true})
function tap({low,win}){
  if(win){
    Object.defineProperty(navigator,'platform',{get:()=> 'Win32'})
    Object.defineProperty(navigator,'deviceMemory',{get:()=>low?4:8})
  }
  const feed=window.handOff={records:[],blocked:false}
  const create=window.createImageBitmap
  window.createImageBitmap=async function(...args){
    const img=await create.apply(this,args)
    if(feed.watch)feed.records.push({img,w:img.width,h:img.height})
    if(feed.watch&&feed.block&&img.width===4096){
      feed.blocked=true
      await new Promise(done=>feed.go=done)
      feed.blocked=false
    }
    return img
  }
  // Let the retreat cross the prefetch boundary between fence creation
  // and the first nonblocking poll. Do not change any GL return value.
  const p=WebGL2RenderingContext.prototype,createFence=p.fenceSync,dropFence=p.deleteSync
  p.fenceSync=function(...args){
    const sync=createFence.apply(this,args)
    if(sync&&feed.started){feed.fence=sync;feed.started();feed.started=null}
    return sync
  }
  p.deleteSync=function(sync){
    if(sync===feed.fence)feed.fence=null
    return dropFence.call(this,sync)
  }
  feed.events=[];feed.samples=[]
  for(const key of ['linkProgram','texSubImage2D','texImage2D','generateMipmap']){
    const proto=WebGL2RenderingContext.prototype,fn=proto[key]
    proto[key]=function(...inArgs){
      if(key==='generateMipmap'&&feed.frame)
        feed.samples.push(this.getParameter(this.TEXTURE_BINDING_2D))
      else if(feed.trap)feed.events.push(key)
      return fn.apply(this,inArgs)
    }
  }
}
async function exercise(loss){
  const api=window.poolQA,h=window.handOff
  const wait=async n=>{for(let i=0;i<n;i++)await new Promise(requestAnimationFrame)}
  const check=(v,msg)=>{if(!v)throw Error(msg)}
  const canvas=document.getElementById('screen'),gl=canvas.getContext('webgl2')
  const q=[22,1.58,.35,25.8,1.55,.35]
  const p=await api.place('B−2',q,{l0C:1,power:1},14)
  await api.wait()
  check(!p.wanted.includes('L0')&&p.room==='pipe','Unexpected approach')
  const draw=()=>{
    // The live B−2 operator casts into one 512² mipmapped target even
    // when the adjacent floor was cancelled. Record its GL identity
    // *before* crossing the streaming boundary. No GL work is allowed
    // during the idle frames, or on any other texture.
    h.samples.length=0;h.frame=true
    const s=api.draw('clean')
    h.frame=false
    const pass=s.localCast?.views>0
    check(h.samples.length===+pass,'Unexpected mipmap pass '+JSON.stringify(s.localCast))
    if(pass)check(s.localCast.owner==='B−2'&&h.samples[0]&&gl.isTexture(h.samples[0]),'Invalid walking atlas')
    return h.samples[0]
  }
  const walk=async (key,n)=>{
    for(let i=0;i<n;i++){
      const s=await api.step(1,{forward:key},true)
      check(s.room==='pipe'&&!s.loading&&!s.lost&&s.passCount===0,'Unexpected switch')
    }
    return api.state()
  }
  const enter=async()=>{
    let s=await walk(1,30)
    check(s.wanted.includes('L0')&&!s.active.includes('L0'),'Expected a pending C load '+s.local.x)
    return s.local.x
  }
  const retreat=async()=>{
    const s=await walk(-1,47)
    check(!s.wanted.includes('L0')&&!s.active.includes('L0')&&s.local.x<22.55,'Stale desire '+s.local.x)
    return s.local.x
  }
  const list=[]
  for(const stage of ['survey','decode','reentry']){
    if(stage!=='survey')await api.place('B−2',q,{l0C:1,power:1},24)
    await api.wait()
    const walking=draw()
    h.records.length=0
    h.watch=true;h.block=stage!=='survey'
    const forward=await enter()
    if(h.block){
      const until=performance.now()+15000
      while(!h.blocked){await wait(1);check(performance.now()<until,'Circuit decode did not start')}
    }else await wait(1)
    const back=await retreat()
    const before=api.state()
    const superseded=h.records.slice()
    h.watch=false
    if(stage==='reentry'){
      const s=await walk(1,51)
      check(s.wanted.includes('L0')&&!s.active.includes('L0'),'New request not queued')
      h.block=false
      h.go()
      const current=await api.wait()
      check(current.active.includes('L0'),'Lost immediate reversal')
      api.draw('clean')
    }else{
      h.trap=true
      if(h.blocked){h.block=false;h.go()}
      await wait(62)
      check(draw()===walking,'Post-cancellation mipmap used another GL texture')
      h.trap=false
    }
    const after=api.state()
    const record={stage,forward,back,activeMipmaps:+!!walking,decodes:superseded.length,
      open:superseded.filter(r=>r.img.width).length,stale:h.events.slice(),programs:[before.programs,after.programs],
      textures:[before.buffers.textures,after.buffers.textures]}
    list.push(record)
    check(record.open===0&&record.stale.length===0,JSON.stringify(record))
    if(stage!=='reentry')check(before.programs===after.programs&&before.buffers.textures===after.buffers.textures,JSON.stringify(record))
  }
  if(loss){
    // A completed second request must remain restorable after the first
    // generation has unwound, including re-upload of its light fields.
    const baseline=api.draw('clean'),ext=gl.getExtension('WEBGL_lose_context')
    const limit=performance.now()+18000
    canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),100),{once:true})
    ext.loseContext()
    while(api.state().recoveries===baseline.recoveries||api.state().lost){
      await wait(1)
      check(performance.now()<limit,'Context recovery timed out')
    }
    const s=api.draw('clean')
    check(s.active.includes('L0')&&s.room==='pipe'&&s.local.x===baseline.local.x,'Lost scene on restore')
    list.push({stage:'restore',recoveries:s.recoveries})
  }
  await api.place('B−2',q,{l0C:1,power:1},14)
  await api.wait()
  const opening=new Promise(resolve=>h.started=resolve)
  const forward=await enter()
  let timeout
  try{
    await Promise.race([opening,new Promise((_,reject)=>timeout=setTimeout(()=>reject(Error('No upload fence')),15000))])
  }finally{clearTimeout(timeout)}
  check(h.fence,'Missed pending fence')
  const back=await retreat()
  await wait(3)
  check(!h.fence,'Cancelled upload retained a live GPU fence')
  list.push({stage:'fence',forward,back})
  return list
}
const b=await launch()
try{
  const page=await b.newPage({offline:true,viewport:{width:800,height:600}})
  const err=errors(page)
  await page.addInitScript(tap,{low,win})
  await page.goto(local(source)+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA,null,{timeout:26000})
  const log=await page.evaluate(exercise,loss)
  assert.deepEqual(err,[])
  writeFileSync(out+'/report.json',JSON.stringify(log,null,2))
  console.table(log)
}finally{await b.close()}
