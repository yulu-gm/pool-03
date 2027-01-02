import * as T from 'three'
import {preparePrograms} from './programs'
import {autoControl,columnFrag} from '../../camcorder'
import {decodeDV} from '../../dv'
import {dropout} from '../../transport'
import {filmFrag,reduceFrag,screenVert} from '../../post'
import {value as val} from './finish'
import {nextFrame} from './resources'

export type View = 'dv'|'clean'|'clay'
export function graphics(canvas:HTMLCanvasElement,low:boolean){
  const options:WebGLContextAttributes={alpha:false,antialias:false,preserveDrawingBuffer:false,stencil:false}
  const context=canvas.getContext('webgl2',{...options,powerPreference:low?'default':'high-performance'})||canvas.getContext('webgl2',options)
  if(!context)throw Error('无法启动 WebGL 2，请启用硬件加速并关闭其他 3D 标签页。')
  const renderer=new T.WebGLRenderer({canvas,context})
  renderer.info.autoReset=false
  renderer.setClearColor(0x050606)
  return renderer
}
export function optics(renderer:T.WebGLRenderer,low:boolean,grain:T.Texture){
  const gl=renderer.getContext() as WebGL2RenderingContext
  const hdr=!low&&!!gl.getExtension('EXT_color_buffer_float')
  const win=/Win/i.test(navigator.platform)
  const cam=new T.PerspectiveCamera(66,4/3,.032,126)
  const type=hdr?T.HalfFloatType:T.UnsignedByteType
  const targets:T.WebGLRenderTarget[]=[]
  function target(w=2,h=2,depth=false,format:T.TextureDataType=type){
    const r=new T.WebGLRenderTarget(w,h,{type:format,depthBuffer:depth,minFilter:T.LinearFilter,magFilter:T.LinearFilter})
    if(depth)r.depthTexture=new T.DepthTexture(w,h)
    targets.push(r)
    return r
  }
  const base=target(2,2,true),blur=Array.from({length:5},()=>target())
  // SRGB8_ALPHA8 encodes the dark end with finer steps, then the GPU
  // decodes texture samples back to linear light. Never encode metering,
  // depth, transport fields or other data targets.
  if(!hdr)for(const r of [base,...blur])r.texture.colorSpace=T.SRGBColorSpace
  const aa=Array.from<number>(gl.getInternalformatParameter(gl.RENDERBUFFER,hdr?gl.RGBA16F:gl.RGBA8,gl.SAMPLES)??[])
  base.samples=low||win?0:Math.max(0,...aa.filter(n=>n<=4))
  const history=[target(4,2),target(4,2)]
  const sensors=[target(2,2,false,T.UnsignedByteType),target(2,2,false,T.UnsignedByteType)]
  const column=target(2,1,false,T.UnsignedByteType)
  const clipZ=val(new T.Vector2(cam.near,cam.far)),video=val(2),time=val(0)
  const pitch=val(new T.Vector2()),size=val(new T.Vector2()),scaleEV=val(hdr?1:5.6)
  const lens=val(1),tDepth=val(base.depthTexture)
  const shader=(fragmentShader:string,uniforms:Record<string,T.IUniform>)=>new T.ShaderMaterial({
    vertexShader:screenVert,fragmentShader,uniforms,depthTest:false,depthWrite:false,toneMapped:false
  })
  const down=shader(reduceFrag,{source:val(null),pitch:val(new T.Vector2())})
  const meter=shader(autoControl,{
    source:val(blur[4].texture),history:val(null),tDepth,detail:val(blur[0].texture),
    dt:val(0),video,clipZ,scaleEV,resetMeter:val(1),zoomPower:lens
  })
  const spill=shader(columnFrag,{source:val(blur[0].texture),tAuto:val(null),lensShift:val(0)})
  const decode=shader(decodeDV,{sensor:val(null),otherField:val(null),tAuto:val(null),size,time,mode:video,
    previous:val(0),period:val(.0167),conceal:val(new T.Vector4(0,0,-1,0))})
  const film=shader(filmFrag,{
    source:val(base.texture),tDepth,tColumn:val(column.texture),tAuto:val(null),tField:val(grain),pitch,clipZ,video,time,scaleEV,
    oldFromNew:val(new T.Matrix4()),shutter:val(0),lensFactor:val(.6),condensate:val(new T.Vector2()),
    grade:val(1),quality:val(low?0:win?1:2),exposure:val(1.02),clay:val(0),splash:val(0),
    roomResponse:val(new T.Vector3()),droplets:val(Array.from({length:5},()=>new T.Vector4(.5,.5,0,-20))),
    ...Object.fromEntries(blur.map((t,i)=>['blur'+i,val(t.texture)]))
  })
  const screen=new T.PlaneGeometry(2,2),quad=new T.Mesh(screen,down)
  quad.frustumCulled=false
  const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const current=new T.Matrix4(),previous=new T.Matrix4(),delta=new T.Matrix4()
  let ping=0,splice=true
  function resize(){
    const c=renderer.domElement
    const w=Math.max(4,c.clientWidth),h=Math.max(3,c.clientHeight)
    const budget=low?680000:win?1450000:2500000
    const dpr=Math.min(2,devicePixelRatio,Math.sqrt(budget/(w*h)))
    const units=Math.max(1,Math.round(w*dpr/8))
    const x=units*8,y=units*6
    if(size.value.x===x&&size.value.y===y)return
    size.value.set(x,y);pitch.value.set(1/x,1/y)
    renderer.setSize(x,y,false)
    base.setSize(x,y);tDepth.value=base.depthTexture
    sensors.forEach(mark=>mark.setSize(x,y))
    column.setSize(Math.min(960,x),1)
    blur.forEach((b,i)=>b.setSize(Math.max(x>>(i+1),1),Math.max(y>>(i+1),1)))
    splice=true
  }
  function pass(material:T.ShaderMaterial,out:T.WebGLRenderTarget|null){
    quad.material=material
    renderer.setRenderTarget(out);renderer.render(quad,ortho)
  }
  function draw(now:number,dt:number,view:View,exposure=1,daze=0,source=base,holdMeter=false){
    const dv=view==='dv',continuous=!splice&&dt>1e-6&&dt<.105
    const z=cam.projectionMatrix.elements[5]
    video.value=dv?2:0;time.value=now;lens.value=Math.max(1,z/1.53986)
    current.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    film.uniforms.oldFromNew.value.multiplyMatrices(previous,delta.copy(current).invert())
    film.uniforms.shutter.value=continuous?Math.min(1.4,.0167/dt):0
    previous.copy(current)
    film.uniforms.source.value=source.texture;tDepth.value=source.depthTexture
    let last=source
    for(const dest of blur){
      down.uniforms.source.value=last.texture
      down.uniforms.pitch.value.set(1/last.width,1/last.height)
      pass(down,dest);last=dest
    }
    // A paired QA exposure can reuse the last integration. Normal playback
    // always meters, including the first frame after a cut or context loss.
    if(!holdMeter||dv){
      meter.uniforms.history.value=history[ping].texture
      meter.uniforms.resetMeter.value=splice?1:0;meter.uniforms.dt.value=dt
      ping=1-ping
      pass(meter,history[ping])
    }
    const auto=history[ping].texture
    film.uniforms.tAuto.value=auto
    film.uniforms.exposure.value=exposure*(1-.26*daze)
    film.uniforms.lensFactor.value=.000242*size.value.y*z*z+daze*3.2
    film.uniforms.clay.value=view==='clay'?1:0
    if(!dv)pass(film,null)
    else{
      spill.uniforms.tAuto.value=auto;spill.uniforms.lensShift.value=.006*T.MathUtils.smoothstep(film.uniforms.lensFactor.value,.46,2.94)
      pass(spill,column)
      pass(film,sensors[ping])
      const d=continuous?dropout(now):null
      decode.uniforms.conceal.value.set(d?.x??0,d?.y??0,d?.age??-1,d?.seed??0)
      decode.uniforms.sensor.value=sensors[ping].texture;decode.uniforms.otherField.value=sensors[1-ping].texture
      decode.uniforms.previous.value=continuous?1:0;decode.uniforms.period.value=Math.max(.001,dt);decode.uniforms.tAuto.value=auto
      pass(decode,null)
    }
    splice=false
  }
  const parts=[down,meter,spill,film,decode]
  let generation=0
  async function warmup(){
    const active=++generation
    // Prime both sides before the first exposure computation. After a
    // context reset a paused frame otherwise creates only one of the pair.
    for(const buffer of history)renderer.initRenderTarget(buffer)
    // Film feeds a sensor texture in DV mode and the default framebuffer
    // in clear mode. Those two outputs have distinct Three.js programs.
    const passes=parts.map(mat=>({mat,target:mat===decode?null:base}))
    passes.push({mat:film,target:null})
    for(const {mat,target} of passes){
      if(gl.isContextLost()||generation!==active)return
      quad.material=mat
      renderer.setRenderTarget(target)
      const ready=preparePrograms(renderer,quad,ortho)
      renderer.setRenderTarget(null)
      await ready
      await nextFrame()
    }
  }
  function restore(){
    size.value.set(0,0);resize()
    splice=true
  }
  resize()
  // Only exposed in ?qa. The texture feeding the camera may be either
  // the resolved opaque pass or the field after contact and water.
  // Tests can attach the live buffer without rerendering a second scene.
  function sensorInput(){
    const handle=(t:T.Texture)=>(renderer.properties.get(t) as {__webglTexture:WebGLTexture}).__webglTexture
    return {
      // Water tests compare the submerged receiver itself before the
      // transparent pass writes the depth of its free surface.
      opaqueZ:handle(base.depthTexture!),scene:handle(film.uniforms.source.value),
      meter:handle(history[ping].texture),
      scale:scaleEV.value,hdr,width:base.width,height:base.height,
      projection:current.elements.slice()
    }
  }
  // Rebase the previous eye, keeping focus, metering and both tape fields.
  function translate(x:number,y:number,z:number){previous.multiply(delta.makeTranslation(-x,-y,-z))}
  return {sensorInput,cam,base,draw,warmup,restore,resize,translate,cut:()=>{splice=true},hdr,low,
    dispose(){++generation;screen.dispose();targets.forEach(t=>t.dispose());parts.forEach(p=>p.dispose())}}
}
