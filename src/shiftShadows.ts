import * as T from 'three'
import type { Plan } from './plan'
import type { Operator } from './operator'
import { obscured } from './visibility'
import { soleAt } from './inStep'

// Project a heel, toe, lower limbs and body onto the actual treads. The
// broad shoulder of the shadow moves away from overhead panels. The small
// occlusion at the rubber edge stays with the shoe as the foot swivels.
export const foreShadow = /* glsl */ `
uniform vec4 solesAt[2],footHeading,sourceDrop,bodyDrop,animalDrop;
float spreadOf(vec2 d,vec2 axis,float width,float fuzz){
 float t=clamp(dot(d,axis)/max(.00001,dot(axis,axis)),.0,1.);
 vec2 k=d-axis*t;
 float r=width+t*fuzz;
 return exp(-dot(k,k)/(r*r))*(1.-.338*t);
}
float footOcclusion(vec3 p){
 vec2 q=p.xz-bodyDrop.xz;
 if(bodyDrop.w<=0.||abs(p.y-bodyDrop.y)>.618||dot(q,q)>9.61)return 1.;
 float weight=0.;
 vec2 throwDir=sourceDrop.xy;
 for(int i=0;i<2;i++){
    vec4 at=solesAt[i];
    float dz=p.y-at.y;
    if(abs(dz)>.02)continue;
    vec2 axis=i==0?footHeading.xy:footHeading.zw;
    vec2 d=p.xz-at.xz;
    vec2 local=vec2(dot(d,vec2(axis.y,-axis.x)),dot(d,axis));
    float hair=at.w;
    float edge=length(vec2(local.x,local.y-clamp(local.y,-.097,.098)));
    float foot=(1.-smoothstep(.038,.102+hair,edge))*exp(-13.3*hair);
    vec2 leg=throwDir*.408+.397*(bodyDrop.xz-at.xz);
    float gentle=spreadOf(d,leg,.112+hair*.65,.129);
    weight+=.391*foot+.169*gentle;
 }
 float chest=spreadOf(q-throwDir*.482,throwDir*.942,.365,.265);
 float indirect=exp(-3.16*dot(q,q));
 float trunk=(.245*chest*sourceDrop.z+.108*indirect)*(1.-smoothstep(.16,.618,abs(p.y-bodyDrop.y)));
 return 1.-bodyDrop.w*min(.778,weight+trunk);
}
float occupant(vec3 p){
 vec4 at=contacts[0];
 if(at.w<.01||abs(at.y-p.y)>.044||animalDrop.z<.003)return 1.;
 vec2 d=p.xz-at.xz;
 if(dot(d,d)>2.64)return 1.;
 float cover=spreadOf(d-animalDrop.xy*.114,animalDrop.xy*.473,.301,.252);
 return 1.-cover*animalDrop.z*.468;
}
`

// The source centroid is continuous even in the crossing between lamps.
// Use only complete visible panels on this floor. Horizontal ray coverage
// is tested at the centre and two ends, keeping walls from throwing a
// second pool of light into the next room.
export function shiftShadows(plan: Plan) {
  const body = new T.Vector4(),
    heading = new T.Vector4(),
    from = new T.Vector4(),
    animal = new T.Vector4()
  const soles = [new T.Vector4(), new T.Vector4()]
  const uniforms = {
    bodyDrop: { value: body },
    footHeading: { value: heading },
    sourceDrop: { value: from },
    animalDrop: { value: animal },
    solesAt: { value: soles },
  }
  const { sin, cos, min, abs } = Math
  const screens = plan.walls.filter((w) => w[1] - w[0] > 0.76 || w[3] - w[2] > 0.76)
  function centroid(x: number, y: number, z: number, v: T.Vector4) {
    let dx = 0,
      dz = 0,
      sum = 0
    for (const lamp of plan.lamps) {
      const [a, b, c] = lamp.p
      const h = b - y,
        r = a - x,
        s = c - z
      if (h < 1.89 || h > 4.34 || abs(r) > 6 || abs(s) > 6) continue
      const dd = r * r + s * s
      if (dd > 36) continue
      const [w, d] = lamp.sz
      let visibility = 1
      if (y < 0.87) {
        visibility = 0
        for (const k of [-0.391, 0, 0.391])
          if (!obscured(screens, x, z, a + w * k, c + d * k, -0.025)) visibility += 1 / 3
      }
      const fall = (h * h) / (dd + h * h)
      const flux = w * d * lamp.c[1] * fall * fall * fall * visibility * (1 - dd / 36)
      dx -= (flux * r) / (h - 0.873)
      dz -= (flux * s) / (h - 0.873)
      sum += flux
    }
    return v.set(dx / (sum + 0.37), dz / (sum + 0.37), min(1, sum / (sum + 1.27)), y)
  }
  function tick(p: Operator | undefined, view: T.PerspectiveCamera, actor: T.Vector4) {
    body.w = animal.z = 0
    if (actor.w > 0.01 && actor.y > -0.03) centroid(actor.x, actor.y, actor.z, animal)
    if (
      !p ||
      Math.hypot(p.x - view.position.x, p.z - view.position.z) > 0.207 ||
      view.position.y - p.floor < 0.578 ||
      view.position.y - p.floor > 2.01
    )
      return
    const d = 0.255 + 0.113 * p.crouch
    body.set(p.x + d * sin(p.angle), p.floor, p.z + d * cos(p.angle), 1)
    centroid(body.x, p.floor, body.z, from)
    if (!p.feet?.length) p.feet = [soleAt(plan, p, -1), soleAt(plan, p, 1)]
    for (let i = 0; i < 2; i++) {
      const f = p.feet[i],
        dx = -sin(f.angle),
        dz = -cos(f.angle)
      soles[i].set(f.x + dx * 0.055, f.level, f.z + dz * 0.055, f.lift)
      heading.setComponent(i * 2, dx)
      heading.setComponent(i * 2 + 1, dz)
    }
  }
  return {
    uniforms,
    tick,
    hide: () => {
      body.w = 0
    },
    enable: (active: boolean) => {
      body.w = +active
    },
  }
}
