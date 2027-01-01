import { Joinery, k, PI, cos, sin, TAU, random, type V } from '../../../galleria/kit.ts'
import {
  art,
  label,
  line,
  bay,
  counter,
  register,
  sides,
  steel,
  bronze,
  brass,
  walnut,
  belt,
  grey,
  buff,
  chalk,
  black,
  sea,
  garnet,
  type Fit,
} from './millwork.ts'

// The 35 mm contact printer sits at the surveyed [-26.071, -19.06] in M1.
// The glazing on the easel is distinct from the strip in the negative carrier.
export const easel = {x: -2.421, y: 0.929, z: -3.11}

export function exposure(g: Joinery) {
  label(g, 'contact', 0, 0.0583, 0.031, 0.445, 0.231, 704, 368, 0, 0.46)
  g.front(0.138, 0.82, 0.176, 0.034, 0.018, garnet, k.bulb, 0.8)
  g.rod([0, 0.451, 0], [0, 0.441, 0], 0.037, 0xffeec8, k.bulb, 14, 0.036, true)
}

function enlarger(g: Joinery) {
  g.box(0, 0.018, -0.008, 0.574, 0.036, 0.485, 0xb2a88d, k.laminate, 31)
  g.box(0, 0.04, 0.006, 0.533, 0.011, 0.447, belt, k.rubber, 31)
  g.box(0, 0.051, 0.002, 0.515, 0.013, 0.431, buff, k.enamel, 31)
  // Reserve the same plate in both the solver and game. The lamp, pilot
  // and exposed paper react together and share a single moving batch.
  g.card('shops:contact', 704, 368)
  for (const s of sides) {
    g.box(0.228 * s, 0.064, 0.025, 0.012, 0.014, 0.252, steel, k.steel)
    g.box(0, 0.064, 0.031 + 0.121 * s, 0.478, 0.012, 0.012, black, k.enamel)
    g.rod([0.21 * s, 0.055, 0.194], [0.21 * s, 0.094, 0.194], 0.014, belt, k.rubber, 10, 0.012, true)
  }
  for (let i = 0; i <= 36; i++)
    g.flat(-0.18 + i * 0.01, -0.178 + i * 0.01, 0.193, 0.198 + (i % 5 ? 0 : 0.008), 0.0582, belt, k.enamel)
  g.box(0, 0.067, -0.282, 0.186, 0.133, 0.127, grey, k.enamel)
  g.box(0, 0.599, -0.287, 0.086, 1.035, 0.083, 0x5e5b55, k.steel)
  g.box(0, 0.602, -0.244, 0.039, 1.017, 0.012, steel, k.steel)
  for (let j = 0; j < 48; j++) g.box(0.001, 0.129 + j * 0.02, -0.235, 0.029, 0.007, 0.009, grey, k.steel, 15)
  g.box(0, 1.121, -0.287, 0.098, 0.034, 0.099, black, k.rubber)
  g.box(0, 0.814, -0.26, 0.133, 0.18, 0.145, belt, k.enamel)
  g.box(0, 0.819, -0.195, 0.142, 0.093, 0.14, steel, k.steel)
  for (const s of sides) {
    g.rod([0.055 * s, 0.816, -0.262], [0.153 * s, 0.816, -0.262], 0.021, steel, k.steel, 8)
    g.rod([0.12 * s, 0.816, -0.262], [0.16 * s, 0.816, -0.262], 0.058, black, k.rubber, 16, 0.056, true)
    g.rod([0.158 * s, 0.816, -0.262], [0.164 * s, 0.816, -0.262], 0.03, steel, k.steel, 14, 0.027, true)
  }
  g.box(0, 0.774, 0.002, 0.426, 0.047, 0.387, black, k.enamel)
  g.box(0, 0.899, 0, 0.395, 0.207, 0.35, 0xb9b4a3, k.enamel)
  g.box(0, 1.016, 0, 0.403, 0.035, 0.357, belt, k.rubber)
  g.box(0, 1.054, -0.019, 0.338, 0.059, 0.281, 0x9d9683, k.enamel)
  g.box(0, 1.093, -0.041, 0.235, 0.03, 0.173, grey, k.steel)
  for (let j = 0; j < 13; j++) {
    g.box(-0.13 + j * 0.021, 1.069, 0.122, 0.01, 0.021, 0.009, belt, k.rubber, 15)
    g.box(-0.136 + j * 0.022, 1.083, -0.016, 0.009, 0.007, 0.156, black, k.rubber, 31)
  }
  g.box(0, 0.902, 0.178, 0.326, 0.095, 0.016, bronze, k.brass)
  art(g, 'enlarger', 0, 0.902, 0.188, 0.303, 0.074, 288, 72)
  // Filter drawer with a strip of film hanging out of the carrier.
  g.box(0, 0.737, 0, 0.25, 0.022, 0.257, steel, k.steel)
  g.box(0.037, 0.719, 0.012, 0.398, 0.016, 0.13, belt, k.enamel)
  g.box(0.018, 0.721, 0.109, 0.235, 0.032, 0.081, grey, k.steel)
  g.box(0.018, 0.723, 0.155, 0.171, 0.014, 0.027, black, k.rubber)
  g.flat(-0.217, 0.231, 0.042, 0.079, 0.732, 0x40271c, k.enamel)
  const edge = (v: number, t: number): V => [0.231 + 0.102 * sin(t), 0.732 - 0.102 * (1 - cos(t)), v]
  for (let i = 0; i < 7; i++) {
    const a = i * 0.25,
      b = a + 0.25
    g.panel(edge(0.079, a), edge(0.079, b), edge(0.042, b), edge(0.042, a), 0x69331f, k.cloth)
    g.panel(edge(0.042, a), edge(0.042, b), edge(0.079, b), edge(0.079, a), 0x582b22, k.cloth)
  }
  // A tapered bellows and an aperture ring above the printing frame.
  for (let i = 0; i < 8; i++) {
    const size = 0.144 + i * 0.006
    g.box(0, 0.595 + i * 0.015, 0, size, 0.015, size, i % 2 ? 0x3d3734 : 0x222328, k.rubber)
  }
  g.box(0, 0.58, 0, 0.21, 0.025, 0.201, belt, k.enamel)
  g.lathe(
    0,
    0,
    [
      [0.445, 0.036],
      [0.445, 0.047],
      [0.454, 0.052],
      [0.481, 0.052],
      [0.486, 0.064],
      [0.511, 0.064],
      [0.511, 0.056],
      [0.548, 0.056],
      [0.55, 0.066],
      [0.575, 0.066],
    ],
    0x31302d,
    k.enamel,
    18
  )
  for (const y of [0.452, 0.514, 0.546])
    g.lathe(
      0,
      0,
      [
        [y, 0.052],
        [y, 0.058],
        [y + 0.006, 0.058],
        [y + 0.006, 0.051],
      ],
      steel,
      k.steel,
      18
    )
  for (let j = 0; j < 28; j++) {
    const a = (j * TAU) / 28
    g.box(0.065 * sin(a), 0.498, 0.065 * cos(a), 0.005, 0.023, 0.005, grey, k.enamel)
  }
  g.lamp(0, 0.422, 0, 0xffebbf, 0.042, 0.049)
  g.rod([0.086, 0.579, 0.057], [0.086, 0.351, 0.057], 0.007, steel, k.steel, 8)
  g.rod([0.079, 0.354, 0.056], [0.196, 0.354, 0.056], 0.008, steel, k.steel, 7)
  g.rod([0.18, 0.344, 0.058], [0.18, 0.357, 0.058], 0.057, 0x911b10, k.enamel, 14, 0.057, true)
  // Clipped cable avoids the slide, then runs behind the worktop.
  line(
    g,
    [
      [-0.166, 1.032, -0.113],
      [-0.249, 1.041, -0.203],
      [-0.278, 0.752, -0.336],
      [-0.278, 0.19, -0.417],
      [-0.252, 0.028, -0.515],
      [-0.21, 0.011, -0.669],
    ],
    0.006,
    belt
  )
}

export function darkroom(f: Fit) {
  const { g } = f
  f.solid('darkroom-side', -1.34, -2.555, 0.138, 2.63, 2.67)
  f.solid('darkroom-return', -2.076, -1.24, 1.334, 0.14, 2.67)
  g.box(-1.34, 1.335, -2.555, 0.138, 2.63 + 0.04, 2.63, 0x545f59, k.wall)
  g.box(-2.076, 1.335, -1.24, 1.334, 2.67, 0.14, 0x545f59, k.wall)
  // Three-sided light baffle, without a blocking door over the W entrance.
  g.box(-2.587, 2.718, -2.547, 2.632, 0.096, 2.647, 0x494640, k.enamel)
  g.box(-3.297, 2.49, -1.238, 1.145, 0.369, 0.143, grey, k.enamel)
  g.box(-2.15, 0.079, -1.165, 1.269, 0.158, 0.021, belt, k.rubber, 31)
  g.box(-1.267, 0.079, -2.51, 0.022, 0.158, 2.66, belt, k.rubber, 31)
  g.box(-2.746, 1.332, -1.233, 0.037, 2.661, 0.172, belt, k.enamel)
  art(g, 'darkroom', -2.119, 1.58, -1.166, 0.77, 0.278, 384, 136)
  g.rod([-3.879, 2.324, -1.175], [-2.731, 2.324, -1.175], 0.022, steel, k.steel, 9)
  for (let j = 0; j < 12; j++) {
    const x = -3.838 + j * 0.092
    g.box(
      x,
      2.062,
      -1.185 + (j % 2 ? 0.021 : -0.018),
      0.113,
      j % 2 ? 0.536 : 0.528,
      0.041,
      j % 2 ? 0x243e3d : 0x303336,
      k.cloth
    )
    g.box(x, 2.304, -1.156, 0.02, 0.078, 0.024, steel, k.steel)
  }
  counter(f, -2.693, -3.218, 1.997, 0.842, 0.929, belt, steel, 0x968977)
  f.solid('enlarger', -2.421, -3.161, 0.616, 0.612, 2.068, 0.929)
  g.place(easel.x, easel.y, easel.z, 0, () => enlarger(g))
  g.place(-3.284, 0.929, -3.182, 0, () => {
    for (let i = 0; i < 2; i++) {
      const x = i * 0.356 - 0.178,
        colour = [0xb0b7af, 0x5b766f][i]
      g.box(x, 0.014, 0, 0.333, 0.028, 0.468, colour, k.enamel, 31)
      for (const s of sides) {
        g.box(x + s * 0.163, 0.039, 0, 0.009, 0.051, 0.471, colour, k.enamel)
        g.box(x, 0.039, 0.23 * s, 0.317, 0.051, 0.011, colour, k.enamel, 51)
      }
      g.flat(x - 0.157, x + 0.157, -0.224, 0.224, 0.037, 0x353834, k.mirror)
      if (i === 0) label(g, 'proof', x, 0.039, 0.004, 0.214, 0.159, 192, 144)
      for (const s of sides)
        g.rod([x + 0.098, 0.07, 0.26], [x + 0.091 + s * 0.017, 0.043, -0.078], 0.005, steel, k.steel, 5)
    }
  })
  // A real wall socket and on-axis red safelight inside the booth.
  g.box(-2.631, 0.944, -3.831, 0.092, 0.151, 0.134, chalk, k.enamel)
  g.box(-2.631, 0.943, -3.746, 0.054, 0.055, 0.052, black, k.rubber)
  g.box(-3.441, 2.238, -3.839, 0.19, 0.235, 0.128, belt, k.enamel)
  g.box(-3.441, 2.239, -3.701, 0.392, 0.203, 0.19, belt, k.enamel)
  g.front(-3.441, 2.227, -3.604, 0.349, 0.139, 0xff3214, k.bulb, 1.8)
  g.flat(-3.62, -3.264, -3.758, -3.639, 2.135, 0xff411b, k.bulb, true, 1.7)
  g.lamp(-3.436, 2.147, -3.576, 0xff471c, 0.251, 0.089, 0)
  // A swivel inspection lamp mounted to the left side of the bench.
  // Its slit faces the bellows, safely outside the negative carrier.
  g.box(-3.493,1.388,-2.864,.074,.884,.073,belt,k.enamel)
  g.box(-3.493,.959,-2.864,.211,.06,.119,grey,k.steel)
  g.rod([-3.493,1.79,-2.864],[-3.377,1.79,-2.864],.028,steel,k.steel,10,.028,true)
  g.place(-3.36,1.791,-2.855,Math.PI*.59,()=>{
    g.box(0,0,0,.291,.181,.114,belt,k.enamel)
    g.front(0,0,.058,.239,.079,0xff3824,k.bulb,1.17)
    for(const sign of sides)g.box(0,.063*sign,.096,.296,.028,.078,grey,k.steel)
    g.lamp(0,0,.097,0xff4e2c,.194,.043,0)
  })
}

export function photo(f: Fit) {
  const { g } = f,
    r = random(1874)
  counter(f, -2.405, 1.821, 2.546, 0.795, 1, sea, brass, 0xb8b1a2)
  register(f, -1.653, 1, 1.777, PI - 0.09)
  art(g, 'photo', -2.405, 0.536, 2.2, 1.66, 0.411, 512, 128)
  f.solid('processor', -2.921, 1.821, 0.884, 0.605, 1.645, 1)
  g.place(-2.921, 1, 1.821, 0, () => {
    g.box(0, 0.036, 0, 0.818, 0.072, 0.522, belt, k.rubber, 15)
    g.box(0, 0.264, 0, 0.881, 0.421, 0.589, buff, k.enamel)
    g.box(0, 0.477, 0, 0.889, 0.035, 0.602, sea, k.enamel)
    g.box(0, 0.518, -0.013, 0.857, 0.052, 0.571, 0xd7d0b9, k.enamel)
    g.box(0, 0.257, 0.295, 0.734, 0.102, 0.02, grey, k.enamel)
    g.front(0, 0.265, 0.307, 0.703, 0.047, 0x201e20, k.rubber)
    g.box(-0.048, 0.224, 0.343, 0.512, 0.012, 0.121, belt, k.rubber)
    g.box(-0.061, 0.235, 0.338, 0.227, 0.009, 0.113, chalk, k.cloth, 31)
    label(g, 'proof', -0.061, 0.24, 0.338, 0.216, 0.108, 192, 144)
    art(g, 'processor', -0.195, 0.401, 0.2955, 0.32, 0.067)
    for (let i = 0; i < 4; i++)
      g.box(0.209 + 0.036 * i, 0.404, 0.299, 0.023, 0.027, 0.014, i === 0 ? garnet : grey, k.enamel)
    for (const s of sides) {
      for (let i = 0; i < 9; i++) g.box(0.44 * s, 0.237, 0.089 - 0.027 * i, 0.005, 0.248, 0.012, grey, k.rubber)
      g.box(0.427 * s, 0.334, -0.295, 0.01, 0.134, 0.006, grey, k.steel)
    }
    g.box(0.14, 0.561, -0.08, 0.439, 0.044, 0.222, grey, k.enamel, 31)
    g.box(0.15, 0.611, -0.08, 0.394, 0.068, 0.198, 0x2f3b38, k.vitreous, 31)
    g.box(-0.268, 0.557, -0.079, 0.194, 0.029, 0.131, belt, k.rubber, 31)
    art(g, 'processor', -0.154, 0.353, -0.296, -0.37, 0.082)
  })
  for (let i = 0; i < 3; i++) {
    const x = 1.642 + 0.779 * i
    bay(
      f,
      x,
      -3.5,
      0.775,
      1.98,
      5,
      (tier, y, pitch) => {
        for (let j = 0; j < 6; j++) {
          if (r() < 0.16) continue
          const a = -0.257 + j * 0.103,
            h = 0.166 + r() * 0.077
          const colour = [0xc59649, 0x8a3924, 0x76725b, 0x497369][(j + tier + i) % 4]
          g.box(a, y + h / 2, 0.048, 0.098, h, 0.274, colour, k.cloth, 31)
          g.box(a, y + h * 0.72, 0.185, 0.083, 0.04, 0.005, chalk, k.cloth, 1)
          g.box(a, y + h * 0.72, 0.187, 0.037, 0.006, 0.003, grey, k.enamel, 1)
          g.box(a, y + h - 0.022, 0.183, 0.094, 0.011, 0.012, brass, k.brass, 17)
        }
        art(g, 'pickup' + (tier + i * 5), 0, y - 0.019, 0.271, 0.201, 0.032, 104, 24)
      },
      0x736b56
    )
  }
  g.box(2.419, 2.16, -3.531, 2.336, 0.353, 0.431, belt, k.enamel)
  art(g, 'pickup', 2.419, 2.16, -3.312, 2.274, 0.29, 512, 68, 0.52)
  g.lamp(2.408, 2.114, -3.25, 0xffe6bd, 0.113, 0.118, 0)
}
