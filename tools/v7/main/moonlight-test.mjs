// 00. Trace the physical opening first, then meter its projection in a
// live offline build with --play. Also exercises the SDR fallback with --low.
import assert from 'node:assert/strict'
import {launch,local,errors} from '../browser.mjs'
import {groups} from '../cameras.mjs'
import {modules} from '../import.mjs'
import {installMeter} from './linear.mjs'

const {build,car,measure,charts,physics,frame,moonRay,top,radius}=await modules(`
  export {build} from './src/v7/main/moon'
  export {build as car} from './src/v7/main/lift'
  export {measure} from './src/v7/shared/survey'
  export {charts} from './src/v7/shared/charts'
  export {physics} from './src/v7/shared/physics'
  export {frame} from './src/v7/shared/world'
  export {moonRay,top,radius} from './src/v7/main/moon/night'
`)
const s=measure(build),f=frame('00'),[u,h,v]=moonRay
const source=id=>s.lights.filter(l=>l.id==='moon:'+id)
assert.equal(source('direct').length,1)
const [disc]=source('direct')
assert(disc.transfer&&disc.circuit===9)
const range=Math.hypot(disc.x-7.2,disc.y-1.52,disc.z+4.2625)
assert(Math.abs(disc.w/range-.012)<.0001&&disc.w===disc.d)
for(const [axis,i] of [[disc.x-7.2,0],[disc.y-1.52,1],[disc.z+4.2625,2]]){
  assert(Math.abs(axis/range-moonRay[i])<.000001)
  assert(Math.abs(disc.normal[i]+moonRay[i])<.000001)
}
const [lintel]=source('lintel')
const lamp=measure(car).lights.find(l=>{
  const [x,y,z]=f.local(l.x,l.y,l.z)
  return Math.hypot(lintel.x-x,lintel.y-y,lintel.z-z)<.0001
})
assert(lamp&&lintel.transfer&&lamp.power===lintel.power&&lamp.color===lintel.color)
assert(lintel.w===lamp.d&&lintel.d===lamp.w)
const deck=source('deck')
assert.equal(deck.length,2)
for(const l of deck){
  const pair=source('uplight').filter(t=>t.x===l.x&&Math.abs(l.z-t.z)<.24)
  assert.equal(pair.length,2)
  assert(l.normal[0]<0&&l.normal[1]<-.9)
  assert(pair.reduce((n,t)=>n+t.power,0)<l.power*.25)
  assert(pair.every(t=>t.transfer&&t.normal[1]>0&&t.normal[2]*(t.z-l.z)>0))
}

// Points on a single material in each room. On the tiled wall the pier
// cuts the second ray. On the lobby floor the ray crosses the doorway.
const targets=[
  {name:'west tile',eye:[.86,1.58,-3.61],hit:[-1.091,1.28,-2.53],shade:[-1.091,1.28,-4.54]},
  {name:'H landing',eye:[-10.7,1.58,3.44],hit:[-8.4,.008,4.04],shade:[-8.4,.008,2.31]},
]
const rig=await physics()
try{
  rig.add('00',s)
  for(const {name,eye,hit,shade} of targets){
    const foot=f.pose({x:eye[0],y:0,z:eye[2],yaw:0,pitch:0})
    assert(rig.canStand(foot)&&rig.support(foot.x,foot.y,foot.z))
    for(const end of [hit,shade]){
      const [x,y,z]=end,d=(15.98-x)/u
      const open=rig.line(...f.world(...end),...f.world(15.98,y+d*h,z+d*v))
      assert.equal(open,end===hit,name+' illumination through solid structure')
    }
  }
}finally{rig.dispose()}
console.log('00 • disc, H lintel, two pendants and four sight lines')

if(!process.argv.includes('--play'))process.exit()
const low=process.argv.includes('--low'),browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
  const faults=errors(page)
  await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA)
  await page.evaluate(installMeter)
  const checksum=charts(s).checksum
  async function read(eye,end,patches={centre:[551,408,601,456]}){
    const result=await page.evaluate(async({q,patches})=>{
      const api=poolQA
      await api.place('00',q,{mirror:1,liftDown:1},5,q[1])
      await api.wait()
      const r=api.draw('clean'),meter=inspectLight(patches)
      return {meter,id:r.stats.find(l=>l.id==='00').checksum,lost:r.lost}
    },{q:[...eye,...end],patches})
    assert.equal(result.id,checksum)
    assert(!result.lost&&result.meter.hot===0)
    if(low)assert(!result.meter.hdr)
    return result.meter.patch
  }
  for(const {name,eye,hit,shade} of targets){
    const lit=(await read(eye,hit)).centre,dark=(await read(eye,shade)).centre
    console.log(name,lit.mid,dark.mid,lit.rgb,dark.rgb)
    assert(lit.lo>dark.hi*1.5,name+' lost the arch projection')
    assert(lit.rgb[2]>lit.rgb[0],name+' lost silver light')
  }
  // Compare real scene radiance ahead of the CCD. Both the ceramic
  // pier and the foreground pool used to exceed the open sky. The
  // grilles and the 68 mm rail sampled daylight in their night probes.
  const station=(q,boxes)=>read(q.slice(0,3),q.slice(3,6),boxes)
  const hall=groups['00']
  const {pier,port,water,sky:opening}=await station(hall.moon,{
    pier:[782,365,813,478],port:[48,631,185,677],
    water:[219,690,578,815],sky:[663,375,749,420]
  })
  const {rail,west}=await station(hall.across,{rail:[6,620,500,665],west:[328,445,382,473]})
  const {grille}=await station(hall.steps,{grille:[56,405,184,435]})
  console.log('00 entrance',pier.mid,port.mid,water.mid,opening.mid,rail.q95,west.mid,grille.q95)
  assert(pier.mid>.009&&pier.hi<opening.mid&&port.mid<opening.mid)
  assert(port.mid>water.mid*2&&water.mid>.002)
  assert(rail.q95<west.mid*.75&&grille.q95<opening.hi)
  // Aim exactly across the cylinder / zenith join, off the lunar halo.
  const eye=[14.612,1.603,-4.15]
  const sky=await read(eye,[eye[0]+radius,eye[1]+top,eye[2]],
    {above:[530,405,622,425],below:[530,439,622,459]})
  console.log('sky cap',sky.above.mid,sky.below.mid)
  assert(sky.above.mid>.0001&&sky.below.mid<sky.above.mid*1.6)
  assert.deepEqual(faults,[])
}finally{await browser.close()}
