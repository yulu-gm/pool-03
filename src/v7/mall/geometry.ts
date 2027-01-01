import type { Joinery, Batch } from '../../galleria/kit.ts'
import type { Survey } from '../shared/space.ts'
import { rooms } from './plan.ts'
import { shell } from './shell/index.ts'
import { fixtures } from './lighting/fixtures.ts'
import { shops } from './shops/index.ts'
import { concourse } from './concourse/index.ts'

// Identical order in the offline solver and live build. No camera-dependent
// branches here. Yield boundaries let the host build a little at a time.
const noop: Survey = { block() {}, support() {} }

// Cheap runtime guard for stale chart layouts of exactly the same height.
// Read each quad's first and opposite texel centre, including the sign
// that distinguishes vertex samples. The offline check additionally
// verifies the full mesh, lights, neighbouring receivers and solver.
export function chartLayout(key: number, batch: Batch) {
  const a=batch.light
  key = Math.imul(key ^ batch.ix.length, 16777619)
  for(let i=0;i<a.length;i+=4) {
    const u=Math.round(a[i]*2), v=Math.round(a[i+1]*2)
    key=Math.imul(key ^ (u + v*32768), 16777619)
  }
  return key>>>0
}
export function* geometry(g: Joinery, s: Survey = noop): Generator<void> {
  g.density = 10
  yield* shell(g, s)
  g.group('fixtures')
  fixtures(g, rooms)
  yield
  yield* shops(g, s)
  yield* concourse(g, s)
  g.group('end')
}
