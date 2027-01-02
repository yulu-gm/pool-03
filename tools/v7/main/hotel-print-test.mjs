// From N+1, stream the F landing and inspect the actual uploaded hotel
// prints. Pass --low for the smaller sheet, --loss for context recovery,
// and V7_REFERENCE_HTML=/.../old.html for a pre-change pixel comparison.
// Platform override chooses the Windows budget only, not its driver.
import assert from 'node:assert/strict'
import {launch,local,errors} from '../browser.mjs'
import {prepareTake,reel} from '../reel.mjs'
import {modules} from '../import.mjs'
const low=process.argv.includes('--low'),loss=process.argv.includes('--loss')
const count=Number(process.argv.find(a=>a.startsWith('--rounds='))?.slice(9)??4)
assert(Number.isInteger(count)&&count>0)
const {measure,build,layout}=await modules(`
  export {measure} from './src/v7/shared/survey'
  export {build} from './src/v7/main/hotel'
  export {layout} from './src/v7/shared/print-layout'`)
const marks=new Map()
for(const {mat} of measure(build).parts)if(mat.mark)marks.set(mat.mark.key,mat.mark)
const {cells,w,h}=layout([...marks.values()],low)
const [x,y,a,b]=cells.get('H:guest-runner')
const shots=Object.fromEntries(reel(true).map(s=>[s.name,s]))
function watch({low,w,h,a,b}){
  Object.defineProperty(navigator,'platform',{get:()=>'Win32'})
  Object.defineProperty(navigator,'deviceMemory',{get:()=>low?4:8})
  const state=window.audit={times:[],paper:[],tiles:0,uploads:0,copies:0,tasks:[],handles:{}}
  const raf=()=>{state.times.push(performance.now());requestAnimationFrame(raf)}
  requestAnimationFrame(raf)
  new PerformanceObserver(list=>{
    for(const e of list.getEntries())state.tasks.push([e.startTime,e.duration])
  }).observe({type:'longtask'})
  const read=CanvasRenderingContext2D.prototype.getImageData
  CanvasRenderingContext2D.prototype.getImageData=function(...args){
    const t=performance.now(),result=read.apply(this,args)
    if(this.canvas.width===512&&this.canvas.height===408)state.paper.push(performance.now()-t)
    return result
  }
  const make=window.createImageBitmap,close=ImageBitmap.prototype.close
  const tiles=new Set()
  ImageBitmap.prototype.close=function(){tiles.delete(this);return close.call(this)}
  state.open=()=>tiles.size
  window.createImageBitmap=async function(...args){
    const bitmap=await make.apply(window,args)
    if(args[0]?.width===w&&args[0]?.height===h&&bitmap.width===1&&bitmap.height===1){
      state.tiles++;tiles.add(bitmap)
      if(state.cancel){state.cancel(args[0]);state.cancel=null}
    }
    return bitmap
  }
  const p=WebGL2RenderingContext.prototype,active=p.activeTexture,bind=p.bindTexture,storage=p.texStorage2D,load=p.texSubImage2D
  const slots=new Map()
  let unit=33984
  p.activeTexture=function(n){unit=n;return active.call(this,n)}
  p.bindTexture=function(t,item){if(t===this.TEXTURE_2D)slots.set(unit,item);return bind.call(this,t,item)}
  p.texStorage2D=function(...args){
    if(args[3]===a&&args[4]===b)state.copies++
    return storage.apply(this,args)
  }
  p.texSubImage2D=function(...args){
    const src=args.at(-1)
    if(src instanceof HTMLCanvasElement){
      if(src.width===w&&src.height===h){state.handles.sheet=slots.get(unit);state.uploads++}
      if(src.width===512&&src.height===408)state.handles.paper=slots.get(unit)
    }
    return load.apply(this,args)
  }
  document.addEventListener('webglcontextlost',()=>{slots.clear();unit=33984;state.handles={}},true)
}
// Outside timed intervals, read the runner including its four-texel bleed
// and the differentiated wallcovering. Both are premultiplied RGBA uploads.
function pixels({x,y,a,b,h}){
  const gl=document.querySelector('#screen').getContext('webgl2')
  const old=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),f=gl.createFramebuffer()
  function read(texture,l,t,width,height){
    if(!texture||!gl.isTexture(texture))throw Error('Missing uploaded hotel print')
    gl.framebufferTexture2D(gl.READ_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0)
    if(gl.checkFramebufferStatus(gl.READ_FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Unreadable print')
    const buf=new Uint8Array(width*height*4)
    gl.readPixels(l,t,width,height,gl.RGBA,gl.UNSIGNED_BYTE,buf)
    if(gl.getError()||!buf.some(v=>v))throw Error('Empty hotel print')
    if(buf.toBase64)return buf.toBase64()
    const pieces=[]
    for(let offset=0;offset<buf.length;offset+=8192)pieces.push(String.fromCharCode(...buf.subarray(offset,offset+8192)))
    return btoa(pieces.join(''))
  }
  try{
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,f)
    return [read(audit.handles.sheet,x-4,h-y-b-4,a+8,b+8),read(audit.handles.paper,0,0,512,408)]
  }finally{gl.bindFramebuffer(gl.READ_FRAMEBUFFER,old);gl.deleteFramebuffer(f)}
}
function compare(name,current,reference){
  return current.map((s,i)=>{
    const src=Buffer.from(s,'base64'),ref=Buffer.from(reference[i],'base64')
    assert.equal(src.length,ref.length)
    let sum=0,peak=0
    for(let k=0;k<src.length;k++){const d=Math.abs(src[k]-ref[k]);sum+=d;peak=Math.max(peak,d)}
    const mean=+(sum/src.length).toFixed(5)
    console.log(name,i?'wall':'runner','mean / max byte difference',mean,peak)
    return [mean,peak]
  })
}
const browser=await launch()
async function run(file,reference=false){
  const page=await browser.newPage({viewport:{width:1024,height:768},offline:true})
  const failures=errors(page)
  try{
    await page.addInitScript(watch,{w,h,a,b,low})
    await page.goto(local(file)+'?qa')
    await page.waitForFunction(()=>window.poolQA,null,{timeout:40000})
    let first,last
    for(let i=0;i<count;i++){
      const away=await page.evaluate(prepareTake,shots.pbx)
      assert(!away.active.includes('H+2'))
      await page.evaluate(()=>{audit.times=[];audit.paper=[];audit.tasks=[];audit.tiles=audit.uploads=0})
      const up=await page.evaluate(prepareTake,shots.hotelF)
      assert(up.active.includes('H+2')&&up.tag==='F')
      const data=await page.evaluate(async()=>{
        await new Promise(requestAnimationFrame)
        const {times,paper,tiles,uploads,copies,tasks}=audit
        return {tiles,open:audit.open(),uploads,copies,paperMs:paper.map(n=>+n.toFixed(2)),tasks:tasks.map(r=>r[1]),
          frames:times.length,gapMs:+Math.max(...times.slice(1).map((n,k)=>n-times[k])).toFixed(1)}
      })
      console.log(reference?'reference':'candidate',i+1,JSON.stringify(data))
      assert.equal(data.open,0)
      assert.equal(data.copies,0)
      assert.equal(data.uploads,1)
      if(!reference)assert(data.tiles>=2,'runner never split into committed batches')
      if(!i||i===count-1){
        last=await page.evaluate(pixels,{x,y,a,b,h})
        if(!first)first=last
        else if(!reference){
          for(const [mean] of compare('reload',last,first))assert(mean<.25,'print changed after re-entering F')
        }
      }
    }
    if(loss&&!reference){
      const before=await page.evaluate(()=>{
        const screen=document.querySelector('#screen'),ext=screen.getContext('webgl2').getExtension('WEBGL_lose_context')
        screen.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),160),{once:true})
        const r=poolQA.state().recoveries
        ext.loseContext()
        return r
      })
      await page.waitForFunction(n=>poolQA.state().recoveries>n&&!poolQA.state().lost,before,{timeout:26000})
      await page.evaluate(()=>poolQA.draw('clean'))
      const restored=await page.evaluate(pixels,{x,y,a,b,h})
      for(const [mean,max] of compare('restored',restored,last)){assert.equal(mean,0);assert.equal(max,0)}
    }
    if(!reference){
      // Approach the F door. Before the first batch can reach GPU upload,
      // turn back to the exchange. The aborted sheet must release its store.
      const canceled=await page.evaluate(async({near,far})=>{
        const go=q=>poolQA.place('N+1',q.slice(0,6),q[7])
        await go(far)
        const start=audit.uploads
        let timer
        const pending=new Promise((resolve,reject)=>{
          audit.cancel=resolve
          timer=setTimeout(()=>reject(Error('No F preload')),12000)
        })
        await go(near)
        const sheet=await pending
        clearTimeout(timer)
        await go(far)
        for(let i=0;i<3;i++)await new Promise(requestAnimationFrame)
        return [sheet.width,sheet.height,audit.uploads-start,audit.open()]
      },{near:shots.doorF.q,far:shots.pbx.q})
      assert.deepEqual(canceled,[0,0,0,0])
      const retry=await page.evaluate(prepareTake,shots.hotelF)
      assert(retry.active.includes('H+2')&&retry.tag==='F')
    }
    assert.deepEqual(failures,[])
    return first
  }finally{await page.close()}
}
try{
  const reference=process.env.V7_REFERENCE_HTML?await run(process.env.V7_REFERENCE_HTML,true):null
  const current=await run(process.env.V7_HTML||'dist/POOL-03-V7.html')
  if(reference)for(const [mean] of compare('before/after',current,reference))assert(mean<.25,'print differs from reference')
  console.log('PASS',low?'low':'win',w,h)
}finally{await browser.close()}
