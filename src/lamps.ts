import * as T from 'three'
import { type Kit, X, dirZ, up, pi, gold, black, ink } from './workshop'
import type { V } from './plan'
import { screw } from './hardware'

const bronze = 0x976630
// Pleated cotton with a second, inward-facing lining, folded around
// separate rings so that the open ends hold up to a crouching camera.
const pleated = new T.CylinderGeometry(0.543, 1, 1, 96, 1, true)
const edge = pleated.getAttribute('position')
for (let i = 0; i < edge.count; i++) {
  const r = (i % 97) % 2 ? 0.959 : 1
  edge.setXYZ(i, edge.getX(i) * r, edge.getY(i), edge.getZ(i) * r)
}
pleated.computeVertexNormals()
const inside = pleated.clone()
const idx = inside.index!.array
for (let i = 0; i < idx.length; i += 3) {
  const x = idx[i + 1]
  idx[i + 1] = idx[i + 2]
  idx[i + 2] = x
}
inside.computeVertexNormals()
function shade(k: Kit, r: number, h: number, tint: V) {
  k.add(pleated, X, [r, h, r], tint, 41)
  k.add(inside, X, [r * 0.985, h, r * 0.985], [1.139, 0.689, 0.293], 41)
  const { ring, rod, cyl, ball } = k
  for (const s of [-1, 1]) {
    const d = r * (s < 0 ? 0.978 : 0.535)
    ring([0, h * 0.5 * s, 0], d, 0.006, bronze, 14, dirZ, 44, 6)
    ring([0, (h * 0.5 - 0.012) * s, 0], d - s * 0.004, 0.0021, 0x653f20, 8, dirZ, 36, 5)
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
  ball([0, 0.012, 0], [r * 0.186, h * 0.268, r * 0.186], [2.173, 1.35, 0.59], 5)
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

export function sconce(k: Kit) {
  const { ball, pipe, lathe, at, cyl, ring } = k
  k.shade([0, -0.022, 0.004], 0.17, 0.393, 0.103, 0.52, X, 1)
  k.receive([0, 0, 0.002], 0.938, 1.245, X, 90, 0.662, 0.508, 0.126)
  // The pressed rim stands clear of the oxidised backing plate.
  ball([0, 0, 0.023], [0.108, 0.204, 0.036], 0x4a3625, 14, X, 16)
  ball([0, 0, 0.032], [0.1, 0.193, 0.033], 0xa87d43, 14, X, 16)
  ball([0, 0, 0.045], [0.086, 0.179, 0.034], 0x68482e, 14, X, 17)
  for (const a of [-1, 1]) screw(k, [0, a * 0.142, 0.067], 0.008, gold)
  pipe(
    [
      [0, -0.087, 0.046],
      [0, -0.184, 0.144],
      [0, -0.167, 0.22],
      [0, -0.095, 0.251],
      [0, 0.038, 0.251],
    ],
    0.015,
    0x926b41,
    14,
    19,
    10
  )
  lathe(
    [0, -0.142, 0.251],
    [
      [0.012, 0],
      [0.028, 0.022],
      [0.046, 0.029],
      [0.042, 0.036],
      [0.021, 0.049],
      [0.023, 0.082],
      [0.038, 0.089],
      [0.048, 0.098],
      [0.046, 0.109],
      [0.023, 0.116],
    ],
    bronze,
    14
  )
  // The cloth must keep some headroom for the folds beside a lit bulb.
  at([0, 0.091, 0.251], 0, () => shade(k, 0.153, 0.233, [0.779, 0.465, 0.219]))
  cyl([0, -0.026, 0.251], 0.029, 0.024, 0x352918, 14, X, 0.033)
  cyl([0, -0.019, 0.251], 0.034, 0.006, 0xaf874f, 14)
  cyl([0, 0.217, 0.251], 0.013, 0.021, gold, 14)
  ring([0, -0.041, 0.251], 0.045, 0.004, gold, 14, dirZ)
  ball([0, -0.192, 0.228], [0.022, 0.035, 0.022], bronze, 14)
}
