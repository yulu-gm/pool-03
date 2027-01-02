// Measure the actual immutable RGBA8 allocations (including mip levels).
// A prior game with the same art but the fixed 2048-wide sheet may be
// supplied as --before=... to verify both sides on a real WebGL 2 context.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {launch,local,errors} from '../browser.mjs'
import {modules} from '../import.mjs'
import {groups} from '../cameras.mjs'
const before=process.argv.find(s=>s.startsWith('--before='))?.slice(9)
const dir='checks/v7/sheets'
mkdirSync(dir,{recursive:true})
const {providers,measure,layout}=await modules(`
  export {measure} from './src/v7/shared/survey'
  export {providers} from './src/v7/app/providers'
  export {layout} from './src/v7/shared/print-layout'
`)
const locations={L0:'desk','P−1':'pool','B−2':'bay','N+1':'pbx','H+2':'guest501','00':'moon'}
const zone=[],art={}
providers((id,p)=>{if(!id.startsWith('M'))zone.push([id,p])},()=>{})
for(const [name,p] of zone){
  const marks=new Map()
  for(const part of measure((await p()).build).parts){
    const t=part.mat.mark
    if(t)marks.set(t.key,t)
  }
  art[name]=[...marks.values()]
}
function fixed(marks,scale){
  let x=0,y=0,a=0
  for(const d of [...marks].sort((a,b)=>b.h-a.h||b.w-a.w)){
    const w=Math.round(d.w*scale)+8,h=Math.round(d.h*scale)+8
    if(x+w>2048){y+=a;x=a=0}
    a=Math.max(a,h);x+=w
  }
  return {w:2048,h:y+a}
}
function verifySheet(next,marks,id){
  const {w,h,cells,scale}=next
  assert(w<=2048&&h<=4096&&w>0&&h>0,id+' invalid sheet '+w+' x '+h)
  assert.equal(cells.size,marks.length)
  const placed=[]
  for(const mark of marks){
    const [x,y,a,b]=cells.get(mark.key)
    assert.equal(a,Math.max(1,Math.round(mark.w*scale)))
    assert.equal(b,Math.max(1,Math.round(mark.h*scale)))
    assert(x>=4&&y>=4&&x+a+4<=w&&y+b+4<=h,id+' clipped '+mark.key)
    for(const [u,v,r,s] of placed)
      assert(x>=r+8||y>=s+8||u>=x+a+8||v>=y+b+8,id+' overlapped '+mark.key)
    placed.push([x,y,x+a,y+b])
  }
}
function bytes({w,h},levels=1+Math.floor(Math.log2(Math.max(w,h)))){
  let size=0
  assert(Number.isInteger(levels)&&levels>0&&levels<=20)
  for(let i=0;i<levels;i++){
    size+=w*h*4;w=Math.max(1,w>>1);h=Math.max(1,h>>1)
  }
  return size
}
function tap(){
  window.taps=[]
  const gl=WebGL2RenderingContext.prototype
  const alloc=gl.texStorage2D,release=gl.deleteTexture
  const images=new WeakMap()
  gl.texStorage2D=function(target,levels,format,w,h){
    const v=alloc.apply(this,arguments)
    if(target===this.TEXTURE_2D&&levels>1&&format===this.RGBA8){
      // Three may pass log2(size)+1 as a fractional number. Read back
      // the GL integer after conversion, not the JavaScript argument.
      const record={levels:this.getTexParameter(target,this.TEXTURE_IMMUTABLE_LEVELS),w,h,free:false}
      images.set(this.getParameter(this.TEXTURE_BINDING_2D),record)
      window.taps.push(record)
    }
    return v
  }
  gl.deleteTexture=function(tex){
    const i=images.get(tex)
    if(i)i.free=true
    return release.apply(this,arguments)
  }
}
const browser=await launch()
async function visit(file,low,prior){
  const p=await browser.newPage({viewport:{width:896,height:672},offline:true})
  const errorsFound=errors(p)
  await p.addInitScript(tap)
  await p.goto(local(file)+'?qa'+(low?'&low':''))
  await p.waitForFunction(()=>window.poolQA)
  const recorded=[]
  const timer=setTimeout(()=>{console.error('Loading timed out after',recorded.map(s=>s.active));p.close().catch(()=>{})},35_000)
  for(const [floor,k]of Object.entries(locations)){
    const snap=await p.evaluate(async([floor,q])=>{
      const a=poolQA
      await a.place(floor,q.slice(0,6),q[7]||{},5,q[1]-(q[6]||0))
      await a.step(3)
      const s=await a.wait()
      a.draw('clean')
      return {active:s.active,taps:window.taps}
    },[floor,groups[floor][k]])
    recorded.push(snap)
    if(process.argv.includes('--trace'))console.log(floor,snap.active,snap.taps.length)
  }
  clearTimeout(timer)
  const rows={}
  const maxAlive=Math.max(...recorded.map(s=>s.active.length))
  for(const [id,marks] of Object.entries(art)){
    const old=fixed(marks,low?.79:1),next=layout(marks,low)
    assert.equal(next.scale,low?.79:1)
    verifySheet(next,marks,id)
    const requested=prior?old:next
    // Bound the actual GPU request on *both* builds. The original row
    // algorithm is a counterfactual if the new art overflows its sheet.
    // In that case compare to the cap, never to imaginary savings above it.
    assert(requested.w<=2048&&requested.h<=4096,id+' exceeds allocation cap')
    const budget=bytes({w:old.w,h:Math.min(old.h,4096)})
    const same=t=>t.w===requested.w&&t.h===requested.h&&!t.free
    const found=recorded.flatMap(s=>s.active.includes(id)?s.taps.filter(same):[])
    assert(found.length,id+' missing '+requested.w+'x'+requested.h+' in '+JSON.stringify(recorded.at(-1).taps))
    for(const {levels}of found)assert.equal(bytes(requested,levels),bytes(requested))
    for(const s of recorded){
      const active=s.active.includes(id)
      assert.equal(s.taps.filter(same).length,+active,id+' stale or duplicate allocation')
    }
    const {w,h,levels}=found[0],used=bytes({w,h},levels)
    rows[id]={marks:marks.length,w,h,levels,used,shelfHeight:old.h,old:budget,saving:budget-used}
    assert(rows[id].saving>=0)
  }
  assert.deepEqual(errorsFound,[])
  await p.close()
  return {maxAlive,rows,recorded}
}
try{
  for(const low of [false,true]){
    const label=low?'low':'desktop'
    const ref=before?await visit(before,low,true):null
    const current=await visit('dist/POOL-03-V7.html',low,false)
    for(const [id,t] of Object.entries(current.rows)){
      if(ref)assert.equal(t.old,ref.rows[id].used)
      console.log(label,id,t.w+'×'+t.h,t.levels+' levels',(t.saving/1048576).toFixed(3)+(t.shelfHeight>4096?' MiB below cap, old rows require '+t.shelfHeight+' px':' MiB saved'))
    }
    writeFileSync(dir+'/'+label+'.json',JSON.stringify({ref,current},null,2))
  }
}finally{await browser.close()}
