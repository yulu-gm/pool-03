import { M, type V } from './plan.ts'
import type { Draught } from './annex.ts'

export const GATE = 47.16
export const SILL = -30.16
export const READER: V = [47.16, 1.543, -52.17]
export const TRANSFER: V = [47.16, 1.311, -33.627]
export const inLibrary = (x: number, z: number) => x > 36.5 && z < -37.17
export const inService = (x: number, z: number) => x > 36.5 && z < SILL && z >= -37.17
const pi = Math.PI
// The archive stands in the missing north-east quarter. The records and
// clock are on the same metre grid as B1. Nothing teleports on this route.
export function archive({ flat, roof, side, block, arch, fixture, walls }: Draught) {
  const l = 36.91,
    r = 62.12,
    b = -30.32,
    n = -55.96,
    front = -37.17,
    middle = -33.858,
    h = 2.92,
    H = 3.625
  const lining = M.conduit
  arch('x', SILL, 32.12, r, 0, 3.56, 0.32, lining, [[GATE, 2.913, 2.514]], false, M.cement)
  flat(GATE - 1.457, GATE + 1.457, b, -30, 0, lining)
  fixture('spool', [GATE, 0, -29.976])
  flat(GATE - 0.77, GATE + 0.77, -29.322, -29.162, 3.116, M.opal, -1, [19.47, 9.192, 3.925])
  fixture('batten', [GATE, 3.118, -29.242])
  walls.push([GATE - 0.334, GATE + 0.334, -33.699, -33.202])
  fixture('breaker', TRANSFER)
  fixture('greenExit', [GATE, 2.566, b - 0.021], pi, 1, 'B1')
  // Two parallel, light-starved service lanes connected at both ends.
  flat(l, r, front + 0.16, b, 0, lining)
  roof(l, r, front + 0.16, b, h, lining)
  side('z', l, front + 0.16, b, 0, h, 1, lining)
  side('z', r, front + 0.16, b, 0, h, -1, lining)
  const gaps: [number, number, number][] = [
    [39.052, 2.106, 2.314],
    [59.9, 2.106, 2.314],
  ]
  arch('x', middle, l, r, 0, h, 0.34, lining, gaps)
  for (const z of [-31.99, -35.498]) {
    fixture('wire-run', [(l + r) * 0.5, 2.61, z], 0, r - l)
    for (const x of [39.12, 43.19, 47.16, 51.32, 55.38, 59.78]) {
      const yellow = z < -34
      flat(
        x - 0.707,
        x + 0.707,
        z - 0.074,
        z + 0.074,
        2.472,
        M.opal,
        -1,
        yellow ? [10.18, 7.68, 4.372] : [6.52, 9.36, 11.67]
      )
      fixture('batten', [x, 2.473, z])
    }
  }
  for (const s of [-1, 1]) {
    const x = s < 0 ? l : r,
      ori = s < 0 ? pi / 2 : -pi / 2
    for (const z of [-31.94, -35.399]) {
      fixture('guide-lamp', [x, 0.443, z], ori, 0.55, z < -34 === s < 0 ? '←' : '→')
    }
    for (const [z, d] of [
      [b, -1],
      [front + 0.16, 1],
    ]) {
      for (const a of [39.12, 43.19, 51.38, 55.434, 59.78]) {
        if (s === -1) fixture('guide-lamp', [a, 0.344, z], d < 0 ? pi : 0, 1, a > 48 === d > 0 ? '←' : '→')
      }
    }
  }
  fixture('dark-sign', [47.16, 1.896, middle + 0.172], 0)
  fixture('dark-sign', [47.16, 1.735, middle - 0.172], pi)
  // Carefully frame the central sight line. The entrance, desk and space
  // left by the shelves are all centred on the reader.
  const door = 3.27,
    stock = M.shelves
  arch('x', front, l, r, 0, H, 0.32, M.parchment, [[GATE, door, 2.47]], false, lining)
  flat(GATE - door / 2, GATE + door / 2, front - 0.16, front + 0.16, 0, M.weave)
  fixture('archive-door', [47.16, 0, front + 0.16])
  fixture('cam', [51.639, 2.889, n + 0.012], -0.654)
  fixture('cam', [45, 2.841, front - 0.16], pi - 0.67)
  for (const z of [-39.246, -45.635, -51.29]) {
    for (const x of [41.1, 53.46, 58.16]) fixture('return-air', [x, H - 0.027, z])
  }
  flat(l, r, n, front - 0.16, 0, M.weave)
  roof(l, r, n, front - 0.16, H, M.ceiling)
  side('z', l, n, front - 0.16, 0, H, 1, M.parchment)
  side('z', r, n, front - 0.16, 0, H, -1, M.parchment)
  side('x', n, l, r, 0, H, 1, M.parchment)
  walls.push([l - 0.23, l, n, b], [r, r + 0.23, n, b], [l, r, n - 0.26, n])
  // Seven pairs of oak cases. The lowest part of an aisle remains in shadow.
  let id = 0
  for (const x of [38.313, 41.13, 43.935, 50.385, 53.19, 56.01, 58.821]) {
    for (const z of [-42.374, -48.66]) {
      const span = z < -45 ? 4.034 : 4.531
      block('z', x, z - span / 2, z + span / 2, 0, 2.117, 0.593, stock, false)
      // Walk against the shelf nosing, not the shallower lightmap proxy.
      walls.push([x - 0.453, x + 0.453, z - span / 2 - 0.093, z + span / 2 + 0.093])
      fixture('stack', [x, 0, z], 0, span, ('0' + ++id).slice(-2))
    }
  }
  for (const x of [39.74, 42.58, 47.16, 51.738, 54.6, 57.41, 60.63]) {
    for (const z of [-39.12, -43.353, -47.63, -52.334]) {
      if ((x === 57.41 && z < -43.5) || (x === 42.58 && z === -43.353) || (x === 54.6 && z === -47.63))
        continue
      const cool: V =
        x === 47.16 && z === -52.334
          ? [9.34, 15.81, 18.61]
          : x === 47.16
            ? z === -43.353
              ? [5.24, 5.12, 3.94]
              : [11.62, 10.54, 7.32]
            : x === 57.41 || x === 39.74
              ? [5.422, 6.8, 5.987]
              : [8.48, 9.391, 7.13]
      block('z', x, z - 0.813, z + 0.813, H - 0.097, H, 0.419, M.steel, false, false, false)
      flat(x - 0.181, x + 0.181, z - 0.779, z + 0.779, H - 0.102, M.lamp, -1, cool)
      fixture('light-pan', [x, H - 0.107, z])
    }
  }
  block('x', -52.379, 44.671, 49.643, 0, 0.895, 1.237, stock)
  fixture('vhs-counter', [GATE, 0, -52.379])
  fixture('master', READER)
  fixture('the-end', [GATE, 0, n])
  // A continuous slot of indirect light illuminates the old wall lettering.
  flat(44.854, 49.466, n + 0.145, n + 0.427, 3.431, M.opal, -1, [7.982, 3.526, 1.949])
  for (const x of [45.227, 49.093]) {
    flat(x - 0.179, x + 0.179, -52.5, -52.25, 1.309, M.indirect, -1, [4.12, 2.886, 1.348])
  }
  side(
    'x',
    READER[2] + 0.123,
    GATE - 0.357,
    GATE + 0.357,
    1.267,
    1.809,
    1,
    M.indirect,
    0,
    [0.442, 1.218, 1.532]
  )
  for (const [x, z, yaw] of [
    [50.67, -54.12, 0],
    [60.76, -47.13, -pi / 2],
    [38.068, -38.76, pi / 2],
    [53.77, -39.559, pi],
  ]) {
    fixture('archive-box', [x, 0, z], yaw)
    walls.push([x - 0.383, x + 0.383, z - 0.433, z + 0.433])
  }
  for (const [x, z, rot] of [
    [41.631, -54.891, 0],
    [56.543, -54.891, 0],
    [57.15, -38.582, pi],
  ]) {
    const sign = rot === 0 ? 1 : -1
    // Keep the knee space, including its shadows. The console is a
    // laminate slab carried on end drawers and a shallow cable chase.
    block('x', z, x - 1.426, x + 1.426, 0.722, 0.75, 1.078, stock, false)
    block('x', z - 0.442 * sign, x - 1.03, x + 1.03, 0.31, 0.717, 0.053, stock, false)
    for (const s of [-1, 1]) {
      const dx = x + 1.238 * s
      block('x', z, dx - 0.199, dx + 0.199, 0.06, 0.718, 0.859, stock, false)
    }
    fixture('editing', [x, 0, z], rot)
    walls.push([x - 1.471, x + 1.471, z - 0.551, z + 0.551])
    const dx = x + (x < 45 ? -0.621 : 0.573) * sign
    const dz = z + (x < 45 ? 1.04 : 0.92) * sign
    walls.push([dx - 0.288, dx + 0.288, dz - 0.289, dz + 0.289])
  }
  for (const x of [37.94, 59.711]) {
    fixture('greenExit', [x, 2.841, n], 0, 1, 'EXIT')
    fixture('deadEnd', [x, 0, n])
  }
  fixture('guide-lamp', [49.23, 1.443, -29.98], 0, 0.926, '06')
}
