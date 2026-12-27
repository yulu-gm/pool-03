import * as T from 'three'
import { type Kit, seeded, up } from './workshop'
import type { V } from './plan'

// Folded flakes break the floor silhouette in close shots. Each one has
// a different edge, a lifted facet and a short contact shadow. They share
// the mesh and visibility bounds of the fitting that shed them.
const patinas = {
  paint: [0x4b4334, 0x96794e, 0x4a2411, 0x766442, 0x423126, 0x96583a, 0x696c5f],
  lime: [0x877158, 0xb8a581, 0x553325, 0x776246, 0xb6a575, 0xa09377, 0x534939],
  wall: [0x706149, 0x938363, 0xb9a779, 0xd0ba8b, 0x635236, 0x65482c],
  jade: [0x252522, 0x3d3527, 0x452214, 0x7b4b29, 0x2f4f47, 0x30362c],
}

export function chips(
  k: Kit,
  p: V,
  halfSpan: number,
  depth: number,
  count: number,
  seed: number,
  kind: keyof typeof patinas = 'paint',
  scale = 1
) {
  const rand = seeded(seed),
    paints = patinas[kind]
  const g = new T.BufferGeometry()
  const position = new T.BufferAttribute(new Float32Array(7 * 3), 3)
  const uv = new T.BufferAttribute(new Float32Array(7 * 2), 2)
  g.setAttribute('position', position)
  g.setAttribute('uv', uv)
  g.setIndex([0, 2, 1, 0, 3, 2, 0, 4, 3, 0, 5, 4, 0, 6, 5, 0, 1, 6])
  k.at(p, 0, () => {
    for (let i = 0; i < count; i++) {
      const x = halfSpan * (rand() * 2 - 1)
      const z = depth * (0.1 + rand() ** 2)
      const radius = scale * (0.0026 + 0.009 * rand() ** 2 + (i === 1 ? 0.008 : 0))
      const width = radius * (0.39 + 0.48 * rand())
      const angle = rand() * Math.PI
      const rise = 0.0012 + 0.21 * width
      position.setXYZ(0, -radius * 0.13, rise, width * 0.09)
      uv.setXY(0, 0.45, 0.54)
      for (let j = 0; j < 6; j++) {
        const a = ((j + rand() * 0.5) * Math.PI) / 3
        const r = 0.47 + 0.73 * rand()
        const u = r * Math.cos(a),
          v = r * Math.sin(a)
        position.setXYZ(j + 1, radius * u, 0.00078 + rise * (j === 4 ? 0.716 : 0.174) * rand(), width * v)
        uv.setXY(j + 1, 0.5 + 0.4 * u, 0.5 + 0.4 * v)
      }
      g.computeVertexNormals()
      k.at([x, 0, z], angle, () => {
        k.shade([0.0008, 0.00042, 0.0002], radius * 1.63, width * 1.5, 0.0021, 0.627, up, 0.6)
        k.add(g, [0, 0, 0], [1, 1, 1], paints[Math.floor(rand() * paints.length)], 0)
      })
    }
  })
  g.dispose()
}

// A strip cut unevenly across its width, with its dry end peeling up.
// Local +Z is out from the wall for a peel, up from the floor for tape.
export function peel(k: Kit, p: V, hang: boolean, span: number, width: number, seed: number) {
  const rand = seeded(seed)
  const g = new T.PlaneGeometry(1, 1, 3, 10)
  const pos = g.attributes.position
  for (let row = 0; row <= 10; row++) {
    const t = row / 10,
      ripple = width * (rand() - 0.5)
    for (let s = 0; s < 4; s++) {
      const u = s / 3
      const lift = hang ? 0.022 * t * t : 0.012 * t ** 4
      const terminate = width * (rand() - 0.5) * (row === 10 ? 0.46 : 0.053)
      pos.setXYZ(
        row * 4 + s,
        (u - 0.5) * width + 0.21 * ripple + 0.124 * width * Math.sin(t * 5.2) + 0.003 * rand(),
        -span * t + terminate,
        0.00126 + lift * (0.613 + 0.744 * u) + 0.0022 * t * rand()
      )
    }
  }
  g.computeVertexNormals()
  k.at(p, hang ? [0, 0, 0.046] : [-Math.PI / 2, 0, -0.89], () => {
    k.add(g, [0, 0, 0], [1, 1, 1], hang ? 0xc7b889 : 0x9e7851, 0)
    k.shade([0.003, -span * 0.51, 0.00056], width, span, 0.006, hang ? 0.47 : 0.614, [0, 0, 0], 0.24)
  })
  g.dispose()
}
