import * as T from 'three'
import { type Kit, pi, X, up } from './workshop'

// A closed skirt. All four pieces share their corner vertices, including
// the hem elevation. The return under the table keeps the white infill
// out of the narrow gap between the hem and the ground.
export function skirt(k: Kit, w: number, d: number, top: number, base: number, color: number) {
  const geom = new T.BufferGeometry()
  const points: number[] = [],
    coords: number[] = [],
    index: number[] = []
  const rows = 10
  const tau = Math.PI * 2
  for (let side = 0; side < 4; side++) {
    const wide = side % 2 === 1 ? d : w,
      deep = side % 2 === 1 ? w : d
    const folds = Math.round(wide * 10.83),
      steps = folds * 10
    const angle = (side * pi) / 2
    for (let i = 0; i < steps; i++) {
      const u = i / steps,
        rim = Math.min(u, 1 - u) * wide * 2
      const gathered = T.MathUtils.smoothstep(rim, 0, 0.097)
      const p = u * folds * tau
      const low =
        0.025 + 0.008 * Math.sin(4 * tau * u + side) * gathered + 0.004 * Math.sin(0.67 * p) * gathered
      for (let j = 0; j <= rows; j++) {
        const f = j / rows
        const a =
          p +
          0.21 * Math.sin(p * 0.317 + f * 2.177) +
          0.34 * Math.sin(p * 0.122 - f * 1.86) +
          0.23 * Math.sin(f * 6.72 + side)
        const wave = 0.48 + 0.36 * Math.cos(a) + 0.081 * Math.sin(a * 2.26) + 0.088 * Math.sin(0.37 * a)
        const offset = 0.005 + (0.012 + 0.031 * f) * wave
        const corner = 0.01 + 0.015 * f
        const x = (u * 2 - 1) * (wide + corner)
        const z = deep + T.MathUtils.lerp(corner, offset, gathered)
        const y = T.MathUtils.lerp(top, base + low, f)
        points.push(x * Math.cos(angle) + z * Math.sin(angle), y, -x * Math.sin(angle) + z * Math.cos(angle))
        coords.push(0.5 + gathered * (wave - 0.5), f)
      }
    }
  }
  const n = points.length / 3
  for (let i = 0; i < n; i += rows + 1)
    for (let j = 0; j < rows; j++) {
      const a = i + j,
        b = (a + rows + 1) % n
      index.push(a, a + 1, b, b, a + 1, b + 1)
    }
  geom.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geom.setAttribute('uv', new T.Float32BufferAttribute(coords, 2))
  geom.setIndex(index)
  geom.computeVertexNormals()
  k.add(geom, X, [1, 1, 1], color, 61)
  geom.dispose()
  k.box([0, base + 0.024, 0], [2 * w + 0.003, 0.048, 2 * d + 0.003], 0x2b221d, 6)
  k.shade([0, base + 0.00078, 0], w * 2 + 0.057, d * 2 + 0.057, 0.137, 0.771, up, 0.066)
}
