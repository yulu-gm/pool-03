import * as T from 'three'
import { type Kit, up, X, steel, pi, black, dirZ } from './workshop'
import { graphic, line, type } from './print'

import { muffin } from './bakery'

const china = 0xfef5df
const decal = graphic('paper-cup', 312, 92, (g, w, h) => {
  for (let i = 0; i < 3; i++) {
    g.save()
    g.translate(((i + 0.5) * w) / 3, 43)
    g.rotate(-0.127)
    for (let j = 0; j < 5; j++) {
      const a = j * 2.39
      line(
        g,
        '#fff0cb',
        2,
        Math.cos(a) * 13,
        -15 + Math.sin(a) * 17,
        Math.cos(a) * 26,
        -15 + Math.sin(a) * 26
      )
    }
    type(g, 'FUN!', 0, 1, 26, '#ffe4ab', 84, 'bold italic sans-serif')
    type(g, 'BIRTHDAY CLUB', 0, 23, 9.5, 'white', 91)
    g.restore()
  }
  for (const y of [2, h - 6]) line(g, '#fff2c9', 3, 0, y, w, y)
})
const printBand = new T.CylinderGeometry(0.047, 0.039, 0.084, 18, 1, true)
function cup(k: Kit, color: number, tipped: boolean, drink: number) {
  // The rolled rim turns back over the inside face. A short foot recesses
  // the lower seam and the tiny meniscus catches the ceiling lights.
  k.lathe(
    X,
    [
      [0.032, 0.004],
      [0.035, 0],
      [0.037, 0.001],
      [0.037, 0.008],
      [0.049, 0.134],
      [0.048, 0.136],
    ],
    color,
    29,
    X,
    19
  )
  k.lathe(
    X,
    [
      [0.048, 0.134],
      [0.0475, 0.137],
      [0.0458, 0.137],
      [0.0455, 0.134],
      [0.0355, 0.01],
      [0, 0.009],
    ],
    china,
    29,
    X,
    19
  )
  k.ring([0, 0.135, 0], 0.048, 0.0028, china, 17, dirZ, 19, 5)
  k.lathe(
    X,
    [
      [0.037, 0.001],
      [0.038, 0.006],
    ],
    china,
    29,
    X,
    19
  )
  k.wrap(decal, printBand, [0, 0.066, 0], [1, 1, 1])
  if (tipped) return
  const h = 0.086 + drink * 0.029
  const r = 0.0356 + 0.091 * (h - 0.01)
  k.lathe(
    X,
    [
      [r, h + 0.002],
      [r - 0.002, h],
      [0, h],
    ],
    drink > 0.66 ? 0xae6229 : 0x4b281b,
    28,
    X,
    20
  )
  k.ring([0.002, h + 0.0006, 0.004], 0.0063, 0.00084, 0x542e1e, 28, dirZ, 10, 4)
  if (drink > 0.21) {
    const dy = 0.181 + drink * 0.013
    k.rod([0.004, h - 0.004, 0], [0.019, dy, -0.009], 0.0035, 0xffecd5, 17, 0.0035, 7)
    k.rod([0.019, dy, -0.009], [0.053, dy + 0.023, -0.014], 0.0034, 0xf8e6d3, 17, 0.0034, 8)
    k.rod([0.051, dy + 0.022, -0.014], [0.0535, dy + 0.0235, -0.014], 0.00258, black, 0, 0.00264, 7)
    for (let j = 0; j < 3; j++) {
      const t = 0.006 * j
      k.rod(
        [0.018 - t * 0.171, dy - 0.008 - t, -0.009],
        [0.0185 - t * 0.171, dy - 0.005 - t, -0.009],
        0.00386,
        color,
        27,
        0.00387,
        7
      )
    }
  }
}

function silverware(k: Kit) {
  const chrome = 0xd4d0c6
  const { box, rod, shell, shade, at } = k
  box([0, 0.001, 0], [0.244, 0.002, 0.11], 0xe8dfc4, 8)
  box([-0.004, 0.0026, 0.003], [0.234, 0.0014, 0.101], 0xf3e7d0, 8, [0, -0.027, 0])
  for (const h of [-0.042, 0.043]) box([0.002, 0.00344, h], [0.227, 0.00045, 0.0014], 0x927562, 8)
  for (const [j, z] of [-0.016, 0.017].entries()) {
    at([0, 0.004, z], [0, 0.047, 0], () => {
      shade([0.002, 0.0002, 0], 0.193, 0.012, 0.01, 0.819, up, 0.53)
      shell(
        [0.034, 0.003, 0],
        [
          [0.115, 0.01, 0.004, -0.0017],
          [0.124, 0.014, 0.007, 0.0],
          [0.117, 0.011, 0.004, 0.0017],
        ],
        chrome,
        1,
        up,
        2
      )
      rod([0.002, 0.004, 0], [-0.049, 0.009, 0], 0.0045, chrome, 1, 0.0032, 6)
      if (j) {
        shell(
          [-0.066, 0.01, 0],
          [
            [0.061, 0.011, 0.004, -0.001],
            [0.064, 0.015, 0.005, 0.001],
          ],
          chrome,
          1,
          up,
          2
        )
        box([-0.061, 0.011, 0.006], [0.047, 0.0015, 0.003], steel, 1)
      } else {
        box([-0.059, 0.009, 0], [0.023, 0.003, 0.021], chrome, 1, [0, 0, -0.045])
        for (let j = 0; j < 4; j++)
          rod(
            [-0.067, 0.009, (-1.5 + j) * 0.0059],
            [-0.094, 0.013, (-1.5 + j) * 0.0059],
            0.00191,
            chrome,
            1,
            0.00071,
            4
          )
      }
    })
  }
}

// A plate removed from one place. Stale syrup follows the foot ring
// in two broken arcs. Keep the crumbs on the cloth, not above it.
function cleared(k: Kit, c: number, rand: () => number) {
  k.shade([0.016, 0.00046, 0], 0.184, 0.164, 0.041, 0.234, up, 0.983)
  for (let j = 0; j < 2; j++) {
    const t = j ? 3.231 : 0.432
    const points: Array<[number, number, number]> = []
    for (let i = 0; i <= 12; i++) {
      const a = t + i * (j ? 0.098 : 0.174)
      points.push([0.102 * Math.sin(a), 0.00019, 0.102 * Math.cos(a)])
    }
    k.pipe(points, 0.0014, 0xc8a77c, 8, 18, 4)
  }
  for (let i = 0; i < 12; i++) {
    const w = 0.001 + rand() * 0.0036
    k.ball(
      [rand() * 0.17 - 0.087, 0.0012, rand() * 0.091 - 0.014],
      [w, w * 0.73, w * 0.925],
      i % 4 ? 0x985127 : 0xd2ae76,
      22,
      X,
      4
    )
  }
  k.at([-0.112, 0.039, 0.165], [pi * 0.5 - 0.09, 0.69, 0], () => cup(k, c, true, 0))
  k.at([0.018, 0.00062, -0.191], -0.438, () => silverware(k))
}
export function place(k: Kit, x: number, z: number, c: number, rand: () => number, used = false) {
  const side = Math.sign(x)
  k.at([x, 0.785, z], (side < 0 ? pi : 0) + rand() * 0.269 - 0.137, () => {
    if (used) {
      cleared(k, c, rand)
      return
    }
    k.shade([0, 0.00042, 0], 0.245, 0.245, 0.036, 0.42, up, 0.998)
    k.lathe(
      X,
      [
        [0, 0.003],
        [0.093, 0.003],
        [0.097, 0.0001],
        [0.103, 0.0001],
        [0.105, 0.008],
        [0.117, 0.009],
        [0.154, 0.024],
        [0.156, 0.028],
        [0.154, 0.03],
        [0.146, 0.029],
        [0.111, 0.013],
        [0.103, 0.012],
        [0, 0.012],
      ],
      china,
      17,
      X,
      32
    )
    for (const [r, h, t] of [
      [0.149, 0.0298, 0.0025],
      [0.14, 0.0266, 0.0013],
      [0.108, 0.0133, 0.0013],
    ])
      k.lathe(
        X,
        [
          [r + t, h + t * 0.36 + 0.0005],
          [r - t, h - t * 0.33 + 0.0005],
        ],
        c,
        17,
        X,
        32
      )
    if (rand() < 0.392) {
      k.shade([0.001, 0.0125, 0.003], 0.096, 0.096, 0.036, 0.76, up, 1)
      muffin(k, 0.012, rand() < 0.347, rand() * 6)
    } else if (rand() < 0.43) {
      // A few crumbs and the faint trace of a slice on a used plate.
      const color = 0xbe8a47
      for (let j = 0; j < 12; j++) {
        const t = rand() * 0.003 + 0.0006
        k.ball(
          [0.033 - 0.083 * rand(), 0.0128, -0.068 + rand() * 0.113],
          [t * 1.28, t, t * 0.911],
          color,
          22,
          X,
          4
        )
      }
    }
    k.at([-0.021, 0.0004, -0.223], rand() * 0.128 - 0.062, () => silverware(k))
    const tipped = rand() < 0.104
    k.at([-0.166, 0.0001, 0.192], rand() * 0.943 - 0.201, () => {
      if (tipped) k.at([0.009, 0.038, 0.012], [pi * 0.5 - 0.09, 0, 0], () => cup(k, c, true, 0))
      else cup(k, c, false, rand())
    })
  })
}

// Bent tubular frames are fitted into the underside of a moulded seat.
// The back is a shallow arc, with a rolled edge and four rivets.
function bentPanel(w: number, h: number, t: number, angle: number) {
  const g = new T.BoxGeometry(w, h, t, 12, 6, 1)
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i)
    const corner = Math.abs(y) > 0.493 * h && Math.abs(x) > 0.493 * w
    pos.setXYZ(i, x * (corner ? 0.941 : 1), y * (corner ? 0.912 : 1), z + angle * x * x + 0.051 * y * y)
  }
  g.computeVertexNormals()
  return g
}
const pan = bentPanel(0.435, 0.415, 0.026, 0.182)
const backrest = bentPanel(0.441, 0.188, 0.029, 0.261)
export function chair(k: Kit, c: number) {
  const { rod, box, cyl, shade, pipe, at } = k
  for (let x of [-0.181, 0.181]) {
    const lower = x * 1.108
    pipe(
      [
        [lower, 0.022, 0.197],
        [x, 0.363, 0.156],
        [x, 0.401, 0.144],
        [x, 0.413, 0.093],
        [x, 0.413, -0.123],
        [x, 0.39, -0.16],
        [lower, 0.022, -0.194],
      ],
      0.0128,
      steel,
      1,
      20,
      8
    )
    for (const z of [-0.194, 0.197]) {
      cyl([lower, 0.018, z], 0.0176, 0.035, black, 6, X, 0.0198, 9)
      cyl([lower, 0.034, z], 0.0185, 0.005, 0x16181a, 6, X, 0.0185, 9)
      shade([lower, 0.001, z], 0.044, 0.044, 0.022, 0.725, up, 1)
    }
    rod([x, 0.389, -0.162], [x, 0.812, -0.236], 0.0145, steel, 1, 0.0145, 9)
    cyl([x, 0.811, -0.236], 0.0148, 0.015, black, 6, [-0.164, 0, 0], 0.0148, 9)
    box([x, 0.411, -0.073], [0.043, 0.024, 0.142], steel, 1)
  }
  rod([-0.18, 0.391, 0.11], [0.18, 0.391, 0.11], 0.012, steel, 1)
  rod([-0.18, 0.381, -0.153], [0.18, 0.381, -0.153], 0.011, steel, 1)
  shade([0, 0.0008, 0], 0.296, 0.293, 0.204, 0.486, up, 0.563)
  k.add(pan, [0, 0.427, 0], [1, 1, 1], c, 27, up)
  at([0, 0.751, -0.21], [-0.156, 0, 0], () => {
    k.add(backrest, X, [1, 1, 1], c, 27)
    for (const x of [-0.181, 0.181])
      for (const y of [-0.046, 0.046]) {
        cyl([x, y, 0.024], 0.009, 0.0054, 0x5e6362, 1, dirZ, 0.0097, 9)
        k.ball([x, y, 0.027], [0.0078, 0.0033, 0.0038], 0xc1c2bd, 1, X, 6)
      }
  })
}
