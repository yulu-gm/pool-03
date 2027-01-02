import * as T from 'three'
import { screenVert, reduceFrag, filmFrag } from '../../post'
import { autoControl, columnFrag } from '../../camcorder'
import { decodeDV } from '../../dv'
import { dropout } from '../../transport'
import { gypsum } from './gypsum'

export type View = 'tape' | 'clean' | 'clay'
export const nextFrame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
const uniform = <V>(value: V) => ({ value })

// RAF can stop for minutes when a tab is hidden. Only charge time to
// outstanding links while the document is visible, including the case
// where the driver reports completion while the tab is still hidden.
export async function linkPasses(count:number, limit:1|2, valid:()=>boolean, link:(i:number)=>Promise<unknown>, label='摄像机') {
  const timeout=45000
  let submitted=0, pending=0, remaining=timeout
  let failure:{cause:unknown}|undefined
  let last=document.hidden ? undefined : performance.now()
  function account() {
    const now=performance.now()
    if (last!==undefined && pending) remaining-=now-last
    last=document.hidden ? undefined : now
  }
  function done() {
    account()
    pending--
    remaining=timeout
  }
  document.addEventListener('visibilitychange',account)
  try {
    while (submitted<count || pending || failure) {
      if (!valid()) return
      if (failure) throw failure.cause
      account()
      if (pending && remaining<0) throw Error(label+'程序编译超时，请用低显存模式重试。')
      if (!document.hidden && pending<limit && submitted<count) {
        pending++
        void link(submitted++).then(done,cause=>{ failure??={cause}; done() })
      }
      await nextFrame()
    }
  } finally {
    document.removeEventListener('visibilitychange',account)
  }
}

// Short range contact only. Irradiance, sun visibility and shadow colour
// come from the architectural bake, not from screen-space darkening.
const contact = /* glsl */ `
varying vec2 st;
uniform sampler2D tDepth;
uniform vec2 size, lens, clipZ;
vec3 ray;
float origin, z;
// Reconstruct the difference in the centre pixel's frame. Subtracting
// nearby positions several metres from the lens loses significant bits
// in the normal, which the 8-bit compatibility path can make visible.
vec3 offsetAt(ivec2 pixel,ivec2 centre) {
  // Projected depth is affine in 1/Z. For neighbour depth D,
  // ratio = 1 - z/D and the ray separation is exactly delta.
  float disparity=texelFetch(tDepth,pixel,0).r-origin;
  float ratio=disparity*z*((clipZ.y-clipZ.x)/(clipZ.x*clipZ.y));
  vec2 delta=vec2(pixel-centre)*(2.*lens/size);
  return (vec3(delta,0.)+ratio*ray)*(z/(1.-ratio));
}
void main(){
  // The half-size pass always reads odd-numbered source texels. The
  // last row and column need inward gradients, since clamping to the
  // centre there would pick a zero vector as the shallower gradient.
  ivec2 c=ivec2(gl_FragCoord.xy*2.), hi=ivec2(size)-1;
  origin=texelFetch(tDepth,c,0).r;
  z=clipZ.x*clipZ.y/(clipZ.x+(1.-origin)*(clipZ.y-clipZ.x));
  if(z>28.) { gl_FragColor=vec4(1.,z/96.,0.,1.);return; }
  ray=vec3(((vec2(c)+.5)/size*2.-1.)*lens,-1.);
  vec3 l=-offsetAt(c-ivec2(1,0),c), r=offsetAt(min(c+ivec2(1,0),hi),c);
  vec3 b=-offsetAt(c-ivec2(0,1),c), t=offsetAt(min(c+ivec2(0,1),hi),c);
  vec3 dx=c.x==hi.x || abs(l.z)<abs(r.z) ? l : r;
  vec3 dy=c.y==hi.y || abs(b.z)<abs(t.z) ? b : t;
  vec3 normal=normalize(cross(dx,dy)+vec3(0.,0.,1.e-10));
  float radius=clamp(.115+.036*z,.12,.39);
  float phase=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec2 spin=vec2(cos(phase),sin(phase));
  float sum=0.;
  for(int i=0;i<14;i++){
    float f=(float(i)+.8)/14.;
    vec2 q=st+spin*radius*(.22+.78*f)*f/(lens*max(.12,z)*2.);
    vec3 a=offsetAt(clamp(ivec2(floor(q*size+.5)),ivec2(0),hi),c);
    float span=length(a);
    sum+=max(.0,dot(a,normal)/max(.0001,span)-.11)*(1.-smoothstep(radius*.06,radius,span));
    spin=mat2(-.737369,.67549,-.67549,-.737369)*spin;
  }
  gl_FragColor=vec4(clamp(1.-sum*.222,.41,1.),z/96.,0.,1.);
}`
const combine = /* glsl */ `
varying vec2 st;
uniform sampler2D base, ambient, tDepth;
uniform vec2 size, clipZ;
void main(){
  float z=clipZ.x*clipZ.y/(clipZ.x+(1.-texture2D(tDepth,st).r)*(clipZ.y-clipZ.x));
  vec2 c=vec2(0.);
  for(int i=0;i<5;i++){
    vec2 shift=i==0?vec2(0.):vec2(i<3?1.:-1.,i==1||i==3?-1.:1.)*1.23;
    vec2 tap=texture2D(ambient,st+shift/size).rg;
    float w=(i==0?1.9:1.)/(1.+abs(tap.y*96.-z)*22.);
    c+=vec2(tap.x,1.)*w;
  }
  gl_FragColor=vec4(texture2D(base,st).rgb*(c.x+.04)/(c.y+.04),1.);
}`
// In the clean view the full-size sensor is tone mapped by filmFrag. A
// short edge-directed resolve avoids Windows HDR multisampling allocations.
const resolve = /* glsl */ `
varying vec2 st;
uniform vec2 size;
uniform sampler2D source;
float y(vec3 c){return dot(c,vec3(.26,.63,.11));}
void main(){
  vec2 px=1./size;
  vec3 c=texture2D(source,st).rgb;
  float a=y(texture2D(source,st+px*vec2(-1.,-1.)).rgb);
  float b=y(texture2D(source,st+px*vec2(1.,-1.)).rgb);
  float d=y(texture2D(source,st+px*vec2(-1.,1.)).rgb);
  float e=y(texture2D(source,st+px).rgb);
  float low=min(y(c),min(min(a,b),min(d,e))),hi=max(y(c),max(max(a,b),max(d,e)));
  vec2 v=vec2(a+b-d-e,b+e-a-d);
  float norm=min(abs(v.x),abs(v.y))+max((a+b+d+e)*.028,.012);
  vec2 u=clamp(v/norm,vec2(-6.),vec2(6.))*px;
  vec3 p=.5*(texture2D(source,st-u/6.).rgb+texture2D(source,st+u/6.).rgb);
  vec3 q=p*.5+.25*(texture2D(source,st-u*.5).rgb+texture2D(source,st+u*.5).rgb);
  vec3 aa=(y(q)<low||y(q)>hi)?p:q;
  gl_FragColor=vec4(mix(c,aa,.78*smoothstep(.045,.207,hi-low)),1.);
}`

export function optics(canvas: HTMLCanvasElement, compatible: boolean, initial: View) {
  const config:WebGLContextAttributes={antialias:false,depth:false,stencil:false,alpha:false}
  const gl = canvas.getContext('webgl2', {
    ...config, powerPreference: compatible?'default':'high-performance'
  }) || canvas.getContext('webgl2',config)
  if (!gl) throw Error('无法启动 WebGL 2，请启用浏览器硬件加速。')
  function device(){
    const r = new T.WebGLRenderer({canvas, context:gl!, antialias:false, alpha:false})
    // Three reports a failed link on first use. A completed parallel
    // compile alone does not guarantee a usable viewfinder. Keep context
    // loss on its own recovery path and don't poll the driver per frame.
    r.debug.onShaderError=(context,program,vertex,fragment)=>{
      if(context.isContextLost())return
      const details=[context.getProgramInfoLog(program),context.getShaderInfoLog(vertex),
        context.getShaderInfoLog(fragment)].filter(Boolean).join('\n')
      // Throwing here skips Three's normal shader cleanup.
      context.deleteShader(vertex)
      context.deleteShader(fragment)
      throw Error('显卡无法完成着色器编译，请重试。',{cause:details})
    }
    r.setClearColor(0x090a0a)
    r.info.autoReset = false
    return r
  }
  // As in V6.3, discard Three's GL object and disposal tables before
  // reusing textures and targets in a restored context. In particular a
  // subsequent resize must not delete the old generation's renderbuffers.
  let active=device()
  const renderer=new Proxy({} as T.WebGLRenderer,{
    get:(_,key)=>Reflect.get(active,key),
    set:(_,key,value)=>Reflect.set(active,key,value),
  })
  const mobile = compatible || matchMedia('(pointer: coarse)').matches
  const hdr = !compatible && renderer.extensions.has('EXT_color_buffer_float')
  const camera = new T.PerspectiveCamera(65,4/3,.035,96)
  camera.rotation.order = 'YXZ'
  const scene = new T.Scene()
  const {field, prepare:prepareField} = gypsum(nextFrame)
  const targets: T.WebGLRenderTarget[] = []
  function target(type: T.TextureDataType = hdr ? T.HalfFloatType : T.UnsignedByteType, depth = false) {
    const rt = new T.WebGLRenderTarget(2,2,{type,depthBuffer:depth})
    if (depth) rt.depthTexture = new T.DepthTexture(2,2)
    targets.push(rt)
    return rt
  }
  const base = target(undefined,true), air = target(), combined = target()
  const blur = Array.from({length:5},()=>target())
  const sensor = [target(T.UnsignedByteType), target(T.UnsignedByteType)]
  const column = target(T.UnsignedByteType)
  const meterState = [0,1].map(()=>{
    const rt = target(hdr ? T.FloatType : T.UnsignedByteType)
    rt.texture.minFilter = rt.texture.magFilter = T.NearestFilter
    rt.setSize(4, hdr ? 1 : 2)
    return rt
  })
  const size = uniform(new T.Vector2()), time = uniform(0), video = uniform(2)
  const clipZ = uniform(new T.Vector2(camera.near,camera.far)), tDepth = uniform(base.depthTexture)
  const scaleEV = uniform(hdr ? 1 : 5.6), lens = uniform(new T.Vector2())
  function shader(fragmentShader: string, uniforms: Record<string,T.IUniform>){
    return new T.ShaderMaterial({ uniforms, vertexShader:screenVert, fragmentShader,
      depthTest:false,depthWrite:false,toneMapped:false })
  }
  const ao = shader(contact, {size,tDepth,lens,clipZ})
  const mix = shader(combine, {size,tDepth,clipZ,base:uniform(base.texture),ambient:uniform(air.texture)})
  const down = shader(reduceFrag, {source:uniform(null),pitch:uniform(new T.Vector2())})
  // All meter inputs have exactly one mip. ANGLE can't take implicit
  // derivatives inside an exposure-dependent focus gate (D3D11 X3595).
  const measure='vec4 readMeter(sampler2D t,vec2 p){return textureLod(t,p,0.);}\n'+
    autoControl.replaceAll('texture2D(','readMeter(')
  const meter = shader(measure, {source:uniform(blur[4].texture),detail:uniform(blur[0].texture),
    scaleEV,video,clipZ,tDepth,zoomPower:uniform(1),resetMeter:uniform(1),history:uniform(null),dt:uniform(0)})
  const film = shader(filmFrag, {
    droplets:uniform(Array.from({length:5},()=>new T.Vector4(.5,.5,0,-20))),condensate:uniform(new T.Vector2()),
    tColumn:uniform(column.texture),scaleEV,splash:uniform(0),source:uniform(combined.texture),
    oldFromNew:uniform(new T.Matrix4()),shutter:uniform(0),tDepth,tAuto:uniform(null),
    blur0:uniform(blur[0].texture),blur1:uniform(blur[1].texture),blur2:uniform(blur[2].texture),
    blur3:uniform(blur[3].texture),blur4:uniform(blur[4].texture),grade:uniform(1),
    roomResponse:uniform(new T.Vector3()),lensFactor:uniform(0),clipZ,pitch:uniform(new T.Vector2()),
    time,tField:uniform(field),video,clay:uniform(0),quality:uniform(mobile ? 0 : 1),exposure:uniform(1.04),
  })
  const spill = shader(columnFrag,{source:uniform(blur[0].texture),tAuto:uniform(null),lensShift:uniform(0)})
  const decode = shader(decodeDV,{sensor:uniform(null),otherField:uniform(null),tAuto:uniform(null),size,
    time,previous:uniform(0),period:uniform(0),mode:video,conceal:uniform(new T.Vector4(0,0,-1,0))})
  const clean = shader(resolve,{size,source:uniform(null)})
  const quad = new T.Mesh(new T.PlaneGeometry(2,2),down)
  quad.frustumCulled = false
  const screen = new T.OrthographicCamera(-1,1,1,-1,0,2)
  const passes = [ao,mix,down,meter,film,spill,decode,clean]
  function release() {
    // Three r188 tracks geometry and textures in renderer.dispose(), but
    // WebGLObjects keeps per-instance buffers behind mesh dispose listeners.
    // Retire those listeners in the old generation, including hidden floors.
    const materials=new Set<T.Material>(passes)
    scene.traverse(node=>{
      if (node instanceof T.InstancedMesh) node.dispatchEvent({type:'dispose'})
      const material=(node as T.Mesh).material
      if (Array.isArray(material)) for (const m of material) materials.add(m)
      else if (material) materials.add(material)
    })
    // Clear program listeners without discarding CPU textures or mesh data.
    for (const m of materials) m.dispose()
    active.dispose()
  }
  const restore=()=>{active=device()}
  canvas.addEventListener('webglcontextlost',release)
  canvas.addEventListener('webglcontextrestored',restore)
  const current = new T.Matrix4(), previous = new T.Matrix4(), inv = new T.Matrix4()
  const response = new T.Vector3()
  let ready = false, mode = initial, ping = 0, factor = 1, disposed = false

  function setMode(view: View) {
    video.value = view === 'tape' ? 2 : 0
    film.uniforms.clay.value = +(view === 'clay')
    mode = view
    ready = false
  }
  function resize(scale = factor) {
    factor = scale
    const box = canvas.getBoundingClientRect()
    const budget = compatible ? 785000 : mobile ? 1100000 : 2764800
    const dpr = Math.min(2, devicePixelRatio || 1)
    const unit = Math.max(1,Math.floor(Math.min(box.width * dpr / 8,Math.sqrt(budget/48)) * scale))
    const w = unit*8, h = unit*6
    if (size.value.x === w && size.value.y === h) return
    renderer.setSize(w,h,false)
    size.value.set(w,h)
    for (const rt of [base,combined,...sensor]) rt.setSize(w,h)
    air.setSize(w/2,h/2)
    column.setSize(Math.min(w,960),1)
    blur.forEach((rt,i)=>rt.setSize(Math.max(1,w>>(i+1)),Math.max(1,h>>(i+1))))
    film.uniforms.pitch.value.set(1/w,1/h)
    tDepth.value = base.depthTexture
    ready = false
  }
  function pass(m: T.ShaderMaterial, rt: T.WebGLRenderTarget | null) {
    quad.material = m
    renderer.setRenderTarget(rt)
    renderer.render(quad,screen)
  }
  function compilePasses(device:T.WebGLRenderer) {
    // Submit at most one program per frame. Allow the driver to overlap a
    // second link only when it can report readiness without a GL stall.
    const limit=!mobile && device.extensions.has('KHR_parallel_shader_compile') ? 2 : 1
    const valid=()=>!disposed && active===device && !device.getContext().isContextLost()
    return linkPasses(passes.length,limit,valid,i=>{
      const m=passes[i]
      quad.material=m
      device.setRenderTarget(m===decode || m===clean ? null : meterState[0])
      try { return device.compileAsync(quad,screen) }
      finally { device.setRenderTarget(null) }
    })
  }
  async function prepare() {
    // Generate one scanline group at a time while ANGLE links the lenses.
    // Upload before the first scene draw and again after a device reset.
    const device=active
    await Promise.all([prepareField(),compilePasses(device)])
    if (!disposed && active===device && !device.getContext().isContextLost()) device.initTexture(field)
  }
  function draw(now: number, dt: number, outside: number) {
    time.value = now
    camera.updateMatrixWorld()
    current.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    film.uniforms.oldFromNew.value.multiplyMatrices(previous,inv.copy(current).invert())
    previous.copy(current)
    const continuous = ready && dt > .0001 && dt < .098
    film.uniforms.shutter.value = continuous && video.value ? Math.min(1.45,.0167 / dt) : 0
    const proj = camera.projectionMatrix.elements
    lens.value.set(1/proj[0],1/proj[5])
    meter.uniforms.zoomPower.value = Math.max(1,proj[5]/1.53986)
    film.uniforms.lensFactor.value = .000242*size.value.y*proj[5]*proj[5]
    spill.uniforms.lensShift.value = .006*T.MathUtils.smoothstep(film.uniforms.lensFactor.value,.46,2.94)
    response.set(.007*outside,.014*outside,.019*outside)
    film.uniforms.roomResponse.value.lerp(response,ready ? 1-Math.exp(-2.27*dt) : 1)
    renderer.setRenderTarget(base)
    renderer.render(scene,camera)
    pass(ao,air)
    pass(mix,combined)
    let from = combined
    for (const rt of blur) {
      down.uniforms.source.value = from.texture
      down.uniforms.pitch.value.set(1/from.width,1/from.height)
      pass(down,rt)
      from = rt
    }
    meter.uniforms.history.value = meterState[ping].texture
    meter.uniforms.dt.value = dt
    meter.uniforms.resetMeter.value = +!ready
    ping = 1-ping
    pass(meter,meterState[ping])
    const state = meterState[ping].texture
    film.uniforms.tAuto.value = state
    if (video.value) {
      spill.uniforms.tAuto.value = state
      pass(spill,column)
    }
    pass(film,sensor[ping])
    if (video.value) {
      const damage = continuous ? dropout(now) : null
      decode.uniforms.conceal.value.set(damage?.x ?? 0,damage?.y ?? 0,damage?.age ?? -1,damage?.seed ?? 0)
      decode.uniforms.sensor.value = sensor[ping].texture
      decode.uniforms.otherField.value = sensor[1-ping].texture
      decode.uniforms.tAuto.value = state
      decode.uniforms.previous.value = +continuous
      decode.uniforms.period.value = Math.max(.001,dt)
      pass(decode,null)
    } else {
      clean.uniforms.source.value = sensor[ping].texture
      pass(clean,null)
    }
    ready = true
  }
  function dispose() {
    if (disposed) return
    disposed=true
    canvas.removeEventListener('webglcontextlost',release)
    canvas.removeEventListener('webglcontextrestored',restore)
    for (const rt of targets) rt.dispose()
    for (const m of passes) m.dispose()
    quad.geometry.dispose()
    field.dispose()
    renderer.dispose()
  }
  setMode(initial)
  resize()
  return {renderer,scene,camera,field,hdr,mobile,target:base,resize,prepare,draw,setMode,
    cut:()=>{ready=false},view:()=>mode,dispose}
}
