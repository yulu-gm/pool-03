// A physical route, not a region trigger. Run it at both ends of the
// timestep range used by the walker, with no camera and against pursuit.
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { mkdirSync } from 'node:fs'
import { buildPlan } from '../src/plan.ts'
import { around } from '../src/blocking.ts'
import { restorePlant, originalPlant } from '../src/officeState.ts'
mkdirSync('bake/tmp', { recursive: true })
await build({
  entryPoints: ['src/returnRoute.ts'],
  outfile: 'bake/tmp/main-route.mjs',
  format: 'esm',
  bundle: true,
  platform: 'node',
})
const { circuit, returnMain, readMeters } = await import('../bake/tmp/main-route.mjs')
const assertClose = (x, y, delta = 1e-5) =>
  assert.ok(Math.abs(x - y) < delta, JSON.stringify({ x, y, delta }))
assert.deepEqual(restorePlant(), originalPlant())
assert.deepEqual(restorePlant({ steam: false, pump: 0, flame: null, moved: 1 }), {
  steam: false,
  pump: true,
  flame: true,
  moved: false,
})
assert.deepEqual(readMeters({ elapsed: NaN, charge: 999, arc: -8, reverse: 9 }), {
  elapsed: 0,
  charge: 166,
  arc: 0,
  reverse: false,
})
const plan = buildPlan(),
  start = returnMain.at(0),
  end = returnMain.at(returnMain.length)
assertClose(start.x, end.x)
assertClose(start.z, end.z)
assertClose(around(start.yaw - end.yaw), 0)
let clearance = 99
const local = plan.walls.filter(([a, b, c, d]) => b > 40 && a < 56 && c < 18 && d > 0)
for (let d = 0; d < returnMain.length; d += 0.005) {
  const { x, z } = returnMain.at(d)
  for (const [a, b, c, e] of local)
    clearance = Math.min(clearance, Math.hypot(Math.max(0, a - x, x - b), Math.max(0, c - z, z - e)))
}
assert.ok(clearance > 1.03)
const cases = []
for (const dt of [0.094, 1 / 24, 1 / 60, 1 / 144]) {
  for (const approach of [0, 1, -1]) {
    const r = circuit()
    r.restore(false)
    let last = r.state(),
      doors = 0,
      moved = 0,
      nearest = 100,
      seen = 0,
      sounds = 0
    for (let t = 0; t < 135; t += dt) {
      const walking = approach && t > 0 && t < 16
      const x = walking ? 42.81 : 0,
        z = walking ? 10 + approach * 4.25 * Math.cos((t - 3.6) * 0.83) : 0
      const q = r.tick(dt, true, x, z, !!walking && t > 3, !!walking && t > 3)
      const now = r.state()
      const delta = Math.hypot(last.x - now.x, last.z - now.z)
      assert.ok(delta < dt * 4.54)
      assert.ok(Math.abs(around(last.yaw - now.yaw)) < dt * 7.201)
      if (q?.rustle) sounds++
      if (q) seen++
      if ((last.z - 5.11) * (now.z - 5.11) < 0) doors++
      if (walking) nearest = Math.min(nearest, Math.hypot(now.x - x, now.z - z))
      moved += delta
      last = now
    }
    assert.ok(moved > 110 && doors >= 5 && seen > 0 && sounds > 10)
    assert.ok(nearest > 1.34)
    const copy = circuit()
    copy.restore(true, readMeters(r.save(47.6)))
    assertClose(copy.state().arc, last.arc)
    assertClose(copy.state().elapsed, last.elapsed)
    assert.equal(copy.state().sign, last.sign)
    // The restart is audible immediately. Never dematerialise in shot.
    for (let i = 0; i < 25; i++) assert.ok(r.tick(dt, false, 1, 1, false, true))
    assert.equal(r.tick(dt, false, 1, 1, false, false), undefined)
    assert.equal(r.active(), false)
    cases.push({ dt, doors, moved, nearest })
  }
}
const hidden = circuit()
for (let i = 0; i < 180; i++) assert.equal(hidden.tick(0.06, true, 48, 0, false, true), undefined)
assert.ok(hidden.tick(0.04, true, 48, 0, false, false))
console.log(
  'Return line',
  returnMain.length.toFixed(2),
  'm, minimum masonry clearance',
  clearance.toFixed(3),
  'm. Passed',
  cases.length,
  'runs. Nearest body',
  Math.min(...cases.map((v) => v.nearest)).toFixed(3),
  'm'
)
