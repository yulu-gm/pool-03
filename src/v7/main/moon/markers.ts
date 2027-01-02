import type {Kit,Surface} from '../../shared/kit'
import {api,paint,pi,round,screw,side,small} from '../craft/shop'
import {lens} from './fittings'
import {portTint} from './illumination'

// Two pairs of low, screened marker lights at each flight. The first
// pair is fixed over the existing 14.5 mm return of the dark border
// course. The second bears directly on the next riser. Keep the whole
// optic below even the dry edge of the waterline and recess the lamp
// behind its eyebrow when viewed from above.
const shoe=small(paint('rubber',0x283937,.72))
const lip:Surface=round(paint('steel',0x94a09b,.32),.002)
const screws=small(api.nickel)
export const stepLens={w:.224,h:.022,tilt:.347,tint:portTint,power:[.00161,.00121]}
export function markers(b:Kit,x:number,y:number,z:number,sign:number,w:number,i:number){
  const {power,w:span,h,tilt,tint}=stepLens
  const face=(i===0?.0145:0),height=i===0?.043:.056
  const level=power[i]
  b.group(x,y+height,z+sign*face,sign===1?0:pi,k=>{
    for(const d of side){
      const u=(w*.5-.377)*d
      k.box(u,0,.001,.318,.068,.002,shoe)
      k.box(u,0,.005,.311,.062,.006,lip)
      k.box(u,0,.0085,.241,.034,.002,shoe)
      // An etched lens behind an overhanging stainless return. The
      // cross-firing prisms spread the light towards both edges of
      // each tread. The face of the stainless ring remains vertical.
      const glow=5.7*level/(span*h)*.521
      k.box(u,0,.01,span,h,.003,lens(tint,glow))
      k.box(u,.020,.0165,.268,.005,.019,lip,[.237,0,0])
      for(const s of side)screw(k,u+s*.136,0,.008,.0048,screws)
      k.light({x:u,y:0,z:.016,w:span,d:h,color:tint,normal:[0,-tilt,1],
        distribution:'batwing',power:level,circuit:9,id:'moon:marker'})
    }
  })
}
