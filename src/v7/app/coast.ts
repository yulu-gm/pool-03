import * as T from 'three'
import {frame} from '../shared/world'
import {oceanHeight} from '../main/moon/apertures'
import {seenSea} from './water-sight'
import {mirrorPose} from './surfaces'
import {scissorWindow} from './reflection-window'
import type {Game} from './game'
import type {Layer} from './layer'

const floor=frame('00')
const plane={n:new T.Vector3(0,1,0),zone:'00' as const,mirror:false,h:floor.oy+oceanHeight}
type Visibility=(l:Layer,cam:T.PerspectiveCamera,cull:boolean,reflected:boolean,active:boolean,source:undefined,window?:T.Matrix4)=>void

// The shore is static. Its wave normals are evaluated every frame, but a
// stationary operator can reuse the projection. H and 00 never sample the
// auxiliary target simultaneously, even with both lift landings resident.
export function coastCapture(renderer:T.WebGLRenderer,low:boolean,target:T.WebGLRenderTarget){
  const lens=new T.PerspectiveCamera(),vp=new T.Matrix4()
  const origin=new T.Vector3(),angle=new T.Quaternion()
  let last=-1,zoom=0,count=0,enabled=true,active=false,drawn=false,grey=false
  function release(){last=-1;active=drawn=false}
  const ray=new T.Vector4()
  let x0=1,x1=-1,y0=1,y1=-1,area=1
  function project(p:T.Vector3){
    ray.set(p.x-origin.x,origin.y-p.y,p.z-origin.z,0).applyMatrix4(vp)
    if(ray.w<.012){x0=y0=-1;x1=y1=1;return}
    const x=ray.x/ray.w,y=ray.y/ray.w
    x0=Math.min(x0,x);x1=Math.max(x1,x)
    y0=Math.min(y0,y);y1=Math.max(y1,y)
  }
  function capture(g:Game,cam:T.PerspectiveCamera,frustum:T.Frustum,visible:Visibility,fixed:boolean,clay:boolean,cull:boolean){
    drawn=false
    const l=g.areas.active.get('00')
    if(!enabled||!l?.root.visible||g.closedCar||!seenSea(g,cam.position,frustum)){
      release()
      return
    }
    active=true
    const age=g.clock-last,d2=origin.distanceToSquared(cam.position)
    const turn=1-Math.abs(angle.dot(cam.quaternion)),rack=Math.abs(zoom-cam.zoom)
    // At the nearest offshore pile this translation is less than one
    // auxiliary texel. The projection follows the ray between captures.
    const changed=d2>.015**2||turn>.000014||rack>.011
    if(fixed||last<0||age<0||grey!==clay||changed&&age>=(low?.077:.046)||
       d2>.089**2||turn>.00017/(cam.zoom*cam.zoom)||rack>.03){
      const {u}=l
      origin.copy(cam.position);angle.copy(cam.quaternion)
      last=g.clock;zoom=cam.zoom;grey=clay
      mirrorPose(cam,lens,plane,vp)
      // Crop to the union of the clipped openings. The wave slope can
      // offset a sample by 8% of the image. Another 4% covers motion
      // between cached frames. The original sampling matrix stays intact.
      x0=y0=1;x1=y1=-1
      target.scissorTest=false
      const window=cull&&seenSea(g,cam.position,frustum,project)
        ?scissorWindow(target,x0,x1,y0,y1,.12):undefined
      area=window?target.scissor.z*target.scissor.w/(target.width*target.height):1
      const torch=u.torch.value
      u.localEye.value.set(...floor.local(lens.position.x,lens.position.y,lens.position.z))
      u.torch.value=0;u.apparent.value=0
      // The reflected viewer is below the slab. Interior room windows
      // viewed from there are not valid occluders of a distant headland.
      visible(l,lens,false,true,true,undefined,window)
      renderer.setRenderTarget(target)
      renderer.setClearAlpha(0)
      renderer.render(l.root,lens)
      renderer.setClearAlpha(1)
      u.localEye.value.set(...floor.local(cam.position.x,cam.position.y,cam.position.z))
      u.torch.value=torch;u.apparent.value=1
      drawn=true;count++
    }
  }
  return {capture,release,vp,set(on:boolean){enabled=on},get active(){return active},
    get area(){return active?area:0},get draws(){return count},get pass(){return drawn},height:plane.h}
}
