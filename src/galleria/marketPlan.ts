import type { AABB } from '../plan.ts'

// Section through the 1960s shopping subway. All dimensions are relative
// to the fountain. It loops back to the south side of the department
// store, with a complete visual and physical break to the arcade above.
export const invert = -4.4,
  riser = -invert / 26,
  lobby = -20 * riser,
  alley = 29,
  west = -31.48,
  east = 34.72,
  north = 22.8,
  south = 35.2,
  top = 14.9,
  toe = 23.7,
  pairs = 22,
  lowerReturn = 0.642,
  upperReturn = 0.31,
  beltRadius = 0.337,
  skirtEdge = 0.211,
  curbEdge = 1.392,
  spindle = 30,
  throat = 2,
  pier = 2.18,
  halfPier = 0.289,
  moduleWidth = 4.096
export const vending = { x: -28.438, z: 31.283 }
export const shafts = Array.from({ length: 14 }, (_, i) => -28 + moduleWidth * i)
export const lowerRuns = [
  { begin: 8.28, end: 11.88, across: false, y: 0, steps: 12 },
  { begin: 14.3, end: 16.7, across: false, y: -12 * riser, steps: 8 },
  { begin: -33.4, end: west, across: true, y: lobby, steps: 6 },
] as const

// Ramps, collisions and map all reference the same breaks. The 3.2 m
// stairs finish against the open end of the first row of storefronts.
export const subwaySlabs: AABB[] = [
  [-36.6, -33.4, 5.6, 30.6],
  [-33.4, west, 27.4, 30.6],
  [west, east, north, south],
  [spindle - throat, spindle + throat, 13, north],
]
export const subwayWalls: AABB[] = [
  [vending.x - 0.849, vending.x + 0.006, vending.z - 0.509, vending.z + 0.509],
  [east - 0.222, east, alley - 1.138, alley + 1.138],
  [-36.78, -36.6, 5.6, 30.78],
  [-33.4, -33.22, 5.6, 27.4],
  [-36.6, west, 30.6, 30.78],
  [-33.4, west, 27.22, 27.4],
  [west - 0.18, west, north, 27.4],
  [west - 0.18, west, 30.6, south],
  [west, spindle - throat, north - 0.18, north],
  [spindle + throat, east, north - 0.18, north],
  [west, east, south, south + 0.18],
  [east, east + 0.18, north, south],
  [spindle - throat - 0.18, spindle - throat, 13, north],
  [spindle + throat, spindle + throat + 0.18, 13, north],
  [
    spindle - skirtEdge,
    spindle + skirtEdge,
    top - upperReturn - beltRadius - 0.06,
    toe + lowerReturn + beltRadius + 0.06,
  ],
  [spindle - throat - 0.18, spindle - throat, north, 26.258],
  [spindle + throat, spindle + throat + 0.18, north, 26.258],
  [spindle - throat, spindle - 0.932, 13, 13.176],
  [spindle + 0.932, spindle + throat, 13, 13.176],
]
// Side walls sit beyond the rails, with a closed skirt on the outside.
for (const side of [-1, 1]) {
  const z = alley + side * pier
  for (const x of shafts) subwayWalls.push([x - halfPier, x + halfPier, z - halfPier, z + halfPier])
  const wall = side < 0 ? north : south
  subwayWalls.push([
    shafts[0],
    shafts.at(-1)!,
    Math.min(wall, wall - side * 0.396),
    Math.max(wall, wall - side * 0.396),
  ])
  const at = spindle + side * throat,
    q = spindle + side * curbEdge
  subwayWalls.push([
    Math.min(q, at),
    Math.max(q, at),
    top - upperReturn - beltRadius - 0.049,
    toe + lowerReturn + beltRadius + 0.049,
  ])
}
export function below(u: number, v: number) {
  return v > north || (u < -33.39999 && v > 5.6) || (v > 13 && Math.abs(u - spindle) < throat)
}
export function marketLevel(u: number, v: number) {
  if (u < -33.4 && v < 30.61) {
    if (v < 5.6) return 0
    for (const t of lowerRuns) {
      if (t.across) break
      if (v < t.begin) return t.y
      if (v < t.end) return t.y - riser * (Math.floor((v - t.begin) / 0.3 + 1e-7) + 1)
    }
    return lobby
  }
  if (u < west && v > 27.39) return lobby - riser * (Math.floor((u + 33.4) / 0.32 + 1e-7) + 1)
  if (Math.abs(u - spindle) < throat && v < toe) {
    return Math.min(0, invert + 0.2 * (Math.floor((toe - v) / 0.4 + 1e-7) + 1))
  }
  return invert
}

export function subStair(u: number, v: number) {
  if (v < 8) return
  if (Math.abs(u - spindle) < throat && v > top - 0.22 && v < toe + 0.22)
    return { alongX: false, tread: 0.4, metal: true }
  if (Math.abs(u + 35) < 1.6 && ((v > 8.06 && v < 12.1) || (v > 14.08 && v < 16.92)))
    return { alongX: false, tread: 0.3, metal: false }
  if (u > -33.62 && u < west + 0.22 && Math.abs(v - alley) < 1.6)
    return { alongX: true, tread: 0.32, metal: false }
}
