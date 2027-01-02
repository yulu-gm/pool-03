// The same first-person positions cover the 42 rooms, six flights,
// cross-passage and travelling car. This list is independent of the order
// of the contact sheet. It is also shared by the before/after viewer.
export const study={
  "L0": "startup east typing tea gate nightApproach cloth02 copier archive meeting wait rear west",
  "P−1": "sunlight lock well lane columns deck abyss",
  "B−2": "pipe bay panel video ramp",
  "N+1": "back pbx post claim med training south",
  "H+2": "hallway party porterCourt bridge linen front",
  "00": "arrival00 moon camera cord",
  "links": "poolFeed stackB switchbackC landingD repairedE hotelF crossJ carH"
}
export const principal=Object.values(study).flatMap(row=>row.split(' '))

// Additional angles are deliberately kept out of the one-per-space set.
export const highlights='desk return d3turn d3sun2 d3glass drained valve box17 reserveLight blockedPier nearPier exchange ward guest501 lamp501 railCourt placard wait00 water across'.split(' ')

// Called in an offline QA page after installMeter, before the CCD pipeline.
// Read a robust population in each of 12 x 9 patches. Both the photometric
// range and the interplay of broad lights and shadows are useful to review.
// The raw numbers serve as pointers for inspection, not a realism score.
export function inspectSceneLighting(){
  let levels
  const {hdr,ev,peak,dark,hot}=inspectLight({},false,(field,w,h)=>{
    const bins=Array.from({length:108},()=>[]),color=[0,0,0],all=[]
    let compressed=0
    const step=Math.max(1,Math.floor(w/255))
    for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step){
      const i=4*(y*w+x)
      const Y=field[i]*.244+field[i+1]*.672+field[i+2]*.084
      for(let a=0;a<3;a++)color[a]+=field[i+a]
      all.push(Y)
      bins[Math.floor(x*12/w)+12*(8-Math.floor(y*9/h))].push(Y)
      if(Y>1)compressed++
    }
    const round=v=>+v.toFixed(6)
    const sample=(a,t)=>round(a[Math.floor(t*(a.length-1))])
    all.sort((a,b)=>a-b)
    const medians=bins.map(v=>sample(v.sort((a,b)=>a-b),.5))
    const sorted=medians.slice().sort((a,b)=>a-b)
    const ratio=(a,b)=>round(Math.log2((a+.000001)/(b+.000001)))
    levels={q01:sample(all,.01),q10:sample(all,.10),q50:sample(all,.50),q90:sample(all,.90),
      q99:sample(all,.99),overOne:round(compressed/all.length),rgb:color.map(c=>round(c/all.length)),
      spread:ratio(sample(all,.9),sample(all,.1)),broad:ratio(sample(sorted,.9),sample(sorted,.1)),medians}
  })
  return {hdr,ev,peak,dark,hot,...levels}
}
