// Cross-check the actual drawn surfaces against the swept body. This
// complements routes.mjs, which exercises the collision supports and links.
import assert from 'node:assert/strict'
import { modules } from '../modules.mjs'

const { Joinery, geometry, paths, byId, rooms, wells, Ground } = await modules(`
  export { Joinery } from './src/galleria/kit.ts'
  export { geometry } from './src/v7/mall/geometry.ts'
  export { paths, byId, rooms } from './src/v7/mall/plan.ts'
  export { wells } from './src/v7/mall/shell/fabric.ts'
  export { Ground } from './src/v7/shared/body.ts'
`)

const blocks = [], supports = [], cells = new Map()
const key = (x, z) => Math.floor(x) + 4096 * Math.floor(z)
const kit = new Joinery(({ ix, pos, tag }) => {
  for (let i = 0; i < ix.length; i += 3) {
    const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3
    const x = pos[a], y = pos[a + 1], z = pos[a + 2]
    const u = pos[b] - x, v = pos[b + 2] - z
    const p = pos[c] - x, q = pos[c + 2] - z
    const det = u * q - v * p
    if (Math.abs(det) < 1e-10) continue // vertical or degenerate
    const tri = { x, y, z, u: u / det, v: v / det, p: p / det, q: q / det,
      dy: pos[b + 1] - y, dz: pos[c + 1] - y, up: det < 0, tag }
    const minX = Math.floor(x + Math.min(u, p, 0) - 1e-6)
    const maxX = Math.floor(x + Math.max(u, p, 0) + 1e-6)
    const minZ = Math.floor(z + Math.min(v, q, 0) - 1e-6)
    const maxZ = Math.floor(z + Math.max(v, q, 0) + 1e-6)
    for (let j = minZ; j <= maxZ; j++) for (let k = minX; k <= maxX; k++) {
      const id = key(k, j)
      let list = cells.get(id)
      if (!list) cells.set(id, list = [])
      list.push(tri)
    }
  }
})
for (const _ of geometry(kit, { block(b) { blocks.push(b) }, support(b) { supports.push(b) } })) {}
const body = new Ground({ blocks, supports })

function section(x, y, z, margin) {
  let floor = -Infinity, roof = Infinity, source = ''
  for (const t of cells.get(key(x, z)) ?? []) {
    const dx = x - t.x, dz = z - t.z
    const a = t.q * dx - t.p * dz, b = t.u * dz - t.v * dx
    if (a < -1e-6 || b < -1e-6 || a + b > 1.000001) continue
    const height = t.y + a * t.dy + b * t.dz
    if (height > y + margin) {
      if (height < roof) { roof = height; source = t.tag }
    } else if (t.up && height > floor) floor = height
  }
  return { floor, roof, source }
}

const radius = 0.31
const points = [[0, 0]]
for (const n of [12, 24]) for (let i = 0; i < n; i++) {
  const a = (2 * Math.PI * i) / n, r = radius * n / 24
  points.push([r * Math.cos(a), r * Math.sin(a)])
}
const fmt = (...values) => values.map(v => v.toFixed(3)).join(', ')
const totals = { stations: 0, minClear: Infinity, maxRise: 0 }
function sweep(id, line, verbose = true) {
  const [[x, y, z]] = line, foot = { x, y, z }
  let count = 0, maxRise = 0, previous, minClear = Infinity
  for (let i = 1; i < line.length; i++) {
    const [a, h, b] = line[i - 1], [u, k, v] = line[i]
    const length = Math.hypot(u - a, k - h, v - b), n = Math.max(1, Math.ceil(length / 0.04))
    for (let j = 0; j <= n; j++) {
      const x = a + j / n * (u - a), z = b + j / n * (v - b), y = h + j / n * (k - h)
      const at = id + ' [' + fmt(x, y, z) + ']'
      count++
      body.move(foot, x - foot.x, z - foot.z)
      assert(Math.hypot(foot.x - x, foot.y - y, foot.z - z) < 0.001, at + ' diverged ' + JSON.stringify(foot))
      assert(!body.hit(x, z, y, 2.10, radius), at + ' blocked')
      const { floor } = section(x, y, z, 0.24)
      assert(floor >= y - 0.12, at + ' missing support, found ' + floor)
      if (previous !== undefined) {
        const step = Math.abs(floor - previous)
        assert(step < 0.221, at + ' riser ' + step)
        maxRise = Math.max(maxRise, step)
      }
      previous = floor
      for (const [dx, dz] of points) {
        // At the front of the cylinder two escalator treads can overlap.
        const { roof, source } = section(x + dx, y, z + dz, dx || dz ? 0.42 : 0.24)
        const headroom = roof - floor
        assert(headroom >= 2.10, at + ' overhead obstruction ' + source + ' clear ' + headroom)
        minClear = Math.min(minClear, headroom)
      }
    }
  }
  totals.stations += count
  totals.minClear = Math.min(totals.minClear, minClear)
  totals.maxRise = Math.max(totals.maxRise, maxRise)
  if (verbose) console.log(id, count + ' stations, minimum clearance ' + minClear.toFixed(3) +
    ' m, max riser ' + maxRise.toFixed(3) + ' m')
}

for (const [tag, route] of Object.entries(paths)) {
  // The final 470 mm beyond the lower N comb are the M−1 room floor.
  // The seam and approach beyond the metal apron are covered by routes.mjs.
  const line = route.map(p => [...p])
  if (tag === 'N') line[0][2] = line[1][2] + 0.886
  sweep(tag, line)
  if (tag === 'K' || tag === 'N') {
    const offset = tag === 'K' ? 1.554 : -1.272
    for (let i = 0; i < 4; i++) line[i][0] += offset
    sweep(tag + ' second lane', line.reverse())
  }
}

// The west and central rooms have open wells. Check a short way inside
// each cut so the retaining walls cannot secretly mask an intact M1 floor.
for (const [name, hole] of Object.entries(wells)) {
  const x = (hole.x0 + hole.x1) / 2, z = (hole.z0 + hole.z1) / 2
  assert(!Number.isFinite(body.floor(x, z, 0)), 'phantom support inside ' + name)
  assert(section(x, 0, z, 0.12).floor < -0.50, 'uncut flooring inside ' + name)
}
assert(body.hit(byId.foam.x - 14.99, byId.foam.z - 3.45), 'missing pier collider')

const checked = new Set()
for (const room of rooms) for (const door of room.doors) {
  if (door.tag || door.key === 'foamstore' || checked.has(door.key)) continue
  const { x, z } = door
  const [u, v] = 'EW'.includes(door.s) ? [0.36, 0] : [0, 0.36]
  sweep(door.key, [[x - u, 0, z - v], [x + u, 0, z + v]], false)
  checked.add(door.key)
}
assert.equal(checked.size, 30)
console.log(checked.size + ' ordinary doors • ' + totals.stations + ' stations × ' + points.length +
  ' rays • min ' + totals.minClear.toFixed(3) + ' m • max riser ' + totals.maxRise.toFixed(3) + ' m')
