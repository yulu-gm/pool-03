import {staged} from '../shared/survey'
import type { Kit } from '../shared/kit'
import { shell } from './structure'
import { paint } from './craft/shop'
import { white, wet } from './moon/fittings'
import { elevations } from './moon/elevation'
import { basin } from './moon/basin'
import { horizon } from './moon/horizon'
import { clock } from './moon/clock'
import { camera, cord } from './moon/evidence'

export const build=staged(function*(b:Kit){
  const lid=paint('plaster',0xbfc3b9,.7)
  shell(b,'00',{
    skipFloors:['moon'],omitExterior:['moon:E','cord:S'],
    ceilings:{moon:lid,cord:lid,clock:lid,camera:lid},
    floors:{clock:wet,camera:{...white,density:21},cord:{...wet,density:18}},
    walls:{moon:white,clock:{...white,density:23},cord:white,camera:white},
  })
  yield
  elevations(b)
  basin(b)
  yield
  clock(b)
  camera(b)
  cord(b)
  yield
  horizon(b)
})
