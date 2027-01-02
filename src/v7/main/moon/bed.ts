import {tileBed} from '../pools/tile-bed'
import {moonBasin} from './apertures'

// Keep the topping, lane inlays and the square seats of both round
// strainers on the same optical grid. Even a 3 mm detail on a separate
// polygon can dive beneath a chord of the refracted tiled bed.
const {l,r,t,b}=moonBasin,cx=(l+r)/2,cz=(t+b)/2
export const sockets=[cz-2.608,cz+1.954],seat=.226
const marks=[3.861,10.539]
const fade=[49/148,83/191,92/178].map(v=>v**2.2)

export function moonBed(){
  const x=[l,...marks.flatMap(a=>[a-.5365,a-.054,a+.054,a+.5365]),cx-seat,cx+seat,r]
  const z=[t,t+.6765,t+.7795,...sockets.flatMap(a=>[a-seat,a+seat]),b-.7795,b-.6765,b]
  return tileBed(x,z,.46,.46,fade,(a,v)=>{
    if(Math.abs(a-cx)<seat&&sockets.some(c=>Math.abs(v-c)<seat))return
    const end=Math.min(v-t,b-v)
    return end>.6765&&marks.some(k=>Math.abs(a-k)<(end<.7795?.5365:.054))
  })
}
