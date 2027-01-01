import { columns, liftZ, flights } from '../plan.ts'
import type { AABB } from '../../plan.ts'

// Wheel guides see the shop plinths. The much wider reach of the two
// sprays is tested separately at elbow height and above. These are the
// overhead obstacles along the parade circuit (including returns of
// the column sconces and the tips of the remaining foliage).
export const highGap = 1.518
const { sin, cos, max, min, hypot, abs, sqrt } = Math
function obstacles(upper: boolean) {
  const boxes: AABB[] = [
    [-25.5, -21.68, -14, 14],
    [20.81, 23.1, -14, 14],
    [-22, 22, 12.59, 14],
    [-22, 22, -14, -12.59],
  ]
  for (const x of columns)
    for (const side of [-1, 1]) {
      const z = side * 7.98
      boxes.push([x - 0.351, x + 0.351, z - 0.351, z + 0.351])
      if (upper) boxes.push([x - 0.287, x + 0.287, min(z, z - 0.593 * side), max(z, z - 0.593 * side)])
    }
  if (upper) {
    // A constant clearance under the line of pendant lamps keeps the
    // hands at rest instead of pumping up and down at every fitting.
    boxes.push([-10.16, 10.16, -13, -12.174], [13.187, 14.866, 7.55, 9.21], [-11.805, -10.27, 7.54, 9.135])
  } else {
    boxes.push([10.98, 14.659, -7.548, -3.723], [-19.174, -18.701, 0.61, 2.809])
    for (const { side, hi, half, v } of flights) {
      const inner = side * 6.51,
        end = side * (hi + 0.24)
      boxes.push([min(inner, end), max(inner, end), v - half - 0.061, v + half + 0.061])
    }
  }
  return boxes
}
export const overhead = [obstacles(false), obstacles(true)]
export function clear(x: number, z: number, f: number) {
  let best = 9
  for (const [a, b, c, d] of overhead[f]) {
    const dx = max(a - x, 0, x - b),
      dz = max(c - z, 0, z - d)
    best = min(best, dx * dx + dz * dz)
  }
  return sqrt(best)
}

// Upper bounds for the distance of the fingertips from the turntable.
// The curvature of the swing is important: halfway through folding,
// the outer fingers still stand well outside the centre of the cart.
const high = [2.358, 0.427, 0.428] as const,
  low = [2.52, 0.48, 0.54] as const
export function extent(t: number, right: boolean) {
  const [a, b, c] = right ? low : high
  return a - b * t - c * t * t
}
function fold(gap: number, right: boolean) {
  const [cap, b, c] = right ? low : high
  if (gap >= cap) return 0
  return min(1, (sqrt(b * b + 4 * c * (cap - gap)) - b) / (2 * c))
}
// A rigger sets the cord once for an entire gallery, not at each
// column. Treat the inner faces as one continuous line for the hands
// only. Navigation and line of sight still use the individual columns.
const endPost = max(...columns.map(abs)) + 0.365
function handRoom(x: number, z: number, deck: number) {
  const gap = clear(x, z, deck)
  return deck ? min(gap, hypot(max(0, abs(x) - endPost), max(0, abs(z) - 8.345))) : gap
}
export function bridle(x: number, z: number, yaw: number, deck: number): [number, number] {
  // The two arms are gathered together before the trolley backs in.
  if (x < -19.754 && abs(z - liftZ) < 0.082) return [1, 1]
  const center = handRoom(x, z, deck)
  if (center >= 2.805 && x > -17.03) return [0, 0]
  const hoist = min(1, max(0, (-x - 17.06) * 0.38)) * min(1, max(0, (2.9 - abs(z - liftZ)) * 0.47))
  const sx = sin(yaw),
    cz = cos(yaw)
  function side(s: number) {
    // Against a wall on the other side, the outer hand can stay open.
    // Its measured reach about the elbow is at least .79 m smaller up
    // to the last part of the fold. The full disk guards the final arc.
    const pivot = handRoom(x + s * 0.8 * cz + 0.34 * sx, z - s * 0.8 * sx + 0.34 * cz, deck)
    const room = pivot < 0.818 ? center : max(center, pivot + 0.798)
    const needed = fold(room, s > 0)
    return max(hoist, needed)
  }
  return [side(-1), side(1)]
}
