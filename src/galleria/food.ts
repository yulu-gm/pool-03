import { Joinery, k, PI, random } from './kit.ts'
import { UP, tables, counters } from './plan.ts'
import { teal, gold, ivory, bronze, coal } from './structure.ts'
import { till } from './retail.ts'
import { back, slab, soda, tray } from './snackbar.ts'

function chair(g: Joinery, tint: number) {
  for (const x of [-0.197, 0.197]) {
    g.rod([x, 0.012, -0.221], [x, 0.42, -0.133], 0.017, bronze, k.steel)
    g.rod([x, 0.016, 0.189], [x, 0.426, 0.138], 0.017, bronze, k.steel)
    g.rod([x, 0.389, -0.133], [x, 0.769, -0.204], 0.017, bronze, k.steel)
    for (const z of [-0.218, 0.189]) g.rod([x, 0, z], [x, 0.033, z], 0.021, coal, k.rubber)
  }
  slab(g, -1, tint)
  back(g, tint)
}
function service(g: Joinery, i: number) {
  const tint = [0x33615b, 0x914638, 0xc47b35][i]
  g.box(0, 0.066, -0.44, 8.648, 0.132, 0.748, bronze, k.steel)
  g.box(0, 0.5275, -0.414, 8.72, 0.791, 0.779, tint, k.tile)
  g.box(0, 0.468, -0.019, 8.69, 0.162, 0.044, ivory, k.mosaic)
  g.box(0, 0.96, -0.415, 8.759, 0.074, 0.98, 0xd5c5aa, k.stone)
  g.box(0, 1.027, -0.417, 8.784, 0.063, 0.988, 0xd3c2a1, k.stone)
  g.box(0, 1.005, 0.077, 8.784, 0.011, 0.009, gold, k.brass)
  for (const s of [-1, 1]) {
    g.box(s * 4.357, 2.148, -1.52, 0.08, 4.292, 3.134, 0xd8b792, k.tile)
    g.box(s * 4.34, 2.15, 0.069, 0.11, 4.3, 0.041, gold, k.brass, 15)
  }
  // Knee height shutter and dish pass. One counter is closed entirely.
  g.box(0, 3.761, -0.436, 8.694, 1.078, 1.14, tint, k.enamel, 47)
  g.box(0, 3.337, 0.126, 8.636, 0.038, 0.062, gold, k.brass)
  for (const s of [-1, 1]) {
    g.box(2.938 * s, 3.795, 0.146, 0.068, 0.793, 0.041, bronze, k.brass)
    g.box(0, 3.791 + s * 0.371, 0.146, 5.819, 0.041, 0.037, gold, k.brass)
  }
  g.sign(
    'logo' + (i + 11),
    0,
    3.795,
    0.147,
    5.823,
    0.712,
    720,
    122,
    i === 2 ? k.ink : k.neon,
    0xffffff,
    0.627
  )
  if (i === 2) {
    g.front(0, 2.153, -0.312, 8.59, 2.178, 0x87857c, k.shutter)
    g.box(0, 1.099, -0.303, 8.611, 0.081, 0.062, bronze, k.steel)
    g.sign('closed', 0, 1.696, -0.306, 0.93, 0.677, 288, 210)
    return
  }
  for (let j = -1; j <= 1; j++) {
    g.box(j * 2.663, 2.747, -0.32, 2.649, 0.871, 0.352, coal, k.steel)
    g.sign(
      'menu' + (i * 3 + j + 1),
      j * 2.663,
      2.75,
      -0.137,
      2.59,
      0.801,
      490,
      156,
      j === 1 && !i ? k.ink : k.neon,
      0xffffff,
      0.463 - 0.051 * j
    )
    const warm = i ? 0xffca86 : 0xc0dfdf
    const x = 2.663 * j
    g.box(x, 2.296, -0.325, 2.597, 0.042, 0.327, bronze, k.steel)
    for (const s of [-1, 1]) {
      g.box(x + s * 1.308, 2.746, -0.139, 0.031, 0.863, 0.048, 0x8c8679, k.steel)
      g.box(x, 2.747 + s * 0.411, -0.139, 2.597, 0.026, 0.047, 0x786e63, k.steel)
    }
    const active = i !== 0 || j < 1
    g.flat(
      x - 1.15,
      x + 1.15,
      -0.388,
      -0.215,
      2.273,
      active ? warm : 0x989687,
      active ? k.bulb : k.enamel,
      true,
      1.133
    )
    if (active) g.lamp(x, 2.247, -0.341, warm, 0.339, 1.129, -1)
    g.box(j * 2.767, 1.712, -2.911, 2.602, 1.42, 0.361, 0x685e50, k.steel)
    g.box(j * 2.767, 1.468, -2.644, 2.416, 0.711, 0.224, 0x232323, k.steel)
    for (let y = 0; y < 4; y++)
      g.box(j * 2.767, 1.242 + y * 0.154, -2.514, 2.401, 0.025, 0.133, 0x706e63, k.steel)
    g.box(j * 2.767, 0.544, -2.676, 2.613, 0.946, 0.857, 0x746658, k.steel)
  }
  g.place(-2.915, 1.061, -0.158, 3.02, () => till(g))
  g.box(0.25, 1.093, -0.358, 3.282, 0.069, 0.798, 0x988e80, k.steel)
  for (let j = -2; j <= 2; j++) g.box(0.25 + 0.594 * j, 1.136, -0.381, 0.56, 0.066, 0.597, 0x44392e, k.steel)
  for (const j of [-1, 0, 1]) g.box(0.25 + 1.621 * j, 1.39, -0.018, 0.027, 0.662, 0.031, gold, k.steel)
  g.box(0.25, 1.719, -0.364, 3.33, 0.06, 0.733, gold, k.steel)
  g.front(0.25, 1.402, -0.032, 3.231, 0.568, 0x779196, k.glass)
  // Soda fountain and disconnected nozzles.
  g.box(3.21, 1.467, -0.41, 1.142, 0.824, 0.601, 0x434342, k.steel)
  g.box(3.21, 1.736, -0.211, 1.163, 0.378, 0.422, 0x9b773e, k.steel)
  g.sign('cola', 3.21, 1.74, 0.009, 1.122, 0.319, 318, 93, k.neon, 0xffffff, 0.531)
  soda(g)
  for (let j = -2; j <= 2; j++) {
    g.box(3.21 + j * 0.209, 1.515, -0.074, 0.074, 0.126, 0.096, coal, k.rubber)
    g.box(3.21 + j * 0.209, 1.378, -0.089, 0.042, 0.195, 0.027, bronze, k.steel)
  }
}
export function food(g: Joinery) {
  g.group('food')
  g.box(0, UP + 0.006, -13.013, 26.313, 0.013, 0.032, bronze, k.brass, 31)
  const r = random(73)
  g.detail(7, () => {
    for (const [i, x] of counters.entries()) g.place(x, UP, -17.83, 0, () => service(g, i))
    for (const [i, [x, z]] of tables.entries())
      g.place(x, UP, z, 0.132 * (r() - 0.5), () => {
        g.lathe(
          0,
          0,
          [
            [0.005, 0.286],
            [0.037, 0.297],
            [0.061, 0.21],
            [0.079, 0.061],
            [0.716, 0.046],
          ],
          bronze,
          k.steel,
          12
        )
        slab(g, i, i % 3 ? 0xbda989 : 0xac987a)
        for (const s of [-1, 1])
          g.place(s * (0.633 + r() * 0.168), 0, -0.166 + r() * 0.39, (-s * PI) / 2 + 0.73 * (r() - 0.5), () =>
            chair(g, i % 2 ? 0x74483a : 0x385c54)
          )
        if (i % 3 === 0 || i === 5) {
          g.place(0.03, 0.775, 0.066, r(), () => tray(g, i))
        }
      })
    for (let i = -2; i <= 2; i++) {
      const x = i * 4.916,
        z = -12.51
      g.rod([x, UP + 2.971, z], [x, 10.449, z], 0.011, bronze, k.steel)
      g.lathe(
        x,
        z,
        [
          [UP + 2.69, 0.295],
          [UP + 2.74, 0.311],
          [UP + 2.944, 0.09],
          [UP + 3.03, 0.051],
        ],
        teal,
        k.enamel,
        18
      )
      g.lathe(
        x,
        z,
        [
          [UP + 2.632, 0],
          [UP + 2.679, 0.225],
          [UP + 2.712, 0.267],
        ],
        i === 1 ? 0x504433 : 0xffcb8b,
        i === 1 ? k.enamel : k.bulb,
        16
      )
      g.lathe(
        x,
        z,
        [
          [UP + 2.681, 0.29],
          [UP + 2.702, 0.313],
          [UP + 2.714, 0.306],
        ],
        0x9d7a53,
        k.brass,
        18
      )
      g.rod([x, UP + 2.995, z], [x, UP + 3.093, z], 0.05, bronze, k.steel, 8, 0.031)
      g.rod([x, 10.371, z], [x, 10.449, z], 0.072, bronze, k.steel, 8, 0.09, true)
      if (i !== 1) g.lamp(x, UP + 2.583, z, 0xffc591, 1.129, 0.22, 0.764)
    }
  })
}
