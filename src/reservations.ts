import * as T from 'three'
import { type Kit, pi, X, dirX, up, dirZ, ink, steel, gold, black, seeded } from './workshop'
import { graphic, type, burgundy, circle, line, fill, stain, ink as carbon } from './print'
import { mould } from './forms'

import type { V } from './plan'

const brass = 0xb38742,
  sable = 0x201c19
export function serviceBell(k: Kit) {
  const { cyl, lathe, ring } = k
  const low = 0x4d3120
  k.shade([0, 0.00349, 0], 0.213, 0.213, 0.067, 0.629, up, 1)
  lathe(
    X,
    [
      [0.091, 0.003],
      [0.107, 0.006],
      [0.108, 0.017],
      [0.103, 0.024],
      [0.094, 0.029],
      [0.09, 0.034],
      [0.02, 0.035],
    ],
    0x231e1a,
    47,
    X,
    42
  )
  ring([0, 0.019, 0], 0.106, 0.0023, brass, 14, dirZ, 36, 6)
  cyl([0, 0.04, 0], 0.04, 0.022, low, 14)
  // A flared skirt hangs just above the heavy plinth.
  lathe(
    X,
    [
      [0.092, 0.042],
      [0.098, 0.045],
      [0.098, 0.05],
      [0.096, 0.053],
      [0.091, 0.055],
      [0.088, 0.073],
      [0.081, 0.089],
      [0.074, 0.099],
      [0.065, 0.109],
      [0.055, 0.117],
      [0.038, 0.126],
      [0.023, 0.13],
      [0.011, 0.131],
    ],
    0xc79746,
    46,
    X,
    48
  )
  ring([0, 0.055, 0], 0.091, 0.0017, 0x79512e, 14, dirZ, 38, 6)
  cyl([0, 0.131, 0], 0.015, 0.009, brass, 14, X, 0.019, 24)
  ring([0, 0.135, 0], 0.01, 0.0024, ink, 1, dirZ)
}
export function bellButton(k: Kit) {
  k.cyl([0, 0.142, 0], 0.0068, 0.044, 0x554230, 1)
  k.lathe(
    X,
    [
      [0.006, 0.151],
      [0.014, 0.155],
      [0.023, 0.157],
      [0.025, 0.16],
      [0.023, 0.164],
      [0.015, 0.165],
      [0, 0.165],
    ],
    0xedc579,
    46,
    X,
    28
  )
  k.ring([0, 0.165, 0], 0.017, 0.0012, 0xae8537, 14, dirZ, 28, 5)
}
// The dial has twelve pitches. Leave the gap between 0 and 1 for the finger stop.
const angle = (i: number) => -0.3927 - (pi * i) / 6
const dial = graphic('phone', 312, 312, (g, w, h) => {
  circle(g, '#ded1aa', 156, 156, 156)
  circle(g, '#544d3e', 156, 156, 126)
  circle(g, '#b8ab8d', 156, 156, 122)
  for (let i = 0; i < 10; i++) {
    const a = angle(i)
    type(
      g,
      String((i + 1) % 10),
      156 + Math.cos(a) * 140,
      156 + Math.sin(a) * 140,
      24,
      carbon,
      30,
      'bold sans-serif'
    )
    circle(g, '#191715', 156 + Math.cos(a) * 101, 156 + Math.sin(a) * 101, 18)
  }
  stain(g, w, h, 0.082)
})
const dialCenter = graphic('dialcenter', 132, 132, (g, w, h) => {
  circle(g, '#b7ab84', 66, 66, 65)
  circle(g, '#e3d6b2', 66, 66, 60)
  type(g, 'GRAND', 66, 38, 18, carbon, 81, 'bold serif')
  type(g, '0', 66, 70, 37, burgundy, 30)
  type(g, 'RECEPTION', 66, 98, 13, carbon, 85, 'monospace')
  stain(g, w, h)
})
function rotary(k: Kit) {
  const { cyl, ring, print } = k
  cyl([0, 0.004, 0], 0.089, 0.013, sable, 47, X, 0.094, 36)
  ring([0, 0.01, 0], 0.087, 0.004, brass, 14, dirZ, 40, 6)
  print(dial, [0, 0.0111, 0], 0.17, 0.17, up)
  // Actual holes through the finger wheel reveal the printed recesses.
  const disk = new T.Shape()
  disk.absarc(0, 0, 0.068, 0, pi * 2, false)
  for (let i = 0; i < 10; i++) {
    const a = angle(i)
    const hole = new T.Path()
    hole.absarc(0.055 * Math.cos(a), -0.055 * Math.sin(a), 0.0097, 0, pi * 2, true)
    disk.holes.push(hole)
  }
  const wheel = new T.ExtrudeGeometry(disk, {
    depth: 0.002,
    steps: 1,
    curveSegments: 15,
    bevelThickness: 0.00068,
    bevelSize: 0.00061,
    bevelSegments: 1,
  })
  k.add(wheel, [0, 0.015, 0], [1, 1, 1], 0x6b6252, 1, up)
  wheel.dispose()
  cyl([0, 0.019, 0], 0.038, 0.006, ink, 47, X, 0.039, 28)
  ring([0, 0.022, 0], 0.033, 0.002, steel, 1, dirZ, 36, 6)
  print(dialCenter, [0, 0.0224, 0], 0.064, 0.064, up)
  k.pipe(
    [
      [0.059, 0.012, 0.063],
      [0.055, 0.026, 0.049],
      [0.041, 0.027, 0.037],
    ],
    0.004,
    steel,
    1,
    7,
    7
  )
}
export function cord(k: Kit) {
  // Build the coil around a parallel-transport frame so it can settle
  // on the counter in front of the phone without kinking at the bends.
  const path = new T.CatmullRomCurve3(
    [
      [-0.157, 0.213, -0.066],
      [-0.207, 0.19, -0.024],
      [-0.213, 0.069, 0.035],
      [-0.257, 0.014, 0.048],
      [-0.311, 0.013, 0.001],
      [-0.296, 0.013, -0.097],
      [-0.238, 0.013, -0.132],
      [-0.167, 0.015, -0.103],
      [-0.109, 0.045, -0.086],
    ].map((p) => new T.Vector3(...p))
  )
  const n = 284,
    { normals, binormals } = path.computeFrenetFrames(n, false)
  const points: V[] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      a = 32 * 2 * pi * t,
      r = 0.0092 * Math.min(1, 14 * t, 14 * (1 - t))
    const v = path
      .getPointAt(t)
      .addScaledVector(normals[i], r * Math.cos(a))
      .addScaledVector(binormals[i], r * Math.sin(a))
    points.push(v.toArray() as V)
  }
  k.pipe(points, 0.00264, 0x191715, 47, 340, 6)
}
// Separate moving handset and flexible coil. The plunger and cradle stay bolted down.
export function handset(k: Kit) {
  const { at, lathe, ring, pipe, bevel } = k
  for (const s of [-1, 1]) {
    at([0.126 * s, 0.195, -0.079], [0.117, 0, 0.114 * s], () => {
      lathe(
        X,
        [
          [0, -0.031],
          [0.04, -0.031],
          [0.045, -0.026],
          [0.046, -0.009],
          [0.044, 0.006],
          [0.039, 0.014],
          [0.033, 0.022],
          [0.028, 0.026],
          [0, 0.03],
        ],
        0x231f1d,
        47
      )
      ring([0, -0.018, 0], 0.046, 0.0016, 0x473d33, 47, dirZ, 28, 6)
    })
  }
  pipe(
    [
      [-0.134, 0.203, -0.081],
      [-0.099, 0.219, -0.082],
      [-0.06, 0.229, -0.082],
      [0.06, 0.229, -0.082],
      [0.1, 0.219, -0.082],
      [0.134, 0.203, -0.081],
    ],
    0.021,
    0x24211e,
    47,
    24,
    16
  )
  bevel([0, 0.226, -0.082], [0.133, 0.041, 0.042], 0x24211e, 47, 0.018)
}
export function rotaryPhone(k: Kit) {
  const { at, cyl, bevel, pipe, ring, lathe } = k
  k.shade([0, 0.00042, 0], 0.245, 0.25, 0.057, 0.644, up, 0.42)
  const moulding = mould(
    [
      [0.244, 0.252, 0.041, 0.004],
      [0.263, 0.272, 0.04, 0.017],
      [0.26, 0.268, 0.047, 0.035],
      [0.234, 0.23, 0.05, 0.116],
      [0.224, 0.221, 0.054, 0.125],
    ],
    9,
    true
  )
  const p = moulding.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const f = Math.max(0, (p.getZ(i) - 0.033) / 0.092)
    p.setZ(i, p.getZ(i) + p.getY(i) * f * 0.415)
  }
  moulding.computeVertexNormals()
  k.add(moulding, X, [1, 1, 1], 0x262320, 47, up)
  moulding.dispose()
  k.shell(
    [0, 0, 0],
    [
      [0.242, 0.248, 0.029, 0],
      [0.258, 0.264, 0.031, 0.005],
      [0.26, 0.268, 0.032, 0.013],
    ],
    black,
    6,
    up
  )
  at([0, 0.111, 0.039], [0.393, 0, 0], () => rotary(k))
  for (const s of [-1, 1]) {
    const x = 0.079 * s
    // Raised cradle with the switch hook just underneath the receiver.
    bevel([x, 0.161, -0.082], [0.028, 0.08, 0.078], sable, 47, 0.01)
    bevel([x, 0.201, -0.107], [0.026, 0.049, 0.022], sable, 47, 0.008, [-0.123, 0, 0])
    bevel([x, 0.192, -0.051], [0.026, 0.043, 0.019], sable, 47, 0.008, [0.227, 0, 0])
    cyl([x, 0.207, -0.081], 0.0067, 0.016, 0x949480, 1)
  }
  pipe(
    [
      [0.039, 0.047, -0.108],
      [0.038, 0.022, -0.173],
      [0.122, 0.007, -0.261],
      [0.145, 0.005, -0.359],
      [0.15, -0.026, -0.392],
    ],
    0.004,
    0x292521,
    6
  )
  cyl([0.15, 0.0006, -0.392], 0.021, 0.004, ink, 6, X, 0.021, 19)
}

const register = (right: boolean) =>
  graphic('register' + right, 387, 478, (g, w, h) => {
    const pen = '#233044',
      beige = '#e0cfab',
      rules = '#827259'
    const rnd = seeded(right ? 85 : 32)
    fill(g, beige, 0, 0, w, h)
    type(g, 'G R A N D', w / 2, 29, 29, '#513924', 213, 'bold serif')
    type(g, right ? 'NIGHT    REGISTER' : 'A R R I V A L S', w / 2, 54, 15, carbon, 199, 'serif')
    type(g, 'JUL 17 1998', w - 62, 24, 12, burgundy, 87, 'bold monospace')
    const cuts = [21, 53, 107, 224, 307, 366]
    const rows = ['Nº', 'ROOM', 'NAME', 'TIME', right ? 'OUT' : 'KEY']
    for (const x of cuts) line(g, rules, 1.25, x, 76, x, 439)
    for (let j = 0; j <= 14; j++) line(g, rules, j === 1 ? 2.8 : 1, 21, 76 + j * 25.9, 366, 76 + j * 25.9)
    for (let j = 0; j < 5; j++)
      type(g, rows[j], (cuts[j] + cuts[j + 1]) * 0.5, 89, 12, carbon, cuts[j + 1] - cuts[j] - 4, 'bold serif')
    for (let j = 0; j < 13; j++) {
      const y = 117 + j * 25.9
      type(g, String(1 + j), 37, y, 12, rules, 22, 'monospace')
      if (right && j === 3) {
        type(g, '00', 80, y, 19, pen, 47, 'pen:gate')
        type(g, 'D. Mercer   (1)', 160, y, 17, pen, 114, 'pen:gate')
        type(g, '22  54', 265, y, 17, pen, 69, 'pen:gate')
        continue
      }
      if (j >= (right ? 4 : 9) || j === 2 || j === 6) continue
      type(g, '' + (501 + Math.floor(rnd() * 36)), 80, y, 17, pen, 41, 'pen:gate')
      type(
        g,
        String(7 + j).padStart(2, '0') + '  ' + (12 + Math.floor(rnd() * 42)),
        265,
        y,
        17,
        pen,
        66,
        'pen:gate'
      )
      for (let l = 0; l < 2; l++) {
        const x = 118 + l * 44
        g.beginPath()
        g.moveTo(x, y + 5)
        for (let i = 0; i < 6; i++) {
          const t = x + 6 * i
          g.bezierCurveTo(t + 17 * rnd(), y - 21 * rnd(), t - 7 * rnd(), y + 18 * rnd(), t + 8, y + 3 * rnd())
        }
        g.lineWidth = 1.53
        g.strokeStyle = pen
        g.stroke()
      }
      line(g, burgundy, 1.96, 328, y, 335, y + 6, 349, y - 8)
    }
    if (right) {
      // Left on top of the carbon copy. Show the clue on the sloped page.
      g.save()
      g.translate(193, 304)
      g.rotate(-0.061)
      fill(g, '#422d2070', -148, -94, 305, 197)
      fill(g, '#f2dfb7', -151, -101, 305, 197)
      fill(g, '#622f2421', -151, -101, 305, 5)
      for (let i = 0; i < 4; i++) line(g, '#8c716642', 1.6, -142, -58 + i * 47, 145, -58 + i * 47)
      type(g, 'D. Mercer  041', -84, -79, 18, burgundy, 117, 'bold serif')
      type(g, 'JUL 17 1998', 73, -78, 18, burgundy, 130, 'bold monospace')
      g.rotate(0.018)
      type(g, '00. Taking 04 to the N. steps.', -1, -32, 25, pen, 282, 'pen:dan')
      type(g, 'Can’t see the clock from shore.', 1, 16, 25, pen, 276, 'pen:dan')
      line(g, '#1c2843', 1.7, -113, -15, -94, -12, -53, -16)
      type(g, 'I’ll wade out.', -44, 62, 25, pen, 191, 'pen:dan')
      // A hurried signature with the loop of the D carried under the name.
      g.save()
      g.translate(66, 66)
      g.strokeStyle = pen
      g.lineWidth = 1.69
      g.lineCap = 'round'
      g.stroke(
        new Path2D(
          'M6 9 Q11 -4 13 -18 M1 -6 C-2 -16 28 -26 29 -12 C32 2 0 14 4 4 L24 3 Q31 3 38 -5 C38 -13 26 1 29 5 Q32 8 39 -5 Q34 10 43 0 L48 -6 L44 5 Q55 -8 54 -3 Q48 8 61 1 L67 -3 M13 12 Q28 7 68 9'
        )
      )
      g.restore()
      line(g, '#412e293d', 1.5, 138, -99, 140, 90)
      g.restore()
    }
    type(g, right ? 'FOLIO     142' : 'FOLIO     141', 194, 458, 14, rules, 180, 'monospace')
    stain(g, w, h, 0.121)
  })
export function ledger(k: Kit) {
  const { box, bevel, rod, pipe } = k
  bevel([0, 0.006, 0], [0.668, 0.012, 0.422], 0x3c2418, 15, 0.006)
  for (const s of [-1, 1]) {
    const x = s * 0.16
    box([x, 0.034, 0], [0.313, 0.049, 0.391], 0xc0a374, 38)
    for (let j = 0; j < 8; j++)
      box(
        [x, 0.013 + 0.006 * j, 0],
        [0.315, 0.001, 0.393 + 0.0011 * (j % 3)],
        j % 2 ? 0xe2d3ae : 0x997f56,
        29
      )
    // Sloped leaves curl into the spine; paper edges stay layered at the fore-edge.
    const leaf = new T.PlaneGeometry(1, 1, 18, 1)
    const pos = leaf.getAttribute('position')
    for (let j = 0; j < pos.count; j++) {
      const t = pos.getX(j) * s + 0.5
      pos.setZ(j, 0.004 + 0.014 * Math.sin(Math.pow(t, 0.53) * pi) + 0.001 * t)
    }
    leaf.computeVertexNormals()
    k.wrap(register(s > 0), leaf, [x, 0.056, 0], [0.313, 0.389, 1], 0xffffff, up, 25)
    leaf.dispose()
  }
  pipe(
    [
      [0, 0.017, -0.209],
      [0, 0.061, -0.187],
      [0, 0.062, 0.176],
      [-0.034, 0.058, 0.229],
      [-0.037, 0.018, 0.266],
    ],
    0.004,
    0x731c17,
    16,
    19,
    5
  )
  k.at([-0.122, 0.0785, 0.067], -1.294, () => {
    k.cyl(X, 0.006, 0.157, 0x262c28, 47, dirX, 0.006, 18)
    rod([-0.094, 0, 0], [-0.078, 0, 0], 0.001, gold, 14, 0.005)
    for (const x of [-0.056, 0.051, 0.079]) k.cyl([x, 0, 0], 0.0068, 0.004, gold, 14, dirX)
    box([0.051, 0.005, -0.002], [0.041, 0.003, 0.003], gold, 14)
  })
}
export const memo = graphic('memo', 263, 311, (g, w, h) => {
  fill(g, '#e9c677', 0, 0, w, h)
  type(g, 'DESK LOG  /  05', w / 2, 26, 27, burgundy, w - 32, 'bold serif')
  for (let j = 0; j < 6; j++) line(g, '#9c7651', 1.2, 11, 51 + j * 47, w - 11, 51 + j * 47)
  type(g, 'JUL 16   23:10:32', w / 2, 75, 24, carbon, 225, 'bold monospace')
  type(g, '00. Two taps, a scrape.', w / 2, 121, 27, carbon, 232, 'pen:gate')
  type(g, 'AUTO RETRY ×3   NO REPLY', w / 2, 168, 18, carbon, 233, 'bold monospace')
  type(g, '7/18    06:10    /  GATE', w / 2, 215, 18, '#253854', 230, 'bold monospace')
  g.rotate(-0.021)
  type(g, 'Mercer’s note, p.142', w / 2 - 3, 267, 26, '#233954', 226, 'pen:gate')
  stain(g, w, h)
})
export function frontDesk(k: Kit) {
  k.receive([0, 1.11344, 0], 5.867, 0.907, up, 232, 0.916, 0.45)
  k.at([-1.183, 1.113, 0.039], 0.094, () => ledger(k))
  k.at([1.416, 1.113, 0.054], -0.31, () => rotaryPhone(k))
  k.at([0.958, 1.114, 0.106], 0.151, () => {
    k.box([0, 0.008, 0], [0.186, 0.016, 0.219], 0xeac787, 38)
    // The dated top sheet is only present in the 18 July material.
  })
}
