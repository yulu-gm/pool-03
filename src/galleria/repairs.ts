import { type V, Joinery, k, random, PI, sin, cos, plus, scale, sub, cross, unit } from './kit.ts'

// Two missing 2 by 4 foot ceiling tiles over the back of the escalator.
// Cut the actual opening in the suspended ceiling. Wiring, supports and
// the upper slab all share the same traced light as the surviving tiles.
const left = -12.13,
  right = -9.704,
  back = -8.512,
  front = -7.904
const steel = 0x776f61,
  dark = 0x2f302d,
  plaster = 0xb8b5a1,
  kraft = 0x887454
export function serviceBay(g: Joinery, a: number, b: number, c: number, d: number, y: number) {
  for (const span of [
    [a, left, c, d],
    [left, right, c, back],
    [left, right, front, d],
    [right, b, c, d],
  ])
    g.flat(span[0], span[1], span[2], span[3], y, 0xb2b0a6, k.ceiling, true)
  g.detail(7, () => {
    const L = right - left,
      W = front - back,
      x = (left + right) * 0.5,
      z = (back + front) * 0.5
    g.flat(left, right, back, front, y + 0.402, 0x474339, k.paint, true)
    for (const s of [-1, 1]) {
      g.wall(x, y + 0.201, z + s * W * 0.5, L, 0.402, s > 0 ? PI : 0, 0x665945, k.cement)
      g.wall(x + s * L * 0.5, y + 0.201, z, W, 0.402, -s * PI * 0.5, 0x595146, k.cement)
      g.box(x, y - 0.01, z + s * W * 0.5, L + 0.06, 0.028, 0.032, steel, k.steel)
      g.box(x + s * L * 0.5, y - 0.01, z, 0.032, 0.028, W - 0.032, steel, k.steel)
      g.box(x + s * (L * 0.5 - 0.027), y + 0.072, z, 0.016, 0.147, W - 0.014, steel, k.steel)
      g.rod(
        [left, y + 0.24, z + s * 0.089],
        [right, y + 0.24, z + s * 0.089],
        0.069,
        s < 0 ? 0x524b3e : 0x787263,
        k.steel,
        10,
      )
    }
    for (let j = 0; j < 4; j++) {
      const at = x + (j - 1.5) * 0.632
      g.box(at, y + 0.132, z, 0.055, 0.041, W - 0.012, steel, k.steel)
      for (const s of [-1, 1])
        g.rod([at, y + 0.137, z + s * 0.225], [at, y + 0.409, z + s * 0.225], 0.005, dark, k.steel, 5)
    }
    // A bent carrier still holds half a tile. The paper skin is lighter
    // than the exposed mineral core at the torn edge.
    const points: V[] = [
      [left + 0.02, y + 0.004, back + 0.034],
      [x - 0.013, y + 0.004, back + 0.034],
      [x - 0.027, y - 0.184, front - 0.166],
      [x - 0.372, y - 0.175, front - 0.219],
      [x - 0.49, y - 0.19, front - 0.181],
      [x - 0.584, y - 0.134, front - 0.211],
      [left + 0.082, y - 0.186, front - 0.211],
      [left + 0.026, y - 0.193, front - 0.199],
    ]
    const top = points.map((p) => plus(p, [0, 0.017, 0.009]))
    const root = points[0],
      crown = top[0]
    for (let j = 1; j < points.length - 1; j++) {
      const down: V = [0, -0.901, -0.433],
        up = scale(down, -1)
      g.panel(points[j], points[j + 1], root, root, plaster, k.render, [down, down, down, down])
      g.panel(top[j + 1], top[j], crown, crown, 0x5a544b, k.render, [up, up, up, up])
    }
    for (let j = 0; j < points.length; j++) {
      const i = (j + 1) % points.length
      g.panel(points[j], top[j], top[i], points[i], kraft, k.render)
    }
    g.rod(
      [x, y - 0.001, back + 0.032],
      [x + 0.026, y - 0.177, front - 0.031],
      0.015,
      steel,
      k.steel,
      6,
      0.014,
      true,
    )
    g.rod(
      [x + 0.026, y - 0.177, front - 0.031],
      [x + 0.049, y - 0.194, front + 0.06],
      0.011,
      steel,
      k.enamel,
      6,
      0.011,
      true,
    )
    for (const at of [-11.512, -10.281]) {
      g.box(at, 4.655, -7.673, 0.059, 0.03, 0.43, dark, k.steel)
      g.box(at, 4.58, -7.444, 0.067, 0.167, 0.033, steel, k.steel)
      g.rod([at, 4.496, -7.451], [at, 4.496, -7.336], 0.043, steel, k.steel, 9, 0.042, true)
    }
  })
}

// Parallel-transport the section along the hanging cable. A seamless skin
// catches a single highlight even at the bottom of a tight bend.
function loom(g: Joinery, curve: (t: number) => V, r: number, colour: number, N = 25) {
  const samples = Array.from({ length: N + 1 }, (_, i) => curve(i / N))
  let across: V = [0, 0, 1]
  const sections = samples.map((at, i) => {
    const axial = unit(sub(samples[Math.min(i + 1, N)], samples[Math.max(0, i - 1)]))
    const v = unit(cross(axial, across))
    across = unit(cross(v, axial))
    return Array.from({ length: 6 }, (_, j) => {
      const a = (j * PI) / 3
      const n = plus(scale(across, cos(a)), scale(v, sin(a)))
      return { p: plus(at, scale(n, r)), n }
    })
  })
  for (let j = 1; j <= N; j++)
    for (let i = 0; i < 6; i++) {
      const h = (i + 1) % 6
      const a = sections[j - 1][i],
        b = sections[j - 1][h],
        c = sections[j][h],
        d = sections[j][i]
      g.panel(a.p, b.p, c.p, d.p, colour, k.rubber, [a.n, b.n, c.n, d.n])
    }
}
export function stripped(g: Joinery) {
  g.group('repair')
  g.detail(3, () => {
    for (let j = 0; j < 3; j++) {
      loom(
        g,
        (t) => [-11.46 + t * 1.997, 4.802 - 0.293 * t - 0.149 * sin(PI * t), -8.122 + t * 0.846 + j * 0.03],
        0.012,
        j === 0 ? 0x282827 : 0x51473d,
        13,
      )
      loom(
        g,
        (t) => {
          const loop = sin(t * PI)
          return [
            -9.463 + 1.105 * t + 0.081 * j * loop,
            4.509 - 0.052 * t - (0.738 + j * 0.196) * loop,
            -7.276 + t * -0.309 + loop * (0.15 + j * 0.031) + 0.03 * j * (1 - t),
          ]
        },
        j === 1 ? 0.016 : 0.011,
        j === 0 ? 0x272826 : j === 1 ? 0x393631 : 0x654035,
      )
    }
    g.box(-9.467, 4.541, -7.321, 0.074, 0.096, 0.201, steel, k.enamel)
    loom(
      g,
      (t) => [-8.36 - 0.196 * sin(3.24 * t), 4.451 - 1.65 * t, -7.584 + 0.177 * t + 0.056 * sin(t * 8.1)],
      0.009,
      0x232525,
    )
    g.box(-8.34, 2.78, -7.355, 0.034, 0.055, 0.034, 0x504839, k.rubber)
    g.rod([-8.358, 4.457, -7.585], [-8.358, 4.456, -7.769], 0.049, 0x5f574f, k.steel, 8, 0.056, true)
    g.box(-8.358, 4.431, -7.681, 0.084, 0.164, 0.127, steel, k.steel)
    // The stripped lengths return through the saddle at the column.
    for (let j = 0; j < 2; j++) {
      loom(
        g,
        (t) => [
          -8.358 - 0.013 * j + 0.982 * t,
          4.455 + 0.207 * t - 0.336 * sin(PI * t),
          -7.589 + 0.032 * j + 0.327 * sin(PI * t) - 0.073 * t,
        ],
        0.011,
        0x3d3a32,
        14,
      )
    }
    g.box(-7.379, 4.648, -7.656, 0.103, 0.039, 0.133, 0x61594d, k.enamel)
  })
}

// Brittle porcelain and torn ceiling board gather at the edges of the
// walking line. Keep every fragment on the floor, with its own thickness
// and exposed core. No crossed cards or second coplanar tile layer.
export function spalls(g: Joinery) {
  const r = random(2607)
  type Piece = [x: number, z: number, r: number]
  const used: Piece[] = []
  const groups = [
    [-13.95, 4.64, 0.218, 0.903, 23],
    [-12.2, 4.139, 1.18, 0.36, 21],
    [-10.138, -8.49, 1.464, 0.649, 21],
    [-8.811, -8.061, 0.431, 0.387, 9],
    [7.471, 6.472, 0.928, 0.525, 22],
    [2.29, -3.413, 0.523, 0.261, 11],
  ]
  g.detail(4, () => {
    for (const [x, z, sx, sz, count] of groups) {
      const board = z < -7
      for (let i = 0; i < count; i++) {
        const radius = i === 0 ? 0.152 : 0.017 + 0.096 * r() ** 2.36
        const thick = 0.004 + r() * 0.0068
        let X = 0,
          Z = 0,
          ok = false
        for (let trial = 0; trial < 12 && !ok; trial++) {
          X = x + sx * (r() * 2 - 1)
          Z = z + sz * (r() * 2 - 1)
          ok = used.every(([a, b, d]) => Math.hypot(a - X, b - Z) > d + radius)
          ok &&= Math.abs(X + 12.7) > 1 + radius || Math.abs(Z - 5.48) > 1 + radius
          ok &&= Math.abs(X + 8.4) > 0.359 + radius || Math.abs(Z + 7.98) > 0.359 + radius
        }
        if (!ok) continue
        used.push([X, Z, radius])
        const n = r() < 0.43 ? 3 : 4
        const span = 0.23 + r() * 0.621
        const tilt = 0.028 * r()
        const offset = PI * 2 * r()
        const verts = Array.from({ length: n }, (_, j): V => {
          const a = ((j + r() * 0.414) * PI * 2) / n + offset
          return [radius * sin(a), thick + tilt * radius * (1 + sin(a)), radius * span * cos(a)]
        })
        if (n === 3) verts.push(verts[2])
        const base = verts.map(([a, , b]): V => [a, 0.0004, b])
        g.place(X, 0, Z, 0.1 + PI * r(), () => {
          for (let j = 0; j < n; j++) {
            const h = (j + 1) % n
            g.panel(base[j], base[h], verts[h], verts[j], board ? kraft : 0x8b8072, k.render)
          }
          g.panel(
            verts[0],
            verts[1],
            verts[2],
            verts[3],
            r() < 0.38 ? 0x797566 : board ? 0xc7c6b4 : 0xb7b6b1,
            k.enamel,
          )
        })
      }
    }
  })
}
