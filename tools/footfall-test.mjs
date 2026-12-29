import { build } from 'esbuild'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { buildPlan } from '../src/plan.ts'

// Compare the articulated shoes against the independent, discrete physics floor,
// at several update rates. A physically plausible camera can still hide a foot
// planted through a riser or sliding away from the sound and wet footprint.
mkdirSync('bake/tmp', { recursive: true })
await build({
  stdin: {
    contents: "export {createWalker} from './src/simulation.ts'; export {floorUnder} from './src/inStep.ts'",
    resolveDir: process.cwd(),
  },
  format: 'esm',
  bundle: true,
  packages: 'external',
  platform: 'node',
  outfile: 'bake/tmp/footfall.mjs',
})
const { createWalker, floorUnder } = await import('../bake/tmp/footfall.mjs')
const plan = buildPlan()
const walker = await createWalker(plan, () => {})
const paths = {
  hall: [27.1, 11.2, 0.01],
  flood: [16.12, -32, 0.07],
  stair: [10.8, -41.112, 0],
  down: [10.8, -46.8, Math.PI],
  pool: [-0.713, 6.27, 0.11],
  carpet: [15.5, 28.001, -1.57],
  wet: [16.34, -31.68, Math.PI],
  stand: [15.64, 28.13, -1.57],
  well: [34.04, 16.51, Math.PI, 1],
  crouch: [27.11, 8.61, 0.015],
  back: [27.03, 5.42, 0],
  side: [15.16, 7.3, 0],
  run: [27.13, 11.8, 0.016],
  dry: [16.32, -30.12, Math.PI],
}
let steps = 0,
  peak = 0,
  clearance = Infinity,
  contacts = 0
for (const hz of [30, 60, 120]) {
  for (const [name, [x, z, yaw, deck = 0]] of Object.entries(paths)) {
    walker.moveTo(x, z, yaw, -1.44, deck)
    let previous
    for (let i = 0; i < hz * 4; i++) {
      const moving = i < 3.4 * hz
      walker.step(1 / hz, {
        forward: name === 'back' ? -1 : name === 'side' || name === 'stand' || !moving ? 0 : 1,
        right: name === 'side' && moving ? 1 : 0,
        turn: 0,
        tilt: 0,
        crouch: name === 'crouch' || (name === 'stand' && i >= 1.6 * hz),
        zoom: false,
        fast: name === 'run',
      })
      const p = walker.operator()
      const feet = p.feet,
        where = name + ' at ' + hz + ' Hz, frame ' + i
      assert.equal(feet.length, 2, where)
      const gap = Math.hypot(feet[1].x - feet[0].x, feet[1].z - feet[0].z)
      assert.ok(gap > 0.117, where + ' boots crossed')
      clearance = Math.min(clearance, gap)
      for (const [j, shoe] of feet.entries()) {
        steps++
        const { x, y, z, angle, pitch } = shoe,
          last = previous?.[j]
        assert.ok(Object.values(shoe).every(Number.isFinite), where)
        if (last) {
          const speed = hz * Math.hypot(x - last.x, z - last.z)
          const rise = hz * Math.abs(y - last.y)
          assert.ok(speed < 6.91 && rise < 3, where + ' discontinuity ' + [speed, rise])
        }
        const plant = p.planted[j]
        if (plant && (p.phase / Math.PI + 5 - j) % 2 < 0.68 && p.stride > 0.986) {
          const slip = Math.hypot(
            x - 0.055 * Math.sin(angle) - plant.x,
            z - 0.055 * Math.cos(angle) - plant.z
          )
          assert.ok(slip < (name === 'run' ? 0.04 : 0.008), where + ' slip ' + slip)
          if (name !== 'run') peak = Math.max(peak, slip)
          contacts++
        }
        for (const d of [-0.061, 0, 0.061, 0.167]) {
          const ground = floorUnder(plan, p, x - d * Math.sin(angle), z - d * Math.cos(angle))
          const bottom = y + Math.sin(pitch) * d - 0.082
          assert.ok(bottom >= ground - 0.001, where + ' tread penetration ' + (ground - bottom))
        }
      }
      previous = feet
    }
  }
}
assert.ok(contacts > 2000, 'Expected a sustained planted phase')
console.log(
  'Footfalls:',
  steps,
  'shoe poses,',
  contacts,
  'contacts, max walk slip',
  (peak * 1000).toFixed(1),
  'mm, min ankle gap',
  Math.floor(clearance * 1000),
  'mm'
)
