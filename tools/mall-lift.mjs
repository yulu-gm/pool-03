import assert from 'node:assert/strict'
import * as T from 'three'
import { parade, routeFree, upperFree, dock, cage } from '../src/galleria/route.ts'
import { liftZ, UP, closingTake, CX, CZ, returnRun } from '../src/galleria/plan.ts'
import { Joinery, buildMall } from '../src/galleria/build.ts'
import { procession } from '../src/galleria/float.ts'

const doll = procession((name, build) => {
  const group = new T.Group()
  const g = new Joinery(({ pos }) => {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    group.add(new T.Mesh(geometry))
  })
  g.dynamic = true
  build(g)
  g.group('done')
  return group
})
// Include worst-case side loading and braking, not just a resting pose.
const v = new T.Vector3()
let radius = 0,
  headRadius = 0,
  clearance = 5
for (const p of [-0.021, 0.024])
  for (const r of [-0.014, 0.014])
    for (const a of [-0.133, 0.133])
      for (const b of [-0.101, 0.101]) {
        doll.crown.rotation.set(p, 0, r)
        doll.pendants.forEach((q) => q.rotation.set(a, 0, b))
        doll.base.updateMatrixWorld(true)
        doll.base.traverse((o) => {
          if (!o.isMesh) return
          const attr = o.geometry.attributes.position
          for (let i = 0; i < attr.count; i++) {
            v.fromBufferAttribute(attr, i).applyMatrix4(o.matrixWorld).sub(doll.base.position)
            radius = Math.max(radius, Math.hypot(v.x, v.z))
            if (v.y >= 3.1) headRadius = Math.max(headRadius, Math.hypot(v.x, v.z))
            clearance = Math.min(clearance, 4.568 - v.y)
          }
        })
      }
console.log('Float radius', radius.toFixed(3), 'lintel clearance', clearance.toFixed(3))
assert.ok(radius < 1.13 && clearance > 0.082)
// Check the actual building against a swept float on both floors. The
// player's obstacles alone omit fronds, suspended lights and rail returns.
const quads = []
buildMall(
  new Joinery(({ pos: p, tag }) => {
    if (tag === 'basin') return // measured against its eight faces below
    for (let i = 0; i < p.length; i += 12) {
      const coord = (n) => [p[i + n], p[i + n + 3], p[i + n + 6], p[i + n + 9]]
      const x = coord(0),
        z = coord(2),
        y = coord(1)
      quads.push([
        Math.min(...x),
        Math.max(...x),
        Math.min(...z),
        Math.max(...z),
        Math.min(...y),
        Math.max(...y),
        tag,
      ])
    }
  })
)
for (const [deck, free] of [routeFree, upperFree].entries()) {
  const stride = 704,
    grid = new Uint8Array(388 * stride),
    h = deck * UP
  for (let i = 0; i < grid.length; i++) {
    const x = (i % stride) / 16 - 22,
      z = Math.floor(i / stride) / 16 - 12
    if (!free(x, z)) continue
    grid[i] = 1
    if (!deck) {
      const side = Math.max(Math.abs(x), Math.abs(z), (Math.abs(x) + Math.abs(z)) / Math.SQRT2)
      assert.ok(side > 2.864 + radius, 'Insufficient clearance at the coping')
    }
  }
  for (const [a, b, c, d, y, Y, tag] of quads) {
    if (Y < h + 0.036 || y > h + 4.568 - clearance || c > 13 || d < -13 || a > 22 || b < -22) continue
    // Above the shoulders, check the narrower crown and bun against
    // the high column lights and the perimeter of the ceiling wells.
    const profile = y - h > 3.2 ? headRadius : radius
    const lastX = Math.min(stride - 1, Math.floor((b + radius + 22) * 16))
    const lastZ = Math.min(387, Math.floor((d + radius + 12) * 16))
    for (let i = Math.max(0, Math.ceil((a - radius + 22) * 16)); i <= lastX; i++) {
      const x = i / 16 - 22,
        dx = Math.max(0, a - x, x - b)
      for (let j = Math.max(0, Math.ceil((c - radius + 12) * 16)); j <= lastZ; j++) {
        if (!grid[j * stride + i]) continue
        const z = j / 16 - 12,
          dz = Math.max(0, c - z, z - d)
        if (dx * dx + dz * dz < profile * profile) assert.fail('Float clips ' + tag + ' at ' + [x, h, z])
      }
    }
  }
}
assert.ok(upperFree(...closingTake.float, closingTake.camera[0] - CX, closingTake.camera[1] - CZ))
for (let i = 1; i < returnRun.length; i++) assert.ok(routeFree(...returnRun[i - 1], ...returnRun[i]))
const gates = new Set()
function frame(path, dt, x, y, z, seen = false, closing = false) {
  const s = path.state
  const prev = { ...s }
  path.tick(dt, x, y, z, seen, 1, closing)
  assert.ok(
    Math.hypot(s.x - prev.x, s.z - prev.z, s.height - prev.height) <= dt * 3.46 + 0.00001,
    'Discontinuous movement'
  )
  if (s.height !== prev.height) assert.ok(!s.door && !prev.door && s.x === cage, 'Open landing in motion')
  if (s.x < dock - 0.0001) {
    assert.ok(Math.abs(s.z - liftZ) < 0.0005 && s.x >= cage - 0.0001)
    if (s.x > cage + 0.0001) assert.ok(s.door === 1, 'Crossed a closed door')
  } else if (prev.x >= dock - 0.0001) {
    assert.ok((s.deck ? upperFree : routeFree)(s.x, s.z, prev.x, prev.z), 'Crossed an obstacle')
  }
  gates.add(s.transfer)
}
for (const dt of [0.013, 0.021, 0.037, 0.05]) {
  const path = parade(),
    s = path.state
  path.call(4)
  for (let j = 0; j < 65 / dt; j++) {
    frame(path, dt, -21.56, UP + 1.56, liftZ, j % 5 === 0)
  }
  assert.equal(s.transfer, 7)
  assert.ok(s.x < -23.05 && s.door === 1 && s.deck === 1, 'Drove through the camera')
  for (let j = 0; j < 38 / dt; j++) frame(path, dt, 13, UP + 1.58, -10.61)
  assert.ok(s.deck && s.x > 7.7 && s.z < -8, 'Failed to cross upper gallery')
  for (let j = 0; j < 59 / dt; j++) frame(path, dt, 6, 1.58, -1)
  assert.ok(!s.deck && !s.transfer, 'Stranded on mezzanine')
}
for (const when of [
  3.78, 7.7, 12.17, 21.68, 23.23, 24.71, 26.41, 27.51, 28.81, 31.88, 32.96, 34.65, 36.212, 39.1, 49, 65.5,
]) {
  const path = parade(),
    s = path.state,
    dt = 0.028
  path.call(2)
  let closing = false
  for (let j = 0; j < (when + 74) / dt && !s.done; j++) {
    if (!closing && j * dt >= when) {
      path.summon()
      closing = true
    }
    frame(path, dt, 14.11, UP + 1.57, 10.26, false, closing)
  }
  assert.ok(s.done && !s.deck && !s.door, 'Missed third bell at ' + when + 's ' + JSON.stringify(s))
}
assert.equal(gates.size, 9)
console.log(
  'Eight transport phases and idle. Blocked landing, ascent, pursuit, descent and interrupted returns passed.'
)
