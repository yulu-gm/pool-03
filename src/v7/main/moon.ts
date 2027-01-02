import {staged} from '../shared/survey'
import type { Kit } from '../shared/kit'
import { shell } from './structure'
import { paint } from './craft/shop'
import { white, wet } from './moon/fittings'
import { elevations } from './moon/elevation'
import { basin } from './moon/basin'
import { horizon } from './moon/horizon'
import {airReturns} from './moon/return'
import { clock } from './moon/clock'
import { camera, cord } from './moon/evidence'

export const build=staged(function*(b:Kit){
  const lid=paint('plaster',0xb1b1a9,.74)
  const cladding={...white,partition:true}
  shell(b,'00',{
    skipFloors:['moon'],omitExterior:['moon:E','cord:S'],
    ceilings:{moon:paint('plaster',0x898e8c,.784),cord:lid,clock:lid,camera:lid},
    floors:{clock:{...wet,color:0xa1a096,rough:.193},camera:{...white,color:0xb3b5b1,density:21},cord:{...wet,density:18,rough:.189}},
    walls:{moon:cladding,clock:{...cladding,density:23},cord:cladding,camera:cladding},
  })
  yield
  elevations(b)
  basin(b)
  yield
  // The landing's lintel lamp belongs to the H carrier. Transfer its
  // measured cut-out through the module boundary, including with H shut.
  // No attempt to light a moving doorway from a permanently bright car.
  b.light({x:-15.502,y:2.286,z:1.2375,w:.067,d:.531,color:0xffe8c9,
    transfer:true,power:.047,circuit:9,id:'moon:lintel'})
  airReturns(b)
  clock(b)
  camera(b)
  cord(b)
  yield
  horizon(b)
})
