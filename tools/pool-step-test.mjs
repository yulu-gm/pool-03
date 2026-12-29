// A continuous collider supports the handrail. The water solver must
// still see the two different depths beneath each of the four returns.
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { buildPlan, SEA } from '../src/plan.ts'

const code = await build({
  stdin: {
    contents: `
      export { stairRail } from './stairRail.ts'
      export { bathymetry } from './water.ts'
    `,
    resolveDir: fileURLToPath(new URL('../src/', import.meta.url)),
  },
  format: 'esm',
  platform: 'node',
  write: false,
  bundle: true,
})
const { stairRail, bathymetry } = await import(
  'data:text/javascript;base64,' + Buffer.from(code.outputFiles[0].contents).toString('base64')
)
const plan = buildPlan()
let sockets = 0,
  welds = 0,
  turns = 0,
  wet = 0
assert.equal(plan.curbs.length, 4)
const grids = [false, true].map((mobile) => bathymetry(plan, mobile))
for (const { p } of plan.prop.filter((x) => x.kind === 'stairRail')) {
  const [x, base, z] = p
  const { wall, tops } = plan.curbs.find((s) => x > s.wall[0] && x < s.wall[1])
  assert.ok(plan.walls.includes(wall))
  const [, , lo, hi, top] = tops[0]
  const slope = (top - tops[1][4]) / (hi - lo)
  const crown = (u) => top + 0.825 - slope * (u - (lo + hi) / 2)
  const chart = plan.water.findIndex(([a, b, c, d]) => x > a && x < b && lo >= c && hi <= d)
  assert.ok(chart >= 0)
  for (const [, , a, b, y] of tops) {
    const z0 = (a + b) * 0.5
    for (const { depth, unit, n, offsets } of grids) {
      const shift = offsets[chart]
      const i = Math.floor((x + shift.x) / unit)
      const j = Math.floor((z0 + shift.y) / unit)
      const value = depth.image.data[(j * n + i) * 4]
      assert.equal(value, Math.round(255 * Math.max(0, SEA - y)), 'Hydraulic depth changed at ' + [x, z0])
    }
  }
  const seated = new Set()
  stairRail(plan, p, (g, [, py, pz], c, m) => {
    const { position: q, normal: n } = g.attributes
    assert(
      q.array.every(Number.isFinite) &&
        n.array.every(Number.isFinite) &&
        g.attributes.uv.array.every(Number.isFinite)
    )
    if (m === 9) {
      turns++
      assert(
        q.array.some((t, i) => i % 3 === 1 && Math.abs(t + base - SEA) < 1e-6),
        'No ring at the water plane'
      )
    }
    if (m === 10) {
      welds++
      // Test the lip against the swept tube, including the low side of
      // the cut. A horizontal termination would leave an open crescent.
      const ring = g.parameters.radialSegments + 1
      for (let j = 0; j < ring; j++) {
        const h = q.getY(j) + base
        const delta =
          0.0254 - Math.hypot(q.getX(j), (h - crown(q.getZ(j) + pz + z)) / Math.sqrt(1 + slope * slope))
        assert(delta > 0 && delta < 0.001, 'Separated or protruding pole')
      }
    }
    if (m === 0 && g.parameters?.radiusBottom === 0.07) {
      sockets++
      const t = tops.find(([, , a, b]) => z + pz >= a && z + pz <= b)
      assert(t && !seated.has(t))
      seated.add(t)
      assert(Math.abs(base + py - 0.0019 - t[4]) < 1e-8, 'Socket misses the tile')
      const margin = Math.min(x - t[0], t[1] - x, z + pz - t[2], t[3] - z - pz) - 0.07
      assert(margin > 0.049999)
      if (t[4] < SEA) wet++
    }
  })
  assert.equal(seated.size, 10)
}
assert.deepEqual([turns, welds, sockets, wet], [4, 32, 40, 4])
assert.equal(plan.faces.filter((f) => f.poolStep === 'mount').length, sockets)
console.log('Four continuous stair rails, 32 welded posts, 40 sockets and both water-depth grids passed')
