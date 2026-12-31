import { gamesRoom } from './amusements.ts'
import { hanging, stacks } from './wardrobe.ts'
import { Joinery, k, PI, random, type V } from './kit.ts'
import { ivory, bronze, coal, teal, gold } from './structure.ts'
import { records, photoDesk, racks } from './plan.ts'

const mahogany = 0x79462f,
  grey = 0x817d71,
  dark = 0x383532,
  buff = 0xc09e73
function inset(g: Joinery, x: number, y: number, z: number, w: number, h: number, col: number) {
  g.box(x, y, z, w, h, 0.043, col, k.enamel)
  g.box(x, y + h * 0.33, z + 0.048, 0.153, 0.016, 0.079, bronze, k.steel)
}
function counter(g: Joinery, width: number, depth: number, col: number, m: number) {
  g.box(0, 0.072, 0, width - 0.102, 0.144, depth - 0.103, dark, k.rubber)
  g.box(0, 0.54, 0, width - 0.034, 0.844, depth - 0.064, col, m)
  g.box(0, 0.94, 0, width + 0.041, 0.034, depth + 0.016, bronze, k.brass)
  g.box(0, 0.995, 0, width + 0.08, 0.077, depth + 0.043, 0xcab99b, k.stone)
}
export function till(g: Joinery) {
  // Sloped cash desk with a keyboard mask, drawer lip and VFD under a smoked visor.
  g.box(0, 0.014, 0, 0.427, 0.028, 0.42, tar, k.rubber)
  g.box(0, 0.066, 0, 0.456, 0.091, 0.456, 0xaca490, k.enamel)
  g.box(0, 0.118, -0.007, 0.43, 0.017, 0.42, 0x554e43, k.rubber)
  g.box(0, 0.191, -0.135, 0.404, 0.133, 0.176, ivory, k.enamel)
  g.box(0, 0.275, -0.142, 0.404, 0.117, 0.152, 0xc1b8a7, k.enamel)
  g.box(0, 0.276, -0.061, 0.359, 0.086, 0.025, tar, k.rubber)
  g.sign('fare', 0.027, 0.271, -0.047, 0.214, 0.059, 128, 40, k.neon, 0xffffff, 0.31)
  g.box(0, 0.329, -0.057, 0.396, 0.014, 0.052, ivory, k.enamel)
  const q = (x: number, z: number, t = 0): V => [x, 0.136 + (0.208 - z) * 0.428 + t, z]
  g.panel(q(-0.204, 0.21), q(0.204, 0.21), q(0.204, -0.059), q(-0.204, -0.059), ivory, k.enamel)
  g.panel(
    q(-0.179, 0.184, 0.0012),
    q(0.179, 0.184, 0.0012),
    q(0.179, -0.007, 0.0012),
    q(-0.179, -0.007, 0.0012),
    dark,
    k.rubber
  )
  g.box(0, 0.128, 0.199, 0.408, 0.015, 0.022, ivory, k.enamel)
  for (const s of [-1, 1]) {
    const edge: V[] = [
      q(0.204 * s, -0.056),
      q(0.204 * s, 0.21),
      [0.204 * s, 0.123, 0.21],
      [0.204 * s, 0.123, -0.056],
    ]
    if (s < 0) edge.reverse()
    g.panel(edge[0], edge[1], edge[2], edge[3], ivory, k.enamel)
    for (let j = 0; j < 7; j++)
      g.box(s * 0.203, 0.252, -0.107 - j * 0.013, 0.003, 0.039, 0.004, bronze, k.rubber)
  }
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * 0.043,
        z = 0.149 - j * 0.042
      const c = i === 7 ? 0x944027 : i < 3 ? grey : coal
      g.box(x, q(x, z)[1] + 0.006, z, 0.038, 0.025, 0.036, c, k.enamel, 15)
      g.panel(
        q(x - 0.019, z + 0.018, 0.021),
        q(x + 0.019, z + 0.018, 0.021),
        q(x + 0.019, z - 0.018, 0.021),
        q(x - 0.019, z - 0.018, 0.021),
        0xffffff,
        k.ink,
        undefined,
        g.card('till' + (j * 8 + i), 38, 38)
      )
    }
  g.box(0, 0.066, 0.23, 0.427, 0.069, 0.016, tar, k.rubber)
  g.box(0, 0.067, 0.24, 0.417, 0.059, 0.014, grey, k.steel)
  g.box(0, 0.062, 0.252, 0.145, 0.018, 0.035, dark, k.rubber)
  g.rod([0.161, 0.068, 0.241], [0.161, 0.068, 0.251], 0.01, gold, k.brass, 8, 0.01, true)
  g.rod([-0.099, 0.331, -0.194], [-0.099, 0.464, -0.194], 0.016, coal)
  g.box(-0.099, 0.464, -0.194, 0.248, 0.105, 0.06, grey, k.enamel)
  g.box(-0.099, 0.464, -0.161, 0.222, 0.076, 0.02, tar, k.rubber)
  g.place(0, 0, 0, PI, () => {
    g.box(0.099, 0.464, 0.227, 0.224, 0.078, 0.012, tar, k.rubber)
    g.sign('zero', 0.099, 0.463, 0.234, 0.172, 0.048, 118, 36, k.neon, 0xffffff, 0.156)
    g.sign('register', -0.096, 0.176, 0.226, 0.154, 0.066, 156, 64)
    for (let n = 0; n < 8; n++) g.box(0.078 + n * 0.013, 0.183, 0.225, 0.006, 0.067, 0.004, bronze, k.enamel)
  })
  g.box(0.087, 0.335, -0.15, 0.143, 0.016, 0.076, 0x989277, k.enamel)
  g.box(0.087, 0.345, -0.15, 0.113, 0.007, 0.016, tar, k.rubber)
  g.panel(
    [0.034, 0.345, -0.15],
    [0.14, 0.345, -0.15],
    [0.134, 0.401, -0.162],
    [0.028, 0.397, -0.162],
    bonePaper,
    k.cloth
  )
}
const bonePaper = 0xc8bda2
const tar = 0x292525
function lab(g: Joinery) {
  const r = random(817)
  g.place(photoDesk[0], 0, photoDesk[1], 0, () => {
    counter(g, 5.91, 0.902, 0x7b5845, k.wood)
    g.box(0, 0.719, 0.43, 5.89, 0.04, 0.027, gold, k.brass)
    g.box(0, 0.625, 0.432, 5.89, 0.094, 0.033, teal, k.steel)
    for (let j = -2; j <= 2; j++) g.box(1.146 * j, 0.38, 0.423, 0.016, 0.503, 0.02, 0x57362b, k.wood)
    g.place(1.953, 1.035, 0, -2.724, () => till(g))
    g.box(0, 1.111, 0.164, 1.134, 0.154, 0.552, 0xb2b0a7, k.enamel)
    g.box(0, 1.19, 0.164, 1.063, 0.028, 0.502, 0x3e3933, k.rubber)
    // The hinged proofing plate is tilted toward the eye, not parallel to
    // the floor. Direction and format match the lab's three negatives.
    const A: V = [-0.485, 1.211, 0.411],
      B: V = [0.485, 1.211, 0.411],
      C: V = [0.485, 1.534, -0.034],
      D: V = [-0.485, 1.534, -0.034]
    g.panel(A, B, C, D, 0xe3d2b2, k.enamel)
    for (const s of [-1, 1]) {
      g.rod([s * 0.499, 1.214, 0.428], [s * 0.499, 1.549, -0.052], 0.023, dark, k.rubber, 6)
      g.rod([s * 0.446, 1.134, -0.084], [s * 0.446, 1.54, -0.039], 0.021, bronze, k.steel)
    }
    g.rod([-0.491, 1.546, -0.05], [0.491, 1.546, -0.05], 0.027, grey, k.steel)
    const v = (x: number, y: number): V => [x, 1.214 + 0.323 * y, 0.413 - 0.445 * y]
    for (let j = 0; j < 3; j++) {
      const x = -0.464 + j * 0.317
      g.panel(
        v(x, 0.258),
        v(x + 0.293, 0.258),
        v(x + 0.293, 0.637),
        v(x, 0.637),
        0xffffff,
        k.contact,
        undefined,
        [j / 3, 0, (j + 1) / 3, 0, (j + 1) / 3, 1, j / 3, 1]
      )
    }
    g.panel(
      v(-0.444, 0.7),
      v(0.444, 0.7),
      v(0.444, 0.958),
      v(-0.444, 0.958),
      0xffffff,
      k.ink,
      undefined,
      g.card('sleeve', 560, 96)
    )
    g.panel(
      v(-0.445, 0.046),
      v(0.445, 0.046),
      v(0.445, 0.225),
      v(-0.445, 0.225),
      0xffffff,
      k.ink,
      undefined,
      g.card('hand', 560, 68)
    )
    g.box(-0.528, 1.15, 0.448, 0.043, 0.048, 0.036, 0x933627, k.enamel)
    g.front(-0.529, 1.109, 0.45, 0.022, 0.011, 0xff471b, k.bulb)
    g.place(-1.386, 1.035, 0.015, 0.13, () => {
      g.box(0, 0.221, 0, 0.731, 0.442, 0.55, 0x754934, k.wood)
      for (let j = -2; j <= 2; j++) {
        g.box(0.142 * j, 0.368, 0, 0.119, 0.264, 0.48, dark, k.wood)
        for (let i = 0; i < 9; i++) {
          g.box(
            0.142 * j,
            0.381 + r() * 0.063,
            0.209 - i * 0.048,
            0.122,
            0.231,
            0.021,
            [0xc8af79, 0xc5c3a2, 0xa8916e][i % 3],
            k.cloth
          )
        }
        g.box(0.142 * j, 0.335, 0.282, 0.091, 0.051, 0.016, buff, k.steel)
        g.sign('bin' + (j + 2), 0.142 * j, 0.334, 0.292, 0.071, 0.037, 76, 42)
      }
    })
    // Two manila sleeves. Only the top one has the matching collection stub.
    g.place(1.094, 1.0335, 0.106, 0.142, () => g.box(0, 0.002, 0, 0.406, 0.004, 0.278, 0xb29159, k.cloth))
    g.place(1.156, 1.0375, 0.143, -0.092, () => {
      g.box(0, 0.002, 0, 0.396, 0.004, 0.276, 0xd0b488, k.cloth)
      g.place(0.014, 0.004, 0.011, 0.027, () => {
        g.panel(
          [-0.156, 0.001, 0.101],
          [0.156, 0.001, 0.101],
          [0.156, 0.001, -0.101],
          [-0.156, 0.001, -0.101],
          0xffffff,
          k.ink,
          undefined,
          g.card('order', 312, 204)
        )
      })
    })
    for (let j = 0; j < 6; j++) {
      const x = -0.713 + r() * 0.086,
        z = -0.318 + j * 0.113
      g.rod([x, 1.034, z], [x, 1.101, z], 0.03, 0x29292b, k.enamel, 8, 0.03, true)
      g.rod([x, 1.101, z], [x, 1.113, z], 0.034, ivory, k.steel, 8, 0.034, true)
    }
  })
  g.place(-8.8, 0, -20.51, 0, () => {
    counter(g, 8.57, 0.924, ivory, k.enamel)
    g.box(0, 1.75, -0.269, 7.992, 1.436, 0.153, 0x6f695d, k.steel)
    for (const x of [-3.28, 2.886]) {
      g.box(x, 1.806, -0.002, 1.74, 1.538, 0.614, 0x6d675d, k.wood)
      for (let i = -2; i <= 2; i++) {
        for (let j = 0; j < 3; j++) inset(g, x + i * 0.341, 1.315 + j * 0.478, 0.325, 0.329, 0.451, 0xb8aa92)
      }
    }
    for (let i = -1; i <= 1; i++) {
      g.box(i * 1.22, 1.343, 0.215, 1.137, 0.603, 0.821, ivory, k.enamel)
      g.box(i * 1.22, 1.873, 0.054, 1.113, 0.51, 0.47, 0x938d81, k.enamel)
      g.box(i * 1.22, 1.398, 0.634, 1.041, 0.315, 0.049, grey, k.steel)
      g.box(i * 1.22, 1.351, 0.673, 0.798, 0.077, 0.048, tar, k.rubber)
      g.box(i * 1.22, 2.084, 0.189, 1.148, 0.099, 0.527, teal, k.steel)
      for (let j = 0; j < 3; j++)
        g.box(
          i * 1.22 - 0.387 + j * 0.068,
          1.497,
          0.666,
          0.042,
          0.031,
          0.016,
          j === 2 ? 0x33725c : 0xb4503a,
          k.steel
        )
    }
    g.sign('process', 0, 2.757, -0.425, 5.22, 0.448, 636, 68, k.neon, 0xffffff, 0.614)
  })
  g.place(-13.094, 1.812, -17.64, PI / 2, () => g.sign('lastday', 0, 0, 0, 1.252, 1.979, 352, 496))
}
function vinyl(g: Joinery) {
  const r = random(193)
  // Sleeves lean against the backstop of each flip bin. Their bases share
  // the worktop and the paper edges are thinner than the index tabs.
  for (const [i, [x, z]] of records.entries()) {
    g.place(x, 0, z, 0, () => {
      counter(g, 0.936, 3.347, mahogany, k.wood)
      for (const side of [-1, 1]) {
        g.box(side * 0.456, 1.117, 0, 0.033, 0.172, 3.37, 0x573724, k.wood)
        g.box(side * 0.456, 1.208, 0, 0.034, 0.012, 3.372, bronze, k.brass)
        g.box(side * 0.454, 0.551, 0, 0.012, 0.703, 0.013, bronze, k.brass)
      }
      g.box(0, 1.114, 0, 0.021, 0.162, 3.32, 0x573724, k.wood)
      for (let j = 0; j < 6; j++) {
        const v = 1.587 - j * 0.645
        g.box(0, 1.137, v, 0.932, 0.215, 0.023, 0x502f25, k.wood)
        if (j === 5) break
        for (const side of [-1, 1]) {
          const l = side * 0.225,
            slot = 10 * i + 2 * j + (1 + side) / 2
          const n = 8 + Math.floor(r() * 7),
            pitch = 0.083 + 0.093 * r()
          const base = v - 0.485 + r() * 0.17
          for (let t = 0; t < n; t++) {
            const d = base + t * 0.014,
              h = 0.316 + r() * 0.009,
              a = pitch + 0.07 * (1 - t / n),
              dx = l + 0.013 * (r() - 0.5)
            const front = t === n - 1
            const p = (s: number, u: number, w: number): V => [
              dx + s * 0.163,
              1.034 + h * u,
              d - h * a * u + w,
            ]
            const c = [0x954931, ivory, 0x393633, 0x535848, 0xac9a74, 0x6a4f45][Math.floor(r() * 6)]
            g.panel(
              p(-1, 0, 0.005),
              p(1, 0, 0.005),
              p(1, 1, 0.005),
              p(-1, 1, 0.005),
              front ? 0xffffff : c,
              front ? k.ink : k.cloth,
              undefined,
              front ? g.card('record' + ((slot * 7 + 4) % 24), 144, 144) : undefined
            )
            g.panel(p(1, 0, -0.005), p(-1, 0, -0.005), p(-1, 1, -0.005), p(1, 1, -0.005), c, k.cloth)
            g.panel(p(-1, 1, 0.005), p(1, 1, 0.005), p(1, 1, -0.005), p(-1, 1, -0.005), c, k.cloth)
            for (const s of [-1, 1])
              g.panel(
                p(s, 0, 0.005 * s),
                p(s, 0, -0.005 * s),
                p(s, 1, -0.005 * s),
                p(s, 1, 0.005 * s),
                c,
                k.cloth
              )
          }
          if (slot % 5 !== 3) {
            g.box(l, 1.216, base - 0.106, 0.332, 0.364, 0.01, 0xc8b586, k.cloth)
            g.box(l + side * 0.091, 1.41, base - 0.106, 0.139, 0.045, 0.011, bonePaper, k.enamel)
            g.sign('index' + ((slot * 3) % 10), l + side * 0.091, 1.408, base - 0.098, 0.129, 0.036, 112, 32)
          }
        }
      }
      g.box(0, 0.808, 1.655, 0.794, 0.23, 0.045, bronze, k.steel)
      g.sign('vinyl' + i, 0, 0.809, 1.679, 0.741, 0.2, 274, 76, k.ink)
    })
  }
  g.place(8.8, 0, -20.563, 0, () => {
    counter(g, 8.48, 0.874, mahogany, k.wood)
    // Slotted uprights and shallow aluminium ledges support a half-cleared LP display.
    for (const sign of [-1, 1]) g.box(sign * 2.793, 1.936, -0.392, 0.033, 1.873, 0.058, bronze, k.steel)
    for (let j = 0; j < 3; j++) {
      const base = 1.044 + 0.611 * j
      g.box(0, base, -0.313, 6.18, 0.031, 0.213, bronze, k.steel)
      g.box(0, base + 0.027, -0.206, 6.19, 0.054, 0.021, gold, k.brass)
      for (let i = 0; i < 9; i++) {
        const slot = i + 9 * j,
          x = (i - 4) * 0.676
        if ([2, 8, 12].includes(slot)) continue
        const id = slot - Number(slot > 2) - Number(slot > 8) - Number(slot > 12)
        g.place(x + 0.034 * (r() - 0.5), base + 0.268, -0.274, 0.052 * (r() - 0.5), () => {
          g.box(0, 0, 0, 0.508, 0.505, 0.023, 0x9d7d58, k.cloth)
          g.sign('record' + ((id * 11 + 2) % 24), 0, 0.002, 0.013, 0.504, 0.501, 144, 144)
        })
      }
    }
    for (const s of [-1, 1]) {
      g.box(3.42 * s, 1.788, 0.056, 0.651, 1.514, 0.626, mahogany, k.wood)
      g.box(3.42 * s, 1.788, 0.37, 0.612, 1.42, 0.031, dark, k.rubber)
      for (const [y, R] of [
        [2.18, 0.116],
        [1.514, 0.244],
      ]) {
        g.rod([3.42 * s, y, 0.384], [3.42 * s, y, 0.425], R, grey, k.steel, 16, R, true)
        g.rod([3.42 * s, y, 0.42], [3.42 * s, y, 0.444], R * 0.929, coal, k.rubber, 16, R * 0.493, true, true)
      }
    }
    g.place(0.93, 1.035, 0.058, -1.103, () => till(g))
    for (const x of [-1.273, -0.671])
      for (const z of [-0.112, 0.314])
        g.rod([x, 1.0335, z], [x, 1.093, z], 0.038, tar, k.rubber, 10, 0.045, true)
    g.box(-0.97, 1.151, 0.1, 0.738, 0.132, 0.551, 0x704330, k.wood)
    g.box(-0.97, 1.211, 0.1, 0.756, 0.019, 0.56, bronze, k.steel)
    g.box(-0.97, 1.238, 0.1, 0.752, 0.032, 0.558, 0x655f54, k.enamel)
    g.box(-0.97, 1.219, 0.1, 0.727, 0.016, 0.549, tar, k.rubber)
    g.sign('turntable', -0.971, 1.157, 0.377, 0.285, 0.065, 216, 48)
    for (const x of [-1.245, -0.713]) {
      g.rod([x, 1.15, 0.368], [x, 1.15, 0.411], 0.034, dark, k.rubber, 12, 0.034, true)
      g.rod([x, 1.15, 0.409], [x, 1.15, 0.425], 0.031, grey, k.steel, 12, 0.028, true)
      g.front(x + 0.009, 1.168, 0.426, 0.004, 0.013, ivory, k.enamel)
    }
    g.front(-1.164, 1.154, 0.378, 0.014, 0.014, 0xa52c1f, k.bulb, 0.18)
    for (let j = 0; j < 32; j++) {
      const a = (j * PI) / 16
      g.place(-0.993, 0, 0.1, a, () => g.box(0, 1.267, 0.237, 0.017, 0.007, 0.013, 0xc4bc9c, k.steel, 17))
    }
    for (const [y, R, c] of [
      [1.26, 0.249, grey],
      [1.271, 0.239, tar],
      [1.28, 0.228, coal],
      [1.284, 0.227, 0x17191a],
    ])
      g.rod([-0.993, y - 0.01, 0.1], [-0.993, y, 0.1], R, c, k.enamel, 24, R, true)
    // The moving platter carries the terminal's closing cue. The
    // aluminium headshell pivots around the post at the back right.
    g.flat(-1.222, -0.764, -0.129, 0.329, 1.286, 0x171a19, k.vinyl)
    g.rod([-0.993, 1.275, 0.1], [-0.993, 1.303, 0.1], 0.005, grey, k.steel, 7, 0.005, true)
    g.rod([-0.696, 1.226, -0.071], [-0.696, 1.316, -0.071], 0.034, grey, k.steel, 10, 0.04, true)
    g.box(-0.693, 1.265, 0.057, 0.022, 0.074, 0.035, tar, k.steel)
    for (let j = 0; j < 3; j++)
      g.box(-1.306, 1.261, 0.143 + j * 0.052, 0.06, 0.014, 0.04, j ? grey : 0xb04d2e, k.steel)
    g.place(-1.694, 1.036, 0.098, 0.087, () => {
      g.box(0, 0.008, 0, 0.374, 0.016, 0.379, ivory, k.cloth)
      g.panel(
        [-0.181, 0.018, 0.186],
        [0.181, 0.018, 0.186],
        [0.181, 0.018, -0.186],
        [-0.181, 0.018, -0.186],
        0xffffff,
        k.ink,
        undefined,
        g.card('closingCue', 348, 348)
      )
    })
    g.group('stylus')
    g.rod([-0.669, 1.324, -0.119], [-0.869, 1.328, 0.162], 0.009, gold, k.brass)
    g.rod([-0.667, 1.324, -0.118], [-0.696, 1.326, -0.071], 0.026, coal, k.steel, 9, 0.026, true)
    g.box(-0.87, 1.317, 0.164, 0.037, 0.026, 0.047, 0x745137, k.enamel)
    g.rod([-0.877, 1.284, 0.174], [-0.873, 1.311, 0.165], 0.003, grey, k.steel)
    g.group('records')
  })
}

function department(g: Joinery) {
  for (const [i, [x, z]] of racks.entries())
    g.place(x, 0, z, PI / 2, () => {
      for (const u of [-1, 1]) {
        g.rod([u * 1.081, 0.054, 0], [u * 1.081, 1.673, 0], 0.027, grey, k.steel)
        g.rod([u * 1.081, 0.095, -0.464], [u * 1.081, 0.095, 0.464], 0.029, grey, k.steel)
        for (const s of [-1, 1])
          g.rod(
            [u * 1.081 - 0.036, 0.061, 0.414 * s],
            [u * 1.081 + 0.036, 0.061, 0.414 * s],
            0.061,
            tar,
            k.rubber,
            8,
            0.061,
            true
          )
      }
      g.rod([-1.31, 1.671, 0], [1.31, 1.671, 0], 0.023, buff, k.brass, 12, 0.023, true, true)
      hanging(g, i)
      if (i === 0 || i === 3 || i === 4)
        g.place(0, 0, 0, PI / 2, () => {
          g.rod([0, 1.656, 0], [0, 1.883, 0], 0.014, grey)
          g.box(0, 1.941, 0, 0.5, 0.339, 0.046, bronze, k.steel)
          for (const u of [-1, 1]) g.sign('sale', 0, 1.941, 0.029 * u, 0.46 * u, 0.307, 245, 150, k.ink)
        })
    })
  g.place(35.818, 0, 0, -PI / 2, () => {
    counter(g, 13.614, 1.119, mahogany, k.wood)
    for (let j = -6; j <= 6; j++) inset(g, j * 0.991, 0.532, 0.538, 0.919, 0.653, buff)
    for (const u of [-4.29, 4.29]) g.place(u, 1.035, 0.18, PI + 0.128 * Math.sign(u), () => till(g))
    stacks(g)
  })
  g.place(37.962, 0, 0, -PI / 2, () => {
    g.sign('goods', 0, 2.657, 0.041, 10.186, 0.977, 1100, 116, k.neon, 0xffffff, 0.812)
    for (const s of [-1, 1]) {
      g.box(s * 9.21, 1.224, 0, 2.141, 2.448, 0.161, mahogany, k.wood)
      for (const i of [-1, 1]) {
        g.box(s * 9.21 + i * 0.501, 1.174, 0.081, 0.972, 2.321, 0.065, 0x67584a, k.wood)
        g.box(s * 9.21 + i * 0.108, 1.032, 0.137, 0.028, 0.373, 0.094, grey, k.steel)
      }
      g.sign('staff', s * 9.21, 1.746, 0.136, 0.668, 0.152, 272, 84)
    }
  })
}
export function retail(g: Joinery) {
  for (const [name, draw] of [
    ['lab', lab],
    ['records', vinyl],
    ['games', gamesRoom],
    ['racks', department],
  ] as const) {
    g.group(name)
    g.detail(5, () => draw(g))
  }
}
