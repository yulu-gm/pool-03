import { Joinery, k, PI, sin, cos, type V } from './kit.ts'
import { bronze, coal, gold, ivory } from './structure.ts'

// A shallow quarter round at each corner of the laminate, with a
// separate edge band. Texture coordinates stay local to each tabletop.
export function slab(g: Joinery, table: number, tint: number) {
  const chair = table < 0
  const x = chair ? 0.22 : 0.462,
    z = chair ? 0.213 : 0.446
  const r = chair ? 0.053 : 0.038,
    y = chair ? 0.459 : 0.765
  const h = chair ? 0.044 : 0.064
  const band = chair ? tint : 0x673e32
  const m = chair ? k.enamel : k.laminate
  const center: V = [0, y, 0]
  const steps = chair ? 2 : 3
  function point(i: number, t: number, b = 0): V {
    const angle = (Math.floor(i / (steps + 1)) * PI) / 2
    const a = angle + ((i % (steps + 1)) * PI) / (2 * steps)
    return [
      Math.sign(sin(angle + 0.5)) * (x - r) + (r + b) * sin(a),
      t,
      Math.sign(cos(angle + 0.5)) * (z - r) + (r + b) * cos(a),
    ]
  }
  const n = 4 * (steps + 1)
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    const a = point(i, y, -0.006),
      b = point(j, y, -0.006)
    const u = table * 4
    g.panel(center, a, b, b, tint, m, undefined, [u, 0, u + a[0], a[2], u + b[0], b[2], u + b[0], b[2]])
    g.panel(point(i, y - 0.007), point(j, y - 0.007), b, a, tint, k.enamel)
    g.panel(
      point(i, y - h),
      point(j, y - h),
      point(j, y - 0.007),
      point(i, y - 0.007),
      band,
      chair ? k.enamel : k.wood
    )
    if (!chair)
      g.panel(
        point(i, y - 0.033, 0.002),
        point(j, y - 0.033, 0.002),
        point(j, y - 0.023, 0.002),
        point(i, y - 0.023, 0.002),
        0x987859,
        k.brass
      )
  }
  g.flat(-x, x, -z + r, z - r, y - h, bronze, k.wood, true)
}

// Pressed backrest with a hand hole and a curved plywood return. The
// existing tubular legs meet the two rivets just below the cutout.
export function back(g: Joinery, tint: number) {
  const at = (x: number, y: number, rear = false): V => [
    x,
    y,
    -0.185 + x * x * 0.842 - (y - 0.653) * 0.139 - (rear ? 0.023 : 0),
  ]
  const xs = [-0.229, -0.178, -0.069, 0.069, 0.178, 0.229]
  for (let i = 1; i < xs.length; i++) {
    const a = xs[i - 1],
      b = xs[i]
    const top = (x: number) => (Math.abs(x) > 0.211 ? 0.812 : 0.851)
    const low = (x: number) => (Math.abs(x) > 0.211 ? 0.656 : 0.624)
    const piece = (l: number, r: number, u: number, v: number) => {
      g.panel(at(a, l), at(b, r), at(b, v), at(a, u), tint, k.enamel)
      g.panel(at(b, r, true), at(a, l, true), at(a, u, true), at(b, v, true), tint, k.enamel)
      g.panel(at(a, u), at(b, v), at(b, v, true), at(a, u, true), tint, k.enamel)
      g.panel(at(a, l, true), at(b, r, true), at(b, r), at(a, l), bronze, k.steel)
    }
    if (i !== 3) piece(low(a), low(b), top(a), top(b))
    else {
      piece(low(a), low(b), 0.757, 0.757)
      piece(0.794, 0.794, top(a), top(b))
    }
  }
  for (const s of [-1, 1]) {
    const x = s * 0.229
    const near = s > 0
    g.panel(at(x, 0.656, !near), at(x, 0.656, near), at(x, 0.812, near), at(x, 0.812, !near), tint, k.enamel)
    const inside = s * 0.069
    g.panel(
      at(inside, 0.757, near),
      at(inside, 0.757, !near),
      at(inside, 0.794, !near),
      at(inside, 0.794, near),
      tint,
      k.enamel
    )
    const u = s * 0.19
    g.box(u, 0.708, -0.192, 0.029, 0.096, 0.041, bronze, k.steel)
    for (const y of [0.683, 0.739]) {
      const z = at(u, y)[2]
      g.rod([u, y, z - 0.006], [u, y, z + 0.006], 0.007, 0xae9b78, k.steel, 6, 0.006, true)
    }
    g.rod([s * 0.206, 0.37, -0.149], [s * 0.206, 0.376, 0.142], 0.012, bronze, k.steel, 5)
  }
}

export function soda(g: Joinery) {
  // Removable steel drip tray, five differently faded beverage tabs
  // and the short amber wash from the advertising panel overhead.
  g.detail(5, () => {
    g.box(3.21, 1.114, -0.041, 1.133, 0.098, 0.188, 0x726d67, k.steel)
    g.box(3.21, 1.168, -0.034, 1.127, 0.017, 0.183, coal, k.rubber)
    for (let i = -20; i <= 20; i++)
      g.flat(3.203 + i * 0.027, 3.217 + i * 0.027, -0.107, 0.047, 1.179, 0x8a8279, k.steel)
    for (let i = 0; i < 5; i++) {
      const x = 3.21 + (i - 2) * 0.209
      const label = [0x872b22, 0xcaa468, 0x697963, 0x385753, 0x904724][i]
      g.box(x, 1.518, -0.056, 0.157, 0.088, 0.101, 0x585450, k.steel)
      g.front(x, 1.511, -0.003, 0.131, 0.054, label, k.paint)
      g.front(x, 1.511, 0, 0.067, 0.009, 0xefe3bb, k.paint)
      g.rod([x, 1.432, -0.048], [x, 1.488, -0.048], 0.016, coal, k.rubber, 7, 0.028)
      g.box(x, 1.278, -0.061, 0.052, 0.019, 0.084, 0x9a9487, k.steel)
    }
    g.flat(2.671, 3.745, -0.104, -0.019, 1.543, 0xffcd89, k.bulb, true, 0.53)
    g.lamp(3.21, 1.459, -0.012, 0xffdca6, 0.023, 0.51, -1)
  })
}

// The corners of the wet paper are raised off the tray. This is a
// small silhouette in the lower part of a wide camcorder frame.
export function tray(g: Joinery, i: number) {
  const red = i === 3 || i === 6 ? 0x42625c : 0x8a3727
  g.box(0, 0, 0, 0.462, 0.018, 0.338, red, k.rubber)
  for (const s of [-1, 1]) {
    g.box(s * 0.223, 0.015, 0, 0.012, 0.029, 0.338, red, k.rubber)
    g.box(0, 0.015, s * 0.166, 0.456, 0.029, 0.009, red, k.rubber)
  }
  if (i !== 0) {
    g.panel(
      [-0.197, 0.014, 0.073],
      [-0.079, 0.013, 0.118],
      [-0.054, 0.011, -0.011],
      [-0.155, 0.013, -0.082],
      0xbcaf95,
      k.cloth
    )
    g.panel(
      [-0.155, 0.013, -0.082],
      [-0.054, 0.011, -0.011],
      [-0.032, 0.034, -0.044],
      [-0.147, 0.023, -0.116],
      0xc6b79a,
      k.cloth
    )
  }
  if (i === 5) return
  g.place(i === 3 ? 0.033 : 0.123, 0.009, i === 3 ? 0.046 : -0.086, i, () => {
    g.lathe(
      0,
      0,
      [
        [0, 0.034],
        [0.141, 0.047],
        [0.144, 0.051],
        [0.15, 0.049],
        [0.151, 0],
      ],
      ivory,
      k.enamel,
      12
    )
    g.lathe(
      0,
      0,
      [
        [0.052, 0.04],
        [0.081, 0.043],
      ],
      red,
      k.paint,
      12
    )
    g.lathe(
      0,
      0,
      [
        [0.092, 0.044],
        [0.098, 0.0446],
      ],
      gold,
      k.paint,
      12
    )
    g.rod([0, 0.14, 0], [0.02, 0.213, 0.012], 0.004, 0xc48956, k.enamel)
  })
}
