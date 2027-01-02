// The two stock sizes fit the same rolling unit. Hanging points are
// measured on the actual folded geometry, rather than on a proxy plane.
// --play compares the real sensor input with and without DV at each stop.
// --images retains compact review frames. Add --win --low for the fallback.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync,statSync} from 'node:fs'
import {modules} from '../import.mjs'
import {groups} from '../cameras.mjs'
import {local,errors,launch} from '../browser.mjs'
import {prepareTake} from '../reel.mjs'
import {installMeter} from './linear.mjs'

const {build,measure,screen,frame,physics,Vector3}=await modules(`
  export {build} from './src/v7/main/north'
  export {screen} from './src/v7/main/north/privacy'
  export {measure} from './src/v7/shared/survey'
  export {frame} from './src/v7/shared/world'
  export {physics} from './src/v7/shared/physics'
  export {Vector3} from 'three'`)
const floor='N+1',f=frame(floor),s=measure(build),data={}
const args=process.argv.slice(2)
const flag=t=>args.includes('--'+t)
const low=flag('low'),win=flag('win')
const target=args.find(v=>v.startsWith('--target='))?.slice(9),baseline=!!target
const root='checks/v7/returns'+(baseline?'-base':'')+(low?'-low':win?'-win':'')
mkdirSync(root,{recursive:true})
const dimensions=g=>{
  const {min,max}=g.boundingBox
  return new Vector3().subVectors(max,min)
}
const mm=n=>Math.round(n*1000)
const spans=[]
for(let i=0;i<4;i++){
  const {parts}=measure(k=>screen(k,i))
  const gliders=parts.filter(p=>p.geometry?.type==='TorusGeometry')
  const cloth=parts.filter(p=>p.mat.mat==='fabric'&&p.geometry?.userData.lightFace)
  assert.equal(gliders.length,19)
  assert.equal(cloth.length,2)
  const [front,back]=cloth.map(p=>p.geometry.attributes.position)
  const n=cloth[0].geometry.parameters.widthSegments+1
  const gaps=[],hems=[]
  let fixed=0,start=-10
  for(let j=0;j<front.count;j++){
    const x=front.getX(j),y=front.getY(j),z=front.getZ(j)
    if(j%n)assert(x-front.getX(j-1)>.012,'fabric crosses itself')
    if(j>=n)assert(front.getY(j-n)-y>.0004,'inverted fold')
    assert(Math.abs(x)<2.068&&Math.abs(z)<.059&&Math.abs(back.getZ(j))<.059)
    assert(x===back.getX(j)&&y===back.getY(j))
    assert(z-back.getZ(j)>.001&&z-back.getZ(j)<.0035)
    if(j>=front.count-n)hems.push(y)
    if(Math.abs(y-2.004)<1e-5){
      assert(fixed<19)
      if(fixed)gaps.push(x-start)
      start=x
      const pin=gliders[fixed++].original.elements
      const at=new Vector3(x,0,z).applyMatrix4(cloth[0].original)
      assert(Math.hypot(at.x-pin[12],at.z-pin[14])<.002)
    }
  }
  assert.equal(fixed,19)
  const tight=Math.min(...gaps),open=Math.max(...gaps)
  const sag=Math.max(...hems)-Math.min(...hems)
  assert(tight>.13&&open<.28&&open-tight>.085)
  assert(Math.min(...hems)>.132&&Math.max(...hems)<.254&&sag>.056)
  spans.push([tight,open,sag].map(mm))
}
data.drapes=spans
const stock=s.parts.filter(p=>p.mat.mark?.key.startsWith('N-kraft-'))
const tickets=s.parts.filter(p=>p.mat.mark?.key.startsWith('N-routing-slip-'))
assert.equal(stock.length,480)
assert.equal(new Set(stock.map(p=>p.mat.mark.key)).size,4)
assert(tickets.length>=6&&tickets.length<=14)
let sealed=0,short=0,rear=0
for(const p of stock){
  const {y,z}=dimensions(p.geometry)
  const small=z<.29
  assert(Math.abs(z-(small?.261:.334))<1e-6)
  assert(Math.abs(y-(small?.291:.335))<1e-6)
  if(small)short++
  if(p.mat.mark.key==='N-kraft-0'){assert(!small);sealed++}
  const lid=s.parts[s.parts.indexOf(p)+1]
  const delta=new Vector3().setFromMatrixPosition(lid.matrix)
  delta.applyMatrix4(p.original.clone().invert())
  if(delta.z>-.15)rear++
  const depth=lid.geometry?dimensions(lid.geometry).z:Math.hypot(...lid.matrix.elements.slice(8,11))
  assert(Math.abs(depth-z-.012)<.00001)
}
assert.equal(rear,short)
assert(short>60&&short<130&&sealed===141)
for(const t of tickets){
  const end=s.parts.indexOf(t)
  const p=s.parts.slice(end-4,end).find(v=>v.mat.mark?.key.startsWith('N-kraft-'))
  assert(p.mat.mark?.key.startsWith('N-kraft-'))
  const local=p.original.clone().invert().multiply(t.original)
  const pos=t.geometry.attributes.position
  let maxY=-1
  for(let i=0;i<pos.count;i++){
    const v=new Vector3().fromBufferAttribute(pos,i).applyMatrix4(local)
    maxY=Math.max(maxY,v.y)
    assert(Math.abs(v.x)>.182&&Math.abs(v.x)<.31)
    assert(v.z>.0003&&v.z<.021)
  }
  // The first half millimetre is physically retained in the lid fold.
  assert(Math.abs(maxY-dimensions(p.geometry).y-.0005)<1e-6)
}
data.stock={sealed,short,total:stock.length,slips:tickets.length}
const lamps=s.lights.filter(l=>l.id==='task:rack')
for(const l of lamps){
  const n=l.normal,path=-l.y/n[1]
  const row=Math.sign(l.z-7.8)
  const z=l.z+path*n[2]
  // A shallow inward aim clears the cabinet face at the upper shelf
  // and reaches the bottom set of connectors.
  assert(row*n[2]>0&&Math.abs(l.z-7.8)<1.85)
  assert(Math.abs(z-7.8)>2.11&&Math.abs(z-7.8)<2.24)
}
assert.equal(lamps.length,2)
console.log('N+1 drapes and stock',data)
if(!flag('play'))process.exit()
const C=groups[floor]
const planes={
  med:C.med,curtain:[1.924,1.693,-9.601,2.779,2.027,-9.874],
  hem:[-.001,.928,-8.641,-.602,.403,-9.27],
  pleats:[.211,1.537,-10.151,-.602,1.532,-9.442],
  claim:C.claim,jackets:[-11.326,1.567,-8.073,-9.751,1.232,-8.825],
  routing:[-10.396,1.542,-8.796,-9.8,1.419,-8.747],
  desk:C.claimDrive,pbx:C.pbx,
  side:[-12.843,1.58,6.937,-9.2,.726,9.971],
  aisle:[-10.098,1.59,8.492,-13.08,1.003,5.996],
  back:C.back
}
const ray={
  med:{curtain:[95,384,341,524],foot:[107,462,305,526],nurses:[432,420,550,488]},
  claim:{north:[211,336,327,527],south:[830,335,939,525]},
  pbx:{back:[540,369,620,501],rear:[567,392,591,461],threshold:[560,479,604,504],
       pan:[534,137,686,168],low:[762,444,826,515],cap:[774,325,834,365],
       cable:[795,230,872,299],base:[841,543,928,582],west:[279,410,345,560]},
}
const rig=await physics()
try{
  rig.add(floor,s);rig.sync({})
  for(const [name,[x,,z]] of Object.entries(planes)){
    const p=f.pose({x,y:0,z,yaw:0,pitch:0})
    assert(rig.canStand(p)&&rig.support(p.x,p.y,p.z),name+' intersects the scenery')
  }
}finally{rig.dispose()}
const file=target||(flag('main-only')?'dist/main/POOL-03-V7.html':'dist/POOL-03-V7.html')
data.bytes=statSync(file).size
const browser=await launch()
try{
 const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
 const failed=errors(page)
 if(win)await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=>'Win32'}))
 await page.goto(local(file)+'?qa'+(low?'&low':''))
 await page.waitForFunction(()=>window.poolQA,null,{timeout:60000})
 await page.evaluate(installMeter)
 data.poses={}
 for(const [name,q] of Object.entries(planes)){
   const take=await page.evaluate(prepareTake,{name,q,floor})
   const result={}
   for(const mode of ['clean','dv','clay']){
     const shot=await page.evaluate(({patches,mode})=>{
       const a=poolQA,s=a.draw(mode,true)
       const {peak,hot,ev,patch,dark}=inspectLight(patches)
       return {room:s.room,pose:s.pose,optic:s.optic,time:s.time,triangles:s.gpu.triangles,calls:s.gpu.calls,
         peak,ev,hot,dark,patch,lost:s.lost}
     },{patches:ray[name]||{},mode})
     assert.deepEqual([shot.room,shot.pose,shot.optic,shot.time],[take.room,take.pose,take.optic,take.at])
     assert(!shot.lost&&shot.hot===0&&shot.calls>0&&shot.triangles>0,name+' '+mode+' invalid frame')
     if(flag('images'))await page.screenshot({path:root+'/'+name+'-'+mode+'.jpg',quality:94,type:'jpeg'})
     result[mode]=shot
   }
   // The two display modes meter differently but see the same scene.
   assert.deepEqual(result.clean.patch,result.dv.patch,name+' changed before exposure')
   assert.equal(result.clean.peak,result.dv.peak)
   data.poses[name]=result
   console.log(name,take.room,take.triangles,take.calls,result.clean.ev,result.clean.peak)
 }
 const frame=data.poses.pbx.clean.patch
 console.log('PBX',Object.fromEntries(Object.entries(frame).map(([key,q])=>[key,q.mean])))
 if(!baseline){
   // Keep the corridor as a wayfinding cue. The upper lens should not
   // wash out the labels while the bottom row disappears into the plinth.
   assert(frame.back.mean>.046&&frame.back.mean<.0755)
   assert(frame.threshold.mean>.043&&frame.threshold.mean<.073)
   assert(frame.base.mean>.0095&&frame.low.mean>.021&&frame.cable.mean>.0078)
   assert(frame.cap.mean<frame.low.mean*1.95&&frame.low.mean>frame.base.mean*1.75)
 }
 const track=await page.evaluate(async()=>{
   const a=poolQA
   await a.place('N+1',[-15.58,1.638,6.91,-9.893,1.429,6.91],{},5,1.638)
   await a.wait()
   const start=a.draw('clean'),keys={right:1},trace=[]
   let high=0,peak=0
   for(let i=0;i<36;i++){
     await a.step(1,keys)
     const s=a.draw('clean',true,true,true)
     const m=inspectLight({door:[548,353,641,473]})
     if(s.lost||s.room!=='pbx'||s.passCount||m.hot||s.programs!==start.programs)throw Error('Unstable inspection light')
     high=Math.max(high,m.patch.door.q95)
     peak=Math.max(peak,m.peak)
     trace.push({x:s.local.x,z:s.local.z,room:s.room,light:m.patch.door.mean})
   }
   return {high,peak,trace,distance:Math.abs(a.state().local.z-start.local.z)}
 })
 const steps=track.trace.slice(1).map(({light},i)=>Math.abs(light-track.trace[i].light))
 data.track={...track,delta:Math.max(...steps)}
 assert(data.track.delta<.005,'doorway popped while tracking')
 assert(track.distance>1.42&&track.distance<1.64)
 assert.deepEqual(failed,[])
 writeFileSync(root+'/proof.json',JSON.stringify(data,null,2))
}finally{await browser.close()}
