import { patchBoard } from './staff'
import { drawerPull } from './tenancy'
import { type Kit, type Studio, pi, steel, black, ivory, up, X, seeded, dirX, dirZ } from './workshop'
import { graphic, ink, cream, burgundy, navy, fill, border, circle, line, type, stain } from './print'
import { relayRow } from './terminals'
import { monitors, meterWindows } from './linebench'
import { STOREY } from './towers'
import type { V } from './plan'
import { pulse } from './incident'
import * as T from 'three'

const enamel = 0x58635f,
  bone = 0xcdc5a9,
  dark = 0x272e2d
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
const inkBlack = 0x1a1a17
const machineLabel = graphic('pbx-register', 169, 46, (g, w, h) => {
  fill(g, '#41443d', 0, 0, w, h)
  border(g, '#a7a28d', 2, 2, w - 4, h - 4, 1)
  type(g, 'ALDER    TR–12', 84, 15, 18, '#f2e9ca', 153, 'bold monospace')
  line(g, '#ada78d', 1, 10, 26, 158, 26)
  type(g, 'DUPLEX   /   CALL   RECORDER', 84, 35, 10, '#c4bc9f', 151, 'monospace')
})
const keyLegend = graphic('tr12-operations', 249, 21, (g, w, h) => {
  fill(g, '#383a34', 0, 0, w, h)
  for (const [i, n] of ['SET', 'FEED', 'HOLD', 'MARK', 'STOP'].entries()) {
    type(g, n, 24 + i * 50, 10, 13, i === 4 ? '#ffc8a0' : '#ddd9c4', 45, 'bold monospace')
  }
})
const ready = graphic('tr12-pilot', 55, 19, (g, w, h) => {
  fill(g, '#383a34', 0, 0, w, h)
  type(g, 'LINE', 28, 9, 14, '#e7e1c8', 48, 'bold monospace')
})
const leader = graphic('tr12-leader', 214, 77, (g, w, h) => {
  fill(g, '#e7ddc4', 0, 0, w, h)
  for (const s of [-1, 1]) {
    const x = s < 0 ? 4 : w - 4
    for (let i = 0; i < 9; i++) circle(g, '#433e32', x, h - (i + 0.47) * 9, 1.76)
    for (let i = 0; i < 19; i++) fill(g, '#b1a895', x - 4 * s, i * 4, 1, 2)
  }
  stain(g, w, h, 0.047)
})
function feedPaper(k: Kit) {
  // The chart is a gameplay target. Its centre, aspect ratio and slope
  // stay put. A tangent strip continues the paper over the supply roll.
  const path = [
    [0.7563, -0.1547],
    [0.774, -0.161],
    [0.797, -0.1695],
    [0.831, -0.182],
    [0.856, -0.19],
    [0.882, -0.195],
    [0.912, -0.196],
    [0.926, -0.1965],
  ]
  const g = new T.PlaneGeometry(stripWidth, 1, 1, path.length - 1)
  const p = g.getAttribute('position')
  for (let j = 0; j < path.length; j++)
    for (let s = 0; s < 2; s++) {
      const [y, z] = path[path.length - 1 - j]
      p.setY(2 * j + s, y)
      p.setZ(2 * j + s, z)
    }
  g.computeVertexNormals()
  k.wrap(leader, g, X, [1, 1, 1])
  g.dispose()
}

export function printer(k: Kit) {
  const { box, at, rod, print, bevel, cyl, pipe, rect, shade } = k
  const [x, , z] = recorder
  at([x, STOREY + 0.874, z + 0.31], pi, () => {
    shade([0, 0.001, 0], 0.807, 0.62, 0.072, 0.37, up)
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        cyl([a * 0.329, 0.012, b * 0.231], 0.028, 0.024, dark, 6)
        shade([a * 0.329, 0.001, b * 0.231], 0.074, 0.071, 0.017, 0.61, up, 1)
      }
    bevel([0, 0.041, 0], [0.771, 0.043, 0.568], 0x393930, 27, 0.009)
    bevel([0, 0.086, 0], [0.811, 0.082, 0.601], 0xaba893, 27, 0.014)
    bevel([0, 0.13, 0], [0.805, 0.021, 0.595], 0x676557, 6, 0.009)
    bevel([0, 0.18, 0], [0.812, 0.103, 0.601], bone, 27, 0.015)
    bevel([0, 0.229, -0.121], [0.747, 0.114, 0.371], 0xbab399, 27, 0.019)
    box([0, 0.157, 0.302], [0.731, 0.105, 0.018], 0x272924, 6)
    box([0, 0.157, 0.312], [0.718, 0.093, 0.006], 0x393b34, 27)
    print(machineLabel, [-0.235, 0.155, 0.3156], 0.181, 0.052)
    print(ready, [-0.083, 0.185, 0.3158], 0.048, 0.016)
    print(keyLegend, [0.159, 0.187, 0.3159], 0.266, 0.023)
    for (const s of [-1, 1]) {
      for (const y of [0.127, 0.186]) {
        cyl([s * 0.344, y, 0.315], 0.006, 0.005, steel, 1, dirZ, 0.006, 10)
        rect([s * 0.344, y, 0.318], 0.008, 0.0013, inkBlack, 6, [0, 0, s * y * 4])
      }
      // Steel cheek plates, a rubber roller and the carriage hand wheels.
      box([s * 0.322, 0.494, -0.192], [0.036, 0.613, 0.069], 0x5b564a, 1, [-0.294, 0, 0])
      box([s * 0.322, 0.866, -0.283], [0.032, 0.183, 0.045], dark, 1)
      cyl([s * 0.322, 0.918, -0.291], 0.043, 0.071, dark, 1, dirX, 0.043, 16)
      cyl([s * 0.367, 0.918, -0.291], 0.024, 0.023, steel, 1, dirX, 0.023, 16)
      cyl([s * 0.39, 0.918, -0.291], 0.041, 0.032, dark, 27, dirX, 0.043, 16)
      cyl([s * 0.405, 0.918, -0.291], 0.025, 0.006, 0x847e6b, 1, dirX)
      cyl([s * 0.362, 0.284, 0.026], 0.032, 0.048, 0x736e5a, 1, dirX, 0.031, 14)
      cyl([s * 0.38, 0.284, 0.026], 0.047, 0.025, dark, 27, dirX, 0.046, 19)
      for (let t = 0; t < 10; t++) {
        const ang = (2 * pi * t) / 10
        box(
          [s * 0.39, 0.918 + 0.042 * Math.sin(ang), -0.291 + 0.042 * Math.cos(ang)],
          [0.024, 0.006, 0.006],
          0x383630,
          27,
          [-ang, 0, 0]
        )
      }
      for (let t = 0; t < 12; t++) {
        const a = 0.118 - t * 0.028
        box([0.406 * s, 0.171, a], [0.004, 0.061, 0.012], 0x383831, 6)
        box([0.408 * s, 0.171, a + 0.006], [0.004, 0.06, 0.003], 0xe1d7bd, 27)
      }
      cyl([0.294 * s, 0.918, -0.292], 0.065, 0.031, 0xb8a47d, 29, dirX, 0.065, 24)
      cyl([0.287 * s, 0.918, -0.292], 0.098, 0.009, 0x554d3f, 27, dirX, 0.099, 28)
    }
    for (let i = 0; i < 5; i++) {
      const dx = 0.052 + i * 0.053
      box([dx, 0.147, 0.318], [0.048, 0.042, 0.008], inkBlack, 6)
      bevel(
        [dx, 0.148, i === 2 ? 0.323 : 0.329],
        [0.041, 0.033, 0.021],
        i === 4 ? 0x983929 : i === 0 ? 0x888575 : 0xabaf9e,
        27,
        0.003
      )
    }
    cyl([-0.083, 0.147, 0.317], 0.021, 0.012, 0x191a15, 6, dirZ, 0.024, 20)
    cyl([-0.083, 0.147, 0.325], 0.013, 0.009, 0x882e1e, 28, dirZ, 0.015, 18)
    cyl([0, 0.918, -0.292], 0.095, 0.559, 0xcfc5a7, 29, dirX, 0.095, 36)
    cyl([0, 0.284, 0.026], 0.054, 0.719, 0x322e29, 6, dirX, 0.054, 26)
    // The coordinates of the paper are also the optical evidence target.
    const turn: V = [feedAngle, 0, 0]
    box([0, 0.568, -0.129], [0.589, 0.585, 0.025], 0x434139, 1, turn)
    box([0, 0.541, -0.089], [0.532, 0.522, 0.012], bone, 29, turn)
    print(trace, [0, 0.542, -0.078], stripWidth, stripHeight, turn)
    feedPaper(k)
    rod([-0.32, 0.302, 0.085], [0.32, 0.302, 0.085], 0.0078, steel, 1)
    for (const s of [-1, 1]) {
      box([s * 0.282, 0.536, -0.084], [0.024, 0.496, 0.031], dark, 27, turn)
      for (const a of [0.385, 0.592, 0.717]) {
        const b = -0.092 - (a - 0.592) * 0.368
        box([s * 0.301, a - 0.009, b - 0.065], [0.037, 0.026, 0.126], 0x766f5a, 1, turn)
        cyl([s * 0.341, a - 0.009, b - 0.108], 0.01, 0.011, steel, 1, dirX, 0.011, 8)
        box([s * 0.276, a, b], [0.027, 0.069, 0.012], 0x827760, 1, turn)
        cyl([s * 0.27, a, b + 0.01], 0.017, 0.022, 0x49473a, 27, dirX, 0.016, 10)
        cyl([s * 0.281, a, b + 0.01], 0.008, 0.019, steel, 1, dirX, 0.008, 8)
      }
    }
    // Strain relief and a clamped lead behind the printer.
    cyl([0.41, 0.133, -0.17], 0.018, 0.019, inkBlack, 6, dirX, 0.022, 10)
    pipe(
      [
        [0.407, 0.133, -0.17],
        [0.47, 0.111, -0.183],
        [0.568, 0.021, -0.241],
        [0.684, 0.009, -0.248],
        [0.98, 0.01, -0.268],
        [1.138, 0.01, -0.436],
        [1.162, -0.021, -0.503],
        [1.167, -0.23, -0.479],
        [1.179, -0.306, -0.484],
        [1.179, -0.311, -0.535],
      ],
      0.008,
      dark,
      6,
      31,
      7
    )
    box([1.179, -0.308, -0.561], [0.15, 0.174, 0.069], 0x878578, 26)
    cyl([1.179, -0.311, -0.525], 0.033, 0.042, dark, 6, dirZ, 0.034, 12)
    cyl([1.179, -0.311, -0.503], 0.013, 0.012, inkBlack, 6, dirZ, 0.016, 10)
    for (const dx of [-0.054, 0.054])
      cyl([1.179 + dx, -0.311, -0.527], 0.005, 0.007, steel, 1, dirZ, 0.005, 8)
  })
}
export function exchangeRow(k: Kit, row: number) {
  relayRow(k, patchCard, row)
}
export function caseRack(k: Kit) {
  const { box, at, print, bevel } = k
  const rnd = seeded(4101)
  for (let j = 0; j < 6; j++)
    at([33.461, STOREY, 8.886 + j * 0.883], pi / 2, () => {
      const coat = [0x798579, 0x7c8374, 0x818171, 0x757b6c][(j * 7) % 4]
      k.receive([0.0, 0.00051, 0.041], 0.861, 1.119, up, 72, 0.68, 0.314, 0.113)
      box([0, 0.055, 0], [0.824, 0.101, 0.635], dark, 1)
      bevel([0, 0.72, 0], [0.86, 1.291, 0.679], coat, 26, 0.014)
      box([0, 1.368, 0], [0.866, 0.019, 0.689], 0x696e60, 1)
      box([0, 0.732, 0.341], [0.816, 1.236, 0.012], 0x262e2b, 1)
      for (let u = 0; u < 4; u++) {
        const shift = j === 3 && u === 1 ? 0.128 : j === 0 && u === 3 ? 0.036 : 0,
          y = 0.27 + u * 0.309
        if (shift > 0) {
          box([0, y - 0.105, 0.343 + shift * 0.5], [0.773, 0.018, shift + 0.019], dark, 26)
          for (const side of [-1, 1]) {
            box([side * 0.38, y - 0.021, 0.343 + shift * 0.5], [0.012, 0.167, shift + 0.01], coat, 26)
            box([side * 0.388, y - 0.063, 0.343 + shift * 0.5], [0.01, 0.021, shift + 0.011], steel, 1)
          }
          for (let i = 0; i < shift * 95; i++)
            box(
              [0, y + 0.002, 0.347 + 0.01 * i],
              [0.704, 0.206 + 0.041 * rnd(), 0.008],
              i % 2 ? 0xaa986f : 0xa98651,
              29
            )
        }
        bevel([0, y, 0.358 + shift], [0.789, 0.29, 0.028], coat, 26, 0.006)
        drawerPull(k, 0, y, 0.373 + shift, (j * 4 + u) % 6, 1.29)
      }
      if (j === 1 || j === 3 || j === 5) {
        k.receive([0, 1.378, 0], 0.828, 0.648, up, 110, 0.85, 0.2)
        for (let i = 0; i < (j === 1 ? 2 : 1); i++)
          at([-0.067 + i * 0.023, 1.378 + i * 0.221, 0.051], 0.165 * (i ? 1 : -1), () => {
            box([0, 0.1075, 0], [0.513, 0.215, 0.381], 0x977655, 29)
            box([0, 0.196, 0], [0.534, 0.049, 0.402], 0xb08e67, 29)
            // Folded lid, reinforced hand-slot and a strip of old gum tape.
            box([0, 0.173, 0.2], [0.53, 0.004, 0.004], 0x80613c, 29)
            box([0, 0.121, 0.191], [0.124, 0.039, 0.003], 0x372c23, 6)
            box([0, 0.101, 0.193], [0.127, 0.005, 0.008], 0xb38f62, 29)
            for (const side of [-1, 1]) {
              box([side * 0.062, 0.121, 0.192], [0.004, 0.044, 0.006], 0x8a6643, 29)
              box([side * 0.248, 0.093, 0.191], [0.012, 0.166, 0.003], 0x8b6341, 29)
              box([side * 0.254, 0.194, 0.202], [0.008, 0.04, 0.003], 0xb89970, 29)
            }
            if (i === 0) {
              box([-0.152, 0.221, 0], [0.043, 0.001, 0.401], 0x97805e, 29)
              box([-0.152, 0.194, 0.202], [0.043, 0.05, 0.002], 0x998162, 29)
            }
            print(patchCard, [i ? 0.032 : -0.022, 0.059, 0.1917], 0.154, 0.053, [0, 0, i ? -0.041 : 0.025])
          })
      }
    })
}
export function station(k: Kit) {
  const y = STOREY
  const { box, rod, at, bevel, print, cyl, pipe, shade } = k
  const rnd = seeded(7217)
  // Telephone test bench, file drawers, task light and a vinyl chair.
  at([44.057, y, 21.61], pi, () => {
    patchBoard(k)
    k.receive([0, 0.874, 0], 5.327, 0.936, up, 184, 0.849, 0.343)
    k.receive([0, 0.00061, 0.536], 5.867, 2.19, up, 75, 0.772, 0.38, 0.166)
    k.receive([0, 1.558, -0.6288], 5.83, 1.466, X, 89, 0.638, 0.317, 0.182)
    box([0, 0.834, 0], [5.33, 0.079, 0.941], 0x6b5237, 2)
    box([0, 0.761, 0.45], [5.314, 0.07, 0.049], dark, 1)
    box([0, 0.341, -0.415], [5.19, 0.715, 0.063], enamel, 1)
    for (const x of [-2.202, 2.244, -0.981, 0.997]) {
      box([x, 0.03, 0], [0.638, 0.06, 0.761], 0x353832, 1)
      shade([x, 0.001, 0], 0.728, 0.849, 0.06, 0.32, up)
      box([x, 0.419, 0], [0.684, 0.794, 0.8], 0x585f52, 1)
      for (let j = 0; j < 3; j++) {
        const y = 0.181 + j * 0.251
        box([x, y, 0.412], [0.619, 0.226, 0.028], 0x8c8a74, 26)
        drawerPull(k, x, y - 0.019, 0.4268, (j + (x > 0 ? 0 : 2)) % 6, 0.837)
      }
    }
    monitors(k)
    for (let i = 0; i < 9; i++) {
      const a = rnd() * 0.21
      box([-0.18, 0.875 + i * 0.003, 0.209], [0.243, 0.003, 0.303], i % 2 ? bone : ivory, 29, [0, a, 0])
    }
    print(patchCard, [-0.18, 0.9012, 0.25], 0.185, 0.078, up)
    cyl([0.648, 1.411, -0.163], 0.015, 0.093, steel, 1, dirZ, 0.015, 12)
    for (const s of [-1, 1])
      cyl([0.648, 1.411, -0.163 + s * 0.047], 0.021, 0.008, 0x8d8878, 1, dirZ, 0.022, 6)
    cyl([0.762, 0.877, -0.098], 0.121, 0.007, black, 6)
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
      // Vinyl edging, seat back brackets and swivel pins.
      at([0, 0.785, 0.21], [0.117, 0, 0], () => {
        const welt: V[] = []
        for (let j = 0; j < 4; j++) {
          const a = 0.18 * (j === 0 || j === 3 ? 1 : -1),
            b = 0.086 * (j < 2 ? 1 : -1)
          for (let t = 0; t <= 4; t++) {
            const angle = (j + t * 0.25) * pi * 0.5
            welt.push([a + 0.021 * Math.cos(angle), b + 0.021 * Math.sin(angle), 0.032])
          }
        }
        welt.push(welt[0])
        pipe(welt, 0.003, 0x503d2e, 15, 90, 6)
        for (const dx of [-0.136, 0.136]) {
          box([dx, -0.076, 0.036], [0.032, 0.115, 0.013], 0x66665b, 1)
          cyl([dx, -0.057, 0.045], 0.01, 0.007, steel, 1, dirZ, 0.011, 9)
          k.rect([dx, -0.057, 0.049], 0.013, 0.002, black, 6, [0, 0, dx * 7])
        }
      })
      cyl([0, 0.265, 0], 0.046, 0.437, 0x555750, 1)
      cyl([0, 0.403, 0], 0.058, 0.103, 0x444840, 1)
      cyl([0, 0.457, 0], 0.116, 0.019, dark, 6)
      for (let i = 0; i < 5; i++)
        at(X, i * 1.257, () => {
          rod([0, 0.157, 0], [0.279, 0.073, 0], 0.024, dark, 1)
          cyl([0.279, 0.047, 0], 0.047, 0.049, black, 6, dirZ)
          cyl([0.279, 0.047, 0], 0.019, 0.055, 0x6a6c61, 1, dirZ, 0.019, 9)
        })
      for (const x of [-0.136, 0.136]) box([x, 0.593, 0.219], [0.023, 0.24, 0.023], steel, 1, [0.119, 0, 0])
      shade([0, 0.002, 0], 0.664, 0.651, 0.264, 0.51, up)
    })
  })
  printer(k)
}
export function serviceLight(studio: Studio, group: T.Group) {
  meterWindows(studio, group)
  const lamp = studio.kit()
  lamp.ball([0, 0, 0], [0.0114, 0.0114, 0.0075], [3.19, 0.417, 0.086], 5, X, 10)
  const pilot = lamp.finish()
  pilot.position.set(recorder[0] + 0.083, STOREY + 1.021, recorder[2] + 0.31 - 0.3295)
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
