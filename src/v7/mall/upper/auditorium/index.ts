import type { Joinery } from '../../../../galleria/kit.ts'
import type { Survey } from '../../../shared/space.ts'
import { row } from './seats.ts'
import { terraces } from './terraces.ts'
import { stage, acoustics, ceiling } from './house.ts'
import { booth } from './booth.ts'

export { rollerMounts, drawRoller } from './booth.ts'
export { paintAuditorium } from './lettering.ts'

// All offsets here are relative to the M2 slab. The outer walls, the
// three thresholds, their exit lights and the level carpet belong to the
// shell. Only the stepped and raised sections require additional supports.
export function* auditorium(g: Joinery, s: Survey): Generator<void> {
  g.group('film:stage')
  stage(g, s)
  yield
  g.group('film:wall')
  acoustics(g, s)
  yield
  g.group('film:ceiling')
  ceiling(g)
  yield
  g.group('film:rake')
  terraces(g, s)
  yield
  for (let i=0; i<6; i++) {
    g.group('film:row:' + i)
    yield* row(g, s, i)
  }
  g.group('film:booth')
  yield* booth(g, s)
  g.group('film:end')
  yield
}
