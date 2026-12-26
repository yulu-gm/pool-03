import { buildPlan } from '../src/plan.ts'
import { mkdirSync } from 'node:fs'
import { build } from 'esbuild'
import assert from 'node:assert/strict'
mkdirSync('bake/tmp', { recursive: true })
await build({
  entryPoints: ['src/simulation.ts'],
  bundle: true,
  format: 'esm',
  platform: 'node',
  packages: 'external',
  outfile: 'bake/tmp/motion.mjs',
})
const { createWalker } = await import('../bake/tmp/motion.mjs')
const steps = []
let now = 0
const walker = await createWalker(buildPlan(), e => steps.push({ ...e, time: now }))
const rad = 180 / Math.PI
const none = { forward: 0, right: 0, turn: 0, tilt: 0, fast: false, crouch: false, zoom: false }
function run(start, action, duration = 6, fps = 60, scale = 1) {
  walker.moveTo(...start)
  steps.length = 0
  walker.configure(!scale, 1, scale)
  const rows = []
  walker.step(0, none)
  assert.ok(Object.values(walker.pose(1.6)).every(Number.isFinite))
  for (let i = 0; i < Math.round(duration * fps); i++) {
    now = i / fps
    const input = { ...none, ...(typeof action === 'function' ? action(now) : action) }
    walker.step(1 / fps, input)
    const a = walker.position(),
      p = walker.pose(1.6)
    rows.push([
      now,
      (p.y - 1.587 - a.y) * 100,
      (p.x - a.x) * 100,
      (p.yaw - a.yaw) * rad,
      (p.pitch - a.pitch) * rad,
      p.roll * rad,
      a.z,
      a.y,
      a.water,
    ])
    assert.ok(rows.at(-1).every(Number.isFinite))
  }
  return { rows, contacts: [...steps] }
}
const amp = (r, i) => Math.max(...r.map(x => x[i])) - Math.min(...r.map(x => x[i]))
const range = r => [1, 2, 3, 4, 5].map(i => +amp(r, i).toFixed(3))
const office = [27.14, 11.71, 0, -0.071],
  deep = [-3.46, 4.54, 0, -0.047],
  down = [-1.965, 9.54, -0.192, -0.129]
const acts = {
  idle: [office, none],
  walk: [office, { forward: 1 }],
  run: [office, { forward: 1, fast: true }],
  wade: [deep, { forward: 1 }],
  stair: [down, { forward: 1 }],
  turn: [office, t => ({ turn: t > 0.4 && t < 1.35 ? 0.87 : 0 })],
  stop: [office, t => ({ forward: t < 3 ? 1 : 0 })],
}
console.log('Camera motion, peak to peak. Vertical and lateral cm, yaw, pitch and roll degrees.')
for (const [label, [p, action]] of Object.entries(acts)) {
  const { rows, contacts } = run(p, action)
  const stable = run(p, action, 6, 60, 0)
  let a = range(rows)
  console.log(label, a, 'contacts', contacts.length)
  assert.ok(a[2] < 3 && a[3] < 4 && a[4] < 5)
  assert.ok(a[1] < 16 && a[0] < 20)
  assert.ok(range(stable.rows).every(x => x < 0.001))
  assert.equal(contacts.length, stable.contacts.length)
  if (label === 'walk') {
    assert.ok(a[1] > 5 && a[4] > 1)
    const gentle = run(p, action, 6, 60, 0.45)
    assert.ok(Math.abs(amp(gentle.rows, 5) / amp(rows, 5) - 0.45) < 0.01)
    const both = [run(p, action, 6, 30), run(p, action, 6, 120)]
    const zs = both.map(s => s.rows.at(-1)[6])
    assert.ok(Math.abs(zs[0] - zs[1]) < 0.015)
    assert.ok(both.every(s => s.contacts.length === contacts.length))
  }
  if (label === 'stair')
    console.log(
      'tread times',
      contacts.map(e => e.time.toFixed(2) + (e.water ? 'w' : ''))
    )
  if (label === 'stop') assert.ok(amp(rows.slice(-64), 1) < 1.56)
  if (label === 'wade') assert.ok(contacts.every(e => e.water > 0.64))
}
walker.dispose()
