import { type Kit, type Studio, pi, steel, black, ivory, up, X, seeded, dirX, dirZ } from './workshop'
import {
  type Mark,
  graphic,
  ink,
  cream,
  burgundy,
  navy,
  fill,
  border,
  circle,
  line,
  type,
  stain,
} from './print'
import { frames } from './levels'
import { STOREY } from './towers'
import type { V } from './plan'
import { pulse } from './incident'
import * as T from 'three'

const enamel = 0x58635f,
  bone = 0xcdc5a9,
  dark = 0x272e2d,
  wire = 0x965733
const register = graphic('crossbar', 269, 127, (g, w, h) => {
  fill(g, '#252423', 0, 0, w, h)
  for (let j = 0; j < 6; j++) {
    let y = 4 + j * 20
    fill(g, '#625242', 0, y, w, 13)
    for (let i = 0; i < 16; i++) {
      const x = 4 + i * 16.5
      fill(g, i % 3 ? '#251e17' : '#1d2425', x, y, 15, 12)
      fill(g, i % 2 ? '#816446' : '#715445', x + 1, y + 1, 8, 8)
      for (let a = 0; a < 3; a++) fill(g, '#32241a', x + 2 + a * 2, y + 1, 1, 9)
      circle(g, '#b5aa90', x + 11, y + 4, 1.8)
      circle(g, '#83674c', x + 11, y + 9, 1.7)
      line(g, '#a58b68', 1, x, y + 11, x + 2, y + 17, x + 7, y + 19)
    }
    type(g, '4    5    6    7    8    9    0    1    2', 217, y + 16, 5, '#baaf94', 91, 'monospace')
  }
  stain(g, w, h, 0.206)
})
const meters = [-0.26, 0.09, -0.477].map((a, i) =>
  graphic('line-meter' + i, 150, 94, (g, w, h) => {
    g.save()
    g.scale(150 / 136, 94 / 83)
    fill(g, cream, 0, 0, w, h)
    for (let i = -12; i <= 12; i++) {
      const x = i * 0.057
      const a = i % 3 ? 61 : 55
      line(
        g,
        i > 8 ? burgundy : ink,
        1.4,
        68 + 66 * Math.sin(x),
        76 - 66 * Math.cos(x),
        68 + a * Math.sin(x),
        76 - a * Math.cos(x)
      )
    }
    for (const [j, t] of ['0', '20', '40', '60', '80'].entries()) {
      const x = (j - 2) * 0.34
      type(g, t, 68 + 49 * Math.sin(x), 76 - 49 * Math.cos(x), 7, ink, 16, 'monospace')
    }
    type(g, 'mA', 68, 43, 12, ink, 28, 'bold monospace')
    type(g, ['L–00', 'L–05', 'AUX'][i], 99, 68, 8, ink, 33, 'monospace')
    line(g, '#65533d48', 2, 69, 78, 69 + 66 * Math.sin(a), 79 - 66 * Math.cos(a))
    line(g, burgundy, 1.53, 68, 77, 68 + 66 * Math.sin(a), 77 - 66 * Math.cos(a))
    circle(g, ink, 68, 76, 8)
    circle(g, '#6f5f51', 68, 76, 4.3)
    border(g, '#574d3b', 1.5, 1.5, 133, 80, 3.1)
    g.restore()
    stain(g, w, h, 0.146)
  })
)
const patchCard = graphic('exchange-key', 182, 68, (g, w, h) => {
  fill(g, cream, 0, 0, w, h)
  type(g, 'P. A.    •    TELEPHONE', 91, 13, 14, ink, 164)
  for (let j = 0; j < 3; j++) {
    const y = 26 + 16 * j
    line(g, '#595750', 0.61, 6, y - 6, 174, y - 6)
    type(
      g,
      ['00    NORTH  POOL', '05    NIGHT  DESK', '17    REC  /  AUX'][j],
      91,
      y,
      12,
      j ? ink : burgundy,
      167,
      'bold monospace'
    )
  }
  stain(g, w, h, 0.144)
})
export const recorder: [number, number, number] = [42.654, STOREY + 1.501, 21.336]
export const stripCenter: V = [recorder[0], STOREY + 0.874 + 0.542, recorder[2] + 0.31 + 0.078]
export const feedAngle = -0.344
export const stripWidth = 0.54,
  stripHeight = 0.457
const trace = graphic('call-slip', 413, 354, (g, w, h) => {
  const offset = 18
  fill(g, '#e9dfc9', 0, 0, w, h)
  for (let i = 0; i < 2; i++) {
    let x = i ? w - 8 : 8
    for (let j = 0; j < 23; j++) circle(g, '#302d25', x, 6 + j * 15.5, 3.4)
    for (let j = 0; j < 120; j++) fill(g, '#a7a087', x + (i ? -8 : 8), j * 3, 1, 1)
  }
  type(g, 'P O R T   A L D E R    /    P B X', w / 2, 22, 20, navy, w - 62, 'bold monospace')
  type(g, 'PAIR 00-05   /   COMMON CLOCK', w / 2, 47, 15, ink, w - 82, 'monospace')
  const rnd = seeded(419)
  for (let j = 0; j < 2; j++) {
    const y = 69 + j * 120
    fill(g, '#d4d6b8', offset, y, w - 2 * offset, 24)
    type(
      g,
      j ? '07/17/98  23:10:32   00  OUT' : '07/16/98  23:10:32   05  IN',
      w / 2,
      y + 12,
      20,
      ink,
      w - 62,
      'bold monospace'
    )
    for (let t = 0; t < 19; t++) line(g, '#c9ae9a', 0.6, 26 + 20 * t, y + 24, 26 + 20 * t, y + 102)
    for (let t = 0; t < 5; t++) line(g, '#cca890', 0.6, 26, y + 26 + t * 18, 386, y + 26 + t * 18)
    g.beginPath()
    for (let i = 0; i < 728; i++) {
      const t = i * 0.00331
      const loud = pulse(t - 0.23) + 0.327 * Math.exp(-Math.pow((t - 2.1) / 0.134, 2))
      const a = (i % 2 ? 1 : -1) * (0.59 + rnd() * 1.77 + (0.38 + rnd() * 0.62) * Math.min(0.89, loud) * 41)
      g.lineTo(25 + i * 0.5, y + 61 + a)
    }
    g.strokeStyle = j ? '#493634' : '#26343e'
    g.lineWidth = 1.31
    g.stroke()
  }
  type(g, 'EXT 00  /  SEALED   JUN 1994', w / 2, 328, 18, burgundy, 334, 'bold monospace')
  stain(g, w, h, 0.092)
})
// The route does not depend on this slip. The optional photograph is taken
// from the live view as soon as both traces fit on the camera's CCD.
export function printer(k: Kit) {
  const { box, at, rod, print, bevel, cyl, pipe, rect, shade } = k
  const [x, y, z] = recorder
  at([x, STOREY + 0.874, z + 0.31], pi, () => {
    shade([0, 0.003, 0], 0.796, 0.604, 0.051, 0.25, up)
    box([0, 0.032, 0], [0.771, 0.059, 0.568], dark, 6)
    bevel([0, 0.126, 0], [0.812, 0.216, 0.601], bone, 27, 0.026)
    bevel([0, 0.229, -0.121], [0.747, 0.114, 0.371], 0xbab399, 27, 0.021)
    rect([0, 0.153, 0.302], 0.711, 0.061, 0x3b3931, 6)
    rect([-0.258, 0.149, 0.303], 0.14, 0.028, 0x8d8371, 1)
    for (let i = 0; i < 5; i++)
      box([0.123 + i * 0.047, 0.151, 0.314], [0.039, 0.033, 0.026], i === 4 ? 0x913a26 : enamel, 27)
    for (let x of [-0.322, 0.322]) {
      box([x, 0.494, -0.192], [0.036, 0.613, 0.069], 0x5b564a, 1, [-0.294, 0, 0])
      box([x, 0.866, -0.283], [0.032, 0.183, 0.045], dark, 1)
      cyl([x, 0.918, -0.291], 0.043, 0.071, dark, 1, dirX)
    }
    cyl([0, 0.918, -0.292], 0.095, 0.559, 0xcfc5a7, 29, dirX, 0.095, 24)
    cyl([0, 0.284, 0.026], 0.054, 0.719, 0x322e29, 6, dirX, 0.054, 24)
    // The coordinates of the paper are also the optical evidence target.
    const turn: V = [feedAngle, 0, 0]
    box([0, 0.628, -0.151], [0.589, 0.699, 0.024], 0x434139, 1, turn)
    box([0, 0.541, -0.089], [0.532, 0.522, 0.012], bone, 29, turn)
    print(trace, [0, 0.542, -0.078], stripWidth, stripHeight, turn)
    rod([-0.32, 0.303, 0.069], [0.32, 0.303, 0.069], 0.0083, steel, 1)
    for (let x of [-0.276, 0.276])
      for (let a of [0.592, 0.717])
        box([x, a, -0.092 - (a - 0.592) * 0.368], [0.027, 0.069, 0.012], 0x827760, 1, turn)
    pipe(
      [
        [0.398, 0.133, -0.17],
        [0.47, 0.111, -0.183],
        [0.54, 0.019, -0.236],
        [0.98, 0.012, -0.268],
        [1.138, 0.006, -0.436],
      ],
      0.008,
      dark,
      6
    )
  })
}
export function caseRack(k: Kit) {
  const { box, rod, at, shade, print, cyl, bevel, rect, pipe } = k
  const rnd = seeded(4101)
  for (const [i, [a, b, c, d]] of frames.entries()) {
    const x = (a + b) / 2,
      z = (c + d) / 2
    at([x, STOREY, z], 0, () => {
      k.receive([0, 0.00064, 0], 1.65, 3.311, up, 53, 0.719, 0.372, 0.216)
      box([0, 0.1, 0], [0.741, 0.192, 2.267], dark, 1)
      box([0, 1.171, 0], [0.601, 2.118, 2.312], 0x27322e, 1)
      box([0, 2.25, 0], [0.765, 0.087, 2.361], enamel, 1)
      for (let z of [-1.113, 1.113]) {
        for (let s of [-1, 1]) box([s * 0.356, 1.23, z], [0.064, 2.04, 0.063], 0x625f52, 1)
        box([0, 1.174, z * 1.041], [0.666, 2.125, 0.016], enamel, 26)
        for (let y of [0.367, 1.93])
          rect([0, y, z * 1.052], 0.511, 0.196, 0x3c413b, 20, [0, z < 0 ? pi : 0, 0])
      }
      for (const s of [-1, 1])
        at([0.308 * s, 0, 0], (s * pi) / 2, () => {
          const open = s === 1 || i % 3 === 1
          for (let j = 0; j < 3; j++) {
            const p = (j - 1) * 0.728
            if (!open) {
              box([p, 1.186, 0.036], [0.713, 1.971, 0.063], i % 4 === 1 ? 0x747664 : 0x556559, 26)
              rect([p, 1.898, 0.069], 0.526, 0.331, 0x343c37, 20)
              box([p + 0.28, 1.157, 0.082], [0.026, 0.187, 0.021], steel, 1)
              print(patchCard, [p, 1.543, 0.069], 0.264, 0.098)
              continue
            }
            box([p - 0.358, 1.157, 0.032], [0.027, 2.06, 0.067], 0x778276, 1)
            for (let m = 0; m < 5; m++) {
              const y = 0.453 + m * 0.348
              print(register, [p, y, 0.006], 0.672, 0.322)
              box([p, y + 0.154, 0.03], [0.691, 0.037, 0.041], enamel, 1)
              box([p + 0.268, y + 0.153, 0.052], [0.113, 0.022, 0.003], bone, 29)
              if ((m + j + i) % 3 === 0) {
                const tint = rnd() > 0.62 ? wire : 0x37322a
                pipe(
                  [
                    [p - 0.311, y, 0.069],
                    [p - 0.036, y - 0.167 - rnd() * 0.16, 0.113],
                    [p + 0.171, y - 0.126, 0.097],
                    [p + 0.281, y, 0.037],
                  ],
                  0.008,
                  tint,
                  6,
                  9,
                  5
                )
              }
            }
            box([p, 2.085, 0.021], [0.677, 0.132, 0.09], 0x625f53, 26)
            for (let j = 0; j < 6; j++) {
              const pos = p - 0.241 + j * 0.091
              rect([pos, 2.086, 0.068], 0.054, 0.064, 0x191b1a, 6)
              rect(
                [pos, 2.091, 0.07],
                0.032,
                0.033,
                rnd() < 0.11 ? [0.97, 0.316, 0.052] : 0x443f27,
                rnd() < 0.5 ? 5 : 6
              )
            }
            if ((i + j) % 3 === 1) {
              box([p, 1.494, 0.061], [0.22, 0.153, 0.124], black, 27)
              print(meters[(i + 2 * j) % 3], [p, 1.502, 0.124], 0.194, 0.117)
            }
          }
        })
      for (let s of [-1, 1]) {
        box([s * 0.238, 2.682, 0], [0.058, 0.794, 0.067], enamel, 1)
        rod([s * 0.327, 2.731, -1.13], [s * 0.327, 3.67, -1.13], 0.014, steel, 1)
      }
      for (let j = 0; j < 5; j++) {
        const a = (j - 2) * 0.082
        pipe(
          [
            [a, 2.22, -0.242],
            [a, 2.833, -0.219],
            [a, 3.011, 0.087],
            [a, 3.036, 1.17],
          ],
          0.039,
          j % 3 === 0 ? 0x393634 : wire,
          6,
          10,
          6
        )
      }
    })
  }
  for (let x of [37.36, 41.38, 45.4, 49.42]) {
    for (let s of [-1, 1]) box([x + s * 0.36, STOREY + 2.973, 11.83], [0.042, 0.161, 8.71], steel, 1)
    for (let j = 0; j < 20; j++) box([x, STOREY + 2.922, 7.66 + j * 0.433], [0.708, 0.05, 0.067], enamel, 1)
    for (let j = 0; j < 5; j++)
      rod(
        [x + (j - 2) * 0.094, STOREY + 3.01, 7.43],
        [x + (j - 2) * 0.094, STOREY + 3.01, 16.21],
        0.047,
        j % 2 ? 0x2d302e : 0x574234,
        6,
        0.047,
        7
      )
  }
  for (let j = 0; j < 6; j++)
    at([33.461, STOREY, 8.886 + j * 0.883], pi / 2, () => {
      box([0, 1.16, 0], [0.866, 2.318, 0.686], 0x82806b, 26)
      for (let u = 0; u < 4; u++) {
        box([0, 0.41 + u * 0.492, 0.373], [0.78, 0.457, 0.07], enamel, 26)
        box([0, 0.438 + u * 0.492, 0.423], [0.214, 0.034, 0.041], steel, 1)
        rect([0, 0.538 + u * 0.492, 0.41], 0.183, 0.069, bone, 29)
      }
    })
}
export function station(k: Kit) {
  const y = STOREY
  const { box, rod, at, bevel, rect, print, cyl, ring, pipe, shade } = k
  const rnd = seeded(7217)
  // Telephone test bench, file drawers, task light and a vinyl chair.
  at([44.057, y, 21.61], pi, () => {
    k.receive([0, 0.874, 0], 5.327, 0.936, up, 184, 0.849, 0.343)
    k.receive([0, 0.00061, 0.536], 5.867, 2.19, up, 75, 0.772, 0.38, 0.166)
    k.receive([0, 1.558, -0.6288], 5.83, 1.466, X, 89, 0.638, 0.317, 0.182)
    box([0, 0.834, 0], [5.33, 0.079, 0.941], 0x6b5237, 2)
    box([0, 0.761, 0.45], [5.314, 0.07, 0.049], dark, 1)
    box([0, 0.341, -0.415], [5.19, 0.715, 0.063], enamel, 1)
    for (let x of [-2.202, 2.244, -0.981, 0.997]) {
      box([x, 0.419, 0], [0.684, 0.794, 0.8], 0x585f52, 1)
      for (let j = 0; j < 3; j++) {
        let y = 0.181 + j * 0.251
        box([x, y, 0.412], [0.619, 0.226, 0.028], 0x8c8a74, 26)
        box([x, y + 0.047, 0.434], [0.208, 0.028, 0.04], steel, 1)
      }
    }
    for (let i = 0; i < 3; i++) {
      let x = -2.186 + i * 0.619
      bevel([x, 1.242, -0.102], [0.592, 0.731, 0.644], 0x586761, 26, 0.02)
      k.receive([x, 1.25, 0.2801], 0.541, 0.68, X, 159, 0.83, 0.112)
      box([x, 1.25, 0.244], [0.544, 0.681, 0.071], 0x918e7c, 26)
      bevel([x, 1.391, 0.292], [0.464, 0.293, 0.06], dark, 6, 0.014)
      print(meters[i], [x, 1.394, 0.323], 0.423, 0.259)
      for (let s of [-1, 1]) {
        for (const v of [-1, 1]) {
          cyl([x + s * 0.238, 1.252 + v * 0.296, 0.283], 0.009, 0.009, steel, 1, dirZ)
          box([x + s * 0.238, 1.252 + v * 0.296, 0.289], [0.013, 0.0025, 0.003], dark, 6, [
            0,
            0,
            (v + i * s) * 0.71,
          ])
        }
        const dx = x + s * 0.151
        cyl([dx, 1.106, 0.291], 0.083, 0.024, 0x30322d, 27, dirZ, 0.083, 18)
        cyl([dx, 1.106, 0.334], 0.066, 0.088, dark, 27, dirZ, 0.07, 20)
        cyl([dx, 1.106, 0.377], 0.043, 0.01, steel, 1, dirZ, 0.046, 20)
        const angle = 0.564 + (s + 1) * 0.29 - i * 0.83
        box(
          [dx + Math.sin(angle) * 0.053, 1.106 + Math.cos(angle) * 0.053, 0.382],
          [0.005, 0.019, 0.004],
          bone,
          26,
          [0, 0, -angle]
        )
        rect([dx, 1.009, 0.281], 0.063, 0.016, 0x463e30, 6)
        for (let v = -4; v <= 4; v++) {
          const a = v * 0.389
          box(
            [dx + Math.sin(a) * 0.093, 1.106 + Math.cos(a) * 0.093, 0.282],
            [0.003, 0.009, 0.003],
            black,
            6,
            [0, 0, -a]
          )
        }
        const b = x + s * 0.034
        cyl([b, 1.057, 0.297], 0.023, 0.031, 0x332c22, 6, dirZ)
        cyl([b, 1.057, 0.322], 0.016, 0.053, s < 0 ? 0x862d21 : dark, 27, dirZ)
        cyl([b, 1.057, 0.351], 0.007, 0.011, black, 6, dirZ)
      }
      if (i) {
        const b = x - 0.034,
          a = x - 0.585
        for (let u of [a, b]) {
          cyl([u, 1.057, 0.368], 0.012, 0.054, steel, 1, dirZ)
          cyl([u, 1.057, 0.395], 0.015, 0.042, i === 1 ? dark : wire, 6, dirZ)
        }
        pipe(
          [
            [a, 1.057, 0.414],
            [a, 1.047, 0.444],
            [a + 0.087, 0.938, 0.493],
            [a + 0.329, 0.886, 0.489],
            [b - 0.075, 0.921, 0.474],
            [b, 1.025, 0.453],
            [b, 1.057, 0.413],
          ],
          0.0077,
          i === 1 ? dark : wire,
          6,
          16,
          6
        )
      }
      for (let v = 0; v < 11; v++) rect([x - 0.2 + v * 0.04, 1.609, -0.213], 0.014, 0.176, black, 6, up)
      shade([x, 0.875, -0.089], 0.632, 0.708, 0.089, 0.15, up)
    }
    for (let i = 0; i < 9; i++) {
      const a = rnd() * 0.21
      box([-0.18, 0.877 + i * 0.0031, 0.209], [0.243, 0.003, 0.303], i % 2 ? bone : ivory, 29, [0, a, 0])
    }
    print(patchCard, [-0.18, 0.908, 0.25], 0.185, 0.078, up)
    cyl([0.762, 0.912, -0.098], 0.128, 0.069, dark, 1)
    shade([0.762, 0.876, -0.098], 0.345, 0.339, 0.1, 0.57, up)
    cyl([0.721, 0.949, -0.036], 0.013, 0.017, 0x9d4828, 6)
    for (let i = 0; i < 2; i++)
      cyl([0.648, 1.411, -0.163 + (i ? -0.026 : 0.026)], 0.036, 0.019, dark, 1, dirZ)
    pipe(
      [
        [0.76, 0.913, -0.18],
        [0.695, 0.886, -0.299],
        [0.447, 0.882, -0.387],
        [0.331, 0.93, -0.536],
        [0.364, 1.135, -0.568],
      ],
      0.007,
      dark,
      6,
      18,
      5
    )
    box([0.364, 1.138, -0.599], [0.122, 0.174, 0.054], bone, 26)
    cyl([0.364, 1.135, -0.562], 0.035, 0.066, dark, 6, dirZ)
    rod([0.762, 0.941, -0.097], [0.647, 1.411, -0.163], 0.018, steel, 1)
    rod([0.647, 1.411, -0.163], [0.911, 1.647, 0.114], 0.023, steel, 1)
    cyl([0.914, 1.59, 0.123], 0.049, 0.158, enamel, 26, [0.13, 0, -0.39], 0.144, 16)
    cyl([0.886, 1.518, 0.119], 0.126, 0.012, [1.22, 0.815, 0.412], 5, [0.13, 0, -0.39])
    at([0, 0, 0.845], -0.24, () => {
      bevel([0, 0.503, 0], [0.452, 0.102, 0.472], 0x614b39, 15, 0.047)
      bevel([0, 0.785, 0.21], [0.474, 0.286, 0.064], 0x64523d, 15, 0.037, [0.117, 0, 0])
      cyl([0, 0.265, 0], 0.046, 0.437, 0x555750, 1)
      for (let i = 0; i < 5; i++)
        at(X, i * 1.257, () => {
          rod([0, 0.157, 0], [0.279, 0.073, 0], 0.024, dark, 1)
          cyl([0.279, 0.047, 0], 0.047, 0.049, black, 6, dirZ)
        })
      for (let x of [-0.136, 0.136]) box([x, 0.627, 0.201], [0.024, 0.31, 0.037], steel, 1)
      shade([0, 0.002, 0], 0.664, 0.651, 0.264, 0.51, up)
    })
  })
  printer(k)
}
export function serviceLight(studio: Studio, group: T.Group) {
  const lamp = studio.kit()
  lamp.ball([0, 0, 0], [0.018, 0.018, 0.009], [3.19, 0.417, 0.086], 5, X, 10)
  const pilot = lamp.finish()
  pilot.position.set(recorder[0] + 0.083, STOREY + 1.029, 21.296)
  group.add(pilot)
  let at = -1e3,
    off = false
  return {
    respond: (t: number) => (at = t),
    seal: (v: boolean) => (off = v),
    tick: (t: number) => {
      const age = t - at
      pilot.visible = !off && (age < 0 || age > 2.351 || pulse(age) > 0.143)
    },
  }
}
