// Repeatable inspection of the ramps, service lines and electrical bays.
// Run alongside plant-test.mjs for C → switch → archive → J sweeps.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {modules} from '../import.mjs'
import {launch,local,errors} from '../browser.mjs'
import {groups} from '../cameras.mjs'

const {measure,physics,frame,roomAt,plant}=await modules(`
  export {measure} from './src/v7/shared/survey'
  export {physics} from './src/v7/shared/physics'
  export {frame,roomAt} from './src/v7/shared/world'
  export {build as plant} from './src/v7/main/plant'`)
const id='B−2',level=frame(id),s=measure(plant)
const lit=(...p)=>[...p,0,{power:1}]
const shots={
  ...groups[id],
  service:lit(12.133,1.583,-2.422,12.374,1.57,-3.841),
  tag32:lit(14.558,1.568,-3.131,14.797,1.544,-3.839),
  serviceDim:[12.133,1.583,-2.422,12.374,1.57,-3.841],
  sightGauge:lit(11.985,1.618,-2.944,11.87,1.836,-3.841),
  yoke:lit(15.722,1.51,-2.961,15.541,1.613,-4.1),
  branch:lit(21.162,1.54,2.376,21.648,1.09,4.561),
  draining:lit(12.58,1.53,3.015,13.148,.36,4.302),
  join:lit(18.3,1.634,-2.687,20.92,1.724,-4.205),
  lowPipe:lit(9.522,1.583,2.61,6.04,1.1,4.439),
  stalls:lit(-18.35,1.54,7.787,-15.68,.65,13.801),
  stop:lit(-10.54,1.47,12.129,-10.237,.195,13.879),
  scars:lit(-5.614,1.602,6.75,-7.12,.771,8.1),
  wall:lit(-19.872,1.57,3.851,-25.591,1.847,5.433),
  safe:[-1.91,1.569,6.212,-.396,1.311,10.458],
  deep:lit(22.767,1.63,11.434,3.619,1.382,11.19),
  turn:lit(-8.951,1.61,11.071,8.418,1.225,11.256),
  rampSide:lit(10.097,1.607,9.789,13.22,1.256,6.413),
  rise:lit(-8.679,1.622,-9.997,-8.009,1.176,-12.119),
  pull:[-8.763,1.588,-10.819,-8.683,1.412,-11.881],
  patch:lit(23.035,1.654,-10.598,25.554,1.365,-10.692),
}
const marked=prefix=>s.parts.filter(p=>p.mat.mark?.key.startsWith('B1:'+prefix))
// The labelling sleeves follow the 24 faces of the original main. Check
// that no vertex or midpoint dives back below the coated pipe silhouette.
const runs=s.parts.filter(p=>p.mat.axialStep&&p.seg===24)
const seals=s.parts.filter(p=>p.kind==='cyl'&&p.seg===32&&Math.abs(Math.abs(p.matrix.elements[4])-.0124)<1e-6)
assert.equal(runs.length,30)
assert.equal(seals.length,24)
const byX=(a,b)=>a[12]-b[12]
const line=(array,y,z)=>array.map(p=>p.matrix.elements).filter(m=>Math.abs(m[13]-y)+Math.abs(m[14]-z)<1e-6).sort(byX)
for(const y of [.77,1.73,2.69])for(const z of [-4.21,4.91]){
  const pipe=line(runs,y,z),gaskets=line(seals,y,z)
  assert.equal(pipe.length,5)
  assert.equal(gaskets.length,4)
  let end=.113
  for(let i=0;i<5;i++){
    const m=pipe[i],h=Math.abs(m[4])/2
    assert(Math.abs(m[12]-h-end)<1e-6)
    assert(Math.abs(Math.hypot(m[0],m[1],m[2])-.48)<1e-6)
    end=m[12]+h
    if(!gaskets[i])break
    const seam=gaskets[i]
    assert(Math.abs(end+.0059-seam[12])<1e-6)
    assert(seam[12]-.5*Math.abs(seam[4])<end-.00025)
    end=seam[12]+.0059
  }
  assert(Math.abs(end-25.647)<1e-6)
}
const flow=marked('flow')
assert.equal(flow.length,18)
for(const p of flow){
  const y=.77+.96*Number(p.mat.mark.key.slice(-1))
  const z=.35+Math.sign(p.matrix.elements[14]-.35)*4.56
  const pos=p.geometry.getAttribute('position')
  const body=runs.find(q=>{
    const m=q.matrix.elements
    return Math.abs(y-m[13])<.01&&Math.abs(z-m[14])<.01&&
      Math.abs(m[12]-p.matrix.elements[12])+.1755<Math.abs(m[4])*.5
  })
  assert.equal(body?.seg,24)
  for(let j=0;j<pos.count;j++){
    const r=Math.hypot(pos.getY(j),pos.getZ(j))
    assert(Math.abs(r-.2414)<.00001)
    if(j<2)continue
    const m=Math.hypot(pos.getY(j)+pos.getY(j-2),pos.getZ(j)+pos.getZ(j-2))*.5
    const gap=m-.24*Math.cos(Math.PI/body.seg)
    assert(gap>.001&&gap<.002,'Off-surface label')
  }
}
assert.equal(marked('valve ID').length,6)
assert.equal(marked('psi').length,6)
const strip=marked('tyre:')
assert.equal(strip.length,14)
let narrow=0
const obstacles=s.solids.filter(q=>q.id.startsWith('pier:')||['cone','wheel-stop','roller:guard'].includes(q.id))
let clearance=Infinity
for(const p of strip){
  const {position:v,normal:n}=p.geometry.attributes
  const width=j=>Math.hypot(v.getX(j)-v.getX(j+1),v.getZ(j)-v.getZ(j+1))
  const trolley=width(0)<.1
  if(trolley)narrow++
  for(let j=0;j<v.count;j++){
    assert(n.getY(j)>.9999&&Math.abs(v.getY(j)-(trolley?.004:.0032))<.00001,'Inverted or suspended track')
    if(!(j%2))assert((trolley?[.074]:[.204,.296]).some(m=>Math.abs(width(j)-m)<.00001),'Incorrect swept width')
    if(j<2||j%2)continue
    for(const q of obstacles){
      // Conservative enclosure of the swept pair of edges, including
      // intermediate segments, not just the two tyre centre lines.
      const vertices=[j,j+1,j-2,j-1]
      const xs=vertices.map(i=>v.getX(i)-q.x),zs=vertices.map(i=>v.getZ(i)-q.z)
      const dx=Math.max(Math.min(...xs),-Math.max(...xs))-q.w*.5
      const dz=Math.max(Math.min(...zs),-Math.max(...zs))-q.d*.5
      clearance=Math.min(clearance,Math.max(dx,dz))
    }
  }
}
assert(clearance>.04,'Tyre stroke touches an obstacle, '+clearance)
assert.equal(narrow,2,'Two trolley tyres and twelve road tyres')
// The painted VCT seam overlays have been replaced with shader joints.
// Check the actual setting-out beneath the worn and replaced tiles.
assert.equal(marked('VCT').length,0)
const replaced=s.parts.filter(p=>p.kind==='box'&&p.mat.mat==='vinyl'&&Math.abs(p.matrix.elements[13]-.0007)<1.e-6)
assert.equal(replaced.length,24)
const squares=new Set()
for(const part of replaced){
  const m=part.matrix.elements
  const x=(m[12]-Math.sign(m[12])*12.9)/.3048-.5,z=(m[14]+10.85)/.3048-.5
  assert(Math.abs(x-Math.round(x))<1e-5&&Math.abs(z-Math.round(z))<1e-5,'Off-pitch vinyl tile')
  assert(Math.abs(m[0]-.3032)<1e-6&&Math.abs(m[10]-.3032)<1e-6&&Math.abs(m[5]-.0014)<1e-6)
  squares.add([Math.sign(m[12]),Math.round(x),Math.round(z)].join('/'))
}
assert.equal(squares.size,24)
console.log('B−2 • 30 pipes, 24 compressed gaskets, 18 wrapped markers, 6 gauges • tyre sweep gap ≥ '+Math.floor(clearance*1000)+' mm')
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

if(process.argv.includes('--images'))await inspect()
async function inspect(){
  const low=process.argv.includes('--low')
  const folder='checks/v7/'+(process.argv.find(v=>/^--tag=[a-z0-9_\-]+$/i.test(v))?.slice(6)||'maintenance')+(low?'-low':'')
  mkdirSync(folder,{recursive:true})
  const browser=await launch()
  try{
    const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
    const failures=errors(page)
    await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
    await page.waitForFunction(()=>window.poolQA,null,{timeout:30000})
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
    // Real first-person strafing past the shut-off, its card and adjacent
    // sleeve. Sample rAF cadence separately from still-image readback.
    const moving=await page.evaluate(async id=>{
      const api=window.poolQA
      await api.place(id,[10.609,1.58,-2.438,10.609,1.561,-4.177],{power:1,l0C:1})
      await api.wait()
      const start=api.draw('clean'),frames=[],limits=[]
      let maxTri=0,maxDraw=0
      for(let i=0;i<132;i++){
        frames.push(await new Promise(r=>requestAnimationFrame(r)))
        const state=await api.step(1,{right:1},true)
        if(state.lost||state.room!=='pipe'||state.passCount||state.programs!==start.programs)
          throw Error('Unexpected program, pass or crossing at '+i+' · '+JSON.stringify([state.room,state.passCount,start.programs,state.programs]))
        if(Math.abs(state.local.z+2.438)>.001||Math.abs(state.local.y)>.001)
          throw Error('Lateral movement blocked at '+i)
        maxTri=Math.max(maxTri,state.gpu.triangles)
        maxDraw=Math.max(maxDraw,state.gpu.calls)
        if(i%12===3)limits.push(state.local.x)
      }
      const dt=frames.slice(11).map((v,i)=>v-frames[i+10]).sort((a,b)=>a-b)
      return {p50:dt[Math.floor(dt.length*.5)],p95:dt[Math.floor(dt.length*.95)],samples:dt.length,
        metres:api.state().local.x-start.local.x,maxTri,maxDraw,limits}
    },id)
    assert(moving.metres>5.7&&moving.metres<5.8)
    assert.deepEqual(failures,[])
    console.log('132 frames, sideways • '+moving.metres.toFixed(2)+' m • p95 '+moving.p95.toFixed(2)+' ms')
    writeFileSync(folder+'/lateral.json',JSON.stringify(moving,null,2))
    assert(report.length,'No requested B−2 tripods found')
    console.table(report.map(({name,calls,triangles,room})=>({name,calls,triangles,room})))
    console.log(report[0].layer)
    writeFileSync(folder+'/measure.json',JSON.stringify(report,null,2))
  }finally{await browser.close()}
}
