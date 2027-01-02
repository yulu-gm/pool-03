// Survey all four racks, the caster and the two reflected approaches.
// Run after build:v7. --images captures clean/DV/clay. --play walks out of
// the portal and checks both views of the moving reflection. --profile takes
// 44 warm DV intervals at each of four stations. Add --low or --win to repeat.
// Optional positional shot names select frames. Tuple fields after the usual
// camera pose are ground level, story flags and the in-game optical zoom.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync,statSync} from 'node:fs'
import {launch,local,errors} from '../browser.mjs'
import {modules} from '../import.mjs'
import {groups} from '../cameras.mjs'
import {installMeter} from './linear.mjs'
import {walkTest} from './hotel-walk.mjs'
const args=process.argv.slice(2),low=args.includes('--low'),win=args.includes('--win')
const sel=args.filter(x=>!x.startsWith('--'))
const job=args.find(x=>x.startsWith('--out='))?.slice(6)||('linen'+(low?'-low':win?'-win':''))
assert(/^[\w-]+$/.test(job))
const out='checks/v7/'+job
const file=args.find(x=>x.startsWith('--target='))?.slice(9)||'dist/POOL-03-V7.html'
mkdirSync(out,{recursive:true})
const {measure,charts,build,linen,layout,pack,frame,physics,coatings,laundryCart,Vector3,Triangle,Mesh,DoubleSide,Raycaster,ShaderMaterial}=await modules(`
  export {measure} from './src/v7/shared/survey'
  export {charts} from './src/v7/shared/charts'
  export {build} from './src/v7/main/hotel'
  export {linen} from './src/v7/main/hotel/service'
  export {coatings} from './src/v7/main/coatings'
  export {layout} from './src/v7/shared/print-layout'
  export {pack} from './src/v7/app/pack'
  export {frame} from './src/v7/shared/world'
  export {physics} from './src/v7/shared/physics'
  export {laundryCart} from './src/v7/main/hotel/linen-cart'
  export {Vector3,Triangle,Mesh,DoubleSide,Raycaster,ShaderMaterial} from 'three'`)
const m=measure(build),rig=await physics(),hotel='H+2',f=frame(hotel)
const field=groups[hotel]
const shots={
  linen:field.linen,
  arrivalGap:[18.9,1.58,8.05,18.9,1.58,4.94,0,{power:1,drain:1}],
  threshold:[11.48,1.58,8.05,18.9,1.34,8.05],
  exitDoor:[17.52,1.58,7.773,11.2,1.47,8.05],
  sealed:[24.96,1.58,8.16,26.58,.71,8.05],
  watermark:[23.474,1.58,7.874,26.472,1.093,7.98],
  damask:[18.625,1.58,5.899,18.585,1.084,5.145,0,{},2.61],
  fit:[19.948,.929,5.995,19.557,.731,5.189,0,{},2.06],
  pull:[19.803,1.58,5.89,19.557,1.063,5.159,0,{},2.85],
  shelvesBack:[14.548,1.58,1.186,14.658,1.48,1.857],
  rackTag:[23.535,1.58,3.97,23.176,1.916,2.591,0,{},2.55],
  upper:[15.644,1.58,3.35,15.399,1.576,2.389,0,{},2.82],
  returnHem:[18.625,1.58,12.461,17.995,1.207,11.745,0,{},2.87],
  seep:[25.804,.929,7.885,26.447,.45,8.17],
  coil:[19.548,.929,7.39,19.46,.077,5.202,0,{},3.8],
  spool:[20.585,.929,7.213,19.461,.044,5.19,0,{},3.8],
  drip:[19.273,.929,6.831,19.248,.015,5.638,0,{},3.1],
  count:[18.874,1.58,10.405,18.984,.957,11.078,0,{},2.46],
  cloth:[14.693,1.58,10.405,14.504,.94,10.897],
  hang:[14.455,.929,10.251,14.361,.909,10.742],
  chips:[15.799,1.58,3.199,15.829,1.409,2.58],
  caster:[19.548,.929,5.962,19.392,.115,5.179],
  snare:[19.189,.929,5.671,19.39,.077,5.182],
  knot:[19.982,.929,5.73,19.388,.096,5.182],
  twoTrails:[18.91,1.58,7.01,19.15,.45,5.05],
  loaded:[19.044,1.58,6.392,18.88,.739,4.927],
  binding:[18.694,1.58,5.75,18.659,1.002,5.013],
  pile:[18.57,.929,5.68,18.68,.489,5.03],
  break:[20.03,1.58,6.322,18.917,.944,5.051],
  grip:[20.007,1.58,5.015,19.483,1.026,5.086],
  topTray:[19.966,1.58,4.945,18.743,1.012,4.927],
  logo:[18.937,.929,3.717,18.918,.669,4.829],
  queue:[23.474,1.58,5.93,18.253,.954,4.955],
  crates:[15.231,1.58,6.462,16.363,.947,4.908],
  shelves:[18.412,1.58,3.816,14.737,1.09,2.124],
  rack:[14.77,1.58,3.75,14.716,1.137,2.198],
  mid:[15.606,.929,3.136,15.386,.974,2.187],
  edge:[13.22,1.58,3.255,12.554,1.264,2.653],
  foot:[23.14,.929,3.202,23.444,.463,2.354],
  stack:[23.111,1.58,12.81,23.588,1.44,13.963],
  apron:[21.214,1.58,12.971,21.991,1.268,13.807],
  tables:[19.413,1.58,8.384,18.9,1.021,11.34],
  blanket:[18.406,1.58,10.287,17.989,1.082,11.346],
  counter:[18.9,1.58,10.243,18.924,1.021,11.143],
  rightTable:[23.284,1.58,10.22,22.732,1.089,11.29],
  returnTable:[14.456,1.58,12.301,14.526,1.129,11.387],
  low:[18.82,.929,10.34,18.84,.857,11.446],
  hallway:[25.677,1.58,11.241,23.27,1.09,11.5],
  stained:[24.951,1.58,4.318,23.99,1.53,2.56],
  transom:field.transom,reversal:field.reversal,
  bridgeZoom:[...field.transom.slice(0,7),{},3.8],
  deskZoom:[...field.reversal.slice(0,6),0,{ledger:1},2.7],
  mirrorClose:[1.774,1.58,13.185,1.766,.649,15.199,0,{ledger:1,cartAt:.2}],
  mirrorWheel:[1.54,.929,14.093,1.507,.106,15.997,0,{ledger:1,cartAt:.2}]
}
let failures=[]
try{
  rig.add(hotel,m)
  for(const [name,q] of Object.entries(shots)){
    const [x,y,z]=f.world(q[0],q[6]??0,q[2])
    const p={x,y,z,yaw:0,pitch:0}
    if(!rig.support(x,y,z)||!rig.canStand(p))failures.push(name)
  }
}finally{rig.dispose()}
assert.deepEqual(failures,[])
globalThis.requestAnimationFrame=f=>queueMicrotask(f)
async function size(s){
  const a=charts(s),marks=new Map(s.parts.filter(p=>p.mat.mark).map(p=>[p.mat.mark.key,p.mat.mark]))
  const {cells,w,h,scale}=layout([...marks.values()],low)
  for(const [k,[l,t,d,b]] of cells)cells.set(k,[(l+.6)/w,1-(t+b-.6)/h,(d-1.2)/w,(b-1.2)/h])
  const geom=await pack(hotel,s,a,cells,[0,1,2].map(()=>new ShaderMaterial()),coatings.hotel)
  let bytes=0,tris=0
  geom.root.traverse(o=>{
    if(!o.isMesh)return
    const g=o.geometry
    for(const v of [g.index,...Object.values(g.attributes)])bytes+=v.array.byteLength
    tris+=g.index.count/3
  })
  geom.dispose()
  return {bytes,tris,parts:s.parts.length,marks:marks.size,print:[w,h,scale],atlas:[a.width,a.height,a.checksum],lights:s.lights.length,solids:s.solids.length}
}
const room=measure(linen)
const info={room:await size(room),hotel:await size(m),shots:{}}
console.log('supported cameras',Object.keys(shots).length,info.room,info.hotel)
const stacks=room.parts.filter(p=>p.mat.mark?.key==='linen-return')
assert.equal(stacks.length,84)
const shelves=room.parts.filter(p=>p.kind==='box').map(p=>p.matrix.clone().invert())
const vertex=new Vector3(),relative=new Vector3()
const tri=new Triangle(),mean=new Vector3(),direction=new Vector3()
let supported=0,faces=0
for(const p of stacks){
  const g=p.geometry,v=g.attributes.position
  assert.equal(g.boundingBox.min.y,0)
  const ids=g.index.array
  for(let i=0;i<ids.length;i+=3){
    tri.a.fromBufferAttribute(v,ids[i])
    tri.b.fromBufferAttribute(v,ids[i+1])
    tri.c.fromBufferAttribute(v,ids[i+2])
    mean.set(0,0,0)
    for(let j=0;j<3;j++)mean.add(relative.fromBufferAttribute(g.attributes.normal,ids[i+j]))
    assert(tri.getArea()>1e-10&&tri.getNormal(direction).dot(mean)>0,'fold inverted at a compressed corner')
    faces++
  }
  for(let i=0;i<v.count;i++){
    vertex.fromBufferAttribute(v,i).applyMatrix4(p.original)
    assert(Number.isFinite(vertex.lengthSq())&&Math.abs(relative.fromBufferAttribute(g.attributes.normal,i).length()-1)<1e-5)
    let touch=false
    for(const m of shelves){
      const q=relative.copy(vertex).applyMatrix4(m)
      if(Math.max(Math.abs(q.x),Math.abs(q.z))>.50001)continue
      if(Math.max(Math.abs(q.x),Math.abs(q.y),Math.abs(q.z))<.49999){
        assert.fail('linen intersects a solid part at '+vertex.toArray())
      }
      if(Math.abs(q.y-.5)<1e-5)touch=true
    }
    if(v.getY(i)>1e-6)continue
    assert(touch,'unsupported edge at '+vertex.toArray())
    supported++
  }
}
// The first three stitches lie on the actual folded edge. The rest of
// the label must remain in front even when the cart is seen from below.
const tag=room.parts.find(p=>p.mat.mark?.key==='linen-cotton')
const parent=stacks.find(p=>p.original.equals(tag.original))
const mesh=new Mesh(parent.geometry,new ShaderMaterial({side:DoubleSide})),ray=new Raycaster()
for(let j=0;j<tag.geometry.attributes.position.count;j++){
  vertex.fromBufferAttribute(tag.geometry.attributes.position,j)
  relative.copy(vertex).z+=.1
  ray.set(relative,direction.set(0,0,-1))
  const [hit]=ray.intersectObject(mesh,false)
  assert(hit&&(j<3?Math.abs(hit.distance-.1)<1e-6:hit.distance>.1))
}
mesh.material.dispose()
const cloth=room.parts.find(p=>p.mat.mark?.key==='linen-opened')
const table=room.parts.find(p=>p.mat.mat==='laminate'&&p.matrix.elements[12]<-4)
const inverse=table.matrix.clone().invert()
let rests=false
for(let i=0;i<cloth.geometry.attributes.position.count;i++){
  vertex.fromBufferAttribute(cloth.geometry.attributes.position,i).applyMatrix4(cloth.original).applyMatrix4(inverse)
  if(Math.abs(vertex.z)>.5)continue
  assert(vertex.y>=.49999,'washcloth crossed the laminate')
  if(vertex.y<.5001)rests=true
}
assert(rests)
const mirror=m.joints.findIndex(j=>j.key==='backwards')
assert(m.joints[mirror].reflectionOnly)
assert.deepEqual(m.joints[mirror].delta,[0,0,6.314])
assert(!m.solids.some(s=>s.joint===mirror))
const cords=[]
for(const id of [-1,0,1,'mirror']){
  const c=measure(b=>laundryCart(b,0,0,0,id))
  const rollers=c.parts.filter(p=>p.geometry?.type==='LatheGeometry'&&p.mat.mat==='rubber'&&p.matrix.elements[13]<.12)
  assert.equal(rollers.length,4)
  for(const roller of rollers){
    const e=roller.original.elements
    assert(Math.abs(Math.abs(e[12])-.491)<1e-6&&Math.abs(Math.abs(e[14])-.242)<1e-6)
    assert(Math.abs(e[id===0?4:6])>.9999)
  }
  const ropes=c.parts.filter(p=>p.geometry?.type==='TubeGeometry'&&p.mat.mat==='fabric')
  assert.equal(ropes.length,id==='mirror'?1:id===0?3:0)
  for(const p of [...rollers,...ropes]){
    const v=p.geometry.attributes.position
    let y=1
    for(let i=0;i<v.count;i++){
      vertex.fromBufferAttribute(v,i).applyMatrix4(p.original)
      y=Math.min(y,vertex.y)
      assert(vertex.y>=-1e-6,'below floor '+vertex.toArray())
    }
    assert(y<.0018,'cart hovering off the floor')
    if(ropes.includes(p))cords.push(y)
  }
}
console.log(stacks.length,'folded stacks,',faces,'faces,',supported,'supported edges, cord clearance (mm)',cords.map(y=>(y*1000).toFixed(3)))
await walkTest('H+2','hotel',{
  crossing:[[9.36,8.05],[11.2,8.05],[18.9,8.05],[25.8,8.05]],
  carts:[[11.82,6.74],[11.82,3.631],[17.83,3.631],[17.83,6.21],[20.049,6.21],[20.049,3.631],
    [25.959,3.631],[25.959,6.74]],
  tables:[[11.82,9.69],[11.82,12.596],[16.69,12.596],[16.69,9.61],[21.11,9.61],[21.11,12.596],
    [25.959,12.596],[25.959,9.69]],
  north:[[18.9,1.392],[18.9,3.631]],south:[[18.9,12.596],[18.9,14.694]]
},{},[
  ['near caster',[18.9,6.9],[18.9,4.94]],
  ['work table',[18.9,10],[18.9,11.37]],
  ['rack',[23.209,3.53],[23.209,2.09]]
])
if(!args.some(a=>['--images','--play','--profile'].includes(a)))process.exit()
info.html=statSync(file).size
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
  if(win)await page.addInitScript(low=>{
    Object.defineProperty(navigator,'platform',{get:()=> 'Win32'})
    Object.defineProperty(navigator,'deviceMemory',{get:()=>low?4:8})
  },low)
  const faults=errors(page)
  await page.goto(local(file)+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA,null,{timeout:35000})
  await page.evaluate(installMeter)
  for(const [name,q] of Object.entries(shots)){
    if(sel.length&&!sel.includes(name))continue
    if(!args.includes('--images'))continue
    const a=await page.evaluate(async q=>{
      const a=poolQA
      await a.place('H+2',q.slice(0,6),q[7]||{},5,q[1]-(q[6]||0))
      await a.wait()
      if(q[8])await a.step(q[8]>=3.8&&q[6]>0?167:93,{crouch:q[1]<1,zoom:q[8]})
      const s=a.draw('clean')
      return {calls:s.gpu.calls,tris:s.gpu.triangles,pass:s.passCount,room:s.room,ev:inspectLight()}
    },q)
    info.shots[name]={...a,q}
    assert(!a.ev.hot,name+' sensor peak '+a.ev.peak)
    console.log(name,a.room,a.calls,a.tris,a.pass,a.ev.peak)
    for(const mode of args.includes('--one')?['clean']:['clean','dv','clay']){
      const dest=out+'/'+name+'-'+mode+'.png'
      const png=await page.evaluate(mode=>{
        poolQA.draw(mode)
        return mode==='dv'?null:poolQA.image()
      },mode)
      if(png)writeFileSync(dest,Buffer.from(png.split(',')[1],'base64'))
      else await page.screenshot({path:dest})
    }
  }
  if(args.includes('--play')){
    info.walk=await page.evaluate(async([entry,bridge,desk])=>{
      const a=poolQA,observed=[]
      const boot=async(q,flags={})=>{
        await a.place('H+2',q.slice(0,6),flags,5,q[1]-(q[6]||0))
        await a.wait()
      }
      await boot(entry,{power:1,drain:1,tracks:1})
      const stopped=await a.step(98,{forward:1})
      await boot([18.9,1.58,8.05,11.2,1.48,8.05])
      const crossed=await a.step(202,{forward:1})
      for(const q of [bridge,desk]){
        await boot(q,q===desk?{ledger:1}:{})
        const zoom=q===desk?1.43:3.8
        await a.step(168,{zoom})
        const moving=a.draw('clean')
        await a.load(a.save())
        await a.step(214)
        const end=a.draw('dv')
        await a.step(16,{dx:Math.PI/16})
        const turned=a.draw('clean')
        observed.push({room:moving.room,visible:moving.passCount,seen:!!moving.flags.cartNote,
          progress:[moving.motion.backwards,end.motion.backwards,turned.motion.backwards],hidden:turned.passCount})
      }
      return {block:stopped.local,cross:crossed.local,room:crossed.room,observed}
    },[shots.arrivalGap,field.transom,field.reversal])
    const {block,cross,room,observed}=info.walk
    console.log(JSON.stringify(info.walk))
    assert(Math.abs(block.z-5.62)<.025&&cross.x<11.2&&room==='front')
    for(const {visible,seen,progress:[moving,stopped,gone],hidden} of observed){
      assert(visible===1&&seen&&moving>0&&moving<1&&stopped===1&&gone===0&&hidden===0)
    }
  }
  if(args.includes('--profile')){
    info.profile={}
    for(const name of ['linen','mid','reversal','transom']){
      await page.evaluate(async q=>{
        const a=poolQA
        await a.place('H+2',q.slice(0,6),q[7]||{},5,q[1]-(q[6]||0))
        await a.wait();a.draw('dv');a.play();a.resetTiming()
      },shots[name])
      await page.waitForFunction(()=>poolQA.state().samplesMs.length>=49,null,{timeout:25000})
      const data=await page.evaluate(()=>{
        poolQA.pause()
        const s=poolQA.state()
        return {samples:s.samplesMs.slice(5),programs:s.programs,buffers:s.buffers,passes:s.passCount,
          calls:s.gpu.calls,tris:s.gpu.triangles,lost:s.lost,recoveries:s.recoveries}
      })
      const ms=data.samples.sort((a,b)=>a-b)
      assert(!data.lost&&!data.recoveries)
      delete data.samples
      data.p50=+ms[Math.floor(ms.length*.5)].toFixed(1)
      data.p95=+ms[Math.floor(ms.length*.95)].toFixed(1)
      data.n=ms.length
      info.profile[name]=data
      console.log(name,'p50',data.p50,'p95',data.p95,'calls',data.calls,'tris',data.tris)
    }
  }
  assert.deepEqual(faults,[])
}finally{
  writeFileSync(out+'/results.json',JSON.stringify(info,null,2))
  await browser.close()
}
