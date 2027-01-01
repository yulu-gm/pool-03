import assert from 'node:assert/strict'
import * as T from 'three'
import { materialWarmup } from '../src/materialWarmup.ts'
import { garageInView, mallInView, mallShots } from '../src/galleria/plan.ts'

// Exercise scheduling and device replacement without a browser or graphics driver.
const materials = Array.from({ length: 3 }, () => new T.ShaderMaterial())
const probe = new T.WebGLCubeRenderTarget(4)
const jobs = []
let target = null,
  lost = false,
  parallel = true
const renderer = {
  extensions: { has: () => parallel },
  getContext: () => ({ isContextLost: () => lost }),
  getRenderTarget: () => target,
  setRenderTarget: (t) => {
    target = t
  },
  compileAsync(mesh) {
    assert.equal(target, probe)
    assert.ok(mesh.geometry.hasAttribute('normal') && mesh.geometry.hasAttribute('position'))
    return new Promise((finish) => jobs.push({ material: mesh.material, finish }))
  },
}
const prepare = (mobile) => materialWarmup(renderer, new T.Scene(), new T.Camera(), probe, materials, mobile)
const batch = prepare(false)
batch.idle()
batch.idle()
assert.equal(jobs.length, 1)
jobs[0].finish()
await Promise.resolve()
batch.idle()
assert.equal(jobs.length, 2)
assert.equal(batch.prepare(), false)
assert.equal(batch.prepare(), false)
assert.equal(target, null)
assert.deepEqual(jobs.map((j) => j.material), materials)

lost = true
batch.invalidate()
batch.prepare()
assert.equal(jobs.length, 3)
const stale = jobs.splice(0)
lost = false
batch.prepare()
for (const job of stale) job.finish()
await Promise.resolve()
assert.equal(batch.progress(), '0 / 3')
assert.equal(batch.prepare(), false)
assert.equal(jobs.length, 3)
for (const job of jobs.splice(0)) job.finish()
await Promise.resolve()
assert.equal(batch.prepare(), true)

for (const [mobile, extension] of [[true, true], [false, false]]) {
  parallel = extension
  const constrained = prepare(mobile)
  constrained.idle()
  assert.equal(jobs.length, 0)
  for (const mat of materials) {
    constrained.prepare()
    assert.equal(jobs.length, 1)
    const job = jobs.pop()
    assert.equal(job.material, mat)
    job.finish()
    await Promise.resolve()
  }
  assert.equal(constrained.prepare(), true)
}

// Both wings are required at the passage, but not below the subway stairs.
for (const [i, [x, z, , , deck]] of mallShots.entries()) {
  assert.ok(mallInView(x, z, !deck))
  assert.equal(garageInView(x, z), i === 4)
}
assert.ok(garageInView(0, 10) && !mallInView(0, 10, true))
console.log('Material scheduling, graphics reset and entry sightlines passed')
