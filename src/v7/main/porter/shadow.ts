// Four light views in one 512² atlas. MAX blending keeps *independent*
// nearest distances for the skinned figure and opaque building. A wall
// either before or after the figure on a light ray cancels the subtraction.
// The alpha of each pair stores coverage, including at coarse mip levels.
import * as T from 'three'
import {preparePrograms} from '../../app/programs'
import type {Layer} from '../../app/layer'
import type {Game} from '../../app/game'
import {jointVisible,jointMatrix,type Part} from '../../shared/survey'
import type {porter} from '../porter'

const side=256, range=8
const value=<A>(v:A)=>({value:v})
export function shadowUniforms(
  lights=Array.from({length:3},()=>new T.Vector4()),
  colours=Array.from({length:3},()=>new T.Color()),
  sizes=Array.from({length:3},()=>new T.Vector2(.528,1.126))
){
  return {
    shades:value(Array.from({length:4},()=>new T.Matrix4())),
    lights:value(lights),colours:value(colours),luminousSize:value(sizes),
    grip:value(new T.Vector4()),castOn:value(0)
  }
}

const sampling=/* glsl */`
uniform mat4 shades[4];
uniform vec4 grip,lights[3];
uniform vec3 colours[3];
uniform vec2 luminousSize[3];
uniform float castOn;
vec2 tileBase(int i){
  return vec2(float(i&1),float(i>>1))*.5+.25;
}
float closer(vec2 m,float d,float bias){
  // MAX resolves distance times coverage and coverage into RGBA8. At
  // less than one code the two moments can both round to the same value,
  // pulling a fully occluded silhouette forward to the light itself.
  float coverage=m.y*smoothstep(1./255.,2./255.,m.y);
  float z=(1.-m.x/max(1./255.,m.y))*8.;
  return coverage*smoothstep(bias,bias+.045,d-z);
}
`

export const bodyShadows=sampling+/* glsl */`
uniform sampler2D tFlow;
float bodyTap(vec2 uv,float lod,float depth){
  vec4 tap=textureLod(tFlow,uv,lod);
  vec2 z=8.*(1.-tap.rb/max(vec2(.0001),tap.ga));
  vec2 mask=tap.ga*smoothstep(vec2(.042,.028),vec2(.149,.081),depth-z);
  return max(mask.x,mask.y);
}
float intercepted(int i,vec3 P){
  vec4 q=shades[i]*vec4(P,1.);
  if(q.w<=.045)return 0.;
  vec2 s=q.xy/q.w;
  if(max(abs(s.x),abs(s.y))>.98)return 0.;
  vec2 uv=tileBase(i)+.25*s;
  float lod=i==3?1.12:1.57;
  vec2 a=vec2(.00149,.00069)*(i==3?1.:2.4),b=vec2(-a.y,a.x);
  float f=bodyTap(uv,lod,q.w)*2.;
  f+=bodyTap(uv+a,lod,q.w)+bodyTap(uv-a,lod,q.w);
  f+=bodyTap(uv+b,lod,q.w)+bodyTap(uv-b,lod,q.w);
  return f/6.;
}
`

export const receivedShadows=sampling+/* glsl */`
// Use the working area of the diffuser, including the single-tube case. Projected blur grows
// with the distance behind the blocker. The boot sole stays contact sharp.
float castAt(int i,vec3 P){
  vec4 q=shades[i]*vec4(P,1.);
  if(q.w<=.045||q.w>=8.)return 0.;
  vec2 s=q.xy/q.w;
  float edge=max(abs(s.x),abs(s.y));
  if(edge>.985)return 0.;
  vec2 uv=tileBase(i)+.25*s;
  vec4 tap=textureLod(tFlow,uv,0.);
  float keep=1.-closer(tap.ba,q.w,.028);
  if(keep<.002)return 0.;
  if(i==3){
    vec2 core=textureLod(tFlow,uv,1.4).rg;
    float z=8.*(1.-core.x/max(.001,core.y));
    float blur=clamp(.72+1.83*(1./max(.17,z)-1./q.w),.72,3.1);
    float lod=max(.0,log2(blur)-.52);
    vec2 a=vec2(.00154,.000613)*blur,b=vec2(-a.y,a.x);
    vec2 shade=textureLod(tFlow,uv,lod).rg*1.5;
    shade+=textureLod(tFlow,uv+a,lod).rg+textureLod(tFlow,uv-a,lod).rg;
    shade+=textureLod(tFlow,uv+b,lod).rg+textureLod(tFlow,uv-b,lod).rg;
    return keep*closer(shade/5.5,q.w,.023)*(1.-smoothstep(.84,.981,edge));
  }
  vec2 m=textureLod(tFlow,uv,4.18).rg;
  float reach=smoothstep(.0,.105,m.y+tap.g);
  if(reach<.001)return 0.;
  m+=textureLod(tFlow,uv,2.4).rg+.316*tap.rg;
  float depth=8.*(1.-m.x/max(.001,m.y));
  float width=.25*min(1.16,max(.0,1./max(.25,depth)-1./q.w));
  vec2 u=.5*luminousSize[i].x*width*(shades[i][0].xy-s*shades[i][0].w);
  vec2 v=.5*luminousSize[i].y*width*(shades[i][2].xy-s*shades[i][2].w);
  float r=max(length(u),length(v));
  float lod=clamp(log2(max(1.,r*302.)),.0,4.);
  float extent=min(max(.0,min(.041,(1.-edge)*.11-.012))/(r+.00001),.49);
  vec2 a=(u+v)*extent,b=(u-v)*extent;
  vec2 shade=textureLod(tFlow,uv,lod).rg*1.5;
  shade+=textureLod(tFlow,uv+a,lod).rg+textureLod(tFlow,uv-a,lod).rg;
  shade+=textureLod(tFlow,uv+b,lod).rg+textureLod(tFlow,uv-b,lod).rg;
  return closer(shade/5.5,q.w,.007)*keep*reach*(1.-smoothstep(.61,.894,edge));
}
// Same cosine pair, distance and area regularization as transport.cpp.
// The baked bounce stays in the room, along with the other luminaires.
vec3 blockedLight(vec3 w,vec3 n){
  vec3 sum=vec3(0.);
  for(int i=0;i<3;i++){
    if(lights[i].w<=.001)continue;
    vec3 v=lights[i].xyz-w;
    float side=dot(n,v);
    float d=dot(v,v);
    if(side<.0||v.y<.01||d>49.)continue;
    float power=5.7*lights[i].w*side*v.y/(d*(d+.177*luminousSize[i].x*luminousSize[i].y));
    if(power>.001)sum+=castAt(i,w)*power*colours[i];
  }
  return sum;
}
`

// Keep the authored apertures. Physical colliders span the whole pay window
// but light reaches the slats behind its glass. Copy no decals or bitmaps.
export function shadowBoxes(parts:Part[]){
  const boxes:{matrix:T.Matrix4;moving:number;reach:number}[]=[]
  for(const {kind,mat,matrix,moving} of parts){
    if(kind!=='box'||mat.shadow===false||mat.bakeOnly||mat.emit||
       mat.mat==='lamp'||mat.mat==='glass'||mat.mat==='water')continue
    const e=matrix.elements,h=.5*(Math.abs(e[1])+Math.abs(e[5])+Math.abs(e[9]))
    if(e[13]+h<.01||e[13]-h>3.04)continue
    const a=e[0]**2+e[1]**2+e[2]**2,b=e[4]**2+e[5]**2+e[6]**2,c=e[8]**2+e[9]**2+e[10]**2
    if(Math.max(a*b,b*c,c*a)<.052**2)continue
    // Bound the 8 m hand cone and the narrower overhead projections.
    // Keep a guard for the distance travelled between neighbourhood changes.
    const size=Math.max(Math.abs(e[0])+Math.abs(e[4])+Math.abs(e[8]),Math.abs(e[2])+Math.abs(e[6])+Math.abs(e[10]))
    boxes.push({matrix,moving,reach:12.3+.5*size})
  }
  return boxes.sort((a,b)=>b.moving-a.moving)
}
function obstacles(l:Layer,paint:T.ShaderMaterial){
  const boxes=l.porterBoxes!
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),paint,boxes.length)
  mesh.frustumCulled=false;mesh.matrixAutoUpdate=false
  mesh.matrix.copy(l.root.matrix);mesh.matrixWorldNeedsUpdate=true
  const live:{first:number;end:number;prior:number}[]=[]
  const motion=new T.Matrix4(),matrix=new T.Matrix4()
  let firstFixed=0,oldX=Infinity,oldZ=Infinity
  for(let i=0;i<boxes.length&&boxes[i].moving>=0;i++){
    if(!i||boxes[i-1].moving!==boxes[i].moving)live.push({first:i,end:i+1,prior:NaN})
    else live[live.length-1].end++
    firstFixed=i+1
  }
  return {mesh,update(values:Record<string,number>,x:number,z:number){
    let dirty=false
    mesh.instanceMatrix.clearUpdateRanges()
    if(Math.abs(x-oldX)>1.6||Math.abs(z-oldZ)>1.6){
      let n=firstFixed
      for(let i=firstFixed;i<boxes.length;i++){
        const {matrix,reach}=boxes[i],e=matrix.elements
        if(Math.abs(e[12]-x)<reach&&Math.abs(e[14]-z)<reach)mesh.setMatrixAt(n++,matrix)
      }
      mesh.count=n;oldX=x;oldZ=z
      if(n>firstFixed)mesh.instanceMatrix.addUpdateRange(firstFixed*16,16*(n-firstFixed))
      dirty=true
    }
    for(const track of live){
      const {first,end}=track,j=l.joints[boxes[first].moving]
      const k=values[j.key]??0
      if(Math.abs(track.prior-k)<.00001)continue
      if(jointVisible(j,k))jointMatrix(j,k,motion)
      else motion.makeScale(0,0,0)
      for(let i=first;i<end;i++)mesh.setMatrixAt(i,matrix.multiplyMatrices(motion,boxes[i].matrix))
      mesh.instanceMatrix.addUpdateRange(first*16,(end-first)*16)
      track.prior=k;dirty=true
    }
    if(dirty)mesh.instanceMatrix.needsUpdate=true
  },dispose(){mesh.removeFromParent();mesh.geometry.dispose();mesh.dispose()}}
}

export function porterShadow(renderer:T.WebGLRenderer,figure:ReturnType<typeof porter>,noise:T.Texture){
  const {body,root}=figure,uniforms=body.material.uniforms
  const blend={
    blending:T.CustomBlending,blendEquation:T.MaxEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,
    depthTest:false,depthWrite:false,toneMapped:false,side:T.DoubleSide
  }
  const bodyPaint=new T.ShaderMaterial({...blend,uniforms:{bones:uniforms.bones},
    vertexShader:body.material.vertexShader,
    fragmentShader:'void main(){gl_FragColor=vec4(1.-.125/gl_FragCoord.w,1.,0.,0.);}'
  })
  const wallPaint=new T.ShaderMaterial({...blend,
    vertexShader:'void main(){gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader:'void main(){gl_FragColor=vec4(0.,0.,1.-.125/gl_FragCoord.w,1.);}'
  })
  const target=new T.WebGLRenderTarget(side*2,side*2,{
    depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter
  })
  const scene=new T.Scene(),suit=new T.Mesh(body.geometry,bodyPaint)
  suit.frustumCulled=false;suit.matrixAutoUpdate=false
  scene.add(suit)
  const camera=new T.ArrayCamera()
  const views=Array.from({length:4},(_,i)=>{
    const eye=new T.PerspectiveCamera(70,1,.04,range)
    eye.viewport=new T.Vector4(side*(i&1),side*(i>>1),side,side)
    eye.up.set(0,0,-1)
    return eye
  })
  const center=new T.Vector3(),hand=new T.Vector3(),axis=new T.Vector3(),bounds=new T.Sphere()
  const old=new T.Color()
  let enabled=true,passes=0,count=0
  let walls:ReturnType<typeof obstacles>|undefined,owner:Layer|undefined
  function project(){
    renderer.getClearColor(old)
    const alpha=renderer.getClearAlpha(),before=renderer.getRenderTarget()
    renderer.setRenderTarget(target);renderer.setClearColor(0,0)
    try{renderer.render(scene,camera)}
    finally{renderer.setClearColor(old,alpha);renderer.setRenderTarget(before)}
  }
  async function warm(l:Layer,live:()=>boolean){
    owner=l
    for(const key of ['shades','lights','colours','luminousSize','grip','castOn'])l.u[key]=uniforms[key]
    walls=obstacles(l,wallPaint);scene.add(walls.mesh)
    renderer.initRenderTarget(target)
    renderer.setRenderTarget(target)
    const job=preparePrograms(renderer,scene,views[0])
    renderer.setRenderTarget(null)
    await job
    if(!enabled||owner!==l||!live())return
    // Link completion alone does not warm the driver pipeline for MAX
    // blending or its mip generator. Prime both once during L0 installation.
    walls.update({},0,0)
    const eye=views[0]
    eye.position.set(0,3.08,1.3);eye.lookAt(0,1.2,0)
    camera.cameras.length=0;aim(0);project()
  }
  function aim(i:number){
    const eye=views[i]
    eye.updateProjectionMatrix();eye.updateMatrixWorld()
    uniforms.shades.value[i].multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
    camera.cameras.push(eye)
  }
  function cast(g:Game,cam:T.PerspectiveCamera,frustum:T.Frustum){
    passes=0
    if(!owner||!walls)return
    const {u}=owner
    uniforms.castOn.value=0;uniforms.grip.value.w=0
    u.tFlow.value=uniforms.tFlow.value=noise
    if(!enabled||g.floor!=='L0'||!root.visible||!owner.root.visible)return
    center.copy(root.position);center.y+=1.19
    const d=cam.position.distanceTo(center)
    if(d>=17)return
    bounds.set(center,3.28)
    if(g.room!=='desk'&&g.room!=='wet'&&!frustum.intersectsSphere(bounds))return
    const p=cam.position
    if(d>5&&!g.rig.line(p.x,p.y,p.z,center.x,1.92,center.z,.12,true)
      &&!g.rig.line(p.x,p.y,p.z,center.x,.48,center.z,.12,true))return
    camera.cameras.length=0
    for(let i=0;i<3;i++){
      const lamp:T.Vector4=uniforms.lights.value[i]
      if(lamp.w<=.001)continue
      const eye=views[i]
      eye.position.set(lamp.x,lamp.y,lamp.z)
      eye.fov=2*Math.atan(2.22/eye.position.distanceTo(center))*T.MathUtils.RAD2DEG
      eye.lookAt(center);aim(i)
    }
    if(u.torch.value>.005&&d<7.4){
      const eye=views[3]
      // Left hand below the DV lens, right hand on the camcorder.
      // Near a wall pull it back to the lens before it can cross a solid.
      hand.set(-.228,-.166,-.032).applyQuaternion(cam.quaternion).add(p)
      if(!g.rig.line(p.x,p.y,p.z,hand.x,hand.y,hand.z,.002,true))hand.copy(p)
      axis.copy(center).sub(hand)
      const alignment=axis.dot(cam.getWorldDirection(eye.up))-.65*d
      if(alignment> -1.1){
        eye.position.copy(hand)
        axis.copy(eye.up).multiplyScalar(3.24).add(p)
        eye.up.set(0,1,0).applyQuaternion(cam.quaternion)
        eye.lookAt(axis);aim(3)
        uniforms.grip.value.set(hand.x,hand.y,hand.z,(1-T.MathUtils.smoothstep(d,5.13,7.4))*T.MathUtils.smoothstep(alignment,-1.1,-.4))
      }
    }
    if(!camera.cameras.length)return
    root.updateMatrix();suit.matrix.copy(root.matrix);suit.matrixWorldNeedsUpdate=true
    walls.update(g.motion,u.actor.value.x,u.actor.value.z)
    project()
    u.tFlow.value=uniforms.tFlow.value=target.texture
    uniforms.castOn.value=1-T.MathUtils.smoothstep(d,12,17)
    passes=camera.cameras.length;count++
  }
  function detach(l?:Layer){
    if(l&&l!==owner)return
    if(owner)owner.u.tFlow.value=noise
    owner=undefined;walls?.dispose();walls=undefined
    uniforms.castOn.value=0;uniforms.tFlow.value=noise
    target.dispose()
    // The same two small programs are needed on every return to L0.
    // Keep no maps or wall geometry when the floor has been unloaded.
    if(!l){bodyPaint.dispose();wallPaint.dispose()}
    passes=0
  }
  return {warm,cast,detach,get enabled(){return enabled},set(on:boolean){enabled=on},
    stats(){return {passes,count,enabled,walls:walls?.mesh.count,source:passes?uniforms.lights.value.map((v:T.Vector4)=>v.toArray()):[]}}}
}
