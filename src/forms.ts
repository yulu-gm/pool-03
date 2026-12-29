import * as T from 'three'
import type { V } from './plan'
import { apparentPosition } from './water'

// Width, height, bend radius, station along Z. An open shell also makes
// recessed glass gaskets and rounded inset panels without covering the face.
export type Section = [number, number, number, number]
export function mould(profiles: Section[], steps: number, caps: boolean | 'front') {
  const pos: number[] = [],
    uv: number[] = [],
    ix: number[] = []
  const stride = 4 * (steps + 1)
  for (const [i, [w, h, r, z]] of profiles.entries()) {
    const corner = Math.min(w * 0.499, h * 0.499, r)
    for (let j = 0; j < 4; j++) {
      const x = (j === 0 || j === 3 ? 1 : -1) * (w * 0.5 - corner)
      const y = (j < 2 ? 1 : -1) * (h * 0.5 - corner)
      for (let a = 0; a <= steps; a++) {
        const theta = (j + a / steps) * Math.PI * 0.5
        const vx = x + corner * Math.cos(theta),
          vy = y + corner * Math.sin(theta)
        const u = pos.length / 3,
          t = i * stride + ((u + 1) % stride)
        pos.push(vx, vy, z)
        uv.push(vx / w + 0.5, vy / h + 0.5)
        if (i) ix.push(u - stride, t - stride, u, t - stride, t, u)
      }
    }
  }
  if (caps) {
    const front = stride * (profiles.length - 1)
    // Separate cap vertices so the parting line stays sharp.
    for (const start of caps === 'front' ? [front] : [0, front]) {
      const base = pos.length / 3
      for (let i = 0; i < stride; i++) {
        const k = start + i
        pos.push(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2])
        uv.push(uv[2 * k], uv[2 * k + 1])
        if (i > 1) {
          if (start) ix.push(base, base + i - 1, base + i)
          else ix.push(base, base + i, base + i - 1)
        }
      }
    }
  }
  const geom = new T.BufferGeometry()
  geom.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geom.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geom.setIndex(ix)
  geom.computeVertexNormals()
  return geom
}

// A receiver lies on a known mounting surface. Unlike screen-space shading,
// its contact penumbra stays in place if the object is outside the view.
export function contactMaterial(u: Record<string, T.IUniform>) {
  return new T.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -0.83,
    polygonOffsetUnits: -1,
    blending: T.CustomBlending,
    blendSrc: T.DstColorFactor,
    blendDst: T.ZeroFactor,
    vertexShader:
      apparentPosition +
      /* glsl */ `
     attribute vec3 footprint;
     attribute vec2 field;
     varying vec3 extent;
     varying vec2 point,falloff;
     void main(){
       point=uv;extent=footprint;falloff=field;
       vec3 p=(modelMatrix*vec4(position,1.)).xyz;
       gl_Position=projectionMatrix*viewMatrix*vec4(throughSurface(p),1.);
     }
    `,
    fragmentShader: /* glsl */ `
     varying vec3 extent;
     varying vec2 point,falloff;
     void main(){
       vec2 q=abs(point)-extent.xy+extent.z;
       float s=length(max(q,vec2(0.)))+min(max(q.x,q.y),0.)-extent.z;
       float d=max(0.,s/falloff.x);
       float op=(.71*exp(-3.82*d)+.29*(1.-smoothstep(0.,.9,d)))*(1.-smoothstep(.7,1.,d));
       gl_FragColor=vec4(vec3(1.-falloff.y*op),1.);
     }
    `,
  })
}
export function shadows(material: T.ShaderMaterial) {
  const ps: number[] = [],
    uv: number[] = [],
    ix: number[] = [],
    ext: number[] = [],
    fall: number[] = []
  const mat = new T.Matrix4(),
    rot = new T.Euler(),
    loc = new T.Vector3()
  function imprint(
    parent: T.Matrix4,
    p: V,
    w: number,
    h: number,
    blur: number,
    strength: number,
    r: V,
    round: number
  ) {
    mat
      .makeRotationFromEuler(rot.set(...r))
      .setPosition(...p)
      .premultiply(parent)
    const k = ps.length / 3
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        const x = a * (w * 0.5 + blur),
          y = b * (h * 0.5 + blur)
        loc.set(x, y, 0).applyMatrix4(mat)
        ps.push(loc.x, loc.y, loc.z)
        uv.push(x, y)
        ext.push(w * 0.5, h * 0.5, Math.min(w, h) * 0.5 * round)
        fall.push(blur, strength)
      }
    ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3)
  }
  function attach(parent: T.Mesh) {
    if (!ix.length) return
    const g = new T.BufferGeometry()
    for (const [key, n, list] of [
      ['position', 3, ps],
      ['uv', 2, uv],
      ['field', 2, fall],
      ['footprint', 3, ext],
    ] as const)
      g.setAttribute(key, new T.Float32BufferAttribute(list, n))
    g.setIndex(ix)
    const mesh = new T.Mesh(g, material)
    mesh.renderOrder = -3
    parent.add(mesh)
    ps.length = uv.length = ix.length = ext.length = fall.length = 0
  }
  return { imprint, attach }
}
