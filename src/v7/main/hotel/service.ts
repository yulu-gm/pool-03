import {banquetRoom} from './banquet-room'
import {rostrum} from './banquet-stage'
import {banquetTable} from './banquet-tables'
import type { Kit } from '../../shared/kit'
import { api as a, side, out } from '../craft/shop'
import { linenRack, linenTable } from './linen-stock'
import { laundryCart } from './linen-cart'
import { linenMarks } from './linen-marks'

export function party(b:Kit){
  rostrum(b)
  let n=0
  for(const s of side){
    for(const x of [3.44,7.01])for(const v of [-1.71,2.61])b.group(s*x,0,v,0,k=>banquetTable(k,n++))
  }
  banquetRoom(b)
}

function strip(k:Kit,x:number,z:number,power:number){
  k.box(x,3.597,z,.303,.127,1.47,a.sage)
  k.box(x,3.538,z,.361,.04,1.529,a.shell)
  for(const s of side)k.cyl(x+.081*s,3.498,z,.027,1.376,
    {mat:'lamp',color:0xecf5eb,emit:power?4.7:0},13,out)
  for(const t of side)k.box(x,3.489,z+t*.709,.309,.081,.051,a.abs)
  if(power)k.light({x,y:3.461,z,w:.297,d:1.381,power,color:0xe3f2ee})
}
export function linen(b:Kit){
  for(const s of side)for(const t of side){
    linenRack(b,s,t,8801+s*337+t*103)
    strip(b,s*4.308,t*4.62,.976)
  }
  for(let i=-1;i<=1;i++){
    const x=4.42*i
    linenTable(b,i)
    laundryCart(b,i*2.21,-3.11,.125*i,i)
    strip(b,x,.014,i===-1?.039:.796)
  }
  linenMarks(b)
}
