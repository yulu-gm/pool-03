import * as T from 'three'
import { type Kit, X, dirZ, up, pi } from './workshop'
import { kitchen } from './foyer'
import type { V } from './plan'

const bone = 0xe0dccc,
  gilt = 0xc09a51,
  ivy = 0x2c544d
const silver = 0xb8bcb1,
  porcelain = 152,
  nickel = 153

// Sweep two concentric sections along the same spine. The inner wall is
// narrower and darker, with an unglazed opening at the end of the spout.
function spout(k: Kit) {
  const path = new T.CatmullRomCurve3([
    new T.Vector3(0.058, 0.075, 0),
    new T.Vector3(0.096, 0.095, 0),
    new T.Vector3(0.12, 0.143, 0),
    new T.Vector3(0.153, 0.169, 0),
  ])
  const N = 14,
    M = 14
  const shapes = new T.PlaneGeometry(1, 1, M, 2 * N + 1)
  const p = shapes.getAttribute('position')
  for (let i = 0; i <= 2 * N + 1; i++) {
    const outer = i <= N,
      t = (outer ? i : 2 * N + 1 - i) / N
    const centre = path.getPointAt(t)
    const axis = path.getTangentAt(t)
    const radius = 0.013 + 0.021 * (1 - t) * (1 - t) + 0.003 * Math.pow(t, 9) - (outer ? 0 : 0.0037)
    for (let j = 0; j <= M; j++) {
      const theta = (2 * pi * j) / M
      const h = radius * Math.sin(theta)
      p.setXYZ(i * (M + 1) + j, centre.x - h * axis.y, centre.y + h * axis.x, Math.cos(theta) * radius)
    }
  }
  shapes.computeVertexNormals()
  k.add(shapes, X, [1, 1, 1], bone, porcelain)
  shapes.dispose()
  const a = path.getTangentAt(0.98)
  k.at(path.getPointAt(0.977).toArray(), [0, 0, Math.atan2(a.y, a.x)], () =>
    k.ring(X, 0.0159, 0.0013, gilt, 14, [0, pi * 0.5, 0], 18, 5)
  )
}
function pot(k: Kit) {
  const { lathe, ring, pipe, ball } = k
  lathe(
    X,
    [
      [0.041, 0],
      [0.049, 0],
      [0.051, 0.006],
      [0.048, 0.011],
      [0.064, 0.018],
      [0.073, 0.037],
      [0.081, 0.064],
      [0.081, 0.093],
      [0.077, 0.11],
      [0.063, 0.14],
      [0.052, 0.154],
      [0.05, 0.163],
      [0.056, 0.166],
      [0.056, 0.171],
      [0.049, 0.172],
      [0.048, 0.157],
    ],
    bone,
    porcelain,
    X,
    36
  )
  lathe(
    [0.004, 0.166, -0.003],
    [
      [0.041, 0.001],
      [0.059, 0.006],
      [0.061, 0.012],
      [0.052, 0.014],
      [0.049, 0.019],
      [0.033, 0.029],
      [0.014, 0.031],
      [0, 0.032],
    ],
    bone,
    porcelain,
    [0.045, 0, -0.026],
    28
  )
  ball([0.003, 0.208, -0.001], [0.015, 0.013, 0.015], gilt, 14, X, 16)
  for (const [y, r, d] of [
    [0.006, 0.051, 0.0013],
    [0.153, 0.052, 0.0013],
    [0.171, 0.056, 0.0015],
    [0.047, 0.076, 0.0017],
    [0.103, 0.0796, 0.0021],
    [0.112, 0.076, 0.0017],
  ])
    ring([0, y, 0], r, d, y > 0.14 ? gilt : ivy, y > 0.14 ? 14 : porcelain, dirZ, 32, 5)
  pipe(
    [
      [-0.069, 0.046, 0],
      [-0.106, 0.059, 0.0],
      [-0.134, 0.105, 0],
      [-0.129, 0.142, 0],
      [-0.088, 0.148, 0],
      [-0.055, 0.137, 0],
    ],
    0.009,
    bone,
    porcelain,
    24,
    9
  )
  spout(k)
}
function crockery(k: Kit) {
  const { lathe, cyl, pipe, ring } = k
  lathe(
    X,
    [
      [0, 0.003],
      [0.053, 0.0],
      [0.073, 0.006],
      [0.084, 0.014],
      [0.084, 0.018],
      [0.071, 0.013],
      [0.053, 0.007],
      [0, 0.007],
    ],
    bone,
    porcelain,
    X,
    34
  )
  ring([0, 0.018, 0], 0.082, 0.0012, ivy, porcelain, dirZ, 32, 5)
  ring([0, 0.008, -0.003], 0.033, 0.0014, 0x674524, 29, dirZ, 21, 4)
  lathe(
    [0, 0.007, 0.0],
    [
      [0.013, 0.001],
      [0.028, 0.0],
      [0.029, 0.007],
      [0.037, 0.009],
      [0.046, 0.036],
      [0.048, 0.062],
      [0.049, 0.069],
      [0.046, 0.07],
      [0.044, 0.06],
      [0.044, 0.039],
      [0.032, 0.013],
      [0.0, 0.011],
    ],
    bone,
    porcelain,
    X,
    27
  )
  ring([0, 0.076, 0], 0.048, 0.0011, gilt, 14, dirZ, 29, 5)
  ring([0, 0.063, 0], 0.0475, 0.0021, ivy, porcelain, dirZ, 28, 6)
  pipe(
    [
      [0.039, 0.025, 0],
      [0.066, 0.029, 0],
      [0.078, 0.05, 0],
      [0.066, 0.068, 0],
      [0.047, 0.064, 0],
    ],
    0.005,
    bone,
    porcelain,
    18,
    7
  )
  cyl([0, 0.029, 0], 0.037, 0.002, 0x2d160b, 17, X, 0.035, 26)
  // One spoon rests diagonally on the edge of the saucer.
  k.at([-0.061, 0.013, 0.013], -0.18, () => {
    k.ball([0, 0.003, -0.026], [0.012, 0.003, 0.023], silver, nickel, X, 11)
    k.rod([0, 0.003, -0.013], [0, 0.012, 0.092], 0.0033, silver, nickel, 0.004, 7)
    k.ball([0, 0.012, 0.087], [0.007, 0.002, 0.021], silver, nickel, X, 9)
  })
}
export function roomTea(k: Kit) {
  const { at, bevel, box, shell, pipe } = k
  const tray = 0x6b4930
  shell(
    [0, 0.003, 0],
    [
      [0.554, 0.382, 0.021, 0],
      [0.56, 0.389, 0.025, 0.007],
      [0.558, 0.386, 0.023, 0.025],
      [0.551, 0.381, 0.02, 0.029],
      [0.536, 0.362, 0.016, 0.029],
      [0.523, 0.349, 0.014, 0.011],
    ],
    tray,
    2,
    up,
    6,
    false
  )
  bevel([0, 0.008, 0], [0.532, 0.014, 0.358], 0x443125, 2, 0.005)
  const matY = 0.019
  box([0, 0.0166, 0], [0.497, 0.0045, 0.323], 0xb6ab8f, 29)
  for (const s of [-1, 1]) {
    const x = 0.271 * s
    pipe(
      [
        [x, 0.025, -0.08],
        [x, 0.047, -0.074],
        [x, 0.053, 0],
        [x, 0.046, 0.071],
        [x, 0.025, 0.078],
      ],
      0.006,
      gilt,
      14,
      19,
      8
    )
    for (const z of [-0.081, 0.078]) k.cyl([x, 0.031, z], 0.009, 0.007, gilt, 14, X, 0.009, 11)
    box([0, 0.0193, s * 0.147], [0.491, 0.0008, 0.003], ivy, 8)
  }
  at([-0.098, matY, -0.021], 0.669, () => pot(k))
  at([0.127, matY, 0.048], -0.454, () => crockery(k))
  at([0.158, matY, -0.094], 0.192, () => {
    box(X, [0.083, 0.004, 0.117], 0xddd2af, 29)
    k.print(kitchen('505'), [0, 0.0026, 0], 0.082, 0.115, up, 0xeedeb9, 87)
  })
  const paper: V[] = [
    [-0.099, 0.0207, 0.106],
    [0.004, 0.0204, 0.027],
    [0.046, 0.0216, -0.112],
  ]
  for (const [i, p] of paper.entries()) {
    at(p, 0.71 + i * 1.86, () => {
      bevel(X, [0.038, 0.002, 0.052], i === 1 ? 0x9e926d : 0xc2baa2, 29, 0.00087)
      bevel([0, 0.001, 0], [0.032, 0.004, 0.037], 0xe0d8bc, 29, 0.0017)
      box([0, 0.0032, -0.01], [0.031, 0.0007, 0.003], 0xa34c35, 8)
    })
  }
}
