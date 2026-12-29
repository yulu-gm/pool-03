import * as T from 'three'
import type { V } from './plan'
type Put = (piece: T.BufferGeometry, tint: number, kind: number, p?: V, turn?: V) => void
const { sin, cos, PI, abs, pow } = Math
// Four separate lasts, in local metres about the ankle. The narrow waist
// sits on the inside edge, not symmetrically on both sides of the foot.
export function workShoe(put: Put, side: number, facets: number) {
  const count = facets * 2
  const shape = (v: number, n: number) => Math.sign(v) * pow(abs(v), n)
  function last(bands: [number, number, number, number][], color: number, finish: number) {
    const v: number[] = [],
      ix: number[] = []
    for (let i = 0; i < bands.length; i++) {
      const [y, rx, back, front] = bands[i]
      for (let j = 0; j < count; j++) {
        const a = (j * PI * 2) / count
        const z = front + (back - front) * (0.5 + 0.5 * shape(cos(a), 0.721))
        const toe = T.MathUtils.smoothstep(-z, 0.075, 0.191)
        const arch = Math.exp(-Math.pow((z + 0.031) * 29, 2))
        const outside = sin(a) * side
        const width = rx * (1 - arch * (outside < 0 ? 0.133 : 0.052) + 0.042 * toe)
        const x = width * shape(sin(a), 0.739) - 0.009 * toe * side
        const up = 0.016 * toe * toe + 0.005 * arch
        v.push(x, y + up, z)
        if (i) {
          const l = (i - 1) * count + j,
            r = (i - 1) * count + ((j + 1) % count)
          ix.push(l, r, l + count, r, r + count, l + count)
        }
      }
    }
    const end = count * (bands.length - 1)
    for (let j = 1; j < count - 1; j++) ix.push(0, j + 1, j, end, end + j, end + j + 1)
    const piece = new T.BufferGeometry()
    piece.setAttribute('position', new T.Float32BufferAttribute(v, 3))
    piece.setIndex(ix)
    piece.computeVertexNormals()
    put(piece, color, finish)
  }
  last(
    [
      [-0.083, 0.056, 0.074, -0.188],
      [-0.08, 0.061, 0.078, -0.194],
      [-0.062, 0.062, 0.08, -0.195],
      [-0.058, 0.06, 0.077, -0.193],
    ],
    0x282524,
    10
  )
  last(
    [
      [-0.059, 0.061, 0.08, -0.196],
      [-0.056, 0.063, 0.08, -0.197],
      [-0.051, 0.063, 0.08, -0.197],
      [-0.048, 0.057, 0.078, -0.188],
    ],
    0x674932,
    11
  )
  last(
    [
      [-0.052, 0.06, 0.078, -0.19],
      [-0.041, 0.059, 0.076, -0.192],
      [-0.02, 0.056, 0.073, -0.187],
      [-0.008, 0.053, 0.072, -0.168],
      [-0.002, 0.051, 0.07, -0.14],
      [0.007, 0.049, 0.069, -0.114],
      [0.029, 0.048, 0.067, -0.087],
      [0.047, 0.055, 0.065, -0.066],
      [0.075, 0.055, 0.063, -0.057],
      [0.109, 0.054, 0.06, -0.053],
    ],
    0x513827,
    9
  )
  last(
    [
      [0.088, 0.057, 0.062, -0.061],
      [0.097, 0.058, 0.064, -0.063],
      [0.113, 0.052, 0.056, -0.054],
    ],
    0x2a221c,
    10
  )
  const cord = (points: V[], width: number, ink: number, finish = 12, segments = 7) => {
    const spline = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
    put(new T.TubeGeometry(spline, segments, width, facets > 10 ? 6 : 4, false), ink, finish)
  }
  // Curled toe cap seam, two stitched facings and flat crossed laces.
  cord(
    [
      [-0.051, -0.028, -0.144],
      [-0.043, -0.008, -0.141],
      [0, 0.005, -0.14],
      [0.042, -0.006, -0.147],
      [0.052, -0.026, -0.141],
    ],
    0.0014,
    0x89705a,
    11,
    15
  )
  for (const s of [-1, 1])
    cord(
      [
        [s * 0.031, 0.002, -0.14],
        [s * 0.029, 0.017, -0.104],
        [s * 0.032, 0.043, -0.073],
        [s * 0.036, 0.064, -0.05],
      ],
      0.0023,
      0x382518,
      9
    )
  for (let i = 0; i < 5; i++) {
    const z = -0.122 + i * 0.0139,
      y = 0.0086 + i * 0.0096
    for (const sign of [-1, 1]) {
      const x = 0.0234 * sign
      put(new T.TorusGeometry(0.0043, 0.00131, 4, 8), 0x907049, 11, [x, y, z], [-0.58, 0, 0])
      if (i < 4)
        cord(
          [
            [x, y, z],
            [x * 0.6, y + 0.0054, z + 0.002],
            [-x * 0.6, y + 0.014, z + 0.012],
            [-x, y + 0.0096, z + 0.0139],
          ],
          0.0026,
          i % 2 ? 0x352d26 : 0x3f3325
        )
    }
  }
  cord(
    [
      [0.023, 0.047, -0.067],
      [-0.023, 0.058, -0.074],
      [-0.046, 0.058, -0.091],
      [-0.018, 0.067, -0.089],
      [0.018, 0.065, -0.067],
      [0.043, 0.049, -0.07],
      [0.027, 0.058, -0.093],
      [0, 0.063, -0.077],
    ],
    0.00225,
    0x392d20,
    12,
    23
  )
}
