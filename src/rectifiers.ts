import { leafFinish } from './enamel'
import { type Kit, X, dirX, dirZ, up, pi, steel, black } from './workshop'
import { type, graphic, fill, line, border, circle, barcode, stain } from './print'
import { bolt, screw, hinge } from './hardware'

const brown = 0x766956,
  seal = 0x1c1f1c,
  carbon = '#2d2b23',
  blank = '#d4c8a7'
const marks = ['DC VOLTS', 'DC AMPS'].map((what, i) =>
  graphic('output-meter-' + i, 154, 154, (g, w, h) => {
    g.beginPath()
    g.arc(77, 77, 76, 0, 2 * pi)
    g.clip()
    fill(g, blank, 0, 0, w, h)
    const enter = g.createRadialGradient(73, 89, 33, 77, 77, 78)
    enter.addColorStop(0, '#87543910')
    enter.addColorStop(0.76, '#69503323')
    enter.addColorStop(1, '#392a1d8c')
    g.fillStyle = enter
    g.fillRect(0, 0, w, h)
    for (let j = 0; j <= 32; j++) {
      const a = (j / 32 - 0.5) * 3.251,
        c = j > 26 ? '#8a3c25' : carbon,
        d = j % 4 === 0 ? 52 : 58
      line(
        g,
        c,
        j % 4 === 0 ? 2.28 : 1.2,
        77 + 64 * Math.sin(a),
        82 - 64 * Math.cos(a),
        77 + d * Math.sin(a),
        82 - d * Math.cos(a)
      )
      if (j % 8 === 0)
        type(
          g,
          String(j * (i ? 2.5 : 2)),
          77 + 43 * Math.sin(a),
          82 - 43 * Math.cos(a),
          12,
          c,
          21,
          'bold monospace'
        )
    }
    type(g, what, 77, 108, 13, carbon, 84, 'bold sans-serif')
    type(g, 'MODEL 46', 77, 123, 6, '#664e39', 58, 'monospace')
    circle(g, carbon, 77, 82, 6)
    stain(g, w, h, 0.16)
  })
)

function meter(k: Kit, unit: number, i: number) {
  const { cyl, shade, ring, rod, print } = k
  const x = i ? 0.131 : -0.131,
    y = 1.628
  k.at([x, y, 0.263], 0, () => {
    shade([0, 0, 0.0008], 0.254, 0.254, 0.029, 0.61, X, 1)
    cyl([0, 0, 0.013], 0.11, 0.03, seal, 27, dirZ, 0.115, 32)
    cyl([0, 0, 0.032], 0.102, 0.015, 0x34332d, 27, dirZ, 0.113, 36)
    ring([0, 0, 0.043], 0.098, 0.009, 0x665e4c, 1, X, 32, 6)
    ring([0, 0, 0.039], 0.093, 0.003, seal, 6, X, 28, 5)
    print(marks[i], [0, 0, 0.0401], 0.179, 0.179)
    // Keep the printed card inside the circular rim.
    const read = i ? [46, 0, 21] : [54, 0, 53]
    const a = (read[unit] / (i ? 80 : 64) - 0.5) * 3.251
    rod(
      [-0.016 * Math.sin(a), -0.006 - 0.016 * Math.cos(a), 0.045],
      [0.074 * Math.sin(a), -0.006 + 0.074 * Math.cos(a), 0.045],
      0.0031,
      0x211d18,
      27,
      0.0014,
      6
    )
    cyl([0, -0.006, 0.045], 0.009, 0.007, brown, 1, dirZ, 0.009, 14)
    k.cover([0, 0, 0.051], 0.092)
  })
}
const plate = graphic('rectifier-manufacturer', 212, 87, (g, w, h) => {
  fill(g, '#352f26', 0, 0, w, h)
  border(g, '#b4a07b', 4, 4, w - 8, h - 8, 1.6)
  type(g, 'PACIFIC  •  ELECTRIC', 106, 22, 17, blank, 181, 'bold serif')
  line(g, blank, 1.4, 11, 35, 201, 35)
  type(g, 'TYPE SR 48     80 A', 106, 49, 13, blank, 183, 'bold monospace')
  type(g, 'RECTIFIER       1968', 106, 67, 12, blank, 184, 'monospace')
  stain(g, w, h, 0.261)
})
const legends = graphic('rectifier-control', 211, 33, (g, w, h) => {
  fill(g, '#232722', 0, 0, w, h)
  for (const [j, label] of ['FLOAT', 'BOOST', 'FUSE'].entries())
    type(g, label, 35 + j * 70, 17, 15, blank, 63)
})
const asset = (unit: number) =>
  graphic('rectifier-inv-' + unit, 93, 39, (g, w, h) => {
    fill(g, '#d7cead', 0, 0, w, h)
    type(g, 'P.A.  •  1995', 46, 7, 9, carbon, 76)
    barcode(g, 6, 14, 72, 11, 127 + unit * 631)
    type(g, '06  PB-0' + (unit + 3), 46, 32, 10, carbon, 81, 'monospace')
  })
// A pressed eyelet lets the wire swivel without tearing the card.
const serviceCard = graphic('pb04-service', 128, 198, (g, w, h) => {
  const red = '#91271b',
    ink = '#33352d',
    ballpen = '#243446'
  fill(g, '#d9be89', 0, 0, w, h)
  fill(g, red, 0, 0, w, 30)
  fill(g, red, 0, 84, w, 6)
  border(g, red, 5, 4, w - 10, h - 10, 2)
  circle(g, '#b5905f', 64, 16, 14)
  circle(g, ink, 64, 16, 6)
  type(g, 'OUT OF', 64, 45, 21, red, 105)
  type(g, 'SERVICE', 64, 68, 23, red, 111)
  type(g, 'UNIT        DATE', 64, 102, 10, ink, 107, 'bold monospace')
  type(g, 'PB04  7/14/98', 64, 119, 15, ballpen, 107, 'pen:1')
  line(g, ink, 1, 10, 129, 118, 129)
  type(g, 'DIODE OPEN', 64, 144, 16, ballpen, 103, 'pen:1')
  line(g, ink, 1, 10, 156, 118, 156)
  type(g, 'DO NOT START', 64, 174, 13, red, 105)
  stain(g, w, h, 0.25)
})
const paint = [0x53665b, 0x687568, 0x52665f]

// Each of the three 48 V supplies has separate line fuses and test
// points. The centre bay is isolated, with both movements at zero.
export function rectifier(k: Kit, j: number) {
  const { box, at, bevel, rect, print, cyl, rod, pipe, shade } = k
  const body = paint[j],
    idle = j === 1
  shade([0, 0.0007, 0.004], 0.867, 0.449, 0.052, 0.311, up)
  box([0, 0.064, -0.003], [0.844, 0.128, 0.39], 0x343933, 7)
  bevel([0, 1.056, 0], [0.887, 1.888, 0.443], 0x38433e, 26, 0.009)
  box([0, 1.087, 0.223], [0.838, 1.736, 0.008], seal, 6)
  bevel([0, 1.087, 0.234], [0.824, 1.727, 0.022], body, leafFinish.rectifier + j, 0.006)
  for (const d of [-1, 1]) {
    box([0, 1.079 + 0.894 * d, 0.222], [0.871, 0.055, 0.013], body, 26)
    for (const x of [-0.411, 0.411]) screw(k, [x, 1.079 + 0.894 * d, 0.229], 0.006, steel)
    box([0, 1.083 + d * 0.814, -0.23], [0.758, 0.05, 0.038], brown, 7)
  }
  for (const y of [0.427, 1.049, 1.794]) hinge(k, [-0.415, y, 0.248], 0.111, 0x55594c, 0.009)
  // A horizontal fold, projecting lips and actual gaps above each louvre.
  for (let y of [0.312, 1.824]) {
    const count = y > 1 ? 2 : 6
    for (let q of [-0.167, 0.167]) {
      for (let n = 0; n < count; n++) {
        const yy = y + n * 0.043
        rect([q, yy, 0.2457], 0.282, 0.028, seal, 6)
        box([q, yy + 0.009, 0.256], [0.294, 0.004, 0.031], body, 26, [0.533, 0, 0])
        box([q, yy + 0.003, 0.268], [0.296, 0.011, 0.005], body, 26)
      }
    }
  }
  bevel([0, 1.544, 0.249], [0.689, 0.456, 0.026], 0x393c36, 7, 0.008)
  box([0, 1.544, 0.262], [0.668, 0.441, 0.002], 0x303634, 26)
  for (const x of [-0.312, 0.312]) for (const y of [1.342, 1.74]) screw(k, [x, y, 0.263], 0.008, brown)
  for (const i of [0, 1]) meter(k, j, i)
  print(legends, [0, 1.353, 0.264], 0.377, 0.053)
  for (const [i, x] of [-0.126, 0, 0.126].entries()) {
    cyl([x, 1.428, 0.27], 0.031, 0.023, seal, 6, dirZ, 0.033, 14)
    cyl([x, 1.428, 0.287], 0.024, 0.016, steel, 1, dirZ, 0.031, 20)
    if (i < 2) {
      const active = i === 0 && !idle
      k.ball(
        [x, 1.428, 0.297],
        [0.021, 0.021, 0.014],
        active ? [0.282, 0.756, 0.213] : i ? 0x722218 : 0x234433,
        active ? 5 : 28,
        X,
        14
      )
    } else {
      cyl([x, 1.428, 0.301], 0.02, 0.022, black, 27, dirZ, 0.022, 16)
      rect([x, 1.428, 0.313], 0.028, 0.003, steel, 1, [0, 0, 0.48])
    }
  }
  at([0, 1.155, 0.249], 0, () => {
    bevel(X, [0.258, 0.109, 0.009], brown, 1, 0.004)
    print(plate, [0, 0, 0.0052], 0.246, 0.099)
    for (const x of [-0.113, 0.113]) screw(k, [x, 0, 0.006], 0.0046, steel)
  })
  if (j === 2) rect([-0.214, 1.181, 0.2458], 0.124, 0.048, 0x90937c, 26, [0, 0, 0.08])
  else print(asset(j), [-0.238, 1.185, 0.246], 0.101, 0.046, [0, 0, j ? -0.042 : 0.139])
  // Flush, pivoting steel latch and key slot.
  at([0.324, 0.946, 0.243], 0, () => {
    bevel([0, 0, 0.007], [0.069, 0.186, 0.028], 0x4e4d44, 1, 0.009)
    bevel([0, 0, 0.021], [0.052, 0.158, 0.009], seal, 6, 0.004)
    bevel([0, 0.016, 0.034], [0.033, 0.116, 0.031], steel, 1, 0.009, [idle ? 0.139 : 0, 0, 0])
    cyl([0, -0.054, 0.029], 0.014, 0.012, 0xa59467, 1, dirZ, 0.014, 13)
    rect([0, -0.054, 0.0356], 0.016, 0.004, black, 6, [0, 0, 0.31])
  })
  if (idle) {
    // The card hangs below the idle unit only. Its shade falls on the
    // enamel door, above the louvres, with the eyelet clear of the latch.
    shade([0.304, 0.777, 0.246], 0.147, 0.219, 0.034, 0.532, [0, 0, -0.184])
    at([0.304, 0.788, 0.309], [-0.062, -0.107, -0.184], () => {
      box([0, 0, -0.0015], [0.124, 0.195, 0.0025], 0xa79069, 0)
      print(serviceCard, [0, 0, 0.00025], 0.124, 0.195)
      k.ring([0, 0.0818, 0.0008], 0.0062, 0.00167, 0x93713e, 14, X, 14, 6)
    })
    k.pipe(
      [
        [0.321, 0.868, 0.307],
        [0.343, 0.907, 0.301],
        [0.346, 0.955, 0.279],
        [0.328, 0.965, 0.261],
        [0.303, 0.947, 0.271],
        [0.308, 0.903, 0.292],
        [0.321, 0.868, 0.307],
      ],
      0.00164,
      0x735b3c,
      7,
      22,
      6
    )
    rod([0.321, 0.868, 0.308], [0.335, 0.89, 0.317], 0.0017, 0x78664c, 7, 0.0014, 6)
  }
  // The coupling centres coincide with the two conduits above the row.
  for (const [x, z, target] of [
    [0.056, -0.062, 0.014],
    [0.217, 0.084, 0.423],
  ]) {
    cyl([x, 2.014, z], 0.058, 0.035, 0x3b3830, 7, X, 0.062, 13)
    cyl([x, 2.044, z], 0.045, 0.062, 0x948d76, 1, X, 0.046, 6)
    const path: [number, number, number][] = [
      [x, 2.031, z],
      [x, 2.274, z],
      [x, 2.416, z + (target - z) * 0.21],
      [x, 2.699, target],
      [x, 2.94, target],
    ]
    pipe(path, 0.029, 0x898977, 1, 17, 11)
    box([x, 2.973, target], [0.189, 0.151, 0.154], 0x515953, 26)
    cyl([x, 2.878, target], 0.042, 0.057, 0x6d6857, 7, X, 0.041, 6)
    cyl([x, 3.04, target], 0.074, 0.201, 0x575548, 7, dirX, 0.074, 16)
    for (const dx of [-0.067, 0.067]) bolt(k, [x + dx, 2.942, target + 0.078], 0.008, brown)
  }
}
