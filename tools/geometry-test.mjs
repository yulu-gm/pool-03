import { buildPlan, ground, M } from '../src/plan.ts'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { slabs, flight, ramp, flightHeight, rampHeight, well, inBounds, walls } from '../src/levels.ts'
import { Box3, Vector3, BufferGeometry, Float32BufferAttribute, Mesh } from 'three'
import { visibleThroughDeck, spatialBatches } from '../src/batches.ts'
import { rooms } from '../src/hotelWindows.ts'
import { STOREY } from '../src/towers.ts'
import { surroundings, floorAt } from '../src/transfer.ts'
import { mallSurvey } from './mall-geometry.mjs'
import { mallColliders, JOIN, mallShots } from '../src/galleria/plan.ts'
const plan = buildPlan()
// The baked emitters, window frames and glass shader must describe one
// building. Preserve the baked light atlas when regenerating the room table.
const windows = plan.sets.filter((s) => s.kind === 'motel')
assert.equal(new Set(windows.map((s) => s.tag)).size, 118)
const masks = rooms.map((row) => row.reduce((v, r, i) => v | (Number(r > 0) << i), 0))
assert.deepEqual(masks, [45072, 33031, 52048, 37574, 10512, 29281, 164, 12900])
const emitters = plan.faces.filter((f) => f.m === M.opal)
for (const pane of windows) {
  const [row, side, slot] = pane.tag.split('-').map(Number)
  const light = rooms[row][side * 4 + slot]
  if (['2-2-1', '3-2-1'].includes(pane.tag)) assert.ok(light, 'Backlight ' + pane.tag)
  const source = emitters.find((f) =>
    f.p.every((p, i) => Math.abs(p + (f.u[i] + f.v[i]) / 2 - pane.p[i]) < 0.042)
  )
  assert.equal(pane.size, Number(light > 0), pane.tag)
  assert.equal(source ? (source.emit[0] > source.emit[2] ? 1 : 2) : 0, light, pane.tag)
}
// A west-facing panel at a stairwell once shared its plane with the
// bridge fascia. Compare co-oriented rectangles over the entire building,
// including the strip below the waterline, before packing any vertices.
const planes = new Map()
for (const [i, f] of plan.faces.entries()) {
  if (f.bakeOnly || f.bend) continue
  const axis = f.n.findIndex((n) => Math.abs(n) > 0.999999)
  if (axis < 0) continue
  const key = [axis, Math.round(f.p[axis] * 1e5), Math.sign(f.n[axis])].join('/')
  const span = []
  for (let k = 0; k < 3; k++) {
    if (k === axis) continue
    const a = f.p[k],
      b = a + f.u[k] + f.v[k]
    span.push(Math.min(a, b), Math.max(a, b))
  }
  const list = planes.get(key) ?? []
  for (const { id, rect } of list) {
    const dx = Math.min(span[1], rect[1]) - Math.max(span[0], rect[0])
    const dy = Math.min(span[3], rect[3]) - Math.max(span[2], rect[2])
    assert.ok(dx < 0.0001 || dy < 0.0001, 'Coplanar geometry ' + id + ', ' + i + ' on ' + key)
  }
  list.push({ id: i, rect: span })
  planes.set(key, list)
}
console.log('Checked', planes.size, 'oriented planes for coplanar rectangles')
// Stair B's rear wall starts below the datum. A ground-floor wall in
// front of its foot may hide the floor, never both of the upper landings.
const target = new BufferGeometry()
target.setAttribute(
  'position',
  new Float32BufferAttribute(
    [
      37.02, -0.88, 32.514, 38.3, -0.88, 32.514, 38.3, 10.1, 32.514, 37.02, 10.1, 32.514, 37.02, -0.88,
      32.514, 38.3, -0.88, 32.514, 38.3, -0.88, 32.79,
    ],
    3
  )
)
target.setIndex([0, 1, 2, 2, 3, 0, 4, 5, 6])
const behind = spatialBatches(new Mesh(target), { screens: [['x', 30.51, 35, 39]] }, true)
for (const level of [1, 2]) {
  const eye = new Vector3(37.68, level * STOREY + 1.59, 28.56)
  behind.tick(eye)
  assert.equal(
    behind.root.children.reduce((n, o) => n + (o.visible ? o.geometry.index.count : 0), 0),
    6
  )
}
const visible = (a, b, p) =>
  visibleThroughDeck(new Box3(new Vector3(...a), new Vector3(...b)), new Vector3(...p))
assert.ok(visible([54, 0.1, -23.2], [56, 3.1, -19.8], [55.83, 5.68, -7.17]), 'Lower ramp')
assert.ok(visible([52, 0.1, -26], [56, 3.81, -23.9], [51, 5.68, 5.15]), 'Well from 06')
assert.ok(visible([10.9, 0.1, 32.3], [11.8, 9, 39.9], [11.37, 9.75, 28.27]), '188 light well')
assert.ok(visible([36.6, 0.1, 33.3], [37.8, 10, 34.9], [37.74, 5.68, 24.68]), 'Stair B')
assert.ok(!visible([-5, 0, -28], [8, 3, -11], [37.53, 5.68, 21.04]), 'Occluded pool fittings')
// Arches shared between shader families must still have the proper
// wainscoting and lane paint on the annex side.
for (const [i, f] of plan.faces.entries()) {
  if ([M.brocade, M.candy, M.cement, M.masonry, M.tarmac, M.velvet].includes(f.m))
    assert.ok(i >= plan.annexStart, 'Missing finish on shared wall ' + i)
  if ([M.compositionTile, M.paper, M.carpet].includes(f.m))
    assert.ok(i < plan.annexStart, 'Office finish assigned to annex ' + i)
}
const floors = [],
  roofs = []
assert.equal(JSON.parse(readFileSync('assets/atlas.json', 'utf8')).rects.length, plan.faces.length)
for (const f of plan.faces) {
  if (f.bakeOnly) continue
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
const checkMall = mallSurvey()
const width = 1580,
  height = 1040
const clear = new Uint8Array(width * height)
const sx = -11.317,
  sz = -57.551
const queue = []
for (const [x0, x1, z0, z1] of [...plan.walls, ...mallColliders[0]]) {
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
  if (x >= JOIN) {
    checkMall(x, z, 0)
    seen++
    continue
  }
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
for (const [x, z, , , deck] of mallShots)
  if (!deck)
    assert.equal(
      clear[Math.round((x - sx) * 10) + Math.round((z - sz) * 10) * width],
      2,
      'Sealed mall room at ' + [x, z]
    )
console.log('Walkable floor samples', seen, 'unsupported', missing, 'exposed', roof, places)
// The ground flood fill cannot see the airspace above the car park. Use
// independent headroom probes on the two slab unions, ramp and skylit run.
let upperSamples = 0,
  clearance = Infinity
const gradient = plan.faces.find((f) => f.m === M.ramp && f.n[1] > 0.6 && f.n[1] < 0.999)
assert.ok(gradient)
for (const f of [1, 2, 3, 4]) {
  for (const r of f === 3 ? [flight] : f === 4 ? [ramp] : slabs[f]) {
    for (let x = r[0] + 0.061; x < r[1]; x += 0.1)
      for (let z = r[2] + 0.051; z < r[3]; z += 0.1) {
        if (f <= 2 && walls[f].some((a) => inBounds(x, z, a, 0.19))) continue
        const y = f === 4 ? rampHeight(z) : f === 3 ? flightHeight(z) : f * STOREY
        if (f === 4) {
          const t = (z - gradient.p[2]) / gradient.v[2]
          const s = (x - gradient.p[0]) / gradient.u[0]
          assert.ok(
            s >= 0 && s <= 1 && t >= 0 && t <= 1 && Math.abs(gradient.p[1] + gradient.v[1] * t - y) < 0.001
          )
        } else if (!floors.some((b) => Math.abs(b[4] - y) < 0.004 && inside(x, z, b, 0.00001)))
          throw Error('Unsupported gallery ' + [f, x, z, y])
        let roof = Infinity
        for (const b of roofs) if (b[4] > y + 0.035 && inside(x, z, b)) roof = Math.min(roof, b[4])
        assert.ok(isFinite(roof) && roof - y > 1.87, 'Gallery headroom ' + [f, x, z, y, roof])
        clearance = Math.min(clearance, roof - y)
        upperSamples++
      }
  }
}
assert.ok(!floors.some((b) => Math.abs(b[4] - STOREY) < 0.01 && inside((well[0] + well[1]) * 0.5, -12, b)))
console.log('Deck supports', upperSamples, 'minimum headroom', clearance.toFixed(2), 'm')
let worst = 0,
  mirror = 0
for (const [x, z0, z1, level] of [
  [56, -24, -5, 0],
  [34.18, 15, 28, 1],
  [19.41, 27, 35, 2],
  [37.46, 27, 31.8, 2],
  [27.1, 23, 28, 0],
  [42.62, 23, 28, 0],
  [47.16, -28, -41, 0],
]) {
  let last
  for (let z = z0; Math.sign(z1 - z0) * (z1 - z) > 0; z += Math.sign(z1 - z0) * 0.025) {
    const y =
      1.58 +
      (x === 56
        ? STOREY * Math.max(0, Math.min(1, (z - ramp[2]) / (ramp[3] - ramp[2])))
        : x === 34.18
          ? STOREY * (1 + Math.max(0, Math.min(1, (z - flight[2]) / (flight[3] - flight[2]))))
          : STOREY * level)
    const air = surroundings(x, y, z),
      image = floorAt(x, y, z)
    if (last) {
      for (const k of Object.keys(air)) worst = Math.max(worst, Math.abs(air[k] - last.air[k]))
      mirror = Math.max(mirror, Math.abs(image.power - last.image.power))
      if (image.floor !== last.image.floor) assert.ok(image.power < 0.05 && last.image.power < 0.05)
    }
    last = { air, image }
  }
}
console.log('Portal change per 25 mm', worst.toFixed(4), 'mirror', mirror.toFixed(4))
assert.ok(worst < 0.042 && mirror < 0.09)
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
