import { Joinery, k, PI, cos, sin, random, type V } from './kit.ts'
import { ivory, bronze, coal, teal, gold } from './structure.ts'
import { records, photoDesk, games, arcadeTables, racks } from './plan.ts'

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
  g.box(0, 0.054, 0, 0.456, 0.108, 0.456, 0xaca490, k.enamel)
  g.box(0, 0.173, -0.078, 0.396, 0.141, 0.281, ivory, k.enamel)
  g.box(0, 0.271, -0.142, 0.404, 0.133, 0.152, 0xc1b8a7, k.enamel)
  g.box(0, 0.268, -0.061, 0.334, 0.101, 0.025, tar, k.rubber)
  g.sign('fare', 0.03, 0.266, -0.042, 0.201, 0.067, 128, 40, k.neon, 0xffffff, 0.321)
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 8; i++)
      g.box(
        (i - 3.5) * 0.042,
        0.142 + j * 0.022,
        0.167 - j * 0.037,
        0.035,
        0.061,
        0.033,
        i === 7 ? 0xa45235 : i < 3 ? grey : coal,
        k.enamel
      )
  g.box(0, 0.058, 0.231, 0.425, 0.062, 0.016, grey, k.steel)
  g.box(0, 0.053, 0.246, 0.143, 0.014, 0.035, dark, k.rubber)
  g.rod([-0.096, 0.331, -0.21], [-0.096, 0.464, -0.21], 0.018, coal)
  g.box(-0.096, 0.464, -0.21, 0.248, 0.105, 0.06, grey, k.enamel)
  g.box(-0.096, 0.464, -0.176, 0.222, 0.076, 0.02, tar, k.rubber)
}
const tar = 0x292525
function lab(g: Joinery) {
  const r = random(817)
  g.place(photoDesk[0], 0, photoDesk[1], 0, () => {
    counter(g, 5.91, 0.902, 0x7b5845, k.wood)
    g.box(0, 0.719, 0.43, 5.89, 0.04, 0.027, gold, k.brass)
    g.box(0, 0.625, 0.432, 5.89, 0.094, 0.033, teal, k.steel)
    for (let j = -2; j <= 2; j++) g.box(1.146 * j, 0.38, 0.423, 0.016, 0.503, 0.02, 0x57362b, k.wood)
    g.place(1.953, 1.035, 0, -0.384, () => till(g))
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
  for (const [i, [x, z]] of records.entries()) {
    g.place(x, 0, z, 0, () => {
      counter(g, 0.936, 3.347, mahogany, k.wood)
      for (const s of [-1, 1]) g.box(s * 0.456, 1.094, 0, 0.033, 0.169, 3.37, 0x573724, k.wood)
      for (let j = 0; j < 5; j++) {
        const v = 1.574 - j * 0.658
        g.box(0, 1.133, v, 0.934, 0.22, 0.031, 0x502f25, k.wood)
        for (const side of [-1, 1]) {
          const l = side * 0.226
          const n = 6 + Math.floor(r() * 5)
          for (let t = 0; t < n; t++) {
            const y = 1.207 + r() * 0.027
            const d = v - 0.602 + t * 0.049
            g.box(l, y, d, 0.371, 0.36, 0.023, [0x954931, ivory, 0x393633, 0x535848][t % 4], k.cloth, 31)
            if (t === n - 1) g.sign('record' + Math.floor(8 * r()), l, y, d + 0.014, 0.363, 0.349, 144, 144)
          }
        }
      }
      g.sign('vinyl' + i, 0, 0.819, 1.664, 0.741, 0.2, 274, 76, k.ink)
    })
  }
  g.place(8.8, 0, -20.563, 0, () => {
    counter(g, 8.48, 0.874, mahogany, k.wood)
    for (let i = -4; i <= 4; i++)
      for (let j = 0; j < 3; j++) {
        const x = i * 0.813,
          y = 1.225 + j * 0.617
        g.box(x, y, -0.319, 0.549, 0.549, 0.044, bronze, k.wood)
        g.sign('record' + ((4 + i * 3 + j * 7 + 16) % 8), x, y, -0.29, 0.535, 0.535, 144, 144)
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
    g.place(0.93, 1.035, 0.058, 0.193, () => till(g))
    g.box(-0.97, 1.145, 0.1, 0.742, 0.217, 0.546, dark, k.enamel)
    for (const [y, R, c] of [
      [1.26, 0.249, grey],
      [1.271, 0.227, tar],
      [1.284, 0.063, 0xa54a25],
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

function gamesRoom(g: Joinery) {
  const colors = [0x6b3128, 0x314050, 0x853c28]
  for (const [i, [x, z]] of games.entries())
    g.place(x, 0, z, x > 9 ? -PI / 2 : PI / 2, () => {
      const live = i === 0 || i === 3 || i === 5
      const shade = colors[i % 3]
      g.box(0, 0.432, 0, 0.764, 0.864, 0.826, shade, k.wood)
      g.box(0, 1.28, -0.159, 0.739, 0.887, 0.52, tar, k.rubber)
      g.box(0, 0.897, 0.031, 0.743, 0.092, 0.901, 0x262326, k.enamel)
      g.box(0, 1.738, -0.035, 0.783, 0.27, 0.756, shade, k.enamel)
      g.sign('game' + (i % 3), 0, 1.74, 0.349, 0.73, 0.219, 336, 100, live ? k.neon : k.ink, 0xffffff, 0.857)
      g.box(0, 0.572, 0.433, 0.361, 0.439, 0.052, 0x1e1d21, k.rubber)
      for (const s of [-1, 1]) {
        g.box(0.096 * s, 0.643, 0.473, 0.082, 0.14, 0.043, 0x494139, k.steel)
        g.box(0.096 * s, 0.681, 0.498, 0.051, 0.034, 0.019, 0xb0412d, k.enamel)
        g.box(0.096 * s, 0.438, 0.467, 0.051, 0.029, 0.019, grey, k.steel)
        g.box(0.358 * s, 1.304, -0.031, 0.049, 0.785, 0.655, shade, k.wood)
        g.box(0.36 * s, 1.318, 0.299, 0.038, 0.711, 0.028, 0xa06636, k.steel)
        g.rod([s * 0.178, 0.934, 0.293], [s * 0.178, 1.057, 0.293], 0.012, gold, k.steel)
        g.lathe(
          s * 0.178,
          0.293,
          [
            [1.032, 0.006],
            [1.043, 0.028],
            [1.061, 0.032],
            [1.079, 0.026],
            [1.089, 0.004],
          ],
          0x95261b,
          k.enamel,
          8
        )
        for (let j = 0; j < 2; j++)
          g.rod(
            [s * 0.169 + 0.078 + j * 0.044, 0.942, 0.31],
            [s * 0.169 + 0.078 + j * 0.044, 0.952, 0.31],
            0.018,
            j ? 0xc69b47 : 0x913423,
            k.enamel,
            8,
            0.018,
            true
          )
      }
      g.panel(
        [-0.295, 1.112, 0.263],
        [0.295, 1.112, 0.263],
        [0.295, 1.54, 0.121],
        [-0.295, 1.54, 0.121],
        live ? 0xffffff : 0x292a2c,
        live ? k.crt : k.mirror,
        undefined,
        g.card('video' + (i % 3), 280, 212),
        live ? 1.026 : 1
      )
      if (live) g.lamp(0, 1.447, 0.443, 0x6acadc, 0.092, 0.12, 0.212)
    })
  for (const [j, [x, z]] of arcadeTables.entries())
    g.place(x, 0, z, j ? 0.039 : -0.073, () => {
      for (const i of [-1, 1])
        for (const s of [-1, 1]) {
          g.rod([0.445 * s, 0.01, 0.763 * i], [0.382 * s, 0.711, 0.643 * i], 0.041, grey, k.steel)
        }
      g.box(0, 0.812, 0, 1.089, 0.265, 1.83, 0x823327, k.wood)
      g.panel(
        [-0.482, 0.966, 0.886],
        [0.482, 0.966, 0.886],
        [0.482, 0.966, -0.866],
        [-0.482, 0.966, -0.866],
        0xffffff,
        k.ink,
        undefined,
        g.card('pin', 224, 368)
      )
      g.box(0, 1.342, -0.841, 1.06, 0.834, 0.237, tar, k.enamel)
      g.box(0, 1.338, -0.964, 0.938, 0.703, 0.021, 0x3b3431, k.wood)
      for (let i = -4; i <= 4; i++)
        g.box(0, 1.459 + i * 0.032, -0.978, 0.663, 0.014, 0.017, 0x181613, k.rubber)
      g.box(0, 1.061, -0.981, 0.237, 0.066, 0.024, grey, k.steel)
      for (const s of [-1, 1]) {
        g.box(s * 0.539, 0.824, 0.526, 0.027, 0.135, 0.271, bronze, k.steel)
        g.rod([s * 0.544, 0.83, 0.573], [s * 0.566, 0.83, 0.573], 0.041, 0x983829, k.enamel, 9, 0.039, true)
      }
      g.sign('video' + (j + 1), 0, 1.421, -0.712, 0.831, 0.571, 280, 212)
      for (const s of [-1, 1]) g.box(s * 0.511, 0.968, 0, 0.051, 0.042, 1.829, grey, k.steel)
    })
  g.place(8.8, 0, 20.982, PI, () => {
    g.sign('play', 0, 2.092, 0, 5.993, 0.665, 658, 86, k.neon, 0xffffff, 0.64)
    g.lamp(0, 2.313, 0.131, 0xe65548, 0.078, 0.209, 0.428)
  })
}
function department(g: Joinery) {
  const r = random(324)
  const clothes = [0x493d31, 0x9f694d, 0x847965, 0x485a53, 0x643233, 0x333c46, 0xb79a6e, 0x978b79]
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
      g.rod([-1.31, 1.671, 0], [1.31, 1.671, 0], 0.023, buff, k.brass)
      const n = i === 1 ? 0 : i === 3 ? 15 : 5
      for (let j = 0; j < n; j++) {
        const u = -1.159 + j * 0.115
        g.place(u, 0, 0, 0.134 * r(), () => {
          g.rod([0, 1.659, 0], [0, 1.548, 0], 0.008, grey)
          for (const s of [-1, 1]) g.rod([0, 1.548, 0], [0, 1.419, 0.307 * s], 0.016, oak, k.wood)
          if (j === 1 && i !== 3) return
          const c = clothes[Math.floor(r() * clothes.length)],
            l = 0.477 + r() * 0.287
          for (let b = 0; b < 8; b++) {
            const a = (b * PI) / 4,
              d = a + PI / 4
            const p = (y: number, t: number, s: number): V => [
              cos(t) * 0.043 + 0.031 * sin(y * 6.41 + b),
              y,
              sin(t) * s,
            ]
            for (const [v, w, s, h] of [
              [l, 1.19, 0.344, 0.274],
              [1.19, 1.4, 0.274, 0.323],
              [1.4, 1.51, 0.323, 0.081],
            ]) {
              g.panel(p(v, a, s), p(w, a, h), p(w, d, h), p(v, d, s), c, k.cloth)
            }
          }
        })
      }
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
    for (const u of [-4.29, 4.29]) g.place(u, 1.035, 0.18, 0.11, () => till(g))
    // A few loosely folded shirts, with creases along the cuffs.
    for (let j = 0; j < 7; j++) {
      const x = 0.842 * (j - 3) + 0.088 * r(),
        z = r() * 0.527 - 0.268
      const count = j === 3 ? 1 : 2 + Math.floor(r() * 4)
      for (let n = 0; n < count; n++) {
        const c = clothes[Math.floor(r() * clothes.length)]
        g.place(x + 0.036 * r(), 1.0335 + n * 0.071, z + 0.026 * r(), 0.15 * (r() - 0.5), () => {
          g.box(0, 0.0355, 0, 0.382, 0.071, 0.316, c, k.cloth, 31)
          g.rod([-0.191, 0.036, 0.155], [0.191, 0.036, 0.155], 0.035, c, k.cloth, 7, 0.035, true, true)
          if (n === count - 1) g.box(-0.099, 0.073, -0.049, 0.063, 0.004, 0.072, ivory, k.cloth)
        })
      }
    }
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
const oak = 0x694f38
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
