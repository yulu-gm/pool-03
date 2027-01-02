import { Mesh, Points, type Material, type Group, type Object3D } from 'three'
import type { Services } from './contract'
import { linkPasses, nextFrame } from './optics'

// Give the active camera a turn. Ordinary timers can also make progress
// between slow refreshes. Boosted scheduler.yield continuations can starve
// the camera on Edge. The caller paces background texture transfers.
export function pacedPause(signal:AbortSignal|undefined,ms:number) {
  return new Promise<void>(resolve=>{
    if(signal?.aborted)return resolve()
    let frame=requestAnimationFrame(onFrame)
    const timer=setTimeout(()=>{if(!document.hidden)finish()},ms)
    function onFrame(){
      if(document.hidden)frame=requestAnimationFrame(onFrame)
      else finish()
    }
    function finish(){
      clearTimeout(timer)
      cancelAnimationFrame(frame)
      signal?.removeEventListener('abort',finish)
      resolve()
    }
    signal?.addEventListener('abort',finish,{once:true})
  })
}

// An unmounted factory must not compete with the floor the player has
// walked back to. Synchronous/offline callers use the normal frame yield.
export function buildSlices({signal}:Services,prefetch=false){
  return async()=>{
    signal?.throwIfAborted()
    if(prefetch)await pacedPause(signal,0)
    else await nextFrame()
    signal?.throwIfAborted()
  }
}

// A single foreground deadline covers the whole set, including an image
// decoder that neither resolves nor responds to an aborted fetch. Holding
// a hidden tab costs no time and needs no polling or animation frames.
export async function awaitAssets<T>(pending:Promise<T>,signal:AbortSignal|undefined,label:string) {
  let reject:(error:unknown)=>void
  const stopped=new Promise<never>((_,fail)=>{reject=fail})
  let timer:number|undefined, started:number|undefined, remaining=45000
  const cancel=()=>reject(signal?.reason)
  function account(){
    clearTimeout(timer)
    const now=performance.now()
    if(started!==undefined)remaining-=now-started
    started=document.hidden?undefined:now
    if(remaining<=0)reject(Error(label+'载入超时，请重试。'))
    else if(!document.hidden)timer=setTimeout(account,remaining)
  }
  try {
    if(signal?.aborted)cancel()
    else {
      signal?.addEventListener('abort',cancel,{once:true})
      document.addEventListener('visibilitychange',account)
      account()
    }
    return await Promise.race([stopped,pending])
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort',cancel)
    document.removeEventListener('visibilitychange',account)
  }
}

// Three distinguishes points, instancing and vertex colours. Compile a
// representative draw per variant, never every object in the building.
// Keep the linear target bound only during submission.
export async function warmDraws(ctx:Services,draws:Object3D[],prime?:(valid:()=>boolean)=>Promise<void>) {
  const {renderer,camera,scene,target,mobile}=ctx
  const device=renderer.info
  const retired=()=>renderer.info!==device || renderer.getContext().isContextLost()
  const valid=()=>!ctx.signal?.aborted && !retired()
  if(!valid())return
  const limit=!mobile && renderer.extensions.has('KHR_parallel_shader_compile') ? 2 : 1
  let submitted=0
  try {
    await linkPasses(draws.length,limit,valid,i=>{
      const previous=renderer.getRenderTarget()
      try{
        renderer.setRenderTarget(target)
        submitted=i+1
        return renderer.compileAsync(draws[i],camera,scene)
      }finally{renderer.setRenderTarget(previous)}
    },'场景')
    if(prime && valid())await prime(valid)
  } finally {
    // On device loss optics releases the mounted scene. A pending
    // landing and the projection mask are still outside that traversal.
    // Retire just this job's linked materials, including a loss while
    // its dependent draws are warming. Unload owns aborted visits.
    if(!ctx.signal?.aborted && retired()){
      const materials=new Set<Material>()
      for(const node of draws.slice(0,submitted)){
        if(!(node instanceof Mesh || node instanceof Points))continue
        let root:Object3D=node
        while(root.parent)root=root.parent
        if(root===scene)continue
        if(Array.isArray(node.material))for(const m of node.material)materials.add(m)
        else materials.add(node.material)
      }
      for(const material of materials)material.dispose()
    }
  }
}

// All mall batches are leaf meshes. Warm one real draw of each surface
// alongside the dust pass, without a second queue or a permanent proxy.
export async function warmFloor(ctx:Services,root:Group,variants:Material[],prime?:()=>Promise<void>) {
  const {renderer}=ctx, device=renderer.info
  const retired=()=>renderer.info!==device || renderer.getContext().isContextLost()
  if(ctx.signal?.aborted||retired())return
  const wanted=new Set(variants),draws:Object3D[]=[]
  root.traverse(node=>{
    if(node instanceof Points || (node instanceof Mesh && wanted.delete(node.material)))draws.push(node)
  })
  await nextFrame()
  if(!retired())await warmDraws(ctx,draws,prime)
}
