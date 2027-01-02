import {staged} from '../shared/survey'
import type { Kit } from '../shared/kit'
import { rooms } from '../shared/world'
import { shell } from './structure'
import { paint } from './craft/shop'
import { clerestory, northCoffer } from './north/ceiling'
import { post, claim, training } from './north/records'
import { med } from './north/ward'
import { pbx } from './north/pbx'
import { back, south } from './north/corridor'

const pitted=paint('plaster',0xbab9a9)
const coat=paint('paint',0xc6c8b4,.59)
const lino=paint('tile',0xb9b69c,.52)
const carpet=paint('carpet',0x848069,.96)

export const build=staged(function*(b:Kit){
  shell(b,'N+1',{
    omitExterior:['post:N','claim:N','med:N','north:W'],
    floors:{post:lino,claim:lino,north:carpet,med:paint('tile',0xc1c6b8,.39),
      pbx:paint('tile',0x82867c,.43),back:paint('concrete',0x969787,.74),south:paint('carpet',0x807566,.92)},
    walls:{post:pitted,claim:pitted,north:coat,med:paint('plaster',0xd8dece),
      pbx:paint('paint',0xa6ac9a,.52),back:paint('concrete',0x989984),south:coat},
    ceilings:{post:'ceiling',claim:'ceiling',north:'ceiling',med:'ceiling',pbx:'ceiling',back:'ceiling',south:'ceiling'}
  })
  yield
  clerestory(b)
  northCoffer(b)
  const parts={post,claim,north:training,med,pbx,back,south}
  for(const id of Object.keys(parts) as (keyof typeof parts)[]){
    yield
    const r=rooms[id]
    b.group(r.x,0,r.z,0,parts[id])
  }
})
