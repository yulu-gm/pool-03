import { roofGlass } from './roofGlass'
import * as T from 'three'

// Small suspended particles are anchored in world space. Only the shell outside the visible radius wraps.
const dustVertex = roofGlass + /* glsl */ `
attribute vec4 seed;
uniform float time,flash,wet,quality;
uniform mat4 sunMatrix;
uniform highp sampler2DShadow tSun;
uniform vec3 beamDir;
uniform vec2 size;
varying vec4 tint;
void main(){
 vec3 span=vec3(19.,9.,19.);
 vec3 o=position*span;
 o+=vec3(.082,.026,-.049)*time;
 o+=.204*sin(seed.xyz*168.+seed.w*time*.78);
 vec3 local=mod(o-cameraPosition+.5*span,span)-.5*span;
 vec3 w=cameraPosition+local;
 vec4 p=modelViewMatrix*vec4(w,1.);
 gl_Position=projectionMatrix*p;
 float d=length(local);
 vec3 l=(sunMatrix*vec4(w,1.)).xyz*.5+.5;
 float sun=texture(tSun,l)*wet;
 if(w.x>10.16&&w.x<20.74&&w.z>29.94&&w.z<40.7)
   sun+=roofBand(w)*.636;
 float flashLit=flash*pow(max(.0,dot(normalize(local),beamDir)),44.);
 float alpha=(.013+.294*sun+.195*flashLit)*(.25+.76*seed.z);
 alpha*=smoothstep(.22,.73,d)*(1.-smoothstep(4.,9.,d));
 alpha*=1.-smoothstep(.80,.995,abs(local.y)*2./span.y);
 alpha*=smoothstep(-.04,.28,w.y);
 float pixels=(.0018+.0025*seed.x)*size.y/max(d,.16);
 gl_PointSize=clamp(pixels,1.2,6.);
 alpha*=min(1.,pixels);
 tint=vec4(vec3(1.22,1.11,.91),alpha);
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
  for (let i = 0; i < 2060; i++) {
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
