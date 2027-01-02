// node tools/v7/main/collector-test.mjs [--play] [--low] [--win] [--loss]
// Project the physical collector in front of its exit aperture. The
// normal incidence values reported below are not camera exposure values.
import assert from 'node:assert/strict'
import {Box3,Ray,Vector3} from 'three'
import {modules} from '../import.mjs'
import {launch,local,errors} from '../browser.mjs'
import {prepareTake,reel} from '../reel.mjs'
import {installMeter} from './linear.mjs'
const {build,measure,rooms,charts,roofBank,eastBank,sunDir,frame}=await modules(`
  export {build} from './src/v7/main/hotel'
  export {measure} from './src/v7/shared/survey'
  export {charts} from './src/v7/shared/charts'
  export {frame,rooms} from './src/v7/shared/world'
  export {sunDir} from './src/v7/main/pools/data'
  export {roofBank,eastBank} from './src/v7/main/hotel/collector'
`)
const floor='H+2',building=measure(build),map=charts(building)
assert.equal(map.suns.length,2)
assert(map.width<=2048&&map.height<=2048)
assert.equal(building.solids.length,309)
assert.equal(building.walks.length,27)
const f=frame(floor)
function worldRay(f,d){
  return new Vector3(...f.world(...d)).sub(new Vector3(...f.world(0,0,0))).normalize()
}
const sunlight=worldRay(frame('P−1'),sunDir)
const [roof,east]=['188 skylight','07 east glass'].map(id=>building.lights.find(l=>l.id===id))
const close=(a,b,tolerance=1e-6)=>assert(Math.abs(a-b)<tolerance,`${a} vs ${b}`)
for(const [id,l] of [[roofBank,roof],[eastBank,east]]){
  assert(l.fixedSun&&l.circuit===8)
  const ray=new Vector3(...l.sun),n=id.normal
  const reflected=ray.clone().reflect(n)
  close(worldRay(f,reflected.toArray()).distanceTo(sunlight),0)
  const u=id.across.clone().addScaledVector(ray,-id.rise/ray.dot(id.up))
  const tangent=id.across.clone().cross(id.up)
  const relativeArea=new Vector3().crossVectors(tangent,u)
  const incoming=Math.abs(relativeArea.dot(reflected)),outgoing=ray.dot(id.up)
  close(relativeArea.dot(ray),outgoing)
  close(id.clear,.958*Math.min(incoming/outgoing,1))
  close(l.sunPower,6.13*id.clear*.914*.881*.936)
  const gain=l.sunPower*outgoing/(6.13*incoming)
  assert(gain<.725&&gain>.70)
  assert(l.power>0&&l.power<=(id===roofBank?17.9:7.29)*.914*.936)
  console.log(l.id,...[incoming*l.w*l.d,outgoing*l.w*l.d,ray.angleTo(reflected)*180/Math.PI,l.sunPower,gain].map(x=>+x.toFixed(6)))
}
// A finite disc enters the full 10 x 10 court opening, even in its four
// corners. The crossbars and row of riveted trusses lie after this pupil.
const panels=building.parts.filter(p=>p.mat.mat==='sky'&&p.mat.scatter)
const trays=panels.filter(p=>p.kind==='mesh'&&Math.abs(p.geometry.attributes.normal.getY(0))>.6)
assert.equal(panels.filter(p=>p.kind==='mesh').length,5)
assert.equal(trays.length,1)
const tray=trays[0],g=tray.geometry,a=g.attributes.position
const nodes=Array.from({length:a.count},(_,i)=>new Vector3().fromBufferAttribute(a,i).applyMatrix4(tray.original))
const point=new Vector3(),ray=new Ray()
const s=new Vector3(...roof.sun),t=s.clone().cross(roofBank.up).normalize(),b=t.clone().cross(s)
let count=0,lo=Infinity,hi=-Infinity
for(let i=0;i<=48;i++)for(let j=0;j<=48;j++)for(let k=0;k<12;k++){
  const angle=Math.PI*k/6
  ray.origin.set(roof.x+(i/48-.5)*roof.w,roof.y,roof.z+(j/48-.5)*roof.d)
  ray.direction.copy(s).addScaledVector(t,.00465*Math.cos(angle)).addScaledVector(b,.00465*Math.sin(angle)).normalize()
  let hit=false
  for(let triangle=0;triangle<g.index.count;triangle+=3){
    const [u,v,w]=[0,1,2].map(n=>nodes[g.index.getX(triangle+n)])
    if(ray.intersectTriangle(u,v,w,true,point)){hit=true;break}
  }
  assert(hit,'roof daylight outside monitor '+[i,j,k])
  assert(point.y>roof.y&&point.x>rooms.court.l&&point.x<rooms.court.right&&point.z>rooms.court.t&&point.z<rooms.court.b)
  lo=Math.min(point.y,lo);hi=Math.max(point.y,hi);count++
}
const cassettes=panels.filter(p=>p.kind==='box')
assert.equal(cassettes.length,30)
for(const p of cassettes){
  const e=p.matrix.elements
  close(e[12],rooms.bridge.right+.119)
  assert(e[12]-.016>east.x)
  assert(e[13]>3.086&&e[13]<5.916)
}
// Check through every bay centre against the actual steel sections.
// Pairs of studs are deliberately aligned with the glazing bars.
// Use the bounding prisms, which are conservative even at a mitre.
const channel=building.parts.filter(p=>p.mat.mat==='enamel'&&p.mat.circuit===8&&p.mat.shadow===false)
const bounds=new Box3(new Vector3(-.5,-.5,-.5),new Vector3(.5,.5,.5))
const steel=channel.map(p=>p.matrix.clone().invert())
const localRay=new Ray()
function clear(x,y,z,aim){
  ray.origin.set(x,y,z);ray.direction.set(...aim)
  for(const m of steel)assert(!localRay.copy(ray).applyMatrix4(m).intersectsBox(bounds),'Obstruction at '+[x,y,z])
}
for(let i=0;i<10;i++)for(let j=0;j<10;j++)
  clear(roof.x+(i-4.5)*1.081,roof.y,roof.z+(j-4.5)*1.037,roof.sun)
let net=0
for(const p of cassettes){
  const e=p.matrix.elements
  clear(east.x,e[13],e[14],east.sun)
  net+=Math.abs(e[2]*e[5])
}
assert(net<east.w*east.d)
console.log('07 glazed area excl. posts',net,'m². Structure',steel.length,'sections.')
console.log('Roof',count,'exterior rays. Top and bottom Y',hi,lo,'east panes',cassettes.length)
if(!process.argv.includes('--play'))process.exit()
// Check the full and culled render paths at the same movement tick.
// Read linear sensor input so a white point shift cannot hide a lost
// support, a clipped aperture, or a dark return.
const args=process.argv.slice(2)
const stations=Object.fromEntries(reel(true).map(t=>[t.name,t]))
stations.axis188={name:'axis188',floor:'H+2',q:[-1.952508,1.58,-13.743564,2.2905,14.516,-8.9055]}
stations.axis07={name:'axis07',floor:'H+2',q:[20.5,3.98,-6.07,26.687,5.638116,-8.093149,2.4]}
const patches={
  axis188:{sun:[561,413,591,453],edge:[654,405,739,496]},
  axis07:{sun:[566,419,587,442],edge:[441,382,511,441]},
  skylight:{sheet:[449,199,542,291],return:[658,413,751,484],timber:[861,150,907,181]},
  noon07:{pane:[593,359,688,417],stile:[574,365,580,428],wire:[591,471,687,502]},
  passage07:{sun:[443,616,537,641],shade:[617,620,642,649]},
  sunCourt:{},light07:{},court188:{},porterCourt:{}
}
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
  const faults=errors(page)
  if(args.includes('--win'))await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=>'Win32'}))
  await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(args.includes('--low')?'&low':''))
  await page.waitForFunction(()=>window.poolQA)
  await page.evaluate(installMeter)
  const results={}
  let hdr
  for(const [name,box] of Object.entries(patches)){
    const place=await page.evaluate(prepareTake,stations[name])
    for(const mode of ['clean','clay','dv']){
      const id=name+'-'+mode
      const r=await page.evaluate(({mode,box})=>{
        const s=poolQA.draw(mode)
        return {camera:[s.pose,s.time,s.y,s.optic],light:inspectLight(box)}
      },{mode,box})
      assert.deepEqual(r.camera,[place.pose,place.at,place.eye,place.optic],id+' drift')
      const {hot,dark,peak,ev,patch}=r.light
      assert(ev>0&&!hot&&dark<.075,id+' sensor range')
      results[id]=patch;hdr=r.light.hdr
      if(mode!=='dv')console.log(id,peak,...Object.entries(patch).map(([k,q])=>k+' '+q.mid))
    }
    if(name!=='skylight'&&name!=='noon07')continue
    const diff=await page.evaluate(()=>{
      const a=poolQA,gl=document.querySelector('#screen').getContext('webgl2')
      const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,pixels=w*h
      function read(on){
        a.culling(on);a.draw('clean')
        const p=new Uint8Array(pixels*4)
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,p)
        if(gl.getError())throw Error('Readback failed')
        return p
      }
      const full=read(false),culled=read(true)
      let different=0
      for(let k=1;k<pixels*4;k+=4)if(Math.abs(full[k]-culled[k])>4)different++
      return different/pixels
    })
    console.log(name,'culling delta',diff)
    assert(diff<.00042,name+' out-of-view support lost')
  }
  for(const mode of ['clean','clay']){
    // The 8-bit fallback saturates on the solar image. Check the same
    // optical axis and off-axis patch before tonemapping in HDR.
    if(hdr)for(const id of ['axis188','axis07']){
      const {sun,edge}=results[id+'-'+mode]
      assert(sun.mid>1.35*edge.mid&&sun.mid>2,id+' sun image off axis')
    }
    const {sheet,return:side,timber}=results['skylight-'+mode]
    const {pane,stile,wire}=results['noon07-'+mode]
    const {sun,shade}=results['passage07-'+mode]
    assert(sheet.mid>1.22*side.mid&&side.mid>2.55*timber.mid,'Roof and lightwell merged')
    // The transfer function clips individual channels at 1 in the SDR
    // fallback. Test the ordering there and the radiance ratio in HDR.
    assert(pane.mid>(hdr?1.1:1.01)*wire.mid&&wire.mid>4*stile.mid,'07 daylight hierarchy')
    assert(sun.mid>2*shade.mid,'07 sunlight lost')
  }
  for(const name of ['noon07','skylight']){
    await page.evaluate(prepareTake,stations[name])
    const move=await page.evaluate(async()=>{
      const a=poolQA,origin=a.state().pose,ev=[]
      for(let j=0;j<48;j++){
        await a.step(1,{right:1})
        a.draw('clean')
        ev.push(inspectLight({},true).ev)
      }
      const end=a.state().pose
      return {distance:Math.hypot(end.x-origin.x,end.z-origin.z),
        change:Math.max(...ev.slice(1).map((v,i)=>Math.abs(Math.log2(v/ev[i]))))}
    })
    console.log(name,move)
    assert(move.distance>1.65&&move.change<.13,name+' interrupted motion or metering')
  }
  if(args.includes('--loss')){
    await page.evaluate(prepareTake,stations.skylight)
    const before=await page.evaluate(box=>{
      const s=poolQA.draw('clean'),fields=inspectLight(box).patch
      const gl=document.querySelector('#screen').getContext('webgl2')
      const ext=gl.getExtension('WEBGL_lose_context')
      gl.canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),250),{once:true})
      ext.loseContext()
      return {recoveries:s.recoveries,pose:s.pose,fields}
    },patches.skylight)
    await page.waitForFunction(n=>poolQA.state().recoveries>n&&!poolQA.state().lost,before.recoveries)
    const after=await page.evaluate(box=>({pose:poolQA.draw('clean').pose,fields:inspectLight(box).patch}),patches.skylight)
    assert.deepEqual(before.pose,after.pose)
    for(const [id,p] of Object.entries(before.fields))close(after.fields[id].mid,p.mid,.001)
  }
  assert.deepEqual(faults,[])
}finally{await browser.close()}
