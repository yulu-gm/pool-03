import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import { Joinery, k } from '../../../src/galleria/kit.ts'
import { Ground } from '../../../src/v7/shared/body.ts'
import { navigation } from '../../../src/v7/shared/navigation.ts'
import { WALKER } from '../../../src/v7/shared/space.ts'
import { byId, hides, landings } from '../../../src/v7/mall/plan.ts'
import { shops } from '../../../src/v7/mall/shops/index.ts'
import { shell } from '../../../src/v7/mall/shell/index.ts'
import { shelters, lockerSolids } from '../../../src/v7/mall/concourse/hides.ts'

// Production geometry and bake geometry must agree down to the UVs. Catch drift
// in random layouts even when the author hasn't regenerated the full bake yet.
function collect(offline) {
  const digest = createHash('sha256'),
    ids = new Set(),
    blocks = []
  let triangles = 0
  const g = new Joinery((batch, glass) => {
    const { pos, material, normals, uv, light, ix, tag } = batch
    const count = pos.length / 3
    assert.equal(normals.length, count * 3)
    assert.equal(material.length, count * 4)
    assert.equal(uv.length, count * 2)
    assert.equal(light.length, count * 2)
    assert(ix.every((n) => n >= 0 && n < count))
    assert(tag.startsWith('shop:'))
    ids.add(tag.slice(5))
    digest.update(tag + glass)
    for (const field of [pos, material, normals, uv, light, ix]) {
      assert(field.every(Number.isFinite), tag + ' nonfinite vertex')
      digest.update(new Float32Array(field))
    }
    for (let j = 0; j < count; j++) {
      if ([k.neon, k.print].includes(material[j * 4 + 3])) {
        assert(uv[j * 2] > 0 && uv[j * 2] < 1 && uv[j * 2 + 1] > 0 && uv[j * 2 + 1] < 1, tag + ' UV')
      }
    }
    triangles += ix.length / 3
  }, offline)
  g.density = 10
  const slices = Array.from(shops(g, { block: (b) => blocks.push(b) })).length
  g.group('end')
  assert.equal(ids.size, 15)
  assert.equal(new Set(blocks.map((b) => b.id)).size, blocks.length)
  for (const b of blocks) assert(b.x0 < b.x1 && b.z0 < b.z1 && b.bottom < b.top, b.id)
  for (const field of [g.lampData, g.chartData]) assert(field.every(Number.isFinite))
  const pixels = Array.from(g.plates.values()).reduce((n, p) => n + p.w * p.h, 0)
  assert(pixels < 4000000 && triangles < 450000, 'Shop atlas or triangle budget')
  return {
    ids,
    blocks,
    plates: g.plates,
    lights: g.lampData,
    triangles,
    pixels,
    slices,
    hash: digest.digest('hex'),
  }
}

const live = collect(false)
assert.deepEqual(collect(true), live)
const supports = [],
  blocks = [...live.blocks],
  dynamic = []
const survey = { block: (b) => blocks.push(b), support: (s) => supports.push(s) }
const structure = new Joinery(() => {})
Array.from(shell(structure, survey))
shelters(structure, survey)
for (const h of hides) if (h.kind === 'locker') lockerSolids(dynamic, h, 0)
const ground = new Ground({ blocks, supports, dynamic })
const probes = { lab: [-26.071, -17.92], disc: [-1.03, -15.72] }
const points = { N: [0, 0.52], E: [-0.52, 0], S: [0, -0.52], W: [0.52, 0] }
const failures = []
let routes = 0,
  approaches = 0,
  passes = 0
const check = (ok, msg) => {
  if (!ok) failures.push(msg)
}
for (const id of live.ids) {
  const r = byId[id]
  const doors = r.doors.map((d) => (d.internal ? landings[d.tag] : [d.x + points[d.s][0], d.z + points[d.s][1]]))
  // Restrict each search to the shop footprint. Escaping to an adjacent room and
  // walking around a misplaced rack must never make a blocked retail route pass.
  const bounds = { x0: r.l + 0.19, x1: r.right - 0.19, z0: r.t + 0.19, z1: r.b - 0.19 }
  for (const [height, radius] of [
    [WALKER.height, WALKER.radius],
    [2.1, 0.316],
  ]) {
    const nav = navigation(ground, bounds, height, radius)
    const targets = doors.slice()
    if (probes[id]) targets.push(probes[id])
    for (const h of hides) if (h.room === id) targets.push(...h.fronts)
    for (const [j, p] of targets.entries()) {
      const hit = ground.hit(...p, 0, height, radius)
      check(!hit && ground.floor(...p) === 0, [id, height, p, 'occupied', hit?.id])
      for (let k = 0; k < Math.min(j, doors.length); k++) {
        const path = nav.route(doors[k], p)
        check(path, [id, height, doors[k], p, 'no internal path'])
        if (path) {
          for (let q = 1; q < path.length; q++) {
            check(nav.clear(path[q - 1], path[q]), [id, height, 'blocked leg', path[q - 1], path[q]])
          }
        }
        if (j < doors.length) routes++
        else approaches++
      }
    }
  }
  if (id === 'stockRun' || id === 'alley') {
    check(!ground.sight([r.l + 0.56, r.z], [r.right - 0.56, r.z]), [id, 'straight sightline'])
  }
}
for (const h of hides) {
  const under = h.kind === 'desk',
    height = under ? 0.84 : WALKER.height
  dynamic.length = 0
  if (!under) lockerSolids(dynamic, h, 1)
  for (const [x, z] of h.fronts) {
    const feet = { x, z, y: 0 }
    ground.move(feet, h.x - x, h.z - z, height)
    check(Math.hypot(feet.x - h.x, feet.z - h.z) < 0.001, [h.id, 'entrance', x, z, feet.x, feet.z])
    ground.move(feet, x - h.x, z - h.z, height)
    check(Math.hypot(feet.x - x, feet.z - z) < 0.001, [h.id, 'exit', x, z, feet.x, feet.z])
    passes++
  }
}
assert.deepEqual(failures, [])
console.log({
  rooms: live.ids.size,
  triangles: live.triangles,
  plates: live.plates.size,
  pixels: live.pixels,
  lamps: live.lights.length / 8,
  blocks: live.blocks.length,
  slices: live.slices,
  routes,
  approaches,
  hideInOut: passes,
})
