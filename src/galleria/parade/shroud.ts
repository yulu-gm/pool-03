import { type Joinery, type V, k, sin, cos, TAU, max, abs, plus } from '../kit.ts'
import { skin, sat, arc, wire } from './paper.ts'

// A second, narrower layer around the dolly shows below the outside
// hanging cloth. The back is slit for a pair of pushing handles.
export function robe(g: Joinery) {
  const shape = (x: number, f: number) => x * Math.pow(max(0.000001, abs(x)), f - 1)
  const folds = (a: number, y: number) => {
    const bias = 0.341 * sin(2 * y) + 0.13 * sin(y * 5 + a * 3)
    return (
      0.025 * sin(a * 13 + bias) +
      0.013 * cos(a * 19 - 0.783 * y + sin(a * 4 + y)) +
      0.009 * cos(a * 31 + 1.2 * y) +
      0.011 * sin(a * 7 - y + 1.315) +
      0.004 * cos(a * 43 - 1.61 * y) +
      0.007 * cos(a * 23 + 4.1 * y)
    )
  }
  skin(
    g,
    77,
    9,
    (u, v) => {
      const a = u * TAU
      const snag =
        0.039 * cos(2 * a - 0.81) +
        0.021 * cos(5 * a + 0.619) +
        0.017 * sin(13 * a) +
        0.016 * sin(6 * a + 0.2)
      const y = 0.144 + snag * (1 - v) ** 3 + 1.303 * v,
        f = folds(a, y) * (0.59 + v * 0.38)
      return [(0.471 + f) * shape(sin(a), 0.335), y, (0.458 + f) * shape(cos(a), 0.338)]
    },
    0x181719,
    k.sail,
  )
  // Height, width, depth, squareness, bias of the upper frame.
  const ribs = [
    [0.68, 0.583, 0.481, 0.621, 0.038],
    [0.699, 0.584, 0.48, 0.625, 0.038],
    [0.768, 0.578, 0.473, 0.631, 0.037],
    [0.902, 0.595, 0.467, 0.638, 0.031],
    [1.19, 0.589, 0.462, 0.664, 0.026],
    [1.36, 0.6, 0.47, 0.669, 0.021],
    [1.57, 0.621, 0.473, 0.655, 0.018],
    [1.882, 0.645, 0.474, 0.664, 0.01],
    [2.095, 0.66, 0.483, 0.651, 0.0],
    [2.292, 0.675, 0.503, 0.646, -0.023],
    [2.47, 0.69, 0.496, 0.63, -0.021],
    [2.62, 0.701, 0.484, 0.626, -0.012],
    [2.873, 0.732, 0.455, 0.677, -0.024],
    [3.065, 0.741, 0.449, 0.614, -0.024],
    [3.268, 0.748, 0.429, 0.572, -0.026],
    [3.443, 0.751, 0.413, 0.566, -0.032],
    [3.543, 0.751, 0.391, 0.518, -0.041],
    [3.606, 0.717, 0.363, 0.525, -0.041],
    [3.641, 0.642, 0.315, 0.593, -0.042],
    [3.653, 0.519, 0.254, 0.664, -0.038],
    [3.652, 0.018, 0.019, 0.676, -0.038],
  ]
  const profile = (u: number, v: number): V => {
    const [y, w, d, round, offset] = ribs[Math.round(v * (ribs.length - 1))]
    const a = (u - 0.5) * (TAU - 0.27 * (1 - sat((y - 0.69) / 0.442)))
    const bottom = 1 - sat((y - 0.686) / 1.62)
    const f =
      (folds(a, y) + 0.011 * cos(a * 5 - 2.32 * y)) * (0.859 + 0.29 * bottom - 0.454 * sat((y - 3.3) / 0.312))
    const hem =
      bottom ** 2 *
      (0.076 * cos(3 * a + 0.37) +
        0.034 * sin(9 * a) -
        0.052 * cos(5 * a) +
        0.016 * sin(23 * a) +
        0.18 * max(0, -cos(a)) ** 31)
    // The safety pins gather the loose fabric against the two corners
    // of the card. This pleat stays attached as the lower hem moves.
    const x = (w + f) * shape(sin(a), round) - 0.017 * sin(y * 2)
    const press = Math.exp(-((y - 2.408) ** 2) / 0.032) * sat((0.339 - abs(x)) / 0.135) * max(0, cos(a))
    const z = (d + f) * shape(cos(a), round) + offset
    return [x, y + hem + 0.014 * sin(4 * a - 0.33) + 0.009 * sin(a * 8 + y), z + (0.494 - z) * press]
  }
  skin(g, 99, ribs.length - 1, profile, 0x1c1a1c, k.sail, (_, u, v) => [u, -1 - v], false)
  for (const a of [0.081, 0.264, 0.691, 0.885]) {
    skin(
      g,
      3,
      ribs.length - 1,
      (u, v) => {
        const t = a + u * 0.0061 + 0.003 * sin(v * 3.5 + a * 6)
        const p = profile(t, v),
          b = (t - 0.5) * TAU
        const f = 0.012 + 0.006 * arc(u)
        return plus(p, [f * sin(b), 0.0, f * cos(b)])
      },
      0x211e1e,
      k.sail,
      (_, u, v) => [u, -1 - v],
      false,
    )
  }
  // Small, curled paper inventory card held on by two nickel pins.
  // The stock is printed at the same time as the two projector leaders.
  const front = (u: number, v: number): V => [
    (u - 0.5) * 0.36 - 0.012,
    2.309 + 0.134 * v - 0.012 * u + 0.004 * sin(u * 3),
    0.516 + 0.004 * arc(u) + 0.013 * (1 - v) ** 2,
  ]
  skin(g, 9, 3, front, 0xd4cab7, k.badge, (_, u, v) => [u, 1 - v], false)
  for (const x of [0.039, 0.961]) {
    const p = front(x, 0.902)
    g.rod(plus(p, [0, 0, -0.114]), plus(p, [0, 0, 0.003]), 0.006, 0x615749, k.steel, 6, 0.007, true)
  }
}
export const wheelX = 0.331,
  wheelZ = 0.307,
  axle = 0.096,
  trail = 0.049
const black = 0x2b2825,
  zinc = 0x77736a,
  rust = 0x704537
export function carriage(g: Joinery) {
  g.box(0, 0.244, 0, 0.766, 0.066, 0.74, 0x392f27, k.wood)
  for (const s of [-1, 1]) {
    g.box(0, 0.253, s * 0.367, 0.791, 0.092, 0.026, zinc, k.steel)
    g.box(s * 0.38, 0.251, 0, 0.031, 0.089, 0.77, zinc, k.steel)
    for (let i = -2; i <= 2; i++)
      g.rod(
        [i * 0.132, 0.252, 0.367 * s],
        [i * 0.132, 0.252, 0.39 * s],
        0.014,
        black,
        k.steel,
        6,
        0.012,
        true,
      )
    for (const j of [-1, 1]) {
      g.rod([s * 0.326, 0.269, j * 0.337], [s * 0.206, 2.42, j * 0.142], 0.027, black, k.steel, 6)
      g.box(s * wheelX, 0.206, j * wheelZ, 0.137, 0.025, 0.152, zinc, k.steel)
      g.rod([s * wheelX, 0.19, j * wheelZ], [s * wheelX, 0.215, j * wheelZ], 0.061, rust, k.steel, 12)
    }
    const x = s * 0.286
    wire(
      g,
      [
        [x, 0.28, -0.291],
        [x, 0.756, -0.326],
        [x, 0.821, -0.38],
        [x, 0.836, -0.562],
        [x, 0.82, -0.971],
      ],
      0.015,
      zinc,
      k.steel,
    )
    g.rod([x, 0.825, -0.819], [x, 0.82, -1.018], 0.024, black, k.rubber, 10, 0.024, true)
    g.rod([x, 0.822, -0.936], [x, 0.82, -0.961], 0.028, 0x89251c, k.sail, 9)
  }
  g.rod([-0.286, 0.797, -0.372], [0.286, 0.797, -0.372], 0.014, zinc, k.steel, 7)
  // The long push fork gets a stretcher and two oxidised collars.
  g.rod([-0.286, 0.831, -0.672], [0.286, 0.831, -0.672], 0.012, 0x615e56, k.steel, 9)
  for (const x of [-0.286, 0.286]) {
    g.rod([x, 0.833, -0.647], [x, 0.83, -0.701], 0.019, 0x474234, k.steel, 9, 0.019, true)
    g.rod([x, 0.812, -0.678], [x, 0.856, -0.678], 0.007, 0x706964, k.steel, 6, 0.009, true)
  }
}
export function streamer(g: Joinery) {
  for (let i = 0; i < 2; i++) {
    skin(
      g,
      4,
      7,
      (u, v) => {
        const b = (u - 0.5) * 0.049,
          a = v * (1.36 + i * 0.61) + i
        return [
          b * cos(a) + 0.027 * sin(v * 6 + i),
          -v * (i ? 0.281 : 0.191) + 0.005 * sin(u * 9),
          b * sin(a) + v * (i ? -0.062 : 0.025) + 0.013 * sin(6 * v + u),
        ]
      },
      i ? 0xa42219 : 0x7e201c,
      k.sail,
      undefined,
      false,
    )
  }
}
export function fork(g: Joinery) {
  for (const s of [-1, 1]) {
    // Stamped steel cheeks, narrowed below the swivel bearing.
    const edge = [
      [0.201, -0.046],
      [0.192, 0.036],
      [0.171, 0.031],
      [0.078, -0.027],
      [0.071, -0.061],
      [0.087, -0.082],
      [0.152, -0.076],
    ]
    for (const e of [-1, 1]) {
      const x = s * (0.045 + 0.004 * e)
      const vertex = (i: number): V => [x, edge[i][0], edge[i][1]]
      for (let i = 1; i < edge.length - 1; i++)
        g.panel(vertex(0), vertex(i), vertex(i + 1), vertex(i + 1), zinc, k.steel)
      if (e === 1)
        for (let i = 0; i < edge.length; i++) {
          const a = vertex(i),
            b = vertex((i + 1) % edge.length)
          g.panel(a, b, plus(b, [-s * 0.008, 0, 0]), plus(a, [-s * 0.008, 0, 0]), 0x49453b, k.steel)
        }
    }
    g.rod([s * 0.048, axle, -trail], [s * 0.055, axle, -trail], 0.022, rust, k.steel, 12, 0.023, true)
    g.rod([0, axle, -trail], [s * 0.068, axle, -trail], 0.014, black, k.steel, 7, 0.017, true)
  }
}
export function rubber(g: Joinery) {
  // Rolled shoulder, tread and a small flat spot next to the valve.
  // The initial phase puts the nick against the ground at each full turn.
  const section = [
    [-0.026, 0.048],
    [-0.03, 0.071],
    [-0.03, 0.085],
    [-0.024, 0.094],
    [-0.018, axle],
    [0.018, axle],
    [0.024, 0.094],
    [0.03, 0.085],
    [0.03, 0.071],
    [0.026, 0.048],
  ]
  skin(
    g,
    28,
    section.length - 1,
    (u, v) => {
      const a = u * TAU
      const [x, r] = section[Math.round(v * (section.length - 1))]
      const radius = r - (r === axle && u === 0.75 ? 0.0016 : 0)
      return [x, radius * sin(a), radius * cos(a)]
    },
    0x343132,
    k.rubber,
    undefined,
    true,
    true,
  )
  g.rod([-0.015, -0.094, 0], [0.015, -0.094, 0], 0.0017, 0x6c5946, k.rubber, 5)
  for (const s of [-1, 1]) {
    g.rod([s * 0.026, 0, 0], [s * 0.036, 0, 0], 0.062, 0x6f6252, k.steel, 14, 0.054, true)
    for (let i = 0; i < 5; i++) {
      const a = (i * TAU) / 5,
        y = 0.042 * cos(a),
        z = 0.042 * sin(a)
      g.rod([s * 0.036, y, z], [s * 0.041, y, z], 0.006, zinc, k.steel, 5, 0.005, true)
    }
  }
}
