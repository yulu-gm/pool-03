import { Group } from 'three'
import { writeFileSync, openSync, closeSync, writeSync } from 'node:fs'
import { buildPlan } from '../src/plan.ts'
import { dress } from '../src/scenery.ts'
import { makeFittings } from '../src/fittings.ts'
import { atelier } from '../src/workshop.ts'

// The baker needs triangles but no pixels from the labels. Run the same
// scene constructors offline, with the drawing surface replaced by a sink.
const dummy = () => ctx
const ctx: any = new Proxy(
  { measureText: () => ({ width: 1 }) },
  { get: (o: any, p: string) => o[p] ?? dummy }
)
Object.assign(globalThis, { Path2D: class {}, document: { createElement: () => ({ getContext: dummy }) } })
const plan = buildPlan(),
  group = new Group()
const {
  sections,
  upstairs,
  contact: { width, height, surfaces, pad },
} = dress(plan, atelier({}), group)
const patches = surfaces.map(({ o, a, b, w, h, x, y, radius, strength, fade }) =>
  [x, y, w, h, ...o, ...a, ...b, radius, strength, fade].join(' ')
)
console.log('Contact atlas', width, height, patches.length, 'planes')
if (!process.argv.includes('--layout')) {
  const out = openSync('bake/tmp/shell.f32', 'w')
  let total = 0
  const parts = [...sections, ...upstairs.sections, makeFittings(plan, {})]
  const cutouts = new Set([3, 4, 5, 10, 11, 13, 18, 24, 25, 30, 31, 32, 40, 49, 58, 59, 60, 74])
  for (const { geometry: g } of parts) {
    const a = g.getAttribute('position'),
      k = g.getAttribute('coating')
    const index = g.index!.array
    const xyz = new Float32Array(index.length * 3)
    let p = 0
    for (let i = 0; i < index.length; i += 3) {
      if (k && cutouts.has(k.getX(index[i]))) continue
      for (let j = i; j < i + 3; j++) {
        xyz[p++] = a.getX(index[j])
        xyz[p++] = a.getY(index[j])
        xyz[p++] = a.getZ(index[j])
      }
    }
    total += p / 9
    writeSync(out, xyz.subarray(0, p))
  }
  closeSync(out)
  console.log('Casting triangles', total)
  writeFileSync(
    'bake/tmp/planes.txt',
    [width, height, pad, total, patches.length].join(' ') + '\n' + patches.join('\n') + '\n'
  )
}
