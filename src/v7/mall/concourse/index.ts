import type { Joinery } from '../../../galleria/kit.ts'
import type { Survey } from '../../shared/space.ts'
import { payphone } from './phone.ts'
import { seating } from './seating.ts'
import { basin } from './basin.ts'
import { shelters } from './hides.ts'
import { freight } from './cargo.ts'
import { identity } from './identity.ts'
import { passageHistory } from './passage-history.ts'

export function* concourse(g: Joinery, s: Survey): Generator<void> {
  payphone(g,s)
  yield
  basin(g,s)
  yield
  yield* seating(g,s)
  shelters(g,s)
  yield
  freight(g,s)
  yield
  identity(g,s)
  yield
  passageHistory(g,s)
  yield
}
