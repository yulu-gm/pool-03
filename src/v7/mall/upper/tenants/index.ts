import type { Joinery } from '../../../../galleria/kit.ts'
import type { Survey } from '../../../shared/space.ts'
import { fitting } from '../../shops/millwork.ts'
import type { Room } from '../../plan.ts'
import plan from '../../upper.json' with { type: 'json' }
import { food, diner, pantry } from './dining.ts'
import { kitchen } from './kitchen.ts'
import { studio } from './studio.ts'
export { paintTenants } from './print.ts'

// V7H locations are in M2 slab coordinates. An entire table or machine is
// assembled on its own pivot so each collision follows that same transform.
export function* tenants(g:Joinery,s:Survey):Generator<void> {
  for(const room of plan.rooms as Room[]){
    if(!['bride','food','kitchen','pantry','diner'].includes(room.id))continue
    const f=fitting(g,room,s)
    g.group('tenant:'+room.id)
    switch(room.id){
      case 'bride':yield* studio(f,s);break
      case 'food':yield* food(f,s);break
      case 'kitchen':yield* kitchen(f);break
      case 'pantry':pantry(f);yield;break
      case 'diner':yield* diner(f,s);break
    }
  }
  g.group('end')
}
