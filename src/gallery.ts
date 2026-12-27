import { type Kit, type Studio, pi, steel, black, ivory, up, X, seeded, dirX, dirZ } from './workshop'
import { type V } from './plan'
import { plate, cream, navy, burgundy, serviceLabel } from './print'
import { rails, flight, ramp, bridgeDoors, type Edge } from './levels'
import { caseRack, station, serviceLight } from './exchange'
import { STOREY } from './towers'
import { upperLights } from './architecture'
import * as T from 'three'

const h = STOREY,
  top = STOREY * 2
const iron = 0x515b56,
  enamel = 0x24504d,
  yellow = 0xe69b28,
  dull = 0x8e826a
function sign(k: Kit, s: string, t: string, p: V, r = 0, w = 1.12, color = navy) {
  k.at(p, r, () => {
    k.box([0, 0, 0.012], [w + 0.026, w * 0.327 + 0.026, 0.028], 0x3a3d38, 1)
    k.print(plate('way' + s, s, t, color, cream, 208, 68), [0, 0, 0.027], w, w * 0.327)
    for (let x of [-w * 0.46, w * 0.46]) k.cyl([x, 0, 0.033], 0.009, 0.011, steel, 1, dirZ, 0.009, 6)
  })
}
function trim(k: Kit, x: number, z: number, y: number, width = 1.79, height = 2.46) {
  const { box, at } = k
  at([x, y, z], 0, () => {
    for (let s of [-1, 1]) {
      const x = (s * width) / 2
      box([x, height / 2, 0], [0.101, height, 0.224], iron, 26)
      box([x - 0.028 * s, height / 2, -0.096], [0.02, height, 0.077], 0x262825, 6)
      for (let y of [0.27, 1.16, 2.012]) box([x, y, -0.129], [0.057, 0.094, 0.014], dull, 1)
    }
    box([0, height, 0], [width + 0.107, 0.114, 0.236], iron, 26)
    box([0, 0.009, 0], [width, 0.018, 0.223], 0x827962, 1)
  })
}
function banister(k: Kit, e: Edge, y: number, uphill = 0, rust = false) {
  const { at, box, rod, cyl } = k
  const c = rust ? 0x6b6351 : enamel,
    material = rust ? 7 : 26
  const length = e.hi - e.lo,
    n = Math.ceil(length / 1.34)
  const p: V = e.horizontal ? [e.lo, y, e.at] : [e.at, y, e.lo]
  at(p, e.horizontal ? 0 : -pi / 2, () => {
    const len = Math.hypot(length, uphill),
      angle = Math.atan2(uphill, length)
    box([length / 2, uphill / 2 + 0.129, 0], [len, 0.131, 0.048], c, material, [0, 0, angle])
    for (let y of [0.45, 0.753, 1.046]) {
      const r = y < 0.99 ? 0.016 : 0.034
      rod([0, y, 0], [length, y + uphill, 0], r, rust && y > 0.99 ? yellow : c, material, r, 8)
    }
    for (let i = 0; i <= n; i++) {
      const x = (i * length) / n,
        y = (uphill * i) / n
      box([x, y + 0.529, 0], [0.047, 1.043, 0.058], c, material)
      box([x, y + 0.019, 0], [0.126, 0.036, 0.118], iron, 1)
      if (!uphill)
        for (const s of [-1, 1]) {
          cyl([x + s * 0.043, y + 0.046, 0.026], 0.01, 0.021, steel, 1, X, 0.01, 6)
          if (rust) {
            cyl([x + s * 0.043, y + 0.038, 0.026], 0.014, 0.003, 0x393933, 6, X, 0.014, 10)
            cyl([x, y + 0.751, s * 0.034], 0.013, 0.017, dull, 7, dirZ, 0.013, 6)
          }
        }
      if (rust && i < n) {
        rod(
          [x - 0.04, y + 1.046 - 0.04 * Math.tan(angle), 0],
          [x + 0.04, y + 1.046 + 0.04 * Math.tan(angle), 0],
          0.038,
          0x81673b,
          7,
          0.038,
          10
        )
      }
      if (i < n)
        box([x + (0.5 * length) / n, y + (0.5 * uphill) / n + 0.588, 0], [0.024, 0.902, 0.024], c, material)
    }
  })
}
function tube(k: Kit, x: number, y: number, z: number, turn: boolean) {
  const { at, box, rod } = k
  at([x, y, z], turn ? pi / 2 : 0, () => {
    box([0, 0.049, 0], [1.578, 0.092, 0.242], 0x8f9188, 1)
    box([0, 0.105, 0], [1.051, 0.025, 0.156], iron, 1)
    for (const i of [-1, 1]) {
      box([i * 0.761, -0.016, 0], [0.031, 0.077, 0.241], 0x99927a, 27)
      box([0, -0.011, i * 0.103], [1.532, 0.04, 0.016], iron, 1)
      const b: V = [i * 0.513, 0.081, 0]
      rod(b, [b[0], y > 9 ? 0.332 : 0.482, 0], 0.009, iron, 1)
    }
  })
}
function cage(k: Kit, p: V, tall = 1.44) {
  const { at, box, rod, bevel, cyl, shade } = k
  at(p, 0, () => {
    const r = seeded(Math.round(p[0] * 143))
    shade([0, 0.002, 0], 1.59, 1.04, 0.17, 0.598, up)
    box([0, 0.174, 0], [1.298, 0.062, 0.659], iron, 1)
    for (const x of [-0.589, 0.589])
      for (const z of [-0.28, 0.28]) {
        cyl([x, 0.084, z], 0.073, 0.06, black, 6, dirZ, 0.073, 12)
        cyl([x, 0.084, z], 0.029, 0.068, steel, 1, dirZ)
        rod([x, 0.094, z], [x, tall, z], 0.022, steel, 1)
      }
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 4; i++)
        box([0.59 * sign, 0.253 + (i * (tall - 0.274)) / 3, 0], [0.026, 0.027, 0.564], steel, 1)
      for (let i = 0; i < 5; i++)
        box([0.59 * sign, (tall + 0.174) / 2, (i - 2) * 0.093], [0.009, tall - 0.18, 0.009], iron, 1)
    }
    for (let i = 0; i < 4; i++)
      box([0, 0.253 + (i * (tall - 0.274)) / 3, -0.28], [1.17, 0.021, 0.021], steel, 1)
    for (let j of [-1, 1]) {
      const count = 2 + Math.floor(4 * r())
      for (let i = 0; i < count; i++) {
        const y = 0.305 + i * 0.204
        at([j * 0.269, y, 0.009 + r() * 0.031], r() * 0.085 - 0.063, () => {
          bevel([0, 0, 0], [0.51, 0.201, 0.476], r() < 0.7 ? 0xa78a60 : 0x876039, 29, 0.008)
          box([0, 0, 0.239], [0.043, 0.195, 0.003], 0xa99173, 37)
          box([0, 0.102, 0], [0.043, 0.003, 0.481], 0xa98e6e, 37)
          if (r() > 0.3)
            k.print(serviceLabel('P-017', 'P.A.  RETURNS', '1994'), [0.14, 0.023, 0.241], 0.181, 0.082)
        })
      }
    }
  })
}
function receiving(k: Kit) {
  const { at, box, rod, cyl, pipe } = k
  for (const e of rails[1]) banister(k, e, h)
  const [a, b, c, d] = ramp
  for (const x of [a - 0.055, b + 0.055])
    banister(k, { at: x, horizontal: false, lo: c, hi: d, sign: 1 }, 0.201, h, true)
  for (let x of [55.327, 56.67]) {
    rod([x, 2.68, -23.258], [x, 3.561, -23.258], 0.011, steel, 1)
    rod([x, 6.726, -7.119], [x, 7.75, -7.119], 0.011, steel, 1)
  }
  // The overhead sign has its own narrow fluorescent and two saddle clips.
  at([56, 2.92, -23.874], 0, () => {
    box([0, 0.063, 0], [0.953, 0.082, 0.172], 0x645e50, 26)
    for (let s of [-1, 1]) {
      box([s * 0.429, -0.002, 0], [0.047, 0.084, 0.127], dull, 26)
      rod([s * 0.341, 0.06, 0], [s * 0.341, 0.657, 0], 0.007, steel, 1)
    }
    cyl([0, -0.011, 0], 0.034, 0.828, [3.7, 4.4, 4.37], 5, dirX, 0.034, 10)
    pipe(
      [
        [0.299, 0.094, 0],
        [0.337, 0.281, 0.114],
        [0.409, 0.51, 0.55],
        [0.467, 0.52, 0.617],
      ],
      0.009,
      black,
      6,
      10,
      6
    )
  })
  sign(k, 'LEVEL 6    ↑', 'TELEPHONE   EXCHANGE', [56, 2.523, -23.25], pi, 1.88)
  sign(k, 'B1    ↓', 'LOADING   RAMP', [56, h + 2.463, -7.125], 0, 1.88)
  sign(k, '06    →', 'PLANT   ACCESS', [54.93, h + 1.73, -4.277], pi, 1.314)
  sign(k, 'LEVEL 6   PBX', 'AUTHORIZED  PERSONNEL', [50.5, h + 2.783, 2.019], pi, 1.38)
  sign(k, 'B1    ↑', 'PARKING', [50.5, h + 2.783, 2.243], 0, 1.38)
  sign(k, 'B1  •  06', 'FREIGHT', [61.121, h + 1.789, -14.76], -pi / 2, 1.09, burgundy)
  trim(k, 50.51, 2.126, h, 2.22)
  cage(k, [60, h, -5.39])
  for (const x of [53.839]) for (const z of [-9.6, -8.4]) rod([x, 3.363, z], [x, 7.746, z], 0.009, iron, 1)
  for (const x of [49.4, 60.977]) {
    for (const i of [0, 1, 2]) {
      const y = h + 2.213 + i * 0.218
      rod([x, y, -20.41], [x, y, -4.34], i === 2 ? 0.093 : 0.057, i ? steel : 0x833728, 7)
      for (let j = 0; j < 6; j++) cyl([x, y, -19.7 + j * 2.75], i === 2 ? 0.116 : 0.084, 0.089, iron, 1, dirZ)
    }
    for (let j = 0; j < 6; j++) box([x, h + 2.468, -19.72 + j * 2.75], [0.31, 0.81, 0.061], iron, 1)
  }
  for (const i of [0, 1, 2, 3]) {
    const x = 52.96 - i * 0.409
    rod([x, 7.12, -4.34], [x, 7.12, 7.432], 0.063, iron, 1)
    for (let z of [-0.93, 2.094, 5.02]) cyl([x, 7.12, z], 0.078, 0.141, dull, 1, dirZ)
  }
  for (let i = 0; i < 3; i++)
    at([52.974, h, -0.752 + i * 0.927], -pi / 2, () => {
      box([0, 1, 0], [0.89, 2, 0.431], 0x394645, 26)
      box([0, 1.08, 0.229], [0.817, 1.684, 0.042], 0x637066, 26)
      k.rect([0, 1.653, 0.253], 0.599, 0.31, black, 20)
      box([0.311, 0.963, 0.258], [0.067, 0.151, 0.069], black, 6)
      k.print(serviceLabel('PB-03', 'D. C.  RECTIFIER', '1968'), [0, 1.269, 0.253], 0.286, 0.128)
    })
}
function stairs(k: Kit) {
  const { rod, box, at, cyl, rect } = k
  const [a, b, c, d] = flight
  for (const e of rails[2].slice(0, 3)) banister(k, e, top)
  banister(k, { at: b - 0.04, horizontal: false, lo: c, hi: d, sign: 1 }, h + 0.057, h)
  rod([a + 0.142, h + 1.066, c - 0.071], [a + 0.142, top + 1.109, d + 0.076], 0.038, enamel, 26)
  for (let i = 0; i < 24; i++) {
    const y = h + (i + 1) * 0.17,
      z = c + i * 0.42
    box([(a + b) / 2, y - 0.011, z - 0.004], [2.675, 0.023, 0.008], dull, 1)
    box([(a + b) / 2, y + 0.005, z + 0.062], [2.674, 0.01, 0.015], iron, 1)
    if (i % 4 === 0) {
      cyl([a + 0.019, y + 0.786, z], 0.052, 0.031, iron, 1, dirX)
      rod([a + 0.011, y + 0.786, z], [a + 0.142, y + 0.881, z], 0.017, iron, 1)
    }
  }
  for (const x of [32.881, 38.1]) {
    rod([x, top + 1.875, 16.2], [x, top + 1.875, 26.28], 0.047, iron, 7)
    for (let j = 1; j < 7; j++) {
      let z = 16.2 + j * 1.44
      rod([x, top + 1.882, z], [x === 38.1 ? 36.79 : 34.17, top + 2.982, z], 0.034, iron, 1)
    }
  }
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 7; i++) {
      const z = 16.92 + i * 1.44
      box([33.505 + j * 1.3275, 11.303, z], [0.031, 0.062, 1.44], iron, 1)
      box([33.505 + j * 1.3275, 11.304, z], [1.324, 0.063, 0.019], iron, 1)
    }
  trim(k, 44.18, 16.2, h, 2.25)
  trim(k, 37.556, 16.2, h, 2.35)
  sign(k, 'PBX    00', 'LINE   MONITOR', [44.176, h + 2.824, 16.082], pi, 1.271, burgundy)
  sign(k, '05     ↓', 'HOTEL    •    STAIR  B', [37.55, h + 2.847, 16.085], pi, 1.347)
  sign(k, '←    PBX', '06   •   LINE   MONITOR', [40.31, h + 1.62, 20.276], -pi / 2, 0.937, burgundy)
  sign(k, '06    ↑', 'EXCHANGE    •    B1', [37.53, h + 2.851, 16.34], 0, 1.307)
  for (let f of [1, 2]) {
    trim(k, 37.465, 29.927, h * f, 1.773)
    sign(k, 'STAIR   B', '05   •   06   •   07', [37.461, f * h + 2.722, 29.88], pi, 1.151)
    sign(
      k,
      f === 1 ? '06   EXCHANGE' : '07   WALKWAY',
      f === 1 ? 'PBX    /    B1' : '188    /    PLANT',
      [37.462, f * h + 2.69, 30.002],
      0,
      1.127
    )
  }
  sign(k, '07   ↑', '188   /   DAY ROOM', [32.877, h + 2.226, 17.88], pi / 2, 1.39)
  sign(k, '06   ↓', 'PBX    /    B1', [39.001, top + 1.532, 29.91], pi, 1.024)
}
function lunch(k: Kit) {
  const { box, at, rod, bevel, cyl, rect, ring } = k
  // Wired glass over a worn lunch counter. A cup, ring and a still-dripping urn.
  for (let i = 0; i <= 9; i++) box([36.831 + i * 0.281, top + 2.015, 12.199], [0.036, 1.78, 0.142], iron, 1)
  for (let i = 0; i <= 6; i++) box([38.099, top + 1.18 + i * 0.278, 12.185], [2.567, 0.027, 0.119], iron, 1)
  at([34.663, top, 12.641], 0, () => {
    k.receive([0, 0.91856, 0], 3.459, 0.908, up, 204, 0.922, 0.304)
    k.receive([0, 0.00054, 0.308], 3.561, 1.526, up, 69, 0.633, 0.38, 0.124)
    k.receive([0, 1.463, -0.51], 3.447, 1.271, X, 97, 0.744, 0.489, 0.11)
    k.receive([0, 1.875, -0.356], 3.396, 0.281, up, 120, 0.721, 0.129)
    box([0, 0.442, 0], [3.421, 0.868, 0.855], 0x493227, 2)
    box([0, 0.889, 0], [3.472, 0.058, 0.913], 0xa79e84, 26)
    for (let i = 0; i < 6; i++) {
      const x = -1.429 + i * 0.57
      box([x, 0.497, 0.444], [0.555, 0.661, 0.034], 0x866442, 33)
      box([x + 0.145, 0.72, 0.477], [0.127, 0.026, 0.048], steel, 1)
    }
    const x = -0.396
    at([x, 0.918, 0.008], -0.183, () => {
      k.shade([0, 0.002, 0], 0.412, 0.412, 0.12, 0.379, up)
      k.lathe(
        X,
        [
          [0.159, 0],
          [0.173, 0.008],
          [0.174, 0.065],
          [0.16, 0.082],
          [0.16, 0.106],
        ],
        0x32312d,
        6,
        X,
        21
      )
      k.lathe(
        X,
        [
          [0.156, 0.071],
          [0.178, 0.083],
          [0.18, 0.101],
          [0.179, 0.111],
          [0.182, 0.114],
          [0.182, 0.123],
          [0.178, 0.125],
          [0.178, 0.494],
          [0.184, 0.497],
          [0.184, 0.51],
          [0.176, 0.513],
          [0.168, 0.517],
          [0.164, 0.532],
          [0.135, 0.544],
          [0.082, 0.551],
          [0, 0.551],
        ],
        steel,
        1,
        X,
        28
      )
      ring([0, 0.511, 0], 0.176, 0.003, black, 6, up, 27, 5)
      cyl([0, 0.566, 0], 0.038, 0.032, black, 6, X, 0.021)
      cyl([0, 0.587, 0], 0.036, 0.011, black, 6, X, 0.04)
      for (const s of [-1, 1]) {
        box([s * 0.182, 0.394, 0], [0.045, 0.041, 0.083], dull, 1)
        k.pipe(
          [
            [s * 0.177, 0.413, 0],
            [s * 0.214, 0.431, 0],
            [s * 0.241, 0.411, 0],
            [s * 0.24, 0.345, 0],
            [s * 0.181, 0.341, 0],
          ],
          0.014,
          black,
          6,
          13,
          7
        )
      }
      // Brass bib, pivoting Bakelite lever and rolled lip of the dispensing tube.
      rod([0, 0.187, 0.164], [0, 0.187, 0.204], 0.042, 0xb3986d, 14)
      rod([0, 0.187, 0.19], [0, 0.187, 0.266], 0.023, 0x51483b, 1)
      cyl([0, 0.183, 0.261], 0.022, 0.074, black, 6)
      cyl([0, 0.144, 0.261], 0.015, 0.018, steel, 1)
      cyl([0, 0.134, 0.261], 0.011, 0.003, 0x251f18, 6)
      cyl([0, 0.229, 0.258], 0.009, 0.072, 0x998261, 14)
      bevel([0, 0.262, 0.289], [0.047, 0.018, 0.086], 0x2b2823, 27, 0.007, [0.348, 0, 0])
      cyl([0, 0.241, 0.257], 0.009, 0.048, steel, 1, dirX)
      for (const h of [0.198, 0.437]) rod([0.094, h, 0.128], [0.094, h, 0.184], 0.018, dull, 1)
      cyl([0.094, 0.315, 0.178], 0.011, 0.236, 0xc7bfab, 1)
      cyl([0.094, 0.259, 0.18], 0.011, 0.115, 0x552d1e, 27)
      for (let i = 0; i < 9; i++) box([0.11, 0.222 + 0.024 * i, 0.178], [0.012, 0.002, 0.003], dull, 1)
      rect([0, 0.347, 0.18], 0.082, 0.025, 0x672f1e, 26)
      box([0, 0.042, 0.172], [0.042, 0.02, 0.017], black, 6)
      box([0, 0.043, 0.183], [0.026, 0.01, 0.005], 0x802911, 27)
    })
    k.pipe(
      [
        [x, 0.971, -0.121],
        [x - 0.132, 0.942, -0.232],
        [-0.698, 0.93, -0.334],
        [-0.914, 0.971, -0.41],
        [-0.936, 1.188, -0.431],
      ],
      0.006,
      0x353333,
      6,
      17,
      6
    )
    box([-0.94, 1.224, -0.467], [0.084, 0.144, 0.049], ivory, 26)
    box([-0.943, 1.197, -0.43], [0.037, 0.039, 0.034], black, 6)
    for (const [i, [x, z, angle]] of [
      [-1.178, 0.117, -1.244],
      [-0.923, 0.275, 0.321],
      [0.782, 0.088, 1.014],
      [1.156, 0.203, -0.514],
    ].entries()) {
      const porcelain = i === 1 ? 0x899889 : ivory
      at([x, 0.918, z], angle, () => {
        const y = i === 2 ? 0.046 : 0
        k.shade([0, 0.002, 0], 0.142, 0.149, 0.061, 0.237, up)
        const tilt: V = i === 2 ? [pi / 2 + 0.076, 0, 0] : X
        k.lathe(
          [0, y, 0],
          [
            [0, 0],
            [0.034, 0],
            [0.038, 0.006],
            [0.044, 0.085],
            [0.044, 0.102],
            [0.041, 0.105],
            [0.038, 0.101],
            [0.036, 0.029],
            [0.028, 0.009],
            [0, 0.009],
          ],
          porcelain,
          17,
          tilt,
          19
        )
        if (i === 1) cyl([0, 0.077, 0], 0.037, 0.002, 0x3c2a18, 6)
        if (i === 0) ring([0, 0.031, 0], 0.036, 0.0018, 0x996234, 2, up, 20, 4)
        if (i !== 2) ring([0.047, 0.058, 0], 0.026, 0.005, porcelain, 17, X, 14, 5)
        else ring([0.047, 0.051, 0.061], 0.026, 0.005, porcelain, 17, up, 14, 5)
      })
    }
    for (let i = 0; i < 2; i++)
      ring([0.956 + i * 0.01, 0.92, 0.266 - i * 0.008], 0.043, 0.0014, 0x856442, 2, up, 23, 4)
    for (let i = 0; i < 4; i++)
      box([0.231, 0.92 + i * 0.003, 0.181], [0.225, 0.0029, 0.134], i % 2 ? ivory : dull, 29, [
        0,
        0.031 * i,
        0,
      ])
    k.print(serviceLabel('NIGHT', 'P.A.  TELEPHONE', 'EXT 05'), [0.231, 0.932, 0.181], 0.179, 0.078, [
      -pi / 2,
      0,
      0.093,
    ])
    rod([0.099, 0.942, 0.173], [0.214, 0.942, 0.231], 0.004, 0x364b6c, 27)
    rod([0.214, 0.942, 0.231], [0.224, 0.942, 0.236], 0.004, steel, 1, 0.0005)
    box([0, 1.832, -0.356], [3.414, 0.084, 0.294], 0x553c31, 2)
    for (let i = 0; i < 11; i++) {
      let x = -1.583 + i * 0.112 + (i > 6 ? 0.523 : 0),
        v = 0.232 + 0.01 * Math.sin(i * 1.7)
      cyl([x, 1.874 + v / 2, -0.321], 0.051, v, i % 3 ? 0x534e34 : 0x9e774d, 29, X, 0.051, 12)
      for (const s of [-1, 1])
        cyl([x, 1.874 + v / 2 + s * (v * 0.5 - 0.004), -0.321], 0.052, 0.008, steel, 1, X, 0.052, 12)
      rect([x, 1.884 + v / 2, -0.27], 0.059, 0.054, 0xc1b696, 29)
    }
  })
  at([34.335, top, 14.43], 0, () => {
    k.receive([0, 0.45921, 0], 1.396, 0.777, up, 163, 0.915, 0.171)
    k.receive([0, 0.00064, 0], 2.133, 1.66, up, 79, 0.891, 0.46, 0.148)
    bevel([0, 0.417, 0], [1.42, 0.083, 0.803], 0x6e472f, 2, 0.03)
    for (let x of [-0.596, 0.596])
      for (let z of [-0.316, 0.316]) rod([x, 0, z], [x, 0.417, z], 0.022, iron, 1)
    for (let i = 0; i < 4; i++)
      box([0.17, 0.468 + i * 0.009, 0.02], [0.263, 0.008, 0.34], i % 2 ? ivory : dull, 29, [0, 0.176 * i, 0])
    cyl([-0.39, 0.472, 0], 0.084, 0.027, iron, 1)
    cyl([-0.39, 0.488, 0], 0.061, 0.006, black, 6)
    for (let i of [-1, 1]) rod([-0.393, 0.495, 0], [-0.39 + 0.071 * i, 0.497, 0.025], 0.005, ivory, 29)
  })
}
function cross(k: Kit) {
  const { box, rod, at, cyl, rect } = k
  for (const x of [11.5, 19.395])
    k.receive([x, top + 0.0008, 33.391], 2.238, 6.891, up, 49, 0.771, 0.418, 0.15)
  k.receive([15.445, top + 0.0008, 35.505], 5.639, 2.654, up, 56, 0.763, 0.436, 0.107)
  for (const e of rails[2].slice(3)) banister(k, e, top, 0, true)
  for (const x of bridgeDoors) {
    trim(k, x, 29.94, top, 1.66, 2.26)
    sign(k, '188', 'SERVICE   WALK', [x, top + 2.569, 29.881], pi, 1.117, burgundy)
    for (let sign of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const z = 30.19 + 3.128 * i
        rod([x + sign * 0.891, top - 0.173, z], [x + sign * 0.891, top - 0.652, z], 0.04, iron, 1)
      }
    for (let s of [-1, 1]) box([x + s * 0.892, top - 0.278, 33.344], [0.107, 0.244, 6.788], iron, 7)
  }
  for (const z of [34.239, 36.723]) {
    box([15.45, top - 0.324, z], [10.583, 0.284, 0.174], iron, 7)
    for (let x of [10.751, 12.538, 18.325, 20.143]) {
      rod([x, top - 0.376, z], [x, 23.698, z], 0.027, iron, 1)
      cyl([x, top + 1.34, z], 0.041, 0.235, dull, 7)
      cyl([x, top + 0.168, z], 0.053, 0.092, iron, 1)
      for (const c of [-1, 1]) cyl([x, top + 1.34 + c * 0.124, z], 0.044, 0.033, dull, 1, X, 0.044, 6)
      box([x, 23.73, z], [0.37, 0.123, 0.381], iron, 1)
    }
  }
  for (let x of [10.751, 12.538, 18.325, 20.143]) box([x, 23.893, 35.32], [0.199, 0.272, 10.825], iron, 1)
  for (let i = 0; i < 6; i++) {
    let x = 10.39 + i * 1.684
    rod([x, top - 0.479, 34.207], [x + 1.684, top - 0.479, 36.743], 0.032, iron, 7)
    rod([x + 1.684, top - 0.479, 34.207], [x, top - 0.479, 36.743], 0.032, iron, 7)
  }
}
function corridor(k: Kit) {
  const { box, rod, cyl, at, rect } = k
  for (let i = 0; i < 3; i++) {
    const z = 26.541 + 0.312 * i,
      y = top + 2.7
    rod([10.38, y, z], [40.41, y, z], 0.092, i % 2 ? 0x7f302a : iron, 7)
    for (let x = 11.21; x < 40.1; x += 2.824) cyl([x, y, z], 0.117, 0.109, steel, 1, dirX)
  }
  for (let x = 11.21; x < 40.1; x += 2.824) {
    box([x, top + 2.548, 26.982], [0.079, 0.077, 1.384], steel, 1)
    rod([x, top + 2.55, 27.592], [x, top + 3.195, 27.592], 0.013, iron, 1)
  }
  for (let n = 0; n < 4; n++) {
    const x = [14.56, 20.951, 25.7, 31.91][n]
    at([x, top, 29.911], pi, () => {
      box([0, 1.176, 0], [1.201, 2.36, 0.071], 0x373631, 1)
      box([0, 1.112, 0.008], [1.072, 2.224, 0.076], 0x65624a, 26)
      rect([0, 0.617, 0.051], 0.857, 0.432, 0x282e2c, 20)
      box([0.414, 1.039, 0.081], [0.064, 0.239, 0.063], steel, 1)
      rod([0.441, 1.036, 0.111], [0.306, 1.036, 0.127], 0.019, dull, 1)
      sign(k, '7 0 ' + (n + 1), 'MECHANICAL', [0, 1.607, 0.05], 0, 0.439)
    })
  }
  cage(k, [26.814, top, 26.699])
  cage(k, [16.232, top, 26.676])
  at([23.544, top, 28.029], pi / 2, () => trim(k, 0, 0, 0, 1.98, 2.368))
  at([29.836, top, 28.47], pi / 2, () => trim(k, 0, 0, 0, 1.71, 2.368))
  sign(k, '188    ←', 'WEST   SERVICE   WALK', [32.244, top + 1.63, 26.318], 0, 1.38)
}
export function gallery(studio: Studio, group: T.Group) {
  const objects: { mesh: T.Mesh; kind: number }[] = []
  const put = (stage: number, draw: (k: Kit) => void) => {
    const k = studio.kit()
    draw(k)
    const mesh = k.finish()
    mesh.geometry.computeBoundingBox()
    mesh.userData.deck = stage
    objects.push({ mesh, kind: stage })
    group.add(mesh)
  }
  put(0, receiving)
  put(1, (k) => {
    caseRack(k)
    station(k)
  })
  put(2, (k) => {
    stairs(k)
    lunch(k)
  })
  put(3, cross)
  put(4, corridor)
  put(5, (k) => {
    for (const t of upperLights()) tube(k, t.x, t.y, t.z, t.turn)
  })
  const relay = serviceLight(studio, group)
  function tick(t: number, eye: T.Vector3) {
    const high = eye.y > 3.39
    relay.tick(t)
    for (const { mesh, kind } of objects) {
      mesh.visible =
        high ||
        (kind === 0 || kind === 5
          ? eye.x > 28 && eye.z < 6 && eye.z > -31
          : kind === 3
            ? eye.z > 22 && eye.x > 2 && eye.x < 33
            : kind === 2 && eye.z > 29.21 && eye.x > 36)
    }
  }
  return { tick, relay, sections: objects.map((o) => o.mesh) }
}
