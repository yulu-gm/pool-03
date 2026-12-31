import { Joinery, k, PI, type V, sin, cos } from './kit.ts'
import { payphone } from './plan.ts'
import { coal, ivory, bronze } from './structure.ts'

const nickel = 0x9a9688,
  blue = 0x284c64,
  black = 0x261f1c
function cable(g: Joinery, joints: V[], r: number, color: number, material: number = k.rubber) {
  for (let j = 1; j < joints.length; j++) {
    const a = joints[j - 1],
      b = joints[j]
    g.rod(a, b, r, color, material, 7, r, false, true)
    if (j < joints.length - 1)
      g.rod(
        [b[0], b[1] - r * 0.65, b[2]],
        [b[0], b[1] + r * 0.65, b[2]],
        r * 1.04,
        color,
        material,
        7,
        r,
        true,
        true
      )
  }
}
function receiver(g: Joinery) {
  // Bakelite handset suspended by its armoured cord, earpiece down.
  const wire: V[] = []
  for (let j = 0; j <= 14; j++) {
    const t = j / 14
    wire.push([-0.162 - 0.128 * sin(t * 2.15), 1.429 - 0.609 * t, 0.283 + 0.225 * Math.pow(t, 0.63)])
  }
  cable(g, wire, 0.0073, nickel, k.steel)
  g.place(-0.269, 0.68, 0.508, -0.522, () => {
    g.rod([0, -0.111, 0.009], [0, 0.119, -0.009], 0.022, black, k.rubber, 10, 0.024, true, true)
    g.rod([0, 0.119, -0.009], [0, 0.146, -0.009], 0.015, nickel, k.steel, 8)
    for (const s of [-1, 1]) {
      const y = s * 0.111
      g.rod([0, y, -0.025], [0, y, 0.023], 0.026, black, k.rubber, 10, 0.042, true, true)
      g.rod([0, y, 0.023], [0, y, 0.049], 0.047, coal, k.rubber, 12, 0.043, true, true)
      g.rod([0, y, 0.049], [0, y, 0.054], 0.039, black, k.rubber, 12, 0.033, true)
      for (let j = 0; j < 8; j++) {
        const x = 0.017 * sin((j * PI) / 4),
          v = y + 0.017 * cos((j * PI) / 4)
        g.rod([x, v, 0.053], [x, v, 0.056], 0.0036, 0x0f1011, k.rubber, 5, 0.0035, true)
      }
    }
  })
}
function station(g: Joinery) {
  g.box(0, 1.275, 0.139, 0.377, 0.741, 0.226, black, k.enamel)
  g.box(0, 1.398, 0.263, 0.356, 0.454, 0.032, nickel, k.steel)
  g.box(0, 1.047, 0.252, 0.354, 0.213, 0.029, 0x36312f, k.enamel)
  g.box(0.012, 1.328, 0.282, 0.124, 0.167, 0.016, coal, k.rubber)
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++) {
      const x = 0.012 + (j - 1) * 0.036,
        y = 1.379 - i * 0.035
      g.box(x, y, 0.293, 0.03, 0.029, 0.016, 0xbab8ac, k.steel)
      g.sign('dial' + (3 * i + j), x, y, 0.3018, 0.027, 0.026, 24, 24)
    }
  // Coin slot, coin release, instruction card, cradle and return flap.
  g.box(0.11, 1.563, 0.291, 0.073, 0.09, 0.031, bronze, k.steel)
  g.box(0.11, 1.566, 0.309, 0.009, 0.064, 0.007, 0x111111, k.rubber)
  g.rod([-0.043, 1.566, 0.279], [-0.043, 1.566, 0.302], 0.037, bronze, k.steel, 11, 0.035, true)
  g.box(-0.033, 1.551, 0.308, 0.087, 0.018, 0.016, nickel, k.steel)
  g.sign('tariff', 0.024, 1.469, 0.281, 0.206, 0.083, 184, 74)
  g.box(-0.129, 1.43, 0.292, 0.072, 0.284, 0.042, black, k.rubber)
  for (const y of [1.312, 1.535]) {
    g.box(-0.13, y, 0.325, 0.064, 0.019, 0.074, nickel, k.steel)
    g.box(-0.13, y + 0.018, 0.361, 0.062, 0.042, 0.009, nickel, k.steel)
  }
  g.box(0.081, 1.041, 0.275, 0.122, 0.115, 0.023, nickel, k.steel)
  g.box(0.081, 1.04, 0.291, 0.094, 0.078, 0.019, black, k.rubber)
  g.box(0.081, 1.051, 0.303, 0.084, 0.05, 0.014, 0x756e67, k.steel)
  g.rod([-0.084, 1.071, 0.265], [-0.084, 1.071, 0.279], 0.026, nickel, k.steel, 10, 0.027, true)
  g.front(-0.084, 1.071, 0.281, 0.006, 0.032, black, k.rubber)
  g.sign('unplugged', 0.005, 1.746, 0.049, 0.359, 0.161, 288, 132)
  receiver(g)
}
export function phones(g: Joinery) {
  g.group('entry')
  g.detail(4, () =>
    g.place(payphone[0], 0, payphone[1], PI / 2, () => {
      g.box(0, 1.227, 0.012, 1.73, 1.664, 0.054, 0x514a40, k.enamel)
      for (const s of [-1, 1]) {
        const x = s * 0.427
        g.box(x, 1.212, 0.04, 0.81, 1.556, 0.011, s > 0 ? 0x685e50 : 0x625348, k.wood)
        g.box(x, 0.864, 0.239, 0.83, 0.045, 0.42, 0x78766e, k.steel)
        g.box(x, 0.865, 0.457, 0.833, 0.056, 0.024, 0xb2b2a2, k.steel)
        g.box(x, 1.991, 0.241, 0.844, 0.048, 0.405, coal, k.steel)
        g.flat(
          x - 0.356,
          x + 0.356,
          0.107,
          0.392,
          1.962,
          s > 0 ? 0xeac195 : 0x9f9e92,
          s > 0 ? k.bulb : k.enamel,
          true,
          s > 0 ? 2.8 : 1
        )
        if (s > 0) {
          g.lamp(x, 1.898, 0.36, 0xffddaa, 0.173, 0.068)
          g.place(x, 0, 0.002, 0, () => station(g))
        } else {
          // The other instrument was stripped for parts.
          g.front(x, 1.275, 0.046, 0.377, 0.741, 0x8d8070, k.render)
          for (const dx of [-0.149, 0.149])
            for (const y of [1.012, 1.537])
              g.rod([x + dx, y, 0.046], [x + dx, y, 0.058], 0.01, coal, k.rubber, 6, 0.011, true)
          g.box(x, 1.326, 0.055, 0.092, 0.122, 0.016, coal, k.rubber)
          cable(
            g,
            [
              [x, 1.326, 0.067],
              [x - 0.036, 1.323, 0.151],
              [x - 0.075, 1.259, 0.189],
              [x - 0.085, 1.087, 0.193],
            ],
            0.0073,
            black
          )
          for (const s of [-1, 1])
            g.rod(
              [x - 0.085, 1.087, 0.193],
              [x - 0.085 + s * 0.024, 1.056, 0.189],
              0.003,
              s < 0 ? 0x9f4528 : ivory,
              k.rubber
            )
        }
      }
      for (const x of [-0.852, 0, 0.852]) {
        g.box(x, 1.212, 0.228, 0.03, 1.624, 0.435, blue, k.enamel)
        g.box(x, 1.216, 0.458, 0.039, 1.618, 0.027, nickel, k.steel)
      }
      g.box(0, 2.139, 0.219, 1.754, 0.24, 0.495, blue, k.enamel)
      g.sign('phones', 0, 2.139, 0.47, 1.713, 0.213, 596, 72, k.neon, 0xffffff, 0.474)
      g.rod([0.687, 2.248, 0.11], [0.687, 2.68, 0.11], 0.024, bronze, k.steel)
      g.rod([0.687, 2.621, 0.11], [0.687, 2.68, 0.11], 0.034, nickel, k.steel)
    })
  )
}
