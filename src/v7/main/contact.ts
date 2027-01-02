// Short close-up sounds. One mono buffer per action, made on first use.
// The world mixer handles distance, pans, room returns and water filtering.
export type Contact='locker'|'latch'|'crawl'|'downstroke'|'upstroke'|'sole'

export function contact(ac:AudioContext,name:Contact,alternate=false){
  const rate=24000,tau=Math.PI*2/rate
  const seconds={locker:.358,latch:.429,crawl:.842,downstroke:.638,upstroke:.696,sole:.248}[name]
  const buffer=ac.createBuffer(1,Math.round(rate*seconds),rate),a=buffer.getChannelData(0)
  let seed=a.length+(alternate?3989:0)
  const noise=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2147483648-1)
  // A struck mode decays 60 dB over its specified lifetime. The recurrence
  // uses no audio-rate trig, and short springs die before the steel panel.
  function ring(at:number,hz:number,life:number,level:number){
    const k=Math.exp(-6.908/(life*rate)),c=2*k*Math.cos(hz*tau)
    const j=Math.round(at*rate),end=Math.min(a.length,j+Math.round(life*rate))
    let x=level*Math.sin(hz*tau),y=0
    for(let i=j;i<end;i++){
      a[i]+=x
      const next=c*x-k*k*y;y=x;x=next
    }
  }
  function rub(at:number,length:number,attack:number,lo:number,hi:number,level:number){
    const fast=1-Math.exp(-hi*tau),slow=1-Math.exp(-lo*tau)
    const start=Math.round(at*rate),n=Math.min(a.length-start,Math.round(length*rate))
    let low=0,high=0
    for(let i=0;i<n;i++){
      high+=fast*(noise()-high);low+=slow*(high-low)
      const fall=1-i/n
      a[start+i]+=level*(high-low)*Math.min(1,i/(rate*attack))*fall*fall
    }
  }
  if(name==='locker'||name==='latch'){
    // Two edges of the sprung catch, the loose pin and a thin painted
    // sheet. The closing blow seats the lower lip against its bumper.
    const shut=name==='latch',t=shut?.017:.004
    rub(0,shut?.11:.24,.009,156,shut?931:2640,.21)
    rub(t,.044,.0012,810,8820,shut?.34:.249)
    rub(t+.026,.064,.002,530,4840,.22)
    ring(t,shut?162:219,.27,shut?.106:.036)
    ring(t+.004,439,.329,shut?.072:.043)
    ring(t+.005,883,.231,.029)
    ring(t+.026,1631,.13,.026)
    ring(t+.028,3122,.087,.021)
    if(shut){
      rub(.079,.057,.002,525,6201,.195)
      ring(.079,1067,.211,.038)
      ring(.081,296,.197,.047)
    }else{
      rub(.093,.238,.056,585,2261,.119)
      ring(.126,613,.164,.012)
      ring(.058,1321,.223,.031)
      ring(.059,2705,.136,.021)
    }
  }else if(name==='sole'){
    // The rubber toe flexes a fraction after the heavy heel drops. The
    // dull double contact carries through a partition better than grit.
    rub(0,.143,.004,81,1180,.916)
    ring(.003,147,.228,.235)
    ring(.007,318,.166,.118)
    rub(.037,.194,.032,92,677,1.282)
    rub(.083,.158,.013,269,1328,.67)
    ring(.088,461,.137,.105)
  }else if(name==='crawl'){
    // Sleeves drag before the knees carry the load. The second cuff
    // brushes the table apron as the shoulders clear the edge.
    rub(0,.38,.08,330,4120,.155)
    rub(.096,.236,.026,81,480,.34)
    rub(.249,.257,.053,174,1115,.235)
    rub(.352,.467,.105,428,5681,.122)
    rub(.555,.188,.032,73,386,.334)
    ring(.163,141,.15,.028)
    ring(.59,164,.18,.027)
    rub(.642,.163,.03,466,2460,.079)
  }else{
    // A low wake followed by a small cluster of detached bubbles. Keep
    // most of the energy below the camera's 640 Hz immersion low-pass.
    const up=name==='upstroke'
    rub(0,.504,alternate?.153:.094,51,up?422:272,up?.177:.245)
    rub(alternate?.124:.214,.412,.092,81,449,.167)
    for(let i=0;i<(up?9:5);i++){
      const t=.062+.428*(1+noise())*.5
      const f=(up?386:297)+noise()*126
      ring(t,f,.062+noise()*.02,.043+.026*noise())
      ring(t+.004,f*1.18,.036,.015)
    }
  }
  return buffer
}
