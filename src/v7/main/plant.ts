import {staged} from '../shared/survey'
import type {ZoneDef} from '../shared/registry'
import {playback} from './plant/playback'
import type {Kit} from '../shared/kit'
import { shell } from './structure'
import { paint } from './craft/shop'
import { carPark, loading } from './plant/parking'
import {gallerySlab} from './plant/sump-floor'
import { gallery, cable, riser } from './plant/mains'
import { archives } from './plant/archive'

export const install:ZoneDef['install']=(root,time,low)=>[playback(root,time,low)]

export const build=staged(function*(b:Kit){
  const lid=paint('concrete',0x89877b,.72)
  const road={...paint('concrete',0x8b877b,.41),reflectFloor:true}
  const utility={...paint('concrete',0x928f81,.49),reflectFloor:true}
  const panel=paint('vinyl',0xa09f89,.51)
  shell(b,'B−2',{
    skipFloors:['pipe'],
    ceilings:{bay:lid,pipe:lid,switch:lid,tv:lid,ramp:lid},
    floors:{bay:road,switch:panel,tv:panel,ramp:road},
  })
  gallerySlab(b,utility)
  yield
  carPark(b)
  yield
  gallery(b)
  loading(b)
  yield
  archives(b)
  yield
  cable(b)
  riser(b)
})
