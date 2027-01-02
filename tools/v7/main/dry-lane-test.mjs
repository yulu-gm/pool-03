// node tools/v7/main/dry-lane-test.mjs --images --play --profile --loss
// --low and --win exercise compatibility branches on the current driver.
// Optional trailing pose names limit screenshots. --target accepts a
// reference build. In that case only the browser loads the old version.
// Production P−1, both sides of the transfer sluice and both approaches
// to the dry lanes. --images renders clean/DV/clay, --play checks motion.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync,statSync} from 'node:fs'
import {modules} from '../import.mjs'
import {launch,local,errors} from '../browser.mjs'
import {groups} from '../cameras.mjs'
import {installMeter} from './linear.mjs'
const {build,measure,charts,layout,physics,frame,roomAt,waters,drawdown,jointMatrix,waterAt,Vector3,Matrix4,liquidId}=await modules(`
  export {build,waters,drawdown,waterAt} from './src/v7/main/pools'
  export {measure,jointMatrix} from './src/v7/shared/survey'
  export {layout} from './src/v7/shared/print-layout'
  export {charts} from './src/v7/shared/charts'
  export {physics} from './src/v7/shared/physics'
  export {frame,roomAt} from './src/v7/shared/world'
  export {Vector3,Matrix4} from 'three'
  export {liquidId} from './src/v7/main/pools/optics'
`)
const args=process.argv.slice(2)
const option=k=>args.includes('--'+k)
const arg=k=>args.find(s=>s.startsWith('--'+k+'='))?.slice(k.length+3)
const selection=args.filter(s=>!s.startsWith('--'))
const images=option('images'),low=option('low'),win=option('win')
const folder=arg('out')||('dry-lanes'+(low?'-low':'')+(win?'-win':''))
assert(/^[\w-]+$/.test(folder))
const dest='checks/v7/'+folder
const file=arg('target')||'dist/POOL-03-V7.html'
const f=frame('P−1'),survey=measure(build)
const metric=charts(survey)
const marks=[...new Map(survey.parts.filter(p=>p.mat.mark).map(p=>[p.mat.mark.key,p.mat.mark])).values()]
const chart=layout(marks,low)
const floor=waters.well.bottom,wet={drain:1},pre={drain:0}
const bed=(x,z,u,y,v,flags=wet,e=1.58)=>[x,floor+e,z,u,y,v,floor,flags]
const deck=(x,z,u,y,v,flags=wet,e=1.58)=>[x,e,z,u,y,v,0,flags]
const {lane,drained,well}=groups['P−1']
const shots={
  well,drained,lane,
  lintel02:deck(13.37,.91,-5.45,1.39,-.356,pre),
  header02:deck(-3.94,4.833,-5.35,2.52,1.24,pre),
  lantern02:deck(9.266,-4.547,2.667,4.56,-.35,pre),
  gauge02:deck(-4.025,4.468,-5.276,-.077,2.268,pre),
  bracket02:bed(-4.581,1.798,-5.266,-1.954,2.108,wet,.95),
  fence02:bed(-4.916,-2.824,-5.24,-.286,-1.943),
  arch02:bed(-3.517,.17,-5.72,-.835,-.134),
  seat02:bed(-4.273,-2.01,-5.353,-.711,-1.634),
  scale02:bed(-4.396,2.624,-5.36,-.86,2.159),
  low02:bed(-4.597,.296,-5.032,-1.928,-.131),
  ledge02:bed(4.854,.736,-5.32,-.532,3.394),
  sump02:bed(5.93,-.715,6.87,-2.101,.005,wet,.952),
  line02:bed(1.768,-2.945,1.471,-.224,-3.814),
  nozzle02:bed(3.118,-3.007,3.5,-1.306,-3.812,wet,.958),
  cheek02:bed(-3.396,-1.389,-4.26,-1.19,-3.326),
  gate02:bed(-4.152,.078,-5.352,-.887,.036,pre),
  joint02:bed(3.015,-2.798,3.61,-.795,-3.855),
  paper02:bed(7.351,.224,7.935,-2.101,.87),
  stair02:bed(-2.18,1.29,11.89,.4,-1.06),
  sealed25:bed(-8.311,-.201,-5.72,-.85,.092,pre),
  open25:bed(-8.311,-.201,-5.72,-.85,.092),
  seam25:bed(-6.39,-.237,-5.694,-2.068,.289,wet,.951),
  cap25:bed(-6.655,.742,-5.72,-1.282,.987,pre,.959),
  back25:bed(-11.86,2.355,-5.72,.026,.236),
  post25:bed(-6.605,.144,-5.72,-.642,-1.39,pre),
  hanging25:bed(-8.47,-1.91,-5.72,1.386,0),
  through25:bed(-6.392,-.047,-22.11,-1.041,1.405),
  track25:bed(-13.256,.113,-21.65,-.821,.793),
  torn25:bed(-21.244,2.017,-21.597,-1.871,.699),
  crossing25:bed(-17.569,6.513,-21.573,.015,-3.321),
  shallow25:deck(-23.57,-4.719,-13.64,1.03,14.08),
  return25:deck(-21.577,-5.15,-28.242,-.5,4.336),
  south25:deck(-8.518,15.766,-30.149,-.807,1.556),
  starting25:deck(-35.548,15.908,-35.131,.865,1.344),
  touch25:deck(-34.571,12.003,-35.037,.244,13.243,wet,.95),
  laneArm25:deck(-36.836,-3.569,-35.868,.779,-1.396,wet,1.207),
  coil25:deck(-35.084,-3.217,-35.944,.863,-1.522,wet,1.402),
  block25:deck(-35.06,11.996,-35.102,.306,13.317,wet,.96),
  pace25:bed(-32.856,8.674,-34.3,-.657,7.322),
  line25:bed(-26.664,2.911,-34.3,-.603,3.775),
  reel25:deck(-35.465,.354,-35.92,.855,-1.53,wet,.96),
  drain25:bed(-29.613,5.098,-29.223,-2.1,4.11,wet,.953),
  old25:bed(-28.647,12.857,-26.524,-.587,14.2),
  pump25:bed(-26.392,13.544,-25.781,-1.654,14.197,wet,.96),
  weir25:bed(-27.017,13.475,-27.382,-.126,14.187),
  glaze25:deck(-17.919,15.429,-19.733,2.098,17.192),
  edge25:deck(-25.843,15.995,-23.713,2.66,17.241),
  aisle25:bed(-21.784,8.47,-8.554,.483,15.291)
}
const close=(x,y,e=.0001)=>Math.abs(x-y)<e
const world=(x,y,z)=>f.pose({x,y,z,yaw:0,pitch:0})
const where=p=>new Vector3().setFromMatrixPosition(p.matrix)
const M=(p,k)=>jointMatrix(survey.joints[p.moving],k,new Matrix4()).multiply(p.matrix)
const at=(p,k,x=0,y=0,z=0)=>new Vector3(x,y,z).applyMatrix4(M(p,k))
const key=s=>survey.parts.filter(q=>q.mat.mark?.key===s)
const single=s=>{const p=key(s);assert.equal(p.length,1,s);return p[0]}
function structure(rig){
  const line=(a,b)=>rig.line(...f.world(...a),...f.world(...b))
  const gate=survey.solids.filter(s=>s.id==='welllane')
  assert.equal(gate.length,2)
  const blades=survey.parts.filter(p=>p.moving===gate[0].joint&&p.kind==='box'&&Math.abs(p.matrix.elements[8])<.015&&Math.abs(p.matrix.elements[5])>1.85)
  assert.equal(blades.length,2)
  // Refractive lift of the wet skin must not reach the dry panel, even
  // though both skins seal at the common hydraulic boundary.
  assert.deepEqual(blades.map(p=>liquidId(p,'P−1')).sort(),[0,2])
  const [dry,wetBlade]=blades.sort((a,b)=>where(a).x-where(b).x)
  assert(close(where(dry).x+.007,waters.well.l)&&close(where(wetBlade).x-.007,waters.well.l))
  const gauge=survey.parts.filter(p=>p.moving>=0&&p.kind==='cyl'&&close(p.matrix.elements[5],.087)&&close(where(p).z,2.089))
  assert.equal(gauge.length,1)
  const lip=single('pool:02 spill')
  for(const p of [lip,...key('pool:02 remnant drain')])assert.equal(liquidId(p,'P−1'),0)
  assert.equal(key('pool:02 remnant drain').length,3)
  const staff=[0,1,2].map(i=>single('pool:02 staff '+i))
  for(const [i,p] of staff.entries()){
    assert(close(where(p).y,floor+(2.5-i)*2.2/3))
    assert(close(p.matrix.elements[5],2.2/3))
  }
  const sweeps=120
  let blocked=0,open=0,probes=0
  for(let i=0;i<=sweeps;i++){
    const k=i/sweeps
    const level=waterAt(-4,0,k).level
    const seal=floor+k*2.013
    rig.sync({drain:k})
    assert(close(level,waters.well.level-k*drawdown))
    assert(close(level,at(gauge[0],k).y))
    assert(close(level,at(lip,k,0,.5).y))
    for(const p of blades)assert(close(at(p,k,0,-.5).y,seal+.023))
    for(const h of [.018,.164,.421,.729,1.102,1.432,1.607,1.687,1.758,1.799]){
      if(Math.abs(floor+h-seal)<.01)continue
      for(const z of [-.426,0,.426]){
        const ok=line([-4.72,floor+h,z],[-6.72,floor+h,z])
        assert.equal(ok,h+floor<seal,'gate line at '+[k,h,z])
        if(ok)open++
        else blocked++
        probes++
      }
    }
  }
  rig.sync(pre)
  for(const side of [-1,1])for(const crouch of [false,true])for(const z of [-.61,0,.61]){
    const p=world(-5.72+side*1.12,floor,z)
    rig.move(p,side*2.25,0,crouch)
    const [x]=f.local(p.x,p.y,p.z)
    assert((x+5.72)*side>.34,'sealed arch bypass')
  }
  // The new lower panes are sealed. Their sill, transom and glass
  // must retain the entire outer collision wall.
  const lower=survey.lights.filter(l=>l.id==='25 borrowed light')
  assert.equal(lower.length,2)
  for(const {x} of lower)for(const y of [.207,1.12,1.863,2.45,3.741,4.22])
    assert(!line([x,y,16.67],[x,y,17.879]),'open south wall '+[x,y])
  const grilles=key('pool:25 skimmer')
  assert.equal(grilles.filter(p=>where(p).z<14.184&&where(p).z>14.163).length,9,'dry weirs')
  assert.equal(grilles.filter(p=>close(Math.abs(where(p).z),3.832)).length,8,'02 bypass ports')
  const panes=survey.parts.filter(p=>p.mat.mat==='glass'&&close(where(p).y,4.894))
  assert.equal(panes.length,12)
  // Both dry eye lines reached the 62 mm shallow gallery through
  // a collision void in the apron. The upper deck still sees it.
  for(const [x,z,u,v] of [[-6.392,-.047,-22.604,-6.07],[-13.256,.113,-22.616,-6.133]])
    assert(!line([x,floor+1.58,z],[u,.087,v]),'air gap under shallow threshold')
  assert(line([-21.56,1.58,-4.72],[-21.56,.087,-6.321]))
  // The touch pads define a 25 m clear run. The
  // first two eastern ends remain open to the transfer landing.
  const pads=survey.parts.filter(p=>p.kind==='box'&&close(Math.abs(p.matrix.elements[0]),.1)&&close(p.matrix.elements[5],-floor)&&close(p.matrix.elements[10],2.47))
  assert.equal(pads.length,8)
  for(const x of [-34.35,-9.25])assert.equal(pads.filter(p=>close(where(p).x,x)).length,x<-30?5:3)
  assert(close(Math.max(...pads.map(p=>where(p).x))-Math.min(...pads.map(p=>where(p).x))-.1,25))
  return {poses:sweeps+1,probes,open,blocked}
}
function routeTest(rig){
  rig.sync(wet)
  let maxStep=0,steps=0,metres=0
  function path(points,crouch=false){
    for(const route of [points,points.slice().reverse()]){
      const p=world(...route[0])
      assert(rig.canStand(p))
      for(const pt of route.slice(1)){
        const q=world(...pt),dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz),n=Math.ceil(d/.038)
        const x=p.x,z=p.z
        for(let j=1;j<=n;j++){
          const u=x+dx*j/n,v=z+dz*j/n,y=p.y
          const ground=rig.move(p,u-p.x,v-p.z,crouch)
          assert(ground&&Math.hypot(u-p.x,v-p.z)<.003,'failed '+pt+' at '+f.local(p.x,p.y,p.z))
          maxStep=Math.max(maxStep,Math.abs(p.y-y))
          steps++
        }
        metres+=d
        assert(close(p.y,q.y,.008),'height at '+pt)
      }
    }
  }
  for(const crouch of [false,true])for(const z of [-.482,0,.482])path([[-4.38,floor,z],[-7.72,floor,z]],crouch)
  path([[13.108,0,0],[7.354,floor,0],[-5.72,floor,0],[-12.72,floor,.24],[-19.389,floor,1.433],
    [-21.56,floor,1.561],[-21.56,0,-4.691]])
  path([[-7.37,floor,.037],[-7.37,0,6.817],[-7.37,0,15.73],[-36.846,0,15.73],
    [-36.846,0,-4.49],[-21.56,0,-4.49]])
  path([[-32.63,floor,4.108],[-12.24,floor,4.108],[-12.24,floor,11.97],[-32.63,floor,11.97]])
  // Sweep the landing seam at the capsule edges, both ways and
  // both stances, including a turn above the highest tread.
  const top=-21.56
  for(const crouch of [false,true])for(const dx of [-.725,-.46,0,.46,.725]){
    const x=top+dx
    path([[x,floor,1.45],[x,0,-3.131],[x,0,-3.518],[x,0,-4.633]],crouch)
    path([[x,0,-3.146],[top-dx,0,-3.973],[x,0,-4.609]],crouch)
  }
  assert(maxStep<.17)
  return {steps,maxStep,metres}
}

const rig=await physics()
const checks={}
try{
  rig.add('P−1',survey)
  const faults=[]
  for(const [name,q]of Object.entries(shots)){
    const [x,y,z,,,,feet=0,flags]=q,p=world(x,feet,z)
    rig.sync(flags||{})
    const h=rig.support(p.x,p.y,p.z)
    if(!['lane','well'].includes(roomAt('P−1',x,z))||!h||Math.abs(h.y-p.y)>.024||!rig.canStand(p))
      faults.push([name,x,y,z,feet,h?.y-p.y])
  }
  console.log(Object.keys(shots).length,'camera positions',metric.width,metric.height,metric.checksum,chart.w,chart.h,chart.scale)
  assert.deepEqual(faults,[])
  checks.gate=structure(rig)
  checks.motion=routeTest(rig)
  console.log('02 / 25',checks)
}finally{rig.dispose()}
if(!images&&!option('play')&&!option('profile')&&!option('loss'))process.exit()
mkdirSync(dest,{recursive:true})
const report={file,checks,bytes:statSync(file).size,shots:{},atlas:[metric.width,metric.height,metric.checksum],print:[chart.w,chart.h,chart.scale]}
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
  if(win)await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=> 'Win32'}))
  const faults=errors(page)
  await page.goto(local(file)+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA,null,{timeout:46000})
  await page.evaluate(installMeter)
  for(const [name,q]of Object.entries(shots)){
    if(selection.length&&!selection.includes(name))continue
    if(!images&&!selection.length&&!['well','drained','lane','sealed25','open25','through25','track25','shallow25'].includes(name))continue
    const sample=await page.evaluate(async({q,name})=>{
      const a=window.poolQA
      await a.place('P−1',q.slice(0,6),q[7]||{},5,q[1]-(q[6]||0))
      await a.wait()
      const s=a.draw('clean')
      const areas={centre:[478,325,644,541]}
      if(name==='lane'){
        // In the common building sun the old point is behind the coping.
        // Keep it as an independent shadow sample. The same-depth
        // return through the third lite projects 294 pixels to its right.
        areas.coping=[395,751,482,787]
        areas.sun=[689,751,776,787]
        areas.shade=[58,751,144,787]
      }
      const {ev,peak,dark,patch,hdr}=inspectLight(areas)
      return {room:s.room,gpu:s.gpu,shading:s.lastPlane,programs:s.programs,mem:s.buffers,stats:s.stats.find(x=>x.id==='P−1'),ev,peak,dark,patch,hdr}
    },{name,q})
    report.shots[name]={q,...sample}
    if(!arg('target')){
      assert.equal(sample.stats.checksum,metric.checksum,'image from a stale P−1 bake')
      if(['lane','sealed25','through25','track25'].includes(name))assert(!sample.shading,'hidden water at '+name)
      if(name==='open25')assert.equal(sample.shading,'P−1 water '+(f.oy+waters.well.level-drawdown).toFixed(3))
      if(name==='lane'){
        report.sunContrast=sample.patch.sun.mid/sample.patch.shade.mid
        report.copingContrast=sample.patch.sun.mid/sample.patch.coping.mid
        assert(report.copingContrast>1.7&&report.copingContrast<9,'daylight / coping shadow '+report.copingContrast)
        assert(report.sunContrast>1.7&&report.sunContrast<9,'borrowed light ratio '+report.sunContrast)
      }
    }
    console.log(name,sample.room,sample.gpu.triangles,sample.gpu.calls,sample.ev,sample.peak,sample.patch.centre.mid)
    if(images)for(const mode of option('one')?['clean']:['clean','dv','clay']){
      const png=await page.evaluate(mode=>{poolQA.draw(mode);return mode==='dv'?null:poolQA.image()},mode)
      const path=dest+'/'+name+'-'+mode+'.png'
      if(png)writeFileSync(path,Buffer.from(png.split(',')[1],'base64'))
      else await page.screenshot({path})
    }
    assert.deepEqual(faults,[])
  }
  if(!arg('target')&&report.shots.open25&&report.shots.sealed25){
    const ratio=report.shots.open25.patch.centre.mid/report.shots.sealed25.patch.centre.mid
    assert(ratio>1.83,'missing hydraulic seal '+ratio)
    report.gateContrast=ratio
  }
  if(option('play')){
    const routes=await page.evaluate(async floor=>{
      const a=window.poolQA
      const trips=[]
      for(const [name,x,z,dx,dz,n,drain,crouch,y=floor] of [
        ['sealed',-8.311,0,1,0,111,0,false],
        ['short',-8.311,0,1,0,251,0,true],
        ['forward',-2.3,0,-1,0,154,1,false],
        ['reverse',-8.79,0,1,0,154,1,false],
        ['crawl',-8.79,.328,1,0,286,1,true],
        ['east',-7.37,0,0,1,195,1,false],
        ['north',-21.56,1.61,0,-1,155,1,false],
        ['cart',-36.846,1.622,0,-1,121,1,false,0],
        ['window',-18.92,15.526,0,1,95,1,false,0]
      ]){
        await a.place('P−1',[x,y+1.58,z,x+dx,y+1.58,z+dz],{tape:1,drain})
        await a.wait()
        await a.step(6)
        const {local,room,lost}=await a.step(n,{forward:1,crouch})
        if(lost)throw Error('lost context')
        trips.push({name,x:local.x,y:local.y,z:local.z,room})
      }
      // Approach the solid core head on, walk over its two edges,
      // stop above the first wet tread, and reverse using real input.
      for(const [i,x] of [-22.27,-21.56,-20.85].entries()){
        const y=floor+1.58,z=1.562
        await a.place('P−1',[x,y,z,x,y,-8],{tape:1,drain:1})
        await a.wait()
        const start=await a.step(5)
        const crouch=i===0,sprint=i===2
        const stats=[]
        for(let j=0;j<2;j++){
          if(j)a.point({yaw:start.pose.yaw+Math.PI})
          let prev=a.state().local
          let highest=0,stuck=0
          for(let k=0;k<431;k++){
            const {local,room}=await a.step(1,{forward:1,crouch,sprint})
            if(room!=='lane'||!Number.isFinite(local.z))throw Error('lost landing')
            const gap=Math.abs(local.z-prev.z)
            if(gap<.003&&k>9)stuck++
            highest=Math.max(highest,Math.abs(local.y-prev.y))
            prev=local
            if(j?local.z>1.41:local.z< -4.43)break
          }
          if(highest>.164||stuck>1||Math.abs(prev.x-x)>.012||
             Math.abs(prev.y-(j?floor:0))>.01||(j?prev.z<1.41:prev.z> -4.43))
            throw Error('landing transition '+JSON.stringify({j,x,highest,stuck,prev}))
          stats.push({highest,stuck})
          await a.step(23)
        }
        const {local,room}=a.state()
        trips.push({name:'return-'+i,...local,room,stats})
      }
      return Object.fromEntries(trips.map(t=>[t.name,t]))
    },floor)
    report.trips=routes
    for(const [name,p]of Object.entries(routes)){
      console.log(name,p.room,p.x.toFixed(3),p.y.toFixed(3),p.z.toFixed(3))
      if(['sealed','short'].includes(name))assert(p.x< -6.06&&p.x> -6.114,name+' sealed stop')
      if(['east','north','cart','window'].includes(name))assert(close(p.y,0,.012),name+' deck')
    }
    assert(routes.forward.x< -8.619&&routes.forward.room==='lane')
    assert(routes.reverse.x> -3&&routes.reverse.room==='well')
    assert(routes.crawl.x> -4.81&&routes.crawl.room==='well')
    assert(routes.east.z>6.75&&routes.north.z< -3.72&&routes.cart.z< -3)
    assert(routes.window.z<16.855&&routes.window.z>16.781)
  }
  if(option('profile')){
    // Actual animation frame intervals and JS submission times. Neither
    // is a GPU timer. Discard sixteen warm-up frames per camera path.
    report.profile={}
    for(const id of ['well','open25','lane','through25']){
      const q=shots[id]
      const p=await page.evaluate(async({q,id})=>{
        const a=window.poolQA
        await a.place('P−1',q.slice(0,6),q[7]||{},5,q[1]-(q[6]||0));await a.wait()
        const first=a.draw('dv'),start=first.pose.yaw
        const raf=[],submit=[]
        let last=0,calls=0,triangles=0,reflection=0,programs=0
        const reflectionPlanes={}
        for(let i=0;i<80;i++){
          const at=await new Promise(requestAnimationFrame),begin=performance.now()
          a.point({yaw:start+.485*Math.sin(i*Math.PI/36)})
          const s=await a.step(1,{},true)
          if(s.lost||s.passCount>1)throw Error('lost context or multiple reflections at '+id)
          if(i>=16){
            raf.push(at-last);submit.push(performance.now()-begin)
            calls=Math.max(calls,s.gpu.calls);triangles=Math.max(triangles,s.gpu.triangles)
            reflection+=s.passCount;programs=Math.max(programs,s.programs)
            if(s.passCount)reflectionPlanes[s.lastPlane]=(reflectionPlanes[s.lastPlane]||0)+1
          }
          last=at
        }
        const sample=arr=>{
          arr.sort((a,b)=>a-b)
          return [arr[32],arr[60],arr[63]].map(t=>Math.round(t*100)/100)
        }
        return {frames:raf.length,calls,triangles,reflection,reflectionPlanes,programs,frameMs:sample(raf),submitMs:sample(submit)}
      },{q,id})
      report.profile[id]=p
      console.log('profile',id,JSON.stringify(p))
      if(!arg('target')&&['lane','through25'].includes(id))assert.equal(p.reflection,0,'reflection while looking away from the sluice')
    }
  }
  if(option('loss')){
    report.restore=await page.evaluate(async q=>{
      const a=window.poolQA,canvas=document.querySelector('#screen'),gl=canvas.getContext('webgl2')
      const ext=gl.getExtension('WEBGL_lose_context')
      if(!ext)throw Error('context loss extension unavailable')
      await a.place('P−1',q.slice(0,6),{tape:1,drain:1,tracks:1},5,q[1]-q[6])
      await a.wait()
      const first=a.draw('clean'),before=a.image()
      const t=performance.now()
      canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),157),{once:true})
      ext.loseContext()
      while(a.state().recoveries===first.recoveries||gl.isContextLost()||a.state().lost){
        if(performance.now()-t>36000)throw Error('restore timeout')
        await new Promise(requestAnimationFrame)
      }
      const s=a.draw('clean')
      return {same:before===a.image(),flags:s.flags,ms:Math.round(performance.now()-t)}
    },shots.open25)
    console.log('restore',JSON.stringify(report.restore))
    for(const k of ['tracks','drain','tape'])assert(report.restore.flags[k])
    assert(report.restore.same)
  }
  assert.deepEqual(faults,[])
}finally{
  writeFileSync(dest+'/report.json',JSON.stringify(report,null,2))
  await browser.close()
}
