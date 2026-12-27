import { type Kit, up, pi, dirX, dirZ, X, ivory, steel, red, ink, black } from './workshop'
import type { V } from './plan'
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

const green = 0x44675b,
  oxide = 0x7a4931,
  dull = 0x736047,
  iron = 0x514f43
export const instruments = [-0.257, 0, 0.257]
export const faceY = 1.629
export const needleZ = 0.314
const units = ['bar', 'A', 'V'],
  spans = [10, 60, 300]
const gauges = units.map((unit, j) =>
  graphic('dial' + unit, 240, 240, (g, w, h) => {
    circle(g, '#b7a98b', 120, 120, 120)
    circle(g, '#ede6d3', 120, 120, 114)
    g.save()
    g.translate(120, 120)
    for (let i = 0; i <= 50; i++) {
      const a = (i / 50 - 0.5) * 4.689
      const major = i % 5 === 0,
        redZone = i >= 41
      g.save()
      g.rotate(a)
      line(g, redZone ? burgundy : carbon, major ? 3 : 1.75, 0, -104, 0, major ? -86 : -95)
      if (redZone) line(g, burgundy, 5, -5, -107, 5, -107)
      g.restore()
      if (major)
        type(
          g,
          String((spans[j] * i) / 50),
          Math.sin(a) * 72,
          -Math.cos(a) * 72,
          16,
          redZone ? burgundy : carbon,
          29
        )
    }
    type(g, unit, 0, 40, 22, carbon, 69)
    type(g, 'P–02', 0, -31, 12, '#5e5a4e', 56, 'bold monospace')
    type(g, 'CL 1.6', 0, 89, 11, carbon, 55, 'monospace')
    line(g, '#ffffff', 4, -81, -47, -58, -76)
    g.restore()
    stain(g, w, h, 0.137)
  })
)
export function needle(k: Kit, r = 0.099) {
  k.rod([0, -0.236 * r, 0], [0, 0.898 * r, 0], r * 0.036, 0x922416, 27, r * 0.012, 7)
  k.rod([0, -0.304 * r, 0], [0, -0.098 * r, 0], 0.043 * r, carbonMetal, 1, r * 0.046, 9)
  k.cyl([0, 0, r * 0.023], r * 0.112, r * 0.052, ink, 27, dirZ, 0.123 * r, 16)
  k.cyl([0, 0, r * 0.066], r * 0.065, r * 0.042, steel, 1, dirZ, 0.065 * r, 12)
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
      0x726653,
      1,
      dirZ,
      38
    )
    k.cover([0, 0, 0.0143], 0.949 * r)
    if (angle !== undefined) k.at([0, 0, 0.004], [0, 0, angle], () => needle(k, r))
  })
}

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
    0x3e5650,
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
    0x869081,
    26
  )
  bevel([0, faceY, 0.243], [0.841, 0.344, 0.033], 0x303432, 27, 0.006)
  for (const s of [-1, 1]) {
    for (const a of [-1, 1]) screw(k, [s * 0.397, faceY + a * 0.144, 0.26], 0.009, steel)
    hinge(k, [-0.474, 1.063 + s * 0.702, 0.195], 0.141, 0xa6a390, 0.014)
    cyl([0.43, 1.063 + s * 0.678, 0.233], 0.022, 0.019, steel, 1, dirZ, 0.026, 18)
    rect([0.43, 1.063 + s * 0.678, 0.243], 0.005, 0.022, black, 6, [0, 0, -0.51])
    for (const y of [0.17, 1.905]) screw(k, [s * 0.426, y, 0.227], 0.007, steel)
    at([0.506 * s, 0.622, 0], (s * pi) / 2, () => {
      for (let j = 0; j < 9; j++) box([0, 0.039 * j, 0], [0.255, 0.022, 0.011], 0x2f3b36, 7, [0.326, 0, 0])
    })
  }
  const names = ['STEAM', 'MOTOR', 'SUPPLY']
  for (const [i, x] of instruments.entries()) {
    shade([x, faceY - 0.012, 0.2606], 0.217, 0.217, 0.061, 0.628, X, 1)
    gauge(k, [x, faceY, needleZ - 0.004], i, 0.099)
    print(plate('meter' + i, names[i], '', carbon, cream, 128, 34), [x, faceY - 0.15, 0.2604], 0.131, 0.03)
    cyl([x, 1.283, 0.248], 0.056, 0.037, 0x20211e, 6, dirZ, 0.061, 24)
    cyl([x, 1.283, 0.274], 0.048, 0.021, steel, 1, dirZ, 0.05, 28)
    cyl([x, 1.283, 0.288], 0.039, 0.012, 0x372619, 27, dirZ, 0.044, 27)
    const color: V = i === 1 ? [1.761, 0.198, 0.033] : [0.046, 0.987, 0.363]
    k.ball([x, 1.283, 0.293], [0.033, 0.033, 0.022], color, i === 2 ? 5 : i === 0 ? 43 : 44, X, 20)
    print(
      plate('pilot' + i, ['FLOW', 'IDLE', 'LINE'][i], '', carbon, cream, 110, 40),
      [x, 1.19, 0.2267],
      0.113,
      0.037
    )
    cyl([x, 1.08, 0.239], 0.041, 0.029, black, 6, dirZ, 0.046, 20)
    cyl([x, 1.08, 0.266], 0.032, 0.03, i === 1 ? red : 0x52544a, 27, dirZ, 0.035, 24)
    if (i !== 1) box([x, 1.08, 0.286], [0.012, 0.048, 0.015], steel, 1, [0, 0, 0.67 - i * 0.514])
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
  print(
    plate('panel', 'PUMP  CONTROL', 'PLANT   02  /  MCC', carbon, cream, 246, 74),
    [0, 1.865, 0.227],
    0.308,
    0.089
  )
  print(hazardSign(), [-0.289, 0.831, 0.227], 0.149, 0.134, [0, 0, 0.013])
  print(electrical(), [0.262, 0.844, 0.227], 0.192, 0.113)
  text('02', [0, 0.834, 0.23], 0.274, 0.145, 0x282b27, 24)
  print(serviceLabel('M02–4432', 'PLANT  02', '1991'), [0.304, 0.223, 0.227], 0.157, 0.074, [0, 0, -0.043])
  box([0, 0.486, 0.231], [0.721, 0.302, 0.012], 0x313931, 6)
  for (let i = 0; i < 8; i++)
    box([0, 0.371 + i * 0.034, 0.244], [0.712, 0.026, 0.024], 0x676e61, 26, [0.523, 0, 0])
  for (const s of [-1, 1]) box([s * 0.366, 0.489, 0.243], [0.018, 0.314, 0.026], 0x5f6357, 26)
  // Armoured feed turns into the parallel service duct above the curb.
  for (const x of [-0.287, -0.189])
    pipe(
      [
        [x, 0.485, -0.126],
        [x, 0.456, -0.278],
        [x, 0.328, -0.45],
        [x, 0.118, -0.516],
        [x - 0.364, 0.097, -0.516],
        [-1.16, 0.068, x < -0.23 ? -0.554 : -0.598],
      ],
      0.024,
      black,
      6,
      19,
      8
    )
}

export function valveWheel(k: Kit, p: V, r: number) {
  const { at, cyl, ring, rod } = k
  at(p, 0, () => {
    ring(X, r, 0.077 * r, 0xac2f1c, 26, X, 42, 9)
    cyl([0, 0, -0.026], 0.204 * r, 0.078, 0x812819, 7, dirZ, 0.189 * r, 20)
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * pi) / 5
      const v = [Math.cos(a), Math.sin(a)]
      rod(
        [0.146 * r * v[0], 0.146 * r * v[1], -0.033],
        [r * v[0], r * v[1], 0],
        0.079 * r,
        0x99361e,
        26,
        0.041 * r,
        9
      )
      cyl([0.948 * r * v[0], 0.948 * r * v[1], 0], 0.083 * r, 0.088 * r, 0x8e2715, 26, dirZ, 0.094 * r, 9)
    }
    bolt(k, [0, 0, 0.015], r * 0.126, 0xc2ac74)
  })
}
function flange(k: Kit, p: V, r: number, axis: V = X, n = 8) {
  k.at(p, axis, () => {
    k.cyl(X, r * 0.98, 0.017, 0x33261a, 6, X, r * 0.98, 28)
    for (const s of [-1, 1]) {
      k.cyl([0, s * 0.026, 0], r, 0.038, 0x846752, 7, X, r, 28)
      k.cyl([0, s * 0.047, 0], r * 0.755, 0.016, 0x605b4f, 7, X, r * 0.796, 28)
    }
    for (let i = 0; i < n; i++) {
      const x = 0.88 * r * Math.cos((2 * pi * i) / n),
        z = 0.88 * r * Math.sin((2 * pi * i) / n),
        rad = r * 0.065
      k.cyl([x, 0, z], rad * 0.654, 0.11, 0x8c7b64, 1, X, rad * 0.654, 6)
      for (const s of [-1, 1]) k.cyl([x, 0.05 * s, z], rad, 0.023, 0xa29576, 7, X, rad, 6)
    }
  })
}

export function shutOff(k: Kit) {
  const { cyl, rod, ball, print, pipe, ring } = k
  ball([0, 0, -0.329], [0.269, 0.253, 0.272], 0x406552, 7, X, 27)
  for (const x of [-0.269, 0.269]) flange(k, [x, 0, -0.329], 0.274, dirX)
  cyl([0, 0, -0.157], 0.133, 0.183, 0x816247, 7, dirZ, 0.174, 25)
  flange(k, [0, 0, -0.061], 0.16, dirZ)
  cyl([0, 0, 0.009], 0.068, 0.064, iron, 1, dirZ, 0.089, 21)
  cyl([0, 0, 0.025], 0.049, 0.047, 0xae8444, 14, dirZ, 0.056, 8)
  cyl([0, 0, 0.079], 0.024, 0.131, steel, 1, dirZ, 0.026, 22)
  for (let i = 0; i < 6; i++) ring([0, 0, 0.047 + i * 0.009], 0.025, 0.0034, 0x61574a, 1, X, 16, 5)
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
    0x896c44,
    14,
    14,
    13
  )
  cyl([-0.357, 0.07, 0.012], 0.041, 0.055, 0x7e673c, 14, dirZ, 0.04, 6)
  cyl([-0.357, 0.07, 0.052], 0.031, 0.032, steel, 7, dirZ, 0.034, 16)
  cyl([-0.357, 0.07, 0.068], 0.018, 0.005, ink, 6, dirZ)
}
export function feedGauge(k: Kit) {
  const x = 0.071
  k.pipe(
    [
      [x, 0.446, 0.202],
      [x, 0.735, 0.331],
      [x, 1.032, 0.342],
      [x, 1.259, 0.263],
    ],
    0.038,
    oxide,
    7
  )
  k.ball([x, 1.252, 0.241], [0.184, 0.183, 0.174], 0x7b3f29, 7, X, 18)
  k.cyl([x, 1.468, 0.299], 0.028, 0.281, dull, 7)
  for (const y of [1.421, 1.543]) k.cyl([x, y, 0.299], 0.044, 0.032, 0xac9057, 14, X, 0.043, 6)
  k.cyl([x, 1.667, 0.304], 0.105, 0.118, 0x32322a, 27, dirZ, 0.105, 27)
  gauge(k, [x, 1.667, 0.402], 0, 0.09, -0.376)
  k.cyl([x, 1.247, 0.41], 0.046, 0.223, steel, 1, dirZ, 0.075, 18)
  k.cyl([x, 1.247, 0.455], 0.081, 0.043, dull, 7, dirZ, 0.082, 8)
  valveWheel(k, [x, 1.247, 0.536], 0.151)
}

// Close-coupled centrifugal pump. The left inlet and riser actually enter
// the two mains behind it. A ventilated cowl covers the motor fan.
export function circulation(k: Kit) {
  const { box, bevel, at, cyl, rod, lathe, pipe, ring, print, receive } = k
  const cast = 0x557969,
    patina = 0x496c5b
  receive([0, 0.00037, 0], 2.834, 1.993, up, 91, 0.927, 0.713, 0.17)
  receive([0, 0.1577, 0], 1.791, 1.061, up, 154, 0.842, 0.498)
  bevel([0, 0.078, 0], [1.814, 0.158, 1.084], 0x706c59, 7, 0.023)
  for (const s of [-1, 1]) {
    box([0, 0.18, 0.314 * s], [1.581, 0.059, 0.102], 0x554e41, 7)
    box([0, 0.215, 0.314 * s], [1.579, 0.012, 0.143], 0x856e4f, 7)
    for (const d of [-1, 1]) bolt(k, [d * 0.796, 0.156, 0.449 * s], 0.024, 0x665645, up)
    for (const x of [-0.547, -0.039, 0.471]) {
      const a = x < -0.1
      bevel([x, 0.245, 0.282 * s], [a ? 0.273 : 0.182, 0.051, 0.184], a ? oxide : patina, 7, 0.009)
      box([x, 0.339, 0.211 * s], [0.108, 0.179, 0.085], a ? oxide : green, 7, [s * 0.487, 0, 0])
      for (const t of [-1, 1]) bolt(k, [x + t * 0.061, 0.269, s * 0.336], 0.016, steel, up)
    }
  }
  // Volute, access flange and casting ribs.
  k.ball([-0.504, 0.638, 0], [0.207, 0.367, 0.368], 0x995837, 7, X, 30)
  cyl([-0.397, 0.638, 0], 0.374, 0.087, 0x864730, 7, dirX, 0.379, 42)
  cyl([-0.342, 0.638, 0], 0.319, 0.029, 0x694638, 7, dirX, 0.327, 36)
  cyl([-0.257, 0.638, 0], 0.164, 0.188, 0x313b34, 7, dirX, 0.165, 24)
  for (let i = 0; i < 12; i++) {
    const a = (i * pi) / 6,
      sy = 0.638 + 0.334 * Math.sin(a),
      sz = 0.334 * Math.cos(a)
    bolt(k, [-0.351, sy, sz], 0.017, 0x9b885c, [0, pi / 2, 0])
    k.rod(
      [-0.601, 0.638 + 0.14 * Math.sin(a), 0.14 * Math.cos(a)],
      [-0.443, sy, sz],
      0.019,
      0x774631,
      7,
      0.011,
      7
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
    0x935638,
    7,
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
    0x726147,
    7,
    24,
    16
  )
  flange(k, [-0.741, 0.64, 0], 0.154, dirX, 6)
  flange(k, [-0.879, 0.501, -0.475], 0.14, [pi / 2 - 0.232, 0, 0], 6)
  pipe(
    [
      [-0.536, 1.022, 0.026],
      [-0.536, 1.382, 0.026],
      [-0.536, 1.651, 0.014],
      [-0.536, 1.804, -0.048],
      [-0.536, 1.87, -0.221],
      [-0.536, 1.87, -0.613],
      [-0.536, 1.87, -0.95],
    ],
    0.094,
    0x748175,
    7,
    26,
    20
  )
  for (const y of [1.127, 1.526]) flange(k, [-0.536, y, 0.026], 0.139, X, 6)
  k.ball([-0.536, 1.324, 0.026], [0.142, 0.172, 0.136], oxide, 7, X, 18)
  cyl([-0.536, 1.324, 0.171], 0.041, 0.181, steel, 1, dirZ, 0.068)
  cyl([-0.536, 1.324, 0.196], 0.081, 0.062, 0x846646, 7, dirZ, 0.088, 9)
  valveWheel(k, [-0.536, 1.324, 0.281], 0.157)
  for (let j = 0; j < 2; j++) cyl([-0.536, 1.87, -0.39 - 0.045 * j], 0.096, 0.026, ivory, 0, dirZ, 0.097, 22)
  // Cast motor end bells, axial cooling fins, separate perforated guard.
  cyl([0.193, 0.638, 0], 0.308, 0.796, cast, 7, dirX, 0.308, 36)
  for (let j = 0; j < 32; j++) {
    const a = (j * pi) / 16
    box([0.188, 0.638 + 0.329 * Math.sin(a), 0.329 * Math.cos(a)], [0.632, 0.012, 0.059], cast, 26, [
      -a,
      0,
      0,
    ])
  }
  for (const x of [-0.148, 0.534]) cyl([x, 0.638, 0], 0.33, 0.062, green, 7, dirX, 0.33, 38)
  for (const x of [-0.192, 0.577]) cyl([x, 0.638, 0], 0.275, 0.036, 0x4a5645, 7, dirX, 0.295, 36)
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
    26,
    [0, 0, -pi / 2],
    40
  )
  at([0.767, 0.638, 0], pi / 2, () => {
    cyl(X, 0.252, 0.008, 0x171c18, 6, dirZ, 0.249, 32)
    for (let j = 1; j <= 8; j++) ring([0, 0, 0.011], 0.03 * j, 0.0051, 0x788579, 1, X, 32, 5)
    for (let j = 0; j < 5; j++) {
      const a = (j * pi) / 5
      rod(
        [-0.245 * Math.cos(a), -0.245 * Math.sin(a), 0.018],
        [0.245 * Math.cos(a), 0.245 * Math.sin(a), 0.018],
        0.006,
        0x5d6151,
        7,
        0.006,
        6
      )
    }
    cyl([0, 0, 0.019], 0.054, 0.01, 0x344d42, 26, dirZ, 0.054, 20)
    for (const s of [-1, 1]) screw(k, [s * 0.035, 0, 0.025], 0.006)
  })
  for (const s of [-1, 1]) {
    for (const t of [-1, 1])
      rod([-0.201, 0.638 + s * 0.242, t * 0.24], [0.577, 0.638 + s * 0.242, t * 0.24], 0.013, 0x5f564a, 7)
  }
  bevel([0.165, 0.739, 0.335], [0.31, 0.219, 0.156], 0x355043, 26, 0.013)
  bevel([0.165, 0.74, 0.424], [0.324, 0.218, 0.039], 0x496e5a, 26, 0.007)
  for (const x of [0.029, 0.302]) for (const y of [0.653, 0.829]) screw(k, [x, y, 0.444], 0.008, steel)
  print(
    serviceLabel('M–02–9813', '3 PH    11 kW', '1986'),
    [0.141, 0.742, 0.444],
    0.194,
    0.088,
    [0, 0, -0.02]
  )
  print(hazardSign(), [0.27, 0.741, 0.444], 0.051, 0.047)
  for (let i = 0; i < 2; i++) {
    const x = 0.089 + 0.144 * i
    cyl([x, 0.606, 0.357], 0.039, 0.067, 0x92734c, 14, X, 0.04, 8)
    pipe(
      [
        [x, 0.617, 0.357],
        [x, 0.484, 0.414],
        [x + 0.042, 0.314, 0.452],
        [0.652 + i * 0.089, 0.248, 0.421],
        [0.858 + 0.017 * i, 0.21, 0.21],
        [0.972 + 0.028 * i, 0.083, -0.223],
        [1.073 + 0.054 * i, 0.068, -0.604],
        [1.32, 0.068, -0.784 - 0.044 * i],
      ],
      0.023,
      black,
      6,
      29,
      9
    )
  }
  // Impulse line up to the local pressure gauge.
  pipe(
    [
      [-0.536, 1.032, 0.061],
      [-0.314, 0.991, 0.039],
      [-0.167, 1.023, 0.039],
      [-0.151, 1.149, 0.039],
    ],
    0.014,
    0x9e7547,
    14,
    16,
    9
  )
  cyl([-0.151, 1.134, 0.039], 0.023, 0.06, steel, 7, X, 0.023, 6)
  cyl([-0.151, 1.243, 0.039], 0.093, 0.113, 0x262722, 27, dirZ, 0.093, 23)
  gauge(k, [-0.151, 1.243, 0.136], 0, 0.08, 0.631)
}
