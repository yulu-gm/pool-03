import assert from 'node:assert/strict'
import {modules} from './import.mjs'

const {measure,layout,providers}=await modules(`
  export {measure} from './src/v7/shared/survey'
  export {providers} from './src/v7/app/providers'
  export {layout} from './src/v7/shared/print-layout'
`)
let checks=0
function examine(marks,low,exact=true){
  const {cells,w,h,scale}=layout(marks,low)
  assert(w>0&&h>0&&w<=2048&&h<=4096)
  if(exact)assert.equal(scale,low?.79:1)
  const boxes=[]
  for(const mark of marks){
    const [x,y,a,b]=cells.get(mark.key)
    assert(x>=4&&y>=4&&x+a+4<=w&&y+b+4<=h)
    assert.equal(a,Math.max(1,Math.round(mark.w*scale)))
    assert.equal(b,Math.max(1,Math.round(mark.h*scale)))
    for(const [u,v,c,d] of boxes){
      assert(x+a+8<=u||u+c+8<=x||y+b+8<=v||v+d+8<=y)
      checks++
    }
    boxes.push([x,y,a,b])
  }
  return {pixels:w*h,w,h}
}
function previous(marks,scale){
  let x=0,y=0,height=0
  for(const t of [...marks].sort((a,b)=>b.h-a.h||b.w-a.w)){
    const a=Math.round(t.w*scale)+8,b=Math.round(t.h*scale)+8
    if(x+a>2048){x=0;y+=height;height=0}
    height=Math.max(height,b);x+=a
  }
  return 2048*(y+height)
}
const zones=[]
providers((id,p)=>{if(!id.startsWith('M'))zones.push([id,p])},()=>{})
for(const [id,p] of zones){
  const data=measure((await p()).build),codes=new Map()
  for(const part of data.parts){
    const t=part.mat.mark
    if(t)codes.set(t.key,t)
  }
  const marks=[...codes.values()]
  const result=[]
  for(const low of [false,true]){
    const {pixels,w,h}=examine(marks,low)
    const diff=previous(marks,low?.79:1)-pixels
    assert(diff>=0,id+' grew at fixed resolution')
    result.push(w+'×'+h+' / '+(diff*(4*4/3)/1048576).toFixed(2)+' MiB')
  }
  console.log(id,marks.length,...result)
}
const wide=Array.from({length:7},(_,i)=>({key:String(i),w:4090-i*376,h:731+67*i}))
examine(wide,false,false)
assert.equal(layout([],true).w,1)
console.log('PASS ·',checks,'padded rectangle pairs · no missing, resized or clipped main-building artwork')
