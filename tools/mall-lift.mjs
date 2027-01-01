import assert from 'node:assert/strict'
import * as T from 'three'
import { parade, routeFree, upperFree, dock, cage } from '../src/galleria/route.ts'
import { liftZ, UP, closingTake, floorTake, CX, CZ, returnRun } from '../src/galleria/plan.ts'
import { Joinery, buildMall } from '../src/galleria/build.ts'
import { extent, clear, highGap, bridle } from '../src/galleria/parade/clearance.ts'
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
// The forearms can move independently. Each has the same angular limits
// whether it is alone or alongside the other arm in the lift.
const v = new T.Vector3()
doll.base.rotation.y = 0
let radius = 0,
  clearance = 5,
  outside = 0,
  doorWidth = 0,
  foot = 5
for (const pitch of [-0.023, 0.026])
  for (const roll of [-0.016, 0.016]) {
    doll.crown.rotation.set(pitch, 0, roll)
    for (let i = 0; i <= 32; i++) {
      const t = i / 32
      doll.close(t)
      doll.pendants.forEach((q, j) => q.rotation.set(i % 2 ? 0.133 : -0.133, 0, j ? 0.101 : -0.101))
      doll.base.updateMatrixWorld(true)
      doll.base.traverse((o) => {
        if (!o.isMesh) return
        const side = Math.max(doll.hinges.indexOf(o.parent), doll.wrists.indexOf(o.parent))
        if (side < 0 && i > 1 && i !== 32) return
        const attr = o.geometry.attributes.position
        const limit = extent(t, side === 1)
        for (let j = 0; j < attr.count; j++) {
          v.fromBufferAttribute(attr, j).applyMatrix4(o.matrixWorld).sub(doll.base.position)
          const r = Math.hypot(v.x, v.z)
          outside = Math.max(outside, r)
          if (side < 0 || v.y < 2.0) radius = Math.max(radius, r)
          else {
            if (r > limit) assert.fail('Finger outside turn envelope at ' + [t, side, r, limit])
            const offset = Math.hypot(v.x - (side ? 0.8 : -0.8), v.z - 0.34)
            if (offset > Math.max(limit - 0.798, 0.818))
              assert.fail('Finger outside elbow envelope at ' + [t, side, offset, limit])
          }
          if (t === 1) doorWidth = Math.max(doorWidth, Math.abs(v.x))
          clearance = Math.min(clearance, 4.568 - v.y)
          foot = Math.min(foot, v.y)
        }
      })
    }
  }
assert.ok(Math.abs(foot) < 0.003, 'Tyres must make contact with the tile')
assert.ok(outside > 2.34 && outside < 2.62 && radius < 1.13 && clearance > 0.082)
assert.ok(doorWidth < 1.49 && extent(1, true) < highGap && extent(1, false) < highGap)
console.log(
  'Dolly',
  radius.toFixed(3),
  'open',
  outside.toFixed(3),
  'through lift',
  (2 * doorWidth).toFixed(3),
  'headroom',
  clearance.toFixed(3),
)

// Clip every quad to a height range before checking the sweep: a 10m
// diagonal stair rail at chest height does not obstruct a hand 4m up.
function clip(vertices, bound, side) {
  const result = []
  for (let j = 0; j < vertices.length; j++) {
    const a = vertices[j],
      b = vertices[(j + 1) % vertices.length]
    const keep = (a[1] - bound) * side >= 0
    if (keep) result.push(a)
    if ((b[1] - bound) * side >= 0 !== keep) {
      const t = (bound - a[1]) / (b[1] - a[1])
      result.push(a.map((h, j) => h + (b[j] - h) * t))
    }
  }
  return result
}
const quads = []
buildMall(
  new Joinery(({ pos, tag }) => {
    if (tag === 'basin') return
    for (let i = 0; i < pos.length; i += 12)
      quads.push([tag, [0, 3, 6, 9].map((d) => pos.slice(i + d, i + d + 3))])
  }),
)
for (const [deck, free] of [routeFree, upperFree].entries()) {
  const stride = 704,
    h = deck * UP
  const grid = new Float32Array(388 * stride)
  for (let i = 0; i < grid.length; i++) {
    const x = (i % stride) / 16 - 22,
      z = Math.floor(i / stride) / 16 - 12
    if (!free(x, z)) continue
    grid[i] = clear(x, z, deck)
    assert.ok(grid[i] >= highGap - 1e-5, 'Route too close to upper obstruction')
    if (!deck) {
      const side = Math.max(Math.abs(x), Math.abs(z), (Math.abs(x) + Math.abs(z)) / Math.SQRT2)
      assert.ok(side > 2.864 + radius, 'Insufficient clearance at the coping')
    }
  }
  for (const [tag, verts] of quads) {
    for (const upper of [false, true]) {
      const bottom = upper ? 2 : 0.036,
        top = upper ? 4.3 : 4.568 - clearance
      const clipped = clip(clip(verts, h + bottom, 1), h + top, -1)
      if (!clipped.length) continue
      const xs = clipped.map((t) => t[0]),
        zs = clipped.map((t) => t[2])
      const a = Math.min(...xs),
        b = Math.max(...xs),
        c = Math.min(...zs),
        d = Math.max(...zs)
      const reach = upper ? 2.6 : radius
      if (c > 14 || d < -14 || a > 23 || b < -23) continue
      const lastX = Math.min(stride - 1, Math.floor((b + reach + 22) * 16))
      const lastZ = Math.min(387, Math.floor((d + reach + 12) * 16))
      for (let i = Math.max(0, Math.ceil((a - reach + 22) * 16)); i <= lastX; i++) {
        const x = i / 16 - 22,
          dx = Math.max(0, a - x, x - b)
        for (let j = Math.max(0, Math.ceil((c - reach + 12) * 16)); j <= lastZ; j++) {
          const freeR = grid[j * stride + i]
          if (!freeR) continue
          const margin = upper ? Math.min(freeR, reach) : radius
          const z = j / 16 - 12,
            dz = Math.max(0, c - z, z - d)
          if (dx * dx + dz * dz + 1e-5 < margin * margin)
            assert.fail(
              'Sweep intersects ' +
                tag +
                ' at ' +
                [x, h, z] +
                ' vs ' +
                [a, b, c, d] +
                ' (height > ' +
                bottom +
                ', limit ' +
                margin +
                ')',
            )
        }
      }
    }
  }
}

assert.ok(routeFree(...floorTake.float, floorTake.camera[0] - CX, floorTake.camera[1] - CZ))
assert.ok(upperFree(...closingTake.float, closingTake.camera[0] - CX, closingTake.camera[1] - CZ))
// The two sprays are stayed in place down a straight aisle. A column
// passing the shoulder must not make the figure wave at the viewer.
for (const take of [floorTake, closingTake]) {
  const [x, z] = take.float,
    dx = take.camera[0] - CX - x,
    dz = take.camera[1] - CZ - z
  const yaw = Math.atan2(dx, dz),
    deck = take.camera[4]
  // Downstairs the first half metre is a turn away from the lift.
  const start = bridle(x, z, deck ? yaw : 0.879, deck)
  for (let i = deck ? 1 : 5; i <= 90; i++) {
    const t = (i * 0.1) / Math.hypot(dx, dz)
    const cords = bridle(x + dx * t, z + dz * t, yaw, deck)
    for (const [arm, length] of cords.entries())
      assert.ok(Math.abs(length - start[arm]) < 0.026, 'Cord length varied in straight aisle')
  }
}
for (let i = 1; i < returnRun.length; i++) assert.ok(routeFree(...returnRun[i - 1], ...returnRun[i]))
// A small jolt must trail behind the cart. Neither length keeps
// oscillating once the wheel has stopped, even at very low frame rates.
for (const hz of [12, 30, 60, 120]) {
  const { drape } = doll,
    dt = 1 / hz
  drape.reset()
  for (let i = 0; i < hz; i++) drape.step(dt, 0, 1.8 * dt, 0, (i + 1) * 1.8 * dt)
  assert.ok(drape.offset.y < -0.004 && drape.offset.w < -0.001, 'Paper failed to trail the chassis')
  for (let i = 0; i < hz / 2; i++) drape.step(dt, 0, -3.6 * dt, 0, 1.8 - (i + 1) * 3.6 * dt)
  assert.ok(drape.offset.y > 0.002 && drape.offset.x === 0, 'Braking must not kick sideways')
  for (let i = 0; i < hz * 3; i++) drape.step(dt, 0, 0, 0, 0)
  assert.ok(drape.offset.length() < 0.00002, 'Drape never settled')
  drape.reset()
  assert.equal(drape.offset.length(), 0)
}
const gates = new Set()
function frame(path, dt, x, y, z, seen = false, closing = false) {
  const s = path.state
  const prev = { ...s }
  path.tick(dt, x, y, z, seen, 1, closing)
  assert.ok(
    Math.hypot(s.x - prev.x, s.z - prev.z, s.height - prev.height) <= dt * 3.46 + 0.00001,
    'Discontinuous movement',
  )
  if (s.height !== prev.height) assert.ok(!s.door && !prev.door && s.x === cage, 'Open landing in motion')
  if (s.x < dock - 0.0001) {
    assert.deepEqual(bridle(s.x, s.z, s.angle, s.deck), [1, 1], 'Deployed arms in lift')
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
  'Eight transport phases and idle. Blocked landing, ascent, pursuit, descent and interrupted returns passed.',
)
