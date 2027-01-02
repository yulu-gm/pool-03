// One input sequence for the live test and three views in the review album.
import {readFileSync} from 'node:fs'
const {hides}=JSON.parse(readFileSync('src/v7/shared/plan.json','utf8'))
const clocks={linenLocker:[600,628,678],meetingLocker:[396,444,504],typingDesk:[930,957,997],registryDesk:[519,556,611]}
export const chase={shadow:3,l0Chase:1,l0Fuse:1}
export const takes={}
const pi=Math.PI
const norm=a=>Math.atan2(Math.sin(a),Math.cos(a))
export function arrival(h,side=0){
  const [x,z]=h.fronts[side]
  return [x,1.58,z,h.x,1.58,h.z]
}
for(const h of hides){
  const locker=h.kind==='locker'
  const eye=locker?1.63:.63
  function take(name,steps=[],flags={},side=0,q=arrival(h,side)){
    takes[h.id+'-'+name]={id:h.id,floor:'L0',q,side,flags,clock:9,steps}
  }
  const enter=n=>[[1,{use:true}],[n]]
  take('approach')
  take('move',enter(locker?42:29))
  take('close',enter(locker?81:54))
  take('inside',enter(132))
  const stay=(name,x,y,z,when=0)=>{
    const aim=norm(Math.atan2(-x,-z)-(locker?pi:0)),pitch=Math.atan2(y-eye,Math.hypot(x,z))
    take(name,[...enter(116),[64,{dx:-aim/64,dy:-pitch/64}],[when?when-180:24]],when?chase:{})
  }
  if(locker){
    const q=arrival(h)
    q[4]=.82
    take('handle',[],{},0,q)
    stay('shutter',.245,1.68,.426)
    stay('cam',.021,1.088,.394)
    stay('hinge',-.51,1.38,.398)
    stay('knuckle',-.496,1.179,.412)
    stay('back',.036,1.57,-.392)
    stay('hook',.201,1.242,-.385)
    stay('rack',-.419,1.875,-.113)
    stay('rackHead',.085,1.998,-.103)
    stay('sill',-.05,.316,.33)
  }else{
    take('reverse',enter(132),{},1)
    stay('shoe',1.065,.236,.08)
    stay('repair',-1.09,.776,-.15)
    stay('rail',.94,.926,.421)
    stay('under',.012,1.015,-.117)
    stay('anchor',.343,1.015,.246)
    stay('bracket',-.912,.9,-.51)
  }
  const [before,at,after]=clocks[h.id]
  // Recorded approach times, never a teleported or frozen pursuer.
  const side=({linenLocker:-.6,meetingLocker:-.48,typingDesk:-1.19,registryDesk:-.76})[h.id]
  stay('search',side,locker?1.77:.522,locker?1.72:1.6,before)
  stay('near',0,locker?1.715:.396,1.45,at)
  stay('pass',h.id==='typingDesk'?.95:-.75,locker?1.702:.52,1.22,after)
  take('out',[...enter(132),[1,{use:true}],[locker?26:33]])
}
