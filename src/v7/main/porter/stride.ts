// Metres measured along the walkable path. Use the same thresholds for the
// audio and both legs, even if no frame was drawn at the instant of contact.
export const firstStep=.48,stepLength=1.02,stance=.388,track=.122
export const chaseBeat=(metres:number)=>(metres-firstStep)/stepLength
export const toeOut=.104,soleOffset=.059
export function stamp(x:number,z:number,yaw:number,side:number,lead:number,width:number){
  const lateral=side*(width+soleOffset*Math.sin(toeOut))
  const forward=lead+soleOffset*Math.cos(toeOut)
  return {x:x+lateral*Math.cos(yaw)-forward*Math.sin(yaw),z:z-lateral*Math.sin(yaw)-forward*Math.cos(yaw)}
}

// Retain the 18 historic sounds, including the two weight transfers when
// the porter brakes. The first nine are heard while the hall is still empty.
export const approachTimes=[.31,1.06,1.82,2.55,3.27,3.96,4.59,5.18,5.73,6.24,6.73,7.16,7.55,7.91,8.25,8.58,8.92,9.25]
export const relight=6.05,duration=3.35,approachLength=3.61,approachTrack=.133
export const approachUnit=(t:number)=>Math.min(1,Math.max(0,(t-relight)/duration))
export function approachTravel(t:number){
  const u=approachUnit(t)
  return approachLength*u*u*(3-2*u)
}
const contact=approachTimes.slice(8)
const metre=contact.map(approachTravel)
// Land a little beyond the trunk. The final step braces the leading leg
// and catches the weight on the trailing foot instead of marching in place.
export const brace=metre.map((m,i)=>i===0?-.125:i===8?approachLength+.19:i===9?approachLength-.145:
    m+.54*(metre[i+1]-m))
export const sway=(t:number)=>.026*Math.sin(Math.min(t,relight+duration)*3.8)
// Invert the smooth approach curve. Distances refer only to the relit run,
// so a different approach direction or starting mark cannot shift a step.
export const approachTime=(m:number)=>relight+duration*(.5+Math.sin(Math.asin(Math.max(-1,Math.min(1,2*m/approachLength-1)))/3))
export function approachBeat(t:number){
  let i=0
  while(i<contact.length-1&&t>=contact[i+1])i++
  return i===contact.length-1?i:i+(t-contact[i])/(contact[i+1]-contact[i])
}
