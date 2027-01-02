// Run directly to inspect the production geometry, or pass --play for the
// input and linear-light tests. --images also writes clean, clay and DV views.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {modules} from '../import.mjs'
import {launch,local,errors} from '../browser.mjs'
import {installMeter} from './linear.mjs'

const {Vector3,measure,castsMesh,build,diveLadders}=await modules(`
  export {Vector3} from 'three'
  export {measure} from './src/v7/shared/survey'
  export {castsMesh} from './src/v7/shared/charts'
  export {build,diveLadders} from './src/v7/main/pools'
`)
const {parts,walks}=measure(build),near=(a,b,t=.00001)=>Math.abs(a-b)<t
const marked=key=>parts.filter(p=>p.mat.mark?.key.startsWith(key))
const labels=new Map()
for(const {mat:{mark}} of parts){
  if(!mark)continue
  const size=mark.w+'x'+mark.h
  if(labels.has(mark.key))assert.equal(labels.get(mark.key),size,mark.key+' overwrites a different aspect ratio')
  labels.set(mark.key,size)
}
assert.equal(marked('pool:bank:1.45').length,3)
assert.equal(marked('pool:bank:2.02').length,2)

// A joint must close along BOTH cheeks, not just along the centreline.
// Count the complete openings including the low, elliptical gate into 25.
let arches=0,previous
const rows=marked('pool:intrados:')
for(const p of rows){
  assert(castsMesh(p))
  const at=u=>[-.5,.5].map(v=>new Vector3(u,0,v).applyMatrix4(p.matrix))
  if(!previous||at(-.5).some((v,i)=>v.distanceTo(previous[i])>.00001))arches++
  previous=at(.5)
}
assert.equal(arches,34)
assert.equal(parts.filter(p=>p.geometry?.type==='ShapeGeometry'&&castsMesh(p)).length,2*arches)

// Only the unrolled, horizontal bearing surfaces take the load. A drain
// print or a walkable area cannot substitute for a real step or socket.
function plan(p){
  const e=p.matrix.elements
  const extent=i=>(Math.abs(e[i])+Math.abs(e[4+i])+Math.abs(e[8+i]))/2
  return {x:e[12],y:e[13],z:e[14],w:extent(0),h:extent(1),d:extent(2)}
}
const seals=parts.filter(p=>{
  if(p.kind!=='cyl'||p.mat.mat!=='rubber')return false
  const e=p.matrix.elements,w=Math.hypot(e[0],e[2])
  return near(w,.10764)&&near(e[5],.008)||near(w,.11)&&near(e[5],.004)
}).map(plan)
const bearing=parts.filter(p=>p.kind==='box'&&p.moving<0&&near(p.matrix.elements[1],0)&&near(p.matrix.elements[9],0)).map(plan)
assert.equal(seals.length,124)
for(const [i,s] of seals.entries()){
  for(const b of seals.slice(0,i))assert(Math.hypot(s.x-b.x,s.y-b.y,s.z-b.z)>s.w+b.w,'Intersecting post sockets')
  const under=bearing.filter(b=>near(s.y-s.h,b.y+b.h,.0005)&&Math.abs(s.x-b.x)<s.w+b.w+.002&&Math.abs(s.z-b.z)<s.d+b.d+.002)
  for(let j=0;j<72;j++){
    const a=Math.PI*j/36,x=s.x+s.w*Math.cos(a),z=s.z+s.d*Math.sin(a)
    // Allow half of a 3 mm bedding joint between consecutive coping units.
    assert(under.some(b=>Math.abs(x-b.x)<b.w+.0016&&Math.abs(z-b.z)<b.d+.0016),'Unsupported seat at '+[s.x,s.y,s.z])
  }
}
const grates=marked('pool:overflow:').map(plan)
const overlaps=(a,b)=>Math.abs(a.x-b.x)<a.w+b.w&&Math.abs(a.z-b.z)<a.d+b.d
const blocks=bearing.filter(b=>near(b.w,.3585)&&near(b.h,.238)&&near(b.d,.372))
assert.equal(blocks.length,5)
for(const [i,g] of grates.entries()){
  assert(!grates.slice(0,i).some(q=>overlaps(g,q)),'Crossed drain covers')
  assert(!blocks.some(q=>overlaps(g,q)),'Drain cover under starting block')
}
const pitch=.3048*Math.round(.67*1024)/1024
for(const p of marked('pool:bank:').map(plan)){
  for(const x of [p.x,p.z])assert(near(x/pitch,Math.floor(x/pitch)+.5))
  assert(!grates.some(q=>overlaps(p,q)),'Depth insert cuts into drain cover')
}
const plates=parts.filter(p=>p.kind==='box'&&p.mat.mat==='steel').map(plan)
  .filter(p=>near(p.w,.0945)&&near(p.h,.004)&&near(p.d,.103))
assert.equal(plates.length,8)
for(const p of plates){
  assert(!grates.some(g=>overlaps(g,p)),'Anchor through slotted drain')
  assert.equal(seals.filter(s=>Math.abs(p.x-s.x)<p.w-s.w&&Math.abs(p.z-s.z)<p.d-s.d&&near(p.y+p.h,s.y-s.h)).length,1)
}

// At the actual render quantization both end joints should land within a
// millimetre of the contiguous tread, on all five flights.
const stairIds=['01-steps','02-steps','03-steps','25-bay','25-stairs']
const steps=walks.filter(w=>stairIds.includes(w.id))
const risers=parts.filter(p=>p.kind==='box'&&p.mat.mat==='poolTile'&&p.mat.scale<1)
for(const {x,y,z,w,yaw} of steps){
  const adjacent=risers.filter(p=>{
    const m=p.matrix.elements
    return near(m[12],x)&&near(m[14],z)&&near(m[13]+m[5]/2,y)
  })
  assert.equal(adjacent.length,1)
  const scale=adjacent[0].mat.scale,tile=.1016*Math.round(scale*1024)/1024
  assert(near(y,tile*Math.round(y/tile),.001))
  const u=w/2-.0325
  assert(risers.some(p=>{
    const e=p.matrix.elements
    return p.mat.scale===scale&&near(e[12],x-u*Math.cos(yaw))&&near(e[14],z+u*Math.sin(yaw))&&near(e[13]+e[5]/2,y+.003)
  }),'Missing stair nosing')
}
assert.equal(steps.length,65)
console.log(steps.length,'steps,',arches,'arches,',rows.length,'courses,',seals.length*72,'rim support samples,',plates.length,'anchors,',grates.length,'grates,',labels.size,'print keys')

const args=process.argv.slice(2)
const low=args.includes('--low'),win=args.includes('--win'),images=args.includes('--images')
if(args.includes('--play')||images){
  const dir='checks/v7/pool-edge'+(low?'-low':win?'-win':'')
  if(images)mkdirSync(dir,{recursive:true})
  const browser=await launch()
  try{
    const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
    const faults=errors(page)
    if(win)await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=> 'Win32'}))
    await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
    await page.waitForFunction(()=>window.poolQA,null,{timeout:42000})
    await page.evaluate(installMeter)
    // Meter the scene before the camera. The old 45-degree break on the
    // spring of the first 03 arch had a median of 0.00247 at this pose.
    const shots={
      spring:[[17.999,1.58,-1.52,15.884,2.013,-1.02],{inside:[784,315,838,396],crown:[371,58,452,128]}],
      nose:[[29.45,.945,15.946,28.58,.112,15.069],{grip:[125,102,139,110]}],
      flank:[[30.93,.94,-1.641,31.66,.042,-.89],{plate:[466,496,479,509],socket:[486,490,528,510]}],
      rescue:[[22.084,1.58,-1.52,21.199,1.348,-2.703],{band:[553,274,575,297],tube:[513,340,547,404]}],
      steps01:[[.286,.962,-13.039,1.719,.326,-13.692],{elbow:[891,115,905,139],collar:[835,486,846,495]}],
      throat:[[-3.747,-.606,.211,-5.715,-.479,.023,-2.105,{drain:1}],{lintel:[468,348,584,367]}],
      bay08:[[-34.48,1.58,-40.38,-36.248,6.626,-40.38],{left:[191,425,247,465],right:[881,432,937,468]}],
    }
    for(const [id,[q,patches]] of Object.entries(shots)){
      const {patch}=await page.evaluate(async({q,patches})=>{
        const a=window.poolQA
        await a.place('P−1',q.slice(0,6),q[7]||{},5,q[1]-(q[6]||0))
        await a.wait();a.draw('clean')
        return inspectLight(patches)
      },{q,patches})
      console.log(id,Object.fromEntries(Object.entries(patch).map(([k,p])=>[k,p.mid])))
      if(images)for(const mode of ['clean','clay','dv']){
        const png=await page.evaluate(m=>{poolQA.draw(m);return m==='dv'?null:poolQA.image()},mode)
        const path=dir+'/'+id+'-'+mode+'.png'
        if(png)writeFileSync(path,Buffer.from(png.split(',')[1],'base64'))
        else await page.screenshot({path})
      }
      for(const [k,p] of Object.entries(patch))assert(p.mid>.009,id+' occluded at '+k)
      if(id==='spring')assert(patch.inside.mid>.20*patch.crown.mid)
      if(id==='rescue')assert(patch.band.mid>patch.tube.mid*1.27)
    }

    // Fixed 60 Hz player input. Three rail impacts, a wall return, both
    // sides of the arcade, the board and its stairs and the drained gate.
    const routes=[
      [[35.755,0,6.892],[-1,0],76,[35.169,0,6.892]],
      [[9.23,0,-4.93],[0,1],70,[9.23,0,-4.325]],
      [[-25.68,0,-4.85],[0,1],84,[-25.68,0,-3.776]],
      [[35.904,0,-1.556],[0,-1],78,[35.904,0,-2.207]],
      [[16.401,0,-1.631],[1,0],443,[36.026,0,-1.631]],
      [[15.024,0,-1.317],[0,1],411,[15.062,0,16.82]],
      [[.2,0,-13.14],[1,0],192,[8.614,2.695,-13.14]],
      [[8.59,2.695,-13.14],[-1,0],192,[.176,0,-13.14]],
      [[10.36,2.695,-15.713],[-1,0],294,[-2.610,2.695,-15.713]],
      [[-2.3,-2.105,0],[-1,0],154,[-8.728,-2.105,0],{drain:1}],
    ]
    const check=(p,q)=>assert(Math.hypot(p.x-q[0],p.y-q[1],p.z-q[2])<.028,'Expected '+q+', reached '+[p.x,p.y,p.z])
    for(const [xyz,dir,n,expected,flags] of routes){
      const end=await page.evaluate(async({xyz:[x,y,z],dir:[a,b],n,flags})=>{
        await poolQA.place('P−1',[x,y+1.58,z,x+a,y+1.58,z+b],flags)
        await poolQA.wait()
        return (await poolQA.step(n,{forward:1})).local
      },{xyz,dir,n,flags})
      check(end,expected)
    }
    for(const {deck,wet} of diveLadders){
      const [down,up]=await page.evaluate(async({deck:[x,,z],wet:[,,t]})=>{
        const a=poolQA
        await a.place('P−1',[x,1.58,z,x,-.08,(z+t)/2]);await a.wait()
        const use=async()=>{
          await a.step(7);await a.step(31,{use:true})
          const {local,flags}=await a.step(107)
          return {local,diving:flags.diving}
        }
        const down=await use()
        a.point({yaw:a.state().pose.yaw+Math.PI,pitch:-.203})
        return [down,await use()]
      },{deck,wet})
      assert(down.diving&&!up.diving)
      check(down.local,wet);check(up.local,deck)
    }
    assert.deepEqual(faults,[])
    console.log(Object.keys(shots).length,'metered poses,',routes.length,'routes,',diveLadders.length,'08 ladder round trips')
  }finally{await browser.close()}
}
