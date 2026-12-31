import { Joinery, PI, k } from './kit.ts'
import { liftZ, UP } from './plan.ts'

// Both landing doors are in pockets behind the wall. The clear height is
// deliberately awkward: the hair of the pageant doll has 90 mm to spare.
const steel = 0x585851,
  black = 0x262729,
  width = 1.51,
  lintel = 4.568
export const slide = width + 0.01
function landing(g: Joinery, f: number) {
  g.group('west')
  const h = f ? 5.25 : 4.67
  // Local u goes towards the north (decreasing Z).
  const u = -liftZ,
    left = f ? -13 : -2.4
  const wall = f ? 0xbbb5a7 : 0xbeb7a9
  g.front((left + u - width) * 0.5, h / 2, 0, u - width - left, h, wall, k.render)
  g.front((13 + u + width) * 0.5, h / 2, 0, 13 - u - width, h, wall, k.render)
  g.front(u, (h + lintel) / 2, 0, 2 * width, h - lintel, wall, k.render)
  g.place(u, 0, 0, 0, () => {
    g.box(0, lintel + 0.042, 0.026, 3.32, 0.084, 0.23, steel, k.steel)
    g.box(0, 0.0085, -0.083, 3.01, 0.017, 0.277, 0x82796b, k.steel)
    for (const z of [-0.139, -0.094]) g.flat(-width, width, z - 0.01, z + 0.01, 0.0175, black, k.rubber)
    for (const s of [-1, 1]) {
      g.box(s * 1.586, lintel / 2, 0.026, 0.152, lintel, 0.222, steel, k.steel)
      g.box(s * 1.625, lintel / 2, 0.149, 0.019, lintel, 0.024, 0x867d6b, k.steel)
      g.box(s * 1.589, 0.457, 0.15, 0.184, 0.914, 0.08, 0x82653a, k.brass, 31)
      for (let i = 0; i < 4; i++) g.front(s * 1.589, 0.121 + i * 0.196, 0.191, 0.182, 0.09, black, k.enamel)
      // The short reveal all around the opening keeps the door pocket dark.
      g.box(s * 1.534, lintel / 2, -0.068, 0.041, lintel, 0.052, black, k.rubber, 15)
    }
    g.box(1.914, 1.373, 0.029, 0.235, 0.451, 0.068, 0x928778, k.steel)
    g.box(1.914, 1.406, 0.079, 0.142, 0.254, 0.032, black, k.rubber)
    for (const y of [1.354, 1.46]) {
      g.rod([1.914, y, 0.088], [1.914, y, 0.117], 0.037, 0x938e81, k.steel, 10, 0.033, true)
    }
    g.sign('hoist', 1.956, 1.881, 0.021, 0.446, 0.249, 318, 176)
    g.box(-1.966, 1.746, 0.035, 0.394, 0.496, 0.07, black, k.enamel)
    g.sign(f ? 'upperLanding' : 'lowerLanding', -1.966, 1.746, 0.073, 0.359, 0.456, 119, 152)
    g.box(-1.966, 2.197, 0.068, 0.299, 0.151, 0.136, black, k.steel)
    for (const j of [-1, 1]) {
      g.group('pilot' + f + (j < 0 ? 'a' : 'b'))
      g.rod(
        [-1.966 + 0.072 * j, 2.197, 0.117],
        [-1.966 + 0.072 * j, 2.197, 0.16],
        0.046,
        0xf7aa56,
        k.bulb,
        10,
        0.042,
        true
      )
    }
    for (const s of [-1, 1]) {
      const x = s * (width * 0.5 + 0.002)
      g.group('shutter' + f + (s < 0 ? 'a' : 'b'))
      g.box(x, lintel * 0.5, -0.154, width - 0.003, lintel - 0.014, 0.09, 0x737974, k.steel)
      g.box(x, lintel * 0.5, -0.101, width - 0.092, lintel - 0.141, 0.018, 0x626761, k.enamel)
      g.box(0.028 * s, lintel * 0.5, -0.084, 0.038, lintel - 0.07, 0.041, 0x333432, k.rubber)
      g.box(x, 0.29, -0.081, 1.412, 0.503, 0.023, 0x82796b, k.steel)
      for (let i = 0; i < 5; i++) {
        g.box(x, 0.61 + 0.777 * i, -0.077, 1.39, 0.049, 0.031, 0x878275, k.steel)
        for (const a of [-0.632, 0, 0.632])
          g.rod(
            [x + a, 0.61 + 0.777 * i, -0.065],
            [x + a, 0.61 + 0.777 * i, -0.05],
            0.013,
            0x433f39,
            k.steel,
            6,
            0.013,
            true
          )
      }
      g.box(0.311 * s, 1.742, -0.071, 0.345, 0.521, 0.039, black, k.steel)
      g.box(0.311 * s, 1.742, -0.046, 0.272, 0.441, 0.019, 0x20271e, k.enamel)
      for (let i = -2; i <= 2; i++)
        g.box(0.311 * s + 0.049 * i, 1.742, -0.03, 0.007, 0.447, 0.013, steel, k.steel)
      g.box(0.148 * s, 1.177, -0.057, 0.093, 0.275, 0.061, black, k.rubber)
    }
  })
}
export function freight(g: Joinery) {
  for (let f = 0; f < 2; f++) g.place(-22, f * UP, 0, PI / 2, () => landing(g, f))
  g.group('shaft')
  g.place(-22, 0, liftZ, PI / 2, () => {
    g.front(0, 5.213, -3.478, 3.329, 10.634, 0x333632, k.steel)
    g.front(0, 4.935, -0.008, 3.313, 0.53, 0x686463, k.steel)
    g.flat(-1.675, 1.675, -3.484, 0, -0.078, black, k.rubber)
    g.flat(-1.675, 1.675, -3.484, 0, 10.517, black, k.ceiling, true)
    for (const s of [-1, 1]) {
      g.wall(1.653 * s, 5.211, -1.738, 3.482, 10.634, (-s * PI) / 2, 0x484b46, k.steel)
      g.box(1.587 * s, 5.211, -1.801, 0.122, 10.512, 0.181, 0x685e4c, k.steel)
      for (let j = 0; j < 17; j++)
        g.box(1.613 * s, 0.173 + j * 0.606, -1.855, 0.083, 0.032, 3.072, 0x736450, k.steel)
      for (const f of [0, 1]) {
        const y = f * UP + 3.45
        g.box(s * 1.28, y, -3.326, 0.211, 1.53, 0.246, black, k.steel)
        g.box(s * 1.28, y, -3.18, 0.128, 1.392, 0.057, 0xdacc9b, k.bulb)
        for (let i = -4; i <= 4; i++)
          g.box(s * 1.28, y + i * 0.153, -3.144, 0.165, 0.017, 0.016, black, k.steel)
        g.lamp(s * 1.28, y, -3.082, 0xffd197, 1.907, 0.155, 0.16)
      }
    }
    g.group('platform')
    g.box(0, -0.146, -1.84, 3.04, 0.292, 3.224, 0x554d3d, k.steel)
    for (let j = -5; j <= 5; j++)
      g.flat(j * 0.271 - 0.004, j * 0.271 + 0.004, -3.449, -0.232, 0.002, black, k.rubber)
    g.flat(-1.508, 1.508, -0.364, -0.237, 0.004, 0x937033, k.enamel)
  })
  g.group('west')
}
