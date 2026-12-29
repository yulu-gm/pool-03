import { type Kit, up, pi, dirX, dirZ, X, ivory, steel, ink, black } from './workshop'
import type { V } from './plan'
import { buttonY, pilotY, instruments } from './starter'
export { instruments, START_PUMP, STOP_PUMP, pumpStarter } from './starter'
import {
  graphic,
  cream,
  type,
  circle,
  line,
  ink as carbon,
  burgundy,
  stain,
  serviceLabel,
  plate,
} from './print'
import { bolt, hinge, screw, hazardSign, electrical } from './hardware'

const ironPaint = 72
const green = 0x384e45,
  oxide = 0x643e2d,
  dull = 0x645338,
  iron = 0x433e36,
  tar = 0x25241f,
  oil = 0x33291e,
  brass = 0x594731
export const faceY = 1.629
export const needleZ = 0.314
export const takeoff: V = [-0.151, 1.243, 0.136]

// The stops match the unpowered needle angles in scenery. At normal
// pressure the pointer reads 100 psi. With V-02 shut it settles at zero.
const scales = [
  { unit: 'PSI', start: -1.936, sweep: 4.208, max: 160, step: 20 },
  { unit: 'A', start: -1.749, sweep: 4.144, max: 60, step: 10 },
  { unit: 'V', start: -2.344, sweep: 4.688, max: 300, step: 50 },
]
const gauges = scales.map(({ unit, start, sweep, max, step }, j) =>
  graphic('dial' + unit, 240, 240, (g, w, h) => {
    circle(g, '#8e7f60', 120, 120, 120)
    const enamel = g.createRadialGradient(109, 102, 24, 120, 120, 116)
    enamel.addColorStop(0, '#e2dac0')
    enamel.addColorStop(0.83, '#e5ddc6')
    enamel.addColorStop(1, '#aba186')
    g.fillStyle = enamel
    g.beginPath()
    g.arc(120, 120, 114, 0, 2 * pi)
    g.fill()
    g.save()
    g.translate(120, 120)
    const polar = (amount: number, radius: number): [number, number] => [
      Math.sin(start + amount * sweep) * radius,
      -Math.cos(start + amount * sweep) * radius,
    ]
    const mark = (amount: number, r0: number, r1: number, color: string, width: number) =>
      line(g, color, width, ...polar(amount, r0), ...polar(amount, r1))
    for (let i = 0; i <= max; i += step / 5) {
      const major = i % step === 0,
        hot = i / max >= 0.8 && j !== 2
      mark(i / max, 105, major ? 88 : 97, hot ? burgundy : carbon, major ? 2.8 : 1.5)
      if (hot) line(g, burgundy, 4, ...polar(i / max - 0.013, 106), ...polar(i / max + 0.013, 106))
      if (major) type(g, String(i), ...polar(i / max, 75), j ? 17 : 15, hot ? burgundy : carbon, 28)
    }
    if (j === 0) {
      // A less prominent second scale, in bar, calibrated to the same sweep.
      for (let b = 0; b <= 11; b += 0.5) {
        const v = (b * 14.50377) / max
        mark(v, 59, b % 2 ? 56 : 52, '#793523', b % 2 ? 1.1 : 1.8)
        if (!(b % 2)) type(g, String(b), ...polar(v, 43), 11, '#793523', 15)
      }
      type(g, 'bar', 0, 25, 13, burgundy)
    } else {
      type(g, 'P – 02', 0, -31, 12, '#49463b', 55)
      mark(j === 1 ? 0.4 : 0.733, 108, 86, burgundy, 3)
    }
    type(g, unit, 0, 46, 20, carbon)
    type(g, 'CL 1.6', 0, 85, 11, '#584831', 52, 'monospace')
    g.restore()
    g.beginPath()
    g.arc(120, 120, 114, 0, 2 * pi)
    g.clip()
    stain(g, w, h, 0.208)
  })
)

export function needle(k: Kit, r = 0.099) {
  k.rod([0, -0.236 * r, 0], [0, 0.898 * r, 0], r * 0.036, 0x922416, 27, r * 0.012, 7)
  k.rod([0, -0.304 * r, 0], [0, -0.098 * r, 0], 0.043 * r, carbonMetal, 1, r * 0.046, 9)
  k.cyl([0, 0, r * 0.023], r * 0.112, r * 0.052, ink, 27, dirZ, 0.123 * r, 16)
  k.cyl([0, 0, r * 0.066], r * 0.065, r * 0.042, 0x705e43, 52, dirZ, 0.065 * r, 12)
  k.rect([0, 0, r * 0.089], r * 0.089, r * 0.018, tar, 6, [0, 0, -0.329])
}
const carbonMetal = 0x363324
function gauge(k: Kit, p: V, which: number, r: number, angle?: number) {
  k.at(p, 0, () => {
    k.cyl([0, 0, -0.026], 1.137 * r, 0.048, ink, 6, dirZ, 1.161 * r, 36)
    k.cyl([0, 0, -0.011], 1.087 * r, 0.023, 0xa09a86, 1, dirZ, 1.133 * r, 38)
    k.cyl([0, 0, -0.002], r, 0.003, 0x594f40, 27, dirZ, r, 40)
    k.print(gauges[which], [0, 0, 0.00096], 2 * r, 2 * r)
    // A deep retaining ring, rubber seal, screwed rim and enamelled hand.
    k.ring([0, 0, 0.001], r * 0.961, 0.046 * r, 0x38332b, 27, X, 36, 6)
    k.ring([0, 0, 0.004], r * 1.045, 0.058 * r, 0xb7ad98, 1, X, 42, 7)
    for (const a of [-1, 1]) screw(k, [a * r * 0.32, -0.53 * r, 0.00167], 0.0037, 0x978b79)
    k.lathe(
      X,
      [
        [1.067 * r, 0.004],
        [1.044 * r, 0.014],
        [1.012 * r, 0.017],
        [0.958 * r, 0.017],
        [0.944 * r, 0.014],
        [0.944 * r, 0.004],
      ],
      0x645949,
      52,
      dirZ,
      38
    )
    k.cover([0, 0, 0.0143], 0.949 * r)
    if (angle !== undefined) k.at([0, 0, 0.004], [0, 0, angle], () => needle(k, r))
  })
}

// Oxide follows gravity below the fasteners. The small and large versions
// share one mask, so the cabinet needs no extra material or draw call.
const oxideRun = graphic('panel-run', 54, 92, (g, w, h) => {
  for (let i = 0; i < 90; i++) {
    const t = i / 90,
      x = 27 + 1.8 * Math.sin(t * 10.4) + 0.91 * Math.cos(t * 4.7),
      d = 1.9 + 10.5 * (1 - t) ** 4 + 1.15 * Math.sin(i * 1.129)
    g.fillStyle = i % 7 ? 'rgba(86,51,29,.71)' : 'rgba(121,82,51,.56)'
    g.fillRect(x - d, 1 + i, d * 2, 1)
    if (i < 49 && i % 5) g.fillRect(x + 15, i + 3, 1.6 + 0.58 * Math.sin(i * 0.7), 1)
  }
  stain(g, w, h, 0.119)
})

export function cabinet(k: Kit) {
  const { at, box, bevel, rect, shell, shade, cyl, pipe, print, text } = k
  k.receive([0, 0.0006, 0], 1.71, 1.19, up, 94, 0.87, 0.56, 0.184)
  k.receive([0, 1, 0.22645], 0.879, 1.843, X, 235, 0.728, 0.239)
  bevel([0, 0.076, 0], [1.039, 0.152, 0.437], iron, 7, 0.014)
  shell(
    [0, 1.051, 0],
    [
      [0.989, 1.859, 0.019, -0.184],
      [1.005, 1.88, 0.016, -0.158],
      [1.005, 1.898, 0.025, 0.15],
      [0.996, 1.887, 0.016, 0.186],
    ],
    0x394b45,
    26
  )
  box([0, 1.036, 0.191], [0.949, 1.853, 0.013], ink, 6)
  shell(
    [0, 1.036, 0.197],
    [
      [0.936, 1.84, 0.014, 0],
      [0.936, 1.84, 0.014, 0.018],
      [0.92, 1.828, 0.011, 0.029],
    ],
    0x6b7266,
    56
  )
  bevel([0, faceY, 0.243], [0.841, 0.344, 0.033], 0x232926, 56, 0.006)
  for (const s of [-1, 1]) {
    for (const a of [-1, 1]) screw(k, [s * 0.397, faceY + a * 0.144, 0.26], 0.009, steel)
    hinge(k, [-0.474, 1.063 + s * 0.702, 0.195], 0.141, 0xa6a390, 0.014)
    cyl([0.43, 1.063 + s * 0.678, 0.233], 0.022, 0.019, steel, 1, dirZ, 0.026, 18)
    rect([0.43, 1.063 + s * 0.678, 0.243], 0.005, 0.022, black, 6, [0, 0, -0.51])
    for (const y of [0.17, 1.905]) screw(k, [s * 0.426, y, 0.227], 0.007, steel)
    at([0.506 * s, 0.622, 0], (s * pi) / 2, () => {
      rect([0, 0.156, -0.003], 0.273, 0.349, ink, 20)
      for (let j = 0; j < 9; j++)
        box([0, 0.039 * j, 0.005], [0.265, 0.029, 0.013], 0x344339, 26, [0.526, 0, 0])
      for (const a of [-1, 1])
        for (const b of [-1, 1]) screw(k, [a * 0.149, 0.156 + 0.173 * b, -0.003], 0.005, iron)
    })
  }
  // Rain lip, captive latch, keyed barrel and a kick plate at floor level.
  bevel([0, 1.998, 0], [1.036, 0.034, 0.423], 0x34443f, 56, 0.007)
  box([0, 1.979, 0.203], [1.029, 0.018, 0.019], 0x23332f, 26)
  box([0, 0.101, 0.22], [1.012, 0.07, 0.017], 0x454b43, 56)
  for (const s of [-1, 1]) {
    bolt(k, [s * 0.427, 0.105, 0.229], 0.013, 0x60513a)
    box([s * 0.488, 0.986, 0.187], [0.013, 1.682, 0.006], 0x2d3933, 7)
  }
  at([0.422, 1.105, 0.227], 0, () => {
    shade([0, -0.021, 0.001], 0.067, 0.29, 0.033, 0.48)
    bevel(X, [0.065, 0.292, 0.023], 0x353b34, 56, 0.007)
    bevel([0, 0, 0.016], [0.057, 0.268, 0.018], 0x5b615a, 52, 0.006)
    for (const s of [-1, 1]) screw(k, [0, s * 0.114, 0.025], 0.0056, iron)
    cyl([0, 0.045, 0.038], 0.023, 0.036, 0x272623, 7, dirZ)
    bevel([0, -0.017, 0.062], [0.034, 0.163, 0.035], 0x33342f, 27, 0.008)
    box([0, 0.033, 0.08], [0.016, 0.03, 0.002], 0x68665a, 7)
    cyl([0, -0.075, 0.08], 0.012, 0.009, 0x807252, 14, dirZ)
    rect([0, -0.075, 0.085], 0.003, 0.014, ink, 6, [0, 0, -0.226])
  })
  print(
    graphic('mcc-selectors', 288, 26, (g, w, h) => {
      for (let i = 0; i < 3; i++) {
        const x = 48 + i * 96
        g.fillStyle = '#252824'
        g.fillRect(x - 36, 3, 72, 20)
        type(g, ['START', 'STOP', 'LOCAL  REM'][i], x, 13, i === 2 ? 11 : 14, cream, 64, 'bold sans-serif')
        line(g, '#8c866b', 0.9, x - 35, 4, x + 35, 4)
      }
    }),
    [0, 0.945, 0.2327],
    0.771,
    0.054
  )
  const names = ['STEAM', 'MOTOR', 'SUPPLY']
  for (const [i, x] of instruments.entries()) {
    shade([x, faceY - 0.012, 0.2606], 0.217, 0.217, 0.061, 0.628, X, 1)
    gauge(k, [x, faceY, needleZ - 0.004], i, 0.099)
    print(plate('meter' + i, names[i], '', carbon, cream, 128, 34), [x, faceY - 0.15, 0.2604], 0.131, 0.03)
    // Compression rings, a dark gasket and the ridges on the pilot lens.
    shade([x, 1.268, 0.2268], 0.122, 0.119, 0.029, 0.44, X, 1)
    cyl([x, pilotY, 0.243], 0.052, 0.036, 0x292925, 6, dirZ, 0.061, 28)
    cyl([x, pilotY, 0.266], 0.049, 0.013, 0x706853, 52, dirZ, 0.052, 24)
    cyl([x, pilotY, 0.276], 0.043, 0.013, 0x21211f, 27, dirZ, 0.046, 30)
    k.ring([x, pilotY, 0.282], 0.038, 0.004, 0x817964, 1, X, 24, 6)
    box([x, 1.189, 0.228], [0.117, 0.041, 0.005], tar, 6)
    print(
      plate('pilot' + i, ['RUN', 'IDLE', 'LINE'][i], '', carbon, cream, 110, 40),
      [x, 1.189, 0.231],
      0.113,
      0.037
    )
    shade([x, 1.063, 0.22665], 0.104, 0.104, 0.048, 0.57, X, 1)
    cyl([x, buttonY, 0.234], 0.054, 0.018, 0x302e25, 7, dirZ, 0.055, 28)
    cyl([x, buttonY, 0.247], 0.048, 0.012, 0x756e5f, 52, dirZ, 0.05, 32)
    cyl([x, buttonY, 0.254], 0.042, 0.013, 0x23241e, 27, dirZ, 0.043, 24)
    for (const r of [0.017, 0.025, 0.032]) {
      const height = 0.279 + 0.019 * Math.sqrt(1 - (r / 0.035) ** 2)
      k.ring([x, pilotY, height], r, 0.00069, 0x8a4822, 27, X, 26, 4)
    }
    // Dirt accumulates below the guard. Two short scrapes expose the
    // primer where the operator brushed the case with a key ring.
    shade([x + 0.007, 1.031, 0.22682], 0.081, 0.027, 0.021, i === 2 ? 0.148 : 0.247, X, 0.8)
    if (i !== 2) {
      const off = i === 0 ? 0.052 : -0.059
      for (const side of [-1, 1])
        rect(
          [x + off + 0.0085 * side, 1.026 + 0.003 * side, 0.22696],
          side < 0 ? 0.018 : 0.008,
          0.00125,
          side < 0 ? 0x514b3e : 0x9e967c,
          26,
          [0, 0, -off * 6]
        )
    }
    // Each legend has a stamped steel bed and a pair of drive pins.
    bevel([x, 0.945, 0.229], [0.219, 0.046, 0.006], 0x5f5d50, 26, 0.002)
    for (const side of [-1, 1]) screw(k, [x + side * 0.101, 0.945, 0.232], 0.0038, 0x897e64)
    if (i === 0) {
      // A shrouded green flush button. The red stop head next to it
      // remains proud of the steel even at the bottom of its stroke.
      k.lathe(
        [x, buttonY, 0.258],
        [
          [0.041, 0],
          [0.041, 0.034],
          [0.039, 0.038],
          [0.036, 0.038],
          [0.035, 0.034],
          [0.035, 0],
        ],
        0x383932,
        27,
        dirZ,
        30
      )
      k.ring([x, buttonY, 0.2956], 0.0375, 0.00134, 0x7a7466, 52, X, 30, 6)
    } else if (i === 1) {
      k.ring([x, buttonY, 0.261], 0.029, 0.0021, 0x504c40, 6, X, 24, 5)
    } else {
      for (const s of [-1, 1])
        box([x + s * 0.039, 1.125, 0.228], [0.003, 0.015, 0.003], ink, 6, [0, 0, -0.653 * s])
      at([x, buttonY, 0.261], [0, 0, 0.653], () => {
        cyl(X, 0.037, 0.037, 0x353632, 27, dirZ, 0.038, 22)
        for (const a of [-1, 1]) box([a * 0.017, 0, 0.023], [0.01, 0.035, 0.017], tar, 27)
        bevel([0, 0, 0.033], [0.028, 0.072, 0.043], 0x252623, 27, 0.006)
        box([0, 0.021, 0.055], [0.006, 0.026, 0.003], 0xd5c8a9, 26)
      })
    }
    cyl([x, 2.031, -0.016], 0.048, 0.079, steel, 7, X, 0.048, 8)
    pipe(
      [
        [x, 2.032, -0.016],
        [x, 2.216, -0.025],
        [x, 2.422, -0.043],
        [x, 2.667, -0.157],
        [x, 2.817, -0.2],
        [x, 3.041, -0.211],
      ],
      0.028,
      0x444a43,
      7,
      16,
      9
    )
  }
  bevel([0, 1.865, 0.229], [0.418, 0.096, 0.007], 0x534f42, 26, 0.002)
  print(
    graphic('platepanel', 246, 74, (g, w, h) => {
      g.fillStyle = '#202725'
      g.fillRect(0, 0, w, h)
      g.strokeStyle = '#b9aa81'
      g.lineWidth = 2
      g.strokeRect(4, 4, w - 8, h - 8)
      type(g, 'P-02   DRAIN RETURN', w / 2, 25, 28, cream, w - 20)
      line(g, '#c1b99d', 1.5, 11, 43, w - 11, 43)
      type(g, 'MOTOR STARTER   /   230 V   3 PH', w / 2, 55, 14, cream, w - 24, 'bold monospace')
      stain(g, w, h, 0.169)
    }),
    [0, 1.865, 0.233],
    0.366,
    0.089
  )
  print(hazardSign(), [-0.289, 0.831, 0.227], 0.149, 0.134, [0, 0, 0.013])
  print(electrical(), [0.262, 0.844, 0.227], 0.192, 0.113)
  text('02', [0, 0.834, 0.23], 0.274, 0.145, 0x282b27, 24)
  print(serviceLabel('M02–4432', 'PLANT  02', '1991'), [0.304, 0.223, 0.227], 0.157, 0.074, [0, 0, -0.043])
  for (const s of [-1, 1]) {
    screw(k, [s * 0.195, 1.868, 0.2325], 0.006, steel)
    for (const y of [0.349, 0.628]) screw(k, [s * 0.366, y, 0.257], 0.006, iron)
  }
  box([0, 0.486, 0.231], [0.721, 0.302, 0.012], 0x313931, 6)
  for (let i = 0; i < 8; i++)
    box([0, 0.371 + i * 0.034, 0.244], [0.712, 0.026, 0.024], 0x4e594d, 26, [0.523, 0, 0])
  for (const s of [-1, 1]) box([s * 0.366, 0.489, 0.243], [0.018, 0.314, 0.026], 0x4d544c, 56)
  // Captive screws and run-off stains at the cabinet edges.
  for (const s of [-1, 1]) {
    shade([s * 0.42, 1.597, 0.2266], 0.031, 0.332, 0.044, 0.231, X, 0.89)
    for (const y of [0.769, 1.012, 1.213])
      if (s < 0 || y < 0.84) screw(k, [s * 0.439, y, 0.227], 0.0058, 0x514b3f)
  }
  for (const [x, y, w, len] of [
    [-0.426, 1.902, 0.034, 0.07],
    [0.426, 1.902, 0.029, 0.031],
    [-0.367, 0.627, 0.031, 0.043],
    [0.195, 1.821, 0.028, 0.017],
    [-0.426, 0.168, 0.021, 0.029],
  ])
    print(oxideRun, [x, y - 0.5 * len, 0.2267], w, len)
  // Gasketed entries, lock nuts and an anchor plate screwed to the soffit.
  box([0, 3.028, -0.211], [0.719, 0.023, 0.197], 0x574f40, 7)
  k.shade([0, 3.039, -0.211], 0.729, 0.204, 0.048, 0.66, dirZ)
  for (const s of [-1, 1])
    for (const d of [-1, 1]) bolt(k, [0.326 * s, 3.016, -0.211 + 0.065 * d], 0.012, 0x5c5343, dirZ)
  for (const x of instruments) {
    for (const [y, r, span, tint, n] of [
      [3.007, 0.064, 0.024, 0x302c23, 20],
      [2.977, 0.05, 0.037, 0x797361, 8],
      [2.948, 0.037, 0.026, 0x453d31, 14],
      [2.005, 0.059, 0.014, 0x262823, 18],
      [2.071, 0.042, 0.017, 0x413c2e, 14],
    ])
      cyl([x, y, y > 2.31 ? -0.211 : -0.016], r, span, tint, 7, X, r, n)
    for (let i = 0; i < 6; i++)
      cyl([x, 2.083 + i * 0.011, -0.016 - i * 0.00057], 0.031, 0.004, 0x252725, 6, X, 0.031, 13)
  }
  // Unistrut arms return to the wall, above the top service run.
  box([0, 2.367, -0.074], [0.631, 0.045, 0.02], iron, 7)
  for (const x of [-0.135, 0.135]) {
    box([x, 2.367, -0.489], [0.031, 0.036, 0.816], 0x423b30, 7)
    box([x, 2.398, -0.901], [0.074, 0.138, 0.02], 0x524639, 7)
    bolt(k, [x, 2.431, -0.89], 0.013, 0x696253)
    bolt(k, [x, 2.367, -0.064], 0.009, 0x695a43)
  }
  for (const x of instruments) {
    cyl([x, 2.367, -0.034], 0.035, 0.041, 0x514c42, 7)
    for (const s of [-1, 1]) bolt(k, [x + 0.046 * s, 2.367, -0.063], 0.007, 0x696253, X, true)
  }
}

// Both armoured feeds follow the same bend. The two last components
// give the offset from the centre line, turning with the tray and the
// floor bend. Coordinates are local to the pump, including the outgoing
// glands at the rear of the MCC (offset +2.48, -.23 in plan).
function motorFeeds(k: Kit) {
  const route = [
    [0.161, 0.617, 0.357, 0.072, 0],
    [0.161, 0.537, 0.375, 0.072, -0.002],
    [0.183, 0.401, 0.442, 0.068, -0.026],
    [0.295, 0.313, 0.468, 0.014, -0.033],
    [0.503, 0.316, 0.473, -0.012, -0.031],
    [0.63, 0.273, 0.389, -0.016, -0.029],
    [0.707, 0.247, 0.333, -0.006, -0.031],
    [0.779, 0.247, 0.318, 0, -0.031],
    [0.84, 0.24, 0.317, 0, -0.031],
    [0.892, 0.219, 0.317, 0, -0.031],
    [0.944, 0.159, 0.31, -0.002, -0.031],
    [0.969, 0.08, 0.302, -0.002, -0.031],
    [1.022, 0.036, 0.287, -0.013, -0.028],
    [1.126, 0.024, 0.229, -0.022, -0.022],
    [1.242, 0.024, 0.076, -0.029, -0.01],
    [1.27, 0.024, -0.13, -0.031, 0],
    [1.277, 0.024, -0.438, -0.031, -0.005],
    [1.378, 0.024, -0.677, -0.021, -0.023],
    [1.569, 0.024, -0.757, -0.004, -0.031],
    [1.839, 0.024, -0.775, 0.001, -0.031],
    [2.031, 0.024, -0.764, 0.007, -0.03],
    [2.167, 0.037, -0.716, 0.021, -0.024],
    [2.234, 0.122, -0.648, 0.032, -0.011],
    [2.242, 0.309, -0.575, 0.045, -0.003],
    [2.242, 0.459, -0.508, 0.049, 0],
    [2.242, 0.48, -0.375, 0.049, 0],
  ]
  for (const s of [-1, 1]) {
    const x = 0.161 + s * 0.072
    k.cyl([x, 0.608, 0.357], 0.036, 0.063, brass, 14, X, 0.039, 8)
    k.cyl([x, 0.578, 0.361], 0.031, 0.014, tar, 6)
    k.cyl([2.242 + 0.049 * s, 0.48, -0.43], 0.037, 0.059, brass, 14, dirZ, 0.041, 8)
    k.pipe(
      route.map(([x, y, z, dx, dz]) => [x + dx * s, y, z + dz * s]),
      0.0225,
      0x242724,
      6,
      114,
      9
    )
  }
  for (let i = 12; i <= 20; i++) {
    const [x, , z] = route[i],
      [u, , v] = route[i + 1]
    k.at([(x + u) / 2, 0.0009, (z + v) / 2], Math.atan2(z - v, u - x), () => {
      k.shade(X, Math.hypot(x - u, z - v) + 0.016, 0.094, 0.033, 0.58, up, 0.28)
    })
  }
  for (const [x, z, y, turn] of [
    [1.273, -0.287, 0, pi / 2],
    [1.813, -0.774, 0, 0],
  ]) {
    k.at([x, y, z], turn, () => {
      k.box([0, 0.048, 0], [0.033, 0.006, 0.116], 0x625a48, 7)
      for (const s of [-1, 1]) {
        k.box([0, 0.026, 0.058 * s], [0.033, 0.05, 0.006], 0x655b49, 7)
        k.box([0, 0.003, 0.074 * s], [0.033, 0.006, 0.037], 0x796952, 7)
        bolt(k, [0, 0.006, 0.077 * s], 0.009, 0x655944, up, true)
      }
    })
  }
}

export function valveWheel(k: Kit, p: V, r: number) {
  const { at, cyl, ring, rod } = k
  const redOxide = r > 0.2 ? 0x763129 : 0x682e25
  at(p, 0, () => {
    // Cast rim and dished spokes. The spokes stop inside the moulded
    // hub rather than intersecting the exposed end of the spindle.
    ring(X, r, 0.074 * r, redOxide, ironPaint, X, 48, 10)
    k.lathe(
      X,
      [
        [0.081 * r, -0.064],
        [0.176 * r, -0.064],
        [0.217 * r, -0.05],
        [0.224 * r, -0.028],
        [0.183 * r, -0.002],
        [0.176 * r, 0.009],
        [0, 0.009],
      ],
      0x72291c,
      ironPaint,
      dirZ,
      18
    )
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * pi) / 5 + (r > 0.18 ? 0.22 : 0.11)
      const pos = (u: number, d: number): V => [r * u * Math.cos(a), r * u * Math.sin(a), d]
      rod(pos(0.18, -0.034), pos(0.982, -0.002), 0.082 * r, redOxide, ironPaint, 0.042 * r, 9)
      rod(
        pos(0.193, -0.031 + 0.071 * r),
        pos(0.929, -0.004 + 0.041 * r),
        0.022 * r,
        0x63271d,
        ironPaint,
        0.013 * r,
        6
      )
      rod(pos(0.893, -0.006), pos(0.979, 0), 0.041 * r, redOxide, ironPaint, 0.082 * r, 8)
    }
    // The relief is knocked off the two common hand positions. These
    // marks turn with the wheel and do not slide through its finish.
    for (const [start, span] of [
      [0.334, 0.233],
      [0.763, 0.061],
      [3.729, 0.166],
      [3.981, 0.064],
    ]) {
      const points: V[] = []
      for (let i = 0; i < 6; i++) {
        const a = start + (span * i) / 5,
          u = r * (1.035 + 0.003 * Math.cos(i * 2.61))
        points.push([u * Math.cos(a), u * Math.sin(a), 0.063 * r])
      }
      k.pipe(points, 0.009 * r, 0x786045, 7, 6, 5)
    }
    cyl([0, 0, 0.011], r * 0.148, 0.006, tar, 7, dirZ, r * 0.152, 16)
    bolt(k, [0, 0, 0.014], r * 0.111, 0x665338)
    // The keyed spindle has a keeper over the retaining nut.
    cyl([0, 0, 0.008], r * 0.172, 0.005, 0x512e20, 7, dirZ, r * 0.17, 22)
    const pin = 0.014 + 0.117 * r
    rod([-0.054 * r, 0, pin], [0.069 * r, 0.017 * r, pin], r * 0.0074, 0x67563d, 7, r * 0.006, 6)
    ring([0.069 * r, 0.016 * r, pin], r * 0.017, 0.0055 * r, 0x6e5941, 7, X, 10, 4)
  })
}

// Opposed flanges with a compressed fibre gasket. Each nut sits in
// a dark counterbore, with two threads left proud of the turned face.
function flange(k: Kit, p: V, r: number, axis: V = X, n = 8) {
  k.at(p, axis, () => {
    k.cyl(X, r * 0.959, 0.018, 0x281f17, 6, X, r * 0.959, 28)
    const cast = r > 0.24 ? 0x483b30 : 0x473a2d
    for (const s of [-1, 1])
      k.at(X, s < 0 ? [pi, 0, 0] : X, () => {
        k.lathe(
          X,
          [
            [r * 0.654, 0.008],
            [r * 0.971, 0.008],
            [r, 0.012],
            [r, 0.038],
            [r * 0.969, 0.045],
            [r * 0.793, 0.045],
            [r * 0.739, 0.056],
            [r * 0.641, 0.056],
          ],
          cast,
          ironPaint,
          X,
          28
        )
        k.cyl([0, 0.0077, 0], r * 0.973, 0.0036, 0x483221, 7, X, r * 0.972, 22)
        k.cyl([0, 0.0442, 0], r * 0.793, 0.0035, oil, 7, X, r * 0.799, 24)
        k.cyl([0, 0.0505, 0], r * 0.773, 0.009, 0x675540, 7, X, r * 0.794, 24)
        for (let i = 0; i < n; i++) {
          const t = ((i + 0.5) * 2 * pi) / n
          const x = 0.876 * r * Math.cos(t),
            z = 0.876 * r * Math.sin(t),
            rad = r * 0.057
          const shade = (i + (s > 0 ? 1 : 0)) % 4
          k.cyl([x, 0.0454, z], rad * 1.49, 0.0028, 0x34281d, 7, X, rad * 1.63, 11)
          k.cyl(
            [x, 0.046 + 0.45 * rad, z],
            rad,
            0.926 * rad,
            [0x645943, 0x77694e, 0x5d574b, 0x736047][shade],
            7,
            [0, i * 0.388, 0],
            rad * 1.067,
            6
          )
          k.cyl([x, 0.046 + 1.068 * rad, z], rad * 0.586, rad * 0.38, 0x3c342a, 7, X, 0.612 * rad, 8)
        }
      })
  })
}

export function shutOff(k: Kit) {
  const { cyl, rod, print, pipe, ring } = k
  // Bolted steam valve, the same nominal bore as the return at its back.
  k.lathe(
    [0, 0, -0.329],
    [
      [0.201, -0.232],
      [0.217, -0.216],
      [0.216, -0.181],
      [0.227, -0.149],
      [0.237, -0.087],
      [0.241, 0],
      [0.237, 0.087],
      [0.227, 0.149],
      [0.216, 0.181],
      [0.217, 0.216],
      [0.201, 0.232],
    ],
    0x385443,
    ironPaint,
    dirX,
    32
  )
  for (const s of [-1, 1]) {
    flange(k, [s * 0.269, 0, -0.329], 0.274, dirX)
    cyl([s * 0.21, 0, -0.329], 0.219, 0.016, 0x293830, ironPaint, dirX, 0.22, 25)
    rod([s * 0.19, 0.063, -0.212], [s * 0.108, 0.099, -0.098], 0.019, green, ironPaint, 0.027, 8)
    rod([s * 0.19, -0.063, -0.212], [s * 0.108, -0.099, -0.098], 0.019, green, ironPaint, 0.027, 8)
  }
  k.lathe(
    X,
    [
      [0.213, -0.241],
      [0.191, -0.199],
      [0.152, -0.146],
      [0.141, -0.128],
      [0.142, -0.098],
    ],
    0x324e40,
    ironPaint,
    dirZ,
    28
  )
  flange(k, [0, 0, -0.061], 0.16, dirZ)
  cyl([0, 0, 0.005], 0.071, 0.034, 0x40392e, 7, dirZ, 0.104, 24)
  cyl([0, 0, 0.025], 0.053, 0.031, brass, 14, dirZ, 0.059, 8)
  cyl([0, 0, 0.072], 0.023, 0.105, 0x695a45, 1, dirZ, 0.026, 18)
  for (let i = 0; i < 6; i++) ring([0, 0, 0.045 + i * 0.007], 0.024, 0.0028, 0x382915, 7, X, 16, 4)

  for (const s of [-1, 1]) rod([s * 0.089, 0.222, -0.324], [s * 0.089, 0.409, -0.324], 0.013, dull, 7)
  k.bevel([0, 0.41, -0.311], [0.452, 0.161, 0.029], black, 26, 0.005)
  print(
    plate('02valve', 'V–02', 'STEAM    /    SHUT–OFF', carbon, cream, 232, 92),
    [0, 0.41, -0.296],
    0.426,
    0.145
  )
  for (const s of [-1, 1]) screw(k, [s * 0.192, 0.418, -0.295], 0.007)
  // Small bleed outlet. Its tip and the particle emitter share a datum.
  pipe(
    [
      [-0.34, 0, -0.335],
      [-0.351, 0.015, -0.152],
      [-0.356, 0.071, -0.09],
      [-0.357, 0.07, 0.045],
    ],
    0.026,
    0x503d25,
    14,
    14,
    13
  )
  cyl([-0.351, 0.014, -0.132], 0.043, 0.039, iron, 7, dirZ, 0.049, 8)
  cyl([-0.357, 0.07, 0.012], 0.041, 0.055, 0x604325, 14, dirZ, 0.04, 6)
  cyl([-0.357, 0.07, 0.052], 0.031, 0.032, 0x443826, 7, dirZ, 0.034, 16)
  cyl([-0.357, 0.07, 0.068], 0.018, 0.005, ink, 6, dirZ)
}
export function feedGauge(k: Kit, variant = 0) {
  const x = 0.071
  k.at([x, 0, 0.244], 0, () => {
    // The drain leaves at six o'clock, with a threaded coupling at
    // either end. The instrument branch leaves the bonnet vertically.
    k.pipe(
      [
        [0, 0.443, -0.06],
        [0, 0.517, -0.016],
        [0, 0.593, 0.063],
        [0, 0.716, 0.088],
        [0, 0.933, 0.088],
        [0, 1.035, 0.071],
        [0, 1.124, 0.043],
      ],
      0.034,
      oxide,
      ironPaint,
      20,
      12
    )
    for (const [y, z] of [
      [0.562, 0.036],
      [1.057, 0.065],
    ])
      k.cyl([0, y, z], 0.046, 0.057, 0x624731, 7, [y < 1 ? 0.63 : -0.26, 0, 0], 0.047, 8)
    k.lathe(
      [0, 1.255, 0],
      [
        [0.14, -0.207],
        [0.151, -0.199],
        [0.157, -0.145],
        [0.172, -0.109],
        [0.179, -0.062],
        [0.179, 0.057],
        [0.165, 0.125],
        [0.15, 0.155],
        [0.15, 0.196],
        [0.139, 0.207],
      ],
      oxide,
      ironPaint,
      dirX,
      24
    )
    for (const s of [-1, 1]) {
      k.cyl([s * 0.193, 1.255, 0], 0.154, 0.024, 0x452c20, 7, dirX, 0.154, 20)
      k.cyl([s * 0.178, 1.255, 0], 0.157, 0.008, 0x6d5540, 7, dirX, 0.157, 22)
    }
    k.cyl([0, 1.416, 0.055], 0.045, 0.065, iron, ironPaint, X, 0.067, 10)
    k.cyl([0, 1.506, 0.055], 0.021, 0.184, dull, 7)
    for (const y of [1.453, 1.543]) k.cyl([0, y, 0.055], 0.037, 0.032, brass, 14, X, 0.039, 6)
    k.cyl([0, 1.667, 0.06], 0.105, 0.118, 0x262923, 27, dirZ, 0.105, 28)
    gauge(k, [0, 1.667, 0.158], 0, 0.09, -0.376 + 0.137 * Math.sin(variant * 1.33))
    k.cyl([0, 1.247, 0.176], 0.071, 0.087, 0x572f20, ironPaint, dirZ, 0.105, 22)
    k.cyl([0, 1.247, 0.199], 0.089, 0.024, tar, 7, dirZ, 0.09, 18)
    k.cyl([0, 1.247, 0.217], 0.084, 0.018, iron, 7, dirZ, 0.087, 16)
    k.cyl([0, 1.247, 0.24], 0.041, 0.047, brass, 14, dirZ, 0.049, 8)
    k.cyl([0, 1.247, 0.271], 0.017, 0.06, 0x786747, 1, dirZ)
    for (const s of [-1, 1]) bolt(k, [s * 0.066, 1.247, 0.226], 0.011, 0x75634b)
    k.at([0, 1.247, 0.316], [0, 0, 0.528 * Math.sin(variant)], () => valveWheel(k, X, 0.152))
  })
}

// Close-coupled centrifugal pump. The left inlet and riser actually enter
// the two mains behind it. A ventilated cowl covers the motor fan.
export function circulation(k: Kit) {
  const { box, bevel, at, cyl, rod, lathe, pipe, ring, print, receive } = k
  const cast = 0x3a524a,
    patina = 0x354a40
  receive([0, 0.00037, 0], 2.834, 1.993, up, 91, 0.927, 0.713, 0.17)
  receive([0, 0.1577, 0], 1.791, 1.061, up, 154, 0.842, 0.498)
  bevel([0, 0.078, 0], [1.814, 0.158, 1.084], 0x605f53, 56, 0.023)
  for (const s of [-1, 1]) {
    box([0, 0.18, 0.314 * s], [1.581, 0.059, 0.102], 0x34332c, 7)
    box([0, 0.215, 0.314 * s], [1.579, 0.012, 0.143], 0x514738, 7)
    for (const d of [-1, 1]) bolt(k, [d * 0.796, 0.156, 0.449 * s], 0.024, 0x665645, up)
    for (const x of [-0.547, -0.039, 0.471]) {
      const a = x < -0.1
      bevel([x, 0.245, 0.282 * s], [a ? 0.273 : 0.182, 0.051, 0.184], a ? oxide : patina, ironPaint, 0.009)
      box([x, 0.342, 0.224 * s], [0.108, 0.179, 0.085], a ? oxide : green, ironPaint, [-s * 0.405, 0, 0])
      for (const t of [-1, 1]) bolt(k, [x + t * 0.061, 0.269, s * 0.336], 0.016, 0x64523e, up)
    }
  }
  // Fluted cast iron housing, machined front lip, witness line under
  // the casing flange. A flared inlet neck blends into the volute.
  lathe(
    [-0.504, 0.638, 0],
    [
      [0.128, -0.136],
      [0.315, -0.129],
      [0.359, -0.076],
      [0.371, -0.034],
      [0.369, 0.025],
      [0.344, 0.103],
      [0.274, 0.161],
      [0.176, 0.192],
      [0.127, 0.212],
      [0.1, 0.231],
      [0, 0.231],
    ],
    oxide,
    ironPaint,
    dirX,
    40
  )
  for (const [x, r, w, t] of [
    [-0.455, 0.372, 0.029, 0x513326],
    [-0.434, 0.375, 0.013, tar],
    [-0.39, 0.377, 0.073, 0x623b2b],
    [-0.344, 0.321, 0.025, 0x4c3529],
    [-0.257, 0.164, 0.188, 0x28372f],
  ])
    cyl([x, 0.638, 0], r, w, t, t === tar ? 6 : ironPaint, dirX, r, 40)
  for (let i = 0; i < 12; i++) {
    const a = (i * pi) / 6,
      s = Math.sin(a),
      c = Math.cos(a)
    bolt(k, [-0.353, 0.638 + 0.343 * s, 0.343 * c], 0.016, 0x756649, [0, pi / 2, 0])
    if (i === 3) continue
    rod(
      [-0.702, 0.638 + 0.144 * s, 0.144 * c],
      [-0.585, 0.638 + 0.338 * s, 0.338 * c],
      0.024,
      oxide,
      ironPaint,
      0.017,
      8
    )
    rod(
      [-0.585, 0.638 + 0.338 * s, 0.338 * c],
      [-0.459, 0.638 + 0.366 * s, 0.366 * c],
      0.017,
      oxide,
      ironPaint,
      0.009,
      8
    )
  }

  // Once around the spiral case, then out through the check valve.
  pipe(
    [
      [-0.535, 0.602, -0.29],
      [-0.543, 0.556, -0.283],
      [-0.548, 0.424, -0.192],
      [-0.554, 0.356, 0.01],
      [-0.555, 0.427, 0.196],
      [-0.543, 0.614, 0.28],
      [-0.531, 0.832, 0.196],
      [-0.535, 1.047, 0.036],
      [-0.536, 1.172, 0.026],
    ],
    0.096,
    oxide,
    ironPaint,
    29,
    17
  )
  pipe(
    [
      [-0.554, 0.64, 0],
      [-0.724, 0.64, 0],
      [-0.839, 0.619, -0.044],
      [-0.882, 0.582, -0.208],
      [-0.88, 0.492, -0.494],
      [-0.876, 0.446, -0.697],
      [-0.876, 0.446, -0.946],
    ],
    0.101,
    0x504637,
    ironPaint,
    24,
    16
  )
  flange(k, [-0.741, 0.64, 0], 0.154, dirX, 6)
  flange(k, [-0.879, 0.501, -0.475], 0.14, [pi / 2 - 0.232, 0, 0], 6)
  pipe(
    [
      [-0.536, 1.143, 0.026],
      [-0.536, 1.382, 0.026],
      [-0.536, 1.651, 0.014],
      [-0.536, 1.804, -0.048],
      [-0.536, 1.87, -0.221],
      [-0.536, 1.87, -0.613],
      [-0.536, 1.87, -0.95],
    ],
    0.094,
    0x51594e,
    ironPaint,
    26,
    20
  )
  for (const y of [1.127, 1.526]) flange(k, [-0.536, y, 0.026], 0.139, X, 6)
  // Both branches reduce into the return mains. The saddle casting
  // overlaps the blind end of the branch, including its far edge. Leave
  // a dark caulking joint behind the rolled bead on each socket.
  for (const [x, y, z, bore, branch, paint] of [
    [-0.876, 0.446, -0.959, 0.077, 0.101, 0x6d5640],
    [-0.536, 1.872, -0.947, 0.089, 0.094, 0x656650],
  ])
    at([x, y, z], 0, () => {
      const r = branch + 0.018
      // Extrude a single bore with two shoulders.
      const shoulder: [number, number][] = [
        [r, 0.108],
        [r - 0.002, 0.117],
        [bore + 0.014, 0.14],
        [bore + 0.013, 0.156],
        [bore + 0.017, 0.159],
        [bore + 0.017, 0.176],
        [bore + 0.012, 0.181],
        [bore - 0.002, 0.181],
      ]
      lathe(
        X,
        [...shoulder.map(([a, b]): [number, number] => [a, -b]).reverse(), ...shoulder],
        paint,
        ironPaint,
        dirX,
        28
      )
      for (const s of [-1, 1]) {
        ring([0.183 * s, 0, 0], bore + 0.004, 0.005, 0x3a2c22, 7, [0, pi * 0.5, 0], 24, 5)
      }
      lathe(
        X,
        [
          [r - 0.007, 0.026],
          [r - 0.007, 0.101],
          [branch + 0.009, 0.131],
          [branch + 0.01, 0.158],
          [branch + 0.016, 0.164],
          [branch + 0.017, 0.187],
          [branch + 0.011, 0.193],
          [branch - 0.003, 0.193],
        ],
        paint,
        ironPaint,
        dirZ,
        28
      )
      ring([0, 0, 0.195], branch + 0.002, 0.005, 0x322720, 7, X, 28, 6)
      ring([0, 0, 0.144], branch + 0.009, 0.003, 0x66523b, ironPaint, X, 24, 5)
    })
  // The cast stop valve has a stepped body and a gland follower. The
  // split in the casting runs through the centre of the stem boss.
  at([-0.536, 1.324, 0.026], 0, () => {
    lathe(
      X,
      [
        [0.091, -0.166],
        [0.112, -0.148],
        [0.11, -0.127],
        [0.116, -0.108],
        [0.139, -0.074],
        [0.145, -0.043],
        [0.145, 0.041],
        [0.14, 0.068],
        [0.111, 0.123],
        [0.109, 0.149],
        [0.097, 0.17],
      ],
      oxide,
      ironPaint,
      X,
      26
    )
    cyl(X, 0.147, 0.013, 0x542c1f, ironPaint, X, 0.149, 26)
    for (const s of [-1, 1]) {
      cyl([0, 0.137 * s, 0], 0.113, 0.016, 0x403327, 7, X, 0.115, 26)
      rod([s * 0.08, -0.096, 0.016], [s * 0.082, 0.096, 0.016], 0.016, oxide, ironPaint, 0.014, 8)
    }
    // Removable side cover and recessed stamped rating. Dirt collects
    // around its six studs, especially on the underside of the split.
    at(X, -pi / 2, () => {
      cyl([0, 0, 0.115], 0.097, 0.075, oxide, ironPaint, dirZ, 0.112, 22)
      cyl([0, 0, 0.148], 0.102, 0.011, tar, 6, dirZ, 0.102, 23)
      lathe(
        X,
        [
          [0.098, 0.153],
          [0.101, 0.155],
          [0.101, 0.168],
          [0.098, 0.171],
          [0.068, 0.171],
          [0.061, 0.177],
          [0, 0.177],
        ],
        0x533127,
        ironPaint,
        dirZ,
        26
      )
      for (let i = 0; i < 6; i++) {
        const t = (pi * (i + 0.5)) / 3
        bolt(k, [0.083 * Math.cos(t), 0.083 * Math.sin(t), 0.171], 0.011, 0x574937)
      }
      bevel([0, 0, 0.178], [0.101, 0.067, 0.008], 0x28231b, 7, 0.003)
      print(
        plate('ironRating', 'DN  150', 'CL  150    /    86', '#453b2e', '#a69164', 152, 85),
        [0, 0, 0.1824],
        0.097,
        0.063
      )
      for (const s of [-1, 1]) screw(k, [s * 0.044, 0.001, 0.1826], 0.0035, 0x524332)
    })
    // Stepped boss, gland, hex packing nut and spindle.
    lathe(
      X,
      [
        [0.106, 0.073],
        [0.092, 0.104],
        [0.061, 0.137],
        [0.07, 0.142],
        [0.072, 0.161],
        [0.067, 0.166],
        [0, 0.166],
      ],
      0x563823,
      ironPaint,
      dirZ,
      20
    )
    cyl([0, 0, 0.168], 0.069, 0.009, tar, 7, dirZ, 0.069, 20)
    cyl([0, 0, 0.181], 0.067, 0.02, 0x594a37, 7, dirZ, 0.069, 18)
    for (const s of [-1, 1]) bolt(k, [0.054 * s, 0, 0.191], 0.009, 0x675437)
    cyl([0, 0, 0.198], 0.037, 0.032, brass, 14, dirZ, 0.041, 8)
    cyl([0, 0, 0.237], 0.018, 0.076, dull, 1, dirZ)
    for (let i = 0; i < 4; i++) cyl([0, 0, 0.215 + i * 0.006], 0.02, 0.003, oil, 7, dirZ, 0.02, 12)
    valveWheel(k, [0, 0, 0.299], 0.157)
  })

  for (let j = 0; j < 2; j++) cyl([-0.536, 1.87, -0.39 - 0.045 * j], 0.099, 0.026, ivory, 0, dirZ, 0.099, 24)
  // Cast motor end bells, axial cooling fins, separate perforated guard.
  cyl([0.193, 0.638, 0], 0.308, 0.796, green, ironPaint, dirX, 0.308, 36)
  for (let j = 0; j < 32; j++) {
    const a = (j * pi) / 16
    box([0.188, 0.638 + 0.329 * Math.sin(a), 0.329 * Math.cos(a)], [0.632, 0.012, 0.059], cast, ironPaint, [
      -a,
      0,
      0,
    ])
  }
  for (const x of [-0.148, 0.534]) cyl([x, 0.638, 0], 0.33, 0.062, green, ironPaint, dirX, 0.33, 38)
  for (const x of [-0.192, 0.577]) cyl([x, 0.638, 0], 0.275, 0.036, 0x363e37, ironPaint, dirX, 0.295, 36)
  lathe(
    [0.617, 0.638, 0],
    [
      [0.254, -0.046],
      [0.326, -0.024],
      [0.332, -0.017],
      [0.333, 0.006],
      [0.319, 0.019],
      [0.295, 0.124],
      [0.266, 0.148],
      [0, 0.149],
    ],
    patina,
    ironPaint,
    [0, 0, -pi / 2],
    40
  )
  at([0.767, 0.638, 0], pi / 2, () => {
    cyl(X, 0.252, 0.008, 0x151612, 6, dirZ, 0.249, 32)
    for (let j = 0; j < 6; j++) {
      const t = ((j + 0.5) * pi) / 3
      screw(k, [0.256 * Math.cos(t), 0.256 * Math.sin(t), -0.0008], 0.0064, 0x433b2a)
    }
    for (let j = 1; j <= 8; j++) ring([0, 0, 0.011], 0.03 * j, 0.0051, 0x485b50, 1, X, 32, 5)
    for (let j = 0; j < 5; j++) {
      const a = (j * pi) / 5
      rod(
        [-0.245 * Math.cos(a), -0.245 * Math.sin(a), 0.018],
        [0.245 * Math.cos(a), 0.245 * Math.sin(a), 0.018],
        0.006,
        0x43463a,
        7,
        0.006,
        6
      )
    }
    cyl([0, 0, 0.019], 0.054, 0.01, 0x344d42, 26, dirZ, 0.054, 20)
    for (const s of [-1, 1]) screw(k, [s * 0.035, 0, 0.025], 0.006)
  })
  // Tie rods run in the gaps between the fins. Cast lugs at both
  // ends transfer the clamping load to the end bells.
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      const y = 0.638 + s * 0.216,
        z = t * 0.263
      rod([-0.15, y, z], [0.534, y, z], 0.011, 0x484338, 7)
      for (const d of [-1, 1]) {
        const x = d < 0 ? -0.148 : 0.534
        cyl([x, y, z], 0.032, 0.052, patina, ironPaint, dirX, 0.032, 14)
        bolt(k, [x + d * 0.026, y, z], 0.018, 0x544a35, [0, (d * pi) / 2, 0])
      }
    }
  }
  bevel([0.165, 0.739, 0.335], [0.31, 0.219, 0.156], 0x304133, ironPaint, 0.013)
  bevel([0.165, 0.74, 0.424], [0.324, 0.218, 0.039], 0x416152, 56, 0.007)
  for (const x of [0.029, 0.302]) for (const y of [0.653, 0.829]) screw(k, [x, y, 0.444], 0.008, steel)
  print(
    serviceLabel('M–02–9813', '3 PH    11 kW', '1986'),
    [0.141, 0.742, 0.444],
    0.194,
    0.088,
    [0, 0, -0.02]
  )
  print(hazardSign(), [0.27, 0.741, 0.444], 0.051, 0.047)
  // Flush joints in the end bells and a bolted terminal cover.
  for (const x of [-0.116, 0.495, 0.565, 0.61])
    cyl([x, 0.638, 0], x < 0.54 ? 0.323 : 0.302, 0.012, 0x272922, 6, dirX, x < 0.54 ? 0.323 : 0.302, 36)
  box([0.165, 0.739, 0.404], [0.32, 0.213, 0.012], tar, 6)
  for (const x of [0.089, 0.233]) {
    cyl([x, 0.635, 0.357], 0.043, 0.019, 0x282b26, 6, X, 0.044, 12)
    cyl([x, 0.561, 0.367], 0.027, 0.037, 0x363733, 6, X, 0.028, 12)
  }
  // Riveted motor data plate on a small bridge across the cooling fins.
  at([0.414, 0.653, 0.354], 0, () => {
    bevel(X, [0.169, 0.092, 0.018], 0x26271f, 7, 0.006)
    print(
      graphic('motor-data', 208, 104, (g, w, h) => {
        g.fillStyle = '#39352c'
        g.fillRect(0, 0, w, h)
        const oxide = '#bcac84'
        type(g, 'INDUCTION   MOTOR', 104, 16, 17, oxide, 178)
        for (const y of [30, 62, 94]) line(g, oxide, 1.8, 9, y, 199, y)
        line(g, oxide, 1.8, 105, 30, 105, 94)
        for (const [i, t] of ['230 / 460 V', '60 Hz', '11 kW', '1750 RPM'].entries())
          type(g, t, 56 + (i % 2) * 98, 47 + Math.floor(i / 2) * 32, 14, oxide, 86, 'bold monospace')
        stain(g, w, h, 0.18)
      }),
      [0, 0, 0.0094],
      0.16,
      0.082
    )
    for (const x of [-0.079, 0.079]) screw(k, [x, 0.002, 0.0098], 0.004, 0x75644e)
  })
  motorFeeds(k)

  // Impulse line up to the local pressure gauge.
  pipe(
    [
      [-0.536, 1.032, 0.061],
      [-0.314, 0.991, 0.039],
      [-0.167, 1.023, 0.039],
      [-0.151, 1.149, 0.039],
    ],
    0.014,
    0x785734,
    14,
    16,
    9
  )
  for (const x of [-0.426, -0.394]) cyl([x, 1.002, 0.051], 0.025, 0.027, brass, 14, dirX, 0.026, 8)
  cyl([-0.151, 1.134, 0.039], 0.023, 0.06, steel, 7, X, 0.023, 6)
  cyl([-0.151, 1.243, 0.039], 0.093, 0.113, 0x262722, 27, dirZ, 0.093, 23)
  gauge(k, takeoff, 0, 0.08)
}
