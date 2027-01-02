import * as T from 'three'
import { mirrorEye } from '../lighting/reflection'
import { align, world, origin } from '../../shared/world'
import { warmDraws } from '../../shared/warm'
import { nextFrame } from '../../shared/optics'
import type { Frame, Services } from '../../shared/contract'
import { smooth } from '../gameplay/state'
import type { Gate, Take } from './show'
import { boothCentre, boothGlass, byId, film, hides, roomAt } from './plan'
import { glints } from '../lighting/glints'
import { leader, stockVertex, stockFragment } from './emulsion'

export type Company={
  actors:T.Group; ghosts:T.Group; phone:T.Group
  palms:[T.Vector3,T.Vector3]
  pose:(time:number,take:Take)=>void
}

// The photograph sits just in front of the fixed matte. Test its full
// aperture, including a sliver through an open door at maximum zoom.
const screenZ=film.centre[2]+.006
export function screenFinder(camera:T.PerspectiveCamera) {
  const [cx,cy]=film.centre, half=film.aperture/2
  const image=new T.Box3().setFromCenterAndSize(
    new T.Vector3(...world('M2',[cx,cy,screenZ])),new T.Vector3(film.aperture,film.height,0))
  const view=new T.Frustum(),projection=new T.Matrix4(),hall=byId.film
  return ()=>{
    const x=camera.position.x-origin.M2[0], z=camera.position.z-origin.M2[2]
    if(z<=screenZ)return false
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    if(!view.setFromProjectionMatrix(projection).intersectsBox(image))return false
    if(x>=hall.l && x<=hall.right)return z<=hall.b
    // All three apertures are in the side walls. Project both edges of
    // the image onto the near wall instead of cutting off the print at a
    // fixed distance into the copy store or either exit passage.
    const side=x<hall.l?'W':'E'
    for(const door of hall.doors){
      if(door.s!==side)continue
      const span=(screenZ-z)*(door.x-x)
      const a=z+span/(cx-half-x), b=z+span/(cx+half-x)
      const r=door.width/2+.02
      if(Math.max(a,b)>=door.z-r && Math.min(a,b)<=door.z+r)return true
    }
    return false
  }
}

export function screening(ctx:Services,root:T.Group,company:Company,handset:T.Group,carrier:T.Group,
    solid:T.ShaderMaterial,lamps:readonly number[]) {
  const {renderer,mobile,camera:dv}=ctx
  const ticket=new T.Scene(), ghost=new T.Scene()
  const recorded=glints(lamps,origin.M2,roomAt)
  const set=new T.Group(), actors=new T.Group()
  align(set,'M2')
  align(actors,'M2')
  ticket.add(set)
  ghost.add(actors)
  set.add(company.actors)
  actors.add(company.ghosts)
  // The same light charts and geometry are borrowed for the pair of
  // plates. The real phone stays on the desk throughout the screening.
  const mask=new T.MeshBasicMaterial({colorWrite:false})
  // Mask the opening in the glazing, including the unglazed ticket slot.
  // The raised proof and the lower handheld reel look through the same
  // glass at different angles. A fixed fade in film UVs cuts off the hands.
  const apron=new T.Shape()
  apron.moveTo(-1.11,0)
  apron.lineTo(1.11,0)
  apron.lineTo(1.11,1.056)
  apron.lineTo(.23,1.056)
  apron.lineTo(.23,1.228)
  apron.lineTo(-.23,1.228)
  apron.lineTo(-.23,1.056)
  apron.lineTo(-1.11,1.056)
  apron.closePath()
  const opening=new T.Mesh(new T.ShapeGeometry(apron),mask)
  opening.renderOrder=-2
  opening.position.set(boothCentre,0,boothGlass)
  actors.add(opening)
  // Through the reflected figure the proof still shows the brass rail
  // on the rear wall. Borrow the real shell, even with the lobby culled.
  const back=new T.Group()
  set.add(back)
  for(const node of root.children) {
    if(node.name==='upper:shell:boxOffice' && node instanceof T.Mesh && node.material===solid){
      const copy=node.clone()
      copy.visible=true
      back.add(copy)
    }
    if(!node.name.startsWith('booth2:') || node===handset)continue
    set.add(node.clone())
    // The brass grille and the back edge of the counter interrupt
    // the reflection, especially in the downward-looking bridal proof.
    const occluder=node.name==='booth2:window:1' || node.name==='booth2:base'
    if(occluder && node instanceof T.Mesh && node.material===solid) {
      const blocker=new T.Mesh(node.geometry,mask)
      blocker.renderOrder=-2
      actors.add(blocker)
    }
  }
  const still=handset.clone()
  set.add(still)
  for(const node of handset.children)company.phone.add(node.clone())
  const lens=new T.PerspectiveCamera(36,4/3,.052,8)
  lens.name='M2/print/camera'
  // The standing proof takes in the queue and the promenade behind
  // the photographer. Borrow the still's second plate for this single
  // exposure before the reflected employee is recorded onto it.
  function photographGlass(target:T.WebGLRenderTarget){
    const room=new T.Scene()
    const wing=new T.Group()
    align(wing,'M2')
    room.add(wing)
    for(const mesh of root.children){
      if(!(mesh instanceof T.Mesh)||mesh.material!==solid)continue
      if(!/^upper:(shell:(boxOffice|promenade)|queue|concession|promenade|foyer|boxOffice:marquee|services)$/.test(mesh.name))continue
      const copy=mesh.clone()
      copy.visible=true
      wing.add(copy)
    }
    const pane=origin.M2[2]+boothGlass
    const camera=new T.PerspectiveCamera(36,4/3,.052,18)
    camera.name='M2/print/glass'
    if(!mirrorEye(lens,camera,new T.Vector3(),pane,1))return
    const d=solid.uniforms
    d.mirroring.value=1
    d.tDetail.value=null
    renderer.setRenderTarget(target)
    renderer.setClearColor(0x0b0a09,1)
    renderer.render(room,camera)
    d.mirroring.value=0
    d.tDetail.value=target.texture
    d.detailVP.value=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    d.glazing.value.set(boothGlass,1)
  }
  function expose(take:Take,t:number) {
    const seconds=Math.min(5.5,t)
    // The bridal proof is shot standing, above the hand-held film
    // camera. Parallax keeps the manager's lettering off the reflected eyes.
    // Keep the contact between the fingertips and the marble visible
    // above the raised rear rim of the stainless ticket tray.
    lens.position.set(...world('M2',[-2.132-.067*seconds,take==='proof'?1.684:1.624,-1.976-.071*seconds]))
    lens.lookAt(...world('M2',[-2.694+.029*Math.sin(seconds*.937),1.398,-4.311]))
    lens.updateMatrixWorld()
    back.visible=still.visible=take==='proof'
    const place=still.visible?actors:set
    if(company.phone.parent!==place)place.add(company.phone)
    company.pose(t,take)
  }

  const leaderMap=leader()
  function plate(width:number) {
    const r=new T.WebGLRenderTarget(width,width*.75,{type:T.UnsignedByteType,
      generateMipmaps:false,depthBuffer:true})
    return r
  }
  function surface(width:number,scale:number,print:boolean) {
    const a=plate(width), b=plate(width)
    const u={
      picture:{value:leaderMap as T.Texture},reflection:{value:null as T.Texture|null},
      number:{value:-1},samplePrint:{value:+print},shutter:{value:.24},mirror:{value:0}
    }
    const mat=new T.ShaderMaterial({uniforms:u,vertexShader:stockVertex,fragmentShader:stockFragment,
      toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
    const mesh=new T.Mesh(new T.PlaneGeometry(scale,scale*.75),mat)
    root.add(mesh)
    let seen=-1,version=''
    function exposeFrame(take:Take,frame:number) {
      if(frame===seen && version===take)return
      const old=renderer.getRenderTarget()
      const clear=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha()
      // The room's glass is part of the image. Never feed it the
      // operator's own floor reflection, flashlight or emergency lights.
      const data=solid.uniforms
      const strength=data.glazing.value.y, lamp=data.flash.value, coat=data.polish.value
      const dark=data.loss.value,threat=data.threat.value.w
      const at=data.sourceAt.value,power=data.sourcePower.value
      const time=data.time.value,circuit=data.circuit.value.w,show=data.show.value.y
      const side=data.glazing.value.x,mirroring=data.mirroring.value
      const map=data.tDetail.value,view=data.detailVP.value
      try {
        expose(take,frame/24)
        // A developed frame keeps the same highlights and illumination
        // after the operator changes seats or a chase opens a contactor.
        recorded.update(lens.position)
        data.sourceAt.value=recorded.uniforms.sourceAt.value
        data.sourcePower.value=recorded.uniforms.sourcePower.value
        data.time.value=frame/24
        data.circuit.value.w=data.show.value.y=0
        data.flash.value=data.polish.value=data.glazing.value.y=0
        data.loss.value=data.threat.value.w=0
        if(take!=='proof'){
          data.fingertips.value[0].copy(company.palms[0])
          data.fingertips.value[1].copy(company.palms[1])
        }else photographGlass(b)
        renderer.setRenderTarget(a)
        renderer.setClearColor(0x383029,1)
        renderer.render(ticket,lens)
        // Detach before reusing b. Even an unlit sampler must never
        // reference the currently bound framebuffer.
        if(take==='proof'){
          data.tDetail.value=null
          data.glazing.value.y=0
        }
        if(take!=='first'){
          renderer.setRenderTarget(b)
          renderer.setClearColor(0,0)
          renderer.render(ghost,lens)
        }
      }finally{
        renderer.setClearColor(clear,alpha)
        renderer.setRenderTarget(old)
        data.flash.value=lamp
        data.polish.value=coat
        data.glazing.value.y=strength
        data.glazing.value.x=side
        data.mirroring.value=mirroring
        data.tDetail.value=map
        data.detailVP.value=view
        data.loss.value=dark
        data.threat.value.w=threat
        data.sourceAt.value=at
        data.sourcePower.value=power
        data.time.value=time
        data.circuit.value.w=circuit
        data.show.value.y=show
        for(const p of data.fingertips.value)p.setScalar(0)
      }
      seen=frame
      version=take
      u.picture.value=a.texture
      u.reflection.value=take==='first'?null:b.texture
      u.mirror.value=take==='first'?0:print?.745:.817
      u.number.value=frame
    }
    // A first draw uploads the cast's vertex/index buffers, something
    // compileAsync alone cannot do. Discard the exposure immediately.
    function prime(take:'first'|'repeat'){
      for(const target of [a,b]){
        target.scissorTest=true
        target.scissor.set(0,0,8,8)
      }
      try { exposeFrame(take,0) }
      finally {
        idle()
        a.scissorTest=b.scissorTest=false
      }
    }
    function idle(){
      seen=-1
      version=''
      u.picture.value=leaderMap
      u.number.value=-1
      u.reflection.value=null
      u.mirror.value=0
    }
    function dispose(){mat.dispose();mesh.geometry.dispose();a.dispose();b.dispose()}
    return {mesh,exposeFrame,idle,prime,u,dispose}
  }
  const screen=surface(mobile?528:768,film.aperture,false)
  screen.mesh.position.set(...film.centre)
  screen.mesh.position.z=screenZ
  screen.mesh.name='M2/film/screen'
  const print=surface(mobile?352:512,.535,true)
  print.mesh.name='M2/bride/contact'
  const tray=hides.find(h=>h.id==='proof-table')!
  carrier.add(print.mesh)
  print.mesh.position.set(0,.237,.0094)
  const inFinder=screenFinder(dv)
  const field=new T.Frustum(),projection=new T.Matrix4()
  const paper=new T.Box3()
  function seesPrint(){
    // The reader tips forward on its slide. Project its current extent
    // through either west doorway before borrowing the reflection plate.
    print.mesh.updateWorldMatrix(true,false)
    paper.setFromObject(print.mesh)
    projection.multiplyMatrices(dv.projectionMatrix,dv.matrixWorldInverse)
    if(!field.setFromProjectionMatrix(projection).intersectsBox(paper))return false
    const x=dv.position.x,z=dv.position.z
    const wall=origin.M2[0]+byId.bride.l
    if(x>=wall)return true
    const near=(wall-x)/(paper.min.x-x),far=(wall-x)/(paper.max.x-x)
    const a=paper.min.z-z,b=paper.max.z-z
    const lo=z+Math.min(a*near,a*far)-origin.M2[2]
    const hi=z+Math.max(b*near,b*far)-origin.M2[2]
    return byId.bride.doors.some(d=>lo<=d.z+d.width/2+.02&&hi>=d.z-d.width/2-.02)
  }
  const lamp=new T.Mesh(new T.CircleGeometry(.077,20),new T.MeshBasicMaterial())
  lamp.name='M2/projector/shutter'
  lamp.rotation.y=Math.PI
  root.add(lamp)

  let prepared=0
  function prime(){
    if(prepared===2||renderer.getContext().isContextLost())return
    screen.prime(prepared===0?'first':'repeat')
    prepared++
  }
  function locate(frame:Frame,gate:Gate,filmVisible:boolean) {
    const active=frame.pose.floor==='M2'&&filmVisible
    lamp.position.set(gate.lens,film.lens[1],film.lens[2]-.001)
    lamp.material.color.setRGB(1.71*gate.shutter,1.93*gate.shutter,2.37*gate.shutter)
    lamp.visible=active&&!frame.clay
    screen.mesh.visible=active&&!frame.clay
    const a=gate.sample, lift=smooth(0,.56,a)*(1-smooth(2.88,3.52,a))
    // A cam on the slide brings the negative towards the operator
    // before it tilts. It stays on the bench when they look away.
    carrier.position.set(tray.x,1.212,tray.z+.292+.168*smooth(0,.87,lift))
    carrier.rotation.x=-Math.PI*.5+1.315*smooth(.13,1,lift)
    print.mesh.visible=frame.pose.floor==='M2'&&!frame.clay&&carrier.visible
  }

  function update(frame:Frame,gate:Gate) {
    if(frame.pose.floor!=='M2'||frame.clay)return
    screen.u.shutter.value=gate.shutter
    if(gate.time<0) {
      if(screen.u.number.value>=0)screen.idle()
      // A floor loaded via K/L did not own the renderer during prepare.
      // Stage the two buffers on its first two active frames only.
      if(prepared<2)prime()
    } else if(screen.mesh.visible && inFinder()){
      prepared=2
      const number=mobile?gate.frame-gate.frame%2:gate.frame
      screen.exposeFrame(gate.take,number)
    }
    // One print exposure per visit, even if the operator walks past the
    // wardrobe many times. The window remains empty in the contact print.
    if(print.mesh.visible && print.u.number.value<0 && seesPrint())print.exposeFrame('proof',111)
  }
  async function prepare(){
    // The depth mask lives only in the offscreen scene, outside the
    // main camera's traversal on device loss. Retire old program hooks.
    mask.dispose()
    opening.geometry.dispose()
    print.idle()
    screen.idle()
    prepared=0
    // The apron and both blockers are ordinary meshes sharing one mask.
    // The first exposures belong to the same device as the three links.
    // Restoration may have completed between two suspended callbacks.
    await warmDraws(ctx,[screen.mesh,lamp,opening],async valid=>{
      if(ctx.save.pose.floor!=='M2')return
      for(let i=0;i<2;i++){
        await nextFrame()
        if(!valid())return
        prime()
      }
    })
  }
  function dispose() {
    mask.dispose()
    opening.geometry.dispose()
    print.dispose()
    screen.dispose()
    lamp.geometry.dispose()
    lamp.material.dispose()
    leaderMap.dispose()
    leaderMap.image.width=leaderMap.image.height=1
    ticket.clear()
    ghost.clear()
  }
  return {locate,update,prepare,dispose}
}
