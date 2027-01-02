import * as T from 'three'
import {waveOptics} from './ripple'
import {moonWater} from '../main/moon/path'
import {ray as moonRay} from '../main/moon/night'
import {basinHeight,moonBasin} from '../main/moon/apertures'
import {seenWater,spill,waterRange} from './water-sight'
import {seesWall} from '../main/hotel/return'
import {poolRadiance} from '../main/pools/column'
import {directShadow} from './direct-shadow'
import {waters,drawdown,type Tank} from '../main/pools/data'
import {bankProfile} from '../main/pools/banks'
import {fileLeak} from '../main/continuity'
import {frame,rooms,type Zone} from '../shared/world'
import type {Game} from './game'
const vertex=/* glsl */`
varying vec3 p;
varying vec2 floorPoint;
varying vec4 reflection;
attribute vec4 edge;
uniform float poolOrigin;
uniform vec2 returnLevels;
varying vec2 panels;
varying float column;
uniform mat4 reflectPV,seaPV;
varying float ocean;
void main(){
  p=(modelMatrix*vec4(position,1.)).xyz;
  floorPoint=position.xz;
  column=.70;
  if(poolOrigin> -75.){
    // Position here is local to the room before drain travel. p.y includes
    // the moving surface. Use the actual bowl below this vertex.
    if(position.z<=${waters.abyss.b+.015})column=24.;
    else if(position.x>=${waters.sun.l-.01})column=1.45;
    else if(position.x<=${waters.columns.r+.01}&&position.z>=${waters.columns.t-.01})
      column=p.y-(poolOrigin+${waters.columns.bottom.toFixed(3)});
    else if(position.x>=${waters.well.l-.01}&&position.x<=${waters.well.r+.01})
      column=p.y-(poolOrigin+${waters.well.bottom});
  }
  ocean=step(2048.,edge.z);
  // Identify the panel in its rest pose. The moving 02 mesh may be
  // level with 03 for one tick during a drawdown.
  panels=1.-step(vec2(.0015),abs(returnLevels-position.y));
  reflection=(ocean>.5||panels.y>.5?seaPV:reflectPV)*vec4(p,1.);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
const fragment=/* glsl */`
varying float column;
varying vec2 floorPoint;
varying vec2 panels;
uniform sampler2D tReturnDepth,tOtherDepth;
uniform vec4 returnDepth,otherDepth;
uniform mat4 waterEdges,otherEdges;
uniform float returnGuard,otherGuard;
uniform mat4 reflectPV,seaPV;
uniform sampler2D tClear,tZ,tReflection,tWave,tFlow,tSea;
uniform float seaActive;
uniform mat4 sunPV;
uniform sampler2D tLight,tBanks;
uniform float solar,returnBand;
uniform float time,under,reflective,night,clay;
uniform vec4 ripple;
uniform vec2 invSize,lens;
uniform vec4 leak;
varying vec3 p;
varying vec4 reflection;
varying float ocean;
float depth(float v){return 4.032/(126.-v*125.968);}
float sat(float x){return clamp(x,0.,1.);}
vec4 sampleReflection(vec2 uv){
  return ocean>.5||panels.y>.5?texture2D(tSea,uv):texture2D(tReflection,uv);
}
${directShadow}
${poolRadiance}
${moonWater}
${waveOptics}
${bankProfile}
vec2 swell(vec2 x){
  vec2 a=vec2(.51,.863),b=vec2(.875,-.484),c=vec2(.172,-.975),d=vec2(-.699,-.716);
  float t=time*.917;
  float k=dot(x,a)*4.27-1.98*t;
  float u=dot(x,b)*6.16+2.23*t;
  float h=dot(x,d)*2.981+1.343*t;
  float v=dot(x,c)*10.7-3.26*t;
  vec2 q=.54*a*cos(k+.49*sin(h))+.43*b*cos(u+.5*sin(k))+.286*d*cos(h+.57*sin(u))+.395*c*cos(v+.78*sin(h));
  q+=.166*a*cos(2.78*k+.87*cos(v))+.114*b*cos(u*3.191+.65*cos(h));
  vec2 f=texture2D(tWave,.021*x+vec2(.001,-.003)*t).gb;
  q+=.41*(f-.5)+.24*(texture2D(tWave,.047*x-.003*t+f*.002).ba-.5);
  q=.43*q+waveLens(x,t).xy;
  vec2 delta=p.xz-ripple.xy;
  float radius=length(delta),age=time-ripple.z;
  float ring=radius-1.36*age;
  float fall=smoothstep(.0,.24,age)*(1.-smoothstep(1.04,3.5,age))*(1.-smoothstep(.0,1.08,abs(ring)));
  q+=ripple.w*1.7*delta/(.08+radius)*fall*(sin(26.*ring)+.65*cos(38.*ring+.1));
  return q;
}
// Circular wave train in very shallow water. The group velocity approaches
// sqrt(g * h) for the long waves, with a faster fine capillary wake.
vec2 shallow(vec2 at,float t,float strength){
  vec2 v=p.xz-at;
  float r=length(v),q=r-.47*t;
  float envelope=(1.-smoothstep(.019,.181,abs(q)))*smoothstep(.0,.084,t)*exp(-1.41*t);
  return v/(r+.003)*envelope*strength*(cos(99.*q)+.41*cos(171.*q+.61));
}
void main(){
  vec2 screen=gl_FragCoord.xy*invSize;
  vec3 toEye=cameraPosition-p;float dist=length(toEye);
  vec3 V=toEye/dist;
  float zone=panels.x+panels.y;
  bool sheet=leak.w>.5;
  vec2 slope;
  if(sheet){
    slope=shallow(leak.xy,mod(time,leak.z),.072);
    slope+=shallow(ripple.xy,time-ripple.z,.44*ripple.w);
    slope+=.012*(texture2D(tWave,p.xz*.009+.00071*time).xy-.5);
  }else{
    slope=swell(p.xz*mix(1.03,.54,ocean));
    slope*=mix(.042,.091,ocean)*mix(1.,.63,smoothstep(18.,72.,dist));
    if(column<.59){
      slope*=.143+.857*smoothstep(.0,.59,column);
      slope+=shallow(ripple.xy,time-ripple.z,.238*ripple.w);
    }
  }
  vec3 bank=ocean>.5?vec3(0.,0.,100.):wetBoundary(floorPoint,column);
  // The slope tangent to a wall survives longer than its normal
  // component. Average the narrow meniscus over the footprint at the lip.
  float width=max(.0001,dot(abs(bank.xy),fwidth(p.xz)));
  float curve=exp(-87.*max(.0,bank.z))*.013/(.013+width);
  float sheltered=1.-smoothstep(.0,sheet?.115:.286,bank.z);
  slope*=1.-.494*sheltered;
  slope+=bank.xy*(.136*curve-dot(bank.xy,slope)*sheltered*.83);
  vec3 N=normalize(vec3(slope.x,1.,slope.y));
  if(under>.5)N=-N;
  // Unpolarised s and p components on either side of the critical angle.
  float viewCos=sat(dot(V,N)),eta=under>.5?1.3331:.7502;
  float through=sqrt(max(0.,1.-eta*eta*(1.-viewCos*viewCos)));
  vec2 a=vec2(viewCos,through)*eta,b=vec2(through,viewCos);
  vec2 ratio=(a-b)/max(vec2(.0001),a+b);
  float R=through==.0?1.:.5*dot(ratio,ratio);
  float z=depth(gl_FragCoord.z);
  vec2 n=(mat3(viewMatrix)*vec3(slope.x,0.,slope.y)).xy;
  float bottomZ=depth(texture2D(tZ,screen).r);
  float path=max(.0,bottomZ-z);
  vec2 q=screen+.47*n*sat(path*.63)/(1.+dist*.048);
  bool pool=!sheet&&ocean<.5&&under<.5;
  float travel=path*dist/max(.01,z)/.7502;
  vec3 T=-eta*V+(eta*viewCos-through)*N;
  if(pool){
    // The lens already sees a refraction mesh for still water. Move
    // only by the *difference* of the two transmitted directions, at
    // the same depth, as each new wave reaches the pixel.
    vec3 flatT=refract(-V,vec3(0.,1.,0.),eta);
    vec2 delta=(T.xz*(flatT.y/min(T.y,-.23))-flatT.xz)*min(travel,4.75);
    vec3 view=mat3(viewMatrix)*vec3(delta.x,0.,delta.y);
    vec2 shift=(lens*view.xy+(screen-.5)*view.z)/max(.01,bottomZ-view.z);
    q=screen+shift*smoothstep(.001,.085,travel)*smoothstep(.002,.047,bank.z);
    float edge=min(min(q.x,q.y),min(1.-q.x,1.-q.y));
    q=mix(screen,q,smoothstep(.002,.031,edge));
  }
  q=clamp(q,invSize,1.-invSize);
  float bentZ=depth(texture2D(tZ,q).r);
  if(bentZ<z+.002){q=screen;bentZ=bottomZ;}
  float behind=max(0.,bentZ-z);
  vec3 transmission=texture2D(tClear,q).rgb;
  if(pool){
    vec3 tap=vec3((q-.5)/lens,-1.)*bentZ;
    float submerged=p.y-cameraPosition.y-(tap*mat3(viewMatrix)).y;
    float weight=smoothstep(-.001,.01,submerged);
    if(weight<1.)transmission=mix(texture2D(tClear,screen).rgb,transmission,weight);
    behind=min(column/.645,mix(travel,length(tap+mat3(viewMatrix)*toEye)/eta,weight));
  }
  vec3 coefficient=vec3(.35,.096,.071);
  vec3 scattering=mix(vec3(.025,.164,.166),vec3(.0018,.0092,.0142),night);
  bool indoor00=pool&&night>.5&&returnBand>.0;
  bool day03=night<.5&&pool&&returnBand>.0&&floorPoint.x>=${waters.sun.l-.01};
  vec2 opening=vec2(.0);
  if(day03){
    opening=aperture03(floorPoint,floorPoint,p);
    transmission=column03(transmission,T,min(behind,column/max(.23,-T.y)),floorPoint,p,opening);
  }else if(indoor00){
    opening=aperture00(floorPoint,floorPoint,p);
    transmission=transmit00(transmission,T,min(behind,column/max(.23,-T.y)),floorPoint,p,opening);
  }else if(under<.5){
    vec3 absorb=exp(-coefficient*min(35.,behind));
    float fall=exp(-.078*behind);
    transmission=transmission*absorb+scattering*(1.-absorb)*(.126+.874*fall);
    transmission*=mix(vec3(1.),vec3(.83,1.02,1.),sat(path*1.3));
  }else{
    transmission=mix(transmission,vec3(.026,.124,.136),.062);
  }
  vec2 uv=reflection.xy/reflection.w*.5+.5;
  float w=max(.0,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
  vec2 offset=n*.515*sat(w*10.);
  if(ocean>.5)offset=clamp(.92*offset,vec2(-.08),vec2(.08));
  else if(reflective>.5&&zone>.0&&reflection.w>.001){
    // Solve the new mirror coordinate relative to the same point on the
    // surface. As a ladder reaches the meniscus its apparent throw → 0.
    bool other=panels.y>.5;
    mat4 edges=other?otherEdges:waterEdges;
    float guard=other?otherGuard:returnGuard;
    vec4 wall=edges*vec4(uv,1.,0.);
    float proximity=min(min(wall.x,wall.y),min(wall.z,wall.w));
    float zR=other?texture2D(tOtherDepth,uv).r:texture2D(tReturnDepth,uv).r;
    float inverseZ=dot(other?otherDepth:returnDepth,vec4(2.*vec3(uv,zR)-1.,1.));
    float span=sat(1.-reflection.w*max(0.,inverseZ));
    vec4 outgoing=(other?seaPV:reflectPV)*vec4(reflect(-V,N),0.);
    vec4 hit=mix(reflection,outgoing*dist,span);
    vec2 ray=.5+.5*hit.xy/max(hit.w,.001)-uv;
    float limit=min(.08,.81*w);
    // A sample seen under the coping can borrow light from an unrelated
    // room. Intersect the ray with all four projected basin half-planes.
    vec4 edgeStep=edges*vec4(ray,0.,0.);
    vec4 amount=(wall-guard)/max(-edgeStep,vec4(.000001));
    float stepLimit=min(min(amount.x,amount.y),min(amount.z,amount.w));
    offset=ray*max(0.,min(stepLimit,limit/max(.00001,max(length(ray),limit))));
    // No nonzero texture weight may reach through a slab edge, even
    // when the nearest texel centre almost coincides with the sample.
    zone*=smoothstep(guard,1.388*guard,proximity);
  }
  vec3 env=mix(vec3(.118,.185,.193),vec3(.003,.007,.014),night);
  // A bent ray near the lip may hit the clipped side of the oblique
  // camera. Use coverage to shorten the bend before sampling empty pixels.
  vec4 tap=sampleReflection(clamp(uv+offset,.001,.999));
  // At the edge of the archive film, the return is the wet skirting
  // in contact with the vinyl. A sky-coloured fallback makes a cyan
  // line under the walls and the compression strip of the B threshold.
  if(sheet)env=transmission*.47;
  if(under>.5)env=vec3(.011,.060,.079);
  vec3 mirrored=tap.rgb;
  if(tap.a<.999){
    vec4 base=sampleReflection(clamp(uv,.001,.999));
    mirrored+=(base.rgb+env*(1.-base.a))*(1.-tap.a);
  }
  float activeReturn=ocean>.5?seaActive:zone*reflective;
  vec3 bounced=mix(env,mirrored,activeReturn*smoothstep(.0,.018,w));
  if(ocean>.5){
    vec3 localRay=vec3(${moonRay});
    vec3 L=vec3(-localRay.z,localRay.y,localRay.x);
    vec3 H=normalize(L+V);
    float highlight=.011*pow(max(.0,dot(H,N)),17.)+.212*pow(max(.0,dot(H,N)),372.);
    R=max(R,.28);
    if(seaActive<.1)bounced=env*vec3(.72,.91,1.3)*(.5+.5*viewCos);
    bounced+=highlight*vec3(.69,.88,1.);
    transmission=mix(vec3(.001,.004,.007),transmission,.24);
  }
  float fresnel=clamp(R+.012+.022*sat(path*1.5),0.,1.);
  if(sheet){
    // Dust still shows through 14 mm of water. At a grazing angle the
    // distant troffers and base of the shelves dominate the return.
    float sediment=texture2D(tWave,p.xz*.014).a;
    transmission*=mix(vec3(.846,.812,.684),vec3(.97,.954,.922),sediment);
    bounced=mix(vec3(.14,.137,.106),bounced,reflective);
    fresnel=clamp(.024+.976*pow(1.-viewCos,4.64),.024,.971);
  }
  vec3 c=mix(transmission,bounced,fresnel);
  if(day03){
    // Very narrow solar reflection over the broader moving image of the
    // glass. A broader glint accounts for unresolved ripples.
    float alignment=sat(dot(reflect(-V,N),sun03));
    float shine=pow(alignment,1670.)*(.53+3.86*fresnel)+.078*pow(alignment,119.);
    c+=vec3(1.,.928,.789)*shine*opening.x*sat(path*7.);
  }else if(indoor00){
    c+=glance00(reflect(-V,N),opening,mirrored,fresnel)*sat(path*7.);
  }else if(under<.5&&ocean<.5){
    // Small glints from the real reflected aperture. Never place a sun
    // highlight under a closed ceiling or on a dry patch of the tank.
    float daylight=smoothstep(.89,2.35,max(mirrored.g,mirrored.b))*reflective*zone;
    float lip=smoothstep(.021,.086,length(slope));
    c+=vec3(.39,.44,.444)*daylight*lip*sat(path*5.);
  }
  if(!sheet&&under<.5&&ocean<.5)c*=.88+.12*smoothstep(.0,.077,path);
  // A thin dark contact and a narrow displaced reflection share the exact
  // boundary. Interior walls cannot inherit a highlight from another pool.
  c*=1.-.132*curve;
  if(clay>.5)c=mix(c,vec3(dot(c,vec3(.24,.645,.115))),.81);
  gl_FragColor=vec4(c,1.);
}`
export function waterShader(zone:Zone,light:Record<string,T.IUniform>){
  const [x,,z]=frame('L0').world(fileLeak.x,fileLeak.level,fileLeak.z)
  const uniforms:Record<string,T.IUniform>={
    sunPV:light.sunPV,tLight:light.tLight,tBanks:light.tBanks,solar:light.solar,returnBand:{value:light.returnBand.value},
    waterEdges:{value:new T.Matrix4()},returnGuard:{value:.002},tReturnDepth:{value:null},returnDepth:{value:new T.Vector4()},
    poolOrigin:{value:zone==='P−1'?frame(zone).oy:-99},tClear:{value:null},tZ:{value:null},tReflection:{value:null},tWave:{value:null},tFlow:{value:null},reflectPV:{value:new T.Matrix4()},
    seaPV:{value:new T.Matrix4()},seaActive:{value:0},tSea:{value:null},
    otherEdges:{value:new T.Matrix4()},otherGuard:{value:.002},tOtherDepth:{value:null},otherDepth:{value:new T.Vector4()},
    returnLevels:{value:new T.Vector2()},reflective:{value:0},time:{value:0},ripple:{value:new T.Vector4()},night:{value:0},under:{value:0},
    lens:{value:new T.Vector2()},invSize:{value:new T.Vector2()},clay:{value:0},
    leak:{value:new T.Vector4(x,z,fileLeak.interval,+(zone==='L0'))}
  }
  return new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide,toneMapped:false})
}
const forward=new T.Vector3(0,0,1),up=new T.Vector3(0,1,0),back=new T.Vector3(0,0,-1)
const desk=frame('L0'),west=frame('P−1'),hotel=frame('H+2'),moon=frame('00')
const faces=Object.keys(waters) as Tank[]
const frustum=new T.Frustum(),vp=new T.Matrix4(),bounds=new T.Box3(),ll=new T.Vector3(),ur=new T.Vector3()
function inView(a:number[],b:number[]){
  ll.fromArray(a);ur.fromArray(b);bounds.makeEmpty();bounds.expandByPoint(ll);bounds.expandByPoint(ur)
  return frustum.intersectsBox(bounds)
}
export type ReturnPlane={n:T.Vector3;h:number;zone:Zone;mirror:boolean;anchor?:Tank}
type Plane=ReturnPlane&{second?:ReturnPlane}
// Each landing is resident before the walk controller transfers floors.
// Inspect only rays into that floor, using the lens in its own frame.
export function planeFor(g:Game,cam:T.PerspectiveCamera):Plane|undefined{
  const eye=cam.position
  frustum.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  const passing=g.tag==='A'||g.tag==='B'
  if(g.tag==='B'&&g.areas.active.get('L0')?.root.visible&&seenWater(g,eye,frustum,'wet',spill,spill.level))
    return {n:up,h:desk.oy+spill.level,zone:'L0',mirror:false}
  if(g.floor==='L0'&&(g.room==='wet'||g.room==='copy'&&g.motion.copywet>.083)){
    const w=rooms.wet,h=fileLeak.level
    if(!inView(desk.world(w.l,h-.009,w.t),desk.world(w.right,h+.009,w.b)))return
    // Looking through the open movable stacks from 07 tests the actual aperture.
    if(g.room!=='wet'&&![[-19.14,-9.6],[-21.3,-15.23],[-23,-9.6],[-19.14,-8.3],[-19.14,-10.9]].some(
      ([x,z])=>g.rig.line(eye.x,eye.y,eye.z,...desk.world(x,h+.02,z),.08)))return
    return {n:up,h:desk.oy+h,zone:'L0',mirror:false}
  }
  if(g.floor==='L0'&&g.room==='desk'){
    // Four coplanar panes on a stepped counter. Bias the clip past the
    // 9 mm glass so the reflection cannot contain a second copy of itself.
    const z=desk.oz-.443,side=Math.sign(eye.z-z)
    if(!side||Math.abs(eye.z-z)>2.66||Math.abs(g.local.x+15.01)>4.56||
       !inView(desk.world(-16.64,1.129,-.448),desk.world(-13.38,2.12,-.438)))return
    if(![-16.25,-15.42,-14.59,-13.77].some(x=>g.rig.line(eye.x,eye.y,eye.z,...desk.world(x,1.691,-.443),.137)))return
    return {n:forward,h:z+.0065*side,zone:'L0' as Zone,mirror:true}
  }
  if(g.floor==='H+2'&&(g.room==='front'||g.room==='H'||g.room==='court'||g.room==='guest'||g.room==='bridge'||g.room==='linen')){
    const z=hotel.oz+15.199
    if(eye.z>z-.05||!inView(hotel.world(-2.36,0,15.185),hotel.world(5.84,2.86,15.412)))return
    const sight=seesWall(g.rig,eye.x,eye.y,eye.z)
    if(!sight)return
    return {n:back,h:-z,zone:'H+2' as Zone,mirror:true}
  }
  if(g.floor==='00'&&['moon','cord','camera','clock'].includes(g.room)){
    if(seenWater(g,eye,frustum,'moon',moonBasin,basinHeight))
      return {n:up,h:moon.oy+basinHeight,zone:'00' as Zone,mirror:false}
    return
  }
  if(passing?!g.areas.active.get('P−1')?.root.visible:g.floor!=='P−1')return
  const [x,,z]=west.local(eye.x,eye.y,eye.z)
  let best=Infinity,next=Infinity,first:Plane|undefined,second:ReturnPlane|undefined
  for(const key of faces){
    const w=waters[key],h=w.level-(key==='well'?(g.motion.drain??0)*drawdown:0)
    const dist=Math.hypot(Math.max(0,w.l-x,x-w.r),Math.max(0,w.t-z,z-w.b))
    if(dist>=next||dist>waterRange||Math.abs(eye.y-west.oy-h)<.026||
       !inView(west.world(w.l,h-.017,w.t),west.world(w.r,h+.017,w.b)))continue
    // The submerged eye can sample only its own bowl. Above water, an
    // adjacent open portal may frame two physically separate surfaces.
    if(g.body?.under&&key!==g.room||!seenWater(g,eye,frustum,key,w,h,key===g.room&&dist<.08))continue
    const pane={n:up,h:west.oy+h,zone:'P−1' as const,mirror:false,anchor:key}
    if(dist<best){next=best;second=first;best=dist;first=pane}
    else{next=dist;second=pane}
  }
  // Keep 08 at full return resolution all the way across its saddle.
  // The thin flooded tiles have much smaller and slower wave slopes.
  if(first&&second){
    if(first.anchor==='columns')return {...second,second:first}
    first.second=second
  }
  return first
}
export function mirrorPose(cam:T.PerspectiveCamera,mirror:T.PerspectiveCamera,s:Plane,out:T.Matrix4){
  const n=s.n.clone(),p=cam.position,v=p.dot(n)-s.h
  if(v<0)n.negate()
  mirror.position.copy(p).addScaledVector(n,-2*Math.abs(v))
  const dir=cam.getWorldDirection(new T.Vector3()).reflect(n)
  mirror.up.set(0,1,0).applyQuaternion(cam.quaternion).reflect(n)
  mirror.lookAt(dir.add(mirror.position))
  mirror.updateMatrixWorld(true)
  mirror.projectionMatrix.copy(cam.projectionMatrix)
  const normal=new T.Plane(n,v<0?s.h:-s.h).applyMatrix4(mirror.matrixWorldInverse)
  const clip=new T.Vector4(...normal.normal.toArray(),normal.constant)
  const a=mirror.projectionMatrix.elements
  // Reserve a narrow guard band for the distorted reflection. The water
  // shader projects into this enlarged frustum even in the four corners.
  const margin=s.mirror?.984:.929
  a[0]*=margin;a[5]*=margin
  const q=new T.Vector4((Math.sign(clip.x)+a[8])/a[0],(Math.sign(clip.y)+a[9])/a[5],-1,(1+a[10])/a[14])
  clip.multiplyScalar(2/clip.dot(q))
  a[2]=clip.x;a[6]=clip.y;a[10]=clip.z+1-.0001;a[14]=clip.w
  mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
  out.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
}
