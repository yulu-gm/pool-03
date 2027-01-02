import * as T from 'three'
import {hatch,landing,offset,office} from '../shared/dispatch'
import {preparePrograms} from './programs'
import type {Layer} from './layer'
import type {Game} from './game'
import {porterShadow} from '../main/porter/shadow'
import {porter} from '../main/porter'
import {reflectedOperator} from '../main/operator'
import {optics,type View} from './camera'
import {nextFrame} from './resources'
import {uploadTexture} from './upload'
import {sight,fromFloor,flightView,visibleCar} from './sight'
import {covers} from './shaft-sight'
import {returnWindow,waterPanel,poolCone} from './water-sight'
import {reflectionWindow,planarEdges} from './reflection-window'
import {floorCapture,secondaryTarget} from './stone'
import {coastCapture} from './coast'
import {walkingShadow} from './walking-shadow'
import {daylight} from './sun-shadow'
import {contacts} from './contact'
import {mirrorPose,planeFor,type ReturnPlane} from './surfaces'
import type {Block} from '../shared/kit'
import type {MainRoom} from '../shared/world'

type Screen={x:boolean;t:number;l:number;r:number;b:number;h:number}
function screens(boxes:Block[]):Screen[]{
  const result:Screen[]=[]
  for(const b of boxes){
    if(!b.id.startsWith('wall:')||b.h<1.98||Math.max(b.w,b.d)<1.2)continue
    const x=(b.w>b.d)===(Math.abs(Math.cos(b.yaw))>.707)
    const half=.5*Math.max(b.w,b.d),k=x?b.x:b.z
    result.push({x,t:x?b.z:b.x,l:k-half+.036,r:k+half-.036,b:b.y-b.h*.5,h:b.y+b.h*.5})
  }
  return result
}
// The virtual eye may sit behind a partition discarded by the oblique
// near plane (for instance, H+2's upper windows in the lobby mirror).
// A wall is a valid occluder only if the entire screen survives the clip.
// Evaluate the minimum signed distance in floor coordinates, including
// reflected/swapped axes. Conservatively skip a straddling partition.
function screensInFront(walls:Screen[],out:Screen[],m:T.Matrix4,plane:T.Plane){
  const e=m.elements,{x,y,z}=plane.normal
  const a=x*e[0]+z*e[2],b=x*e[8]+z*e[10]
  const d=plane.constant+x*e[12]+y*e[13]+z*e[14]
  out.length=0
  for(const w of walls){
    const u=w.x?a:b,v=w.x?b:a
    if(d+v*w.t+u*(u<0?w.r:w.l)+y*(y<0?w.h:w.b)>.006)out.push(w)
  }
  return out
}
function occluded(walls:Screen[],b:T.Box3,e:T.Vector3){
  for(const w of walls){
    const along=w.x,v=along?e.z:e.x,d=w.t-v
    const low=(along?b.min.z:b.min.x)-v,hi=(along?b.max.z:b.max.x)-v
    if(Math.abs(d)<.125||(d>0?low<d+.05:hi>d-.05))continue
    const near=d/(d>0?low:hi),far=d/(d>0?hi:low)
    const u=along?e.x:e.z
    const left=(along?b.min.x:b.min.z)-u,right=(along?b.max.x:b.max.z)-u
    if(u+left*(left<0?near:far)<=w.l||u+right*(right>0?near:far)>=w.r)continue
    const bottom=b.min.y-e.y,top=b.max.y-e.y
    if(e.y+bottom*(bottom<0?near:far)>=w.b&&e.y+top*(top>0?near:far)<=w.h)return true
  }
  return false
}
// Frustum planes alone can accept a large box entirely behind the eye.
// Also test the three world-axis separating planes of the four corner rays.
function clipLimit(cam:T.PerspectiveCamera,b:T.Box3){
  const te=cam.matrixWorld.elements,p=cam.projectionMatrix.elements
  for(let i=0;i<3;i++){
    const width=Math.abs(te[i]/p[0])+Math.abs(te[4+i]/p[5])+.00001
    const root=te[12+i],d=te[i]*p[8]/p[0]+te[4+i]*p[9]/p[5]-te[8+i]
    b.min.setComponent(i,d>width?root-.005:-Infinity)
    b.max.setComponent(i,d< -width?root+.005:Infinity)
  }
  return b
}
export function visibility(reference=()=>false){
  const clipped:Screen[]=[]
  const byLayer=new WeakMap<Layer,{walls:Screen[];bounds:T.Box3[];physical:T.Box3[]}>()
  const moving=new T.Box3(),limit=new T.Box3(),frustum=new T.Frustum(),vp=new T.Matrix4()
  return (l:Layer,cam:T.PerspectiveCamera,cull:boolean,reflected:boolean|MainRoom=false,active=true,source?:ReturnType<typeof sight>,window?:T.Matrix4,through?:(b:T.Box3)=>boolean,hiddenByFlight?:(b:T.Box3)=>boolean)=>{
    // A QA control must bypass *all* custom filters, including those
    // used in both paths (coarse wall shadows and fine index windows).
    // Only Three.js's native mesh bounds, material and layer tests remain.
    if(reference()){
      for(const part of l.moving)part.mesh.visible=true
      for(const m of l.meshes)m.show(true)
      return
    }
    if(!byLayer.has(l)){
      // A virtual eye has a regular pinhole projection. Using the expanded
      // water bounds here would submit the whole statue and every submerged
      // tile to a reflection that is clipped at the water line.
      const bounds=l.meshes.map(m=>m.box.clone().applyMatrix4(l.root.matrix))
      const physical=l.meshes.map((m,i)=>m.rest?m.rest.clone().applyMatrix4(l.root.matrix):bounds[i])
      byLayer.set(l,{walls:screens(l.solids),bounds,physical})
    }
    const {walls,physical,bounds}=byLayer.get(l)!
    const e=l.u.localEye.value
    vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    if(window)vp.premultiply(window)
    frustum.setFromProjectionMatrix(vp)
    clipLimit(cam,limit)
    const partitions=reflected?screensInFront(walls,clipped,l.root.matrix,frustum.planes[5]):walls
    const filter=cull?source??sight(l,frustum,reflected,limit):null
    for(const o of l.moving){
      if(!filter?.threshold&&!through&&!hiddenByFlight){o.mesh.visible=true;continue}
      moving.copy(o.mesh.geometry.boundingBox!).applyMatrix4(o.root.matrix)
      const visible=!filter?.threshold||filter.within(moving,0xffffffff)
      moving.applyMatrix4(l.root.matrix)
      o.mesh.visible=visible&&(!through||through(moving))&&!hiddenByFlight?.(moving)
    }
    let last:T.Box3|undefined,hidden=false
    let i=-1
    for(const m of l.meshes){
      ++i
      const b=m.box
      if(filter&&(active?!filter.within(b,filter.bits[i]):filter.mask&&!(filter.mask&filter.bits[i]))){m.show(false);continue}
      const world=reflected?physical[i]:bounds[i]
      if(cull&&!limit.intersectsBox(world)||!frustum.intersectsBox(world)||through&&!through(world)||hiddenByFlight?.(world)){m.show(false);continue}
      // The virtual eye can sit behind a clipped occluder. A tighter
      // wall test on a reflected subrange could erase a visible trolley.
      const screen=reflected&&m.coarse?m.coarse:b
      if(screen!==last){hidden=occluded(partitions,screen,e);last=screen}
      m.show(!hidden)
    }
  }
}
function dust(){
  const a=new Float32Array(350*3)
  let seed=2586
  for(let i=0;i<a.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;a[i]=seed/4294967296}
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(a,3))
  const u={time:{value:0},wet:{value:0},power:{value:0}}
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,
    vertexShader:`uniform float time,wet,power;
    varying float opacity;
    void main(){
      vec3 seed=position*7.;
      vec3 airflow=vec3(.014*time+.071*sin(time*.76+seed.y*6.),-time*.034,.047*cos(time*.51+seed.z*3.));
      vec3 rel=mod(seed+airflow-cameraPosition+3.5,7.)-3.5;
      vec4 eye=viewMatrix*vec4(cameraPosition+rel,1.);
      float z=length(rel);
      gl_Position=projectionMatrix*eye;
      gl_PointSize=clamp((.67+1.66*position.y+.37*wet)/max(.11,z),1.17,4.4);
      opacity=(.077+.063*wet)*power*(1.-smoothstep(.73,3.37,z))*smoothstep(.135,.5,z)*(.36+.64*position.x);
    }`,
    fragmentShader:`varying float opacity;
    void main(){vec2 p=gl_PointCoord-.5;gl_FragColor=vec4(.91,.904,.82,opacity*(1.-smoothstep(.0,.23,dot(p,p))));}`})
  const obj=new T.Points(g,m);obj.frustumCulled=false
  return {obj,u,dispose(){g.dispose();m.dispose()}}
}
export function viewSystem(renderer:T.WebGLRenderer,low:boolean,stock:Record<string,T.Texture>){
  const camera=optics(renderer,low,stock.tNoise),cam=camera.cam,visible=visibility(()=>!cull)
  const figure=porter(),air=dust(),sun=daylight(renderer,low)
  const walk=low?undefined:walkingShadow(renderer)
  const shadows=low?undefined:porterShadow(renderer,figure,stock.tNoise)
  const secondary=secondaryTarget(low,camera.base.texture.type)
  // The two P−1 basins seen through one door reuse the 00/H colour
  // target. Its existing depth attachment also drives the wave footprint.
  secondary.depthTexture=new T.DepthTexture(secondary.width,secondary.height)
  const otherEye=new T.PerspectiveCamera(),otherPV=new T.Matrix4()
  otherEye.layers.enable(3)
  const stone=floorCapture(renderer,low,secondary,stock.tNoise)
  const coast=coastCapture(renderer,low,secondary)
  const contact=contacts(renderer,camera.base,low)
  const mirror=new T.PerspectiveCamera(),refPV=new T.Matrix4()
  mirror.layers.enable(3)
  const target=new T.WebGLRenderTarget(2,2,{type:camera.base.texture.type,depthBuffer:true})
  target.texture.colorSpace=camera.base.texture.colorSpace
  // The water pass reads the same depth attachment used for testing the
  // reflected room. No second scene pass or additional target is required.
  target.depthTexture=new T.DepthTexture(2,2)
  let castShadow=true
  let reflections=0,lastPlane='',secondPlane='',passCount=0,cull=true
  const preloaded=new Set<Layer>(),mainLimit=new T.Box3(),mainFrustum=new T.Frustum(),pv=new T.Matrix4()
  // The counter glass and the H landing share one operator and one target.
  // The camera grip and coat use the same walk phase as the lens.
  const reflective=new Set<Layer>()
  let operator:ReturnType<typeof reflectedOperator>|undefined
  function detach(){
    walk?.detach();sun.detach()
    operator?.coat.material.dispose();operator?.coat.geometry.dispose()
  }
  function reflected(g:Game){
    const plane=g.closedCar?undefined:planeFor(g,cam)
    passCount=0;lastPlane=secondPlane=''
    if(!plane||Math.abs(plane.n.dot(cam.position)-plane.h)<.026)return
    const ratio=low?.34:plane.zone==='L0'?.46:plane.mirror?.76:.59
    const unit=Math.max(1,Math.floor(camera.base.width*ratio/4))
    target.setSize(unit*4,unit*3)
    if(plane.second){
      capture(g,plane.second,secondary,otherEye,otherPV)
      secondPlane=plane.second.zone+' water '+plane.second.h.toFixed(3)
    }
    capture(g,plane,target,mirror,refPV)
    lastPlane=plane.zone+(plane.mirror?' mirror':' water')+' '+plane.h.toFixed(3)
    return plane
  }
  function capture(g:Game,plane:ReturnPlane,target:T.WebGLRenderTarget,mirror:T.PerspectiveCamera,refPV:T.Matrix4){
    mirrorPose(cam,mirror,plane,refPV)
    target.scissorTest=false
    const window=!cull?undefined:plane.mirror?reflectionWindow(plane.zone,cam.position,refPV,target)
      :returnWindow(g,cam.position,mainFrustum,plane,refPV,target)
    air.obj.visible=false
    for(const [id,l] of g.areas.active){
      const {u}=l
      l.root.visible=id===plane.zone||plane.mirror&&id==='lift'
      if(!l.root.visible)continue
      u.localEye.value.set(...l.f.local(mirror.position.x,mirror.position.y,mirror.position.z))
      u.torch.value=0;u.apparent.value=0
      u.cartZ.value=id==='H+2'&&g.motion.backwards?7.835+6.314*g.motion.backwards:0
      if(plane.mirror)u.cameraFoot.value.set(g.p.x+Math.sin(g.p.yaw)*.4,g.p.y,g.p.z+Math.cos(g.p.yaw)*.4,1)
      u.tMirror.value=stock.tNoise;u.realMirror.value=0
      // At grazing angles a bent ray can cross a room boundary. Crop
      // to the sampled reflection without clipping it to an air portal.
      const anchor=id==='P−1'?plane.anchor:id==='H+2'?'front':id==='L0'?plane.mirror?'desk':'wet':undefined
      const banks=cull&&plane.anchor?poolCone(plane.anchor,plane.h,mirror.position):undefined
      visible(l,mirror,cull&&!!anchor,anchor??true,plane.mirror,undefined,window,banks)
    }
    renderer.setRenderTarget(target)
    renderer.setClearAlpha(0)
    renderer.render(g.scene,mirror)
    renderer.setClearAlpha(1)
    operator?.draw(renderer,cam,mirror,g.body.operator(),g,plane)
    air.obj.visible=true
    for(const [id,l] of g.areas.active){
      const {u}=l
      if(l.root.visible){
        u.localEye.value.set(...l.f.local(cam.position.x,cam.position.y,cam.position.z))
        u.apparent.value=1;u.torch.value=torchLevel;u.cameraFoot.value.w=u.cartZ.value=0
        if(plane.mirror){
          u.tMirror.value=target.texture;u.mirrorPV.value.copy(refPV);u.realMirror.value=id==='L0'?1-T.MathUtils.smoothstep(Math.max(Math.abs(g.local.z+.443),Math.abs(g.local.x+15.01)-1.90),2.04,2.66):1
        }
      }
      l.root.visible=!preloaded.has(l)
    }
    passCount++;reflections++
  }
  function water(g:Game,dst:T.WebGLRenderTarget,plane:ReturnType<typeof planeFor>){
    const src=camera.base
    for(const [id,l] of g.areas.active){
      if(l.mats[2]===l.mats[0])continue
      const u=l.mats[2].uniforms
      u.tClear.value=src.texture;u.tZ.value=src.depthTexture;u.tWave.value=stock.tNoise;u.tFlow.value=id==='L0'?stock.tNoise:l.u.tFlow.value
      u.invSize.value.set(1/src.width,1/src.height)
      u.lens.value.set(.5*cam.projectionMatrix.elements[0],.5*cam.projectionMatrix.elements[5])
      u.tReflection.value=plane?target.texture:stock.tNoise;u.reflectPV.value.copy(refPV)
      u.tReturnDepth.value=plane?target.depthTexture:stock.tNoise
      const panel=plane&&!plane.mirror&&plane.zone===id?waterPanel(plane):undefined
      const other=panel&&plane?.second?waterPanel(plane.second):undefined
      // The sea texture and projection slots are free in the pool wing.
      u.seaActive.value=+(id==='00'&&coast.active)
      u.tSea.value=other||u.seaActive.value?secondary.texture:stock.tNoise
      u.seaPV.value.copy(other?otherPV:coast.vp)
      u.tOtherDepth.value=other?secondary.depthTexture:stock.tNoise
      u.returnLevels.value.set(panel?.w.level??-90,other?.w.level??-90)
      u.reflective.value=+!!panel
      if(panel){
        // Keep independent shore guards and oblique inverse Z on each
        // plane. The diagonal footprint includes both bilinear texels.
        planarEdges(refPV,l.root.matrix,u.waterEdges.value,panel.w,panel.h)
        u.returnGuard.value=1.012*Math.hypot(1/target.width,1/target.height)
        const a=mirror.projectionMatrixInverse.elements
        u.returnDepth.value.set(a[3],a[7],a[11],a[15])
      }
      if(other){
        planarEdges(otherPV,l.root.matrix,u.otherEdges.value,other.w,other.h)
        u.otherGuard.value=1.012*Math.hypot(1/secondary.width,1/secondary.height)
        const a=otherEye.projectionMatrixInverse.elements
        u.otherDepth.value.set(a[3],a[7],a[11],a[15])
      }
      u.time.value=g.clock;u.ripple.value.copy(g.body.ripple)
      u.night.value=+(id==='00');u.under.value=+g.body.under;u.clay.value=+(mode==='clay')
    }
    renderer.autoClear=false;renderer.setRenderTarget(dst)
    cam.layers.set(2);renderer.render(g.scene,cam);cam.layers.set(0)
    renderer.autoClear=true
  }
  let mode:View='dv',torch=false,lighting=1,loaded=false,blinding=0,torchLevel=0
  const worldDir=new T.Vector3()
  // Keep a single lightweight owner for every compiled variant. It retains
  // neither a layer's bitmap data nor its vertex buffers across unloads.
  type Program={mat:T.ShaderMaterial;ready:Promise<unknown>}
  const warmed=new Map<string,Program>()
  const proxy=new T.PlaneGeometry()
  const gl=renderer.getContext()
  const mounted=new Set<Layer>()
  let epoch=0,suspended=false
  let jobs=new WeakMap<Layer,Promise<void>>()
  let starting:Promise<void>|undefined
  const live=(id:number)=>id===epoch&&!suspended&&!gl.isContextLost()
  function remember(l:Layer){
    mounted.add(l)
    const dispose=l.dispose
    if(l.def.id==='H+2'||l.def.id==='L0'||l.def.id==='00'||l.suns.length||l.practicalRow){
      reflective.add(l)
      operator??=reflectedOperator(low)
    }
    l.dispose=()=>{
      if(l.def.id==='L0')shadows?.detach(l)
      if(l.def.id==='00'||l.def.id==='H+2'){
        if(l.def.id==='H+2')stone.release()
        else coast.release()
        if(![...mounted].some(s=>s!==l&&(s.def.id==='H+2'||s.def.id==='00')))secondary.dispose()
      }
      if(reflective.delete(l)&&!reflective.size){detach();operator=undefined}
      mounted.delete(l);jobs.delete(l);dispose()
    }
  }
  function warm(m:T.ShaderMaterial){
    const key=[!!m.userData.staticBatch,m.vertexShader,m.fragmentShader,m.side,+m.transparent,+m.toneMapped,+m.premultipliedAlpha,m.blending,+m.alphaToCoverage,JSON.stringify(m.defines)].join('|')
    let p=warmed.get(key)
    if(!p){
      const mat=new T.ShaderMaterial({vertexShader:m.vertexShader,fragmentShader:m.fragmentShader,
        blending:m.blending,alphaToCoverage:m.alphaToCoverage,
        transparent:m.transparent,side:m.side,toneMapped:m.toneMapped,premultipliedAlpha:m.premultipliedAlpha,defines:{...m.defines}})
      renderer.setRenderTarget(camera.base)
      const grouped=m.userData.staticBatch?new T.BatchedMesh(1,4,6,mat):null
      if(grouped)grouped.addInstance(grouped.addGeometry(proxy))
      let ready:Promise<unknown>
      try{
        // The yield belongs to the first submission. A subsequent floor
        // reusing this variant does not need another empty refresh.
        ready=preparePrograms(renderer,grouped??new T.Mesh(proxy,mat),cam)
          .finally(()=>grouped?.dispose()).then(nextFrame)
      }finally{renderer.setRenderTarget(null)}
      p={mat,ready}
      warmed.set(key,p)
    }
    return p.ready
  }
  async function install(l:Layer,id:number){
    const current=()=>live(id)
    const active=()=>current()&&mounted.has(l)&&!l.signal?.aborted
    // Submit the floor shaders early and give the driver the texture
    // transfers to finish them. Without KHR, submission alone
    // cannot tell when a first uniform query will stop blocking the CPU.
    async function compile(){
      const materials=new Set<T.ShaderMaterial>()
      l.root.traverse(o=>{
        if(!(o instanceof T.Mesh))return
        if(Array.isArray(o.material))o.material.forEach(m=>materials.add(m))
        else materials.add(o.material)
      })
      if(reflective.has(l)&&operator)materials.add(operator.coat.material)
      if(l.suns.length)materials.add(sun.paint)
      if(walk&&l.practicalRow)materials.add(walk.material)
      for(const m of materials){
        if(!active())return
        await warm(m)
      }
    }
    async function transfer(){
      for(const t of l.textures){
        if(!active())return
        await uploadTexture(renderer,t,active,current)
      }
      if(l.def.id==='L0'&&active())await shadows?.warm(l,active)
    }
    await Promise.all([compile(),transfer()])
  }
  async function upload(l:Layer){
    if(!mounted.has(l))remember(l)
    while(mounted.has(l)&&!l.signal?.aborted){
      const id=epoch
      if(!live(id)||!loaded){await nextFrame();continue}
      if(!jobs.has(l))jobs.set(l,install(l,id))
      await jobs.get(l)
      if(live(id))return
    }
  }
  async function prepare(id:number){
    for(const t of Object.values(stock)){
      if(!live(id))return
      renderer.initTexture(t)
      await nextFrame()
    }
    if(!live(id))return
    await camera.warmup()
    if(!live(id))return
    await contact.warm()
    for(const o of [figure.root,air.obj]){
      if(!live(id))return
      renderer.setRenderTarget(camera.base)
      const job=preparePrograms(renderer,o,cam)
      renderer.setRenderTarget(null);await job;await nextFrame()
      if(o===figure.root&&live(id)){
        // ANGLE may still block on the first uniform query after async
        // linking. Prime the coat on a small offscreen panel, without
        // keeping actor vertices resident outside L0 on low-memory GPUs.
        const panel=new T.Mesh(proxy,figure.body.material)
        panel.position.copy(cam.position);panel.quaternion.copy(cam.quaternion);panel.translateZ(-19)
        renderer.setRenderTarget(camera.base)
        try{renderer.render(panel,cam)}finally{renderer.setRenderTarget(null)}
      }
    }
    if(live(id))loaded=true
  }
  async function init(g:Game){
    if(air.obj.parent!==g.scene)g.scene.add(air.obj,figure.root)
    while(!loaded||!live(epoch)){
      if(!live(epoch)){await nextFrame();continue}
      starting??=prepare(epoch)
      await starting
    }
  }
  const farEye=new T.PerspectiveCamera()
  const mouth=new T.Box3(new T.Vector3(...office.world(hatch.x-hatch.half,0,hatch.z-.06)),
    new T.Vector3(...office.world(hatch.x+hatch.half,hatch.head,hatch.z+.06)))
  let crossings=0,dispatchView=false
  function render(g:Game,dt:number,fixed=false,holdMeter=false){
    if(!loaded||renderer.getContext().isContextLost())return
    const f=g.event,actor=f?.porter
    renderer.info.reset()
    if(crossings!==g.crossings){
      crossings=g.crossings
      camera.translate(...offset)
    }
    g.body.orient(cam,g.clock,fixed)
    cam.getWorldDirection(worldDir)
    const natural=g.floor==='B−2'&&!g.flags.power?1.065:g.floor==='00'?1.07:g.floor==='P−1'?(g.body.under?.86-.41*T.MathUtils.smoothstep(-g.local.y,4.5,23):.965):1
    const gain=g.areas.active.get(g.floor)?.state.exposure??1
    const bed=natural*T.MathUtils.clamp(Number.isFinite(gain)?gain:1,.45,2.15)
    lighting=fixed?bed:lighting+(bed-lighting)*(1-Math.exp(-dt*1.76))
    const lamp=+(torch&&!g.event?.hidden)
    torchLevel=fixed?lamp:torchLevel+(lamp-torchLevel)*(1-Math.exp(-dt*34))
    const power=g.flags.power?Math.min(1,(g.motion.power??1)*5):0
    sun.reset()
    preloaded.clear()
    mainFrustum.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
    const peer=g.floor==='L0'?g.areas.active.get('M−1'):undefined
    dispatchView=!!peer&&g.room==='ghost'&&g.motion.dispatchSwing>0&&mainFrustum.intersectsBox(mouth)
    const origin=g.areas.active.get(g.floor)
    if(origin)origin.u.localEye.value.set(...origin.f.local(cam.position.x,cam.position.y,cam.position.z))
    clipLimit(cam,mainLimit)
    const tread=/^[A-F]$/.test(g.tag)?g.tag:''
    const shaft=g.areas.active.get('flights')
    const hidden=cull&&tread&&shaft?.screens?covers(cam.position,shaft.screens,mainFrustum):undefined
    const current=cull&&origin?sight(origin,mainFrustum,false,mainLimit,tread,hidden):undefined
    const flight=cull&&shaft?flightView(g,cam.position,mainFrustum,current,mainLimit):undefined
    const walkZone=g.tag==='H'?'lift':g.tag==='J'?'J':tread?'flights':g.floor
    walk?.reset()
    for(const [id,l] of g.areas.active){
      l.u.nearCentre.value.w=0
      if(l.suns.length){l.u.solar.value=2;l.u.tBanks.value=stock.tNoise}
      l.root.visible=l!==peer&&(!cull||fromFloor(g,mainFrustum,id,current,mainLimit))
      if(!l.root.visible){preloaded.add(l);continue}
      const {u}=l,local=l.f
      u.realMirror.value=0;u.apparent.value=1;u.drain.value=g.motion.drain??0
      u.time.value=g.clock;u.localEye.value.set(...local.local(cam.position.x,cam.position.y,cam.position.z))
      u.torchDir.value.copy(worldDir).transformDirection(u.localFromWorld.value)
      u.clay.value=+(mode==='clay');u.torch.value=torchLevel;u.underwater.value=+g.body.under
      const br:Float32Array=u.branch.value
      br.set(l.state.circuits)
      if(id==='P−1')u.gate08.value=g.motion.waterdoor??0
      if(id==='B−2'){br[0]=power;br[7]=1-.74*power}
      if(id==='L0'){
        u.actorWeight.value=0
        u.seamClosed.value=+(g.motion.ghosthall<.5)
      }
      if(id==='L0'&&f){
        for(let i=0;i<6;i++)br[i+1]=(f.power?1:.112)*f.lamps[i]
        u.failure.value=+(f.stage!=='quiet'&&f.stage!=='escaped')
        u.stain.value=f.changed;u.copier.value=f.copierDark
        u.actorWeight.value=+!!actor?.visible
        if(actor)u.actor.value.set(actor.x,actor.y,actor.z)
      }
      if(id===walkZone&&operator&&l.practicalRow)walk?.cast(g,cam,l,operator)
      if(l.def.id===g.floor&&l.suns.length&&operator&&castShadow)sun.cast(g,cam,l,operator)
      if(l.def.id===g.floor)l.hooks.render?.(l.state)
    }
    const weight=f&&!f.power?.44:1
    figure.update(actor,g.clock,weight,f?.changed??0,torchLevel,g.areas.active.get('L0'),shadows?.enabled?g:undefined)
    shadows?.cast(g,cam,mainFrustum)
    air.u.time.value=g.clock;air.u.wet.value=+g.body.under
    air.u.power.value=mode==='clay'?0:weight*(g.floor==='B−2'&&!power?.24:1)
    stone.capture(g,cam,mainFrustum,operator,visible,cull,fixed,mode==='clay')
    coast.capture(g,cam,mainFrustum,visible,fixed,mode==='clay',cull)
    const surface=reflected(g)
    if(coast.pass){passCount++;reflections++}
    if(coast.active&&!surface)lastPlane='00 water '+coast.height.toFixed(3)
    // After all reflection cameras have used the resident car, propagate
    // the F entrance cone to H once and reuse it for the visible hotel mesh.
    const hotel=g.areas.active.get('H+2'),lift=g.areas.active.get('lift')
    const hotelSight=cull&&tread==='F'&&hotel?.root.visible?
      (hotel===origin?current:sight(hotel,mainFrustum,false,mainLimit,tread,hidden)):undefined
    if(cull&&lift?.root.visible&&hotel&&(
      !g.tag&&g.floor==='N+1'&&!hotel.root.visible||
      hotelSight&&!visibleCar(hotelSight,mainFrustum,mainLimit))){
      lift.root.visible=false
      preloaded.add(lift)
    }
    // Reflect first so each layer is tested once per actual camera.
    for(const [id,l] of g.areas.active)if(l.root.visible){
      const windows=id===g.floor?current:hotelSight&&l===hotel?hotelSight:cull&&tread&&id!=='flights'?sight(l,mainFrustum,false,mainLimit,tread,hidden):undefined
      visible(l,cam,cull,false,!!tread||id===g.floor&&!g.tag,windows,undefined,id==='flights'?flight:undefined,hidden)
    }
    renderer.setRenderTarget(camera.base)
    if(dispatchView&&origin&&peer){
      // The second draw shares the original depth and HDR attachments.
      // Translate the eye only. Geometry, physics and acoustic sources
      // stay in the partner's own frame. Never invoke remote interactions.
      const u=peer.u
      farEye.copy(cam,false)
      farEye.position.set(cam.position.x+offset[0],cam.position.y+offset[1],cam.position.z+offset[2])
      farEye.updateMatrixWorld(true)
      u.localEye.value.set(...peer.f.local(farEye.position.x,farEye.position.y,farEye.position.z))
      u.time.value=g.clock;u.clay.value=+(mode==='clay');u.torch.value=torchLevel
      u.torchDir.value.copy(worldDir).transformDirection(u.localFromWorld.value)
      u.branch.value.set(peer.state.circuits)
      visible(peer,farEye,cull,false,true)
      origin.u.portal.value.set(hatch.x,hatch.z,hatch.head,-hatch.half)
      u.portal.value.set(landing.x,landing.z,hatch.head,hatch.half)
      try{
        renderer.render(g.scene,cam)
        renderer.autoClear=false;peer.root.visible=true
        renderer.render(peer.root,farEye)
      }finally{
        renderer.autoClear=true;peer.root.visible=false
        u.portal.value.w=origin.u.portal.value.w=0
      }
    }else renderer.render(g.scene,cam)
    const hasWater=[...g.areas.active.values()].some(l=>l.root.visible&&l.mats[0]!==l.mats[2]&&
      (l.def.id!=='L0'||surface?.zone==='L0'&&!surface.mirror))
    const dest=contact.draw(cam,hasWater)
    if(hasWater)water(g,dest,surface)
    blinding=f?.daze??0
    camera.draw(g.clock,dt,mode,lighting,blinding,dest,holdMeter)
  }
  function set(v:View){if(v!==mode)camera.cut();mode=v}
  function invalidate(){
    // Remove the old renderer's dispose listeners while it still owns the
    // (lost) GL context. Keep CPU geometry and decoded bitmaps for recovery.
    epoch++;loaded=false;suspended=true;starting=undefined;jobs=new WeakMap()
    for(const l of mounted){
      l.root.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()})
      for(const m of new Set(l.mats))m.dispose()
      for(const t of l.textures)t.dispose()
    }
    for(const t of Object.values(stock))t.dispose()
    for(const p of warmed.values())p.mat.dispose()
    warmed.clear();proxy.dispose()
    shadows?.detach();stone.release();coast.release();secondary.dispose();target.dispose();contact.dispose();camera.dispose();air.dispose();figure.invalidate();detach()
  }
  async function restore(g:Game){
    suspended=false
    const id=epoch
    renderer.autoClear=true;renderer.setRenderTarget(null);renderer.setClearColor(0x050606)
    cam.layers.set(0);air.obj.visible=true;camera.restore()
    for(const t of Object.values(stock))t.needsUpdate=true
    for(const l of mounted)for(const t of l.textures)t.needsUpdate=true
    await init(g)
    for(const l of mounted){
      if(!live(id))return
      await upload(l)
    }
  }
  function stats(){
    return {w:camera.base.width,h:camera.base.height,hdr:camera.hdr,samples:camera.base.samples,low,mode,torch,
      secondPlane,secondArea:secondPlane?secondary.scissorTest?secondary.scissor.z*secondary.scissor.w/(secondary.width*secondary.height):1:0,
      returnArea:lastPlane?target.scissorTest?target.scissor.z*target.scissor.w/(target.width*target.height):1:0,
      dispatchView,localCast:walk?.stats(),porterCast:shadows?.stats(),reflections,lastPlane,passCount,seaPass:coast.pass,seaActive:coast.active,seaArea:coast.area,seaDraws:coast.draws,courtDraws:stone.draws,courtPass:stone.pass,sunFrames:sun.count,solar:sun.sign,cull,culled:[...preloaded].map(l=>l.def.id),gpu:{...renderer.info.render},buffers:{...renderer.info.memory},programs:renderer.info.programs?.length}
  }
  return {camera,cam,render,set,init,upload,invalidate,restore,stats,
    polish:stone.set,coast:coast.set,
    practical(enabled:boolean){walk?.set(enabled)},
    sunlight(enabled:boolean){castShadow=enabled},
    porterShadow(enabled:boolean){shadows?.set(enabled)},
    culling(enabled:boolean){cull=enabled},
    light(){torch=!torch;return torch},get mode(){return mode},get torch(){return torch},
    dispose(){invalidate();figure.root.removeFromParent();air.obj.removeFromParent();mounted.clear();preloaded.clear()}}
}
export type ViewSystem=ReturnType<typeof viewSystem>
