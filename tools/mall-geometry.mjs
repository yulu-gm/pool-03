import assert from 'node:assert/strict'
import { buildMall, Joinery, k } from '../src/galleria/build.ts'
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
    index = rectangleIndex()
  const layout = new Joinery((g) => {
    const p = g.pos,
      nn = g.normals
    for (let i = 0; i < p.length; i += 12) {
      index(g, i)
      const m = g.material[(4 * i) / 3 + 3]
      const floor = nn[i + 1] > 0.9999 && [k.floor, k.cement, k.tile, k.carpet, k.stone, k.tread].includes(m)
      const roof = m === k.sky || (nn[i + 1] < -0.9999 && (m === k.ceiling || m === k.paint))
      if (!floor && !roof) continue
      const x = [0, 3, 6, 9].map((j) => CX + p[i + j]),
        z = [1, 4, 7, 10].map((j) => CZ + p[i + j + 1])
      const [a, b, c, d] = [Math.min(...x), Math.max(...x), Math.min(...z), Math.max(...z)]
      if ((b - a) * (d - c) < 0.72) continue
      const h = Math.min(p[i + 1], p[i + 4], p[i + 7], p[i + 10])
      ;(floor ? floors : roofs).push([a, b, c, d, h])
    }
  })
  buildMall(layout)
  const over = (x, z, [a, b, c, d]) => x >= a - 1e-6 && x <= b + 1e-6 && z >= c - 1e-6 && z <= d + 1e-6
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
