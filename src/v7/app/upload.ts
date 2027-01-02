import * as T from 'three'
import {circuitTextures,nextFrame} from './resources'

// Avoid blocking the next transfer behind pending GPU work. Yield once per
// refresh with a zero-timeout query. A driver that never signals progress
// cannot hold up a landing indefinitely.
async function drain(renderer:T.WebGLRenderer,live:()=>boolean,current:()=>boolean){
  const gl=renderer.getContext() as WebGL2RenderingContext
  const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
  if(!fence)return nextFrame()
  try{
    gl.flush()
    const end=performance.now()+180
    do{
      await nextFrame()
      if(!live())return
    }while(performance.now()<end&&gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED)
  }finally{
    // A cancelled floor still owns a fence on the current context.
    // A restored context cannot delete its predecessor’s sync objects.
    if(current())gl.deleteSync(fence)
  }
}

// One 4096-wide atlas can stall a driver for several refresh intervals.
// Allocate it once and copy rows from the decoded bitmap. The unbound source
// wrapper never receives GL storage. Keep the original for context recovery.
async function uploadCircuit(renderer:T.WebGLRenderer,t:T.Texture,live:()=>boolean,current:()=>boolean){
  const ready=t.source.dataReady
  try{
    t.source.dataReady=false
    renderer.initTexture(t)
  }finally{t.source.dataReady=ready}
  await drain(renderer,live,current)
  if(!live())return
  const image=t.image as ImageBitmap
  const src=new T.Texture(image)
  const box=new T.Box2()
  const rows=256
  try{
    for(let y=0;y<image.height&&live();y+=rows){
      box.min.set(0,y)
      box.max.set(image.width,Math.min(y+rows,image.height))
      renderer.copyTextureToTexture(src,t,box,box.min)
      await nextFrame()
    }
  }finally{src.dispose()}
}

export async function uploadTexture(renderer:T.WebGLRenderer,t:T.Texture,live:()=>boolean,current:()=>boolean){
  if(!live())return
  try{
    if(circuitTextures.has(t)){
      await uploadCircuit(renderer,t,live,current)
      return
    }
    renderer.initTexture(t)
    // Include the 8–16 MiB low-memory sheets. They still generate a mip
    // chain before visible vertex transfers can reuse upload storage.
    const image=t.image as {width:number;height:number}
    if(t instanceof T.CanvasTexture&&image.width*image.height>=2*1024*1024)await drain(renderer,live,current)
    else await nextFrame()
  }catch(e){
    if(live())throw e
  }
}
