import * as T from 'three'
import {rooms,frame} from '../shared/world'
import {mirrorPose} from './surfaces'
import {planarEdges} from './reflection-window'
import {seenWater} from './water-sight'
import type {Layer} from './layer'
import type {Game} from './game'
import type {reflectedOperator} from '../main/operator'

const hotel=frame('H+2'),r=rooms.court
const court={l:r.l+.05,r:r.right-.05,t:r.t+.05,b:r.b-.05}
const plane={n:new T.Vector3(0,1,0),h:hotel.oy+.004,zone:'H+2' as const,mirror:false}
type Visible=(l:Layer,c:T.PerspectiveCamera,cull:boolean,reflection:'court')=>void
type Person=ReturnType<typeof reflectedOperator>


// The lobby mirror and the polished stone can both be in frame through a
// door. Preserve the perfect image for the cart. A separate small image
// reprojects the rough return across the room, without stealing a frame of
// the mirror or holding a full-size target after leaving the hotel.
export function secondaryTarget(low:boolean,format:T.TextureDataType){
  const target=new T.WebGLRenderTarget(low?224:448,low?168:336,{type:format,depthBuffer:true})
  if(format===T.UnsignedByteType)target.texture.colorSpace=T.SRGBColorSpace
  return target
}
export function floorCapture(renderer:T.WebGLRenderer,low:boolean,target:T.WebGLRenderTarget,empty:T.Texture){
  const lens=new T.PerspectiveCamera(),vp=new T.Matrix4()
  const origin=new T.Vector3(),angle=new T.Quaternion()
  let last=-1,zoom=0,count=0,enabled=true,drawn=false
  function release(){last=-1}
  function capture(g:Game,cam:T.PerspectiveCamera,frustum:T.Frustum,op:Person|undefined,visible:Visible,cull:boolean,fixed:boolean,clay:boolean){
    drawn=false
    if(g.floor!=='H+2')release()
    const l=g.areas.active.get('H+2')
    if(!l)return
    const {u}=l
    u.polish.value=0;u.tFlow.value=empty
    if(!enabled||clay||g.floor!=='H+2'||!l.root.visible||g.local.y>.28||
        !(g.room==='court'||g.room==='front'||g.room==='guest'||g.room==='bridge'))return
    const {x,z}=g.local
    const d=Math.hypot(Math.max(0,court.l-x,x-court.r),Math.max(0,court.t-z,z-court.b))
    if(d>=4.4||!seenWater(g,cam.position,frustum,'court',court,0))return
    // The guard band in mirrorPose tolerates a small rotation and the
    // projection is evaluated on the stationary world-space floor. Force
    // a fresh capture on a cut, lens rack, pose comparison or load.
    const age=g.clock-last,d2=origin.distanceToSquared(cam.position)
    const turn=1-Math.abs(angle.dot(cam.quaternion)),rack=Math.abs(zoom-cam.zoom)
    // A fixed QA exposure always refreshes. A resting hand-held lens can
    // reuse the projected image until a small guard band is exhausted.
    const shifted=d2>.012**2||turn>.000012||rack>.013
    if(fixed||last<0||age<0||(shifted&&age>=(low?.091:.063))||
       d2>.118**2||turn>.00021/(cam.zoom*cam.zoom)||rack>.038){
      origin.copy(cam.position);angle.copy(cam.quaternion)
      last=g.clock;zoom=cam.zoom
      mirrorPose(cam,lens,plane,vp)
      const torch=u.torch.value
      u.localEye.value.set(...hotel.local(lens.position.x,lens.position.y,lens.position.z))
      u.torch.value=0;u.tMirror.value=empty
      planarEdges(vp,l.root.matrix,u.courtEdges.value,court)
      visible(l,lens,cull,'court')
      target.scissorTest=false
      renderer.setRenderTarget(target)
      renderer.setClearAlpha(0)
      renderer.render(l.root,lens)
      renderer.setClearAlpha(1)
      if(op)op.draw(renderer,cam,lens,g.body.operator(),g,plane)
      u.localEye.value.set(...hotel.local(cam.position.x,cam.position.y,cam.position.z))
      u.torch.value=torch
      drawn=true;count++
    }
    // H+2 has no water. Reuse the water optics sampler slot. No extra
    // samplers on ANGLE hardware even when the lift is also visible.
    u.tFlow.value=target.texture
    u.courtPV.value.copy(vp)
    u.polish.value=1-T.MathUtils.smoothstep(d,1.15,4.4)
  }
  return {capture,release,set(on:boolean){enabled=on},get draws(){return count},get pass(){return drawn}}
}
