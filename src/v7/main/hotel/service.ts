import {banquetRoom} from './banquet-room'
import {rostrum} from './banquet-stage'
import {banquetTable} from './banquet-tables'
import type { Kit } from '../../shared/kit'
import {side} from '../craft/shop'
import {laundryLight,sortingBay} from './laundry-light'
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

export function linen(b:Kit){
  for(const s of side)for(const t of side){
    linenRack(b,s,t,8801+s*337+t*103)
    const power=t<0 ? (s<0 ? .183 : .607) : (s<0 ? .737 : .273)
    laundryLight(b,s*4.308,t*4.62,power)
  }
  for(let i=-1;i<=1;i++){
    const x=4.42*i
    linenTable(b,i)
    laundryCart(b,i*2.21,-3.11,.125*i,i)
    laundryLight(b,x,.014,i<0 ? 0 : i===0 ? .697 : .249)
  }
  sortingBay(b)
  linenMarks(b)
}
