import * as T from 'three'
import { mirrorNear } from '../../../reflectPlane'
import { origin } from '../../shared/world'
import { byId, roomAt, rooms } from '../plan'
import { pond } from '../concourse/basin'
import { fascias, shopPane } from '../shell/marquees'
import type { Room } from '../plan'

const floor=origin.M1[1]
const wax=new Map(rooms.filter(r=>
  ['phone','foam','east','prom','northWalk'].includes(r.id)).map(r=>[r,new T.Box3(
    new T.Vector3(origin.M1[0]+r.l+.08,floor-.012,origin.M1[2]+r.t+.08),
    new T.Vector3(origin.M1[0]+r.right-.08,floor+.013,origin.M1[2]+r.b-.08),
  )]))
const x=origin.M1[0]+byId.foam.x,z=origin.M1[2]+byId.foam.z
const pool=new T.Box3(new T.Vector3(x-2.79,floor+pond.y-.01,z-2.79),
  new T.Vector3(x+2.79,floor+pond.y+.01,z+2.79))

// Each street has one coplanar shop line. Keep apertures out of the bounds:
// looking straight into an open entrance should not cost a mirror pass.
const fronts = [byId.prom,byId.northWalk].map(street=>{
  const level=street.t+shopPane, bounds:{owner:string;box:T.Box3}[]=[]
  const ids=new Set([street.id])
  for(const room of rooms){
    if(!fascias[room.id] || Math.abs(room.b-street.t)>.001)continue
    ids.add(room.id)
    const half=room.doors.find(d=>d.s==='S')!.width/2
    for(const [l,r] of [[room.l+.18,room.x-half-.06],[room.x+half+.06,room.right-.18]])
      bounds.push({owner:room.id,box:new T.Box3(
        new T.Vector3(origin.M1[0]+l,floor+.505,origin.M1[2]+level-.006),
        new T.Vector3(origin.M1[0]+r,floor+2.424,origin.M1[2]+level+.006))})
  }
  return {level,ids,bounds,street:street.id}
})

// Supply a fresh projection before replacing its near plane. The proof
// lens needs a longer far distance than the view into the ticket window.
export function mirrorEye(eye:T.PerspectiveCamera,copy:T.PerspectiveCamera,direction:T.Vector3,
    level:number,side=0) {
  eye.getWorldDirection(direction)
  copy.position.copy(eye.position)
  copy.up.set(0,-1,0).applyQuaternion(eye.quaternion)
  const axis=side?'z':'y'
  copy.position[axis]=2*level-eye.position[axis]
  direction[axis]*=-1
  copy.up[axis]*=-1
  copy.lookAt(direction.add(copy.position))
  copy.updateMatrixWorld()
  return mirrorNear(copy,0,side?0:1,side,-(side||1)*level-.009)
}

// One reflected camera, two targets. A rooflight seen in the pool needs a
// clip plane above the coping's foot. In the retail streets the second
// target instead captures the other side of the aisle in the shop glazing.
type Deck = { rooms:Room[]; glass:number }
export function reflection(renderer:T.WebGLRenderer,scene:T.Scene,hdr:boolean,mobile:boolean,upper?:Deck) {
  const upperFloor=origin.M2[1]
  const ticket=new T.Box3()
  const balcony=new Map<Room,T.Box3>()
  if(upper){
    const [u,y,v]=origin.M2
    ticket.min.set(u-6.30,y+.96,v+upper.glass-.009)
    ticket.max.set(u+.67,y+2.22,v+upper.glass+.009)
    for(const r of upper.rooms)if(['promenade','boxOffice','food','eastLink','filmExit'].includes(r.id)){
      balcony.set(r,new T.Box3(new T.Vector3(u+r.l+.08,y-.012,v+r.t+.08),
        new T.Vector3(u+r.right-.08,y+.013,v+r.b-.08)))
    }
  }
  const cameraCopy=new T.PerspectiveCamera()
  const direction=new T.Vector3(),view=new T.Frustum(),projection=new T.Matrix4()
  const mirroring={value:0}
  function plane(width:number,rate:number) {
    const surface=new T.WebGLRenderTarget(width,width*.75,{
      type:hdr?T.HalfFloatType:T.UnsignedByteType, generateMipmaps:true,
      minFilter:T.LinearMipmapLinearFilter,
    })
    const last=new T.Vector3(),rotation=new T.Quaternion()
    const enabled={value:0},vp={value:new T.Matrix4()},map:{value:T.Texture|null}={value:null}
    let stamp=-1,lastLoss=-1,lastFov=-1,lastPlane=NaN,lastSide=0
    function draw(camera:T.PerspectiveCamera,time:number,loss:number,level:number,side=0,strength=1){
      const e=camera.position
      const age=time-stamp
      const distance=e.distanceToSquared(last),turn=Math.abs(rotation.dot(camera.quaternion))
      const changed=distance>.0004 || turn<.99997
      if(stamp>=0 && level===lastPlane && side===lastSide && age>=0 &&
          camera.fov===lastFov && Math.abs(loss-lastLoss)<.045 &&
          (age<rate || (!changed && age<.16)) && distance<.085 && turn>.995){
        enabled.value=strength
        return
      }
      cameraCopy.projectionMatrix.copy(camera.projectionMatrix)
      if(!mirrorEye(camera,cameraCopy,direction,level,side))return
      const target=renderer.getRenderTarget()
      try {
        mirroring.value=1
        map.value=null
        renderer.setRenderTarget(surface)
        renderer.render(scene,cameraCopy)
        vp.value.multiplyMatrices(cameraCopy.projectionMatrix,cameraCopy.matrixWorldInverse)
        map.value=surface.texture
        enabled.value=strength
        stamp=time
        last.copy(e)
        rotation.copy(camera.quaternion)
        lastLoss=loss
        lastFov=camera.fov
        lastPlane=level
        lastSide=side
      }finally{
        mirroring.value=0
        renderer.setRenderTarget(target)
      }
    }
    function invalidate(){stamp=-1;enabled.value=0;map.value=null}
    return {enabled,vp,map,draw,invalidate,dispose:()=>surface.dispose()}
  }
  const tiles=plane(mobile?288:512,mobile?.072:.028)
  const detail=plane(384,.04)
  const wet={value:0}, glazing={value:new T.Vector2()}
  const uniforms={mirroring,polish:tiles.enabled,reflectedVP:tiles.vp,tReflection:tiles.map,
    wet,glazing,detailVP:detail.vp,tDetail:detail.map}
  function draw(camera:T.PerspectiveCamera,time:number,loss:number,clay:boolean,active=true){
    tiles.enabled.value=detail.enabled.value=wet.value=glazing.value.y=0
    const e=camera.position
    if(clay || !active)return
    if (upper) {
      if(e.y<upperFloor+.08 || e.y>upperFloor+4.5)return
      const x=e.x-origin.M2[0],z=e.z-origin.M2[2]
      const r=upper.rooms.find(q=>x>=q.l&&x<=q.right&&z>=q.t&&z<=q.b)
      const slab=r&&balcony.get(r)
      if(!slab)return
      projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
      view.setFromProjectionMatrix(projection)
      if(view.intersectsBox(slab))tiles.draw(camera,time,loss,upperFloor)
      if(!mobile && (r?.id==='boxOffice'||r?.id==='promenade') && view.intersectsBox(ticket)){
        const distance=z-upper.glass
        const fade=T.MathUtils.smoothstep(Math.abs(distance),.08,.38)*
          (1-T.MathUtils.smoothstep(Math.abs(distance),5.7,9.5))
        if(fade>0){
          detail.draw(camera,time,loss,upper.glass+origin.M2[2],Math.sign(distance),fade)
          glazing.value.set(upper.glass,detail.enabled.value)
        }
      }
      return
    }
    if(e.y<floor+.08 || e.y>floor+9.5)return
    const room=roomAt(e.x-origin.M1[0],e.z-origin.M1[2])
    const slab=room&&wax.get(room)
    if(!room||(room.id!=='foam' && e.y>floor+4.7))return
    const front=mobile?undefined:fronts.find(f=>f.ids.has(room.id))
    if(!slab&&!front)return
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    view.setFromProjectionMatrix(projection)
    if(slab && view.intersectsBox(slab))tiles.draw(camera,time,loss,floor)
    // At a distance or in low memory mode use the static room probe.
    // The water target receives no backing storage until the first close view.
    if(!mobile && room.id==='foam' && view.intersectsBox(pool)){
      const fade=1-T.MathUtils.smoothstep(Math.hypot(e.x-x,e.z-z),7,11)
      if(fade>0)detail.draw(camera,time,loss,floor+pond.y,0,fade)
      wet.value=detail.enabled.value
    } else if(front){
      const level=origin.M1[2]+front.level
      const distance=e.z-level
      const fade=T.MathUtils.smoothstep(Math.abs(distance),.08,.39)*
        (1-T.MathUtils.smoothstep(Math.abs(distance),5.6,8))
      if(fade>0 && front.bounds.some(b=>
        (front.street===room.id || b.owner===room.id) && view.intersectsBox(b.box))) {
        detail.draw(camera,time,loss,level,Math.sign(distance),fade)
        glazing.value.set(front.level,detail.enabled.value)
      }
    }
  }
  return {uniforms,draw,invalidate(){tiles.invalidate();detail.invalidate()},dispose(){tiles.dispose();detail.dispose()}}
}
