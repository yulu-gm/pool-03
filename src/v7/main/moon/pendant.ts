import {opalOutput,pendantTint} from './illumination'
import type {Kit} from '../../shared/kit'
import {paint,side,turned,ring,small} from '../craft/shop'
import {opal,black,gilded,pin} from './fittings'

const can=paint('enamel',0x41534f,.392)
const section=small(paint('steel',0xb49c75,.357))

// Paired, sealed prismatic bowls below the service beams. A threaded
// drop pipe takes the load at the beam. The two glass halves clamp to a
// rolled enamel band, with porcelain atop and a drain nut underneath.
export function pendant(b:Kit,x:number,z:number,power:number){
  b.group(x,3.322,z,0,k=>{
    k.cyl(0,-.011,0,.092,.022,can,18)
    k.cyl(0,-.029,0,.053,.017,gilded,14)
    k.cyl(0,-.149,0,.017,.231,black,10)
    k.cyl(0,-.051,0,.024,.031,section,12)
    k.cyl(0,-.244,0,.024,.033,section,12)
    turned(k,[0,0,0],[
      [.105,-.315],[.109,-.302],[.086,-.287],[.042,-.28],[.03,-.256],[.013,-.256]
    ],can,18)
    ring(k,[0,-.313,0],.107,.005,section,undefined,18)
    // Spun return covers the crown of the upper piece. Only a narrow
    // skirt of opal remains open to throw light back along the beam.
    turned(k,[0,0,0],[
      [.201,-.366],[.204,-.362],[.201,-.356],[.183,-.342],[.143,-.321],
      [.106,-.308],[.104,-.313],[.139,-.326],[.18,-.347],[.199,-.36],[.201,-.366]
    ],can,24)
    ring(k,[0,-.364,0],.202,.0036,section,undefined,24)
    const color=pendantTint
    opal(k,[0,0,0],[
      [.018,-.544,.189],[.064,-.537,.551],[.131,-.517,.879],[.201,-.48,.85],
      [.223,-.436,.313],[.225,-.409,.062],[.213,-.384,.107],[.179,-.35,.061],
      [.102,-.312,.033]
    ],color,opalOutput(power))
    k.cyl(0,-.412,0,.231,.014,can,24)
    ring(k,[0,-.406,0],.229,.003,section,undefined,24)
    k.cyl(0,-.544,0,.024,.008,section,14)
    k.cyl(0,-.553,0,.011,.012,pin,6)
    for(const s of side){
      k.cyl(s*.074,-.029,0,.008,.015,pin,6)
      k.cyl(s*.231,-.414,0,.011,.023,section,10)
      k.cyl(s*.231,-.432,0,.006,.014,pin,6)
    }
    const bowl={x:0,circuit:9,color}
    k.light({...bowl,id:'moon:deck',z:0,y:-.551,w:.333,d:.288,normal:[-.217,-1,0],power,distribution:'prism'})
    // Upper hemisphere against the masonry. The beam shadows the middle
    // of the spill. Both metering sectors belong to this same fitting.
    for(const s of side)k.light({...bowl,id:'moon:uplight',z:.213*s,y:-.378,w:.181,d:.038,
      normal:[0,.321,s],power:power*.082,transfer:true})
  })
}
