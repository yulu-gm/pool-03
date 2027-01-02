// Run from the repository root. Add --play after build:v7 to verify the
// offline file, or --images to keep clean, neutral and DV stills as well.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {modules} from '../import.mjs'
import {launch,local,errors} from '../browser.mjs'
import {groups} from '../cameras.mjs'
import {prepareTake} from '../reel.mjs'
import {installMeter} from './linear.mjs'

const {measure,charts,build,bridge,linen,staffTrack,frame,rooms}=await modules(`
  export {measure} from './src/v7/shared/survey'
  export {charts} from './src/v7/shared/charts'
  export {build} from './src/v7/main/hotel'
  export {bridge} from './src/v7/main/hotel/bridge'
  export {linen} from './src/v7/main/hotel/service'
  export {staffTrack} from './src/v7/main/hotel/staff-track'
  export {frame,rooms} from './src/v7/shared/world'
`)
const near=(a,b)=>Math.abs(a-b)<1e-5
const floor='H+2',f=frame(floor)
for(const [id,other,x,z,w] of [
  ['guest','south',-26.6,6.3,2.4],['guest','party',-17.15,-2.8,2.4],
  ['guest','front',-7.7,8.05,2.4],['front','linen',11.2,8.05,2.4],
  ['front','clock',1.75,15.4,3.1],['bridge','court',11.2,-7.35,2.4]
]){
  const d=rooms[id].doors.find(q=>q.o===other)
  assert.deepEqual([d.x,d.z,d.up,d.width],[x,z,0,w])
  assert(f.world(x,0,z).every((n,i)=>near(n,[-39.5-x,8.85,z+2.7][i])))
}
// Light outlets must still be attached to real lenses and aimed at the
// brass tags, rather than the neighbouring floor or the service window.
const track=measure(staffTrack)
assert.equal(track.solids.length,0)
assert.equal(track.lights.length,3)
for(const l of track.lights){
  const p=track.parts.find(p=>p.kind==='cyl'&&p.mat.mat==='lamp'&&near(p.matrix.elements[12],l.x))
  const e=p.matrix.elements,n=l.normal
  assert.equal(l.distribution,'prism')
  assert.equal(l.color,p.mat.color)
  assert(n.every((v,i)=>near(e[4+i]/.008,v)&&near(e[12+i]+v*.022,[l.x,l.y,l.z][i])))
  const height=l.y+(-6.585-l.z)/n[2]*n[1]
  assert(height>=1.54&&height<=1.88)
  assert(Math.abs(l.w*l.d-Math.PI*.066**2)<.00002)
}
// Match each strip aperture to one working tube or a working pair. Five
// spare tubes should be unpowered but visible in the room's bounce light.
const bay=measure(linen)
const tubes=bay.parts.filter(p=>p.kind==='mesh'&&near(p.matrix.elements[13],3.526))
assert.equal(tubes.length,14)
assert.equal(tubes.filter(p=>p.mat.mat!=='lamp'&&!p.mat.emit).length,5)
const fixtures=bay.lights.filter(l=>l.distribution==='strip')
assert.equal(fixtures.length,6)
for(const l of fixtures){
  const active=tubes.filter(p=>{
    const e=p.matrix.elements
    return p.mat.emit>0&&near(e[14],l.z)&&Math.abs(l.x-e[12])<.085
  })
  const centers=active.map(p=>p.matrix.elements[12])
  assert.equal(centers.length,l.id==='linen double'?2:1)
  assert(near(l.x,(Math.min(...centers)+Math.max(...centers))/2))
  assert(near(l.w,.038+Math.max(...centers)-Math.min(...centers)))
  assert(near(l.d,1.176)&&near(l.y,3.506))
}
const building=measure(build),map=charts(building)
assert.equal(building.solids.length,309)
assert.equal(building.walks.length,27)
assert.equal(map.suns.length,2)
assert(map.width<=2048&&map.height<=2048)
const {sun}=measure(bridge).lights.find(l=>l.id==='07 east glass')
assert(near(sun[1]/sun[0],.268)&&near(sun[2]/sun[0],-.327))
// Verify the real +Y receiving charts. The gallery lining faces -Z.
for(const [id,x,z] of ['bridge','guest','party','front','linen'].map(id=>[id,rooms[id].x,rooms[id].z])){
  const p=building.parts.find(p=>{
    const e=p.matrix.elements
    return near(e[12],x)&&near(e[14],z)&&near(e[13],-.125)
  })
  const i=4*(p.chart+2)
  assert(map.rect[i+2]>=rooms[id].w*12&&map.rect[i+3]>=rooms[id].d*12)
}
const lining=building.parts.find(p=>p.mat.mat==='plaster'&&p.mat.contact>=40)
assert(lining.matrix.elements[6]<0&&map.rect[4*(lining.chart+2)+2]>=350)
console.log('H+2',map.width,map.height,map.checksum,'3 PAR heads, 9/14 T12 tubes')

const args=process.argv.slice(2)
const win=args.includes('--win'),low=args.includes('--low'),photos=args.includes('--images')
if(!photos&&!args.includes('--play'))process.exit()
const path='checks/v7/evening'+(win?'-win':'')+(low?'-low':'')
mkdirSync(path,{recursive:true})
const poses={
  key05:[5.523,1.578,2.188,5.341,1.991,1.345],
  track:[7.371,1.58,2.241,6.829,3.391,3.516],
  robe:[18.706,1.58,6.569,18.87,1.12,4.752],
  tubePair:[16.354,1.581,8.059,18.854,3.541,8.073],
  single:[24.116,1.58,7.912,23.323,3.49,8.08],
  fromStage:[-19.942,1.914,-13.576,-15.226,.932,-5.088,.328],
  nightAisle:[-17.086,1.576,-1.967,-17.38,1.14,-11.424]
}
// Compare the two sides of a real window shadow and the same materials
// under different fixtures. Sample the input to the CCD, before grading.
const targets={
  toF:{},
  party:{left:[172,489,274,528],right:[885,493,967,524]},
  velvet:{cloth:[565,557,684,608],shade:[96,634,255,748]},
  front:{},
  key05:{brass:[545,484,608,511],inside:[456,547,621,600]},
  track:{},
  robe:{sign:[574,190,659,214],wall:[406,174,497,239]},
  tubePair:{},
  single:{live:[564,396,570,401],spare:[563,444,578,450]},
  fromStage:{},nightAisle:{},
  passage07:{sun:[443,616,537,641],shade:[617,620,642,649],
    plaster:[198,424,223,449],stripe:[210,529,249,547]}
}
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
  const faults=errors(page),result={}
  if(win)await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=>'Win32'}))
  await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA)
  await page.evaluate(installMeter)
  for(const [name,patches] of Object.entries(targets)){
    const q=poses[name]??groups[floor][name]
    const p=await page.evaluate(prepareTake,{name,floor,q})
    for(const mode of ['clean','clay','dv']){
      const id=name+'-'+mode
      const {pose,at,y,optic,light,png}=await page.evaluate(({patches,mode,photos})=>{
        const s=poolQA.draw(mode)
        return {pose:s.pose,at:s.time,y:s.y,optic:s.optic,light:inspectLight(patches),
          png:photos&&mode!=='dv'?poolQA.image():null}
      },{patches,mode,photos})
      assert.deepEqual([pose,at,y,optic],[p.pose,p.at,p.eye,p.optic],id+' moved')
      assert(light.ev>0&&!light.hot&&light.dark<.075,id+' crushed shadows or invalid sensor input')
      if(photos){
        if(png)writeFileSync(path+'/'+id+'.png',Buffer.from(png.split(',')[1],'base64'))
        else await page.screenshot({path:path+'/'+id+'.png'})
      }
      result[id]={q,pose,at,y,optic,light,calls:p.calls,triangles:p.triangles}
      const fields=Object.entries(light.patch).map(([k,m])=>k+' '+m.mid)
      if(fields.length&&mode!=='dv')console.log(id,...fields)
    }
  }
  for(const mode of ['clean','clay']){
    const sample=name=>result[name+'-'+mode].light.patch
    const {left,right}=sample('party')
    const {cloth,shade:floorShade}=sample('velvet')
    const {sun,shade,plaster,stripe}=sample('passage07')
    const {live,spare}=sample('single')
    const {brass,inside}=sample('key05')
    const {sign,wall}=sample('robe')
    assert(right.mid>1.2*left.mid&&cloth.mid>4*floorShade.mid,'lost the crossed banquet beams')
    assert(sun.mid>2*shade.mid&&plaster.mid>2*stripe.mid,'07 muntin shadow disappeared')
    assert(spare.mid>.001&&live.mid>10*spare.mid,'unpowered phosphor must still reflect light')
    assert(brass.mid>4*inside.mid&&brass.mid>.023,'05 key wash')
    assert(sign.mid>1.8*wall.mid&&sign.mid>.02,'task light on linen board')
  }
  if(args.includes('--play')){
    result.walk=await page.evaluate(async()=>{
      const a=poolQA
      await a.place('H+2',[-25.601,1.58,6.3,-17.15,1.58,6.3],{},5)
      await a.wait()
      a.draw('dv')
      const rooms=new Set(),landings=new Set()
      let metres=0,ticks=0
      for(const [x,z,rise=0] of [[-17.15,6.3],[-17.15,-12.29],[-17.15,-13.239,.328],
        [-17.15,-1.05],[-17.15,7.04],[-10.36,8.05],[-6.87,8.05]]){
        const p=a.state().local,d=Math.hypot(x-p.x,z-p.z),n=Math.ceil(60*d/2.68)
        a.point({yaw:Math.atan2(x-p.x,p.z-z),pitch:0})
        metres+=d
        for(let i=0;i<n;i++){
          const s=await a.step(1,{forward:60*d/(2.68*n)},i%11===0)
          if(!s.ground)throw Error('No ground at '+JSON.stringify(s.local))
          landings.add(s.ground)
          rooms.add(s.room)
        }
        const s=await a.step(32)
        a.draw('dv')
        if(Math.hypot(x-s.local.x,z-s.local.z,rise-s.local.y)>.024)throw Error('Obstructed at '+JSON.stringify(s.local))
        ticks+=n+32
      }
      return {metres,ticks,rooms:[...rooms],landings:[...landings]}
    })
    assert.deepEqual(result.walk.rooms,['guest','party','front'])
    for(const id of ['banquet-step','banquet-rostrum'])assert(result.walk.landings.includes(id))
    console.log('F → banquet → 05',result.walk.ticks,result.walk.metres.toFixed(2)+' m')
  }
  writeFileSync(path+'/readings.json',JSON.stringify(result,null,2))
  assert.deepEqual(faults,[])
}finally{await browser.close()}
