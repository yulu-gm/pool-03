// node tools/v7/main/north-light-test.mjs [--play --images --low --win]
// North: pair the optical planes, the light solver and the streamed stair
// returns. Check close views independently of the room-scale light study.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {modules} from '../import.mjs'
import {launch,local,errors} from '../browser.mjs'
import {prepareTake} from '../reel.mjs'
import {installMeter} from './linear.mjs'
import {inspectSceneLighting} from './light-study.mjs'
const {north,flights,measure,emitterFrame,charts,Vector3,frame,rooms,allowed,physics}=await modules(`
  export {physics} from './src/v7/shared/physics'
  export {build as north} from './src/v7/main/north'
  export {build as flights} from './src/v7/main/flights'
  export {measure,emitterFrame} from './src/v7/shared/survey'
  export {charts} from './src/v7/shared/charts'
  export {frame,rooms,allowed} from './src/v7/shared/world'
  export {Vector3} from 'three'
`)
const floor='N+1',s=measure(north),atlas=charts(s),stair=measure(flights)
const near=(a,b)=>Math.abs(a-b)<1e-6
// The service wall keeps one continuous obstruction over both pours. The
// control joint lands on a bay partition, outside the accessible opening.
const rear=rooms.back
const walls=s.solids.filter(p=>p.id==='wall:back:S')
assert.equal(walls.length,1)
for(const [k,v] of Object.entries({x:rear.x,y:rear.h/2,z:rear.b,w:rear.w,h:rear.h,d:.30,yaw:0}))
  assert(near(walls[0][k],v),'service wall '+k)
const pours=s.parts.filter(p=>p.mat.mat==='concrete'&&near(p.matrix.elements[14],rear.b)).map(p=>{
  const e=p.matrix.elements
  assert(near(e[5],rear.h)&&near(e[10],.30)&&near(e[13],rear.h/2))
  return [e[12]-e[0]/2,e[12]+e[0]/2]
}).sort(([x],[y])=>x-y)
assert.equal(pours.length,2)
assert(near(pours[0][0],rear.l)&&near(pours[0][1],pours[1][0])&&near(pours[1][1],rear.right))
assert(s.solids.some(p=>p.id==='corridor-partition'&&near(p.x,pours[0][1])&&p.z>rear.z))
const glass=s.parts.filter(p=>p.mat.mat==='lamp')
const pans=glass.filter(p=>near(p.matrix.elements[13],3.246))
const live=s.lights.filter(l=>l.distribution==='prism')
const tasks=s.lights.filter(l=>l.id?.startsWith('task:'))
const skylights=s.lights.filter(l=>l.fixedSun)
const landings=s.lights.filter(l=>l.transfer)
const count=id=>tasks.filter(l=>l.id==='task:'+id).length
assert.equal(pans.length,79)
assert.equal(live.length,55)
assert.equal(skylights.length,4)
assert.equal(landings.length,3)
assert(atlas.width*atlas.height<=2048*1440)
assert.deepEqual(['mail','slots','exam','board','rack','sign'].map(count),[1,4,1,2,2,3])
for(const l of skylights){
  assert.equal(l.circuit,8)
  assert(l.sunPower>3.15&&l.sunPower<=6.35)
  assert(new Vector3(...l.sun).dot(new Vector3(...l.normal))<-.15)
  assert(l.sun.every((v,i)=>near(v,skylights[0].sun[i])))
}
let across=0
for(const p of pans){
  const e=p.matrix.elements,turned=Math.abs(e[2])>.5
  if(turned)across++
  assert(near(Math.hypot(e[0],e[2]),.527)&&near(Math.hypot(e[8],e[10]),1.125))
  assert(p.mat.density>=5,'unpowered pan needs a receiving chart')
  const source=live.filter(l=>near(l.x,e[12])&&near(l.z,e[14]))
  assert.equal(source.length,+(p.mat.emit>0))
  if(!source.length)continue
  const [l]=source
  assert(near(l.w,turned?1.125:.527)&&near(l.d,turned?.527:1.125))
  assert.equal(l.color,p.mat.color)
  assert(near(l.y,3.236))
}
assert.equal(across,7)
for(const l of tasks){
  const lens=glass.find(p=>{
    const a=new Vector3(l.x,l.y,l.z)
    return a.distanceTo(new Vector3().setFromMatrixPosition(p.matrix))<.01
  })
  assert(lens&&lens.mat.emit>0&&lens.mat.color===l.color,l.id)
  assert.equal(lens.mat.circuit??0,l.circuit??0)
  const {u,v,n}=emitterFrame(l),localFromWorld=lens.matrix.clone().invert()
  for(const x of [-1,1])for(const y of [-1,1]){
    const q=new Vector3(l.x,l.y,l.z).addScaledVector(u,.5*x*l.w).addScaledVector(v,.5*y*l.d)
    q.addScaledVector(n,lens.kind==='cyl'?-.0025:-.002).applyMatrix4(localFromWorld)
    const r=lens.kind==='cyl'?Math.hypot(q.x,q.z):Math.max(Math.abs(q.x),Math.abs(q.z))
    assert(near(q.y,-.5)&&r<=.500001,l.id+' misses its diffuser')
  }
}
for(const l of landings){
  const id=l.id.at(-1),pos=frame(floor).world(l.x,l.y,l.z)
  const fixture=stair.lights.find(v=>v.id==='flight:'+id&&frame('L0').world(v.x,v.y,v.z).every((x,j)=>near(x,pos[j])))
  assert(fixture,'unpaired landing '+id)
  assert.deepEqual(l.normal??[0,-1,0],fixture.normal??[0,-1,0])
  for(const key of ['power','color','w','d','circuit'])assert(near(l[key],fixture[key]))
}
for(const [tag,flag,from] of [['C','l0C','gate'],['D','power','gate'],['E','paper','pbx']]){
  assert(!allowed(tag,{},from)&&allowed(tag,{[flag]:1},from))
}
assert(allowed('F',{},'south'))
console.log({pans:pans.length,across,live:live.length,tasks:tasks.length,landings:landings.length,
  skylights:skylights.length,height:atlas.height,checksum:atlas.checksum})
const has=k=>process.argv.includes('--'+k),win=has('win'),low=has('low')
if(!has('play')&&!has('images'))process.exit()
const out='checks/v7/north-light'+(win?'-win':'')+(low?'-low':'')
mkdirSync(out,{recursive:true})
const closeUp=(x,z)=>[x,1.6,z+.41,x,3.24,z]
const shots={
  widthwise:closeUp(7.41+12.5*.6096,7.8),lengthwise:closeUp(-11.4,-5.525-2*.6096),
  failed:closeUp(-11.4,-5.525-8*.6096),
  mail:[-24.658,1.582,-6.322,-26.011,1.237,-9.202],
  transom:[-23.284,1.625,-3.346,-24.311,1.588,-12.987],
  cot:[1.141,1.59,-2.244,1.09,1.24,.735],
  shades:[-23.716,1.578,7.8,-29.335,2.271,7.411],
  board:[-23.716,1.578,7.8,-23.178,1.811,13],
  frame:[-10.273,1.522,8.561,-8.973,1.722,9.941]
}
const rig=await physics()
try{
  rig.add(floor,s)
  rig.sync({power:1})
  for(const [name,[x,,z]] of Object.entries(shots)){
    const point=frame(floor).pose({x,y:0,z,yaw:0,pitch:0})
    assert(rig.canStand(point)&&rig.support(point.x,point.y,point.z),'invalid eye '+name)
  }
}finally{rig.dispose()}
const browser=await launch(),result={}
try{
  const page=await browser.newPage({viewport:{width:1152,height:864},offline:true,deviceScaleFactor:1})
  const seen=errors(page)
  if(win)await page.addInitScript(low=>{
    Object.defineProperty(navigator,'platform',{get:()=>'Win32'})
    Object.defineProperty(navigator,'deviceMemory',{get:()=>low?4:8})
  },low)
  await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA,null,{timeout:30000})
  await page.evaluate(installMeter)
  for(const [name,q] of Object.entries(shots)){
    const p=await page.evaluate(prepareTake,{name,floor,q:[...q,0,{power:1}]})
    const reading=await page.evaluate(inspectSceneLighting)
    const pattern=await page.evaluate(()=>{
      let result
      inspectLight({},false,(field,w,h)=>{
        let area=0,X=0,Y=0,peak=0
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){
          const dx=(x+.5-w/2)/h,dy=(y+.5-h/2)/h
          if(dx*dx+dy*dy>.31**2)continue
          const i=(y*w+x)*4,r=field[i]*.244+field[i+1]*.672+field[i+2]*.084
          peak=Math.max(peak,r)
          if(r<.35)continue
          area++
          X+=dx*dx;Y+=dy*dy
        }
        result={peak,area:area/(w*h),X:X/(w*h),Y:Y/(w*h)}
      })
      return result
    })
    result[name]={...p,reading,pattern}
    console.log(name,p.room,p.calls,p.triangles,reading.peak,JSON.stringify(pattern))
    assert(p.ground&&p.stats.find(d=>d.id===floor)?.checksum===atlas.checksum)
    assert(p.triangles>0&&p.triangles<320000&&p.calls<90)
    assert.equal(reading.hot,0)
    if(low)assert.equal(reading.hdr,false)
    if(has('images'))for(const mode of ['clean','dv','clay']){
      const {pose,at,png}=await page.evaluate(mode=>{
        const api=window.poolQA,s=api.draw(mode)
        return {pose:s.pose,at:s.time,png:mode==='dv'?null:api.image()}
      },mode)
      assert.deepEqual([pose,at],[p.pose,p.at])
      const path=out+'/'+name+'-'+mode+'.png'
      if(png)writeFileSync(path,Buffer.from(png.split(',')[1],'base64'))
      else await page.screenshot({path})
    }
  }
  writeFileSync(out+'/measure.json',JSON.stringify(result,null,2))
  // Orthogonal first-person views must swap the principal light axis.
  const a=result.widthwise.pattern,b=result.lengthwise.pattern,dark=result.failed.pattern
  assert(a.area>.01&&a.X>1.35*a.Y&&b.area>.006&&b.Y>1.35*b.X)
  assert(dark.peak<.34,'failed starter still luminous')
  assert.deepEqual(seen,[])
}finally{await browser.close()}
