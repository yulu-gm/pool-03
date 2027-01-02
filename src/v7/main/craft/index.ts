import {staged} from '../../shared/survey'
import type { Kit } from '../../shared/kit'
import { shelters } from './storage'
import { reception, hall, typing } from './office'
import { tea } from './breakroom'
import { fuse, gate, insertedKey } from './controls'
import { waiting, copy, archive, ghost } from './records'
import { conference, landing } from './support'
import { linenSteps } from './linen-shelf'

// All L0 geometry, colliders and bake inputs share a single traversal.
// The order is stable even when the copier moves or a locker is occupied.
export function* craftSteps(b:Kit){
  reception(b)
  yield
  hall(b)
  typing(b)
  yield
  tea(b)
  fuse(b)
  gate(b)
  insertedKey(b)
  yield
  shelters(b)
  waiting(b)
  copy(b)
  yield
  archive(b)
  ghost(b)
  yield
  conference(b)
  yield* linenSteps(b)
  landing(b)
}
export const craft=staged(craftSteps)
