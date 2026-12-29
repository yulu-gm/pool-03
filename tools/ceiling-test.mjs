// The acoustic grid follows the room plan, not the centres of the
// scenery batches. Check physical clearances in the installed positions.
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { Raycaster, Vector3 } from 'three'
import { build } from 'esbuild'
import { buildPlan, M } from '../src/plan.ts'
import { slipped } from '../src/diffusers.ts'

const code = await build({
  stdin: {
    contents: "export { layIn, fitCeiling } from './layin.ts'; export { atelier } from './workshop.ts'",
    resolveDir: fileURLToPath(new URL('../src/', import.meta.url)),
  },
  write: false,
  platform: 'node',
  format: 'esm',
  bundle: true,
})
const ctx = new Proxy({ measureText: () => ({ width: 1 }) }, { get: (o, p) => o[p] ?? (() => ctx) })
Object.assign(globalThis, {
  Path2D: class {},
  document: { createElement: () => ({ getContext: () => ctx }) },
})
const { layIn, fitCeiling, atelier } = await import(
  'data:text/javascript;base64,' + Buffer.from(code.outputFiles[0].contents).toString('base64')
)
const plan = buildPlan(),
  lamps = structuredClone(plan.lamps)
const parts = layIn(plan),
  studio = atelier({}),
  k = studio.kit()
assert.deepEqual(plan.lamps, lamps)
const count = (tag) => parts.filter((o) => o.tag === tag).length
assert.equal(count('lens'), 89)
assert.equal(count('return'), plan.prop.filter((o) => o.kind === 'vent').length)
assert.equal(count('supply'), 4)
assert.equal(count('tile'), slipped.length)
const lenses = parts.filter((o) => o.tag === 'lens')
for (const o of lenses) {
  const lamp = lamps.find(({ p }) => p.every((q, i) => q === o.p[i]))
  assert(lamp && lamp.sz[0] === o.size && Math.abs(lamp.sz[1] - (o.size - 0.6)) < 0.00001)
}
const footprints = []
let hits = 0
for (const o of parts) {
  const {
    tag,
    p: [x, y, z],
    r,
    size,
  } = o
  const [w, d] =
    tag === 'tile'
      ? [slipped[size][2] - 0.024, 0.576]
      : tag === 'lens'
        ? [size + 0.07, size - 0.53]
        : tag === 'return'
          ? [1.174, 0.564]
          : tag === 'supply'
            ? [0.574, 0.574]
            : Math.abs(Math.sin(r)) > 0.5
              ? [tag === 'angle' ? 0.026 : 0.022, size]
              : [size, tag === 'angle' ? 0.026 : 0.022]
  assert(w > 0 && d > 0)
  for (const b of footprints)
    if (Math.abs(x - b.x) < (w + b.w) / 2 - 0.0001 && Math.abs(z - b.z) < (d + b.d) / 2 - 0.0001) {
      if (hits++ < 6) console.log('clash', o, b)
    }
  footprints.push({ x, z, w, d, tag })
  k.at(o.p, o.r, () => fitCeiling(k, o))
}
assert.equal(hits, 0)
// Full-height partitions own the ceiling joint. Ignore the low stair
// cheek and evidence drawers which only block the walker's feet.
const columns = plan.walls.filter(([l, r, n, s]) => {
  if (r <= 3.7 || l >= 31.8 || n >= 26 || s <= -53.56) return false
  if (n < -30 && (r <= 5.98 || l >= 20.48 || (n < -49 && s <= -53.56))) return false
  return plan.faces.some(
    (f) =>
      f.m === M.paper &&
      f.p[1] + f.v[1] >= 2.72 - 0.001 &&
      f.p[1] < 2.76 &&
      ((Math.abs(f.p[0] - l) < 0.0001 && f.p[2] === n && Math.abs(f.u[0] - (r - l)) < 0.0001) ||
        (Math.abs(f.p[2] - n) < 0.0001 && f.p[0] === l && Math.abs(f.u[2] - (s - n)) < 0.0001))
  )
})
assert(columns.length >= 40)
for (const [l, r, n, s] of columns)
  for (const { x, z, w, d } of footprints)
    assert(
      x + w / 2 <= l + 0.0001 ||
        x - w / 2 >= r - 0.0001 ||
        z + d / 2 <= n + 0.0001 ||
        z - d / 2 >= s - 0.0001,
      'Rail inside full-height partition at ' + [x, z]
    )
const beams = plan.faces.filter((f) => f.m === M.plaster && f.n[1] < -0.99 && f.p[0] === 25.77)
assert.equal(beams.length, 2)
for (const {
  p: [l, , n],
  u,
  v,
} of beams) {
  for (const { x, z, w, d } of footprints)
    assert(
      x + w / 2 <= l + 0.0001 ||
        x - w / 2 >= l + u[0] - 0.0001 ||
        z + d / 2 <= n + 0.0001 ||
        z - d / 2 >= n + v[2] - 0.0001
    )
}
// The cut in the shader cannot rely on another room above it.
// Trace around each loose board from the centre and raking views.
let rays = 0
for (const [size, [x, z, w]] of slipped.entries()) {
  const bay = studio.kit()
  fitCeiling(bay, { kind: 'layin', tag: 'tile', p: [x, 0, z], r: 0, size })
  const mesh = bay.finish()
  const ray = new Raycaster()
  for (const u of [-1, -0.93, -0.45, 0, 0.95, 1])
    for (const v of [-1, -0.98, 0, 0.98, 1]) {
      const point = new Vector3(u * (w * 0.5 - 0.00601), 0, v * 0.29399)
      for (const [a, b] of [
        [0, 0],
        [1, 1],
        [3, 1],
        [0, 6],
        [-1, 6],
        [6, 1],
        [-3, 0],
        [-6, 0],
        [-19, -3],
        [9, 17],
        [-11, 5],
        [18, -5],
        [0.01, 23],
        [0, -6],
        [0, -3],
      ]) {
        const dir = new Vector3(a, 1, b).normalize()
        ray.set(point.clone().addScaledVector(dir, -0.09), dir)
        // At the far side of the 3 mm lip, the serviceBay test masks any ray outside it.
        if (Math.abs(point.x + 0.003 * a) > w * 0.5 - 0.006 || Math.abs(point.z + 0.003 * b) > 0.294) continue
        rays++
        assert(
          ray.intersectObject(mesh, false).length,
          'Open view through the plenum at ' + [x, z, u, v, a, b]
        )
      }
    }
}
assert(rays > 1000)
const g = k.finish().geometry
const pos = g.getAttribute('position')
let coplanar = 0
for (let i = 0; i < g.index.count; i += 3) {
  const verts = [0, 1, 2].map((j) => g.index.getX(i + j))
  if ([2.76, 5.45, 2.72].some((y) => verts.every((id) => Math.abs(pos.getY(id) - y) < 0.00001))) coplanar++
}
assert.equal(coplanar, 0, 'Faces flush with the plaster backing will flicker')
const triangles = g.index.count / 3
assert(triangles < 45000)
console.log({
  rays,
  lamps: lenses.length,
  returns: count('return'),
  supplies: count('supply'),
  rails: count('main') + count('cross'),
  angle: count('angle'),
  triangles,
})
