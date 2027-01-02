// Exercise the actual lens link scheduler with a virtual wall clock.
// RAF and visibility changes are independent, as on a hidden Edge tab.
import assert from 'node:assert/strict'
import { getEventListeners } from 'node:events'
import { modules } from './modules.mjs'
const {linkPasses,warmDraws,awaitAssets,buildSlices,pacedPause}=await modules(`
  export {linkPasses} from './src/v7/shared/optics.ts'
  export {warmDraws,awaitAssets,buildSlices,pacedPause} from './src/v7/shared/warm.ts'
`)
const page=globalThis.document=Object.assign(new EventTarget(),{hidden:false})
let now=0
Object.defineProperty(globalThis,'performance',{value:{now:()=>now},configurable:true})
const frames=[]
globalThis.requestAnimationFrame=callback=>{frames.push(callback);return callback}
globalThis.cancelAnimationFrame=callback=>{
  const i=frames.indexOf(callback)
  if(i!==-1)frames.splice(i,1)
}
async function tick(ms=16) {
  now+=ms
  assert.equal(frames.length,1,'expected one frame callback')
  frames.shift()(now)
  await Promise.resolve()
}
function hide(hidden) {
  page.hidden=hidden
  page.dispatchEvent(new Event('visibilitychange'))
}
function clean(){
  assert.equal(frames.length,0)
  assert.equal(getEventListeners(page,'visibilitychange').length,0,'stale lens listener')
}
const active=()=>true
const stuck=()=>new Promise(()=>{})

// The previous link finished. No deadline applies to the gap before
// the next submission, even if RAF was suspended without notification.
const starts=[]
const idle=linkPasses(2,1,active,async i=>{starts.push(i)})
await Promise.resolve()
await tick(60000)
await tick()
await idle
assert.deepEqual(starts,[0,1])
clean()

// Hide with a link in flight. Complete it in the background and keep
// the driver idle through any throttled background RAF callbacks.
for(const limit of [1,2]){
  const calls=[]
  let release
  const links=linkPasses(3,limit,active,i=>{
    calls.push(i)
    return i===0?new Promise(resolve=>release=resolve):Promise.resolve()
  })
  await tick()
  assert.equal(calls.length,limit)
  hide(true)
  await tick(75000)
  release()
  await Promise.resolve()
  await tick(60000)
  assert.equal(calls.length,limit)
  hide(false)
  for(let i=limit;i<=3;i++)await tick()
  await links
  assert.deepEqual(calls,[0,1,2])
  clean()
}

// A genuinely stalled driver still fails after 45 seconds of foreground
// time. Hiding the document must neither exhaust nor reset that budget.
const timeout=assert.rejects(linkPasses(1,1,active,stuck),/摄像机程序编译超时/)
await tick(23000)
hide(true)
now+=120000
hide(false)
await tick(21999)
await tick(2)
await timeout
clean()

// A lost device retires its whole job before trying another submission.
let current=true
const cancelled=linkPasses(2,1,()=>current,stuck)
current=false
await tick(60000)
await cancelled
clean()

// The renderer proxy survives device replacement, renderer.info does
// not. A delayed promise cannot issue the next draw on the new device.
const screen={},target={}
let bound=screen,parallel=true,jobs=[]
const renderer={
  info:{},extensions:{has:()=>parallel},getContext:()=>({isContextLost:()=>false}),
  getRenderTarget:()=>bound,setRenderTarget:t=>{bound=t},
  compileAsync(i){
    assert.equal(bound,target)
    assert.equal(i,jobs.length)
    const job=Promise.withResolvers()
    jobs.push(job)
    return job.promise
  }
}
const ctx={renderer,target}
for(const [mobile,khr,max] of [[true,true,1],[false,false,1],[false,true,2]]){
  parallel=khr
  jobs=[]
  const work=warmDraws({...ctx,mobile},[0,1,2])
  assert.equal(bound,screen,'linear target left bound while waiting')
  hide(true)
  await tick(68000)
  assert.equal(jobs.length,1,'submitted a hidden shader')
  hide(false)
  await tick()
  await tick()
  assert.equal(jobs.length,max,'wrong number of outstanding links')
  for(let i=0;i<3;i++){
    jobs[i].resolve()
    await tick()
  }
  await work
  assert.equal(bound,screen)
  clean()
}

jobs=[]
const replaced=warmDraws(ctx,[0,1])
renderer.info={}
await tick(54000)
await replaced
assert.equal(jobs.length,1)
jobs[0].resolve()
clean()

jobs=[]
const failed=assert.rejects(warmDraws(ctx,[0]),/link failed/)
jobs[0].reject(Error('link failed'))
await tick()
await failed
clean()

jobs=[]
const stalled=assert.rejects(warmDraws(ctx,[0]),/场景程序编译超时/)
await tick(45001)
await stalled
jobs[0].resolve()
clean()
// The asset deadline uses the same virtual wall time, with at most one
// live foreground timer for the whole decode group.
const startTimer=setTimeout,stopTimer=clearTimeout,timers=new Map()
let timerId=0
globalThis.setTimeout=(fn,ms)=>{
  assert.equal(timers.size,0)
  timers.set(++timerId,{fn,due:now+ms})
  return timerId
}
globalThis.clearTimeout=id=>timers.delete(id)
function advance(ms){
  now+=ms
  for(const [id,{fn,due}] of timers)if(due<=now){timers.delete(id);fn()}
}
try{
  // Only prefetch can use the time between frames. A hidden timeout or
  // a late frame cannot release a batch. Aborting clears both callbacks.
  for(const mode of ['normal','fast','slow','hidden','abort']){
    const owner=new AbortController()
    const slice=buildSlices({signal:owner.signal},mode!=='normal')
    let done=false
    const job=slice().then(()=>{done=true})
    if(mode==='normal'){
      assert.equal(timers.size,0)
      await tick(38)
    }else if(mode==='fast')await tick(6)
    else if(mode==='slow')advance(0)
    else{
      hide(true)
      advance(90000)
      await tick(1000)
      await Promise.resolve()
      assert.equal(done,false)
      assert.equal(frames.length,1)
      if(mode==='abort')owner.abort()
      hide(false)
      if(mode==='hidden')await tick()
    }
    if(mode==='abort'){
      await assert.rejects(job,{name:'AbortError'})
      await assert.rejects(slice(),{name:'AbortError'})
    }else await job
    assert.equal(done,mode!=='abort')
    assert.equal(getEventListeners(owner.signal,'abort').length,0)
    assert.equal(timers.size,0)
    clean()
  }
  for(const mode of ['timer','frame','hidden','retired']){
    const owner=new AbortController()
    let count=0
    const waiting=pacedPause(owner.signal,18).then(()=>{if(!owner.signal.aborted)count++})
    advance(17)
    await Promise.resolve()
    assert.equal(count,0,'Transfer pacing ignored')
    if(mode==='frame')await tick(.5)
    if(mode==='hidden'||mode==='retired')hide(true)
    advance(1)
    if(page.hidden){
      await tick(30000)
      assert.equal(count,0,'Hidden tab submitted a transfer')
      if(mode==='retired')owner.abort()
      hide(false)
      if(mode==='hidden')await tick()
    }
    await waiting
    assert.equal(count,mode==='retired'?0:1)
    assert.equal(getEventListeners(owner.signal,'abort').length,0)
    assert.equal(timers.size,0)
    owner.abort()
    await pacedPause(owner.signal,18)
    assert.equal(timers.size,0)
    clean()
  }
  const expired=assert.rejects(awaitAssets(stuck(),undefined,'商场贴图'),/商场贴图载入超时/)
  advance(22000)
  hide(true)
  advance(150000)
  assert.equal(timers.size,0)
  hide(false)
  advance(22999)
  assert.equal(timers.size,1)
  advance(1)
  await expired
  clean()

  const owner=new AbortController(),delayed=Promise.withResolvers()
  const retired=assert.rejects(awaitAssets(delayed.promise,owner.signal,'影楼样片'),{name:'AbortError'})
  hide(true)
  owner.abort()
  await retired
  delayed.reject(Error('late decode'))
  assert.equal(getEventListeners(owner.signal,'abort').length,0)
  clean()
  const decoded=awaitAssets(Promise.resolve('done'),undefined,'影楼样片')
  advance(150000)
  assert.equal(await decoded,'done')
  hide(false)
  assert.equal(timers.size,0)
  clean()
}finally{
  globalThis.setTimeout=startTimer
  globalThis.clearTimeout=stopTimer
}
console.log('V7 camera and scene links, asset deadlines, hidden tabs, serial/parallel resume and device retirement OK')
