import { Joinery, k, PI, sin, cos, TAU, type V } from './kit.ts'

const plaster = 0xd7d1c0,
  champagne = 0x9b8767,
  dark = 0x514940

// Reuse vertex irradiance at a common meeting point. Independent samples
// at the same normal used to leave a visible grid on these paint drums.
function cylinder(g: Joinery) {
  const rows = [
    0.159, 0.196, 0.298, 0.517, 0.916, 1.323, 1.773, 2.251, 2.713, 3.087, 3.473, 3.832, 4.118, 4.356, 4.494,
    4.551,
  ]
  const slices = 24,
    samples: number[][] = []
  const normals = Array.from(
    { length: slices },
    (_, i): V => [sin((TAU * i) / slices), 0, cos((TAU * i) / slices)]
  )
  for (let j = 1; j < rows.length; j++) {
    for (let i = 0; i < slices; i++) {
      const k1 = (i + 1) % slices
      const a = normals[i],
        b = normals[k1]
      const point = (n: V, y: number): V => [n[0] * 0.315, rows[y], n[2] * 0.315]
      g.panel(point(a, j - 1), point(b, j - 1), point(b, j), point(a, j), 0xc4bfb2, k.drum, [a, b, b, a])
      const xy = g.q.light,
        start = (j - 1) * slices
      let at = xy.length - 8
      for (const key of [i, k1, k1 + slices, i + slices]) {
        const uv = (samples[start + key] ??= [xy[at], xy[at + 1]])
        xy[at++] = uv[0]
        xy[at++] = uv[1]
      }
    }
  }
}

// Rolled stainless boots and dark neoprene gaskets. Socket plates are
// only fitted on the service faces of the columns near the seating.
export function pier(g: Joinery, x: number, side: number) {
  cylinder(g)
  g.detail(5, () => {
    g.lathe(
      0,
      0,
      [
        [0.011, 0.359],
        [0.027, 0.359],
        [0.034, 0.35],
      ],
      dark,
      k.rubber,
      24
    )
    g.lathe(
      0,
      0,
      [
        [0.133, 0.35],
        [0.161, 0.35],
        [0.165, 0.323],
      ],
      champagne,
      k.steel,
      24
    )
    g.lathe(
      0,
      0,
      [
        [0.165, 0.322],
        [0.177, 0.322],
        [0.181, 0.316],
      ],
      dark,
      k.rubber,
      24
    )
    g.lathe(
      0,
      0,
      [
        [4.492, 0.315],
        [4.498, 0.327],
        [4.521, 0.327],
      ],
      dark,
      k.steel,
      24
    )
    g.lathe(
      0,
      0,
      [
        [4.516, 0.327],
        [4.55, 0.352],
        [4.67, 0.352],
      ],
      plaster,
      k.enamel,
      24
    )
    if (Math.abs(x) !== 8.4 && side * x >= 0) return
    g.place(0, 0, 0, side < 0 ? PI : 0, () => {
      g.box(0, 0.442, 0.315, 0.099, 0.149, 0.016, dark, k.steel)
      g.box(0, 0.442, 0.324, 0.092, 0.14, 0.008, 0xb7aa92, k.enamel)
      for (const y of [0.412, 0.472]) {
        g.rod([0, y, 0.328], [0, y, 0.333], 0.023, 0x90856a, k.enamel, 8, 0.021, true)
        for (const d of [-1, 1]) g.front(d * 0.008, y + 0.006, 0.334, 0.004, 0.011, 0x231e19)
        g.front(0, y - 0.008, 0.334, 0.006, 0.006, 0x231e19)
      }
    })
  })
}

// A removable face behind the sconce. The return plates around the lens
// stop the bright edges of the acrylic shining through the folded metal.
export function wallPlate(g: Joinery, side: number, active: boolean) {
  g.place(0, 0, 0, side > 0 ? PI : 0, () => {
    g.detail(11, () => {
      g.box(0, 3.058, 0.373, 0.312, 0.905, 0.091, dark, k.steel)
      g.box(0, 2.616, 0.459, 0.267, 0.043, 0.257, dark, k.brass)
      g.box(0, 2.674, 0.46, 0.246, 0.074, 0.217, champagne, k.brass)
      for (const d of [-1, 1]) {
        g.box(d * 0.117, 3.079, 0.485, 0.017, 0.787, 0.158, champagne, k.brass)
        g.box(d * 0.211, 2.066, 0.349, 0.049, 0.104, 0.038, champagne, k.brass)
        if (active) g.front(d * 0.137, 3.069, 0.425, 0.016, 0.746, 0xfed99d, k.bulb, 0.59)
      }
    })
  })
}

// A battery pack mounted to the underside of the soffit above the
// north concourse. During a power cut the two heads light the escape
// aisle in opposite directions. The sealed beams stay dark otherwise.
export function emergency(g: Joinery) {
  g.detail(4, () => {
    g.place(-0.552, 10.45, -10.47, 0, () => {
      g.box(0, -0.052, 0, 0.357, 0.107, 0.186, 0x928b79, k.enamel)
      g.box(0, -0.104, 0, 0.361, 0.023, 0.19, 0x656259, k.steel)
      for (const side of [-1, 1]) {
        const p: V = [0.177 * side, -0.119, 0]
        const q: V = [0.261 * side, -0.184, 0]
        g.rod([0.142 * side, -0.078, 0], p, 0.024, dark, k.steel)
        g.rod(p, q, 0.042, 0x524e41, k.steel, 10, 0.074, true)
        g.rod(q, [0.271 * side, -0.191, 0], 0.062, 0x9d8e74, k.backup, 10, 0.06, true)
        g.lamp(0.338 * side, -0.248, 0, 0xffdfb7, 0.921, 0.053, side < 0 ? 3 : 4)
      }
    })
  })
}
