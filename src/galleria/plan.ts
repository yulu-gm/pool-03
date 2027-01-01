import type { AABB } from '../plan.ts'
import { below, lowerRuns, marketLevel, subwayWalls, south, spindle, throat } from './marketPlan.ts'

// Building grid in metres. The shopping centre was built against the east
// retaining wall of B1. The transverse passage is a light and sound lock.
export const CX = 106,
  CZ = -9,
  JOIN = 62.12,
  UP = 5.2,
  roofHeight = 17.76,
  PORT = 1.6,
  LINTEL = 2.68
export const W = 22,
  D = 13,
  VOID = 16,
  EDGE = 7.4,
  BAY = 8.8
export const startX = JOIN - CX
export const entry: AABB[] = [
  [startX, -37, -PORT, PORT],
  [-37, -33, -PORT, 5.6],
  [-33, -22, 2.4, 5.6],
]
export const serviceWall = (x: number, z: number) => Math.abs(x - JOIN) < 0.0001 && Math.abs(z + 30) < 0.0001
export const flights = [
  // The stationary escalators share a return housing. The east stair has
  // a single, level rest landing at tread fifteen.
  { side: -1, lo: 5.6, hi: 16, half: 1.72, v: -5.2, steps: 26, landing: 0 },
  { side: 1, lo: 5.6, hi: 16, half: 1.6, v: 5.2, steps: 30, landing: 1.4 },
]
export const widthOf = (s: (typeof flights)[number]) => (s.hi - s.lo - s.landing) / s.steps
export const stairAt = (x: number, z: number, margin = 0) =>
  flights.find(
    (t) =>
      t.side * (x - CX) >= t.lo - margin &&
      t.side * (x - CX) <= t.hi + margin &&
      Math.abs(z - CZ - t.v) < t.half
  )
export function levelAt(x: number, z: number, deck: number) {
  if (!deck && below(x - CX, z - CZ)) return marketLevel(x - CX, z - CZ)
  const t = stairAt(x, z)
  if (!t) return deck ? UP : 0
  let d = (x - CX) * t.side - t.lo
  const halfway = (t.hi - t.lo - t.landing) * 0.5
  if (t.landing && d >= halfway) {
    if (d < halfway + t.landing) return UP * 0.5
    d -= t.landing
  }
  return (UP * Math.min(t.steps, 1 + Math.floor(d / widthOf(t) + 1e-7))) / t.steps
}
export function mallZone(x: number, z: number, deck: number) {
  const u = x - CX,
    v = z - CZ
  if (!deck && below(u, v))
    return u > 27.9 && u < 32.1 && v < 24 ? '潮汐广场 · 南扶梯' : '潮汐广场 · 地下商街'
  if (u < -22 && !deck) return 'B1 · 商场联络道'
  if (u > 22) return deck ? (u > 26 ? '潮汐影院 · 放映厅' : '潮汐影院 · 售票厅') : '潮汐广场 · 百货部'
  const t = stairAt(x, z)
  if (t) return t.side < 0 ? '潮汐广场 · 扶梯' : '潮汐广场 · 东梯'
  if (deck) return v < -12.8 ? '潮汐广场 · 美食庭院' : '潮汐广场 · 二层回廊'
  if (v < -13) return u < 0 ? '潮汐广场 · 冲印店' : '潮汐广场 · 唱片行'
  if (v > 13) return '潮汐广场 · 游艺厅'
  return '潮汐广场 · 喷泉大厅'
}
export const inMall = (x: number) => x > JOIN
export const mallBounds = (x: number, z: number) => x >= 61.9 && x < CX + 38 && z > CZ - 21 && z < CZ + south
export const columns = [-16.52, -8.4, 0, 8.4, 16.52]
export const palms = [
  [-12.7, 5.48],
  [12.7, -5.48],
  [-18.7, -9.82],
  [18.7, 9.82],
]
export const seats = [
  [-9.35, 5.48],
  [9.35, -5.48],
  [-3.84, -9.18],
  [3.84, 9.18],
]
export const trees = [
  [-14, -8.36],
  [14, 8.36],
  [11, -8.36],
  [-11, 8.36],
]
export const liftZ = -1.51
export const payphone = [-36.986, 3.914] as const
export const directory = [-18.94, 1.71]
export const lab = [-8.8, -16.56]
export const marquees = [
  [-5.41, -7.885],
  [6.21, 7.882],
]
export const ticket = [24.27, 0]
export const lightBox = [-8.8, 1.155, -16.34] as const
export const projector = [24.06, 1.15, 0] as const
export const pickup = [8.8 - 0.696, 1.31, -20.563 - 0.071] as const
export const recordBells = [1.743, 4.624, 7.914]
// The upper-deck take starts on the same traffic lane as a natural
// arrival by lift. Neither it nor the view links advance the case.
export const closingTake = {
  camera: [CX + 11.52, CZ - 10.259, 1.5708, 0.113, 1],
  float: [-2.647, -10.246],
} as const
// A walk-in view at the rim of the basin, outside the route of the
// returning float. This is a camera entrance only, not a cinematic.
export const floorTake = {
  camera: [CX - 4.41, CZ - 0.23, 1.978, 0.128, 0],
  float: [-17.49, 3.82],
} as const
export const home: [number, number] = [12.32, -1.126]
// The vanished stage crew's chalk marks. The projection, the tread
// stains and the actual return trip use this same line, in metres.
export const returnRun: [number, number][] = [
  home,
  [4.31, -4.21],
  [-3.52, -4.21],
  [-4.14, -2.215],
  [-5.16, 0.21],
  [-17.41, 3.884],
]
export const displays = [-8.8, 0, 8.8]
export const counters = [-8.8, 0, 8.8]
export const tables = [
  [-10, -14.16],
  [-6.88, -15.58],
  [-3.28, -14.25],
  [0.1, -15.71],
  [3.6, -14.27],
  [7.35, -15.55],
  [10.4, -13.94],
]
export const cartons = [
  [24.33, 12.48],
  [26.245, 12.48],
  [31.8, -12.45],
  [33.736, -12.45],
]
export const racks = [
  [25, -6],
  [25, 6],
  [28.8, -8.8],
  [28.8, 8.8],
  [31.6, -5],
  [31.6, 5],
  [34, 0],
]
export const records = [
  [6.14, -16.88],
  [8.81, -17.92],
  [11.52, -16.88],
]
export const games = [
  [5.45, 15.6],
  [5.45, 17.18],
  [5.45, 18.76],
  [12.14, 15.42],
  [12.14, 17.16],
  [12.14, 18.9],
]
export const arcadeTables = [
  [8.92, 16.23],
  [8.92, 19.25],
]
export const photoDesk = [-8.8, -16.63]
export const rails: AABB[] = [
  [-16, 16, -7.46, -7.34],
  [-16, 16, 7.34, 7.46],
  [-16.06, -15.94, -7.4, -6.92],
  [-16.06, -15.94, -3.48, 7.4],
  [15.94, 16.06, -7.4, 3.6],
  [15.94, 16.06, 6.8, 7.4],
]
export function tenantOpen(f: number, sign: number, i: number) {
  return f ? sign < 0 && Math.abs(i) < 2 : sign < 0 ? Math.abs(i) === 1 : i === 1
}
export const shops = [
  ['CARAVEL', 'ONE HOUR PHOTO', 'linden', 'SIDE B', 'Pacific Travel'],
  ['DANVERS', 'MARINA', 'CLOCKWORK', 'PLAYLAND', 'SHORE OPTICAL'],
  ['HARBOR BOOKS', 'GULL GRILL', 'VESUVIO', 'ORANGE GROVE', 'KITE & CO.'],
  ['OAK & IRON', 'CASCADE', 'BRIDAL', 'Radio Centre', 'BAY SPORT'],
]
export const stallWidth = 2.72
export const displayDepth = 1.285
export const mallWalls: AABB[][] = [[], []]
function solid(f: number, x: number, z: number, w: number, d: number) {
  mallWalls[f].push([x - w / 2, x + w / 2, z - d / 2, z + d / 2])
}
// The last jamb projects beyond the sightline of the parking doors.
// Stop submitting the other wing only after passing the return.
export const returnEnd = -35.388
export const turnAway = CX + returnEnd + 0.19
export const mallInView = (x: number, z: number, groundFloor: boolean) =>
  x > JOIN - 0.25 || (x > 31 && z < 5.7 && z > -30.46 && groundFloor)
export function garageInView(x: number, z: number) {
  // The west subway stairs turn below the garage, even at the same X.
  if (x > JOIN && z >= CZ + lowerRuns[1].end) return false
  return x < turnAway || (x < CX - 32.76 && z < CZ + 2.39)
}
export const passages: AABB[] = [
  [startX, -33, -1.79, -1.6],
  [startX, -37, 1.6, 1.79],
  [-37.19, -37, 1.6, 5.6],
  [-37, -36.6, 5.6, 5.79],
  [-33.4, -22, 5.6, 5.79],
  [-33, -32.81, -1.6, 2.21],
  [returnEnd, -22, 2.21, 2.4],
]
mallWalls[0].push(...passages, ...subwayWalls)
mallWalls[1].push(...rails)
for (let f = 0; f < 2; f++) {
  const w = (x: number, z: number, b: number, d: number) => solid(f, x, z, b, d)
  // Common concourse, cinema and the old department store.
  w(-22.1, -5.3, 0.2, 15.4)
  w(-22.1, 9.3, 0.2, 7.4)
  if (f) w(-22.1, 4, 0.2, 3.2)
  w(22, 0, 0.24, f ? 12.8 : 10)
  for (const s of [-1, 1]) {
    w(22, 11.67 * s, 0.24, 2.66)
    if (!f && s > 0) {
      for (const d of [-1, 1]) w(spindle + d * (4 + throat / 2), 13.09, 8 - throat, 0.18)
    } else w(30, 13.09 * s, 16, 0.18)
    w(0, 21.09 * s, 44, 0.18)
    w(21.99, 17 * s, 0.2, 8)
    w(-21.99, 17 * s, 0.2, 8)
    for (const x of columns) w(x, 7.98 * s, 0.73, 0.73)
    for (let i = -2; i <= 2; i++) {
      const x = BAY * i,
        open = tenantOpen(f, s, i)
      if (open && f) continue
      if (open) {
        const m = (BAY - stallWidth) / 2
        for (const j of [-1, 1]) {
          const offset = (displayDepth - 0.105) / 2
          w(x + (j * (BAY - m)) / 2, (13 + offset) * s, m, displayDepth + 0.105)
        }
        for (const j of [-1, 1]) w(x + (j * BAY) / 2, 17 * s, 0.18, 8)
      } else w(x, 13 * s, BAY, 0.21)
    }
  }
  w(38.09, 0, 0.18, 26)
  for (const t of flights) {
    const u = (t.side * (t.hi + t.lo)) / 2,
      len = t.hi - t.lo
    for (const j of [-1, 1]) w(u, t.v + j * (t.half - 0.073), len + 0.22, 0.18)
    if (t.side < 0) w(u, t.v, len + 0.19, 0.27)
    if (!f) w(t.hi * t.side, t.v, 0.2, t.half * 2)
  }
}
for (const [x, z] of palms) solid(0, x, z, 2.02, 2.02)
for (const [x, z] of seats) solid(0, x, z, 2.82, 0.65)
for (const [x, z] of trees) solid(1, x, z, 1.24, 1.24)
for (const [x, z] of marquees) solid(1, x, z, 1.123, 0.442)
for (const [x, z] of tables) solid(1, x, z, 2.08, 1.17)
for (const [x, z] of cartons) solid(0, x, z, 1.878, 0.589)
for (const [x, z] of racks) solid(0, x, z, 0.994, 2.65)
for (const [x, z] of records) solid(0, x, z, 1, 3.42)
for (const [x, z] of games) solid(0, x, z, 1, 0.82)
for (const [x, z] of arcadeTables) solid(0, x, z, 0.978, 1.805)
solid(0, photoDesk[0], photoDesk[1], 5.94, 0.94)
solid(0, -8.8, -20.48, 8.74, 1.04)
solid(0, 8.8, -20.56, 8.74, 0.88)
solid(0, 35.82, 0, 1.16, 13.7)
solid(0, payphone[0] + 0.275, payphone[1], 0.55, 1.76)
solid(0, directory[0], directory[1], 0.46, 2.12)
solid(1, ticket[0], ticket[1], 1.86, 4.98)
solid(1, 0, -19.41, 26.4, 3.18)
for (const s of [-1, 1]) {
  solid(1, s * 13.2, -17, 0.17, 8)
  solid(1, 32, s * 10.7, 12, 0.18)
}
solid(1, 26, 0, 0.26, 15.7)
for (let i = 0; i < 8; i++) {
  for (const s of [-1, 1]) solid(1, 27.6 + i * 1.025, 4.38 * s, 0.49, 6.42)
}
// Stepped proxy follows the octagonal fountain coping and leaves the
// diagonal passage clear at the foot of each flight.
for (let k = -10; k <= 10; k++) {
  const d = 2.86
  solid(0, 0, (k * d) / 10, 2 * Math.min(d, d * 1.414 - Math.abs((k * d) / 10)), d / 10)
}
export const mallColliders = mallWalls.map((list) =>
  list.map(([a, b, c, d]): AABB => [a + CX, b + CX, c + CZ, d + CZ])
)
export const mallShots = [
  [CX - 9.36, CZ - 2.93, -1.777, 0.041, 0],
  [CX - 16.54, CZ - 1.66, -1.72, -0.161, 1],
  [CX + 22.528, CZ - 1.017, -2.277, -0.042, 1],
  [CX - 7.86, CZ - 14.546, 0.326, -0.131, 0],
  [59.43, CZ - 0.27, -1.69, 0.0, 0],
  [CX + 12.28, CZ - 11.17, 1.17, -0.066, 1],
  [CX + 9.677, CZ + 17.731, 0.61, -0.324, 0],
  [CX + 26.3, CZ + 10.284, -0.619, -0.127, 0],
  [CX + 7.626, CZ - 14.752, -0.204, -0.114, 0],
  [CX - 35.44, CZ + 29, -Math.PI / 2, -0.119, 0],
  [CX + spindle, CZ + 29.026, 0, 0.009, 0],
  [CX - 17.357, CZ + 4.658, -1.387, 0.17, 0],
] as const
