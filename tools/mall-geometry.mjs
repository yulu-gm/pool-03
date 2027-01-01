import assert from 'node:assert/strict'
import { Ray, Vector3 } from 'three'
import { leaks, flangeHeight } from '../src/galleria/roofLeaks.ts'
import { buildMall, Joinery, k } from '../src/galleria/build.ts'
import {
  top,
  toe,
  spindle,
  invert,
  lowerReturn,
  upperReturn,
  pairs,
  curbEdge,
  skirtEdge,
} from '../src/galleria/marketPlan.ts'
import { CX, CZ, UP, levelAt, stairAt, mallColliders, mallShots } from '../src/galleria/plan.ts'

// Detect two pieces of joinery fighting for a pixel. Keep front/back
// faces separate and skip angled millwork, triangles and tiny details.
function rectangleIndex() {
  const planes = new Map()
  return (batch, i) => {
    const { pos, normals } = batch
    const axis = normals.slice(i, i + 3).findIndex((n) => Math.abs(n) > 0.999999)
    if (axis < 0) return
    const span = (k) => {
      const points = [0, 3, 6, 9].map((j) => pos[i + j + k])
      return [Math.min(...points), Math.max(...points), points]
    }
    const [v, w] = span(axis)
    if (w - v > 0.00003) return
    const [a, b, x] = span((axis + 1) % 3),
      [c, d, y] = span((axis + 2) % 3)
    if ((b - a) * (d - c) < 0.0001) return
    const inner = (p, l, h) => p.some((t) => t > l + 0.00001 && t < h - 0.00001)
    if (inner(x, a, b) || inner(y, c, d)) return
    const key = [axis, Math.sign(normals[i + axis]), Math.round(v * 100000)].join(',')
    if (!planes.has(key)) planes.set(key, [])
    const faces = planes.get(key)
    for (const [l, r, t, h, tag] of faces) {
      if (Math.min(r, b) - Math.max(l, a) > 0.0001 && Math.min(h, d) - Math.max(t, c) > 0.0001) {
        assert.fail('Coincident mall faces ' + [tag, batch.tag, key, a, b, c, d])
      }
    }
    faces.push([a, b, c, d, batch.tag])
  }
}

// Collect actual support faces from the same batches used by the browser.
// The two moving stair belts are locked, so each metal step is a surface.
export function mallSurvey() {
  const floors = [],
    roofs = [],
    index = rectangleIndex(),
    ends = new Map(),
    risers = new Set()
  const drains = leaks.map(({ x, z }) => ({
    ray: new Ray(new Vector3(x, -0.01, z), new Vector3(0, 1, 0)),
    floor: false,
    flange: false,
  }))
  const a0 = new Vector3(),
    b0 = new Vector3(),
    c0 = new Vector3(),
    hit = new Vector3()
  const layout = new Joinery((g) => {
    const p = g.pos,
      nn = g.normals
    for (let i = 0; i < g.ix.length; i += 3) {
      a0.fromArray(p, 3 * g.ix[i])
      b0.fromArray(p, 3 * g.ix[i + 1])
      c0.fromArray(p, 3 * g.ix[i + 2])
      for (const d of drains) {
        if (!d.ray.intersectTriangle(a0, b0, c0, false, hit)) continue
        if (hit.y < 0.001) d.floor = true
        else if (Math.abs(hit.y - flangeHeight) < 0.001) d.flange = true
        else assert.ok(hit.y > flangeHeight, 'Roof drop obstructed by ' + g.tag + ' at ' + hit.toArray())
      }
    }
    for (let i = 0; i < p.length; i += 12) {
      index(g, i)
      const m = g.material[(4 * i) / 3 + 3]
      // A longitudinal rail edge that does not meet its neighbour lets
      // a sliver of the bright skylight through on the return bend.
      if (m === k.belt) {
        for (const [offset, sign] of [
          [0, 1],
          [3, -1],
          [9, 1],
          [6, -1],
        ]) {
          const key = p
            .slice(i + offset, i + offset + 3)
            .map((v) => +v.toFixed(6))
            .join(',')
          ends.set(key, (ends.get(key) ?? 0) + sign)
        }
      }
      const floor =
        nn[i + 1] > 0.9999 &&
        [k.floor, k.cement, k.tile, k.carpet, k.stone, k.tread, k.ribbed, k.terrazzo].includes(m)
      const roof =
        m === k.sky || (nn[i + 1] < -0.9999 && [k.ceiling, k.paint, k.formwork, k.render].includes(m))
      if (!floor && !roof) continue
      const x = [0, 3, 6, 9].map((j) => CX + p[i + j]),
        z = [1, 4, 7, 10].map((j) => CZ + p[i + j + 1])
      const [a, b, c, d] = [Math.min(...x), Math.max(...x), Math.min(...z), Math.max(...z)]
      // The two independent escalator tread pans are narrower than
      // the stairwell landing. Check every bearing surface and its height.
      if (m === k.ribbed && c > CZ + top - 0.001 && d <= CZ + toe + 0.001 && floor) {
        const j = Math.round((CZ + toe - d) / 0.4)
        const centre = CX + spindle
        const s = a > centre ? 1 : -1
        assert.ok(j >= 0 && j < pairs && Math.abs(c - d + 0.4) < 1e-6)
        assert.ok(Math.abs(d - (CZ + toe - 0.4 * j)) < 1e-6)
        assert.ok(Math.abs(b - a - (curbEdge - skirtEdge)) < 1e-6)
        assert.ok(Math.abs((a + b) * 0.5 - centre - s * (curbEdge + skirtEdge) * 0.5) < 1e-6)
        assert.ok(Math.abs(p[i + 1] - invert - 0.2 * (j + 1)) < 1e-6)
        risers.add(s * (j + 1))
      } else if ((b - a) * (d - c) < 0.72) continue
      const h = Math.min(p[i + 1], p[i + 4], p[i + 7], p[i + 10])
      ;(floor ? floors : roofs).push([a, b, c, d, h])
    }
  })
  buildMall(layout)
  assert.ok(
    drains.every((d) => d.floor && d.flange),
    'Missing support under a ceiling leak',
  )
  const over = (x, z, [a, b, c, d]) => x >= a - 1e-6 && x <= b + 1e-6 && z >= c - 1e-6 && z <= d + 1e-6
  assert.ok(layout.print.height <= 4096 && layout.map.height <= 4096, 'Mall atlas overflow')
  assert.equal([...layout.plates.keys()].filter((k) => /^record\d+$/.test(k)).length, 24)
  const returns = [new Set(), new Set()],
    south = [new Set(), new Set()]
  for (const [key, balance] of ends) {
    if (!balance) continue
    const [x, y, z] = key.split(',').map(Number)
    const edge = balance > 0 ? 0 : 1
    if (z > 13 && Math.abs(x - spindle) < 2) {
      const height = y - (edge ? 0 : invert)
      assert.ok(
        Math.abs(z - (edge ? top - upperReturn : toe + lowerReturn)) < 0.035 &&
          height > 0.277 &&
          height < 0.47,
        'Exposed south belt ' + key,
      )
      south[edge].add(Math.round(x * 10))
      continue
    }
    const height = y - edge * UP
    assert.ok(
      Math.abs(x + (edge ? 16 : 5.6)) < 0.1 && height > 0 && height < 0.47,
      'Exposed handrail end ' + key
    )
    returns[edge].add(Math.round(z * 10))
  }
  assert.equal(risers.size, pairs * 2)
  assert.ok(ends.size > 100)
  assert.deepEqual([...returns[0]].sort(), [...returns[1]].sort())
  assert.ok(returns[0].size >= 4)
  assert.deepEqual([...south[0]].sort(), [...south[1]].sort())
  assert.ok(south[0].size >= 4)
  const solid = (x, z) => mallColliders[0].some((r) => over(CX + x, CZ + z, r))
  for (const [x, s] of [
    [8.8, 1],
    [-8.8, -1],
    [8.8, -1],
  ]) {
    assert.ok(solid(x + 2.1, 14.19 * s) && solid(x - 2.1, 14.19 * s), 'Step through a display window')
    assert.ok(!solid(x, 14.19 * s), 'Shop entrance blocked')
  }
  assert.ok(solid(8.92, 16.23) && solid(8.92, 19.25) && !solid(8.92, 17.73), 'Aisle between pinball tables')
  function probe(x, z, deck) {
    const h = levelAt(x, z, deck)
    assert.ok(
      floors.some((f) => Math.abs(f[4] - h) < 0.013 && over(x, z, f)),
      'Mall floor ' + [x, z, h]
    )
    const ceiling = roofs.find((r) => r[4] - h > 1.87 && over(x, z, r))
    assert.ok(ceiling, 'Mall ceiling ' + [x, z, h])
  }
  // A separate walk on the upper ring with the actual balustrades and the
  // two stair lips. A missing handrail must fail the survey inside the void.
  const w = 640,
    n = 460,
    sx = CX - 23.68,
    sz = CZ - 22.71,
    seen = new Uint8Array(w * n)
  for (const [a, b, c, d] of mallColliders[1]) {
    for (let j = Math.ceil((c - 0.19 - sz) * 10); j <= (d + 0.19 - sz) * 10; j++)
      for (let i = Math.ceil((a - 0.19 - sx) * 10); i <= (b + 0.19 - sx) * 10; i++) seen[j * w + i] = 1
  }
  const key = (x, z) => Math.round((x - sx) * 10) + Math.round((z - sz) * 10) * w
  const queue = [key(CX - 17, CZ)]
  let samples = 0
  for (let i = 0; i < queue.length; i++) {
    const id = queue[i]
    if (seen[id]) continue
    const u = id % w,
      v = Math.floor(id / w),
      x = sx + u * 0.1,
      z = sz + v * 0.1
    assert.ok(u > 0 && v > 0 && u < w - 1 && v < n - 1, 'Open shopping gallery')
    seen[id] = 2
    samples++
    probe(x, z, 1)
    if (stairAt(x, z) && levelAt(x, z, 1) < UP * 0.5) continue
    for (const j of [id - 1, id + 1, id - w, id + w]) if (!seen[j]) queue.push(j)
  }
  for (const [x, z, , , deck] of mallShots)
    if (deck) assert.equal(seen[key(x, z)], 2, 'Sealed gallery ' + [x, z])
  assert.ok(samples > 80000)
  console.log('Upper galleria', samples, 'samples with support and ceiling')
  return probe
}
