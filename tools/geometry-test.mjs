import { buildPlan, ground, M } from '../src/plan.ts'
import assert from 'node:assert/strict'
const plan = buildPlan()
const floors = [],
  roofs = []
for (const f of plan.faces) {
  if (f.bend) {
    const [x, h, z] = f.p
    roofs.push([x, x + f.u[0] + f.v[0], z, z + f.v[2] + f.u[2], Math.min(h, h + f.u[1])])
    continue
  }
  if (Math.abs(f.n[1]) < 0.9999) continue
  const [x, h, z] = f.p
  const b = [x, x + f.u[0], z, z + f.v[2], h]
  if (f.n[1] > 0) floors.push(b)
  else roofs.push(b)
}
const inside = (x, z, [a, b, c, d], t = 0) => x > a - t && x < b + t && z > c - t && z < d + t
let missing = 0,
  roof = 0,
  seen = 0
const places = []
// Test every reachable tenth of a metre, including both elevator landings.
// Rasterise the same minimum capsule clearance used for wall junctions.
const width = 760,
  height = 1040
const clear = new Uint8Array(width * height)
const sx = -11.317,
  sz = -57.551
const queue = []
for (const [x0, x1, z0, z1] of plan.walls) {
  for (let j = Math.ceil((z0 - 0.19 - sz) * 10); j <= (z1 + 0.19 - sz) * 10; j++)
    for (let i = Math.ceil((x0 - 0.19 - sx) * 10); i <= (x1 + 0.19 - sx) * 10; i++) clear[i + j * width] = 1
}
const start = (x, z) => queue.push(Math.round((x - sx) * 10) + Math.round((z - sz) * 10) * width)
start(-2, 9)
start(31, -43.32)
for (let i = 0; i < queue.length; i++) {
  const id = queue[i]
  if (clear[id]) continue
  const xx = id % width,
    zz = Math.floor(id / width)
  assert.ok(xx > 0 && xx < width - 1 && zz > 0 && zz < height - 1, 'Open perimeter at ' + [xx, zz])
  const x = sx + xx * 0.1,
    z = sz + zz * 0.1
  clear[id] = 2
  for (const next of [id - 1, id + 1, id - width, id + width]) if (!clear[next]) queue.push(next)
  let h = ground(plan, x, z)
  if (!floors.some((f) => Math.abs(f[4] - h) < 0.013 && inside(x, z, f, 1e-6))) {
    if (missing < 14) places.push(['floor', x, z, h])
    missing++
  }
  if (!roofs.some((f) => f[4] - h > 1.87 && inside(x, z, f, 1e-6))) {
    if (roof < 14) places.push(['ceiling', x, z, h])
    roof++
  }
  seen++
}
console.log('Walkable floor samples', seen, 'unsupported', missing, 'exposed', roof, places)
const d2 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const bound = (v) => Math.min(1, Math.max(0, v))
let wallSamples = 0
for (const { kind, p, r } of plan.prop) {
  if (!['shower', 'number', 'arrow', 'ring', 'locker', 'socket', 'serviceDoor', 'wayplate'].includes(kind))
    continue
  const n = [Math.sin(r), 0, Math.cos(r)]
  const contact = kind === 'shower' ? p.map((v, i) => v - 0.66 * n[i]) : p
  const mounted = plan.faces.some((f) => {
    if (d2(f.n, n) < 0.999) return false
    const delta = contact.map((v, i) => v - f.p[i])
    const u = bound(d2(delta, f.u) / d2(f.u, f.u)),
      v = bound(d2(delta, f.v) / d2(f.v, f.v))
    if (f.hole && ((u - 0.5) * 2 * f.hole) ** 2 + (p[1] - f.p[1]) ** 2 < f.hole ** 2) return false
    return Math.hypot(...delta.map((v0, i) => v0 - u * f.u[i] - v * f.v[i])) < 0.026
  })
  assert.ok(mounted, kind + ' near ' + p.join(',') + ' requires wall support')
  wallSamples++
}
console.log('Wall fixtures with backing surface', wallSamples)
assert.equal(missing, 0)
assert.equal(roof, 0)
