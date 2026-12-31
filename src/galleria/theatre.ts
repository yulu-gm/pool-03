import { Joinery, k, PI, cos, random, type V } from './kit.ts'
import { UP, ticket } from './plan.ts'
import { gold, bronze } from './structure.ts'

const red = 0x752f2e
function button(g: Joinery) {
  g.box(0, 0, 0, 0.322, 0.191, 0.082, 0x655d52, k.steel)
  g.box(-0.084, 0, 0.051, 0.105, 0.102, 0.033, 0x252622, k.rubber)
  g.rod([-0.084, 0, 0.06], [-0.084, 0, 0.098], 0.041, 0xbe4226, k.enamel, 11, 0.036, true)
  g.sign('push', 0.059, 0.022, 0.045, 0.148, 0.061, 150, 61)
  g.front(0.062, -0.032, 0.045, 0.036, 0.012, 0xff6732, k.bulb, 1.83)
  for (const x of [-0.14, 0.14])
    for (const y of [-0.074, 0.074]) {
      g.rod([x, y, 0.041], [x, y, 0.048], 0.008, 0x867460, k.brass, 8, 0.008, true)
      g.front(x, y, 0.049, 0.011, 0.002, bronze, k.steel)
    }
}
function ticketBooth(g: Joinery) {
  g.place(ticket[0], 0, 0, -PI / 2, () => {
    g.box(0, 0.534, 0, 4.88, 1.06, 1.72, 0x733b2f, k.wood)
    g.box(0, 0.087, 0, 4.915, 0.174, 1.747, bronze, k.steel)
    g.box(0, 1.068, 0, 5.008, 0.096, 1.942, 0xdabda3, k.stone)
    g.box(0, 1.013, 0, 4.994, 0.024, 1.938, gold, k.brass)
    g.box(0, 2.817, 0, 5.012, 0.413, 1.957, red, k.steel)
    g.box(0, 2.591, 0, 5.026, 0.062, 1.986, gold, k.brass)
    g.sign('tickets', 0, 2.836, 0.983, 4.78, 0.322, 784, 62, k.neon, 0xffffff, 1.036)
    g.sign('times', 0, 2.813, -0.987, -4.78, 0.339, 784, 62, k.ink)
    for (let i = -2; i <= 2; i++) {
      g.box(i * 1.208, 1.854, 0.703, 0.047, 1.47, 0.058, bronze, k.brass)
      g.box(i * 1.208, 1.854, -0.703, 0.047, 1.47, 0.058, bronze, k.brass)
      for (const s of [-1, 1]) g.box(i * 1.208, 0.579, 0.862 * s, 0.042, 0.846, 0.035, gold, k.brass)
    }
    g.front(0, 1.924, 0.704, 4.854, 1.25, 0x749896, k.glass)
    g.front(0, 1.847, -0.705, 4.854, 1.45, 0x749896, k.glass)
    g.box(0, 1.303, 0.709, 4.86, 0.049, 0.061, gold, k.brass)
    for (const s of [-1, 1]) {
      g.wall(2.414 * s, 1.83, 0, 1.4, 1.474, -PI / 2, 0x779894, k.glass)
      const till = s * 1.737
      g.box(till, 1.228, 0.226, 0.61, 0.213, 0.518, 0x3e3531, k.enamel)
      g.box(till, 1.211, 0.484, 0.54, 0.127, 0.019, 0x796d5a, k.steel)
      g.box(till, 1.211, 0.498, 0.394, 0.031, 0.018, 0x24211f, k.rubber)
      g.sign('stub', till, 1.179, 0.513, 0.173, 0.072, 208, 90, k.ink)
      // Two ticket windows with matching coin trays and brass speak-throughs.
      const x = 1.88 * s
      g.box(x, 1.123, 0.756, 0.402, 0.014, 0.366, gold, k.brass)
      g.box(x, 1.132, 0.756, 0.37, 0.006, 0.333, 0x3e3735, k.rubber)
      for (const a of [-1, 1]) g.box(x + 0.194 * a, 1.14, 0.756, 0.012, 0.032, 0.374, bronze, k.steel)
      g.rod([x, 1.724, 0.682], [x, 1.724, 0.729], 0.123, gold, k.brass, 20, 0.123, true)
      g.rod([x, 1.724, 0.727], [x, 1.724, 0.742], 0.106, 0x302823, k.steel, 20, 0.103, true)
      for (let j = -5; j <= 5; j++)
        g.box(
          x,
          1.724 + j * 0.016,
          0.744,
          0.016 * Math.sqrt(151 - 4 * j * j),
          0.006,
          0.009,
          0x897656,
          k.brass
        )
      for (const a of [-1, 1])
        g.rod([x + 0.149 * a, 2.407, 0.685], [x + 0.149 * a, 2.564, 0.685], 0.008, gold, k.brass)
      g.box(x, 2.323, 0.705, 0.391, 0.19, 0.076, 0x462823, k.steel)
      g.sign(s > 0 ? 'window1' : 'window2', x, 2.326, 0.747, 0.349, 0.151, 232, 110)
      for (let j = 0; j < 4; j++) {
        g.place(x - 0.118 + 0.037 * j, 1.136 + j * 0.0016, 0.791 + (j % 2) * 0.022, 0.46 * j, () => {
          g.panel(
            [-0.075, 0, 0.035],
            [0.075, 0, 0.035],
            [0.075, 0, -0.035],
            [-0.075, 0, -0.035],
            0xffffff,
            k.ink,
            undefined,
            g.card('stub', 208, 90)
          )
        })
      }
      g.box(s * 1.737, 1.402, 0.012, 0.586, 0.347, 0.188, 0x846652, k.steel)
      g.box(s * 1.737, 1.428, 0.112, 0.523, 0.19, 0.071, 0x302929, k.steel)
      g.sign('fare', s * 1.737, 1.423, 0.153, 0.454, 0.124, 128, 40, k.neon, 0xffffff, 0.317)
      g.box(s * 0.73, 1.788, 0.724, 0.959, 0.592, 0.041, 0xbbaa91, k.wood)
      g.sign(s > 0 ? 'trial' : 'admit', s * 0.73, 1.788, 0.749, 0.91, 0.56, 360, 220)
      g.flat(1.29 * s - 0.43, 1.29 * s + 0.43, -0.118, 0.123, 2.551, 0xffcc95, k.bulb, true, 1.75)
      g.lamp(s * 1.29, 2.483, 0, 0xffc795, 0.546, 0.184)
      g.box(s * 2.479, 2.844, 0, 0.078, 0.233, 1.846, gold, k.brass)
      g.place(s * 2.524, 2.844, 0, (s * PI) / 2, () =>
        g.sign('tickets', 0, 0, 0, 1.731, 0.2, 784, 62, k.neon, 0xffffff, 0.54)
      )
      g.flat(0.939 * s - 0.533, 0.939 * s + 0.533, 0.815, 0.895, 2.556, 0xffefd6, k.bulb, true, 0.841)
      g.lamp(s * 0.951, 2.47, 0.926, 0xffd597, 0.48, 0.168)
      g.box(s * 1.993, 1.008, 0.964, 0.908, 0.06, 0.048, 0x947348, k.brass)
      // Warm wall sconces face the booth from the promenade side.
      g.place(s * 3.759, 2.21, 2.063, PI, () => {
        g.box(0, 0, 0, 0.327, 0.704, 0.051, bronze, k.brass)
        g.box(0, 0.005, 0.057, 0.273, 0.59, 0.082, 0xf3c38a, k.bulb)
        for (const a of [-0.293, -0.217, 0.217, 0.293]) g.box(0, a, 0.072, 0.349, 0.032, 0.163, gold, k.brass)
        g.lamp(0, 0.347, 0.177, 0xffbb78, 0.488, 0.174, 0.14)
        g.lamp(0, -0.339, 0.232, 0xffcb91, 0.771, 0.223, 0.74)
      })
    }
    g.box(0, 1.284, 0.732, 0.39, 0.338, 0.303, 0x432920, k.wood)
    g.lamp(0, 2.457, 0.958, 0xffcd93, 0.263, 0.123)
    g.flat(-0.157, 0.157, 0.77, 0.904, 2.554, 0xfad292, k.bulb, true, 1.345)
    g.place(0, 1.337, 0.894, 0, () => button(g))
  })
  for (const s of [-1, 1]) {
    // The divided brass rail leads from the poster case to the two
    // aisles. Its opening is the full width of each accessible door.
    g.place(25.855, 1.837, s * 5.725, -PI / 2, () => {
      g.box(0, 0, 0, 2.81, 1.56, 0.174, 0x847262, k.brass)
      g.sign('auditorium', 0, 0, 0.094, 2.67, 1.433, 482, 254, k.neon, 0xffffff, 0.729)
    })
    g.lamp(24.551, 3.34, 6.527 * s, 0xffb178, 0.579, 0.381)
  }
}
function cushion(g: Joinery, tint: number) {
  // The back panel is a pressed steel shell. The upholstery adds a rolled
  // edge over it, with a shorter neck roll and two separate cast legs.
  const contour = [
    [-0.256, 0.34],
    [-0.267, 0.879],
    [-0.228, 0.976],
    [-0.157, 1.013],
    [0.157, 1.013],
    [0.228, 0.976],
    [0.267, 0.879],
    [0.256, 0.34],
  ]
  const point = (j: number, z: number): V => [contour[j][0], contour[j][1], z - 0.123 * contour[j][1]]
  for (let j = 1; j < contour.length; j++) {
    const p = point(j - 1, -0.103),
      q = point(j, -0.103),
      r = point(j, -0.233),
      s = point(j - 1, -0.233)
    g.panel(p, q, r, s, tint, k.cloth)
    const centre: V = [0, 0.622, -0.135]
    g.panel(q, p, centre, centre, tint, k.cloth)
    const back: V = [0, 0.697, -0.348]
    g.panel(s, r, back, back, 0x392726, k.enamel)
  }
  g.box(0, 0.454, -0.001, 0.483, 0.388, 0.167, tint, k.cloth)
  g.box(0, 0.451, 0.09, 0.444, 0.313, 0.03, 0x452526, k.enamel)
  g.box(0, 0.855, -0.347, 0.117, 0.038, 0.019, gold, k.brass)
}
function chairs(g: Joinery) {
  const r = random(883)
  g.detail(3, () => {
    for (let row = 0; row < 8; row++)
      for (const s of [-1, 1]) {
        const x = 27.6 + 1.025 * row
        g.place(x, 0, s * 4.38, PI / 2, () => {
          for (let j = -5; j <= 5; j++) {
            const u = 0.633 * j
            g.box(u, 0.303, -0.09, 0.067, 0.602, 0.139, 0x31221e, k.steel)
            g.box(u, 0.039, -0.093, 0.124, 0.071, 0.394, bronze, k.steel)
            g.box(u, 0.613, -0.032, 0.087, 0.053, 0.412, 0x713c25, k.wood)
            if (j !== 5) {
              g.place(u + 0.316, 0, 0.092, 0, () => cushion(g, r() < 0.713 ? 0x884034 : 0x702f2d))
            }
          }
          if (row % 2 === 0)
            for (const j of [-1, 1]) {
              g.box(j * 3.188, 0.217, -0.064, 0.047, 0.254, 0.263, 0x3a2528, k.steel)
              g.wall(j * 3.217, 0.162, -0.064, 0.127, 0.044, (j * PI) / 2, 0xffb76c, k.bulb)
              g.lamp(j * 3.243, 0.156, -0.064, 0xff9745, 0.038, 0.038, 0.3)
            }
        })
      }
  })
}
function projection(g: Joinery) {
  g.place(26.15, 0, 0, PI / 2, () => {
    g.box(0, 3.467, 0.022, 2.44, 0.609, 0.108, bronze, k.wood)
    g.front(0, 3.46, 0.078, 2.313, 0.51, 0x111316, k.enamel)
    g.rod([0, 3.496, 0.078], [0, 3.496, 0.29], 0.157, 0x272725, k.steel, 16, 0.141, true)
    g.rod([0, 3.496, 0.274], [0, 3.496, 0.299], 0.123, gold, k.brass, 16, 0.121, true)
    g.front(0, 3.49, 0.301, 0.124, 0.122, 0xffd791, k.bulb, 2.31)
    g.box(0, 1.273, 0.023, 0.481, 0.468, 0.147, 0x54382d, k.steel)
    g.place(0, 1.213, 0.102, 0, () => button(g))
    g.sign('trial', 0, 1.698, 0.061, 0.584, 0.334, 360, 220, k.neon, 0xffffff, 0.338)
    g.lamp(0, 1.86, 0.34, 0xffb876, 0.257, 0.112, 0.21)
  })
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      g.place(28.26 + 3.55 * j, 2.52, s * 10.572, s === 1 ? PI : 0, () => {
        g.box(0, 0, 0, 0.37, 1.024, 0.165, bronze, k.brass)
        g.front(0, 0, 0.089, 0.29, 0.958, 0xffb768, k.bulb, 2.117)
        for (const y of [-0.414, -0.072, 0, 0.072, 0.414])
          g.box(0, y, 0.124, 0.38, 0.03, 0.083, gold, k.brass)
        g.lamp(0, 0.57, 0.21, 0xff8b4a, 0.563, 0.158, 0.196)
        g.lamp(0, -0.575, 0.21, 0xffaf6a, 0.482, 0.145, 0.439)
      })
    }
    g.place(26.167, 3.063, s * 9.066, PI / 2, () => {
      g.box(0, 0, 0, 0.762, 0.321, 0.124, 0x75372a, k.steel)
      g.sign('exit', 0, 0, 0.068, 0.704, 0.26, 210, 86, k.neon, 0xffffff, 1.369)
      g.lamp(0, -0.08, 0.144, 0xff5329, 0.213, 0.146, 0.418)
    })
    g.box(31.949, 0.321, 10.545 * s, 11.882, 0.643, 0.132, bronze, k.wood)
    g.box(31.949, 0.653, 10.545 * s, 11.896, 0.037, 0.147, gold, k.brass)
    for (let j = 0; j < 41; j++) {
      const z = s * (4.343 + j * 0.15)
      const x = 37.46 + 0.042 * cos(j * 12.123)
      const u = j % 2 ? 0.119 : -0.117
      g.wall(x + u, 2.266, z, 0.244, 4.529, -PI / 2 + u * 7.291, j % 2 ? 0x78362e : 0x532826, k.cloth)
    }
  }
  g.box(37.53, 0.141, 0, 0.917, 0.281, 20.878, 0x543933, k.wood)
  g.box(37.426, 0.308, 0, 0.69, 0.067, 20.848, 0x755139, k.wood)
  for (const z of [-3.9, 0, 3.9]) g.lamp(36.919, 2.711, z, 0xffeed6, 0.323, 0.416, 0.027)
}
export function theatre(g: Joinery) {
  g.group('tickets')
  g.place(0, UP, 0, 0, () => ticketBooth(g))
  g.group('auditorium')
  g.place(0, UP, 0, 0, () => {
    chairs(g)
    projection(g)
  })
}
