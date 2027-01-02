import type {Ambience,Provider} from '../shared/registry'
import type {Kit} from '../shared/kit'
import {mainFloors,type Floor,type Zone} from '../shared/world'
import {coatings,directional,practical,air} from './coatings'
import {useMarks} from './use-marks'
type Module=()=>Promise<{build:(b:Kit)=>void;prepare?:()=>Promise<void>;clear?:()=>void}>
export function mainModules(add:(id:Zone,p:Provider)=>void){
  function define(id:Zone,bake:string,load:Module,bed:Ambience['bed'],gain:number,wet:number,decay:number,events:string[],entities:string[]=[]){
    add(id,async()=>({id,bake,air:air[bake],practical:practical(bake),directional:directional(bake),probes:coatings[bake],...await load(),
      wear:mainFloors.includes(id as Floor)?(s,low)=>useMarks(id as Floor,s,low):undefined,ambience:{bed,gain,wet,decay},events,entities}))
  }
  define('L0','office',()=>import('./office'),'office',.29,.12,.60,['blackout','copywet','chase','dispatch'],['porter'])
  define('flights','flights',()=>import('./flights'),'plant',.14,.38,1.7,['fold'])
  define('J','bridge',()=>import('./bridge'),'plant',.19,.35,1.9,[])
  define('lift','lift',()=>import('./lift'),'plant',.15,.14,.58,['mirror','journey'])
  define('B−2','plant',()=>import('./plant'),'plant',.32,.33,1.95,['power','record','preview'])
  define('H+2','hotel',()=>import('./hotel'),'office',.17,.29,1.39,['ledger','mirror','finish'])
  define('P−1','pools',()=>import('./pools'),'pool',.28,.44,2.75,['tape','drain','tracks','waterdoor','deep','dive'])
  define('00','moon',()=>import('./moon'),'sea',.29,.27,1.47,['master','badge'])
  define('N+1','north',()=>import('./north'),'office',.214,.168,.91,['paper','letter','clinic'])
}
