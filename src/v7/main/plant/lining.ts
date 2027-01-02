import type {Kit} from '../../shared/kit'
import {paint,pi,side} from '../craft/shop'
import {seep} from './wear'

// Sealed fibre-cement panels stop the wash water from reaching the old
// walls. Start the boards flush with the concrete kerb. The wet room has
// an aluminium drip cap and the car park uses paint over the edge.
function lining(b:Kit,x:number,z:number,angle:number,len:number,bottom:number,plant=true){
  const sheet=2.4384,h=plant?1.2192:1.064
  const count=Math.ceil(len/sheet)
  const end=count>1?(len-(count-2)*sheet)/2:len
  const top=bottom+h,mid=bottom+h/2
  const seal={...paint('rubber',0x364e47,.81),density:4}
  const folded={...paint('enamel',0x638072,.435,.0015),density:4}
  const shades=plant?[0x65897d,0x628679,0x6b8e82]:[0x778d82,0x7c9184,0x788d83]
  b.group(x,0,z,angle,k=>{
    // Cut both ends rather than leaving an odd sliver by a door.
    let left=-len/2
    for(let i=0;i<count;i++){
      const w=i===0||i===count-1?end:sheet
      const finish=paint('concrete',shades[(i*5+Math.floor(i/3))%3],.49,.0015)
      k.box(left+w*.5,mid,.006,w-.005,h,.012,{...finish,density:8})
      if(i)k.box(left,mid,.0057,.005,h,.0114,seal)
      left+=w
    }
    if(plant){
      k.box(0,top+.0035,.008,len,.007,.016,folded)
      k.box(0,top-.009,.014,len,.018,.004,folded)
    }
  })
}

export function washDown(b:Kit){
  lining(b,12.875,-5.15,0,25.55,.212)
  lining(b,12.875,5.85,pi,25.55,.212)
  // Return just to the outer flange of the low pipe at each corner.
  for(const s of side){
    lining(b,.1,.35+s*2.907,pi/2,2.614,0)
    lining(b,25.65,.35+s*2.707,-pi/2,3.014,0)
  }
  // A trace remains directly below two of the old weeping joints.
  seep(b,12.71,1.409,5.836,pi,.416,.894,0)
  seep(b,3.087,1.409,-5.136,0,.216,.349,2)

  lining(b,-19.875,-5.15,0,11.55,.21,false)
  lining(b,-5.9,-5.15,0,11.6,.21,false)
  lining(b,-12.875,16.3,pi,25.55,.21,false)
}
