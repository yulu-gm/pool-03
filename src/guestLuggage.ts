import { suite } from './suite.ts'

// The overnight case is inside the projected suite, not a decal on the
// window. Work in its local coordinates so the lid, hardware and cast
// shadow stay together when looking through either half of the sash.
const mattress = suite.find((f) => f.kind === 5 && f.axis === 1)!
const limits = [mattress.p[0], mattress.p[2], mattress.u[0], mattress.v[2]].map((n) => n.toFixed(4))
const light = [mattress.x + 0.5, mattress.y + 0.5, mattress.w - 1, mattress.h - 1].map((n) => n.toFixed(1))
export const guestLuggage = /* glsl */ `
vec3 overnightCase(vec3 color,vec3 eye,vec3 ray,float depth,float blur,bool onBed){
  vec3 centre=onBed?vec3(-.412,-.902,2.354):vec3(.842,-1.47,2.84);
  vec3 halfBox=onBed?vec3(.347,.115,.217):vec3(.312,.214,.117);
  float a=onBed?.169:-.322;
  mat2 turn=mat2(cos(a),sin(a),-sin(a),cos(a));
  vec3 ro=eye-centre,rd=ray;
  ro.xz=turn*ro.xz;rd.xz=turn*rd.xz;
  vec3 foot=ro+depth*rd;
  if(abs(foot.y+halfBox.y)<.021){
    vec2 distanceToEdge=abs(foot.xz)-halfBox.xz;
    float contact=length(max(distanceToEdge,vec2(.0)));
    float shadow=length(max(abs(foot.xz+vec2(.068,-.024))-halfBox.xz,vec2(.0)));
    color*=1.-.583*exp(-24.*contact)-.33*exp(-9.6*shadow);
  }
  // Clip a single eye ray to the oriented box. Parallel components
  // never divide by zero, including a perfectly level camera.
  vec3 inv=mix(vec3(-1.),vec3(1.),step(vec3(.0),rd))/max(abs(rd),vec3(.00001));
  vec3 a0=(-halfBox-ro)*inv,a1=(halfBox-ro)*inv;
  vec3 nearSide=min(a0,a1),farSide=max(a0,a1);
  float t=max(max(nearSide.x,nearSide.y),nearSide.z);
  if(t>=depth||t>min(min(farSide.x,farSide.y),farSide.z))return color;
  vec3 p=ro+rd*t;
  // The same leather-covered case can lie flat or stand on its edge.
  vec3 q=onBed?p.xzy:p.xyz;
  vec3 size=onBed?halfBox.xzy:halfBox.xyz;
  vec3 margin=size-abs(q);
  float rim=max(max(min(margin.x,margin.y),min(margin.x,margin.z)),min(margin.y,margin.z));
  float aa=.0018+.347*blur;
  float wear=textureLod(tField,q.xy*vec2(4.1,7.2)+q.z*.72,.96).g;
  float glint=1.-smoothstep(.002,.011+aa,rim);
  float piping=1.-smoothstep(.002,.006+aa,abs(rim-.019));
  float strap=1.-smoothstep(.015,.02+aa,abs(abs(q.x)-.217));
  float split=1.-smoothstep(.002,.006+aa,abs(q.z-.022));
  vec3 hide=onBed?vec3(.153,.061,.031):vec3(.079,.088,.061);
  vec3 grain=hide*(.699+.621*wear)*(.96-.412*strap-.411*split-.285*piping);
  float corner=1.-smoothstep(.035,.052+aa,length(margin.xy));
  grain=grain*(1.-.429*corner)+vec3(.079,.055,.029)*glint*wear;
  if(margin.y<.001&&q.y<.0){
    vec2 lock=vec2(abs(q.x)-.206,q.z-.016);
    float clasp=furnishing(lock,vec2(.026,.034),aa);
    float grip=furnishing(q.xz+vec2(.0,.017),vec2(.093,.016),aa);
    float pin=furnishing(vec2(abs(q.x)-.097,q.z+.017),vec2(.01,.021),aa);
    grain=mix(grain,vec3(.022,.012,.009),grip);
    grain=mix(grain,vec3(.748,.492,.181)*(.827+.348*cos(lock.y*209.)),max(pin,clasp));
  }
  float top=step(max(nearSide.x,nearSide.z),nearSide.y);
  if(onBed){
    // Carry the actual pool of light under the case onto the leather.
    // The facade light is stored in linear irradiance, before DV gain.
    const vec4 bed=vec4(${limits.join(',')});
    const vec4 bedLight=vec4(${light.join(',')});
    vec2 onSheet=(eye.xz+ray.xz*t-bed.xy)/bed.zw;
    vec3 illumination=hotelLux(bedLight.xy+bedLight.zw*clamp(onSheet,vec2(.0),vec2(1.)));
    return grain*(.027+illumination*(.722+.534*top));
  }
  return grain*(.104+.192*top);
}
`
