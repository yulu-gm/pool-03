import type {Sound} from '../../shared/registry'
import type {Flags} from '../../shared/world'

export const button=[5.01,1.229,5.61] as [number,number,number]
// Mechanism only. A chime never changes the evidence, summons the
// reflection or counts as seeing the trolley. No timeouts survive a load.
export function serviceCall(play:(s:Sound)=>void){
  let last=-Infinity,due=Infinity,after=-Infinity,down=true,tapped=false
  function reset(){last=after=-Infinity;due=Infinity;down=true;tapped=false}
  function key(use:boolean){tapped=use&&!down;down=use}
  function tap(t:number){
    if(!tapped||t-last<.38)return
    last=t
    play({cue:'ring',at:button,gain:.92})
    if(t>after&&due===Infinity)due=t+1.04
  }
  function run(t:number,room:string,f:Flags,motion:Flags){
    const age=t-last
    // Eleven millimetres of lost motion and the striker spring returning.
    motion.hotelBell=age<.078?1:age<.205?Math.pow((.205-age)/.127,2):0
    if(t<due)return
    due=Infinity
    if(f.done||f.cartAt||f.mirror||room!=='front'&&room!=='court')return
    after=t+9
    play({cue:'answerWheels',at:[1.769,.142,14.72],gain:.86})
    return '铃声停了。镜墙那头还有只脚轮在打颤。'
  }
  return {reset,key,tap,run}
}
