import * as T from 'three'
import { origin } from '../../shared/world'
import type {XYZ} from '../../shared/space'
import { roomAt } from '../plan'

// Four nearest practicals contribute the view-dependent highlight on
// small fittings. Diffuse, occlusion and the room beyond are baked.
const count = 4
export function glints(lamps: readonly number[], plate=origin.M1, lookup=roomAt) {
  const sources: { anchor: T.Vector4; rgb: T.Vector3; room: ReturnType<typeof roomAt>;
    profile: number; score: number }[] = []
  for (let i=0; i<lamps.length; i+=8) {
    const [x,y,z,r,red,green,blue,profile] = lamps.slice(i,i+8)
    sources.push({
      anchor:new T.Vector4(x,y,z,r), rgb:new T.Vector3(red,green,blue),
      room:lookup(x,z), profile, score:0,
    })
  }
  const power = Array.from({length:count},()=>new T.Vector4(0,0,0,0))
  const pos = Array.from({length:count},()=>new T.Vector4(0,0,0,0))
  const previous = new T.Vector3(Infinity,Infinity,Infinity)
  // The 1 m probe grid misses a shoe passing the 237 mm slit in a
  // riser. Each sole overlaps at most two lamps on the 590 mm pitch.
  // Carry those actual sources independently of the camera's four glints.
  const steps=sources.filter(s=>s.profile===-3 && s.room?.id==='film')
  const risers=Array.from({length:4},()=>new T.Vector4(0,0,0,0))
  function update(p:T.Vector3, soles?:readonly [XYZ,XYZ]) {
    if(steps.length){
      let n=0
      if(soles)for(const {anchor:a} of steps){
        for(const [x,y,z] of soles){
          // Bound the fragment gate plus 220 mm for a pitched or turning
          // shoe. Include the half-width of the light along X.
          if(Math.abs(a.x-x)<a.w+.73 && Math.abs(a.y-y)<.44 && a.z-z>-.24 && a.z-z<.80){
            if(n<risers.length)risers[n++].copy(a)
            break
          }
        }
      }
      for(;n<risers.length;n++)risers[n].w=0
    }
    if (previous.distanceToSquared(p)<.0025) return
    previous.copy(p)
    const x=p.x-plate[0], y=p.y-plate[1], z=p.z-plate[2]
    const room=lookup(x,z)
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
  return { update,uniforms:{ sourceAt:{value:pos},sourcePower:{value:power},
    risers:{value:risers},riserPower:{value:steps[0]?.rgb??new T.Vector3()} } }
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
    // A recessed light cannot reflect in the previous tread. Footwear
    // already receives a highlight from the moving stepLight selection.
    if(lum.w== -3.){
      if(st.y< -1.5 || d.y>=.155 || d.z<=-.019) continue;
      lum.rgb*=smoothstep(-.019,.066,d.z)*(1.-smoothstep(.36,.52,d.z))
              *(1.-smoothstep(.089,.155,d.y));
    }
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
