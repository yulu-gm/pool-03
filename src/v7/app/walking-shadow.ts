import silhouette from '../main/operator/silhouette.json'
import * as T from 'three'
import {skinPosition,type reflectedOperator} from '../main/operator'
import {emitterFrame} from '../shared/survey'
import {links} from '../shared/world'
import type {Game} from './game'
import type {Layer} from './layer'

type Operator=ReturnType<typeof reflectedOperator>
const smooth=T.MathUtils.smoothstep
const vec=()=>new T.Vector3()
const carDrop=links.H.path[0][1]-links.H.path[2][1]
function fixtures(layer:Layer){
  return layer.lights.map((lamp,i)=>{
    const {n,u,v}=emitterFrame(lamp)
    const m=layer.root.matrix
    const p=new T.Vector3(lamp.x,lamp.y,lamp.z).applyMatrix4(m)
    const reserve=lamp.circuit===7&&!layer.suns.length
    return {id:reserve?-i-1:i+1,lamp,p,n:n.transformDirection(m),u:u.transformDirection(m),v:v.transformDirection(m)}
  }).filter(({lamp:l})=>!l.sun&&!l.transfer&&l.power>0&&l.w*l.d<4&&(layer.def.id!=='lift'||l.id==='H:diffuser'))
}
type Fixture=ReturnType<typeof fixtures>[number]
type Entry={lamp:Fixture|null,score:number,energy:number}
function axis(pv:T.Matrix4,a:T.Vector3,scale:number,t:T.Vector3){
  const m=pv.elements
  t.set(m[0]*a.x+m[4]*a.y+m[8]*a.z,m[1]*a.x+m[5]*a.y+m[9]*a.z,m[3]*a.x+m[7]*a.y+m[11]*a.z)
  t.multiplyScalar(scale)
}

// For any cone visible to the eye, forward + k*up separates it from
// geometry behind its near plane if |k| <= cot(vfov/2). If body and grip
// both lie outside, and the whole luminous rectangle is farther in front,
// the rays through the operator can only travel away from the image.
// Keep secondary cameras conservative: the lift glass, water and terrazzo
// can show a piece of a shadow that is behind the recording lens.
function exclusion(){
  const planes=[0,.235,.691,1.429].map(s=>({s,plane:new T.Plane(),use:false}))
  const forward=vec(),up=vec()
  function bound(cam:T.PerspectiveCamera,bones:T.Matrix4[]){
    const m=cam.matrixWorld.elements
    const cot=cam.projectionMatrix.elements[5]
    up.set(m[4],m[5],m[6]);forward.set(-m[8],-m[9],-m[10])
    for(let j=0;j<planes.length;j++){
      const cut=planes[j],s=cut.s
      cut.use=false
      if(s>cot)continue
      const n=cut.plane.normal.copy(forward).addScaledVector(up,s)
      const at=cam.position.dot(n),length=Math.sqrt(1+s*s)
      const limit=at+cam.near*(1-s/cot)
      let upper=-Infinity
      for(let i=0;i<bones.length;i++){
        if(i===2)continue
        const b=bones[i].elements
        // A conservative capsule at each articulated link; give the
        // jacket space to twist and the shoes room beyond each ankle.
        const o=n.x*b[12]+n.y*b[13]+n.z*b[14]
        const x=Math.abs(n.x*b[0]+n.y*b[1]+n.z*b[2])
        const y=n.x*b[4]+n.y*b[5]+n.z*b[6]
        const z=n.x*b[8]+n.y*b[9]+n.z*b[10]
        let reach=0
        if(!i)reach=.344*length+Math.max(-.19*y,1.49*y)
        else if(i===1)reach=.11*x+.156*Math.abs(y)+.181*Math.abs(z)
        else if(i===7||i===12)reach=.072*x+.112*Math.abs(y)+Math.max(-.211*z,.093*z)
        else reach=(i===5||i===10?.167:.121)*length+Math.max(-.243*y,1.14*y)
        upper=Math.max(upper,o+reach)
        if(upper>=limit)break
      }
      if(upper>=limit-.019*length)continue
      // The grip and the lens use their own local bounds. A separate
      // plane for them is valid since those parts have no cloth joints.
      cut.plane.constant=-upper
      cut.use=true
    }
  }
  function misses(item:Fixture,rise:number,cam:T.PerspectiveCamera){
    const {p,u,v,lamp}=item
    const near=p.dot(forward)+rise*forward.y-cam.position.dot(forward)
    if(near<.5*(Math.abs(forward.dot(u))*lamp.w+Math.abs(forward.dot(v))*lamp.d)+.29)return false
    for(const cut of planes)if(cut.use){
      const n=cut.plane.normal
      const width=.5*(Math.abs(n.dot(u))*lamp.w+Math.abs(n.dot(v))*lamp.d)
      if(cut.plane.distanceToPoint(p)+rise*n.y>width+.275*n.length())return true
    }
    return false
  }
  return {bound,misses}
}

// Four views of one articulated suit in one submission. Reuse positions,
// joints and bend weights from the figure in the pool and mirror.
export function walkingShadow(renderer:T.WebGLRenderer){
  const poses=Array.from({length:4},()=>new T.Matrix4())
  const material=new T.ShaderMaterial({
    uniforms:{bones:{value:null},lenses:{value:poses}},side:T.DoubleSide,
    blending:T.CustomBlending,blendEquation:T.MaxEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,
    depthWrite:false,depthTest:false,toneMapped:false,
    vertexShader:`
      attribute float coating;
      uniform mat4 bones[13],lenses[4];
      varying vec2 footprint;
      ${skinPosition}
      void main(){
        footprint=vec2(2.);
        if(coating>=240.){gl_Position=vec4(2.,2.,2.,1.);return;}
        int i=gl_InstanceID;
        vec4 q=lenses[i]*vec4(skin(int(coating)%16),1.);
        footprint=q.xy;
        vec2 tile=vec2(float(i&1),float(i>>1))-.5;
        gl_Position=vec4(q.xy*.5+tile*q.w,q.zw);
      }`,
    fragmentShader:`
      varying vec2 footprint;
      void main(){
        vec2 xy=abs(footprint*gl_FragCoord.w);
        if(max(xy.x,xy.y)>.984375)discard;
        gl_FragColor=vec4(1.-.125/gl_FragCoord.w,1.,0.,1.);
      }`
  })
  const target=new T.WebGLRenderTarget(512,512,{depthBuffer:false,stencilBuffer:false,generateMipmaps:true,
    minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter})
  const args=new URLSearchParams(location.search)
  const test=exclusion(),every=args.has('qa')&&args.has('wholeWalk')
  const full=args.has('qa')&&args.has('fullCast')
  const eye=new T.PerspectiveCamera(85,1,.043,8)
  const scene=new T.Scene(),shape=new T.InstancedBufferGeometry()
  const actor=new T.Mesh(shape,material)
  actor.frustumCulled=false;scene.add(actor)
  const bg=new T.Color(),mid=vec(),L=vec(),near=new WeakMap<Layer,Fixture[]>()
  const best:Entry[]=Array.from({length:5},()=>({lamp:null,score:0,energy:0}))
  let enabled=true,frames=0,owner='',views=0
  const insert=(lamp:Fixture,score:number,energy:number)=>{
    let k=4
    if(score<=best[k].score)return
    const entry=best[k]
    while(k>0&&score>best[k-1].score){best[k]=best[k-1];k--}
    best[k]=entry
    entry.lamp=lamp;entry.score=score;entry.energy=energy
  }
  function cast(g:Game,cam:T.PerspectiveCamera,l:Layer,op:Operator){
    if(!enabled||g.body.under||g.body.wet>.53||g.flags.diving||g.event?.hidden||!l.practicalRow)return
    const pose=g.body.operator(),rise=l.def.id==='lift'?-carDrop*(g.motion.liftTravel??0):0
    const back=.409+.14*pose.crouch
    mid.set(pose.x+Math.sin(pose.angle)*back,pose.floor+.892-.336*pose.crouch,pose.z+Math.cos(pose.angle)*back)
    let candidates=near.get(l)
    if(!candidates){candidates=fixtures(l);near.set(l,candidates)}
    for(const slot of best)slot.score=0
    const {u}=l,branch:Float32Array=u.branch.value
    for(const item of candidates){
      L.subVectors(mid,item.p);L.y-=rise
      const dd=L.lengthSq()
      if(dd>=36||dd<=.26)continue
      const back=L.dot(item.n)
      if(back<=.01)continue
      const s=item.lamp,area=s.w*s.d
      const drive=branch[s.circuit??0]??1
      if(drive<=.036)continue
      const t=back*back/dd
      let falloff=1
      if(s.distribution==='prism')falloff=.14+2.58*t*t
      else if(s.distribution==='batwing')falloff=.115+(53.1/13)*t*(1-.85*t)
      else if(s.distribution==='strip'){
        const side=L.dot(s.w<s.d?item.u:item.v)
        falloff=.2+t*(2.16*t+.96*side*side/dd)
      }
      const amplitude=5.7*drive*s.power*Math.sqrt(t)*falloff/(dd+.177*area)
      const score=amplitude*smooth(dd,.26,.89)*(1-smooth(dd,23,36))
      insert(item,score,smooth(score,.0017,.012)*smooth(drive,.036,.19))
    }
    if(best[0].score<=.0017)return
    const zone=l.def.id
    const cull=!every&&(zone==='L0'||zone==='J'||zone==='flights'||zone==='N+1')
    op.pose(cam,pose)
    if(cull)test.bound(cam,op.bones)
    const cutoff=Math.max(.0017,best[4].score),fade=1-smooth(g.body.wet,.13,.53)
    for(let i=0;i<4;i++){
      const b=best[i],item=b.lamp
      const scale=fade*b.energy*smooth(b.score,cutoff,cutoff*1.46)
      if(!item||scale<.002)continue
      if(cull&&test.misses(item,rise,cam))continue
      const j=views++
      eye.position.copy(item.p);eye.position.y+=rise
      eye.up.copy(item.v)
      const dist=eye.position.distanceTo(mid)
      eye.fov=2*Math.atan2(1.86,dist)*T.MathUtils.RAD2DEG
      eye.lookAt(mid);eye.updateProjectionMatrix();eye.updateMatrixWorld()
      const pv=poses[j].multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
      u.nearPV.value[j].copy(pv)
      u.nearID.value.setComponent(j,item.id)
      u.nearFade.value.setComponent(j,scale)
      axis(pv,item.u,item.lamp.w*.5,u.acrossLamp.value[j])
      axis(pv,item.v,item.lamp.d*.5,u.alongLamp.value[j])
    }
    if(!views)return
    for(let j=views;j<4;j++){
      u.nearID.value.setComponent(j,-1)
      u.nearFade.value.setComponent(j,0)
    }
    if(shape.attributes.position!==op.coat.geometry.getAttribute('position')){
      shape.setIndex(full?op.coat.geometry.index:silhouette)
      for(const name of ['position','coating','uv'])shape.setAttribute(name,op.coat.geometry.getAttribute(name))
    }
    shape.instanceCount=views
    material.uniforms.bones.value=op.bones
    renderer.getClearColor(bg)
    const alpha=renderer.getClearAlpha(),old=renderer.getRenderTarget()
    renderer.setRenderTarget(target);renderer.setClearColor(0,0)
    try{renderer.render(scene,eye)}
    finally{renderer.setClearColor(bg,alpha);renderer.setRenderTarget(old)}
    u.nearCentre.value.set(mid.x,mid.y,mid.z,l.practicalRow)
    u.tWalk.value=target.texture
    owner=l.def.id;frames++
  }
  function detach(){
    shape.dispose();shape.setIndex(null);shape.deleteAttribute('position');shape.deleteAttribute('coating');shape.deleteAttribute('uv')
    material.uniforms.bones.value=null
    material.dispose();target.dispose()
  }
  return {cast,material,detach,reset(){owner='';views=0},set(value:boolean){enabled=value},stats(){return {owner,frames,views}}}
}
