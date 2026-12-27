import * as T from 'three'
import { type Uniforms } from './workshop'

// A leaking pinhole in the low side of the first rose. The same clock
// drives the mesh, the surface normal of the wet tile and the sound cue.
export const jetX = 5.34,
  jetZ = 16.888
const h = 2.026,
  g = 9.81,
  fall = Math.sqrt((2 * h) / g)
const beats = [1.372, 4.473, 5.827, 10.163, 13.182],
  cycle = 16.809
export function seep(t: number) {
  const phase = ((t % cycle) + cycle) % cycle
  let i = 0
  while (i < beats.length && phase >= beats[i]) i++
  const next = (i === beats.length ? cycle + beats[0] : beats[i]) - phase
  const age = phase - (i === 0 ? beats[beats.length - 1] - cycle : beats[i - 1])
  return { next, age, index: i }
}

export function bead(u: Uniforms) {
  const pearl = new T.SphereGeometry(1, 10, 8)
  const wet = new T.ShaderMaterial({
    uniforms: u,
    vertexShader: /* glsl */ `
    varying vec3 N,P;
    void main(){
       mat3 basis=mat3(instanceMatrix);
       vec3 n=basis*(normal/vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2])));
       N=normalize((vec4(normalMatrix*n,.0)*viewMatrix).xyz);
       P=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
       gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
    }`,
    fragmentShader: /* glsl */ `
    varying vec3 N,P;
    uniform float flash;
    uniform samplerCube tEnv;
    void main(){
       vec3 v=normalize(cameraPosition-P);
       vec3 n=normalize(N);
       vec3 r=reflect(-v,n);
       float edge=pow(1.-max(.0,dot(n,v)),3.);
       vec3 glint=textureCube(tEnv,r).rgb;
       vec3 wet=vec3(.112,.23,.24)+glint*.443+vec3(.173,.33,.41)*edge;
       wet+=vec3(.56,1.,1.1)*pow(max(.0,r.y),8.)*(1.+flash);
       gl_FragColor=vec4(wet,1.);
    }`,
  })
  const sparks = new T.InstancedMesh(pearl, wet, 12)
  sparks.frustumCulled = false
  const m = new T.Matrix4()
  function place(i: number, x: number, y: number, z: number, r: number, l: number) {
    sparks.setMatrixAt(i, m.makeScale(r, l, r).setPosition(x, y, z))
  }
  function tick(now: number, eye: T.Vector3) {
    const { next, age } = seep(now)
    u.spray.value.set(jetX, jetZ, age, next)
    sparks.visible = Math.abs(eye.x - jetX) < 8.7 && Math.abs(eye.z - jetZ) < 9
    if (!sparks.visible) return
    const dt = fall - next
    const f = T.MathUtils.smoothstep(dt, -0.733, 0)
    const w = 0.00136 + 0.00462 * f
    const y = dt > 0 ? h - 0.5 * g * dt * dt : h - w * 0.94
    const speed = dt > 0 ? dt * 8 : 0.934 * f
    place(0, jetX, y, jetZ, w, w * (1.36 + speed))
    let count = 1
    if (age < 0.211)
      for (let i = 1; i <= 11; i++) {
        const a = i * 2.417
        const v = 0.43 + 0.427 * Math.sin(i * 17.19) ** 2
        const t = age - 0.002 * i,
          dy = v * t - 0.5 * g * t * t
        if (t < 0 || dy < 0) continue
        const d = t * (0.574 + 0.543 * Math.sin(i * 7.677) ** 2)
        place(count++, jetX + d * Math.sin(a), dy + 0.001, jetZ + d * Math.cos(a), 0.002, 0.0035)
      }
    sparks.count = count
    sparks.instanceMatrix.needsUpdate = true
  }
  return { sparks, tick }
}
