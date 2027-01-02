// Fixed glazing supplies the static ray visibility in the lightmap. Only
// the photographer moves through those rays. Rasterize their actual pose
// once per daylight view, independently of water or mirror resolution.
import * as T from 'three'
import {skinPosition,type reflectedOperator} from '../main/operator'
import {emitterFrame} from '../shared/survey'
import type {Source,XYZ} from '../shared/kit'
import type {Game} from './game'
import type {Layer} from './layer'
import {halfShadow as splitWidth} from './direct-shadow'
type Operator=ReturnType<typeof reflectedOperator>
export function apertureHull(l:Source,first:XYZ){
  const {n,u,v}=emitterFrame(l)
  const direction=new T.Vector3(...l.sun!).normalize()
  const sign=direction.dot(new T.Vector3(...first))>.99999?1:-1
  const incidence=-direction.dot(n)
  if(incidence<=.00001)throw Error('Sun is behind its aperture')
  // The projected support of a cylinder bounds a walking or crouching
  // figure. Projecting only the lens misses a beam across the ankles.
  const A=u.addScaledVector(n,direction.dot(u)/incidence)
  const B=v.addScaledVector(n,direction.dot(v)/incidence)
  const radius=(a:T.Vector3)=>.817*Math.hypot(a.x,a.z)+1.13*Math.abs(a.y)
  const w=l.w/2+radius(A),h=l.d/2+radius(B)
  const centre=new T.Vector3(l.x,l.y,l.z),q=new T.Vector3()
  return {direction,sign,intersects(x:number,y:number,z:number){
    q.set(x,y,z).sub(centre)
    return n.dot(q)>-.81&&Math.abs(A.dot(q))<w&&Math.abs(B.dot(q))<h
  }}
}
export function daylight(renderer:T.WebGLRenderer,low:boolean){
  const size=low?128:256
  // The wave return uses a filtered solid angle of the same silhouette.
  // Reuse its RGBA coverage and avoid any broad blur on dry surfaces.
  const target=new T.WebGLRenderTarget(size,size,{depthBuffer:true,stencilBuffer:false,
    generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
  const eye=new T.OrthographicCamera(-splitWidth,splitWidth,splitWidth,-splitWidth,.1,4.5)
  const view=new T.Scene(),centre=new T.Vector3(),toward=new T.Vector3()
  const paint=new T.ShaderMaterial({
    uniforms:{bones:{value:null}},
    side:T.DoubleSide,toneMapped:false,
    vertexShader:`
      attribute float coating;
      uniform mat4 bones[13];
      ${skinPosition}
      void main(){
        if(coating>=240.){gl_Position=vec4(2.,2.,2.,1.);return;}
        vec3 p=skin(int(coating)%16);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:'void main(){gl_FragColor=vec4(gl_FragCoord.z,0.,0.,1.);}'
  })
  const figure=new T.Mesh(new T.BufferGeometry(),paint)
  figure.frustumCulled=false;view.add(figure)
  const apertures=new WeakMap<Layer,ReturnType<typeof apertureHull>[]>()
  let draws=0,last=0
  const old=new T.Color()
  function cast(g:Game,cam:T.PerspectiveCamera,l:Layer,op:Operator){
    if(!l.suns.length||g.body.under||g.flags.diving)return
    let frames=apertures.get(l)
    if(!frames){
      // Cast only at the local openings, not across the broad support
      // used to represent the remote disc in the offline solver.
      frames=l.lights.filter(light=>light.sun&&!light.tintedSun).map(q=>apertureHull(q,l.suns[0]))
      apertures.set(l,frames)
    }
    const p=g.p
    centre.set(p.x+.37*Math.sin(p.yaw),p.y+.9,p.z+.37*Math.cos(p.yaw))
    const [x,y,z]=l.f.local(centre.x,centre.y,centre.z)
    const pane=frames.find(a=>a.intersects(x,y,z))
    if(!pane)return
    op.pose(cam,g.body.operator())
    toward.copy(pane.direction).transformDirection(l.root.matrix)
    eye.position.copy(centre).addScaledVector(toward,2.3)
    if(Math.abs(toward.y)>.99)eye.up.set(0,0,1)
    else eye.up.set(0,1,0)
    eye.lookAt(centre);eye.updateMatrixWorld()
    figure.geometry=op.coat.geometry
    paint.uniforms.bones.value=op.bones
    renderer.getClearColor(old)
    const alpha=renderer.getClearAlpha()
    renderer.setRenderTarget(target)
    renderer.setClearColor(0,0)
    renderer.render(view,eye)
    renderer.setClearColor(old,alpha)
    l.u.sunPV.value.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
    l.u.tBanks.value=target.texture
    l.u.solar.value=pane.sign
    draws++;last=pane.sign
  }
  function detach(){
    figure.geometry=new T.BufferGeometry()
    paint.uniforms.bones.value=null
    paint.dispose();target.dispose()
  }
  return {cast,paint,detach,reset(){last=0},get count(){return draws},get sign(){return last}}
}
