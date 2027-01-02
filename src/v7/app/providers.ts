import {mainModules} from '../main'
import {retail} from './retail'
import type {Provider} from '../shared/registry'
import type {Floor,Zone} from '../shared/world'

type MallID=Extract<Floor,`M${string}`>
type Add=(id:Zone,p:Provider)=>void
export type Partner=(add:(id:MallID,p:Provider)=>void,testBay:()=>void)=>void
// Central ownership and the two test bays are entirely separate. A real
// provider can be tested independently against this contract without ever
// having to import the office generator or change the main floor list.
export function providers(add:Add,testBay:()=>void,partner:Partner=retail){
  const register=(mall:boolean)=>(id:Zone,p:Provider)=>{
    if(id.startsWith('M')!==mall)throw Error('Wrong region owner for '+id)
    add(id,p)
  }
  mainModules(register(false))
  partner(register(true),testBay)
}
