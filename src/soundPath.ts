// The shortest open-air path and the quieter structure-borne path serve
// different purposes. Only the former points toward the last audible door.
import { type AABB, type Plan } from './plan.ts'
import { perimeters, bounds, partitions, slabs, well, rooflight, bridgeDoors, inBounds } from './levels.ts'
import { stairFloor, STOREY } from './towers.ts'
import { obscured } from './visibility.ts'
import type { Ear, EmitterPosition } from './acoustics.ts'
import { fade } from './transfer.ts'

const { max, min, round, hypot, cos, sin, floor } = Math
const dx = 0.4,
  W = 192,
  H = 280,
  area = W * H,
  count = area * 3
const maxCost = 1160
const row = (z: number) => round((z + 64) / dx)
const col = (x: number) => round((x + 12) / dx)
const cell = (x: number, z: number, f: number) => col(x) + row(z) * W + area * f
const posX = (i: number) => (i % W) * dx - 12
const posZ = (i: number) => floor((i % area) / W) * dx - 64
const unit = [1, -1, W, -W, W + 1, W - 1, 1 - W, -W - 1]

export function soundPaths(plan: Plan) {
  // Use the same wall spans as walking. Rails and furniture on the upper
  // floors are not slab-to-slab walls. The looping stair serves all decks.
  const shaft: AABB[] = plan.walls.filter(
    ([a, b, c, d]) => a >= 36.375 && b <= 50.12 && c >= 29.91 && d <= 40.79
  )
  const walls = [
    plan.walls,
    ...[1, 2].map((f) => [...perimeters[f - 1].map((e) => bounds(e)), ...partitions[f], ...shaft]),
  ]
  const solid = new Uint8Array(count)
  const links = new Map<number, number[]>()
  const extra: AABB[] = [well, rooflight]
  const levels = [[], [...slabs[1], ...extra], [...slabs[2], rooflight]]
  for (let f = 0; f <= 2; f++) {
    for (let j = 0; j < area; j++) {
      const x = posX(j),
        z = posZ(j)
      const outside = x < -9.99 || x > 62.11 || z < -60 || z > 44.31
      const above = f > 0 && !stairFloor(x, z) && !levels[f].some((r) => inBounds(x, z, r, 0.043))
      if (outside || above) solid[f * area + j] = 1
    }
    for (const [x, X, z, Z] of walls[f]) {
      if (X - x < 0.26 && Z - z < 0.26) continue
      for (let j = max(0, row(z)); j <= min(H - 1, row(Z)); j++)
        for (let i = max(0, col(x)); i <= min(W - 1, col(X)); i++) solid[f * area + j * W + i] = 1
    }
  }
  function nearest(x: number, z: number, f: number) {
    if (col(x) < 0 || col(x) >= W || row(z) < 0 || row(z) >= H || f < 0 || f > 2) return -1
    const anchor = cell(x, z, f)
    if (!solid[anchor]) return anchor
    let best = Infinity,
      id = -1
    for (let radius = 1; radius <= 3 && id < 0; radius++)
      for (let j = -radius; j <= radius; j++)
        for (let i = -radius; i <= radius; i++) {
          const idx = anchor + i + j * W
          if (solid[idx] !== 0 || floor(idx / area) !== f) continue
          const sq = (x - posX(idx)) ** 2 + (z - posZ(idx)) ** 2
          if (sq < best) {
            best = sq
            id = idx
          }
        }
    return id
  }
  function join(x: number, z: number, a: number, b: number) {
    const u = nearest(x, z, a),
      v = nearest(x, z, b)
    if (u < 0 || v < 0) return
    links.set(u, [...(links.get(u) ?? []), v])
    links.set(v, [...(links.get(v) ?? []), u])
  }
  for (const x of [40.11, 42.1, 44.4, 46.1])
    for (const z of [31.44, 35.41, 38.55]) {
      join(x, z, 0, 1)
      join(x, z, 1, 2)
    }
  for (const z of [-17, -12.3, -8.1]) for (const x of [53.43, 55.86, 58.13]) join(x, z, 0, 1)
  for (const z of [16.86, 20.71, 25.65]) join(36.87, z, 1, 2)
  for (const x of bridgeDoors) for (const z of [31.04, 34.62, 36.31]) join(x, z, 0, 2)
  join(15.37, 35.3, 0, 2)
  const dist = new Uint16Array(count),
    from = new Int32Array(count),
    queue = new Int32Array(count)
  let size = 0,
    origin = -1,
    visited = 0
  function relax(j: number, cost: number, parent: number) {
    if (cost >= dist[j] || cost > maxCost) return
    dist[j] = cost
    from[j] = parent
    // Pack cost and cell index for a stable, allocation-free priority queue.
    const v = cost * count + j
    let i = ++size
    while (i > 1 && queue[i >> 1] > v) {
      queue[i] = queue[i >> 1]
      i >>= 1
    }
    queue[i] = v
  }
  function flood(start: number) {
    origin = start
    size = visited = 0
    dist.fill(65535)
    relax(start, 0, start)
    while (size > 0) {
      const item = queue[1],
        last = queue[size--]
      let k = 1
      while (k * 2 <= size) {
        let j = k * 2
        if (j < size && queue[j + 1] < queue[j]) j++
        if (queue[j] >= last) break
        queue[k] = queue[j]
        k = j
      }
      queue[k] = last
      const node = item % count,
        cost = (item - node) / count
      if (cost !== dist[node]) continue
      visited++
      for (let j = 0; j < 8; j++) {
        const dest = node + unit[j]
        if (solid[dest]) continue
        if (j > 3 && (solid[node + unit[j & 1]] || solid[node + (j < 6 ? W : -W)])) continue
        relax(dest, cost + (j < 4 ? 10 : 14), node)
      }
      const gates = links.get(node)
      if (gates)
        for (const link of gates)
          relax(link, cost + round(((Math.abs(link - node) / area) * STOREY * 10) / dx), node)
    }
  }
  function trace(ear: Ear, signal: EmitterPosition) {
    const deck = max(0, min(2, ear.deck || 0)),
      y = ear.y || 0
    const x = signal.x - ear.x,
      z = signal.z - ear.z,
      dy = signal.y - y
    const d = hypot(x, z, dy),
      f = signal.deck
    const cx = cos(ear.yaw),
      sz = sin(ear.yaw),
      range = max(d, 1.14)
    const pan = (x * cx - z * sz) / range,
      ahead = (-z * cx - x * sz) / range
    const direct =
      deck === f && (d < 1.22 || !obscured(walls[deck], ear.x, ear.z, signal.x, signal.z, -0.023))
    if (direct || d > 46)
      return { direct, d, path: d, pan, ahead, open: direct ? 1 : 0, via: [signal.x, signal.z] }
    const a = nearest(ear.x, ear.z, deck),
      b = nearest(signal.x, signal.z, f)
    if (a >= 0 && b >= 0) {
      if (a !== origin) flood(a)
      if (dist[b] <= maxCost) {
        // Trace back to the first point visible from the listener.
        // For a bend, incidence is through the opening, not the wall.
        let i = b
        while (
          i !== a &&
          (floor(i / area) !== deck || obscured(walls[deck], ear.x, ear.z, posX(i), posZ(i), -0.02))
        )
          i = from[i]
        const toX = posX(i) - ear.x,
          toZ = posZ(i) - ear.z
        const distance = max(hypot(toX, toZ), 0.83)
        const path = max(d, dist[b] * dx * 0.1)
        const turns = min(1, 0.45 + 0.6 * fade(0, 4, path - d) + 0.28 * +(deck !== f))
        const weight = turns * fade(0.4, 1.8, distance)
        const bearing = (1 - weight) * pan + (weight * (toX * cx - toZ * sz)) / distance
        const face = (1 - weight) * ahead - (weight * (toZ * cx + toX * sz)) / distance
        const open = (1 - 0.746 * fade(1.3, 15, path - d)) * (deck === f ? 0.815 : 0.614)
        return { direct, d, path, pan: bearing, ahead: face, open, via: [posX(i), posZ(i)] }
      }
    }
    return { direct, d, path: max(d + 21, d * 1.8), pan: pan * 0.28, ahead, open: 0, via: [] }
  }
  return { trace, stats: () => ({ visited, origin, gates: links.size }) }
}
