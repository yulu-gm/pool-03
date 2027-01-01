import { type Joinery, k } from '../../../galleria/kit.ts'
import { type Survey, type XYZ, type XZ, rect } from '../../shared/space.ts'
import { byId, paths } from '../plan.ts'
import { bronze, dark, ivory, rubber, sides, solid, steel, teal, wells } from './fabric.ts'
import { pipes } from './ceiling.ts'

type Flight = 'J' | 'L' | 'M'
const half = 1.10, width = 2 * half
const roof = (tag: Flight, i: number) => tag === 'M' ? -0.77 : tag === 'J' ? 2.96 : i < 2 ? 3.92 : 8.84
const bearing = ([x,, z]: XYZ, [u,, v]: XYZ): XZ => [Math.sign(u - x), Math.sign(v - z)]

function steps(g: Joinery, length: number, rise: number) {
  const stepCount = Math.ceil(Math.abs(rise) / 0.176)
  const depth = length / stepCount, h = rise / stepCount
  const uphill = h > 0, sign = Math.sign(h)
  for (let j = 0; j < stepCount; j++) {
    const y = h * (uphill ? j + 1 : j), x = j * depth
    const lip = uphill ? x : x + depth
    g.flat(x, x + depth, -half, half, y, 0xb1ac9b, k.stone)
    g.wall(lip, y - Math.abs(h) / 2, 0, width, Math.abs(h), -sign * Math.PI / 2, 0x988f7e, k.cement)
    g.box(lip + sign * 0.017, y - 0.006, 0, 0.046, 0.019, width - 0.088, 0x887f6c, k.stainless, 31)
    g.box(lip + sign * 0.027, y + 0.004, 0, 0.016, 0.004, width - 0.157, rubber, k.rubber, 16)
    g.flat(lip + sign * 0.066 - 0.011, lip + sign * 0.066 + 0.011, -half + 0.169, half - 0.169,
      y + 0.002, 0x615e52, k.rubber)
  }
  // A solid concrete waist runs beneath both levels of nosing.
  g.panel([0, -0.338, -half], [length, rise - 0.338, -half],
    [length, rise - 0.338, half], [0, -0.338, half], 0x8e8776, k.cement)
}

// Wall plane at +Z = 0, with the visible face looking inward. Both rails
// and the nosing follow the same pitch as the walking support.
function side(g: Joinery, s: Survey, tag: Flight, length: number, rise: number, top: number) {
  const start = -length / 2, end = length / 2, low = Math.min(0, rise) - 0.363
  const h = top - low
  if (h > 0) {
    solid(g, s, 'shaft:' + tag, 0, -0.092, length, 0.184, low, top)
    g.front(0, (low + top) / 2, 0, length, h, tag === 'J' ? 0xaaa795 : 0xb7b4a3, k.cement)
    const lap = Math.abs(g.vector([1, 0, 0])[2]) > 0.5 ? 0.002 : 0
    g.box(0, top - 0.094, 0.023, length, 0.188 + lap, 0.047, 0x888777, k.enamel, 33)
  }
  if (tag !== 'M' || top > Math.max(0, rise) + 1.21) {
    const stripe = (a: number, b: number, c: number, z: number) =>
      g.panel([start, a, z], [end, a + rise, z], [end, b + rise, z], [start, b, z], c, k.enamel)
    stripe(0, 1.12, tag === 'L' ? 0x757f75 : 0x657973, 0.002)
    stripe(0, 0.168, dark, 0.005)
    stripe(1.168, 1.214, tag === 'J' ? bronze : teal, 0.003)
    stripe(1.249, 1.261, steel, 0.003)
  }
  const wallSet = tag !== 'M'
  const offset = wallSet ? 0.099 : 0.056
  const trim = tag === 'J' ? 0.245 : 0
  const a = start + trim, b = end - trim
  solid(g, s, 'rail:' + tag, 0, offset / 2 + 0.018, b - a, offset + 0.045,
    Math.min(0, rise) - 0.085, Math.max(0, rise) + 1.08, true)
  const n = Math.max(1, Math.ceil((b - a) / 1.252))
  g.detail(5, () => {
    const rail = (z: number, height: number, r: number, color: number) =>
      g.rod([a, height, z], [b, height + rise, z], r, color, k.stainless, 8, r, true)
    rail(offset, 1.046, 0.038, 0xa39577)
    if (!wallSet) {
      rail(offset, 0.62, 0.025, steel)
      rail(offset, 0.20, 0.025, steel)
    }
    for (let j = 0; j < n; j++) {
      const f = (j + 0.5) / n, x = a + f * (b - a), y = rise * f
      if (!wallSet) {
        g.box(x, y + 0.456, offset, 0.051, 1.123, 0.051, 0x515951, k.steel, 15)
        g.box(x, y + 1.007, offset, 0.079, 0.028, 0.069, bronze, k.brass, 47)
      } else {
        g.box(x, y + 0.937, 0.017, 0.084, 0.144, 0.026, steel, k.steel, 61)
        g.box(x, y + 0.941, 0.064, 0.031, 0.032, 0.104, dark, k.steel, 63)
        g.box(x, y + 0.99, offset, 0.032, 0.084, 0.032, steel, k.steel, 15)
        for (const u of sides) g.front(x, y + 0.937 + 0.049 * u, 0.032, 0.011, 0.011, dark, k.steel)
      }
    }
    if (tag === 'J') {
      // Heavy low bump rail, dented and patched at pallet height.
      g.box(0, 0.28, 0.044, b - a, 0.186, 0.088, 0x575c57, k.rubber)
      for (const u of sides) g.box(0, 0.28 + 0.047 * u, 0.086, b - a - 0.032, 0.018, 0.015, dark, k.rubber)
      for (const x of [a, b]) g.rod([x, 1.046, 0], [x, 1.046, offset], 0.038, steel, k.stainless, 8)
      for (let x = a + 0.334; x < b; x += 1.402) {
        g.box(x, 0.28, 0.088, 0.078, 0.182, 0.021, 0x807767, k.steel)
        for (const u of sides) g.front(x, 0.28 + u * 0.063, 0.101, 0.019, 0.019, 0x4c473d, k.steel)
      }
    }
  })
}

function turn(g: Joinery, s: Survey, tag: Flight, i: number, incoming: XZ, outgoing: XZ) {
  const [x, y, z] = paths[tag][i], cap = roof(tag, i)
  s.support({ id: tag + ':landing', tag, y, ...rect(x, z, width, width) })
  g.flat(x - half, x + half, z - half, z + half, y, 0xb2aa98, k.tile)
  if (tag !== 'M') g.flat(x - half, x + half, z - half, z + half, cap, 0xc3bda8, k.cement, true)
  // Only the outside pair of edges carries a wall. Filling the diagonals
  // here would squeeze the two right-angle turns under the phone lobby.
  for (const [u, v] of [incoming, [-outgoing[0], -outgoing[1]]])
    g.place(x + u * half, y, z + v * half, Math.atan2(-u, -v), () => side(g, s, tag, width, 0, cap - y))
}

function route(g: Joinery, s: Survey, tag: Flight) {
  const path = paths[tag]
  const directions = path.slice(1).map((p, i) => bearing(path[i], p))
  const corners = new Set<number>()
  for (let i = 1; i < directions.length; i++) {
    const before = directions[i - 1], after = directions[i]
    if (before[0] === after[0] && before[1] === after[1]) continue
    corners.add(i)
    turn(g, s, tag, i, before, after)
  }
  for (const [i, [dx, dz]] of directions.entries()) {
    const [x, y, z] = path[i], [u, h, v] = path[i + 1]
    const lead = corners.has(i) ? half : 0, tail = corners.has(i + 1) ? half : 0
    const a = x + lead * dx, b = z + lead * dz
    const run = Math.hypot(u - x, v - z) - lead - tail, rise = h - y, cap = roof(tag, i)
    const extents = rect(a + dx * run / 2, b + dz * run / 2, dx ? run : width, dz ? run : width)
    s.support({
      id: tag + (rise ? ':stair' : ':landing'), tag, ...extents,
      y: dx < 0 || dz < 0 ? h : y, dx: dx * rise / run, dz: dz * rise / run,
    })
    g.place(a, y, b, -Math.atan2(dz, dx), () => {
      if (rise) steps(g, run, rise)
      else g.flat(0, run, -half, half, 0, tag === 'J' ? 0x98937f : 0xafaa9b, tag === 'J' ? k.cement : k.tile)
      if (tag !== 'M') g.flat(0, run, -half, half, cap - y, 0xbab6a7, k.cement, true)
      g.place(run / 2, 0, -half, 0, () => side(g, s, tag, run, rise, cap - y))
      g.place(run / 2, rise, half, Math.PI, () => side(g, s, tag, run, -rise, cap - h))
      if (tag === 'J') {
        for (const t of sides) {
          g.flat(0, run, t * 0.832 - 0.044, t * 0.832 + 0.044, 0.002, 0x9a7742, k.enamel)
          g.flat(0, run, t * 0.766 - 0.011, t * 0.766 + 0.011, 0.002, 0x5c564a, k.enamel)
        }
        g.place(run / 2, 0, 0, 0, () => pipes(g, run, cap, 0.62))
      }
    })
  }
}

export function* stairs(g: Joinery, s: Survey): Generator<void> {
  for (const tag of ['J', 'L', 'M'] as const) {
    g.group('flight:' + tag)
    route(g, s, tag)
    if (tag === 'L') {
      // Higher room of the stairs begins beyond the overhanging M2 slab.
      const [x,, z] = paths.L[2], low = roof(tag, 1), high = roof(tag, 2)
      g.wall(x - half, (high + low) / 2, z, width, high - low, Math.PI / 2, ivory, k.cement)
    }
    if (tag === 'M') {
      // The rest of this ceiling is the actual underside of the phone
      // slab. Continue it to the threshold below the adjoining court.
      const x0 = byId.phone.right, x1 = paths.M[5][0] + half
      const y = roof(tag, 0), z0 = paths.M[6][2] - half, z1 = paths.M[6][2] + half
      g.flat(x0, x1, wells.phone.z0, z1, y, 0xaaa697, k.cement, true)
      g.flat(x1, paths.M[7][0], z0, z1, y, 0xaaa697, k.cement, true)
    }
    yield
  }
}
