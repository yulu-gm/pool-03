// Fixed first-person viewpoints in B−2. Compare from the same light
// settings, then move under the sprinkler lines and out through J.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {modules} from '../import.mjs'
import {launch,local,errors} from '../browser.mjs'
import {Vector3} from 'three'
import {installMeter} from './linear.mjs'
import {groups} from '../cameras.mjs'

const {measure,physics,frame,roomAt,plant,wetSystem,rampLightFeed,rampDuct}=await modules(`
  export {wetSystem,rampLightFeed,rampDuct} from './src/v7/main/plant/overhead'
  export {measure} from './src/v7/shared/survey'
  export {physics} from './src/v7/shared/physics'
  export {frame,roomAt} from './src/v7/shared/world'
  export {build as plant} from './src/v7/main/plant'`)
const id='B−2',level=frame(id),s=measure(plant)
const lit=(...p)=>[...p,0,{power:1}]
const shots={
  bay:groups[id].bay,cars:groups[id].cars,ramp:groups[id].ramp,
  frost:[-3.958,1.63,4.73,-14.211,1.13,7.495],
  corner:lit(-5.784,1.454,6.991,-7.174,.925,8.086),
  bumper:lit(-6.262,1.121,7.379,-6.766,.538,7.829),
  legend:lit(-6.178,1.599,8.121,-7.11,1.832,8.123),
  shelf:lit(-5.144,1.58,3.903,-10.16,2.371,5.622),
  circuit:lit(-8.203,1.604,4.673,-9.521,3.316,4.441),
  hang:lit(-10.242,1.62,4.941,-9.286,2.984,5.653),
  high:lit(-13.221,1.605,-1.117,-18.166,2.811,4.42),
  feed:lit(-23.457,1.577,-.36,-25.546,2.843,-2.196),
  grill:lit(-20.287,1.602,6.045,-25.642,2.063,5.811),
  clearance:lit(3.673,1.616,10.854,7.136,2.715,7.64),
  clamp:lit(9.27,1.588,10.234,8.467,2.887,9.216),
  curbs:lit(10.284,1.623,8.808,9.521,1.116,7.903),
  through:lit(2.915,1.601,10.316,12.685,1.877,15.248),
  stalls:lit(-18.35,1.54,7.787,-15.68,.65,13.801),
  inset:lit(-9.89,.914,13.31,-9.786,.113,13.92),
  control:[-1.389,1.58,8.519,-.255,1.338,8.386],
  controlUp:lit(-1.389,1.58,8.519,-.255,1.338,8.386),
  shutter:[-4.397,1.601,11.128,-.106,1.497,11.204],
  shutterUp:lit(-4.397,1.601,11.128,-.106,1.497,11.204),
  stop:lit(-10.54,1.47,12.129,-10.237,.195,13.879),
  scars:lit(-5.614,1.602,6.75,-7.12,.771,8.1),
  wall:lit(-19.872,1.57,3.851,-25.591,1.847,5.433),
  safe:[-1.91,1.569,6.212,-.396,1.311,10.458],
  deep:lit(22.767,1.63,11.434,3.619,1.382,11.19),
  turn:lit(-8.951,1.61,11.071,8.418,1.225,11.256),
  rampSide:lit(10.097,1.607,9.789,13.22,1.256,6.413),
  back:lit(-1.08,1.59,11.315,-12.608,1.411,10.641),
  stopline:lit(-4.382,1.577,8.697,-8.982,1.147,12.938),
}

// Validate the actual transformed bounds, before any camera tests. The air
// trunks previously passed through four concrete beams on each side.
const bounds=p=>{
  const m=p.matrix.elements
  return {o:m.slice(12,15),r:[0,1,2].map(i=>(Math.abs(m[i])+Math.abs(m[i+4])+Math.abs(m[i+8]))*.5)}
}
const beams=s.parts.filter(p=>p.kind==='box'&&p.mat.mat==='concrete').map(bounds).filter(({o,r})=>
  Math.abs(o[1]-3.217)<.001&&r[2]>5&&r[0]<.25)
assert.equal(beams.length,8)
const service=measure(k=>{
  wetSystem(k);rampLightFeed(k)
  rampDuct(k,6.05,1);rampDuct(k,16.3,-1)
})
const built=new Set(s.parts.map(p=>p.matrix.elements.join('/')))
const sleeve=s.solids.find(v=>v.id==='roller:case')
const airs=service.parts.map(bounds).filter(({o,r})=>r[0]>12&&r[2]>.2)
assert.equal(airs.length,2)
let minHead=10,axles=0,ductMargin=10
for(const p of service.parts){
  assert(built.has(p.matrix.elements.join('/')),'Detached service module')
  const {o,r}=bounds(p)
  minHead=Math.min(minHead,o[1]-r[1])
  assert(o[1]+r[1]<=3.40001,'Crosses the slab')
  assert(Math.abs(o[0]-sleeve.x)>=sleeve.w*.5+r[0]||Math.abs(o[2]-sleeve.z)>=sleeve.d*.5+r[2],'Intersects shutter travel')
  for(const q of beams)if([0,2].every(i=>Math.abs(o[i]-q.o[i])<r[i]+q.r[i]-.0001)){
    const gap=q.o[1]-q.r[1]-o[1]-r[1]
    assert(gap>-.0001,'Through beam at '+o)
    if(r[0]>12&&r[2]>.2){
      axles++
      ductMargin=Math.min(ductMargin,gap)
    }
  }
}
assert.equal(axles,8);assert(ductMargin>.03&&minHead>2.46)
const columns=s.solids.filter(q=>q.id.startsWith('pier:'))
assert.equal(columns.length,24)
let wraps=0,faces=0
for(const p of s.parts){
  if(p.kind!=='mesh')continue
  const key=p.mat.mark?.key||''
  if(!key.startsWith('B1:rubber:')&&!key.startsWith('B1:tape:'))continue
  if(key.startsWith('B1:rubber:'))wraps++
  const {o}=bounds(p),b=columns.find(c=>Math.hypot(c.x-o[0],c.z-o[2])<.58)
  assert(b,'No post under protection strip')
  const {position,normal}=p.geometry.attributes,ix=p.geometry.index
  for(let i=0;i<position.count;i++){
    const v=new Vector3().fromBufferAttribute(position,i).applyMatrix4(p.original)
    assert(Math.abs(b.x-v.x)<b.w*.5&&Math.abs(b.z-v.z)<b.d*.5,'Corner outside collider')
  }
  for(let i=0;i<ix.count;i+=3){
    const [A,B,C]=[0,1,2].map(k=>new Vector3().fromBufferAttribute(position,ix.getX(i+k)))
    const n=new Vector3().fromBufferAttribute(normal,ix.getX(i))
    assert(B.sub(A).cross(C.sub(A)).normalize().dot(n)>.98,'Inverted or folded return')
    faces++
  }
}
assert.equal(wraps,96)
console.log('B−2',axles,'duct crossings,',Math.round(ductMargin*1000),'mm margin, headroom',minHead.toFixed(3),'m,',faces,'protected corner faces')

const rig=await physics()
try{
  rig.add(id,s)
  for(const [name,q] of Object.entries(shots)){
    const [x,,z,,,,y=0,f={}]=q
    rig.sync(f)
    const pose=level.pose({x,y,z,yaw:0,pitch:0})
    assert(roomAt(id,x,z)&&rig.canStand(pose)&&rig.support(pose.x,pose.y,pose.z),'Invalid tripod '+name)
  }
}finally{rig.dispose()}
console.log(Object.keys(shots).length+' standing views')

if(process.argv.some(a=>a==='--images'||a==='--play'))await inspect()
async function inspect(){
  const low=process.argv.includes('--low'),win=process.argv.includes('--win')
  const folder='checks/v7/'+(process.argv.find(v=>/^--tag=[a-z0-9_\-]+$/i.test(v))?.slice(6)||'garage')+(low?'-low':win?'-win':'')
  mkdirSync(folder,{recursive:true})
  const browser=await launch()
  try{
    const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
    const failures=errors(page)
    if(win)await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=>'Win32'}))
    await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
    await page.waitForFunction(()=>window.poolQA,null,{timeout:30000})
    await page.evaluate(installMeter)
    // These two dark patches include the lit edge of each loaded wet main,
    // but no luminous fixture. Interpolation outside a triangle under
    // MSAA used to send a trail of white pixels down the left pipe.
    const meter=await page.evaluate(async ([id,q])=>{
      const api=window.poolQA
      await api.place(id,q.slice(0,6),q[7],5,q[1]);await api.wait()
      return ['clean','clay'].map(mode=>{
        const s=api.draw(mode)
        const m=inspectLight({left:[1,8,428,333],right:[736,8,1151,314]})
        return {mode,samples:s.samples,peak:[m.patch.left.peak,m.patch.right.peak],ev:m.ev}
      })
    },[id,shots.ramp])
    writeFileSync(folder+'/meter.json',JSON.stringify(meter,null,2))
    assert(meter.every(m=>m.peak.every(y=>y>.003&&y<.19)),'Clipped or dead pipe '+JSON.stringify(meter))
    console.log('Loading main ROI •',meter[0].samples,'samples • peaks',meter.map(m=>m.peak.join('/')).join(' · '))
    const indicators=await page.evaluate(async ([id,views])=>{
      const api=window.poolQA,rows=[]
      for(const q of views){
        await api.place(id,q.slice(0,6),q[7]||{},5,q[1]);await api.wait()
        api.draw('clean')
        const {patch}=inspectLight({amber:[559,358,575,374],green:[559,424,575,440]})
        rows.push({amber:patch.amber.mean,green:patch.green.mean})
      }
      return rows
    },[id,[shots.control,shots.controlUp]])
    console.log('Standby / powered pilot lamps',indicators)
    writeFileSync(folder+'/pilots.json',JSON.stringify(indicators,null,2))
    assert(indicators[0].amber>.06&&indicators[0].amber>indicators[0].green*8,'Ambiguous amber pilot')
    assert(indicators[1].green>.09&&indicators[1].green>indicators[1].amber*8,'Ambiguous green pilot')
    // Operate the actual first-person controller through the two states.
    // Do not preload a retail scene on the far side of the connector.
    const route=await page.evaluate(async id=>{
      const api=window.poolQA
      const set=async power=>{
        await api.place(id,[-2.33,1.58,11.2,10,1.55,11.2],{power,l0C:1})
        await api.wait()
      }
      await set(0)
      const blocked=(await api.step(81,{forward:1})).local.x
      await set(1)
      const nodes=[]
      for(const step of [1,-1])for(let i=0;i<70;i++){
        await api.step(10,{forward:step})
        const s=api.draw('clean')
        if(s.lost||Math.abs(s.local.y)>.002||Math.abs(s.local.z-11.2)>.003)
          throw Error('Off axis at '+JSON.stringify(s.local))
        nodes.push({x:s.local.x,room:s.room,tag:s.tag})
      }
      return {blocked,nodes}
    },id)
    writeFileSync(folder+'/route.json',JSON.stringify(route,null,2))
    assert(route.blocked<-.37&&route.blocked>-.54,'Shutter failed')
    assert(route.nodes.some(n=>n.room==='ramp')&&route.nodes.some(n=>n.tag==='J'),'Missing J')
    assert(route.nodes[69].x>26&&route.nodes.at(-1).x<-1.65&&route.nodes.at(-1).room==='bay')
    console.log('Shutter stop',route.blocked.toFixed(3),'m • B1 to J and back, 1,400 input frames')
    const report=[]
    for(const [name,q] of Object.entries(shots)){
      const selected=process.argv.slice(2).filter(k=>!k.startsWith('--'))
      if(selected.length&&!selected.includes(name))continue
      const stats=await page.evaluate(async ([id,q])=>{
        const s=await window.poolQA.place(id,q.slice(0,6),q[7]||{},5,q[1]-(q[6]??0))
        return {calls:s.gpu.calls,triangles:s.gpu.triangles,programs:s.programs,room:s.room,pass:s.lastPlane,layer:s.stats.find(v=>v.id===id)}
      },[id,q])
      assert.equal(stats.room,roomAt(id,q[0],q[2]))
      assert(!stats.pass)
      report.push({name,q,...stats})
      if(!process.argv.includes('--images'))continue
      for(const mode of process.argv.includes('--one')?['clean']:['clean','dv','clay']){
        const png=await page.evaluate(mode=>{
          const api=window.poolQA
          api.draw(mode)
          return mode==='dv'?null:api.image()
        },mode)
        const path=folder+'/'+name+'-'+mode+'.png'
        if(png)writeFileSync(path,Buffer.from(png.split(',')[1],'base64'))
        else await page.screenshot({path})
        assert.deepEqual(failures,[])
      }
    }
    // A player walking left to right under the loaded sprinklers.
    const moving=await page.evaluate(async id=>{
      const api=window.poolQA
      await api.place(id, [-17.58,1.58,5.021,-17.58,1.514,2.829], {power:1,l0C:1})
      await api.wait()
      const start=api.draw('clean'),frames=[],limits=[]
      let maxTri=0,maxDraw=0
      for(let i=0;i<235;i++){
        frames.push(await new Promise(r=>requestAnimationFrame(r)))
        const state=await api.step(1,{right:1},true)
        if(state.lost||state.room!=='bay'||state.passCount||state.programs!==start.programs)
          throw Error('Unexpected program, pass or crossing at '+i)
        if(Math.abs(state.local.z-5.021)>.001||Math.abs(state.local.y)>.001)
          throw Error('Lateral movement blocked at '+i)
        maxTri=Math.max(maxTri,state.gpu.triangles)
        maxDraw=Math.max(maxDraw,state.gpu.calls)
        if(i%12===3)limits.push(state.local.x)
      }
      const dt=frames.slice(11).map((v,i)=>v-frames[i+10]).sort((a,b)=>a-b)
      return {p50:dt[Math.floor(dt.length*.5)],p95:dt[Math.floor(dt.length*.95)],samples:dt.length,
        metres:api.state().local.x-start.local.x,maxTri,maxDraw,limits}
    },id)
    assert(moving.metres>10.1&&moving.metres<10.34)
    assert.deepEqual(failures,[])
    console.log('235 frames, sideways • '+moving.metres.toFixed(2)+' m • p95 '+moving.p95.toFixed(2)+' ms')
    writeFileSync(folder+'/lateral.json',JSON.stringify(moving,null,2))
    assert(report.length,'No requested B−2 tripods found')
    console.table(report.map(({name,calls,triangles,room})=>({name,calls,triangles,room})))
    console.log(report[0].layer)
    writeFileSync(folder+'/measure.json',JSON.stringify(report,null,2))
  }finally{await browser.close()}
}
