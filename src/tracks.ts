import * as T from 'three'
import { ground, SEA, type Plan } from './plan'
import type { FootContact } from './simulation'

const count = 14
// Water picked up at a tread is transferred in successively smaller amounts.
// Stamps live in world space, so they survive turning around or looking away.
export function tracks(plan: Plan) {
  const places = Array.from({ length: count }, () => new T.Vector4(0, 0, 0, -100))
  const data = Array.from({ length: count }, () => new T.Vector4())
  const visible = { value: 0 }
  let index = 0,
    reserve = 0,
    last = 0,
    lastContact = -100
  const uniforms = { footprints: { value: places }, soles: { value: data }, hasTracks: visible }
  function step(e: FootContact, t: number) {
    if (e.water > 0.08) {
      reserve = 1
      lastContact = t
      return
    }
    const x = e.x,
      z = e.z
    const y = ground(plan, x, z)
    if (reserve < 0.13 || y < SEA || t - lastContact > 44) return
    const a = e.heading - e.side * 0.104
    places[index].set(x, z, y, t)
    data[index].set(-Math.sin(a), -Math.cos(a), reserve * Math.exp((lastContact - t) / 52), e.side)
    index = (index + 1) % count
    reserve *= e.office ? 0.61 : 0.839
    last = t
  }
  function clear() {
    lastContact = -100
    reserve = index = 0
    for (const p of places) p.w = -100
    visible.value = 0
  }
  function tick(t: number) {
    visible.value = t - last < 36 && places[0].w >= 0 ? 1 : 0
  }
  return { uniforms, step, tick, clear }
}

export const waterTransfer = /* glsl */ `
uniform vec4 footprints[${count}],soles[${count}];
uniform float hasTracks;
float prints(vec3 p,float span,vec3 grain){
 if(hasTracks<.5||span>.027)return 0.;
 float amount=0.;
 for(int i=0;i<${count};i++){
   vec4 foot=footprints[i];
   float age=time-foot.w;
   vec2 offset=p.xz-foot.xy;
   if(age<0.||age>=36.||abs(p.y-foot.z)>.011||dot(offset,offset)>.044)continue;
   vec4 d=soles[i];
   vec2 axis=vec2(-d.y,d.x)*d.w;
   vec2 q=vec2(dot(axis,offset),dot(d.xy,offset));
   q+=vec2(.0035,.008)*(grain.xy-.5);
   float ragged=(grain.z-.48)*.014+.008*(grain.x-.5);
   float taper=smoothstep(-.1,.04,q.y);
   float arc=(1.-smoothstep(0.,.06,abs(q.y+.024)))*(1.-smoothstep(-.016,.008,q.x));
   float radius=mix(.038,.053,taper)-.021*arc+.003*smoothstep(.015,.052,q.x);
   float sole=length(vec2(q.x+.008*taper,(q.y-clamp(q.y,-.094,.083))*.82))-radius+ragged;
   float aa=max(.00076,span*.75);
   float shape=1.-smoothstep(-aa,.0019+aa,sole);
   float gap=abs(fract(53.*(q.y+abs(q.x)*.386)+.5)-.5);
   float tread=mix(.46,.99,smoothstep(.04,.17,gap));
   tread*=.67+.33*smoothstep(.004,.014,abs(q.y+.043+.146*q.x));
   float film=mix(tread,.83,smoothstep(.002,.018,span));
   film*=mix(.85,1.35,smoothstep(-.012,.004,sole));
   float droplets=smoothstep(.704,.825,grain.g)*smoothstep(-.003,.009,sole)*(1.-smoothstep(.0,.074,sole));
   float decay=(1.-smoothstep(3.,35.,age))*d.z;
   amount=max(amount,(.69+grain.r*.41+.154*grain.g)*decay*(shape*film+.82*droplets));
 }
 return clamp(amount*(1.-smoothstep(.012,.027,span)),0.,1.);
}
`
