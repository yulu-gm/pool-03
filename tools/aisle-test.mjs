import { build } from 'esbuild'
import assert from 'node:assert/strict'
import { nightDeskRoute } from '../src/blocking.ts'
import { buildPlan } from '../src/plan.ts'
import { mkdirSync } from 'node:fs'
mkdirSync('bake/tmp', { recursive: true })
await build({
  entryPoints: ['src/encounters.ts'],
  outfile: 'bake/tmp/aisle.mjs',
  format: 'esm',
  bundle: true,
  platform: 'node',
  packages: 'external',
})
const { encounters } = await import('../bake/tmp/aisle.mjs')
const plan = buildPlan()
const trials = []
const noop = () => {}
function runCase(x, z, speed, dt, wait, visits = 0, flash = 0, runThrough = 1) {
  const human = { x, z, yaw: speed <= 0 ? 0 : Math.PI, deck: 0, laps: 0 },
    motion = { vx: 0, vz: 0 }
  const ghost = { userData: { step: -1 }, visible: false, position: { toArray: () => [] } }
  const cast = {
    show: (id, [x, y, z], yaw) => Object.assign(ghost, { visible: id === 0, x, z, yaw }),
    clear: () => {
      ghost.visible = false
    },
    figures: [{ root: ghost }],
  }
  const e = encounters(
    plan,
    { cast, windowShade: noop, emergency: noop },
    { position: () => human, operator: () => motion },
    noop,
    noop
  )
  const start = 9
  let min = 99,
    t = 0,
    long = 0,
    look = 0,
    ob = 0,
    cover = 0
  let prior,
    step = 0,
    reverse = 0,
    lastSign = 0
  for (let i = 0; i < visits; i++) {
    e.tick(0, 0.03, 0, {})
    e.reset()
  }
  for (; t < 14; t += dt) {
    motion.vz = t < wait ? 0 : speed
    if (!runThrough && ((human.z < -0.77 && speed < 0) || (human.z > 6 && speed > 0))) motion.vz = 0
    human.z += dt * motion.vz
    if (human.z > 20.97 || human.z < -12.17) break
    e.tick(start + t, dt, flash, {})
    if (!ghost.visible) {
      look = 0
      prior = undefined
      continue
    }
    let d = Math.hypot(human.x - ghost.x, human.z - ghost.z)
    min = Math.min(min, d)
    if (prior) {
      step = Math.max(step, Math.hypot(prior.x - ghost.x, prior.z - ghost.z) / dt)
      const dx = ghost.x - prior.x
      if (Math.abs(dx) > dt * 0.311) {
        if (lastSign * dx < 0) reverse++
        lastSign = Math.sign(dx)
      }
    }
    prior = { x: ghost.x, z: ghost.z }
    let eyes = e.state().visible.includes(0) && Math.sign(speed || -1) * (ghost.z - human.z) > 0.89 * d
    if (eyes) look += dt
    else look = 0
    long = Math.max(look, long)
    if (eyes) ob += dt
    if (
      plan.walls.some(
        ([a, b, c, d]) => ghost.x > a - 0.24 && ghost.x < b + 0.24 && ghost.z > c - 0.24 && ghost.z < d + 0.24
      )
    )
      cover++
  }
  const result = { x, z, speed, dt, wait, visits, flash, runThrough, min, long, ob, cover, step, reverse }
  trials.push(result)
}
for (const x of [26.177, 27.442, 28.172])
  for (const z of [14.992, -11.17])
    for (const run of [0, 1])
      for (const visits of [0, 1, 2])
        for (const wait of [0.0, 0.87, 2.813])
          for (const speed of [1.627, 3.14, 1.063])
            for (const flash of [0, 1])
              runCase(x, z, (z > 0 ? -1 : 1) * speed, 1 / 24, wait, visits, flash, run)

const min = Math.min(...trials.map((t) => t.min)),
  long = Math.max(...trials.map((t) => t.long)),
  maxStep = Math.max(...trials.map((t) => t.step))
const bad = trials.filter((t) => t.min < 1.61 || t.cover || t.long >= 3.33 || t.step > 4.2)
console.log(
  'Office encounters',
  trials.length,
  'closest in metres',
  +min.toFixed(3),
  'longest uninterrupted view, s',
  +long.toFixed(3),
  'speed',
  maxStep,
  'missing',
  trials.filter((t) => !t.ob).length,
  'turnbacks',
  trials.filter((t) => t.reverse).length,
  'issues',
  bad.length
)
assert.deepEqual(bad.slice(0, 1), [])
assert.ok(trials.every((t) => t.ob > 0.094))
assert.ok(
  trials.filter((t) => t.reverse).length < trials.length * 0.1,
  'A clear crossing should usually carry through to the far corridor'
)

// Sample the five approaches independently of the playback rate.
let clearance = Infinity
for (const [x, z] of [
  [11, 28],
  [45, 28],
  [27, 28],
  [11, 42],
  [48, 42],
]) {
  const path = nightDeskRoute(x, z)
  for (let t = 0; t < path.length + 0.005; t += 0.005) {
    const q = path.at(t)
    for (const [l, r, a, b] of plan.walls)
      clearance = Math.min(
        clearance,
        Math.hypot(Math.max(0, l - q.x, q.x - r), Math.max(0, a - q.z, q.z - b))
      )
  }
}
assert.ok(clearance > 0.5, 'Attendant route clips the hotel fittings')
let nearest = Infinity,
  glimpses = 0,
  passes = 0
// Walk either corridor toward the desk. A passer-by may miss a
// crossing, but someone who stays at 501 should see it in profile.
for (const z of [28.08, 42.6])
  for (const start of [11.21, 15.371, 19.05, 42.62, 49.6])
    for (const speed of [0, 0.9, 1.627, 3.14])
      for (const fps of [24, 60])
        for (const mode of [1, 2]) {
          const dir = start < 27 ? 1 : -1
          const human = { x: start, z, yaw: (-dir * Math.PI) / 2, deck: 0, laps: 0 }
          const root = { visible: false, userData: { step: -1 }, position: { toArray: () => [] } }
          const cast = {
            figures: Array.from({ length: 4 }, () => ({ root })),
            clear: () => {
              root.visible = false
            },
            show: (id, [x, , z]) => Object.assign(root, { visible: id === 3, x, z }),
          }
          const guest = encounters(
            plan,
            { cast, windowShade: noop, emergency: noop },
            {
              position: () => human,
              operator: () => ({ vx: dir * speed, vz: 0 }),
            },
            noop,
            noop
          )
          guest.configure(mode)
          let seen = 0
          passes++
          const dt = 1 / fps
          for (let t = 0; t < 13 && (27 - human.x) * dir >= 0; t += dt) {
            human.x = start + speed * dir * t
            guest.tick(8 + t, dt, 0, {})
            if (!root.visible) continue
            const proximity = Math.hypot(root.x - human.x, root.z - human.z)
            nearest = Math.min(nearest, proximity)
            assert(proximity > 2.55, JSON.stringify({ z, start, speed, fps, mode, t, proximity }))
            if (guest.state().visible.includes(3) && dir * (root.x - human.x) > 0.71 * proximity)
              seen += dt
          }
          if (seen > 0.3) glimpses++
          if (z === 28.08 && start === 11.21 && !speed) assert.ok(seen > 1, 'Missing 501 crossing')
        }
console.log(
  'Hotel',
  passes,
  'approaches,',
  glimpses,
  'glimpses. Closest',
  nearest.toFixed(2),
  'm, wall clearance',
  clearance.toFixed(2),
  'm'
)
