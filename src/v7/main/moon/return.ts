import type {Kit} from '../../shared/kit'
import {pi,side,paint,round,screw} from '../craft/shop'
import {pin} from './fittings'

const pressed=paint('enamel',0x9b9f90,.46)
const frame=round(pressed,.003)
const vanes=round(paint('enamel',0x989d93,.49),.001)
const filter=paint('fabric',0x202624,.95)

// Two return grilles to the service riser on the dry side of each room.
// The mounting frame is flush against the finished wall. The vanes tilt
// down towards the room and seat inside the centre and end channels.
function grille(k:Kit){
  k.box(0,0,.004,.912,.298,.008,filter)
  for(const s of side){
    k.box(0,.142*s,.027,.914,.021,.054,frame)
    k.box(.445*s,0,.027,.024,.263,.054,frame)
    for(const t of side)screw(k,.445*s,.112*t,.054,.005,pin)
  }
  k.box(0,0,.031,.013,.263,.046,frame)
  for(let i=0;i<8;i++){
    const y=(i-3.5)*.032
    for(const s of side)k.box(s*.21975,y,.031,.4265,.005,.041,vanes,[.503,0,0])
  }
}

export function airReturns(k:Kit){
  for(const s of side){
    k.group(-15.45,2.936,-9.7625+s*3.348,pi/2,grille)
    k.group(-15.45,2.936,1.2375+s*3.348,pi/2,grille)
  }
}
