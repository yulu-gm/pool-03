import { propLayout } from './guestLayout.ts'
import { Group } from 'three'
import { deepStrictEqual as requireEqual } from 'node:assert'
import { readFileSync, writeFileSync, openSync, closeSync, writeSync } from 'node:fs'
import { buildPlan } from '../src/plan.ts'
import { dress } from '../src/scenery.ts'
import { suite } from '../src/suite.ts'
import { wallLamp, opal } from '../src/lampProfile.ts'
import { court } from '../src/courtLayout.ts'
import { atelier } from '../src/workshop.ts'
import { glassOrigin, masonry } from '../src/reveals.ts'
import { guestCharts, guestParts, innTexel, inInn, sheetWidth } from '../src/innCharts.ts'
import { albedo, M, type V } from '../src/plan.ts'

// The baker needs triangles but no pixels from the labels. Run the same
// scene constructors offline, with the drawing surface replaced by a sink.
const dummy = () => ctx
const ctx: any = new Proxy(
  { measureText: () => ({ width: 1 }) },
  { get: (o: any, p: string) => o[p] ?? dummy }
)
Object.assign(globalThis, {
  Path2D: class {},
  document: { createElement: () => ({ getContext: dummy }) },
})
const plan = buildPlan(),
  group = new Group()
const { sections, upstairs, guest: layout } = dress(plan, atelier({}, plan), group)
const charts = guestCharts(plan)
const meshes = [...sections, ...upstairs.sections]
console.log(layout)
const mats: Record<number, number> = {}
for (const [id, chart] of charts.walls) {
  const f = plan.faces[id]
  mats[f.m] = (mats[f.m] || 0) + chart.w * chart.h
  if (process.argv.includes('--inspect')) console.log(id, f.m, f.p, f.u, f.v)
}
console.log(mats)

if (layout.height > 4096) throw Error('Hotel light atlas exceeds 4k')
const detail = process.argv.includes('--inspect')
if (detail) process.exit(0)
const check = process.argv.includes('--verify')
const occupation = new Uint8Array(layout.height * sheetWidth)
const zero: V = [0, 0, 0]
type UV = [number, number]
const origin: UV = [0, 0]
function mul(p: V, f: number): V {
  return [p[0] * f, p[1] * f, p[2] * f]
}
function plus(a: V, b: V): V {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
}
const minus = (a: V, b: V) => plus(a, mul(b, -1))
function stream(file: string) {
  if (check) return { write(..._args: number[]) {}, close() {} }
  const fd = openSync('bake/tmp/' + file + '.f32', 'w')
  const values = new Float32Array(1 << 17)
  let off = 0
  const flush = () => {
    writeSync(fd, values.subarray(0, off))
    off = 0
  }
  return {
    write(...a: number[]) {
      if (off + a.length > values.length) flush()
      values.set(a, off)
      off += a.length
    },
    close() {
      flush()
      closeSync(fd)
    },
  }
}
const triangles = stream('triangles'),
  samples = stream('islands'),
  sources = stream('sources')
let count = 0,
  patches = 0,
  texels = 0
// Use the same float32 coordinates as the ray tracer. Canonicalise
// winding and signed zero, but never merge points at a tolerance.
const faces = check ? new Set<string>() : null
const pointKey = (p: V) => p.map(Math.fround).join(',')
function tri(a: V, b: V, c: V, tint: V, s: UV, t: UV, u: UV) {
  if (faces) {
    const key = [pointKey(a), pointKey(b), pointKey(c)].sort().join(' ')
    if (faces.has(key)) throw Error('Coincident transport triangles at ' + key)
    faces.add(key)
  }
  triangles.write(...a, ...b, ...c, ...tint, ...s, ...t, ...u)
  count++
}
function chart(p: V, u: V, v: V, n: V, a: UV, b: UV, c: UV) {
  // Rotate each sampling frame to match its packed UV axes. A one-texel
  // rail gets a sample through its centre, never one at the hidden seam.
  let x = Math.min(a[0], b[0], c[0]) - 0.5,
    y = Math.min(a[1], b[1], c[1]) - 0.5
  let w = Math.max(a[0], b[0], c[0]) - x + 0.5,
    h = Math.max(a[1], b[1], c[1]) - y + 0.5
  if (b[1] !== a[1] || c[0] !== a[0]) [u, v] = [v, u]
  if (x < 0 || y < 0 || x + w > sheetWidth || y + h > layout.height || w < 1 || h < 1)
    throw Error('Patch outside the light atlas')
  for (let row = y; row < y + h; row++)
    for (let px = x; px < x + w; px++) {
      if (occupation[row * sheetWidth + px]++) throw Error('Overlapping light charts')
    }
  samples.write(...p, x, ...u, y, ...v, w, ...n, h)
  texels += w * h
  patches++
}
// A single physically lit room supplies the layers behind the glass.
// Isolate the model outside the acceleration bounds of the main court.
const studio: V = [124, 0, 112]
for (const { p, u, v, n, x, y, w, h, albedo } of suite) {
  const p0 = plus(studio, p),
    a = plus(p0, u),
    b = plus(p0, v),
    c = plus(a, v)
  const s: UV = [x + 0.5, y + 0.5],
    t: UV = [x + w - 0.5, y + 0.5],
    r: UV = [x + 0.5, y + h - 0.5],
    q: UV = [x + w - 0.5, y + h - 0.5]
  chart(p0, u, v, n, s, t, r)
  tri(p0, a, b, albedo, s, t, r)
  tri(a, b, c, albedo, t, r, q)
}
sources.write(...plus(studio, [0.856, -0.458, 3.744]), 3, 0.165, 0.116, 0.073, 0.082)
sources.write(...plus(studio, [0.571, 0.993, 1.51]), 1, 0.117, 0.109, 0.08, 0.215)
sources.write(...plus(studio, [-0.163, -0.133, 0.021]), 2, 0.061, 0.073, 0.087, 0.461)
const ceilingLights = plan.sets.filter((piece) => piece.kind === 'ceilingLamp')
const registered = new Set<(typeof ceilingLights)[number]>()
const swatch: Record<number, V> = {
  [M.brocade]: [0.448, 0.352, 0.231],
  [M.velvet]: [0.178, 0.044, 0.034],
  [M.facade]: [0.557, 0.535, 0.467],
  [M.coping]: [0.26, 0.278, 0.237],
  [M.bridge]: [0.125, 0.139, 0.133],
  [M.vault]: [0.638, 0.596, 0.489],
}
for (const [id, face] of plan.faces.entries()) {
  const { u, v, n, m, emit, bakeOnly } = face
  const p = glassOrigin(face)
  const island = charts.walls.get(id)
  const center = plus(p, mul(plus(u, v), 0.5))
  const [x, y, z] = center
  if (!island && !inInn(...center) && p === face.p) continue
  if (m === M.skylit || m === M.distemper) continue
  if (emit[0] && bakeOnly) {
    // Circular ceiling glass and the suspended chandelier. The sconce
    // reflectors are taken from their actual placement, below.
    if (n[1] < -0.9) {
      const dome = ceilingLights.find(({ p }) => Math.hypot(p[0] - x, p[2] - z) < 0.001)
      if (dome) {
        if (registered.has(dome)) throw Error('More than one emitter on a bowl')
        registered.add(dome)
      }
      const radius = Math.hypot(...u) * 0.48
      sources.write(
        x,
        dome ? dome.p[1] + opal[0][1] : y - 0.01,
        z,
        dome ? 4 : 2,
        ...mul(emit, radius * radius * (dome ? 1.55 : 1.34)),
        dome ? opal.at(-1)![0] : radius
      )
    }
    continue
  }
  if (bakeOnly) continue
  const a = plus(p, u),
    b = plus(p, v),
    c = plus(a, v)
  const st = (s: number, t: number) => (island ? (innTexel(island, s, t) as UV) : origin)
  const s = st(0, 0),
    t = st(1, 0),
    r = st(0, 1),
    q = st(1, 1)
  const tint = emit[0] ? mul(emit, m === M.opal && x < 21 ? 0.122 : 0.66) : swatch[m] || albedo[m]
  if (island) chart(p, u, v, n, s, t, r)
  if (m === M.facade) {
    const at = (i: number, j: number) => plus(p, plus(mul(u, i), mul(v, j)))
    for (const [l, b, r, t] of masonry(plan, face)) {
      tri(at(l, b), at(r, b), at(l, t), tint, st(l, b), st(r, b), st(l, t))
      tri(at(r, b), at(l, t), at(r, t), tint, st(r, b), st(l, t), st(r, t))
    }
  } else {
    tri(p, a, b, tint, s, t, r)
    tri(a, b, c, tint, t, r, q)
  }
}
if (registered.size !== ceilingLights.length) throw Error('Unlit ceiling fixture')
for (const o of plan.sets)
  if (o.kind === 'sconce') {
    sources.write(
      o.p[0] + Math.sin(o.r) * wallLamp.projection,
      o.p[1] + wallLamp.lift,
      o.p[2] + Math.cos(o.r) * wallLamp.projection,
      5,
      0.191,
      0.111,
      0.047,
      wallLamp.hem
    )
  }
for (const i of [-1, 1])
  for (const j of [-1, 1]) {
    sources.write(
      court.x + i * court.bollard,
      court.lampY,
      court.z + j * court.lampZ,
      2,
      0.068,
      0.044,
      0.024,
      0.091
    )
  }
// Adjacent rooms contribute through the door openings. These diffuse
// sources are behind the far jamb, outside the lightmapped volume.
function portal(p: V, u: V, v: V, radiance: V) {
  const a = plus(p, u),
    b = plus(p, v),
    c = plus(a, v)
  tri(p, a, b, radiance, origin, origin, origin)
  tri(a, b, c, radiance, origin, origin, origin)
}
portal([24.94, 0, 25.85], [4.32, 0, 0], [0, 2.79, 0], [0.416, 0.46, 0.311])
portal([40.37, 0, 25.9], [4.46, 0, 0], [0, 2.73, 0], [0.138, 0.177, 0.182])
portal([35.7, 0, 30.06], [3.63, 0, 0], [0, 2.7, 0], [0.094, 0.099, 0.087])
portal([9.59, 0, 26.16], [0, 0, 18.32], [0, 2.6, 0], [0.148, 0.075, 0.036])
portal([50.32, 0, 26.16], [0, 0, 18.32], [0, 2.6, 0], [0.131, 0.141, 0.148])
for (const x of [11.4825, 19.4175]) {
  portal([x - 1.09, 8.16, 29.72], [2.18, 0, 0], [0, 2.33, 0], [0.219, 0.309, 0.331])
}
const leafPairs: number[][] = []
const exclude = new Set([3, 4, 5, 25, 30, 31, 32, 41, 74, 85, 86, 87, 88, 145, 166])
for (const { geometry: g } of meshes) {
  const point = g.getAttribute('position'),
    normal = g.getAttribute('normal'),
    pigment = g.getAttribute('pigment'),
    coating = g.getAttribute('coating'),
    attr = g.getAttribute('inn')
  if (!attr) continue
  const uv = (i: number): UV => [attr.getX(i) - 0.5 * Math.sign(attr.getX(i)), attr.getY(i) - 0.5]
  const get = (a: typeof point, i: number): V => [a.getX(i), a.getY(i), a.getZ(i)]
  for (let i = 0; i < point.count; i++) {
    const x = attr.getX(i)
    if (x === 0) continue
    if (x < 0) {
      const a = uv(i)
      a[0] *= -1
      chart(get(point, i), zero, zero, get(normal, i), a, a, a)
    } else {
      const p = get(point, i)
      chart(
        p,
        minus(get(point, i + 1), p),
        minus(get(point, i + 2), p),
        get(normal, i),
        uv(i),
        uv(i + 1),
        uv(i + 2)
      )
      i += 3
    }
  }
  // Trace each two-sided sheet once. Asking a BVH to choose between
  // coincident triangles makes the bounced radiance depend on build order.
  const reverse = new Int32Array(point.count)
  const slot = (j: number) => sheetWidth * (attr.getY(j) - 1) - attr.getX(j) - 1
  const parts = guestParts(g)
  for (let k = 0; k < parts.length; k += 3) {
    const start = parts[k],
      end = parts[k + 1],
      n = end - start
    const m = coating.getX(start)
    const leaf = m === 140 || m === 154
    if (!leaf && m !== 157 && m !== 158 && m !== 159 && m !== 164) continue
    // Only open cloth and the loose end of a paper roll have a second
    // face in this batch. Its immediately adjacent back has
    // matching coordinates and reversed winding, with the same coating.
    if (
      parts[k + 3] !== end ||
      parts[k + 4] !== end + n ||
      coating.getX(end) !== (leaf ? m + 1 : m) ||
      get(point, start).some((p, c) => p !== get(point, end)[c])
    ) {
      if (leaf) throw Error('Missing leaf underside')
      continue
    }
    for (let i = start; i < end; i++) {
      const back = i + n
      if (
        slot(i) !== slot(start) + i - start ||
        slot(back) !== slot(i) + n ||
        get(point, i).some((p, c) => p !== get(point, back)[c]) ||
        get(normal, i).some((v, c) => Math.abs(v + get(normal, back)[c]) > 0.0001)
      )
        throw Error('Mismatched sheet vertices')
      reverse[i] = back
      reverse[back] = -1
    }
    if (leaf) leafPairs.push([slot(start), n])
    k += 3
  }
  const order = g.index!.array
  for (let i = 0; i < order.length; i += 3) {
    const a = order[i],
      b = order[i + 1],
      c = order[i + 2]
    const m = coating.getX(a)
    if (m === 85) {
      tri(get(point, a), get(point, b), get(point, c), [0.012, 0.018, 0.017], origin, origin, origin)
      continue
    }
    if (reverse[a] < 0 || !attr.getX(a) || exclude.has(m)) continue
    const tint = get(pigment, a).map((x) => Math.max(0, Math.min(0.81, x))) as V
    if (!tint.every(Number.isFinite)) throw Error('Invalid reflectance')
    if (reverse[a] > 0) {
      // Negative y selects paired linear addresses. The sign of x
      // distinguishes transmitting foliage from opaque cloth or paper.
      const sign = m === 140 || m === 154 ? 1 : -1
      const pair = (i: number): UV => {
        if (reverse[i] <= 0 || slot(reverse[i]) >= 1 << 24) throw Error('Invalid sheet address')
        return [sign * (slot(i) + 1), -slot(reverse[i]) - 1]
      }
      tri(get(point, a), get(point, b), get(point, c), tint, pair(a), pair(b), pair(c))
    } else tri(get(point, a), get(point, b), get(point, c), tint, uv(a), uv(b), uv(c))
  }
}
for (const f of [triangles, samples, sources]) f.close()
if (texels !== layout.used) throw Error('Incomplete coverage')
console.log(count, 'triangles', patches, 'islands', texels, 'receivers')
const report = {
  width: sheetWidth,
  ...layout,
  ...propLayout(meshes),
  triangles: count,
  islands: patches,
  leaves: leafPairs.length,
}
if (report.used < report.width * report.height * 0.91) throw Error('Sparse light packing')
if (check) {
  console.log(faces!.size, 'distinct transport triangles')
  const stored = JSON.parse(readFileSync('assets/guest-light.json', 'utf8'))
  requireEqual(report, stored, 'Light chart layout changed. Run npm run bake:hotel')
  process.exit()
}
writeFileSync('bake/tmp/guest-light.json', JSON.stringify(report, null, 2) + '\n')
writeFileSync('bake/tmp/palms.txt', leafPairs.map((a) => a.join(' ')).join('\n'))
// The area of each frustum divided by pi. Tabulate cumulative area
// so a stratified sample covers the steep, almost vertical lip as well.
const f = (n: number) => n.toFixed(9) + 'f'
let area = 0
const rings = opal.map(([r, y], i) => {
  if (i) {
    const [a, b] = opal[i - 1]
    area += (r + a) * Math.hypot(r - a, y - b)
  }
  return 'float3(' + [r, y - opal[0][1], area].map(f).join(',') + ')'
})
const { hem, height, taper, bulbWidth, bulbHeight, bulbOffset } = wallLamp
writeFileSync(
  'bake/tmp/roof.h',
  [
    'constant float3 solar=float3(' + court.sun.map((c) => c + 'f').join(',') + ');',
    'constant float3 bowl[]={' + rings.join(',') + '};',
    'constant uint lastRing=' + (opal.length - 1) + ';',
    'constant float3 cotton=float3(' + [hem, hem * taper, height].map(f).join(',') + ');',
    'constant float3 bulb=float3(' +
      [hem * bulbWidth, height * bulbHeight, bulbOffset].map(f).join(',') +
      ');',
    '',
  ].join('\n')
)
writeFileSync('bake/tmp/extent.txt', sheetWidth + ' ' + layout.height + '\n')
