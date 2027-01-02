import type { Joinery } from '../../../galleria/kit.ts'
import type { Survey } from '../../shared/space.ts'
import { shelters } from '../concourse/hides.ts'
import { hides } from './plan.ts'
import { shell } from './shell/index.ts'
import { auditorium } from './auditorium/index.ts'
import { tenants } from './tenants/index.ts'
import { boxOffice } from './foyer/box-office.ts'
import { passages } from './foyer/passages.ts'
import { worktable } from './foyer/shelters.ts'

export { film } from './plan.ts'

// The solver, game and foot surveys all exhaust the same generator in
// exactly the same order. Never add a view-dependent cut to this stage.
const skip:Survey={block(){},support(){}}
export function* upperGeometry(g:Joinery,s:Survey=skip) {
  g.density=10
  yield* shell(g,s)
  yield* auditorium(g,s)
  yield* boxOffice(g,s)
  yield* passages(g,s)
  yield* tenants(g,s)
  shelters(g,s,hides,worktable)
  g.group('end')
  yield
}
