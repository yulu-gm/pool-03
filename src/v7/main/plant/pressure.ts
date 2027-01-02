// B−2 shares one film clock between the purge, its grating impact and
// the two instrument banks. A pause or an off-floor reload never leaves
// a timer running or accumulates a backlog of sounds.
export const bleed={
  x:13.243,z:4.115,lip:.231,impact:.0092,radius:.0039
}
export const tiltPerPSI=.0189
const fall=Math.sqrt(2*(bleed.lip-bleed.impact-2*bleed.radius)/9.81)
const cycle=13.635,beats=[.641,3.328,5.718,9.26,12.856]
function beat(t:number){
  const u=t%cycle
  let k=0
  while(k<beats.length&&u>=beats[k])k++
  return k
}
export function hits(t:number){return Math.floor(t/cycle)*beats.length+beat(t)}
export function pressure(m:Record<string,number>,t:number){
  const k=beat(t)
  const until=(beats[k]??(cycle+beats[0]))-t%cycle
  m.drip35=Math.max(0,1-until/fall)**2
  const run=m.power||0,f=run*run*(3-2*run)
  const pulse=.41*Math.sin(t*5.91)+.28*Math.sin(t*15.74)+.31*Math.sin(t*3.193)
  // The static fire riser holds pressure. The circulating line follows
  // the motor. The little bounce on start-up decays before steady run.
  m.fireGauge=.021+(1.0-.046)*f+.017*f*pulse
  m.returnGauge=.015+.957*f+.12*Math.sin(run*19)*run*(1-run)+.021*f*pulse
}
export function manometer(i:number){
  return i<3?{key:'fireGauge',base:85-i,range:8}:{key:'returnGauge',base:15.5-.62*i,range:39}
}
