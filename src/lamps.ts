import { wallLamp as lamp } from './lampProfile'
import * as T from 'three'
import { type Kit, X, dirZ, up, pi, gold, black, ink } from './workshop'
import type { V } from './plan'
import { screw } from './hardware'

const bronze = 0x976630
// Pleated cotton with a second, inward-facing lining, folded around
// separate rings so that the open ends hold up to a crouching camera.
function cotton(lining: boolean, bound: boolean) {
  const course = bound ? [0, 0.041, 0.489, 0.956, 1] : [0, 1]
  const shape = new T.CylinderGeometry(lamp.taper, 1, 1, 96, course.length - 1, true)
  const edge = shape.getAttribute('position')
  const uv = shape.getAttribute('uv')
  for (let i = 0; i < edge.count; i++) {
    const j = (i % 97) % 96
    const h = course[course.length - 1 - Math.floor(i / 97)]
    const a = (j * pi) / 48
    // Pull the folds into the bias tape at the hoops. Leave a narrow
    // air gap to the smoother lining inside the shade.
    const set = bound ? Math.min(1, h * 12, (1 - h) * 12) : 1
    const wobble = bound ? Math.sin(h * pi) * (0.008 * Math.cos(a * 7) + 0.006 * Math.cos(a * 3)) : 0
    const depth = lining && bound ? 0.003 : 0.0205
    const fold = 0.9795 + (j % 2 ? -depth : depth) * set + wobble
    const r = (1 + (lamp.taper - 1) * h) * fold
    edge.setXYZ(i, r * Math.sin(a), h - 0.5, r * Math.cos(a))
    uv.setY(i, h)
  }
  if (lining) {
    const idx = shape.index!.array
    for (let i = 0; i < idx.length; i += 3) {
      const x = idx[i + 1]
      idx[i + 1] = idx[i + 2]
      idx[i + 2] = x
    }
  }
  shape.computeVertexNormals()
  return shape
}
const pleated = cotton(false, false)
const inside = cotton(true, false)
const skirt = cotton(false, true)
const lining = cotton(true, true)
function shade(k: Kit, r: number, h: number, tint: V, wall = false) {
  const m = wall ? 166 : 41
  const inner = wall ? r * 0.971 : r * 0.985
  k.add(wall ? skirt : pleated, X, [r, h, r], tint, m)
  k.add(wall ? lining : inside, X, [inner, h, inner], [1.139, 0.689, 0.293], m)
  const { ring, rod, cyl, ball } = k
  for (const s of [-1, 1]) {
    const d = r * (s < 0 ? 0.978 : 0.535)
    ring([0, h * 0.5 * s, 0], d, 0.006, bronze, 14, dirZ, 44, 6)
    if (!wall) ring([0, (h * 0.5 - 0.012) * s, 0], d - s * 0.004, 0.0021, 0x653f20, 8, dirZ, 36, 5)
  }
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * pi) / 3 + 0.2
    rod(
      [0, h * 0.454, 0],
      [Math.cos(a) * r * 0.552, h * 0.493, Math.sin(a) * r * 0.552],
      0.0027,
      gold,
      14,
      0.0027,
      6
    )
  }
  cyl([0, -h * 0.337, 0], 0.026, h * 0.274, 0x72553a, 14, X, 0.022, 19)
  ball(
    [0, lamp.bulbOffset, 0],
    [r * lamp.bulbWidth, h * lamp.bulbHeight, r * lamp.bulbWidth],
    [2.173, 1.35, 0.59],
    5
  )
}

export function tableLamp(k: Kit, hotel = false) {
  const { cyl, lathe, ring, rod, pipe, ball, at } = k
  const r = hotel ? 0.249 : 0.219,
    y = hotel ? 0.553 : 0.492,
    h = hotel ? 0.293 : 0.264
  const tint: V = hotel ? [1.134, 0.669, 0.285] : [1.028, 0.733, 0.367]
  k.shade([0, 0.00048, 0], 0.254, 0.254, 0.077, 0.49, up, 1)
  cyl([0, 0.006, 0], 0.122, 0.012, black, 6, X, 0.126, 40)
  lathe(
    X,
    [
      [0.123, 0.011],
      [0.132, 0.014],
      [0.134, 0.022],
      [0.127, 0.03],
      [0.111, 0.034],
      [0.105, 0.041],
      [0.099, 0.043],
      [0.067, 0.053],
      [0.055, 0.056],
      [0.05, 0.069],
      [0.033, 0.074],
      [0.024, 0.098],
      [0.018, 0.101],
    ],
    bronze,
    14,
    X,
    42
  )
  for (const [r, y] of [
    [0.129, 0.026],
    [0.102, 0.042],
    [0.046, 0.066],
    [0.028, 0.093],
  ])
    ring([0, y, 0], r, 0.003, gold, 14, dirZ, 32, 5)
  cyl([0, y * 0.455, 0], 0.014, y * 0.711, bronze, 14, X, 0.018, 24)
  for (const a of [-1, 1]) rod([0.023 * a, 0.34, 0], [0.053 * a, y, 0.012], 0.002, bronze, 14)
  lathe(
    [0, y - 0.194, 0],
    [
      [0.014, 0],
      [0.028, 0.018],
      [0.033, 0.028],
      [0.026, 0.032],
      [0.023, 0.081],
      [0.029, 0.088],
      [0.031, 0.099],
    ],
    gold,
    14
  )
  at([0, y, 0], 0, () => shade(k, r, h, tint))
  rod([0, y, 0], [0, y + h * 0.55, 0], 0.004, bronze, 14)
  lathe(
    [0, y + h * 0.5, 0],
    [
      [0.011, 0],
      [0.02, 0.004],
      [0.018, 0.011],
      [0.009, 0.014],
      [0.016, 0.022],
      [0.017, 0.031],
      [0.011, 0.042],
      [0.001, 0.047],
    ],
    gold,
    14
  )
  for (let i = 0; i < 22; i++)
    cyl([0.038, y - 0.098 - i * 0.007, 0.003], 0.0028, 0.005, bronze, 14, X, 0.0028, 6)
  ball([0.038, y - 0.254, 0.003], [0.007, 0.014, 0.007], bronze, 14, X, 9)
  const z = hotel ? -0.341 : -0.468
  pipe(
    [
      [0, 0.022, -0.108],
      [0.023, 0.014, -0.184],
      [0.086, 0.004, -0.223],
      [0.104, 0.006, z + 0.053],
      [0.092, -0.013, z],
    ],
    0.0041,
    0x392a1b,
    6,
    19,
    7
  )
  cyl([0.092, 0.001, z], 0.021, 0.004, ink, 6, X, 0.021, 20)
  ring([0.092, 0.003, z], 0.017, 0.0025, bronze, 14, dirZ, 18, 5)
}

// Spin the beading on a circular die, then press it oval. The first
// return goes through the paper to meet the box inside the wall.
const wallPlate = new T.LatheGeometry(
  [
    [0.092, -0.022],
    [0.092, -0.014],
    [0.091, -0.011],
    [0.089, -0.009],
    [0.087, -0.009],
    [0.086, -0.007],
    [0.085, -0.006],
    [0.083, 0.004],
    [0.081, 0.006],
    [0.08, 0.008],
    [0.076, 0.009],
    [0.073, 0.009],
    [0.072, 0.006],
    [0.069, 0.006],
    [0.067, 0.008],
    [0.062, 0.016],
    [0.057, 0.019],
    [0.052, 0.019],
    [0.046, 0.019],
    [0, 0.019],
  ].map(([r, depth]) => new T.Vector2(r, depth)),
  40
)
export function sconce(k: Kit) {
  const { pipe, lathe, at, cyl, ring } = k
  const finish = 164
  const z = lamp.projection
  // The offline pass resolves contact at the flange. A second contact
  // decal in front of it would darken the wall twice at grazing angles.
  k.add(wallPlate, X, [1, 1, 1.69], 0x795437, 165, dirZ)
  for (const s of [-1, 1]) {
    const y = s * 0.083
    ring([0, y, 0.0196], 0.008, 0.0016, 0x704a2b, finish, X, 14, 5)
    screw(k, [0, y, 0.0195], 0.0068, bronze)
  }
  // Shoulder and compression nut for the hollow return tube.
  lathe(
    [0, -0.038, 0],
    [
      [0.029, 0.017],
      [0.031, 0.021],
      [0.03, 0.024],
      [0.024, 0.026],
      [0.02, 0.031],
      [0.018, 0.037],
      [0.021, 0.042],
      [0.021, 0.045],
      [0.017, 0.047],
    ],
    bronze,
    finish,
    dirZ,
    20
  )
  cyl([0, -0.038, 0.05], 0.0176, 0.009, 0x937450, finish, dirZ, 0.019, 6)
  pipe(
    [
      [0, -0.038, 0.049],
      [0, -0.041, 0.08],
      [0, -0.069, 0.109],
      [0, -0.127, 0.156],
      [0, -0.146, 0.201],
      [0, -0.143, 0.232],
      [0, -0.135, z],
    ],
    0.011,
    0x9b754b,
    finish,
    24,
    12
  )
  lathe(
    [0, 0, z],
    [
      [0, -0.192],
      [0.007, -0.19],
      [0.012, -0.182],
      [0.012, -0.175],
      [0.009, -0.169],
      [0.017, -0.166],
      [0.018, -0.163],
      [0.016, -0.158],
      [0.018, -0.15],
      [0.018, -0.121],
      [0.017, -0.116],
      [0.023, -0.114],
      [0.024, -0.109],
      [0.02, -0.106],
      [0.014, -0.101],
      [0.013, -0.087],
      [0.014, -0.077],
      [0.019, -0.068],
      [0.038, -0.062],
      [0.049, -0.05],
      [0.052, -0.044],
      [0.051, -0.04],
      [0.047, -0.038],
      [0.037, -0.043],
      [0.021, -0.045],
      [0.019, -0.034],
    ],
    0x805731,
    finish,
    X,
    23
  )
  for (const [y, radius] of [
    [-0.15, 0.018],
    [-0.122, 0.018],
    [-0.045, 0.051],
  ]) {
    ring([0, y, z], radius, 0.0019, 0xbd8a52, finish, dirZ, 24, 5)
  }
  // A dark phenolic socket under the textile, and a short threaded
  // cap over the three wire stays. The lining remains visible below.
  cyl([0, -0.017, z], 0.022, 0.053, 0x412f25, 8, X, 0.024, 18)
  ring([0, -0.025, z], 0.023, 0.0021, 0x231d19, 8, dirZ, 19, 5)
  at([0, lamp.lift, z], 0, () => shade(k, lamp.hem, lamp.height, [0.779, 0.465, 0.219], true))
  cyl([0, 0.207, z], 0.011, 0.024, bronze, finish, X, 0.014, 12)
  cyl([0, 0.221, z], 0.008, 0.009, gold, finish, X, 0.012, 12)
}
