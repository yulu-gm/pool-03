import assert from 'node:assert/strict'
import {chartBuffer} from './input.mjs'

// Second transport solution for the moving seam. Keep chart addresses
// and sampling sequences identical to the open-room bake, including trim.
export function shutBuffer(s,atlas,m){
  const joint=s.joints.findIndex(j=>j.key==='ghosthall'&&j.hide)
  assert(joint>=0,'Missing return wall')
  const parts=s.parts.map(p=>p.moving===joint?{...p,moving:-1,
    mat:{...p.mat,partition:p.mat.shadow!==false}}:p)
  return chartBuffer({...s,parts},atlas,m)
}
// The two existing circuit banks have independent spare alpha channels.
// Store closed/open visibility for normal and reserve irradiance there.
// Never use zero alpha. WebP may otherwise discard the six breaker weights.
export function joinSeam(w,open,closed,banks){
  assert.equal(closed.length,open.length)
  assert.equal(banks.length,2*open.length)
  assert.equal(open.length%(4*w),0)
  const flux=i=>i*i
  const luminance=(b,i)=>.213*flux(b[i])+.715*flux(b[i+1])+.072*flux(b[i+2])
  const mask=(a,b)=>b>=a||a-b<Math.max(2,a*.02)?255:Math.max(1,Math.round(255*b/a))
  let cells=0
  for(let i=0;i<open.length;i+=4){
    const j=i+Math.floor(i/(4*w))*4*w+3
    banks[j]=mask(luminance(open,i),luminance(closed,i))
    banks[j+w*4]=mask(flux(open[i+3]-32),flux(closed[i+3]-32))
    if(banks[j]<255||banks[j+w*4]<255)cells++
  }
  assert(cells>0,'No transport through the night wall')
  console.log(cells,'wall-dependent light samples')
  return banks
}
