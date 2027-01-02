// One diegetic source. The CCTV copy, original tape, phone call and
// playback deck differ in bandwidth, not in the contact that was recorded.
export const stampRate=24000
const second=.29,draw=.68,stop=1.527
const {min,max,PI,exp,sin,cos}=Math
function edge(a:number,b:number,t:number){
  const k=min(1,max(0,(t-a)/(b-a)))
  return k*k*(3-2*k)
}
function load(t:number){
  if(t<=draw||t>=stop)return 0
  // The tightening cord snags at three burrs on the rail. Each snag
  // builds slowly then slips, briefly relieving the lateral force.
  const snag=(at:number)=>.52*edge(at-.059,at,t)*(1-edge(at,at+.008,t))-.43*edge(at,at+.008,t)*(1-edge(at+.008,at+.034,t))
  return edge(draw,.751,t)*(1-edge(1.346,stop,t))*
    (.81+.097*sin(t*42)+.076*sin(t*19)+snag(.821)+snag(1.109)+snag(1.313))
}
export function recordingMeter(t:number){
  // A moving coil follows impacts more slowly than the tape signal.
  const swing=(delay:number)=>edge(delay,delay+.043,t)*exp(-6.95*max(0,t-delay-.043))
  return (.92*swing(0)+.80*swing(second)+.65*load(t-.034))*(1-edge(1.51,1.64,t))
}
export const stampLength=40800
export function* railRecording(a:Float32Array){
  if(a.length!==stampLength)throw Error('Invalid 041 recording duration')
  // Damped inharmonic modes of the guard tube, brass disc and split ring.
  // Excite the same metal under the two strikes and the sliding contact.
  const resonator=(hz:number,time:number)=>{
    const w=2*PI*hz/stampRate,r=exp(-1/(time*stampRate))
    const alpha=2*r*cos(w),beta=r*r,drive=sin(w)
    let a=0,b=0
    return (x:number)=>{
      const y=x*drive+alpha*a-beta*b
      b=a;a=y
      return y
    }
  }
  const tube=resonator(221,.028),stand=resonator(343,.011),hollow=resonator(782,.021)
  const rim=resonator(1278,.046),disc=resonator(2246,.033),ring=resonator(3653,.018)
  const bracket=resonator(266,.025),link=resonator(1887,.026),tab=resonator(3802,.019)
  const pad=resonator(127,.026),caseA=resonator(532,.0067),caseB=resonator(2650,.0019)
  const shoe=resonator(391,.0042),bite=resonator(625,.0035)
  const edgeA=resonator(1642,.0037),edgeB=resonator(2940,.0018)
  let seed=410417
  const noise=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1}
  let slip=0,force=0,contact=0,prev=0,squeal=0
  const k2=Math.round(second*stampRate)
  for(let i=0;i<a.length;i++){
    const t=i/stampRate,k=i<k2?i:i-k2
    const impulse=(k===0?1:k===2?.39:k===19?-.21:k===43?.107:k===(i<k2?201:167)?.31:k===(i<k2?431:316)?.123:0)
    const attack=k<540?exp(-k*.016):0
    const tap=i<k2?1:.81
    const rebound=i<k2?474:726
    const s=k-rebound
    const slap=s<0||s>800?0:exp(-s*.0084)
    const strike=(impulse+.144*noise()*attack)*tap+.72*slap*(s===0?.48:.12*noise())
    const p=load(t)
    const n=noise()
    force+=.033*(n-force)
    // Stick-slip. The gap between tiny impacts widens where the disc
    // slows down. Texture is frozen when the recording is made.
    slip+=(270+186*sin(t*12.74)+234*edge(.78,1.33,t))*(1+.59*n)/stampRate
    if(slip>1){slip-=1;contact=(.6+.53*noise())*p}
    else contact*=.72
    const scrape=p*(n*(.32+.98*Math.abs(force))+.25*(n-prev))+contact
    prev=n
    const hit=strike+.011*scrape
    const core=tube(hit)*.113+stand(hit)*.153+hollow(hit)*.118
    const metal=rim(hit)*.085+disc(hit)*.116+ring(hit)*.083
    const drag=shoe(scrape)*.016+bite(scrape)*.011+edgeA(scrape)*.023+edgeB(scrape)*.016+scrape*.025
    const shock=attack*tap+.38*slap
    const echo=i<k2?1:.56
    const knock=shock*(noise()+noise()*.3)
    const thump=pad(strike)*.109+caseA(knock)*.068+caseB(n*shock)*.068
    const chatter=bracket(knock)*.026*echo+link(knock)*.029+tab(knock)*.020
    squeal+=2*PI*(1762+122*sin(t*28)+948*force+267*edge(1.173,1.352,t))/stampRate
    const rub=.018*sin(squeal)*p*(edge(.698,.861,t)*(1-edge(.913,1.04,t))+.84*edge(1.17,1.255,t))
    const y=(core+metal)*.83+thump+chatter+rub+drag+shock*.184*n
    a[i]=y*min(1,(a.length-1-i)/820)
    if((i&1023)===1023)yield
  }
}

export const playback={
  // Low and high corners of the equipment, and its calibrated output.
  record:[176,4280,.85],master:[109,6370,.79],badge:[54,10100,1.035],
  finish:[144,5210,.81],call:[322,3290,1.07]
} as const
