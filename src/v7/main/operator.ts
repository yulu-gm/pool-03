import * as T from 'three'
import type {Operator} from '../../operator'
import type {Game} from '../app/game'
import {waters} from './pools/data'
import {tailor} from './operator/tailor'
import {recorder} from './operator/grip'
import {wardrobe} from './operator/wardrobe'
import {skeleton} from './operator/pose'
import {sources} from './operator/light'
import {vertex,fragment} from './operator/finish'
export {skinPosition} from './operator/finish'

const tanks=Object.values(waters)
// An eye over dry tile and the whole projected body must straddle a water
// edge to contribute to a basin reflection. Bound the footprint in floor
// space with room for the lens, heel swing and the refraction guard band.
function touchesWater(p:Operator,g:Game){
  if(g.floor!=='P−1'&&g.floor!=='00')return true
  const {x,z,yaw}=g.local,c=Math.cos(yaw),s=Math.sin(yaw)
  const radius=.615+.24*p.stride
  const u=x+.405*s,v=z+.405*c
  const w=Math.abs(s)*radius+.726*Math.abs(c),d=Math.abs(c)*radius+.726*Math.abs(s)
  if(g.floor==='00')return u+w>1.5&&u-w<12.9&&v+d> -12.903&&v-d<4.378
  for(const t of tanks)if(u+w>t.l&&u-w<t.r&&v+d>t.t&&v-d<t.b)return true
  return false
}

// One suit, one grip, one draw. The caller owns the reflection target,
// projection clip plane and lifetime of the material and geometry.
export function reflectedOperator(mobile:boolean){
  const {bones,pose}=skeleton()
  const light=sources()
  const material=new T.ShaderMaterial({
    uniforms:{bones:{value:bones},...light.uniforms},
    vertexShader:vertex,fragmentShader:fragment,
    transparent:true,depthWrite:true,toneMapped:false,
  })
  const pieces=tailor(mobile)
  wardrobe(pieces);recorder(pieces)
  const coat=new T.Mesh(pieces.finish(),material)
  coat.frustumCulled=false
  const scene=new T.Scene()
  scene.add(coat)
  const vp=new T.Matrix4(),frustum=new T.Frustum(),body=new T.Box3()
  function draw(renderer:T.WebGLRenderer,view:T.PerspectiveCamera,film:T.PerspectiveCamera,
    p:Operator,g?:Game,plane?:{mirror:boolean;h:number}){
    // A body standing on the shore cannot appear on a remote pool lip.
    // Use the reflected camera, including its oblique near plane. Suppress
    // the walking pose during swimming and the scripted ladder transition.
    if(g?.flags.diving)return
    if(plane&&!plane.mirror){
      if(view.position.y<=plane.h||p.floor<plane.h-.16||Math.abs(p.floor-plane.h)>1.25)return
      if(g&&(!g.pauseSave||!touchesWater(p,g)))return
    }
    const x=p.x+Math.sin(p.angle)*.38,z=p.z+Math.cos(p.angle)*.38
    const radius=.62+.31*p.stride
    body.min.set(x-radius,p.floor-.01,z-radius)
    body.max.set(x+radius,p.floor+1.91,z+radius)
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(film.projectionMatrix,film.matrixWorldInverse))
    if(!frustum.intersectsBox(body))return
    // Leave equal-depth samples with the first surface in the low
    // lobby mirror. This also separates the suit from the preceding
    // glass pass on tile renderers. Keep blending for the heel shadows.
    material.depthFunc=mobile&&plane?.mirror&&g?.floor==='H+2'?T.LessDepth:T.LessEqualDepth
    pose(view,p);light.sample(p,g,plane?.mirror!==false)
    const clearing=renderer.autoClear
    renderer.autoClear=false
    try{renderer.render(scene,film)}
    finally{renderer.autoClear=clearing}
  }
  return {draw,pose,bones,coat}
}
