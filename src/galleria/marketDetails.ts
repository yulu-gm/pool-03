import { Joinery, k, PI, random, type V } from './kit.ts'
import { alley, east, lobby, vending, west } from './marketPlan.ts'

const tin = 0x87877b,
  brass = 0x94815c,
  black = 0x292b27,
  seal = 0x4a4a44,
  cream = 0xb6b398

// The first shop has a ticket wicket on the return. Its stone sill is
// level even though the stair below drops six risers to the market.
export function wicket(g: Joinery) {
  g.place(-32.445, lobby, 30.599, PI, () => {
    g.detail(13, () => {
      g.box(0, 0.105, 0.046, 1.786, 0.112, 0.107, 0x797565, k.stone, 61)
      g.box(0, 1.04, 0.016, 1.645, 1.728, 0.031, 0x666c68, k.shutter, 61)
      g.box(0, 0.202, 0.044, 1.628, 0.054, 0.055, seal, k.steel)
      g.box(0, 0.242, 0.073, 0.132, 0.043, 0.039, 0x494138, k.strike)
      for (const s of [-1, 1]) {
        g.box(s * 0.852, 1.033, 0.043, 0.067, 1.743, 0.079, 0x686661, k.strike, 61)
        g.box(s * 0.795, 1.026, 0.04, 0.029, 1.735, 0.033, black, k.rubber, 61)
        g.box(s * 0.832, 0.302, 0.087, 0.091, 0.132, 0.026, 0x817960, k.steel)
      }
      g.box(0, 2.095, 0.05, 1.782, 0.454, 0.095, seal, k.steel, 61)
      g.sign('kiosk3', 0, 2.094, 0.1, 1.694, 0.37, 392, 56, k.ink, 0xaca991)
      g.box(0, 2.391, 0.091, 1.812, 0.079, 0.177, 0x515449, k.steel)
      g.sign('closedMarket', -0.445, 1.17, 0.037, 0.367, 0.259, 182, 128, k.ink)
    })
  })
  // Feed over the corner. Wire saddles are paired on both sides of a
  // bend. Nothing continues past the face of the downstand.
  const y = -0.433
  g.rod([-34.98, y, alley], [west - 0.019, y, alley], 0.015, tin, k.steel, 7)
  for (const x of [-34.48, -33.119, -31.761])
    g.box(x, y + 0.001, alley, 0.029, 0.038, 0.073, brass, k.steel, 47)
  g.rod([west - 0.018, y + 0.004, alley], [west - 0.018, -0.951, alley], 0.014, tin, k.steel, 8)
  g.rod([west - 0.021, -0.932, alley], [west + 0.028, -0.978, alley], 0.013, tin, k.steel, 8)
  for (const q of [-1, 1])
    g.box(west - 0.018, -0.68 + 0.188 * q, alley, 0.039, 0.033, 0.076, 0x635c4b, k.steel, 55)
  for (const s of [-1, 1]) {
    const z = alley + s * 1.565
    g.rod([-33.391, -0.571, z], [west, -0.571, z], 0.026, seal, k.steel, 9)
    g.rod([-33.384, -0.621, z], [west, -0.621, z], 0.012, seal, k.steel, 8)
    for (const x of [-33.24, -32.56, -31.716])
      g.box(x, -0.592, z + s * 0.015, 0.043, 0.121, 0.057, 0x696253, k.steel)
  }
}

// Facing the stairs, a dead refrigerated cabinet. Small strips of
// illustration sit behind the fascia. The merchandise is actual geometry
// and has gaps where particular drinks have sold out.
export function cooler(g: Joinery) {
  g.place(vending.x, 0, vending.z, -PI / 2, () => {
    const dark = 0x253232,
      paint = 0x415550,
      cherry = 0x953228
    const step = 0.268
    g.detail(10, () => {
      g.box(0, 0.069, 0.387, 0.922, 0.138, 0.701, dark, k.rubber, 31)
      g.box(0, 1.022, 0.329, 0.997, 1.79, 0.666, paint, k.enamel, 63)
      g.box(0, 1.012, 0.687, 0.961, 1.722, 0.053, dark, k.steel)
      for (const s of [-1, 1]) {
        g.box(s * 0.489, 1.018, 0.727, 0.036, 1.778, 0.156, tin, k.strike)
        g.box(s * 0.465, 1.069, 0.784, 0.017, 1.645, 0.033, black, k.rubber)
        g.box(0, 1.018 + s * 0.873, 0.724, 0.959, 0.04, 0.146, tin, k.strike)
      }
      g.box(-0.073, 1.791, 0.751, 0.738, 0.151, 0.08, cherry, k.enamel)
      g.sign('fizz', -0.073, 1.79, 0.794, 0.707, 0.13, 320, 65, k.ink)
      g.box(-0.078, 1.291, 0.725, 0.742, 0.81, 0.026, 0x202425, k.steel)
      g.box(0.367, 1.031, 0.749, 0.16, 1.675, 0.104, 0x625e55, k.strike)
      g.box(0.377, 1.421, 0.809, 0.131, 0.448, 0.034, black, k.steel)
      g.box(0.378, 1.512, 0.823, 0.088, 0.186, 0.046, 0xa6a49b, k.strike)
      g.front(0.377, 1.54, 0.848, 0.054, 0.01, black, k.rubber)
      g.box(0.379, 1.283, 0.842, 0.069, 0.059, 0.04, tin, k.steel)
      g.box(0.375, 1.158, 0.825, 0.091, 0.055, 0.024, 0x171916, k.rubber)
      g.front(0.381, 1.159, 0.84, 0.073, 0.01, 0xb49d60, k.enamel)
      g.sign('exactChange', 0.372, 0.934, 0.805, 0.108, 0.166, 88, 128, k.ink)
      g.box(-0.071, 0.565, 0.737, 0.739, 0.603, 0.054, 0x777565, k.enamel)
      g.sign('cans', -0.079, 0.628, 0.769, 0.685, 0.424, 265, 162, k.ink)
      g.box(-0.07, 0.358, 0.756, 0.551, 0.139, 0.097, dark, k.rubber)
      g.box(-0.069, 0.374, 0.792, 0.499, 0.061, 0.048, 0x5d6363, k.strike)
      g.box(-0.068, 0.297, 0.808, 0.524, 0.018, 0.041, tin, k.steel)
      for (let i = 0; i < 4; i++) g.front(-0.074, 0.178 + i * 0.019, 0.723, 0.631, 0.009, seal, k.steel)
      const inks = [0x92362b, 0xbdb7a4, 0x293d60, 0xcd9940, 0x458662, 0xb49d63, 0x433e32, 0xafb0a5]
      for (let r = 0; r < 3; r++) {
        const y = 1.638 - r * step
        g.box(-0.069, y - 0.188, 0.773, 0.729, 0.064, 0.082, 0x676860, k.strike)
        for (let i = 0; i < 8; i++) {
          const x = -0.379 + i * 0.088,
            h = y - 0.146
          const empty = (r === 2 && i < 3) || (r === 1 && (i === 4 || i === 7))
          const ink = inks[(i + 3 * r) % 8]
          if (!empty) {
            g.lathe(
              x,
              0.781,
              [
                [h, 0.029],
                [h + 0.011, 0.035],
                [h + 0.133, 0.035],
                [h + 0.148, 0.027],
              ],
              ink,
              k.enamel,
              10,
            )
            g.lathe(
              x,
              0.781,
              [
                [h + 0.144, 0.029],
                [h + 0.154, 0.031],
                [h + 0.159, 0.001],
              ],
              tin,
              k.steel,
              10,
            )
            const [u0, v0, u1, , , , , v1] = g.card('pop' + ((i + 3 * r) % 8), 112, 118)
            const shift = 0.29 * Math.sin(i * 27.61 + r * 5.162)
            const pos = (n: number, y: number): V => {
              const theta = ((n - 2) * PI) / 5
              return [x + 0.0362 * Math.sin(theta), h + y, 0.781 + 0.0362 * Math.cos(theta)]
            }
            const u = (n: number) => u0 + (u1 - u0) * (0.11 + n * 0.194 + shift * 0.34)
            for (let j = 0; j < 4; j++) {
              const a = pos(j, 0.012),
                b = pos(j + 1, 0.012)
              g.panel(a, b, pos(j + 1, 0.131), pos(j, 0.131), 0xe0e0cf, k.ink, undefined, [
                u(j),
                v0,
                u(j + 1),
                v0,
                u(j + 1),
                v1,
                u(j),
                v1,
              ])
            }
          }
          g.box(x, y - 0.189, 0.819, 0.062, 0.027, 0.017, empty ? 0x503127 : 0x9f9c7d, k.enamel)
          g.sign(empty ? 'emptySlot' : 'sixDimes', x, y - 0.189, 0.829, 0.047, 0.019, 72, 30, k.ink)
        }
      }
      g.front(-0.071, 1.301, 0.836, 0.731, 0.801, 0x79847b, k.glass)
      // The compressor grille and folded hinge on the visible end.
      g.place(-0.501, 0.536, 0.36, -PI / 2, () => {
        g.front(0, 0, 0, 0.551, 0.339, dark, k.rubber)
        for (let j = 0; j < 10; j++) g.box(0, (j - 4.5) * 0.032, 0.009, 0.497, 0.02, 0.02, paint, k.steel)
        g.sign('cans', 0, 0.681, 0.004, 0.53, 0.332, 265, 162, k.ink)
      })
    })
  })
}

// A few retailers used open mesh instead of sheet metal. Cabinets,
// price rails, spare rolls and dusty cartons remain behind the grille.
export function closedCounter(g: Joinery, i: number, s: number) {
  const r = random(713 * i + (s > 0 ? 31 : 49))
  g.front(0, 1.246, 0.016, 3.776, 2.47, 0x554d43, k.wood)
  g.box(0, 0.417, 0.145, 3.743, 0.798, 0.248, 0x695447, k.wood, 61)
  g.box(0, 0.835, 0.166, 3.789, 0.059, 0.291, 0x958975, k.strike, 61)
  for (const x of [-1.745, -0.608, 0.608, 1.745]) {
    g.box(x, 1.632, 0.102, 0.043, 1.507, 0.128, 0x605647, k.steel, 61)
    g.front(x, 0.503, 0.274, 0.012, 0.553, tin, k.steel)
  }
  for (let j = 0; j < 4; j++) {
    const y = 0.884 + j * 0.384
    g.box(0, y, 0.126, 3.648, 0.031, 0.21, 0x554f46, k.wood, 61)
    g.front(0, y - 0.003, 0.234, 3.602, 0.01, tin, k.steel)
    if (j !== 2 || s > 0)
      for (let v = 0; v < 3; v++) {
        if (r() < 0.438) continue
        let x = -1.692 + v * 1.147
        for (let h = 0; h < 4; h++) {
          const w = 0.11 + r() * 0.179,
            b = 0.106 + r() * 0.183
          if (x + w > -1.692 + v * 1.147 + 0.99) break
          g.box(
            x + w * 0.5,
            y + 0.016 + b * 0.5,
            0.117,
            w,
            b,
            0.151,
            [0x97734c, 0x745043, 0x969374, 0x474c52][Math.floor(r() * 4)],
            k.enamel,
            29,
          )
          if (r() < 0.67) g.front(x + w * 0.47, y + 0.041 + b * 0.45, 0.195, w * 0.47, 0.034, cream, k.enamel)
          x += w + 0.027
        }
      }
  }
  g.front(0, 1.222, 0.351, 3.782, 2.38, 0x8c8776, k.grille)
  g.box(0, 0.095, 0.351, 3.786, 0.085, 0.055, 0x5f594e, k.steel)
  for (const s of [-1, 1]) {
    g.box(s * 1.906, 1.218, 0.273, 0.058, 2.413, 0.23, tin, k.steel, 61)
    g.box(0.034 * s, 1.211, 0.363, 0.034, 2.32, 0.039, seal, k.steel)
  }
  g.box(0.004, 1.048, 0.388, 0.168, 0.051, 0.052, brass, k.steel)
  g.box(0.055, 0.999, 0.413, 0.042, 0.062, 0.028, 0x525052, k.enamel)
}

export function eastBulkhead(g: Joinery) {
  // The end wall catches weak spill from an isolated working fixture.
  g.place(east - 0.002, 0, alley, -PI / 2, () => {
    g.detail(14, () => {
      g.box(0, 1.173, 0.042, 2.276, 2.346, 0.082, 0x40433c, k.steel, 29)
      for (const s of [-1, 1]) {
        g.box(s * 0.517, 1.119, 0.093, 1.022, 2.239, 0.059, 0x5a6258, k.enamel, 29)
        g.box(s * 0.52, 0.19, 0.128, 1.004, 0.318, 0.017, 0x6a695f, k.strike, 61)
        g.box(s * 0.654, 1.58, 0.137, 0.318, 0.438, 0.051, 0x303334, k.steel)
        g.front(s * 0.654, 1.58, 0.166, 0.284, 0.398, 0x30332f, k.wired)
        g.box(s * 0.539, 0.995, 0.147, 0.927, 0.11, 0.037, seal, k.steel)
        g.box(s * 0.536, 1.013, 0.19, 0.794, 0.071, 0.057, 0x767468, k.strike)
        for (const h of [0.383, 1.327, 2.021])
          g.rod([s * 1.024, h, 0.125], [s * 1.024, h + 0.125, 0.125], 0.026, tin, k.steel, 9, 0.026, true)
        g.box(s * 0.829, 2.13, 0.155, 0.274, 0.08, 0.072, seal, k.steel)
      }
      g.sign('staff', 0, 2.697, 0.022, 0.662, 0.148, 272, 84, k.ink)
      for (const d of [-1, 1]) g.box(1.52 * d, 1.162, 0.019, 0.042, 2.311, 0.036, tin, k.steel, 29)
      g.box(0, 2.318, 0.021, 3.094, 0.04, 0.04, seal, k.steel)
    })
  })
}

// Two quarter bends use the same section as the long straight pipe.
// A common ring at each station avoids black cut lines and leaking caps.
export function elbow(g: Joinery, x: number, y: number, z: number, r: number, side: number, h: number) {
  const curve = 0.24
  const sample = (j: number, i: number) => {
    const a = (Math.min(7, j) * PI) / 14,
      b = (2 * PI * i) / 9 - PI / 2
    const n: V = [-side * Math.sin(a) * Math.cos(b), Math.cos(a) * Math.cos(b), Math.sin(b)]
    const p: V = [
      x + side * curve * Math.sin(a) + r * n[0],
      (j === 8 ? h : y + curve * (1 - Math.cos(a))) + r * n[1],
      z + r * n[2],
    ]
    return { p, n }
  }
  for (let j = 0; j < 8; j++)
    for (let i = 0; i < 9; i++) {
      const a = sample(j, i),
        b = sample(j, i + 1),
        c = sample(j + 1, i + 1),
        d = sample(j + 1, i)
      const u = side > 0 ? b : d,
        w = side > 0 ? d : b
      g.panel(a.p, u.p, c.p, w.p, 0x616158, k.steel, [a.n, u.n, c.n, w.n])
    }
}
