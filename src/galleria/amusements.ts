import { Joinery, type V, k, PI, cos, sin, unit } from './kit.ts'
import { games, arcadeTables } from './plan.ts'

const metal = 0x8d897c,
  coin = 0xba422b,
  black = 0x242123,
  lip = 0x4b4440,
  rib = 0xa66e3f
const titles = [0x763428, 0x364657, 0x813924]
const trim = [0xf1a866, 0x96a2c0, 0x9bbca0]

// The raster is on a convex tube set behind four countersunk mouldings.
// Smooth normals keep the opposite row moving across unpowered glass.
function monitor(g: Joinery, model: number, live: boolean) {
  const [u0, v0, u1, , , , , v1] = g.card('video' + model, 320, 240)
  const z = (y: number) => 0.263 - 0.332 * (y - 1.112)
  const vertex = (i: number, j: number): V => {
    const x = i / 5 - 1,
      y = j / 4 - 1,
      h = 1.326 + 0.208 * y * (1 - 0.043 * x * x)
    return [0.277 * x * (1 - 0.042 * y * y), h, z(h) + 0.026 * (1 - x * x) + 0.017 * (1 - y * y)]
  }
  const normal = (i: number, j: number) => unit([0.192 * (i / 5 - 1), 0.332 + 0.163 * (j / 4 - 1), 1])
  const st = (i: number, j: number) => [u0 + ((u1 - u0) * i) / 10, v0 + ((v1 - v0) * j) / 8]
  const rim = (i: number, j: number): V => {
    const y = 1.326 + 0.251 * (j / 4 - 1)
    return [0.337 * (i / 5 - 1), y, z(y) + 0.027]
  }
  const side = (i: number, j: number, x: number, y: number) => {
    g.panel(vertex(x, y), vertex(i, j), rim(i, j), rim(x, y), 0x211f21, k.rubber)
  }
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 8; j++) {
      const a = i + 1,
        b = j + 1
      g.panel(
        vertex(i, j),
        vertex(a, j),
        vertex(a, b),
        vertex(i, b),
        live ? 0xffffff : 0x262729,
        live ? k.crt : k.mirror,
        [normal(i, j), normal(a, j), normal(a, b), normal(i, b)],
        [...st(i, j), ...st(a, j), ...st(a, b), ...st(i, b)]
      )
      if (i === 0) side(i, b, i, j)
      if (j === 0) side(i, j, a, j)
      if (j === 7) side(a, b, i, b)
      if (i === 9) side(a, j, a, b)
    }
  g.panel([-0.337, 0.941, 0.316], [0.337, 0.941, 0.316], rim(10, 0), rim(0, 0), black, k.enamel)
  g.panel(rim(0, 8), rim(10, 8), [0.337, 1.626, 0.133], [-0.337, 1.626, 0.133], black, k.rubber)
  for (const s of [-1, 1])
    for (let j = 0; j < 6; j++)
      g.box(s * 0.237, 1.034 - j * 0.009, 0.314 + j * 0.001, 0.153, 0.004, 0.004, lip, k.rubber)
  g.sign('warning', 0, 1.02, 0.32, 0.19, 0.061, 168, 54, k.ink)
}
function slot(g: Joinery, live: boolean) {
  g.box(0, 0, 0.01, 0.334, 0.368, 0.031, lip, k.steel)
  g.box(0, 0, 0.033, 0.303, 0.339, 0.022, black, k.rubber)
  g.rod([0, 0.034, 0.044], [0, 0.034, 0.053], 0.015, metal, k.steel, 9, 0.015, true)
  for (const s of [-1, 1]) {
    const x = 0.086 * s
    g.box(x, 0.071, 0.058, 0.083, 0.119, 0.042, 0x47413b, k.enamel)
    g.box(x, 0.087, 0.082, 0.062, 0.071, 0.016, coin, k.enamel)
    g.sign(
      'quarter',
      x,
      0.087,
      0.092,
      0.054,
      0.062,
      60,
      68,
      live ? k.neon : k.ink,
      0xffffff,
      live ? 0.686 : 1
    )
    g.box(x, 0.038, 0.081, 0.043, 0.008, 0.008, 0x0c0c0b, k.rubber)
    g.box(x, -0.097, 0.057, 0.058, 0.064, 0.03, metal, k.steel)
    g.box(x, -0.097, 0.075, 0.048, 0.048, 0.011, 0x121112, k.rubber)
    for (const t of [-1, 1])
      g.rod(
        [s * 0.153, t * 0.167, 0.024],
        [s * 0.153, t * 0.167, 0.029],
        0.005,
        metal,
        k.steel,
        6,
        0.005,
        true
      )
  }
}
function cabinet(g: Joinery, i: number) {
  const model = i % 3,
    shade = titles[model]
  const live = i === 0 || i === 3 || i === 5
  g.box(0, 0.042, 0, 0.706, 0.084, 0.748, black, k.rubber)
  g.box(0, 0.463, 0, 0.749, 0.802, 0.817, shade, k.wood)
  g.box(0, 0.115, 0.411, 0.689, 0.056, 0.028, lip, k.steel)
  g.box(0, 1.28, -0.159, 0.739, 0.887, 0.52, black, k.rubber)
  g.box(0, 0.897, 0.031, 0.743, 0.092, 0.901, 0x262326, k.enamel)
  g.box(0, 0.858, 0.472, 0.756, 0.024, 0.033, lip, k.rubber)
  g.box(0, 1.738, -0.035, 0.783, 0.27, 0.756, shade, k.enamel)
  g.sign('game' + model, 0, 1.74, 0.349, 0.73, 0.219, 336, 100, live ? k.neon : k.ink, 0xffffff, 0.84)
  g.box(0, 1.609, 0.352, 0.786, 0.034, 0.035, black, k.rubber)
  g.box(0, 1.867, 0.352, 0.786, 0.035, 0.034, lip, k.steel)
  g.place(0, 0.562, 0.407, 0, () => slot(g, live))
  monitor(g, model, live)
  g.panel(
    [-0.327, 0.944, 0.461],
    [0.327, 0.944, 0.461],
    [0.327, 0.944, 0.302],
    [-0.327, 0.944, 0.302],
    0xffffff,
    k.ink,
    undefined,
    g.card('controls' + model, 422, 112)
  )
  for (const s of [-1, 1]) {
    g.box(0.358 * s, 1.304, -0.031, 0.049, 0.785, 0.655, shade, k.wood)
    g.box(0.36 * s, 1.318, 0.299, 0.038, 0.711, 0.028, trim[model], k.steel)
    g.box(0.362 * s, 0.464, 0.412, 0.024, 0.783, 0.022, black, k.rubber)
    g.place(0.384 * s, 1.266, -0.028, (s * PI) / 2, () =>
      g.sign('posterCab' + model, 0, 0, 0, 0.589, 0.638, 192, 208)
    )
    const x = 0.156 * s - 0.041
    g.rod([x, 0.939, 0.387], [x, 0.95, 0.387], 0.044, black, k.rubber, 12, 0.039, true)
    g.rod([x, 0.942, 0.387], [x, 1.034, 0.387], 0.008, metal, k.steel, 8)
    g.lathe(
      x,
      0.387,
      [
        [1.012, 0.004],
        [1.019, 0.021],
        [1.035, 0.027],
        [1.052, 0.021],
        [1.061, 0.003],
      ],
      0x993323,
      k.enamel,
      10
    )
    for (let j = 0; j < 2; j++) {
      const a = x + 0.088 + 0.055 * j
      g.rod([a, 0.943, 0.388], [a, 0.951, 0.388], 0.023, black, k.rubber, 10, 0.023, true)
      g.rod([a, 0.951, 0.388], [a, 0.961, 0.388], 0.019, j ? 0xc59743 : coin, k.enamel, 10, 0.016, true)
    }
    g.rod([s * 0.044, 0.934, 0.337], [s * 0.044, 0.957, 0.337], 0.015, 0xceb482, k.enamel, 9, 0.014, true)
  }
  if (live) g.lamp(0, 1.287, 0.435, model === 2 ? 0x77b89b : 0x80b7c4, 0.17, 0.19, 0.168)
}

// A glazed, sloping wide-body pinball cabinet. Physical guides, flippers,
// drain, launch lane and pop bumpers share the gradient of the wood.
function table(g: Joinery, j: number) {
  const live = j === 0
  const shade = j ? 0x2c414e : 0x79352c,
    cap = j ? 0x6fafc4 : 0xe8b257
  const board = (x: number, z: number, h = 0): V => [x, 0.862 - 0.085 * z + h, z]
  const bar = (a: number, b: number, x: number, z: number, y: number, r: number, c: number) => {
    g.rod(board(a, b, y), board(x, z, y), r, c, k.steel, 7, r, true, true)
  }
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      g.rod([0.363 * x, 0.017, 0.684 * z], [0.312 * x, 0.671, 0.606 * z], 0.027, metal, k.steel, 8, 0.042)
      g.rod([0.363 * x, 0, 0.684 * z], [0.363 * x, 0.028, 0.684 * z], 0.048, black, k.rubber, 8, 0.044, true)
    }
  g.box(0, 0.694, 0, 0.825, 0.19, 1.565, shade, k.wood)
  g.panel(
    board(-0.375, 0.753),
    board(0.375, 0.753),
    board(0.375, -0.619),
    board(-0.375, -0.619),
    0xffffff,
    k.ink,
    undefined,
    g.card('pitch' + j, 348, 646)
  )
  g.panel(
    board(-0.374, 0.751, 0.094),
    board(0.374, 0.751, 0.094),
    board(0.374, -0.631, 0.094),
    board(-0.374, -0.631, 0.094),
    0x868780,
    k.glass
  )
  g.box(0, 0.826, 0.767, 0.82, 0.127, 0.043, shade, k.wood)
  g.box(0, 0.895, 0.747, 0.836, 0.025, 0.094, metal, k.steel)
  for (const s of [-1, 1]) {
    const wall: V[] = [
      [s * 0.411, 0.701, 0.771],
      [s * 0.411, 0.701, -0.761],
      board(s * 0.411, -0.761, 0.091),
      board(s * 0.411, 0.771, 0.091),
    ]
    if (s < 0) wall.reverse()
    g.panel(wall[0], wall[1], wall[2], wall[3], shade, k.wood)
    const lip0 = [
      board(s * 0.375, -0.621),
      board(s * 0.375, 0.764),
      board(s * 0.375, 0.764, 0.094),
      board(s * 0.375, -0.621, 0.094),
    ]
    if (s < 0) lip0.reverse()
    g.panel(lip0[0], lip0[1], lip0[2], lip0[3], black, k.rubber)
    bar(0.391 * s, 0.736, 0.391 * s, -0.735, 0.094, 0.025, metal)
    g.box(s * 0.41, 0.749, 0.568, 0.019, 0.103, 0.223, metal, k.steel)
    g.rod([s * 0.415, 0.756, 0.573], [s * 0.445, 0.756, 0.573], 0.034, coin, k.enamel, 9, 0.029, true)
    const x = s * 0.171 - 0.016
    bar(x, 0.438, s * 0.046 - 0.016, 0.51, 0.029, 0.021, coin)
    g.rod(board(x, 0.438), board(x, 0.438, 0.057), 0.026, black, k.enamel, 11, 0.024, true)
    bar(x, 0.431, s * 0.045 - 0.016, 0.504, 0.049, 0.012, cap)
    const l = 0.278 * s - 0.01
    bar(l, 0.322, l, 0.073, 0.036, 0.013, cap)
    bar(l, 0.322, x, 0.391, 0.035, 0.012, 0xbcc1b8)
    for (const z of [0.073, 0.321]) {
      g.rod(board(l, z), board(l, z, 0.066), 0.019, metal, k.steel, 8, 0.017, true)
    }
    bar(s * 0.349 - 0.016, 0.347, s * 0.349 - 0.016, -0.357, 0.021, 0.009, metal)
    bar(0.319 * s - 0.016, -0.36, 0.18 * s - 0.016, -0.535, 0.027, 0.012, metal)
  }
  bar(-0.196, -0.533, 0.164, -0.533, 0.028, 0.011, metal)
  for (const [i, [x, z]] of [
    [-0.122, -0.325],
    [0.116, -0.349],
    [0.007, -0.126],
    [-0.166, 0.082],
    [0.134, 0.099],
  ].entries()) {
    g.rod(board(x, z), board(x, z, 0.047), 0.049, black, k.rubber, 12, 0.041, true)
    g.rod(board(x, z, 0.039), board(x, z, 0.058), 0.07, coin, k.enamel, 14, 0.071, true)
    g.rod(board(x, z, 0.058), board(x, z, 0.073), 0.064, cap, k.enamel, 14, 0.051, true)
    const c = board(x, z, 0.077)
    g.lathe(
      x,
      z,
      [
        [c[1] - 0.007, 0.043],
        [c[1] + 0.006, 0.031],
        [c[1] + 0.009, 0.0003],
      ],
      live && i % 2 === 0 ? 0xf89e45 : 0xd1be92,
      live && i % 2 === 0 ? k.bulb : k.enamel,
      10
    )
    if (live && i % 2 === 0) g.lamp(x, c[1] + 0.044, z, 0xff9848, 0.029, 0.06, 0.3)
  }
  bar(0.282, 0.583, 0.282, -0.345, 0.035, 0.009, metal)
  bar(0.332, 0.731, 0.332, 0.566, 0.037, 0.014, metal)
  const center = board(0.329, 0.521, 0.026)
  g.lathe(
    0.329,
    0.521,
    [
      [center[1] - 0.026, 0.004],
      [center[1] - 0.018, 0.02],
      [center[1], 0.026],
      [center[1] + 0.018, 0.019],
      [center[1] + 0.025, 0.003],
    ],
    metal,
    k.mirror,
    10
  )
  g.rod([0.331, 0.817, 0.771], [0.331, 0.817, 0.88], 0.016, metal, k.steel)
  g.rod([0.331, 0.817, 0.85], [0.331, 0.817, 0.876], 0.031, coin, k.enamel, 10, 0.036, true)
  g.box(0, 0.858, -0.723, 0.806, 0.153, 0.215, shade, k.wood)
  g.box(0, 1.328, -0.715, 0.851, 0.792, 0.202, black, k.enamel)
  g.box(0, 1.337, -0.819, 0.766, 0.62, 0.017, 0x3b3431, k.wood)
  for (let i = -3; i <= 3; i++) g.box(0, 1.461 + i * 0.032, -0.829, 0.57, 0.014, 0.017, 0x181613, k.rubber)
  g.box(0, 1.119, -0.83, 0.214, 0.062, 0.022, metal, k.steel)
  g.place(0, 1.117, -0.845, PI, () => g.sign('register', 0, 0, 0, 0.142, 0.052, 156, 64))
  g.box(-0.081, 0.703, 0.791, 0.282, 0.167, 0.019, black, k.steel)
  for (const x of [-0.149, -0.024]) {
    g.box(x, 0.722, 0.803, 0.072, 0.081, 0.027, metal, k.steel)
    g.box(x, 0.731, 0.822, 0.048, 0.057, 0.016, coin, k.enamel)
    g.sign('quarter', x, 0.731, 0.832, 0.043, 0.049, 60, 68, live ? k.neon : k.ink, 0xffffff, live ? 0.37 : 1)
  }
  g.sign(
    'backGlass' + j,
    0,
    1.421,
    -0.611,
    0.771,
    0.51,
    464,
    310,
    live ? k.neon : k.ink,
    0xffffff,
    live ? 0.43 : 1
  )
  g.sign(
    'score' + j,
    0,
    1.079,
    -0.61,
    0.441,
    0.115,
    284,
    72,
    live ? k.neon : k.ink,
    0xffffff,
    live ? 0.746 : 1
  )
  for (const x of [-0.319, 0.319])
    for (let i = -3; i <= 3; i++) g.box(x, 1.081 + i * 0.014, -0.615, 0.114, 0.007, 0.011, lip, k.steel)
  if (live) g.lamp(0, 1.489, -0.336, 0xf9bb76, 0.81, 0.258, 0.34)
}

export function gamesRoom(g: Joinery) {
  for (const [i, [x, z]] of games.entries()) {
    g.place(x, 0, z, x > 9 ? -PI / 2 : PI / 2, () => cabinet(g, i))
  }
  for (const [j, [x, z]] of arcadeTables.entries()) {
    g.place(x, 0, z, j ? 0.039 : -0.073, () => table(g, j))
  }
  g.place(8.8, 0, 20.982, PI, () => {
    g.sign('play', 0, 2.092, 0, 5.993, 0.665, 658, 86, k.neon, 0xffffff, 0.57)
    g.lamp(0, 2.313, 0.221, 0xe65548, 0.342, 0.377, 0.382)
  })
}
