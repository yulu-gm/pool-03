import * as T from 'three'
import type {Porter} from './story'
import {shadowUniforms} from './porter/shadow'
import type {Game} from '../app/game'
import type {Layer} from '../app/layer'
import {frame} from '../shared/world'
import {pattern} from './porter/pattern'
import {gait} from './porter/gait'
import {bodyVert,bodyFrag,footShadow,lamps} from './porter/shading'

export function porter(){
  const office=frame('L0'),root=new T.Group()
  root.name='porter';root.visible=false
  const rig=gait(),sources=lamps()
  const uniforms={
    clay:{value:0},level:{value:1},red:{value:0},torch:{value:0},head:{value:new T.Vector3()},
    bones:{value:rig.palette},tFlow:{value:null},...shadowUniforms(sources.lights,sources.colours,sources.sizes)
  }
  const body=new T.Mesh(pattern(),new T.ShaderMaterial({
    uniforms,vertexShader:bodyVert,fragmentShader:bodyFrag,toneMapped:false
  }))
  const contact=footShadow(rig.soles.map(v=>v.foot))
  root.add(body,contact)
  function update(v:Porter|undefined,time:number,level:number,incident:number,torch:number,area?:Layer,g?:Game){
    root.visible=!!v?.visible
    if(!v?.visible){rig.reset();return}
    uniforms.clay.value=area?.u.clay.value??0
    uniforms.level.value=level;uniforms.red.value=incident;uniforms.torch.value=torch
    root.position.set(v.x+office.ox,v.y,v.z)
    root.rotation.y=v.yaw
    const lens=area?.u.localEye.value
    rig.pose(v,time,incident,lens?Math.abs(v.x-lens.x):0,lens?(v.z-lens.z)*Math.sin(v.yaw):0,lens?.y)
    uniforms.head.value.copy(rig.centre).applyQuaternion(root.quaternion).add(root.position)
    sources.sample(v,area,g)
  }
  function invalidate(){
    body.geometry.dispose();body.material.dispose()
    contact.geometry.dispose();contact.material.dispose()
  }
  return {root,body,update,invalidate,dispose(){root.removeFromParent();invalidate()}}
}
