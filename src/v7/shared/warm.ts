import type { Object3D } from 'three'
import type { Services } from './contract'
import { nextFrame } from './optics'

// Three distinguishes points, instancing and vertex colours. Compile a
// representative draw per variant, never every object in the building.
// Keep the linear target bound only during submission.
export async function warmDraws(ctx:Services,draws:Object3D[]) {
  const {renderer,camera,scene,target}=ctx
  for(const draw of draws){
    const gl=renderer.getContext()
    if(gl.isContextLost())return
    const previous=renderer.getRenderTarget()
    let linked=false
    const done=()=>{linked=true}
    try{
      renderer.setRenderTarget(target)
      void renderer.compileAsync(draw,camera,scene).then(done,done)
    }finally{renderer.setRenderTarget(previous)}
    const start=performance.now()
    do {await nextFrame()} while(!linked&&!gl.isContextLost()&&performance.now()-start<45000)
  }
}
