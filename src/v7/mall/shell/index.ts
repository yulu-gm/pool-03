import type { Joinery } from '../../../galleria/kit.ts'
import type { Survey } from '../../shared/space.ts'
import { rooms, byId } from '../plan.ts'
import { plate, columns } from './fabric.ts'
import { atriumWalls, partitions } from './walls.ts'
import { ceiling } from './ceiling.ts'
import { storefront, courtWindows } from './fronts.ts'
import { windows } from './marquees.ts'
import { gallery, rims } from './gallery.ts'
import { stairs } from './stairs.ts'
import { escalators } from './escalators.ts'

export { marquees } from './marquees.ts'

export function* shell(g: Joinery, s: Survey): Generator<void> {
  for (const r of rooms) {
    g.group('shell:' + r.id)
    plate(g, s, r)
    partitions(g, s, r)
    columns(g, s, r)
    ceiling(g, r)
    g.detail(8, () => storefront(g, s, r))
    yield
  }
  g.group('shell:foam')
  atriumWalls(g, s, byId.foam)
  for (let i = 0; i < windows.length; i++) {
    g.detail(6, () => courtWindows(g, s, i))
    // Six consecutive dressed windows can block a sprint out of M2.
    // The caller decides when to suspend. Keep every pane in its batch.
    yield
  }
  yield
  yield* gallery(g, s)
  g.group('shell:rims')
  rims(g, s)
  yield
  yield* stairs(g, s)
  yield* escalators(g, s)
}
