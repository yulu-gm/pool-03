import type { Joinery } from '../../../galleria/kit.ts'
import type { Survey } from '../../shared/space.ts'
import { byId } from '../plan.ts'
import { fitting, type Fit } from './millwork.ts'
import { island, rails } from './department.ts'
import { darkroom, photo } from './photo.ts'
import { listening, records } from './records.ts'
import { freight, staff, passage } from './service.ts'
import { optical, gifts, watches } from './displays.ts'
import { arcade, electrical } from './video.ts'
import { bookcase } from './books.ts'

const tenants: [string, ...Array<(f: Fit) => void>][] = [
  ['store', island, ...[0, 1, 2, 3].map((bank) => (f: Fit) => rails(f, bank))],
  ['lab', darkroom, photo],
  ['disc', listening, records],
  ['optics', optical],
  ['gifts', gifts],
  ['watch', watches],
  ['arcade', ...[0, 1, 2, 3].map((row) => (f: Fit) => arcade(f, row))],
  ['electro', (f) => electrical(f, -1), (f) => electrical(f, 1)],
  ['books', ...[0, 1, 2].map((column) => (f: Fit) => bookcase(f, column))],
  ['alley', freight],
  ['stockRun', freight],
  ['phoneLink', staff],
  ['courtLink', staff],
  ['westCut', passage],
  ['eastCut', passage],
]

export function* shops(g: Joinery, s: Survey): Generator<void> {
  for (const [id, ...jobs] of tenants) {
    const room = byId[id],
      f = fitting(g, room, s)
    for (const run of jobs) {
      g.group('shop:' + id)
      g.place(room.x, 0, room.z, 0, () => g.detail(7, () => run(f)))
      yield
    }
  }
}
