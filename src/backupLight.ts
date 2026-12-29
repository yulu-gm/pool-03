import type { Kit } from './workshop'
import type { Plan, V } from './plan'

const front = [41.72, 48.39, 56.77],
  rear = [43.418, 52.74],
  height = 2.157
const tilt = 0.641,
  splay = 0.893
export function backups(): Plan['sets'] {
  return [...front, ...rear].map((x, i) => {
    const back = i >= front.length
    return {
      kind: 'ni-cd',
      p: [x, height, back ? -34.028 : -33.688],
      r: back ? Math.PI : 0,
      tag: '',
      size: 1,
    }
  })
}
// Two swivelling sealed beams on a self-contained six-volt pack. Mount
// above the breaker, never on the shutter or the darkroom numerals.
export function backupPack(k: Kit) {
  const X: V = [0, 0, 0],
    forward: V = [Math.PI / 2, 0, 0]
  const ivory = 0xb9b6a5,
    putty = 0x837d69,
    dark = 0x39372d
  const { bevel, box, cyl, rod, at } = k
  k.receive([0, 0, 0.0018], 0.848, 0.836, X, 121, 0.78, 0.276, 0.114)
  bevel([0, 0, 0.011], [0.452, 0.173, 0.019], putty, 26, 0.004)
  bevel([0, 0, 0.074], [0.411, 0.182, 0.116], ivory, 27, 0.013)
  box([0, -0.004, 0.131], [0.394, 0.141, 0.005], dark, 6)
  bevel([0, -0.003, 0.136], [0.388, 0.14, 0.014], ivory, 27, 0.005)
  for (let i = 0; i < 9; i++) box([0.031 + i * 0.015, 0.002, 0.1437], [0.005, 0.063, 0.002], dark, 6)
  box([-0.089, 0.011, 0.144], [0.152, 0.042, 0.0015], 0x645e4c, 26)
  k.text('6 V    EMERGENCY', [-0.089, 0.011, 0.1453], 0.14, 0.021, 0xe2dcc3, 3, 'monospace')
  cyl([-0.143, -0.038, 0.145], 0.007, 0.012, 0x6f2413, 27, forward, 0.008, 10)
  cyl([-0.111, -0.038, 0.145], 0.006, 0.011, 0x2d3325, 6, forward, 0.006, 9)
  for (const s of [-1, 1]) {
    cyl([s * 0.186, 0.012, 0.144], 0.0043, 0.002, putty, 1, forward, 0.0043, 7)
    cyl([s * 0.161, 0.098, 0.094], 0.034, 0.017, putty, 1)
    rod([s * 0.161, 0.1, 0.094], [s * 0.161, 0.219, 0.123], 0.012, putty, 1)
    at([s * 0.161, 0.219, 0.123], s * splay, () =>
      at(X, [tilt, 0, 0], () => {
        cyl([0, 0, 0.003], 0.076, 0.091, ivory, 27, forward, 0.044, 17)
        cyl([0, 0, 0.048], 0.079, 0.027, putty, 1, forward, 0.079, 18)
        cyl([0, 0, 0.061], 0.072, 0.008, dark, 6, forward, 0.073, 18)
        cyl([0, 0, 0.065], 0.067, 0.005, 0xe4dfcd, 185, forward, 0.067, 22)
        k.ring([0, 0, 0.0674], 0.068, 0.0021, 0xd0c9b1, 1, X, 22, 4)
        for (const v of [-1, 1])
          cyl([v * 0.057, 0, 0.003], 0.014, 0.024, putty, 1, [0, 0, Math.PI / 2], 0.014, 9)
      })
    )
  }
  rod([0, 0.089, 0.04], [0, 0.757, 0.04], 0.009, 0x756f63, 1)
  for (const y of [0.26, 0.672]) {
    box([0, y, 0.02], [0.046, 0.018, 0.04], putty, 1)
    cyl([0, y, 0.04], 0.012, 0.015, ivory, 1)
  }
}
const fixed = (q: number) => q.toFixed(5)
// Use the installed lamp directions in the light field as well. The
// central concrete partition interrupts both beams. Only the two nearest
// heads can contribute, with negligible intensity at the partition edges.
export const reserveLight = /* glsl */ `
uniform vec4 plantState;
vec3 standbyLux(vec3 p,vec3 n){
 if(plantState.y<.0002||p.x<36.91||p.z< -37.021||p.z> -30.31)return vec3(0.);
 bool service=p.z> -33.858;
 float signZ=service?1.:-1.;
 float x=service?(p.x<${fixed((front[0] + front[1]) / 2)}?${fixed(front[0])}:p.x<${fixed((front[1] + front[2]) / 2)}?${fixed(front[1])}:${fixed(front[2])}):
    (p.x<${fixed((rear[0] + rear[1]) / 2)}?${fixed(rear[0])}:${fixed(rear[1])});
 vec3 shift=p-vec3(x,${fixed(height + 0.219)},-33.858+.293*signZ);
 float spread=0.;
 for(int i=0;i<2;i++){
    float side=i==0?-1.:1.;
    vec3 lightDir=vec3(side*${fixed(Math.sin(splay) * Math.cos(tilt))},-${fixed(Math.sin(tilt))},signZ*${fixed(Math.cos(splay) * Math.cos(tilt))});
    vec3 d=shift-vec3(side*.161,0.,0.)-.063*lightDir;
    float r2=max(.0025,dot(d,d));
    vec3 l=d*inversesqrt(r2);
    float axis=max(.0,dot(l,lightDir));
    float incidence=max(.0,-dot(n,l));
    float beam=.236*smoothstep(.589,.977,axis)+.98*pow(axis,13.);
    float cone=beam*incidence/(.69+r2);
    float fill=(.00196+.0055*incidence)/(.035+r2)+.012/(.63+r2);
    spread+=cone+fill;
 }
 return plantState.y*vec3(1.,.646,.32)*spread*(1.-smoothstep(2.36,service?3.32:4.62,abs(shift.x)));
}`
