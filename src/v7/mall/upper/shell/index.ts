import { type Joinery, k } from '../../../../galleria/kit.ts'
import type { Survey } from '../../../shared/space.ts'
import type { Room } from '../../plan.ts'
import { field, sides } from '../../shell/fabric.ts'
import plan from '../../upper.json' with { type: 'json' }
import { partitions } from './walls.ts'
import { lights } from './overhead.ts'
import { equipment } from './equipment.ts'

export { paintShell } from './signs.ts'

const rooms = plan.rooms as Room[]
const finishes: Record<string, [number, number]> = {
  promenade: [0xbfbcae, k.terrazzo],
  eastLink: [0xb7b39f, k.terrazzo],
  bride: [0x856f63, k.carpet],
  food: [0xbcb79e, k.tile],
  kitchen: [0x999887, k.tile],
  diner: [0x7b5549, k.carpet],
  pantry: [0x999082, k.tile],
  boxOffice: [0xbcb3a1, k.terrazzo],
  lightTrap: [0x714040, k.carpet],
  film: [0x343a46, k.carpet],
  filmExit: [0x968571, k.terrazzo],
  filmStore: [0x8a897e, k.cement],
}

// The flight and nosings end at the two survey axes. Nothing on this
// floor bridges over the guardrail on either side of the top comb.
function slab(g: Joinery, s: Survey, r: Room) {
  const { id, l, right, t, b } = r
  const [color, material] = finishes[id]
  s.support({ id, x0:l, x1:right, z0:t, z1:b, y:0 })
  // Resolve the curved stage plinth and individual island feet. The
  // broad lobby floor needs fewer samples than these close contacts.
  const density=id==='bride'?32:id==='kitchen'?27:id==='film'?16:14
  field(g, l, right, t, b, 0, color, material, density)
  // The first floor has its own lay-in ceiling at -1.00. The concrete
  // edge and soffit of the higher slab stay above that service void.
  field(g, l, right, t, b, -.77, 0x949289, k.cement, 3, true)
}

function paving(g: Joinery, room: string) {
  // Brass divider strips border the stone inlay. Keep the break at K
  // and the three-sided turn in the egress lane from the plan.
  function band(x0:number, x1:number, z:number, side:number) {
    g.flat(x0,x1,z-.054,z+.054,.002,0x536b63,k.stone)
    const line = z + side * .087
    g.flat(x0,x1,line-.011,line+.011,.002,0xae9368,k.brass)
  }
  if (room === 'promenade') {
    for (const s of sides) {
      const z = 5.25 + s * 1.29
      band(-27.13,-20.77,z,-s)
      band(-17.8,17.4,z,-s)
    }
    for (const x of [11.92,20.14,29.51,37.03,43.63]) {
      g.place(x-27.65,0,5.21,Math.PI/4,()=>{
        g.flat(-.217,.217,-.217,.217,.002,0x73786b,k.stone)
        g.flat(-.174,.174,-.174,.174,.003,0xb09a75,k.brass)
        g.flat(-.147,.147,-.147,.147,.004,0x836e5e,k.stone)
      })
    }
  } else if (room === 'eastLink') {
    for (const x of [17.764,20.736]) {
      g.flat(x-.043,x+.043,-6.44,2.80,.002,0x666e63,k.stone)
      g.flat(x-.008,x+.008,-6.44,2.80,.003,0xa89065,k.brass)
    }
  } else if (room === 'filmExit') {
    band(11.095,15.987,-.16,1)
    g.place(16.046,0,-5,-Math.PI/2,()=>band(-4.84,4.84,0,-1))
  }
}

export function* shell(g: Joinery, s: Survey): Generator<void> {
  g.density = 10
  for (const room of rooms) {
    g.group('upper:shell:' + room.id)
    slab(g,s,room)
    paving(g,room.id)
    partitions(g,s,room,rooms)
    yield
    if (room.id === 'film') continue // auditorium builder owns its acoustic canopy
    lights(g,room)
    yield
  }
  g.group('upper:services')
  equipment(g,s)
  g.group('end')
  yield
}
