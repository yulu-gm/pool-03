import {sampleDepth} from './read-depth.mjs'
// Survey the physical cuts first. --play samples the actual opaque depth
// attachment in the production package. No water shader override, UV atlas
// snapshot, or artist-picked pixel is used to decide the height of a bed.
import {launch,local,errors} from '../browser.mjs'
import {modules} from '../import.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {groups} from '../cameras.mjs'
import {installMeter} from './linear.mjs'

const {T,measure,physics,build,moon,liquidId,refractionMesh,frame,opticalBeds,drawdown}=await modules(`
  export * as T from 'three'
  export {measure} from './src/v7/shared/survey'
  export {physics} from './src/v7/shared/physics'
  export {frame} from './src/v7/shared/world'
  export * from './src/v7/main/pools'
  export * from './src/v7/main/pools/optics'
  export {build as moon} from './src/v7/main/moon'
`)
const args=process.argv.slice(2),low=args.includes('--low'),win=args.includes('--win')
const survey=args.includes('--survey')
const path='checks/v7/refraction'+(low?'-low':win?'-win':'')
const delta=Array(5).fill(0),cuts=Array(5).fill(0),counts=Array(5).fill(0)
const profile={delta,cuts,counts}
let total=0,dry=0,dryVertices=0,gateParts=0,gateDry=0,gateWet=0
const cube=new T.BoxGeometry(),flat=new T.PlaneGeometry(),pt=new T.Vector3()
const zones={'P−1':measure(build),'00':measure(moon)}
for(const [zone,s] of Object.entries(zones)){
  for(const p of s.parts){
    const id=liquidId(p,zone)
    if(['water','sky'].includes(p.mat.mat))assert(!id)
    const e=p.matrix.elements
    if(zone==='P−1'&&e[12]<-6&&Math.abs(e[13]+2.253)<.001&&e[0]>25){dry++;assert(!id)}
    if(!id)continue
    counts[id-1]++
    const original=p.geometry??(p.kind==='box'?cube:p.kind==='print'?flat:p.kind==='cyl'?new T.CylinderGeometry(.5,.5,1,p.seg):new T.SphereGeometry(.5,p.seg,Math.max(5,p.seg>>1)))
    const geom=refractionMesh(p,original,id),vert=geom.attributes.position,ix=geom.index
    const tri=g=>(g.index?.count??g.attributes.position.count)/3
    delta[id-1]+=tri(geom)-tri(original)
    if(id===2){
      // A single 720 mm portal wall serves the wet well and the dry lanes.
      // On a full sump, an unpinned dry edge can lift almost two metres.
      const west=opticalBeds[1].l
      const across=e[12]-(Math.abs(e[0])+Math.abs(e[4])+Math.abs(e[8]))*.5<west-.00001
      if(across){
        assert.notEqual(geom,original,'Rim metadata leaked into a shared template')
        assert.equal(p.moving,-1,'The seal moves with the blade, not with the water')
        gateParts++
        for(let j=0;j<vert.count;j++){
          const {x,y}=pt.fromBufferAttribute(vert,j).applyMatrix4(p.original??p.matrix)
          if(y>=opticalBeds[1].level)continue
          const dry=x<=west+.00001
          assert.equal(!!geom.userData.dryRim?.[j],dry,'Incorrect side of 02 gate')
          if(dry)gateDry++
          else gateWet++
        }
      }
    }else if(geom.userData.dryRim){
      assert.equal(id,3)
      const w=opticalBeds[id-1]
      for(let j=0;j<vert.count;j++){
        const {x,z}=pt.fromBufferAttribute(vert,j).applyMatrix4(p.matrix)
        const clear=Math.min(x-w.l,w.r-x,z-w.t,w.b-z)
        assert(geom.userData.dryRim[j]?clear<-.035:clear>.017,'Loose shallow sill edge')
        dryVertices+=geom.userData.dryRim[j]
      }
    }
    const level=opticalBeds[id-1].level
    for(const h of id===2?[level,level-drawdown]:[level]){
      const pos=new Float32Array(vert.count)
      for(let v=0;v<vert.count;v++){
        pos[v]=pt.fromBufferAttribute(vert,v).applyMatrix4(p.original??p.matrix).y-h
      }
      if(Math.max(...pos)>.00002&&Math.min(...pos)<-.00002)cuts[id-1]++
      for(let i=0;i<(ix?.count??vert.count);i+=3){
        const a=pos[ix?ix.getX(i):i],b=pos[ix?ix.getX(i+1):i+1],c=pos[ix?ix.getX(i+2):i+2]
        assert(Number.isFinite(a+b+c),'Invalid vertex')
        assert(Math.max(a,b,c)<.00002||Math.min(a,b,c)>-.00002,'A triangle crosses still water in tank '+id+' '+p.kind+' '+p.mat.mat+' '+[a,b,c])
        total++
      }
    }
  }
}
assert.equal(dry,1)
assert(dryVertices>150)
assert(gateParts>=2&&gateDry>100&&gateWet>100)
assert(!flat.userData.dryRim&&!cube.userData.dryRim)
profile.gate={gateParts,gateDry,gateWet}
const shallow=zones['P−1'].walks.filter(s=>s.id==='column-saddle')
assert.equal(shallow.length,3)
for(const w of shallow){
  assert(Math.abs(w.y-opticalBeds[2].level-.012)<1e-5)
  assert(zones['P−1'].parts.some(p=>{
    const e=p.matrix.elements
    return p.mat.mat==='poolTile'&&Math.hypot(e[12]-w.x,e[14]-w.z,e[13]+e[5]/2-w.y)<.0001&&!liquidId(p,'P−1')
  }),'Saddle must remain bedded in a dry header')
}
assert(cuts.every(n=>n>=2))
assert(delta.slice(0,4).reduce((a,b)=>a+b)<43500&&delta[4]<11000)
profile.total=total
console.log('Stationary water lines',profile)

// Independent Snell reference. Bisect the horizontal ray intersection,
// measuring the angles on each side. The game uses a vertex Newton solve.
const eta=.7502
function apparent(air,layer,r){
  if(layer<=0||air<=0)return layer
  let lo=0,hi=r
  for(let i=0;i<60;i++){
    const a=(lo+hi)*.5,b=r-a
    if(eta*a/Math.hypot(a,air)>b/Math.hypot(b,layer))hi=a
    else lo=a
  }
  return air*(r-lo)/lo
}
function shot(id,origin,at,ground=0,flags={}){
  const [x,y,z]=origin,[u,v]=at,bed=opticalBeds[id-1],floor=id===5?'00':'P−1'
  const level=bed.level-(id===2&&flags.drain?drawdown:0)
  const d=Math.hypot(x-u,z-v),bottom=bed.bottom
  const target=level-apparent(y-level,level-bottom,d)
  return {floor,id,level,ground,flags,q:[x,y,z,u,target,v],bottom}
}
const shots={
  blue03:shot(1,[35.24,1.59,9.822],[32.27,9.75]),
  drain03:shot(1,[35.24,1.59,5.2],[31.8,5.2]),
  lane03:shot(1,[30.182,1.62,-1.22],[28.605,4.42]),
  shallow:shot(3,[-33.36,1.59,-11.33],[-31.51,-11.56]),
  full02:shot(2,[12.8,1.57,.32],[5.11,.709]),
  pumped02:shot(2,[4.1,-.515,-1.61],[1.2,-1.61],-2.105,{drain:1}),
  dry25:{floor:'P−1',id:0,level:-100,q:[-28.2,-.508,.445,-23.875,-2.105,.445],ground:-2.105,flags:{drain:1},bottom:-2.105},
  deep08:shot(4,[-10.6,1.58,-20.18],[-11.41,-32.57]),
  basin00:shot(5,[13.701,1.58,1.42],[10.906,.572]),
}
// Real dry-lane views. The first two are on the northern flight before
// draining. The last looks just 50 mm above the bed after opening 02.
const faces={
  west:[-21.56,-1.694,-5*2.105/13,-1.21,-2.31,0],
  cheek:[-21.56,-1.694,-5*2.105/13,-1.14,2.06,0],
  toe:[-21.56,1.719,-2.105,-2.055,-2.31,1]
}
const rig=await physics()
try{
  for(const [key,{floor,q,ground,flags}] of Object.entries(shots)){
    const f=frame(floor)
    const [x,y,z]=f.world(q[0],ground,q[2])
    rig.add(floor,zones[floor])
    rig.sync(flags)
    assert(rig.canStand({x,y,z,yaw:0,pitch:0}),key+' is blocked')
    rig.remove(floor)
  }
}finally{rig.dispose()}
if(!args.some(a=>a==='--play'||a==='--images'))process.exit(0)

function errorAt(d,shot){
  const inv=new T.Matrix4().fromArray(d.projection).invert()
  const {q,floor,level,bottom}=shot
  const f=frame(floor),camera=new T.Vector3(...f.world(...q.slice(0,3)))
  const results=d.values.map((z,i)=>{
    const p=new T.Vector3(((i%7)-2.5)*2/d.w,(Math.floor(i/7)-2.5)*2/d.h,z*2-1).applyMatrix4(inv)
    const ray=p.clone().sub(camera).normalize()
    const y=p.y-f.oy
    // Reconstruct the physical ray *through this particular pixel* and
    // check the physical bottom, including slightly off-centre samples.
    const cos=-ray.y,ct=Math.sqrt(1-eta*eta*(1-cos*cos))
    const predicted=level<bottom?bottom:level-(level-bottom)*eta*cos/ct
    // Resolve may select one of the covered subpixel positions. Report
    // both the physical residual and the actual projected distance.
    const test=p.clone();test.y=predicted+f.oy
    const matrix=new T.Matrix4().fromArray(d.projection)
    test.applyMatrix4(matrix);p.applyMatrix4(matrix)
    return {error:1000*(y-predicted),shift:1000*(y-bottom),pixels:.5*Math.hypot((test.x-p.x)*d.w,(test.y-p.y)*d.h)}
  })
  const stat=(key,q)=>+results.map(r=>r[key]).sort((a,b)=>a-b)[Math.floor(48*q)].toFixed(3)
  return {error:stat('error',.5),lift:stat('shift',.5),maxPx:stat('pixels',1),min:stat('error',0),max:stat('error',1)}
}
mkdirSync(path,{recursive:true})
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
  if(win)await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=> 'Win32'}))
  const failed=errors(page)
  await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA)
  await page.evaluate(installMeter)
  const measured={},photos={}
  async function snap(name,mode){
    if(!args.includes('--images'))return
    const bytes=await page.evaluate(mode=>{
      poolQA.draw(mode)
      return mode==='dv'?null:poolQA.image().split(',')[1]
    },mode)
    const file=path+'/'+name+'-'+mode+'.png'
    if(bytes)writeFileSync(file,Buffer.from(bytes,'base64'))
    else await page.screenshot({path:file})
  }
  for(const [name,data] of Object.entries(shots)){
    const sample=await page.evaluate(async({floor,q,flags,ground})=>{
      const a=poolQA
      await a.place(floor,q,flags,5,q[1]-ground)
      await a.wait()
      const r=a.draw('clean')
      return {local:r.local,area:r.returnArea,plane:r.lastPlane,room:r.room}
    },data)
    const result=errorAt(await page.evaluate(sampleDepth),data)
    measured[name]={...result,...sample}
    console.log(name,sample.room,result)
    for(const mode of ['clean','dv','clay'])await snap(name,mode)
  }
  const gate={}
  for(const [name,[x,z,y,v,w,drain]] of Object.entries(faces)){
    const pane=-6.08,q=[x,1.58+y,z,pane,v,w]
    const s=await page.evaluate(async({q,drain})=>{
      await poolQA.place('P−1',q,{drain})
      await poolQA.step(108,{zoom:3.8})
      return poolQA.draw('clean').local
    },{q,drain})
    const d=await page.evaluate(sampleDepth)
    const inverse=new T.Matrix4().fromArray(d.projection).invert(),f=frame('P−1')
    const errors=d.values.map((z,i)=>{
      const p=new T.Vector3(((i%7)-2.5)*2/d.w,(Math.floor(i/7)-2.5)*2/d.h,z*2-1).applyMatrix4(inverse)
      return Math.abs(f.local(p.x,p.y,p.z)[0]-pane)
    })
    gate[name]={ground:s.y,depthError:Math.max(...errors),missing:d.values.filter(k=>k===1).length}
    console.log(name,'25 m / 02',gate[name])
    for(const mode of ['clean','dv','clay'])await snap('gate-'+name,mode)
    if(!survey){
      assert(Math.abs(s.y-y)<.001,'Not on dry floor at '+name)
      assert.equal(gate[name].missing,0,'World visible through 02 gate '+name)
      assert(gate[name].depthError<.008,'Dry side of 02 wall moved at '+name)
    }
  }
  for(const [zone,collection] of Object.entries(groups)){
    for(const [name,q] of Object.entries(collection))if(['waterline03','lip03','sunlight','well','drained','lane','columns','abyss','dive','moon','water','offshore','spill'].includes(name)){
      photos[name]=await page.evaluate(async({zone,q})=>{
        const a=poolQA
        await a.place(zone,q.slice(0,6),q[7]||{},5,q[1]-(q[6]||0))
        await a.wait()
        const s=a.draw('clean'),d=inspectLight()
        const {triangles,calls}=s.gpu,layer=s.stats.find(o=>o.id===zone)
        return {layer,triangles,calls,plane:s.lastPlane,area:s.returnArea,peak:d.peak,hot:d.hot,programs:s.programs}
      },{zone,q})
      for(const mode of ['clean','dv','clay'])await snap(name,mode)
    }
  }
  assert.equal(failed.length,0)
  writeFileSync(path+'/data.json',JSON.stringify({profile,measured,gate,photos},null,2))
  if(!survey){
    for(const [name,d] of Object.entries(measured)){
      // The drain grate sits 4–5 mm above the tiled bed.
      const tolerance=name==='deep08'?35:name==='dry25'?4:7
      assert(d.maxPx<(name==='drain03'?1.3:.975),name+' apparent position error in pixels '+d.maxPx)
      assert(Math.abs(d.error)<=tolerance,name+' apparent height (mm) '+d.error)
    }
    for(const [name,p] of Object.entries(photos))assert(p.hot===0,name+' unbounded linear input')
    assert.equal(photos.lane.plane,'')
    assert(photos.sunlight.area<.78&&photos.waterline03.area<.8)
    assert(photos.sunlight.triangles<(low?400000:330000))
  }
}finally{await browser.close()}
