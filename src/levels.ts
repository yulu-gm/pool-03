import type { AABB } from './plan.ts'
import { STOREY } from './towers.ts'

// Each outline is shared by the slab, railing, collision and plan drawing.
// Storeys can overlap in X/Z. Only the two ramps and the tower join them.
export const ramp: AABB = [54.79, 57.18, -23.04, -7.42]
export const rampPours = 20
export const stairCount = 24
// Locate the load-bearing shoe on the flat of the pour/tread, not
// on the continuous slope of the handrail. Heights are above the run.
export function shoeOnRun(length: number, position: number, isRamp: boolean) {
  const count = isRamp ? rampPours : stairCount
  const depth = length / count
  const i = Math.max(0, Math.min(count - 1, Math.floor(position / depth)))
  return {
    at: Math.max(i * depth + 0.095, Math.min((i + 1) * depth - 0.095, position)),
    top: (STOREY * (i + 1)) / count + (isRamp ? 0.064 : 0),
  }
}
export const flight: AABB = [32.84, 35.52, 16.2, 26.28]
export const well: AABB = [52.536, 58.89, -18.65, -7.42]
export const rooflight: AABB = [32.84, 38.15, 16.2, 26.28]
export const passage: AABB = [36.59, 38.346, 29.94, 30.01]
export const bridgeDoors = [11.4825, 19.4175]
// The courtyard face is at z = 29.94. A separate lining and its cavity
// keep exterior cills, flashing and window rebates behind the plaster.
export const serviceLining = 29.896
export const plantDoors = [14.56, 20.951, 25.7, 31.91]
export const plantDoorDatum = serviceLining - 0.018
// The head, jambs, saddle and the opening in the wall use the same survey.
export const servicePassages: AABB[] = [
  [23.44, 23.65, 27.03, 29.02],
  [29.74, 29.92, 27.62, 29.32],
]
export const passageHeight = 2.37
export const crossway: AABB[] = [
  [10.38, 12.62, 29.94, 36.84],
  [18.27, 20.52, 29.94, 36.84],
  [12.62, 18.27, 34.17, 36.84],
]
export const slabs: AABB[][] = [
  [],
  [
    [49.22, 61.13, -20.41, well[2]],
    [49.22, well[0], well[2], well[3]],
    [well[1], 61.13, well[2], well[3]],
    [49.22, 61.13, well[3], -4.26],
    [48.7, 53.22, -4.26, 7.42],
    [32.84, 53.22, 7.42, 16.2],
    [35.52, 40.42, 16.2, 26.28],
    [40.42, 47.15, 16.2, 22.24],
    [36.59, 39.025, 26.28, 29.94],
  ],
  [[32.84, 40.42, 12.13, 16.2], [38.15, 40.42, 16.2, 26.28], [10.38, 40.42, 26.28, 29.94], ...crossway],
]
export const inBounds = (x: number, z: number, b: AABB, margin = 0) =>
  x >= b[0] - margin && x <= b[1] + margin && z >= b[2] - margin && z <= b[3] + margin
export const onRamp = (x: number, z: number, f: number) =>
  inBounds(x, z, ramp) && (f === 0 || (f === 1 && z > well[2]))
export const onFlight = (x: number, z: number, f: number) => f !== 0 && inBounds(x, z, flight)
export const along = (z: number, s: AABB) => (z - s[2]) / (s[3] - s[2])
export const rampHeight = (z: number) => STOREY * along(z, ramp)
export const flightHeight = (z: number) =>
  STOREY * (1 + Math.min(24, 1 + Math.floor(along(z, flight) * 24)) / 24)
export const deckName = (x: number, z: number, f: number) =>
  onRamp(x, z, f)
    ? '装卸坡道'
    : f === 1
      ? z < -4.26
        ? '06 卸货台'
        : z < 7.42
          ? '06 中继走廊'
          : z < 16.2
            ? '06 电话交换机房'
            : x > 40.42
              ? '06 值班室'
              : z < 26.28
                ? '采光楼梯'
                : '06 南梯间'
      : z >= 29.94
        ? '188 连桥'
        : z < 16.2
          ? '07 休息室'
          : z < 26.28
            ? '采光楼梯'
            : '07 设备走廊'

// Split boundaries at corners, then remove paired edges. A line runs along X
// when horizontal is true. The sign points toward the free side of a wall.
export type Edge = { horizontal: boolean; at: number; lo: number; hi: number; sign: number }
export function outline(rects: AABB[]): Edge[] {
  const lines: Edge[] = []
  for (const [x, X, z, Z] of rects) {
    lines.push(
      { horizontal: true, at: z, lo: x, hi: X, sign: 1 },
      { horizontal: true, at: Z, lo: x, hi: X, sign: -1 },
      { horizontal: false, at: x, lo: z, hi: Z, sign: 1 },
      { horizontal: false, at: X, lo: z, hi: Z, sign: -1 }
    )
  }
  const out: Edge[] = []
  for (const line of lines) {
    const cross = lines.filter(
      (e) => e.at === line.at && e.horizontal === line.horizontal && e.sign !== line.sign
    )
    let pieces = [line]
    for (const e of cross) pieces = pieces.flatMap((s) => trim(s, e.lo, e.hi))
    out.push(...pieces)
  }
  return out
}
function trim(e: Edge, a: number, b: number): Edge[] {
  if (e.lo >= b || e.hi <= a) return [e]
  return [...(e.lo < a ? [{ ...e, hi: a }] : []), ...(e.hi > b ? [{ ...e, lo: b }] : [])]
}
export function bounds(e: Edge, half = 0.064): AABB {
  const { horizontal, at, lo, hi } = e
  return horizontal ? [lo, hi, at - half, at + half] : [at - half, at + half, lo, hi]
}
// Only the free span has a thin steel edge. The stairwell has a thicker
// concrete fascia, even where the handrails follow the same outline.
export const stairRails: Edge[] = [
  { horizontal: true, at: 16.2, lo: 32.84, hi: 38.15, sign: -1 },
  { horizontal: true, at: 26.28, lo: 35.52, hi: 38.15, sign: 1 },
  { horizontal: false, at: 38.15, lo: 16.2, hi: 26.28, sign: 1 },
]
export const bridgeRails = outline(crossway).filter((e) => !e.horizontal || e.at !== 29.94)
export const rails: Edge[][] = [
  [],
  [
    { horizontal: true, at: well[2], lo: well[0], hi: well[1], sign: -1 },
    { horizontal: true, at: well[3], lo: well[0], hi: ramp[0], sign: 1 },
    { horizontal: true, at: well[3], lo: ramp[1], hi: well[1], sign: 1 },
    ...[well[0], well[1]].map((at, i) => ({
      horizontal: false,
      at,
      lo: well[2],
      hi: well[3],
      sign: i ? 1 : -1,
    })),
  ],
  [...stairRails, ...bridgeRails],
]
export const perimeters = [1, 2].map((f) => {
  const outlineRects: AABB[] = f === 1 ? [...slabs[1], well, flight] : [...slabs[2].slice(0, 3), rooflight]
  return outline(outlineRects).flatMap((e) => {
    if (!e.horizontal || e.at !== 29.94) return [e]
    let pieces = trim(e, passage[0], passage[1])
    if (f === 2) {
      for (const x of bridgeDoors) pieces = pieces.flatMap((s) => trim(s, x - 0.83, x + 0.83))
      return pieces.map((s) => ({ ...s, at: serviceLining }))
    }
    return pieces
  })
})
// Heavy interior partitions. The dial room has a cross aisle and two exits.
// The three floor frames share fixed longitudinal bracing posts.
export const partitions: AABB[][] = [
  [],
  [
    [48.7, 49.4, 2.02, 2.24],
    [51.62, 53.22, 2.02, 2.24],
    [40.32, 40.49, 16.2, 17.18],
    [40.32, 40.49, 19.05, 22.24],
    [40.42, 43.06, 16.1, 16.3],
    [45.31, 47.15, 16.1, 16.3],
    [35.52, 36.38, 16.1, 16.32],
    [38.73, 40.42, 16.1, 16.32],
  ],
  [
    ...servicePassages.flatMap(([a, b, lo, hi]): AABB[] => [
      [a, b, 26.28, lo],
      [a, b, hi, 29.94],
    ]),
    [38.15, 38.56, 16.1, 16.3],
  ],
]
// Keep a clear egress line from the stairs. Trays and racks share their centreline.
export const ductRuns = [34.76, 48.96, 59.12]
// Four galvanised trapezes per structural bay. Off-axis to clear the beams.
export const ductHangers = Array.from({ length: 20 }, (_, i) => -26.7 + (i - 1.5) * (7.08 / 4))
export const rackRows = [35.586, 41.38, 45.4, 49.42]
export const frames: AABB[] = []
for (const x of rackRows)
  for (const z of [10.74, 14.22]) frames.push([x - 0.389, x + 0.389, z - 1.16, z + 1.16])
export const furniture: AABB[][] = [
  [],
  [
    ...frames,
    [33, 33.87, 8.42, 13.91],
    [41.42, 46.71, 21.09, 22.19],
    [43.72, 44.42, 20.31, 21.12],
    [52.72, 53.22, -1.23, 1.64],
    [59.28, 60.76, -6.13, -4.62],
  ],
  [
    [32.95, 36.42, 12.24, 13.12],
    [33.63, 35.04, 14.06, 14.84],
    [26.03, 27.61, 26.32, 27.04],
    [15.6, 16.92, 26.3, 26.96],
    [33.579, 35.086, 15.356, 15.979],
  ],
]
export const walls: AABB[][] = [
  [
    [ramp[0] - 0.13, ramp[0], ramp[2], ramp[3]],
    [ramp[1], ramp[1] + 0.13, ramp[2], ramp[3]],
    [ramp[0], ramp[1], ramp[3] - 0.13, ramp[3]],
  ],
  [],
  [],
]
for (const f of [1, 2]) {
  walls[f].push(
    ...perimeters[f - 1].map((e) => bounds(e)),
    ...rails[f].map((e) => bounds(e, 0.04)),
    ...partitions[f],
    ...furniture[f]
  )
  walls[f].push(
    [flight[0] - 0.14, flight[0], flight[2], flight[3]],
    [flight[1] - 0.03, flight[1] + 0.06, flight[2], flight[3]]
  )
}
walls[1].push(...walls[0].slice(0, 2).map(([a, b, , d]): AABB => [a, b, well[2], d]))
// Block the blind end of the stair undercroft on the lower storey.
walls[1].push([32.84, 35.52, 26.28, 26.42])
for (const x of [ramp[0] - 0.13, ramp[1] + 0.13]) walls[0].push([x - 0.084, x + 0.084, -12.85, -12.25])
for (const boxes of walls) boxes.push([42.469, 43.754, 37.4, 38.157])
