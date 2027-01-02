import type * as T from 'three'

// A WebGL restore may reuse the rendering context object. Keep the pending
// work with the renderer's *current* property table, never a GL handle.
type Table=T.WebGLRenderer['properties']
type Pending={currentProgram?:{isReady():boolean}}
type Resume=()=>void
type Driver={paused?:Promise<void>,release?:Resume,serial:boolean,slow:(resume:Resume)=>void}
const active=new WeakMap<T.WebGLRenderer,Driver>()
export function watchPrograms(renderer:T.WebGLRenderer,slow:Driver['slow']){
  const driver:Driver={slow,serial:false}
  active.set(renderer,driver)
  return ()=>{
    // Dispose the old GPU generation before releasing its callers. They
    // will test their own epoch before submitting more work.
    driver.release?.()
    driver.release=undefined
    driver.paused=undefined
  }
}
const frame=()=>new Promise<void>(done=>requestAnimationFrame(()=>done()))
async function stalled(state:Driver){
  if(!state.paused){
    state.paused=new Promise<void>(resolve=>{state.release=resolve})
    state.slow(()=>{
      if(!state.paused)return
      state.serial=true
      state.release?.()
      state.release=undefined
      state.paused=undefined
    })
  }
  await state.paused
}
const maxWait=45000
export async function preparePrograms(renderer:T.WebGLRenderer,object:T.Object3D,camera:T.Camera){
  const gl=renderer.getContext(),table:Table=renderer.properties
  if(gl.isContextLost())return
  // compile() captures the *current* target. Restore it at the call site,
  // before awaiting anything. r188 compileAsync uses the same material set
  // but its 10 ms timer has no cancellation or maximum duration.
  const materials=renderer.compile(object,camera)
  const state=active.get(renderer)
  if(!renderer.extensions.has('KHR_parallel_shader_compile')||state?.serial){
    await frame()
    return
  }
  let elapsed=0,last=performance.now()
  for(;;){
    if(gl.isContextLost()||renderer.properties!==table)return
    if(state?.paused){await state.paused;return}
    if(state?.serial){await frame();return}
    const now=performance.now()
    // A hidden tab or suspended laptop must not count as a stalled driver.
    if(!document.hidden)elapsed+=Math.min(250,now-last)
    last=now
    for(const m of materials){
      const program=(table.get(m) as Pending).currentProgram
      if(!program||program.isReady()){
        materials.delete(m)
        elapsed=0
      }
    }
    if(!materials.size)return
    if(elapsed>=maxWait){
      if(state)await stalled(state)
      await frame()
      return
    }
    await new Promise<void>(done=>setTimeout(done,10))
  }
}
