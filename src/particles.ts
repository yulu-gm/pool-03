import { roofHeight } from './galleria/plan'
import { roofGlass } from './roofGlass'
import * as T from 'three'

// Small suspended particles are anchored in world space. Only the shell outside the visible radius wraps.
const dustVertex =
  roofGlass +
  /* glsl */ `
attribute vec4 seed;
uniform float time,flash,wet,drift,air,gateLight,houseLoss;
uniform vec3 toSun;
uniform mat4 sunMatrix;
uniform highp sampler2DShadow tSun;
uniform vec3 beamDir;
uniform vec2 size;
varying vec4 tint;
void main(){
 vec3 span=vec3(19.,9.,19.);
 // Shear varies with height. Downward settling and the air handler
 // advect each mote at different rates, independently of camera motion.
 float t=time*(.61+.45*seed.z)+drift*.52;
 vec3 eddy=sin(t*vec3(.34,.47,.26)+seed.xyz*52.+seed.w*3.18);
 vec3 o=position*span+
   vec3(.021+.014*seed.x,-.009-.019*seed.z,.013-.027*seed.y)*time+
   vec3(.051+.064*seed.y,.033*(seed.x-.46),-.038-.029*seed.w)*drift+
   (.129+.046*air)*eddy+.034*cos(eddy.zxy*2.64+t*.73+seed.w*40.);
 vec3 local=mod(o-cameraPosition+.5*span,span)-.5*span;
 vec3 w=cameraPosition+local;
 vec4 p=modelViewMatrix*vec4(w,1.);
 gl_Position=projectionMatrix*p;
 float d=max(.001,length(local));
 vec3 ray=local/d;
 bool court=w.x>10.16&&w.x<20.74&&w.z>29.94&&w.z<40.7;
 vec3 incident=toSun;
 float sun=.0;
 if(w.x>83.9&&w.x<128.&&abs(w.z+9.)<13.){
   incident=normalize(vec3(.408,1.,-.488));
   vec2 u=w.xz-vec2(106.,-9.)+incident.xz/incident.y*(${roofHeight}-w.y);
   float aperture=(1.-smoothstep(14.9,15.8,abs(u.x)))*(1.-smoothstep(6.44,7.35,abs(u.y)));
   float grate=smoothstep(.017,.048,abs(fract(u.x/2.135+.5)-.5));
   grate*=smoothstep(.016,.041,abs(fract(u.y/1.612+.5)-.5));
   float inside=1.-smoothstep(7.3,7.68,abs(w.z+9.));
   sun=(.031*inside+.255*aperture*grate*mix(inside,1.,smoothstep(4.4,5.,w.y)))*(1.-.985*houseLoss);
 }else if(w.y<-.89&&abs(w.z-20.)<6.21&&w.x>74.52&&w.x<140.72){
   // Only the short bright volume below each transverse tube lights
   // drifting fibres. The beam travels with the building, not the eye.
   vec2 q=vec2(mod(w.x-78.+2.048,4.096)-2.048,w.z-20.);
   vec3 lamp=vec3(-q.x,-1.47-w.y,-q.y+clamp(q.y,-.55,.55));
   incident=lamp/max(length(lamp),.01);
   sun=.146*max(.0,incident.y)/(1.+2.6*dot(lamp,lamp));
 }else if(w.x>132.45&&w.x<143.56&&w.y>5.2&&abs(w.z+9.)<8.&&gateLight>.001){
   // Dust in the running projector's frustum. The gate sits over the
   // rear aisle, where the beam is narrower than a single seat.
   vec3 q=w-vec3(132.451,8.69,-9.);
   float opening=q.x/11.109;
   vec2 mask=abs(q.zy+vec2(.0,1.03*opening))/(vec2(4.15,1.803)*opening+.079);
   incident=normalize(-q);
   sun=(1.-smoothstep(.84,1.147,max(mask.x,mask.y)))*gateLight*(1.47-.96*opening);
 }else if(court){
   sun=roofBand(w)*.877;
   incident=normalize(vec3(redirect.x,1.,redirect.y));
 }else if(wet>.01){
   vec3 l=(sunMatrix*vec4(w,1.)).xyz*.5+.5;
   if(all(lessThan(abs(l-.5),vec3(.5))))sun=texture(tSun,l)*wet;
 }
 // Backlit lint becomes visible when its face turns into the light.
 // The camera lamp reveals a smaller, cooler cone in the unlit rooms.
 float glancing=.22+.78*pow(.5+.5*dot(ray,incident),2.);
 float fibre=smoothstep(.76,.994,seed.z);
 float glint=pow(max(.0,sin(t*(1.9+seed.w)+31.1*seed.y+dot(ray,seed.xyz)*2.1)),6.);
 float detail=.49+.38*seed.x+fibre*(.14+.78*glint);
 float flashLit=flash*pow(max(.0,dot(ray,beamDir)),44.)/(1.+.06*d*d);
 float alpha=(.0032+sun*(.243+.518*glancing)+.246*flashLit)*detail;
 alpha*=smoothstep(.23,.69,d)*(1.-smoothstep(4.4,9.,d));
 alpha*=1.-smoothstep(.8,.99,abs(local.y)*2./span.y);
 alpha*=smoothstep(-.04,.25,w.y+(w.x>68.?4.4:.0));
 // A nearby particle spreads the same charge over a wider circle.
 float scale=.65*projectionMatrix[1][1];
 float pixels=(.00152+.00261*seed.x+.00148*fibre)*scale*size.y/max(d,.19);
 float scatter=(1.-smoothstep(.56,1.42,d))*min(1.6,scale);
 gl_PointSize=clamp(pixels+1.72*scatter,1.94,6.84);
 alpha*=min(1.,pixels)/(1.+scatter*1.33);
 vec3 ambient=w.x>68.&&w.y<-.8?vec3(.674,1.027,.88):vec3(1.22,1.12,.94);
 vec3 hue=mix(ambient,vec3(.91,1.08,1.27),flashLit);
 tint=vec4(hue,alpha);
}
`
const dropsVertex = /* glsl */ `
uniform vec4 ripples[8];
uniform vec2 wake[8];
uniform float time;
uniform vec2 size;
varying vec4 tint;
void main(){
 int id=int(position.x);
 vec4 burst=ripples[id];
 if(burst.w>.1&&burst.w<.29&&position.y<.001){
   float t=clamp(time-burst.z+.61,.0,.61);
   if(t>.0&&t<.61){
     vec4 clip=projectionMatrix*modelViewMatrix*vec4(burst.x,1.706-4.903*t*t,burst.y,1.);
     gl_Position=clip;gl_PointSize=clamp(.0085*size.y/max(.3,clip.w),1.,4.);
     tint=vec4(.72,.91,1.1,.49);return;
   }
 }
 float age=time-burst.z-position.z*.077;
 float s=burst.w*(.69+.57*position.z);
 float launch=(.64+position.y*1.40)*s;
 float y=age*launch-4.904*age*age;
 if(age<0.||y<0.||s<.27){
   gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;tint=vec4(0.);return;
 }
 float angle=position.y*192.61+position.z*16.8;
 vec2 xz=burst.xy+vec2(sin(angle),cos(angle))*(.064+age*(.12+1.27*position.z));
 xz+=wake[id]*(.082+min(age,.4)*(.42+.61*position.y));
 vec3 w=vec3(xz.x,y-.111,xz.y);
 vec4 p=modelViewMatrix*vec4(w,1.);
 gl_Position=projectionMatrix*p;
 float sz=(.001+.004*position.z)*size.y/max(.3,-p.z);
 gl_PointSize=clamp(sz,1.,6.5);
 tint=vec4(mix(vec3(.37,.69,.83),vec3(2.72,2.93,2.86),smoothstep(.7,.94,position.z)),(.31+.30*position.z)*min(1.,sz)*smoothstep(.0,.037,y));
}
`
const pointFrag = /* glsl */ `
varying vec4 tint;
void main(){
 vec2 p=gl_PointCoord-.5;
 float d=dot(p,p);
 gl_FragColor=vec4(tint.rgb,tint.a*exp(-15.7*d));
}
`
export function particles(u: Record<string, T.IUniform>) {
  let state = 89324
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  const geometry = new T.BufferGeometry(),
    splash = new T.BufferGeometry()
  const positions: number[] = [],
    seeds: number[] = [],
    drops: number[] = []
  for (let i = 0; i < 3170; i++) {
    positions.push(random(), random(), random())
    seeds.push(random(), random(), random(), random())
  }
  for (let i = 0; i < 8; i++) for (let j = 0; j < 42; j++) drops.push(i, j === 0 ? 0 : random(), random())
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('seed', new T.Float32BufferAttribute(seeds, 4))
  splash.setAttribute('position', new T.Float32BufferAttribute(drops, 3))
  function points(g: T.BufferGeometry, vertexShader: string) {
    const system = new T.Points(
      g,
      new T.ShaderMaterial({
        uniforms: u,
        vertexShader,
        fragmentShader: pointFrag,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      })
    )
    system.frustumCulled = false
    return system
  }
  const cloud = new T.Group()
  cloud.add(points(geometry, dustVertex), points(splash, dropsVertex))
  return cloud
}
