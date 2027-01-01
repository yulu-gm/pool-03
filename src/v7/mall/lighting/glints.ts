import * as T from 'three'
import { origin } from '../../shared/world'
import { roomAt } from '../plan'

// Four nearest practicals contribute the view-dependent highlight on
// small fittings. Diffuse, occlusion and the room beyond are baked.
const count = 4
export function glints(lamps: readonly number[]) {
  const sources: { anchor: T.Vector4; rgb: T.Vector3; room: ReturnType<typeof roomAt>;
    profile: number; score: number }[] = []
  for (let i=0; i<lamps.length; i+=8) {
    const [x,y,z,r,red,green,blue,profile] = lamps.slice(i,i+8)
    sources.push({
      anchor:new T.Vector4(x,y,z,r), rgb:new T.Vector3(red,green,blue),
      room:roomAt(x,z), profile, score:0,
    })
  }
  const power = Array.from({length:count},()=>new T.Vector4(0,0,0,0))
  const pos = Array.from({length:count},()=>new T.Vector4(0,0,0,0))
  const previous = new T.Vector3(Infinity,Infinity,Infinity)
  function update(p:T.Vector3) {
    if (previous.distanceToSquared(p)<.0025) return
    previous.copy(p)
    const x=p.x-origin.M1[0], y=p.y-origin.M1[1], z=p.z-origin.M1[2]
    const room=roomAt(x,z)
    for (const light of sources) {
      const a=light.anchor
      light.score = light.room===room ? (a.x-x)**2+(a.y-y)**2+(a.z-z)**2 : Infinity
    }
    sources.sort((a,b)=>a.score-b.score)
    const edge = Math.min(sources[count]?.score ?? 52,52)
    for (let i=0;i<count;i++) {
      const light = sources[i]
      if (!light || light.score>=edge) {
        power[i].set(0,0,0,0)
        continue
      }
      const fade=1-T.MathUtils.smoothstep(light.score,edge*.48,edge)
      pos[i].copy(light.anchor)
      power[i].set(light.rgb.x*fade,light.rgb.y*fade,light.rgb.z*fade,light.profile)
    }
  }
  return { update,uniforms:{ sourceAt:{ value:pos },sourcePower:{ value:power } } }
}

export const glintFrag = /* glsl */ `
uniform vec4 sourceAt[${count}],sourcePower[${count}];
// Move the highlight centre along a finite diffuser instead of drawing
// the same circular white dot on every bolt and curved Bakelite cap.
vec3 glints(vec3 n,vec3 v, vec3 ray, float spread, float dark) {
  vec3 sum=vec3(0.);
  float ndv=max(.09,dot(n,v));
  for (int i=0;i<${count};i++) {
    vec4 lum=sourcePower[i],src=sourceAt[i];
    if (lum.r+lum.g+lum.b<.001) continue;
    vec3 d=src.xyz-P;
    if (lum.w!=.0 && d.y<.0) continue;
    vec2 reach=src.ww;
    if (lum.w<.0) reach.y=lum.w== -1.?.242:.066;
    vec2 at=ray.xz*max(.0,d.y)/max(.046,ray.y)-d.xz;
    d.xz+=clamp(at,-reach,reach);
    float r2=dot(d,d)+.026;
    vec3 l=normalize(d);
    float ndl=dot(n,l);
    if (ndl<=0.) continue;
    vec3 h=normalize(l+v);
    float ndh=sat(dot(n,h));
    float width=.072+.047*spread+min(.23,.22*src.w*inversesqrt(r2));
    float D=width*width/sq(1.-sq(ndh)*(1.-width*width));
    float fresnel=.61+1.37*pow(1.-sat(dot(h,l)),5.);
    float shape=lum.w==.0 ? 1. : sat(l.y);
    float cutoff=1.-smoothstep(22.,63.,r2);
    float spec=D*ndl*shape*fresnel*cutoff/(r2*(ndv+.26));
    sum+=lum.rgb*min(3.1,.27*spec);
  }
  return sum*(1.-.91*dark);
}
`
