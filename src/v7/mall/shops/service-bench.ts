import { k, TAU, type Joinery, type V } from '../../../galleria/kit.ts'
import {
  art,
  label,
  line,
  sides,
  steel,
  grey,
  black,
  belt,
  brass,
  bronze,
  buff,
  chalk,
  garnet,
  sea,
} from './millwork.ts'
import { cable } from '../concourse/hardware.ts'

// Local origin is the worktop at the front skin of the equipment backboard.
// Only the 15 mm finger pulls project beyond the V7H counter footprint.
export function bench(g: Joinery, west: boolean, station: number) {
  const frame = west ? 0x465555 : 0x594a3e
  g.box(0, 0.7125, -0.04, 0.886, 1.425, 0.067, frame, k.steel)
  g.box(0, 0.712, -0.002, 0.837, 1.369, 0.016, west ? 0x7b644c : 0x956e45, k.wood)
  for (const s of sides) {
    g.box(s * 0.396, 0.083, 0.015, 0.031, 0.159, 0.022, steel, k.steel)
    g.box(s * 0.396, 0.009, 0.072, 0.031, 0.018, 0.13, steel, k.steel)
    for (const y of [0.121, 1.353])
      g.rod(
        [s * 0.396, y, 0.006],
        [s * 0.396, y, y < 1 ? 0.033 : 0.013],
        0.009,
        steel,
        k.steel,
        6,
        0.008,
        true
      )
  }
  // Recessed steel fronts, folded pulls and paper slots under the worktop.
  for (const y of [-0.223, -0.552]) {
    const top = y > -0.5
    g.box(0, y, 0.544, 0.809, top ? 0.174 : 0.453, 0.018, west ? 0x555e59 : 0x896142, k.enamel, 61)
    for (const s of sides) g.box(s * 0.094, top ? -0.181 : -0.387, 0.561, 0.025, 0.028, 0.019, grey, k.steel)
    g.box(0, top ? -0.181 : -0.387, 0.572, 0.218, 0.03, 0.011, steel, k.steel)
    if (top) {
      g.box(-0.279, y, 0.557, 0.119, 0.059, 0.008, grey, k.steel)
      g.front(-0.279, y, 0.562, 0.102, 0.039, station === 1 ? buff : chalk, k.cloth)
    }
  }
  if (west) {
    if (station === 0) testLeads(g)
    if (station === 1) terminals(g)
    if (station === 2) papers(g, true)
  } else {
    if (station === 0) papers(g, false)
    if (station === 1) dispatch(g)
    if (station === 2) wrapper(g)
  }
}

function papers(g: Joinery, west: boolean) {
  const x = west ? 0.082 : -0.071
  g.box(x, 0.91, 0.022, 0.531, 0.752, 0.031, west ? 0x755e40 : grey, k.laminate)
  art(g, west ? 'notice1' : 'notice2', x, 0.91, 0.039, 0.486, 0.696, 224, 368)
  for (const s of sides) {
    g.rod(
      [x + s * 0.198, 1.226, 0.038],
      [x + s * 0.198, 1.226, 0.051],
      0.009,
      s > 0 ? garnet : sea,
      k.enamel,
      7,
      0.013,
      true
    )
  }
  g.place(0.074, 0, 0.292, west ? -0.184 : 0.096, () => {
    g.box(0, 0.009, 0, 0.291, 0.018, 0.349, 0x86674b, k.wood, 31)
    label(
      g,
      west ? 'cutover' : 'docket',
      0,
      0.019,
      0,
      0.254,
      west ? 0.124 : 0.308,
      west ? 192 : 120,
      west ? 92 : 152
    )
    g.box(0, 0.025, -0.143, 0.137, 0.014, 0.039, steel, k.steel)
    g.rod([0.214, 0.007, 0.084], [0.166, 0.007, -0.11], 0.007, belt, k.rubber, 8, 0.006, true)
  })
  for (let j = 0; j < 3; j++) {
    const y = 0.016 + j * 0.032
    g.box(-0.266, y, 0.15, 0.188, 0.032, 0.252, [0x665342, 0x57716b, 0x946350][j], k.laminate)
    g.front(-0.256, y, 0.277, 0.108, 0.022, buff, k.cloth)
  }
}

function testLeads(g: Joinery) {
  // A coil hangs from a two-bolt peg. The jacket splits into the red and
  // white test leads above a cased analogue line tester.
  const copper = 0xba7945
  g.box(-0.063, 1.203, 0.019, 0.137, 0.083, 0.026, grey, k.steel)
  for (const s of sides)
    g.rod(
      [-0.063 + s * 0.051, 1.203, 0.031],
      [-0.063 + s * 0.051, 1.203, 0.042],
      0.01,
      brass,
      k.brass,
      6,
      0.01,
      true
    )
  g.rod([-0.063, 1.203, 0.03], [-0.063, 1.203, 0.184], 0.025, steel, k.steel, 10, 0.026, true)
  g.rod([-0.063, 1.203, 0.178], [-0.063, 1.203, 0.199], 0.043, steel, k.steel, 10, 0.042, true)
  for (let j = 0; j < 4; j++) {
    const wire: V[] = []
    for (let i = 0; i <= 23; i++) {
      const a = (TAU * i) / 23
      wire.push([
        -0.063 + (0.194 + 0.01 * j) * Math.sin(a),
        0.899 + 0.336 * Math.cos(a),
        0.068 + 0.026 * j + 0.008 * Math.sin(2 * a),
      ])
    }
    cable(g, wire, 0.012, j === 3 ? 0x51483b : belt, k.rubber, 5)
  }
  cable(
    g,
    [
      [0.15, 0.859, 0.148],
      [0.156, 0.76, 0.15],
      [0.219, 0.59, 0.145],
      [0.234, 0.52, 0.169],
    ],
    0.011,
    black,
    k.rubber,
    6
  )
  for (const s of sides) {
    const x = 0.234 + 0.056 * s,
      y = 0.415 + 0.028 * s
    line(
      g,
      [
        [0.234, 0.521, 0.169],
        [x, 0.447, 0.192],
        [x, y, 0.192],
      ],
      0.004,
      s > 0 ? chalk : garnet
    )
    g.rod([x, y, 0.192], [x + 0.003, y - 0.022, 0.195], 0.002, copper, k.brass, 5, 0.0016, true)
  }
  g.box(-0.044, 0.15, 0.153, 0.393, 0.3, 0.233, 0x354545, k.enamel)
  g.box(-0.044, 0.152, 0.277, 0.374, 0.283, 0.019, 0xb2ac96, k.steel)
  g.box(-0.113, 0.186, 0.29, 0.178, 0.119, 0.014, black, k.enamel)
  art(g, 'meter', -0.113, 0.186, 0.298, 0.161, 0.104, 168, 108)
  g.rod([-0.112, 0.142, 0.299], [-0.14, 0.224, 0.299], 0.003, black, k.steel, 5, 0.001)
  for (const s of sides) {
    g.rod(
      [0.065, 0.144 + 0.066 * s, 0.285],
      [0.065, 0.144 + 0.066 * s, 0.322],
      0.038,
      belt,
      k.rubber,
      10,
      0.036,
      true
    )
    g.front(0.072, 0.16 + 0.066 * s, 0.323, 0.004, 0.02, chalk, k.enamel)
  }
  for (let j = 0; j < 2; j++) {
    const x = -0.171 + 0.061 * j
    g.rod([x, 0.073, 0.286], [x, 0.073, 0.312], 0.013, j ? garnet : black, k.rubber, 7)
    cable(
      g,
      [
        [x, 0.073, 0.311],
        [x, 0.014, 0.351],
        [x - 0.043, 0.006, 0.438],
        [x - 0.088, 0.006, 0.451],
        [x - 0.126, 0.008, 0.38],
      ],
      0.005,
      j ? garnet : black,
      k.rubber,
      5
    )
    g.rod(
      [x - 0.126, 0.011, 0.381],
      [x - 0.144, 0.011, 0.27],
      0.011,
      j ? garnet : black,
      k.rubber,
      7,
      0.011,
      true
    )
    g.rod([x - 0.144, 0.011, 0.27], [x - 0.151, 0.011, 0.229], 0.003, steel, k.steel, 5, 0.001, true)
  }
}

function terminals(g: Joinery) {
  g.box(0, 1.27, 0.022, 0.714, 0.137, 0.031, grey, k.steel)
  art(g, 'service0', 0, 1.27, 0.039, 0.695, 0.12, 352, 64)
  // Galvanised feeder from the slab into the cable trunk behind the board.
  for (const x of [-0.294, -0.192]) {
    g.rod([x, 1.425, -0.041], [x, 3.769, -0.041], 0.026, 0x77766d, k.steel, 10)
    for (const y of [1.425, 3.728])
      g.rod([x, y, -0.041], [x, y + 0.041, -0.041], 0.041, grey, k.steel, 8, 0.041, true)
    for (const y of [1.774, 3.211]) {
      g.box(x, y, -0.17, 0.032, 0.038, 0.241, grey, k.steel)
      g.box(x, y, -0.288, 0.119, 0.092, 0.032, steel, k.steel)
      g.rod([x, y - 0.023, -0.041], [x, y + 0.023, -0.041], 0.031, steel, k.steel, 9, 0.031, true)
    }
  }
  g.box(0, 0.704, 0.042, 0.757, 0.877, 0.072, 0x475351, k.enamel)
  for (const x of [-0.353, 0.353]) g.box(x, 0.703, 0.112, 0.037, 0.861, 0.092, steel, k.steel)
  for (const y of [0.309, 1.091]) g.box(0, y, 0.111, 0.659, 0.046, 0.067, steel, k.steel)
  for (const [bank, x] of [-0.237, 0, 0.237].entries()) {
    g.box(x, 0.713, 0.111, 0.15, 0.649, 0.069, 0xa5977a, k.enamel)
    art(g, 'terminal' + bank, x, 0.713, 0.146, 0.141, 0.614, 64, 256)
    for (let j = 0; j < 16; j++) {
      const y = 1.001 - j * 0.0384
      for (const s of sides) {
        g.box(x + 0.051 * s, y, 0.151, 0.03, 0.008, 0.012, steel, k.steel, 29)
        if ((j === 15 && !bank) || (j + bank) % 3 === 1) continue
        const tone = [sea, 0xa04e35, 0xc0b88c, black, 0x426286][(j + bank * 2) % 5]
        const u = x + 0.056 * s,
          d = x + 0.088 * s
        const slack = 0.007 * Math.sin(j * 3.44 + bank * 2.2 + s)
        line(
          g,
          [
            [u, y, 0.158],
            [d + slack, y - 0.005, 0.173],
            [d + s * 0.007, y - 0.034 + slack, 0.129],
            [d, y - 0.044, 0.081],
          ],
          0.0033,
          tone,
          k.rubber,
          4
        )
      }
    }
    // Pair sixteen was cut at the frame, not merely disconnected at the booth.
    if (!bank)
      for (const s of sides) {
        const a = x + s * 0.056,
          b = x + s * 0.078
        line(
          g,
          [
            [a, 0.425, 0.154],
            [b, 0.404, 0.18],
            [b - 0.009, 0.33 + 0.017 * s, 0.193],
          ],
          0.0044,
          s > 0 ? garnet : chalk
        )
        g.rod(
          [b - 0.009, 0.33 + 0.017 * s, 0.193],
          [b - 0.012, 0.306 + 0.017 * s, 0.19],
          0.002,
          0xbd8149,
          k.brass,
          5
        )
      }
  }
  g.box(-0.122, 0.182, 0.094, 0.336, 0.166, 0.012, 0x907f55, k.steel)
  g.box(-0.122, 0.279, 0.089, 0.023, 0.068, 0.015, steel, k.steel)
  art(g, 'cutover', -0.122, 0.182, 0.101, 0.322, 0.153, 192, 92)
  // Ceramic terminal parts tray on the foot of the panel.
  g.box(0.153, 0.02, 0.362, 0.319, 0.04, 0.195, 0x565449, k.enamel)
  for (let i = 0; i < 3; i++)
    g.rod(
      [0.082 + i * 0.071, 0.04, 0.35],
      [0.082 + i * 0.071, 0.073, 0.35],
      0.025,
      buff,
      k.enamel,
      7,
      0.024,
      true
    )
}

// A lidded return tote follows the carton stack. The tote corner posts
// and upper rim carry the weight of the container directly above.
export function returns(g: Joinery, tier: number) {
  const color = tier === 1 ? 0x395754 : 0x42636a
  g.box(0, 0.241, 0, 0.724, 0.453, 0.498, color, k.enamel, 31)
  g.box(0, 0.01, 0, 0.702, 0.02, 0.467, 0x2f3830, k.rubber, 15)
  g.box(0, 0.46, 0, 0.755, 0.05, 0.518, 0x566b66, k.enamel)
  for (const s of sides) {
    g.place(0, 0, 0, s > 0 ? 0 : Math.PI, () => {
      g.box(0, 0.332, 0.252, 0.71, 0.044, 0.013, black, k.rubber)
      g.box(0, 0.354, 0.259, 0.287, 0.012, 0.009, grey, k.enamel)
      for (let j = 0; j < 7; j++) {
        if (j === 3) continue
        g.box(0.112 * (j - 3), 0.225, 0.253, 0.014, 0.399, 0.011, color, k.enamel, 13)
      }
      art(g, 'service2', 0, 0.177, 0.25, 0.204, 0.043, 184, 40)
    })
    for (const q of sides) g.box(s * 0.358, 0.231, q * 0.236, 0.036, 0.421, 0.042, color, k.enamel)
    g.wall(s * 0.365, 0.197, 0, 0.174, 0.107, (s * Math.PI) / 2, 0x192e29, k.enamel)
  }
}

function dispatch(g: Joinery) {
  g.box(0, 1.267, 0.028, 0.792, 0.176, 0.044, grey, k.steel)
  art(g, 'service1', 0, 1.267, 0.052, 0.762, 0.153, 352, 64)
  for (const x of [-0.341, 0.341]) g.box(x, 0.676, 0.022, 0.021, 0.994, 0.024, steel, k.steel)
  // Slotted uprights and folded side brackets support two shallow trays.
  for (const [i, y] of [0.489, 0.857].entries()) {
    g.box(0, y, 0.146, 0.769, 0.024, 0.264, 0x848374, k.steel)
    for (const x of [-0.341, 0.341]) {
      g.box(x, y - 0.039, 0.126, 0.011, 0.064, 0.189, grey, k.steel)
      g.box(x, y - 0.06, 0.035, 0.02, 0.108, 0.022, grey, k.steel)
    }
    for (const j of [-1, 0, 1]) {
      if (i === 1 && j === 1) continue
      const x = 0.246 * j,
        col = j === -1 ? 0x8b4d38 : 0x365560
      g.box(x, y + 0.024, 0.143, 0.222, 0.024, 0.227, col, k.enamel, 31)
      for (const s of sides) g.box(x + s * 0.105, y + 0.093, 0.143, 0.012, 0.159, 0.227, col, k.enamel)
      g.box(x, y + 0.103, 0.035, 0.204, 0.165, 0.014, col, k.enamel)
      g.box(x, y + 0.063, 0.251, 0.212, 0.089, 0.022, col, k.enamel)
      art(g, 'parcel' + (j + 1), x, y + 0.065, 0.263, 0.105, 0.063, 164, 108)
      if (!i && j === 1) continue
      for (let n = 0; n <= 2; n++) {
        const b = 0.03 + 0.025 * Math.cos(n * 3 + j)
        g.box(
          x + 0.055 * (n - 1),
          y + 0.035 + 0.046 + b,
          0.1 + 0.033 * n,
          0.053,
          0.092 + 2 * b,
          0.072,
          n === 0 ? buff : steel,
          k.cloth
        )
      }
    }
  }
  // Dusty counter scale. A stamped steel bed sits on a single load cell.
  g.box(-0.13, 0.043, 0.258, 0.402, 0.086, 0.327, 0x919078, k.enamel)
  g.box(-0.13, 0.107, 0.24, 0.241, 0.048, 0.218, grey, k.steel)
  g.box(-0.13, 0.14, 0.241, 0.419, 0.024, 0.342, steel, k.stainless)
  g.box(-0.15, 0.043, 0.424, 0.222, 0.061, 0.008, black, k.enamel)
  art(g, 'weight', -0.15, 0.043, 0.43, 0.196, 0.045, 144, 36)
  for (const s of sides)
    g.front(0.016 + s * 0.021, 0.049, 0.423, 0.032, 0.028, s > 0 ? garnet : grey, k.rubber)
  g.place(0.243, 0, 0.146, -0.03, () => {
    g.box(0, 0.114, 0, 0.152, 0.228, 0.194, 0xb0825f, k.cloth, 31)
    g.front(0, 0.117, 0.099, 0.055, 0.211, 0xcba776, k.laminate)
    label(g, 'parcel0', 0.008, 0.2285, 0, 0.122, 0.086, 164, 108)
  })
}

function wrapper(g: Joinery) {
  // Roll stock, feed guides, a tension bar and a tear-off blade.
  for (const x of [-0.366, 0.366]) {
    g.box(x, 0.833, 0.093, 0.026, 0.128, 0.183, grey, k.steel)
    g.box(x, 0.551, 0.116, 0.025, 0.059, 0.227, steel, k.steel)
  }
  g.rod([-0.399, 0.833, 0.155], [0.399, 0.833, 0.155], 0.024, steel, k.steel, 10, 0.024, true)
  g.rod([-0.329, 0.833, 0.155], [0.329, 0.833, 0.155], 0.129, 0xc79961, k.cloth, 24, 0.13, true, true)
  g.rod([-0.385, 0.556, 0.224], [0.385, 0.556, 0.224], 0.015, steel, k.steel, 9, 0.015, true)
  g.front(0, 0.675, 0.283, 0.655, 0.33, 0xbf9367, k.cloth)
  g.rod([-0.369, 0.556, 0.294], [0.369, 0.556, 0.294], 0.012, grey, k.steel, 9, 0.012, true)
  for (const x of [-0.359, 0.359]) g.box(x, 0.556, 0.253, 0.014, 0.032, 0.093, grey, k.steel)
  g.box(0, 0.448, 0.283, 0.668, 0.126, 0.004, 0xc09968, k.cloth, 15)
  // Steel tape gun resting on its flat cheek.
  g.place(-0.104, 0, 0.303, 0.172, () => {
    g.box(0.064, 0.009, 0, 0.293, 0.018, 0.107, garnet, k.enamel, 31)
    g.box(-0.139, 0.045, 0, 0.162, 0.068, 0.076, belt, k.rubber)
    g.box(-0.201, 0.052, 0, 0.037, 0.082, 0.083, black, k.rubber)
    g.box(-0.201, 0.006, 0, 0.031, 0.012, 0.067, belt, k.rubber)
    g.lathe(
      0.004,
      0,
      [
        [0.018, 0.059],
        [0.08, 0.059],
        [0.08, 0.038],
        [0.018, 0.038],
      ],
      0xd0a057,
      k.laminate,
      18
    )
    g.rod([0.004, 0.018, 0], [0.004, 0.091, 0], 0.035, grey, k.steel, 10, 0.032, true)
    g.rod([0.169, 0.018, 0], [0.169, 0.079, 0], 0.031, belt, k.rubber, 12, 0.03, true)
    g.box(0.205, 0.044, 0, 0.015, 0.055, 0.106, steel, k.stainless)
  })
  g.lathe(
    0.267,
    0.229,
    [
      [0, 0.059],
      [0.067, 0.059],
      [0.067, 0.039],
      [0, 0.039],
    ],
    buff,
    k.laminate,
    18
  )
}

// All vertical drops stay on the protected side of the cart or carton
// footprints. The horizontal tees are clear of the corridor and hangers.
export function utilities(g: Joinery, stock: boolean) {
  if (stock) {
    g.place(-6.35, 0, -1.35, 0, () => {
      const body = 0x76796b
      g.box(0, 2.244, 0.061, 0.717, 0.782, 0.122, body, k.enamel)
      g.box(0, 2.244, 0.129, 0.687, 0.748, 0.019, belt, k.rubber)
      g.box(-0.007, 2.244, 0.148, 0.659, 0.721, 0.024, 0x909179, k.enamel)
      for (const s of sides) {
        const x = 0.231 * s
        g.rod([x, 2.635, 0.069], [x, 4.8, 0.069], 0.025, steel, k.steel, 8)
        for (const y of [2.639, 3.147, 4.026]) {
          g.rod([x, y, 0.069], [x, y + 0.043, 0.069], 0.031, grey, k.steel, 8, 0.031, true)
          if (y > 3) g.box(x, y + 0.021, 0.019, 0.093, 0.053, 0.04, grey, k.steel)
        }
        g.box(-0.342, 2.244 + s * 0.283, 0.136, 0.033, 0.092, 0.034, steel, k.steel)
        for (let i = 0; i < 5; i++) {
          const y = 2.452 + 0.023 * i
          g.front(s * 0.126, y, 0.161, 0.198, 0.014, belt, k.steel)
          g.box(s * 0.126, y + 0.009, 0.171, 0.199, 0.008, 0.023, body, k.enamel)
        }
      }
      art(g, 'hazard', 0, 2.226, 0.162, 0.273, 0.083, 104, 32)
      g.box(0.258, 2.19, 0.185, 0.059, 0.12, 0.048, belt, k.rubber)
      g.box(0.258, 2.194, 0.202, 0.02, 0.109, 0.046, steel, k.steel)
    })
    return
  }
  // A branch drops from the 156 mm main, drains at the floor and has
  // a shut-off and gauge above the stacked cartons.
  g.place(-1.534, 0, -1.4, 0, () => {
    const red = 0x803c2b,
      oxidised = 0x716952
    const z = 0.08
    g.rod([0, 0, z], [0, 4.149, z], 0.033, oxidised, k.steel, 10)
    g.rod([0, 4.46, 0.29], [0, 4.46, 0.473], 0.079, grey, k.steel, 10, 0.079, true)
    g.rod([0, 4.46, 0.379], [0, 4.322, 0.379], 0.042, grey, k.steel, 9, 0.042, true)
    line(
      g,
      [
        [0, 4.324, 0.379],
        [0, 4.249, 0.379],
        [0, 4.2, 0.326],
        [0, 4.2, 0.126],
        [0, 4.149, z],
      ],
      0.033,
      oxidised,
      k.steel,
      10
    )
    for (const y of [0.056, 1.205, 2.877, 3.912]) {
      g.rod([0, y - 0.034, z], [0, y + 0.034, z], 0.045, grey, k.steel, 10, 0.045, true)
      g.box(0, y, 0.02, 0.16, 0.064, 0.047, grey, k.steel)
      for (const s of sides)
        g.rod([s * 0.063, y, 0.043], [s * 0.063, y, 0.054], 0.012, brass, k.brass, 6, 0.012, true)
    }
    for (const y of [1.658, 1.992, 2.186, 2.41])
      g.rod([0, y - 0.024, z], [0, y + 0.024, z], 0.061, bronze, k.brass, 8, 0.061, true)
    g.rod([0, 1.689, z], [0, 1.97, z], 0.055, oxidised, k.brass, 10)
    g.rod([0, 1.817, z], [0, 1.817, 0.216], 0.039, brass, k.brass, 8, 0.021, true)
    const ring: V[] = []
    for (let j = 0; j <= 16; j++)
      ring.push([0.131 * Math.sin((TAU * j) / 16), 1.817 + 0.131 * Math.cos((TAU * j) / 16), 0.215])
    cable(g, ring, 0.014, red, k.enamel, 7)
    for (let j = 0; j < 4; j++) g.rod([0, 1.817, 0.215], ring[j * 4], 0.01, red, k.enamel, 6)
    g.rod([0, 1.817, 0.214], [0, 1.817, 0.236], 0.021, grey, k.steel, 6, 0.021, true)
    g.rod([0, 2.299, z], [0, 2.299, 0.141], 0.041, steel, k.steel, 7)
    g.box(0, 2.299, 0.168, 0.204, 0.205, 0.062, black, k.enamel)
    art(g, 'gauge', 0, 2.299, 0.201, 0.184, 0.184, 128, 128)
  })
}
