import * as T from 'three'
import { k } from '../kit.ts'

// Two free lengths, each with its own period and damping. Acceleration,
// not a clock, sets them in motion. The analytic step stays stable on
// slow phones and decays to rest when the operator stops moving.
export function looseEnds() {
  const offset = new T.Vector4(0, 0, 0, 0)
  const rate = new T.Vector4(0, 0, 0, 0)
  const { exp, sin, cos, min, max } = Math
  function pair(
    dt: number,
    axis: 0 | 2,
    w: number,
    d: number,
    weight: number,
    dx: number,
    dz: number,
    vx: number,
    vz: number,
  ) {
    const m = exp(-d * dt),
      c = m * cos(w * dt),
      s = (m * sin(w * dt)) / w
    for (let i = axis; i < axis + 2; i++) {
      const v = i === axis ? vx : vz
      const kick = i === axis ? dx : dz
      const drag = -weight * 0.013 * v
      const p = offset.getComponent(i) - drag
      const u = rate.getComponent(i) - weight * kick
      const a = (c + d * s) * p + s * u + drag
      offset.setComponent(i, min(0.044, max(-0.044, a)))
      rate.setComponent(i, (c - d * s) * u - (w * w + d * d) * s * p)
    }
  }
  function step(dt: number, dx: number, dz: number, vx: number, vz: number) {
    pair(dt, 0, 7.52, 3.28, 0.408, dx, dz, vx, vz)
    pair(dt, 2, 13.97, 5.35, 0.491, dx, dz, vx, vz)
  }
  function reset() {
    offset.set(0, 0, 0, 0)
    rate.set(0, 0, 0, 0)
  }
  return { offset, step, reset }
}

// Identical displacement in the camera, reflection and depth passes.
// The integer part of V identifies a strip, the fraction runs from its
// glued edge to the free end. The mask and the backing cannot slide.
export const paperMotion = /* glsl */ `
uniform vec4 drape;
vec3 lag(vec3 p, vec2 st, float part){
  if(abs(part-${k.foil}.)<.25 && p.y<3.5){
    float seed=sin(floor(st.y)*13.47);
    float u=clamp(fract(st.y)*1.099,0.,1.);
    float root=1.-smoothstep(2.51,3.5,p.y);
    vec2 travel=mix(drape.zw,drape.xy,.45+.32*seed);
    p.xz+=root*u*u*travel*(.91+.132*seed);
  }else if(abs(part-${k.sail}.)<.25 && st.y<-.5){
    float hem=1.-smoothstep(.745,1.66,p.y);
    float weight=.54+.102*cos(12.4*p.x+15.1*p.z);
    p.xz+=drape.xy*(hem*weight);
  }
  return p;
}
`
