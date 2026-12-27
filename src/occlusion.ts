import * as T from 'three'
import type { V } from './plan'
import { apparentPosition } from './water'

// Shadow receivers share the local coordinate frame of their model. Keep
// these independent of the radiosity patches. A key or power lead needs
// much finer contact lighting than a corridor or a carpet.
type Surface = {
  x: number
  y: number
  w: number
  h: number
  o: V
  a: V
  b: V
  radius: number
  strength: number
  fade: number
}
const width = 4096,
  pad = 2
export function contactAtlas(uniforms: Record<string, T.IUniform>) {
  const surfaces: Surface[] = []
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -0.65,
    polygonOffsetUnits: -1,
    blending: T.CustomBlending,
    blendSrc: T.DstColorFactor,
    blendDst: T.ZeroFactor,
    vertexShader:
      apparentPosition +
      /* glsl */ `
    varying vec2 st;
    void main(){
      st=uv;
      gl_Position=projectionMatrix*viewMatrix*vec4(throughSurface((modelMatrix*vec4(position,1.)).xyz),1.);
    }
   `,
    fragmentShader: /* glsl */ `
    uniform sampler2D tContact;
    varying vec2 st;
    void main(){
      float occ=texture2D(tContact,st).r;
      gl_FragColor=vec4(vec3(occ),1.);
    }
   `,
  })
  const attachments: [T.Mesh, Surface[]][] = []
  function sheet() {
    const items: Surface[] = []
    const transform = new T.Matrix4(),
      e = new T.Euler(),
      v = new T.Vector3()
    const point = (x: number, y: number, z: number): V =>
      v.set(x, y, z).applyMatrix4(transform).toArray() as V
    function receive(
      parent: T.Matrix4,
      p: V,
      w: number,
      h: number,
      r: V,
      ppm: number,
      strength: number,
      radius: number,
      fade: number
    ) {
      transform
        .makeRotationFromEuler(e.set(...r))
        .setPosition(...p)
        .premultiply(parent)
      if (h > w) {
        transform.multiply(new T.Matrix4().makeRotationZ(Math.PI / 2))
        ;[w, h] = [h, w]
      }
      const patch: Surface = {
        x: 0,
        y: 0,
        w: Math.max(2, Math.ceil(ppm * w)),
        h: Math.max(2, Math.ceil(ppm * h)),
        o: point(0, 0, 0),
        a: point(w, 0, 0),
        b: point(0, h, 0),
        radius,
        strength,
        fade,
      }
      items.push(patch)
      surfaces.push(patch)
    }
    function attach(mesh: T.Mesh) {
      if (items.length) attachments.push([mesh, items.splice(0)])
    }
    return { attach, receive }
  }
  function layout() {
    let height = 0
    const rows: { x: number; y: number; h: number }[] = []
    for (const p of surfaces.slice().sort((a, b) => b.h - a.h || b.w - a.w)) {
      if (p.w + pad * 2 > width) throw Error('Contact patch too wide')
      let row = rows.find((r) => r.x + p.w + 2 * pad <= width)
      if (!row) {
        row = { x: 0, y: height, h: p.h + pad * 2 }
        rows.push(row)
        height += row.h
      }
      p.x = row.x + pad
      p.y = row.y + pad
      row.x += p.w + pad * 2
    }
    if (height > 4096) throw Error('Contact sheet is too tall')
    // Keep the texture bounded to the occupied rows. The count and height
    // protect a development build from sampling a previous, stale layout.
    const enabled = uniforms.tContact?.value?.image?.height === height
    if (enabled)
      for (const [mesh, items] of attachments) {
        const pos: number[] = [],
          uv: number[] = [],
          ix: number[] = []
        for (const p of items) {
          const index = pos.length / 3
          for (const x of [-0.5, 0.5])
            for (const y of [-0.5, 0.5]) {
              for (let j = 0; j < 3; j++) pos.push(p.o[j] + (p.a[j] - p.o[j]) * x + (p.b[j] - p.o[j]) * y)
              uv.push((p.x + p.w * (x + 0.5)) / width, (p.y + p.h * (y + 0.5)) / height)
            }
          ix.push(index, index + 2, index + 1, index + 1, index + 2, index + 3)
        }
        const g = new T.BufferGeometry()
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
        g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
        g.setIndex(ix)
        const layer = new T.Mesh(g, material)
        layer.renderOrder = -4
        mesh.add(layer)
      }
    attachments.length = 0
    return { surfaces, width, height, pad, enabled }
  }
  return { layout, sheet }
}
