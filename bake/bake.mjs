import { buildPlan, albedo, SUN, M } from '../src/plan.ts'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { dataMap } from './image.mjs'

const plan = buildPlan()
const mode = process.argv[2] || 'final'
const [ppm, coarse, samples, count, bounces, width] = {
  sketch: [6, 2, 14, 12, 3, 1024],
  test: [12, 3.4, 36, 40, 4, 2048],
  final: [25, 5.7, 112, 148, 6, 4096],
  fine: [31, 7.2, 200, 294, 7, 4096],
}[mode]
const strength = [5.55, 4.94, 3.87]
const rects = plan.faces.map((f, id) => {
  // Small steel details are resolved in the finish shader. Reserve the
  // densest sampling for visible indoor surfaces and the camera route.
  const scale = id < plan.annexStart ? 1 : id >= plan.upperStart ? 0.684 : 0.873
  const density = f.receiver
    ? ppm * 0.416
    : f.bakeOnly
      ? 0.021
      : scale *
        (f.m === M.sky || f.m === M.lamp || f.m === M.opal || f.m === M.skylit
          ? 0.025
          : f.m === M.shelves
            ? ppm * 0.51
            : f.m === M.conduit
              ? ppm * 0.669
              : f.m === M.weave || f.m === M.parchment
                ? ppm * 0.837
                : f.m === M.service || f.m === M.riser
                  ? ppm * 0.49
                  : f.m === M.facade
                    ? ppm * 0.636
                    : f.m === M.steel || f.m === M.white || f.m === M.plaster || f.m === M.ceiling
                      ? ppm * 0.65
                      : f.m === M.paper || f.m === M.carpet
                        ? ppm * 0.84
                        : ppm)
  const w = Math.max(2, Math.ceil(Math.hypot(...f.u) * density))
  const h = Math.max(2, Math.ceil(Math.hypot(...f.v) * density))
  return { id, w, h, x: 0, y: 0 }
})
const pad = 2
function pack(list) {
  const rows = []
  let height = 0
  for (const r of list.slice().sort((a, b) => b.h - a.h || b.w - a.w)) {
    let row = rows.find((k) => k.x + r.w + 2 * pad <= width && k.h >= r.h)
    if (!row) {
      row = { y: height + pad, x: 0, h: r.h }
      rows.push(row)
      height += r.h + pad * 2
    }
    r.x = row.x + pad
    r.y = row.y
    row.x += r.w + 2 * pad
  }
  if (height > 4096) throw Error('atlas too tall ' + height)
  return height
}
const halls = rects.slice(0, plan.annexStart),
  annex = rects.slice(plan.annexStart)
const height = pack(halls),
  nightHeight = pack(annex)
console.log('Baking', mode, width, height, nightHeight, plan.faces.length)
if (process.argv.includes('--layout')) process.exit(0)
const tmp = 'bake/tmp'
mkdirSync(tmp, { recursive: true })
const input = [plan.faces.length, coarse, samples, count, bounces, ...SUN, ...strength]
for (const [i, f] of plan.faces.entries())
  input.push(...f.p, ...f.u, ...f.v, ...f.n, ...albedo[f.m], ...f.emit, f.m, f.hole, rects[i].w, rects[i].h)
execFileSync(
  process.env.CXX || 'c++',
  ['-O3', '-std=c++20', '-ffast-math', '-pthread', 'bake/radiosity.cpp', '-o', tmp + '/baker'],
  { stdio: 'inherit' }
)
execFileSync(tmp + '/baker', [], { input: input.join(' '), stdio: ['pipe', 'inherit', 'inherit'] })
const data = readFileSync(tmp + '/lm.raw')
let ptr = 0
function encode(list, height, file) {
  const rgb = Buffer.alloc(3 * width * height)
  for (const { w, h, x, y } of list) {
    for (let j = -pad; j < h + pad; j++)
      for (let i = -pad; i < w + pad; i++) {
        const ix = ptr + (Math.min(w - 1, Math.max(i, 0)) + w * Math.min(h - 1, Math.max(j, 0))) * 3
        const t = ((y + j) * width + x + i) * 3
        rgb[t] = data[ix]
        rgb[t + 1] = data[ix + 1]
        rgb[t + 2] = data[ix + 2]
      }
    ptr += w * h * 3
  }
  dataMap(rgb, 3, width, height, file)
}
dataMap(readFileSync(tmp + '/light-volume.raw'), 3, 666, 1672, 'volume')
encode(halls, height, 'lm')
encode(annex, nightHeight, 'annex')
if (ptr !== data.length) throw Error('atlas data size')
writeFileSync(
  'assets/atlas.json',
  JSON.stringify({ width, height, nightHeight, strength, rects: rects.map((r) => [r.x, r.y, r.w, r.h]) })
)
