import {staged} from '../shared/survey'
import type { Kit } from '../shared/kit'
import { rooms } from '../shared/world'
import { shell } from './structure'
import { cove } from './structure/finish'
import { paint } from './craft/shop'
import { clerestory, northCoffer } from './north/ceiling'
import { post, claim, training } from './north/records'
import { med } from './north/ward'
import { taskLights } from './north/reading'
import { pbx } from './north/pbx'
import { back, south } from './north/corridor'

const pitted=paint('plaster',0xbab9a9)
const coat=paint('paint',0xc6c8b4,.59)
const lino=paint('tile',0xb9b69c,.52)
const serviceWall=paint('concrete',0x989984)
const carpet=paint('carpet',0x848069,.96)

export const build=staged(function*(b:Kit){
  shell(b,'N+1',{
    omitExterior:['post:N','claim:N','med:N','north:W','back:S'],
    // Spend the remaining chart rows only on slab tops receiving the
    // blind projection. Hidden undersides stay at the normal density.
    floors:{post:{...lino,contact:13.5},claim:{...lino,contact:13.5},north:carpet,
      med:{...paint('tile',0xc1c6b8,.39),contact:13.5},
      pbx:paint('tile',0x82867c,.43),back:paint('concrete',0x969787,.74),south:paint('carpet',0x807566,.92)},
    walls:{post:pitted,claim:pitted,north:paint('plaster',0xbdbda8,.67),med:paint('plaster',0xd8dece),
      pbx:paint('paint',0xa6ac9a,.52),back:serviceWall,south:coat},
    ceilings:{post:'ceiling',claim:'ceiling',north:'ceiling',med:'ceiling',pbx:'ceiling',back:'ceiling',south:'ceiling'}
  })
  // The 24.51 m service wall has a construction joint at the partition
  // after the second motor bay. Each pour now shares the same static mesh
  // as its end return. Keep the barrier and cove uninterrupted.
  const {l,right,b:z,x,h,w}=rooms.back
  const seam=l+.2+2*(w-.4)/6
  for(const [a,c] of [[l,seam],[seam,right]])b.box((a+c)/2,h/2,z,c-a,h,.30,serviceWall)
  b.block(x,h/2,z,right-l,h,.30,'wall:back:S')
  b.box(x,.059,z-.156,w-.20,.118,.012,cove)
  yield
  clerestory(b)
  northCoffer(b)
  const parts={post,claim,north:training,med,pbx,back,south}
  for(const id of Object.keys(parts) as (keyof typeof parts)[]){
    yield
    const r=rooms[id]
    b.group(r.x,0,r.z,0,parts[id])
  }
  // Append so that component-indexed cuts on the furniture stay in place.
  taskLights(b)
})
