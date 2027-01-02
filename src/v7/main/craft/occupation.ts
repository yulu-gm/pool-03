import type { Kit } from '../../shared/kit'
import { payWindows, terminals, doorScuffs } from './occupation/hall'
import { registry } from './occupation/stationery'
import { proofing } from './occupation/proof'
import { washing } from './occupation/kitchen'
import { changing, duplicator, returns } from './occupation/service'
import { conference, pinboard, payments } from './occupation/meeting'

export function occupation(b:Kit){
  registry(b)
  payWindows(b)
  terminals(b)
  proofing(b)
  washing(b)
  doorScuffs(b)
  conference(b)
  pinboard(b)
  payments(b)
  changing(b)
  duplicator(b)
  returns(b)
}
