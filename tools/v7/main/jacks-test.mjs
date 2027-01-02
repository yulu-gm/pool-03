// Fixed-pose inspection of the working patch bay. Aperture dimensions
// are local metres. Optical patches reference a 1152 x 864 tripod frame.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync,statSync} from 'node:fs'
import {modules} from '../import.mjs'
import {walkTest} from './hotel-walk.mjs'
import {launch,local,errors} from '../browser.mjs'
import {installMeter} from './linear.mjs'
import {prepareTake} from '../reel.mjs'
import {groups} from '../cameras.mjs'
const {north,measure,charts,frame,rooms,patches,end,shelfY,portX,portY,Vector3}=await modules(`
 export {build as north} from './src/v7/main/north'
 export {measure} from './src/v7/shared/survey'
 export {charts} from './src/v7/shared/charts'
 export {frame,rooms} from './src/v7/shared/world'
 export {patches,end,shelfY,portX,portY} from './src/v7/main/north/jacks'
 export {Vector3} from 'three'
`)
const s=measure(north),a=charts(s),floor='N+1',f=frame(floor)
const x=rooms.pbx.x-2.25,z=rooms.pbx.z-2.62
const racks=s.solids.filter(b=>b.id==='switching-frame')
assert.equal(racks.length,20)
const first=racks.find(b=>Math.abs(b.x-x)<1e-6&&Math.abs(b.z-z-.024)<1e-6)
assert(first)
const marked=s.parts.filter(p=>p.mat.mark?.key.startsWith('N-patch-directory-'))
assert.equal(marked.length,3)
let empty=0,filled=0
for(const [row,p] of marked.entries()){
  const [X,Y,Z]=p.original.elements.slice(12)
  const g=p.geometry,points=g.attributes.position,index=g.index
  const at=i=>new Vector3().fromBufferAttribute(points,index.getX(i))
  let area=0
  for(let i=0;i<index.count;i+=3){
    const A=at(i),B=at(i+1),C=at(i+2)
    const v=B.sub(A).cross(C.sub(A))
    assert(v.z>0&&v.x===0&&v.y===0)
    area+=.5*v.z
  }
  const hole=.5*12*.0138**2*Math.sin(Math.PI/6)
  assert(Math.abs(area-(.622*.171-24*hole))<1e-7)
  assert(Math.hypot(X-x,Y-shelfY(row+3),Z-z-.482)<1e-6)
  for(let j=0;j<12;j++)for(const t of [-1,1]){
    const xx=x+portX(j),yy=Y+portY(t)
    const matches=s.parts.filter(b=>{
      if(!b.original||b.mat.mat!=='brass')return false
      const [u,v,w]=b.original.elements.slice(12)
      return Math.hypot(u-xx,v-yy)<1e-6&&w>=Z-.00001&&w<=Z+.023
    })
    assert.equal(matches.length,1)
    const item=matches[0],back=item.geometry.boundingBox.min.z
    const occupied=patches.flat().some(p=>{
      const [a,b]=end(p)
      return Math.hypot(x+a-xx,b-yy)<1e-6
    })
    if(occupied){
      assert(Math.abs(item.original.elements[14]-Z-.0225)<1e-6)
      filled++
    }else{
      assert(back<-.018&&item.geometry.boundingBox.max.z>.0065)
      assert(item.geometry.index.count===3*2*12*3)
      empty++
    }
  }
}
assert.deepEqual([empty,filled],[68,4])
const leads=s.parts.filter(p=>p.geometry?.userData.patchLead)
assert.equal(leads.length,3)
let shortest=1
for(const [i,p] of leads.entries()){
  const {position,normal}=p.geometry.attributes,points=[]
  for(let j=0;j<position.count;j+=7){
    const centre=new Vector3()
    for(let k=j;k<j+7;k++)centre.add(new Vector3().fromBufferAttribute(position,k))
    centre.multiplyScalar(1/7)
    points.push(centre)
    for(let k=j;k<j+7;k++){
      const pt=new Vector3().fromBufferAttribute(position,k).sub(centre)
      assert(pt.z+centre.z<.625)
      assert(Math.abs(pt.length()-.0058)<1e-6)
      assert(pt.dot(new Vector3().fromBufferAttribute(normal,k))>.005799)
    }
  }
  for(let j=1;j<points.length-1;j++){
    const A=points[j-1],B=points[j],C=points[j+1]
    const twiceArea=B.clone().sub(A).cross(C.clone().sub(A)).length()
    const radius=A.distanceTo(B)*B.distanceTo(C)*C.distanceTo(A)/(2*twiceArea)
    shortest=Math.min(shortest,radius)
  }
  for(const j of [0,1]){
    const [x,y]=end(patches[i][j])
    assert(points[j?points.length-1:0].distanceTo(new Vector3(x,y,.581))<1e-6)
  }
}
assert(shortest>.037,'Kink at relief boot')
assert(a.width===2048&&a.height<=1440)
const sources=s.lights.filter(v=>v.id==='task:rack').sort((a,b)=>a.x-b.x)
assert.equal(sources.length,2)
assert(sources[0].color!==sources[1].color&&sources.every(l=>l.circuit===9))
const plan={
  'approach from training':[[-17.955,7.8],[-15.33,6.32],[-13.65,6.18]],
  'return to the console':[[-13.67,6.31],[-12.716,6.161],[-12.603,5.263],[-12.682,4.197],[-14.91,4.124]],
  'scan the insert':[[-15.57,6.093],[-12.575,6.093]]
}
await walkTest(floor,'north',plan,{paper:[[-14.91,4.124],[-14.91,1.038,3.625]]},[
  ['frame 01',[x,6.18],[x,5.5]]])
const info={empty,filled,shortest,hash:a.checksum,height:a.height}
console.log(info)
const arg=s=>process.argv.includes('--'+s),low=arg('low'),win=arg('win')
if(!arg('play')&&!arg('images'))process.exit()
const out='checks/v7/jacks'+(win?'-win':'')+(low?'-low':'')
mkdirSync(out,{recursive:true})
const file='dist/POOL-03-V7.html'
const shots={
  head:[-15.33,1.58,6.32,-14.18,2.79,4.81],
  straight:[-13.65,1.58,6.18,-13.65,1.58,5.67],
  hook:[-14.18,1.58,6.135,-13.87,1.65,5.67],
  foil:[-13.18,1.58,6.104,-13.75,1.6,5.67],
  red:[-14.16,1.58,6.179,-13.86,1.935,5.665],
  distant:[-11.2,1.58,8.65,-13.65,1.58,5.67],
  floor:[-15.29,1.58,6.44,-13.66,.46,6.04],
  paper:groups[floor].paper,pbx:groups[floor].pbx
}
const browser=await launch(),report={...info,size:statSync(file).size,browser:browser.version(),poses:{}}
try{
 const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
 const failures=errors(page)
 if(win)await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=> 'Win32'}))
 await page.goto(local(file)+'?qa'+(low?'&low':''))
 await page.waitForFunction(()=>window.poolQA,null,{timeout:30000})
 await page.evaluate(installMeter)
 const redSites=[0,1,2,3].map(j=>f.world(x+portX(j),shelfY(5)-.067,z+.482))
 const regions={
   bore:[537,328,549,340],rim:[539,314,550,321],lip:[537,345,548,353],
   blank:[554,278,566,299],digit:[531,279,550,301],
   underPlug:[787,429,803,452],underEmpty:[723,429,739,452],
 }
 for(const [name,q] of Object.entries(shots)){
   const s=await page.evaluate(prepareTake,{name,floor,q})
   assert(s.ground&&s.room==='pbx')
   assert(s.stats.find(v=>v.id===floor)?.checksum===a.checksum)
   const readings=report.poses[name]={...s,q}
   for(const mode of ['clean','clay','dv']){
     const {image,...data}=await page.evaluate(([mode,regions,image,sites])=>{
       const s=poolQA.draw(mode)
       for(const [i,[x,y,z]] of sites.entries()){
         const m=poolQA.sensorInput().projection
         const t=n=>x*m[n]+y*m[n+4]+z*m[n+8]+m[n+12]
         const X=576*(1+t(0)/t(3)),Y=432*(1-t(1)/t(3))
         regions['label'+i]=[X-6,Y-4,X+6,Y+4]
       }
       const {ev,peak,hot,patch,hdr}=mode==='dv'?{}:inspectLight(regions)
       return {ev,peak,hot,patch,hdr,pose:s.pose,optic:s.optic,at:s.time,calls:s.gpu.calls,triangles:s.gpu.triangles,
         image:image&&mode!=='dv'?poolQA.image():null}
     },[mode,name==='straight'?regions:{},arg('images'),name==='red'?redSites:[]])
     readings[mode]=data
     if(arg('images'))writeFileSync(out+'/'+name+'-'+mode+'.png',image?Buffer.from(image.split(',')[1],'base64'):await page.screenshot())
     assert.deepEqual([data.pose,data.optic,data.at],[s.pose,s.optic,s.at])
     if(mode!=='dv'){
       assert.equal(data.hot,0)
       if(low)assert.equal(data.hdr,false)
     }
   }
   console.log(name,s.calls,s.triangles,readings.clean.ev,readings.clean.peak)
 }
 const {clean,clay}=report.poses.straight
 const {bore,rim,blank,digit}=clean.patch
 assert(rim.mean>20*bore.mean&&rim.mean<.11,'Socket missing its brass lip')
 assert(digit.mean<.85*blank.mean&&blank.mean>.05,'Illegible strip number')
 for(const pass of [clean,clay]){
   const {underPlug,underEmpty}=pass.patch
   assert(underPlug.mean<.9*underEmpty.mean,'Missing shadow below grey lead')
 }
 const {label0,label1}=report.poses.red.clay.patch
 assert(label0.mean<.9*label1.mean,'Missing shadow below red lead')
 const centre=f.world(x+portX(5),shelfY(4)+portY(1),z+.4888)
 report.sweep=await page.evaluate(async ([x,y,z])=>{
   const a=poolQA,trace=[]
   await a.place('N+1',[-14.155,1.58,6.409,-14.155,1.58,5.67],{},5)
   await a.wait()
   for(let i=0;i<27;i++){
     if(i)await a.step(1,{right:1})
     const s=a.draw('clean'),m=a.sensorInput().projection
     const t=n=>x*m[n]+y*m[n+4]+z*m[n+8]+m[n+12]
     const X=576*(1+t(0)/t(3)),Y=432*(1-t(1)/t(3))
     const {hot,peak,patch:{socket}}=inspectLight({socket:[X-16,Y-16,X+16,Y+16]})
     if(hot||s.lost||s.room!=='pbx'||s.passCount)throw Error('Unstable sweep at '+i)
     trace.push({x:s.local.x,z:s.local.z,peak,calls:s.gpu.calls,triangles:s.gpu.triangles,
         mean:socket.mean,max:socket.peak,hi:socket.q95})
   }
   return trace
 },centre)
 const dx=report.sweep.at(-1).x-report.sweep[0].x
 console.log('Sweep',dx,'m')
 assert(dx>.9&&dx<1.2&&report.sweep.every(v=>Math.abs(v.z-6.409)<.001))
 for(const [i,s] of report.sweep.entries()){
   assert(s.max<.2&&s.calls<56&&s.triangles<265000,'Unexpected flare or draw in the bay')
   if(i)assert(Math.abs(s.mean-report.sweep[i-1].mean)<.006,'Aperture flicker during movement')
 }
 // No readback during this second crossing. Simulate a regular sideways
 // approach past both racks, including view-dependent mesh visibility.
 report.cadence=await page.evaluate(async()=>{
   const a=poolQA
   await a.place('N+1',[-16.121,1.58,6.417,-16.121,1.58,5.67],{},5)
   await a.wait()
   const first=a.draw('dv'),ticks=[]
   let maxTri=0,maxDraw=0
   for(let i=0;i<80;i++){
     ticks.push(await new Promise(r=>requestAnimationFrame(r)))
     const s=await a.step(1,{right:1},true)
     if(s.lost||s.room!=='pbx'||s.programs!==first.programs||s.passCount)
       throw Error('Unexpected cut or rebuild at '+i)
     maxTri=Math.max(maxTri,s.gpu.triangles)
     maxDraw=Math.max(maxDraw,s.gpu.calls)
   }
   const dt=ticks.slice(16).map((v,i)=>v-ticks[i+15]).sort((a,b)=>a-b)
   return {p50:dt[31],p95:dt[60],samples:dt.length,maxDraw,maxTri,metres:a.state().local.x-first.local.x}
 })
 assert(report.cadence.metres>3.21&&report.cadence.metres<3.62)
 console.log('Cadence',report.cadence)
 const ready=await page.evaluate(prepareTake,{name:'paper',floor,q:[...shots.paper.slice(0,6),0,{power:1,clinic:1,letter:1}]})
 const cycle=await page.evaluate(async()=>{
   const a=poolQA
   await a.step(1)
   const active=await a.step(60,{use:true})
   const done=await a.step(47)
   const save=a.save()
   await a.load(save);await a.wait()
   const restored=await a.step(1)
   return [active.motion.paper,done.motion.paper,restored.motion.paper,restored.flags.paper]
 })
 assert(ready.room==='pbx'&&cycle[0]>0&&cycle[0]<1&&cycle[1]===1&&cycle[2]===1&&cycle[3])
 report.paper=cycle
 assert.deepEqual(failures,[])
 writeFileSync(out+'/report.json',JSON.stringify(report,null,2))
}finally{await browser.close()}
