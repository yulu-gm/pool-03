import {car} from './lift'
import type {Flags,Floor,Pose} from '../shared/world'
import type {XYZ} from '../shared/kit'
const clamp=(x:number)=>Math.min(1,Math.max(0,x))
const ease=(x:number)=>clamp(x)**2*(3-2*clamp(x))
const arriveAt=8.84,openAt=9.02,stopAt=10.16
// A call stamp is a signed game time, biased by a second so zero still
// means no request. It survives reloads without storing a position in the
// shaft, ticking a save flag every frame, or keeping the far stop loaded.
const stamp=(clock:number,down:boolean)=>(down?1:-1)*(1+clock)
const age=(clock:number,request:number)=>Math.max(0,clock+1-Math.abs(request))
export function elevator(){
  let time=-1,down=false,delay=0,held=false,arrived=false,rider=false,right=false
  const reset=()=>{time=-1;delay=0;held=arrived=rider=false}
  function move(dt:number,p:Pose,floor:Floor,flags:Flags,m:Flags,use:boolean,ready:(dest:Floor)=>boolean,
    sound:(name:string,at?:XYZ)=>void,clock:number){
    const bottom=floor==='00',key=bottom?'liftBottom':'liftTop',d=bottom?car.south:car.north
    const offset=p.x-car.x,front=(p.z-d)*(bottom?1:-1)
    const inside=Math.abs(offset)<.97&&Math.abs(p.z-car.z)<1.51
    const outside=Math.abs(offset)<2.1&&front>.13&&front<2.1
    let prompt=''
    // Restoring an empty run must never start a second motor or ring a bell
    // that the player already heard before leaving the landing.
    if(time<0&&flags.liftCallAt){
      down=flags.liftCallAt>0
      if(!flags.mirror||down===!!flags.liftDown&&age(clock,flags.liftCallAt)<arriveAt)delete flags.liftCallAt
      else{
        rider=arrived=false;right=offset>0
        time=age(clock,flags.liftCallAt)
      }
    }
    const prev=time
    if(time<0){
      const parked=!!flags.liftDown,open=!!flags.mirror&&parked===bottom
      m.liftTravel=+parked
      for(const name of ['liftTop','liftBottom']){
        const serving=flags.mirror&&(name==='liftBottom')===parked
        m[name]=clamp((m[name]??0)+(serving?1:-1)*dt*.97)
      }
      const aboard=inside&&open&&m[key]>=1
      if(aboard||flags.mirror&&!open&&outside){
        prompt=aboard?(bottom?'E  上行至 05 总台':'E  下行至 00 号池'):'E  呼叫贯通电梯'
        if(use&&!held){
          rider=aboard;down=rider?!bottom:bottom;time=delay=0;arrived=false
          right=offset>0
          if(rider){
            sound('seal')
            ready(down?'00':'H+2')
          }else{
            flags.liftCallAt=stamp(clock,down)
            sound('grip',bottom?[car.x+(right?1:-1)*1.352,car.bottom+1.125,d+.218]:
              [car.x-2.07,car.top+1.305,d-.245])
          }
        }
      }
      held=use
      if(time<0)return {prompt,progress:0}
    }else if(!rider){
      // No destination prefetch, passenger lock, or movement of the caller.
      time=age(clock,flags.liftCallAt)
    }else if(time<8.8||ready(down?'00':'H+2')){time+=dt;delay=0}
    else delay+=dt
    const dest:Floor=down?'00':'H+2'
    const t=clamp((time-1.21)/7.53)
    const y=t<.15?t*t/.30:t>.85?.85-(1-t)*(1-t)/.30:t-.075
    const travel=y/.85
    m.liftTravel=down?travel:1-travel
    m[down?'liftTop':'liftBottom']=1-ease(time/1.06)
    m[down?'liftBottom':'liftTop']=ease((time-openAt)/1.1)
    const press=ease(time/.084)*(1-ease((time-.161)/.153))
    m.cabPress00=rider&&down?press:0
    m.cabPress05=rider&&!down?press:0
    m.callLeft=!rider&&down&&!right?press:0
    m.callRight=!rider&&down&&right?press:0
    m.cabRun00=+(down&&time<stopAt)
    m.cabRun05=+(!down&&time<stopAt)
    if(rider){
      p.y=car.top-car.drop*m.liftTravel
      if(time>=1.19&&prev<1.19)sound('motor')
    }
    const landing:XYZ=[car.x,(down?car.bottom:car.top)+2.29,down?car.south+.184:car.north-.184]
    const near=dest===floor&&Math.hypot(p.x-car.x,p.z-landing[2])<12
    if(time>=arriveAt&&!arrived){
      arrived=true;flags.liftDown=+down
      if(rider||near&&prev<arriveAt&&time-prev<.25)sound('arrive',landing)
      // Keep the call stamp through the door stroke, including the
      // interval between the arrival chime and the first opening frame.
    }
    if(!rider&&near&&prev<openAt&&time>=openAt&&time-prev<.25)sound('servo',landing)
    if(time>=stopAt){delete flags.liftCallAt;time=-1;held=use;delay=0}
    prompt=rider?(delay>.25?'等待平层…':''):outside&&dest===floor&&time>=0&&!arrived?'电梯正在靠站…':''
    return {prompt,progress:0,dest:rider&&arrived?dest:undefined}
  }
  function restore(p:Pose,floor:Floor,flags:Flags,m:Flags,clock:number){
    // The very first draw and physics sync must agree with the snapshot.
    // Reconstruct an empty call silently, even when paused at the door.
    m.liftTravel=+!!flags.liftDown
    m.liftBottom=+(!!flags.mirror&&!!flags.liftDown)
    m.liftTop=+(!!flags.mirror&&!flags.liftDown)
    if(flags.liftCallAt&&(floor==='H+2'||floor==='00'))
      move(0,p,floor,flags,m,false,()=>false,()=>{},clock)
  }
  return {move,reset,restore,get active(){return rider&&time>=0},get destination():Floor|undefined{return !rider||time<0?undefined:down?'00':'H+2'}}
}
