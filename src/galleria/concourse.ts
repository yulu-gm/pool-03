import { Joinery, k, PI, sin, cos, TAU, type V } from './kit.ts'
import { columns, EDGE, VOID } from './plan.ts'

const plaster = 0xd7d1c0,
  champagne = 0x9b8767,
  dark = 0x514940

// In section the warm fluorescent raceway is a J. Neither the tube nor
// its reflection can be seen at eye level. The light is traced onto the
// plaster and then out into the court. A negative lamp cosine selects
// a physical strip (X or Z) in the offline solver.
export function raceways(g: Joinery) {
  g.group('coves')
  for (const s of [-1, 1]) {
    const stops: number[][] = []
    for (const bay of [-1, 0, 1]) {
      for (const j of [-1, 1]) {
        const at = (2 * VOID * bay) / 3 + j * 1.054
        stops.push([at - 0.164, at + 0.164])
      }
    }
    stops.unshift([-VOID, -VOID + 0.078])
    stops.push([VOID - 0.078, VOID])
    for (let i = 1; i < stops.length; i++) {
      const a = stops[i - 1][1],
        b = stops[i][0],
        x = (a + b) / 2,
        w = b - a
      g.place(x, 0, (EDGE - 0.014) * s, s < 0 ? 0 : PI, () => {
        g.detail(22, () => {
          // Butt joints at the top of the shelf. Each end cap spans
          // only the clear distance between the two upstands.
          g.box(0, 10.2345, -0.02225, w, 0.417, 0.0535, plaster, k.render, 13)
          g.box(0, 9.957, 0.239, w, 0.138, 0.576, plaster, k.render)
          g.box(0, 10.071, 0.486, w, 0.09, 0.082, 0xcac4b6, k.render, 31)
          g.box(0, 9.911, 0.5365, w, 0.034, 0.019, champagne, k.brass)
          for (const d of [-1, 1]) {
            g.box(d * (w / 2 - 0.031), 10.2345, 0.22475, 0.062, 0.417, 0.4405, plaster, k.render, 15)
          }
        })
        const outage = s > 0 ? i === 3 : i === 7 || i === 1
        if (outage) return
        const cool = s < 0 && i === 5
        g.lamp(0, 10.101, 0.254, cool ? 0xb7deed : 0xffd593, cool ? 0.059 : 0.116, w / 2 - 0.124, -1)
      })
    }
    // The load path continues across the narrow gap between each ceiling
    // beam and the gallery. The older painted capitals remain beneath it.
    g.detail(6, () => {
      for (const bay of [-1, 0, 1])
        for (const j of [-1, 1]) {
          const at = (2 * VOID * bay) / 3 + j * 1.054
          g.box(at, 9.975, 7.482 * s, 0.349, 0.47, 0.242, 0xbdbbaa, k.render)
        }
      for (const x of columns) {
        g.place(x, 0, 7.98 * s, s < 0 ? 0 : PI, () => {
          g.box(0, 9.66, 0.183, 0.714, 0.154, 1.074, plaster, k.render)
          g.box(0, 9.564, 0, 0.7, 0.039, 0.699, champagne, k.brass)
          g.box(0, 9.97, 0.181, 0.722, 0.475, 1.084, 0xd2cbb8, k.render)
          for (const d of [-1, 1]) {
            if (Math.abs(x - s * d * 1.526) > 16.4) continue
            const left = d < 0 ? -1.524 : 0.361,
              right = d < 0 ? -0.361 : 1.524
            const tip = (u: number, t: number, z: number): V => [
              u,
              9.757 + (Math.abs(u) - 0.361) * 0.378 + 0.176 * t,
              z,
            ]
            const a = tip(left, 0, 0.551),
              b = tip(right, 0, 0.551)
            const c = tip(right, 1, 0.551),
              e = tip(left, 1, 0.551)
            const r = tip(left, 0, 0.124),
              t = tip(right, 0, 0.124)
            g.panel(a, b, c, e, plaster, k.render)
            g.panel(r, t, b, a, 0xc4c2b5, k.render)
            g.panel(t, r, tip(left, 1, 0.124), tip(right, 1, 0.124), plaster, k.render)
          }
        })
      }
    })
  }
}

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

// Small scale fastenings break the long, straight run of enamel without
// adding collision geometry on the public side of the guard.
export function collars(g: Joinery, u: number, i: number) {
  g.box(u, 1.013, 0, 0.062, 0.038, 0.065, dark, k.steel)
  g.box(u, 0.098, 0, 0.067, 0.017, 0.069, 0x978e7b, k.steel)
  if (i > 0 && i % 3 === 0)
    g.rod([u - 0.039, 1.045, 0], [u + 0.039, 1.045, 0], 0.039, champagne, k.brass, 8, 0.039, true, true)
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
