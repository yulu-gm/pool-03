import {staged} from '../shared/survey'
import type { Finish, Kit } from '../shared/kit'
import { rooms } from '../shared/world'
import { shell } from './structure'
import { paint } from './craft/shop'
import { guest } from './hotel/guest'
import { court, courtHeight } from './hotel/atrium'
import { bridge, bridgeHeight } from './hotel/bridge'
import { front } from './hotel/front'
import { party, linen } from './hotel/service'
import { brocade, dark } from './hotel/lamps'

export {wallpaper} from './hotel/wallcovering'

const plaster=paint('plaster',0xd4d1bb)
const ivory=paint('plaster',0xc3bfa9)
// Keep the full 12 samples/m on the walking surface. Spend the budget
// from buried slab backs on direct sun through the small gallery panes.
const floor=(m:Finish,color:number)=>({...paint(m,color),density:4,contact:12})
export const build=staged(function*(b:Kit){
  // In V7H the atrium and the visitor stair cross the cut plane of the
  // whitebox. Only their roofs are raised. Keep every floor-level opening.
  shell(b,'H+2',{
    heights:{court:courtHeight,bridge:bridgeHeight},omitExterior:['bridge:E'],
    // Fixed lights carry the view from the gallery over the linen racks.
    // No changes to the walkable graph or the conditions at the elevator.
    transoms:[
      {axis:'x',line:.7,start:12.02,end:17.43,sill:2.758,head:3.624},
      {axis:'z',line:11.2,start:1.172,end:6.57,sill:2.19,head:3.569}
    ],
    floors:{court:paint('terrazzo',0x849590,.27),front:floor('marble',0xc3b79d),linen:floor('carpet',0x968670),
      bridge:floor('stone',0x999987),guest:floor('carpet',0x524545),party:floor('carpet',0x815b4b)},
    walls:{guest:brocade,party:brocade,court:plaster,front:brocade,bridge:ivory,linen:ivory},
    ceilings:{party:plaster,guest:paint('plaster',0xb6b8bc),front:plaster,bridge:plaster,linen:'ceiling'}
  })
  const parts={guest,party,court,front,bridge,linen}
  for(const id of Object.keys(parts) as (keyof typeof parts)[]){
    yield
    const f=parts[id],r=rooms[id]
    b.group(r.x,0,r.z,0,f)
    if(f!==guest&&f!==front&&f!==party)continue
    for(const s of [-1,1]){
      b.box(r.x,3.637,r.z+s*(r.d*.5-.169),r.w-.288,.125,.083,dark)
      b.box(r.x+s*(r.w*.5-.168),3.636,r.z,.082,.127,r.d-.413,dark)
    }
  }
})
