// node tools/v7/main/hall-test.mjs --images --sight --play --profile --loss
// Add --win --low to exercise the Win32 policy and reduced rendering path.
// Without flags, check the built-in V7H rehearsals, sight lines and fittings.
// --target=dist/prior.html swaps the browser build only for an A/B shot.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync,readFileSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {modules} from '../import.mjs'
import {launch,local,errors} from '../browser.mjs'
import {groups} from '../cameras.mjs'
import {prepareTake} from '../reel.mjs'
import {installMeter} from './linear.mjs'
const args=process.argv.slice(2),chosen=args.filter(x=>!x.startsWith('--'))
const opt=k=>args.includes('--'+k),arg=(k,d)=>args.find(a=>a.startsWith('--'+k+'='))?.split('=')[1]??d
const low=opt('low'),win=opt('win')
const folder='checks/v7/'+arg('out','hall'+(win?'-win':'')+(low?'-low':''))
assert(/^checks\/v7\/[a-z0-9_-]+$/i.test(folder))
mkdirSync(folder,{recursive:true})
const target=arg('target','dist/POOL-03-V7.html')
const g=groups.L0
const windowOpen={shadow:1,l0Seen:1,l0Window:7.3,copy:1,tape:1}
const standing={
  east:g.east,return:g.return,
  eastRail:[-1.566,1.58,.817,10.66,.98,2.6],
  westRail:[15.913,1.58,1.744,8.34,1.138,2.386],
  elbowEast:[9.682,1.58,3.696,9.045,.849,1.958],
  elbowWest:[5.304,1.58,-1.422,4.39,1.373,.161],
  endNorth:[13.389,1.58,-1.168,11.948,.953,-.344],
  repairs:[14.966,1.58,-.96,16.202,1.044,-.322],
  checkIn:[-3.233,1.58,1.462,-2.87,1.614,.08],
  pass:[-4.138,1.58,.906,-2.981,1.602,.233],
  stub:[-2.103,1.58,.806,-1.536,1.573,.118],
  pullCord:[-2.326,1.58,.683,-1.967,1.875,-.05],
  lip:[-1.944,1.58,.598,-2.252,1.275,.127],
  clip:[-2.503,.932,.628,-2.094,1.202,.092],
  noon:[1.321,1.58,1.124,1.639,2.01,.019],
  inside:[5.748,1.58,-.412,8.189,1.781,-.283],
  board:[8.646,1.58,.646,8.44,1.624,.081],
  corner:[9.318,1.58,.438,8.412,1.663,.076,0,{},2.34],
  slats:[10.653,1.58,.819,10.382,1.573,-.058,0,{},2.72],
  sill:[-1.748,.93,.583,-2.038,1.28,.192,0,{},2.33],
  capClose:[9.606,1.58,1.729,8.998,1.091,2.384,0,{},2.7],
  bracket:[9.914,1.58,1.297,10.797,3.02,1.619,0,{},2.25],
  ghostGate:[13.582,1.58,-1.057,13.767,1.559,-3.611],
  opened:[13.582,1.58,-1.057,13.767,1.559,-3.611,0,windowOpen],
  routeL:[13.187,.93,.618,11.944,.261,-.332],
  routeR:[13.187,.93,.618,11.944,.261,-.332,0,windowOpen],
  lensDark:[15.217,.93,-.084,16.134,.247,-.328,0,{},2.31],
  lensOpen:[15.217,.93,-.084,16.134,.247,-.328,0,windowOpen,2.31],
  trailOff:[13.247,1.58,1.83,13.836,.934,-2.712],
  midpoint:[9.284,1.58,1.42,14.772,1.172,.174],
  midpointOpen:[9.284,1.58,1.42,14.772,1.172,.174,0,windowOpen],
  trail:[13.247,1.58,1.83,13.836,.934,-2.712,0,windowOpen],
  confirm:[6.223,1.58,1.516,13.235,.832,-.134,0,windowOpen],
  cooling:[6.854,1.58,1.898,5.164,1.073,3.751,0,{},3.72],
  plug:[-3.945,1.58,1.956,-3.484,.937,3.534,0,{},3.8],
  binders:[-.398,1.58,1.778,1.046,1.51,3.868,0,{},2.2],
  broadside:[19.916,1.58,1.942,18.185,1.642,3.885,0,{},2.64],
  northCap:[5.34,1.58,-.436,4.64,1.709,-.003],
  atFeet:[4.918,.93,-.968,4.374,.368,.684],
  dispatch:[7.761,1.58,1.649,14.417,1.441,-1.941],
  dispatchOpen:[7.761,1.58,1.649,14.417,1.441,-1.941,0,windowOpen],
  typingGate:[12.474,1.58,1.258,10.254,1.347,6.25],
  eastBlind:[19.337,1.58,.912,18.691,1.82,.047],
  southRow:[-2.054,1.58,1.458,2.521,1.069,3.258],
  behind:[7.764,1.58,1.746,5.207,1.089,4.187],
  returnSide:[10.892,1.58,4.569,12.497,1.194,3.317],
  handle:[-2.167,.92,1.924,-.802,.813,2.318],
  tack:[-2.711,1.582,1.85,-2.416,1.087,2.512],
  cap:[9.606,1.58,1.729,8.998,1.018,2.384],
  cordEast:[10.199,1.58,1.237,10.831,2.967,1.193],
  sign:[8.929,1.58,1.38,10.84,2.704,1.216],
  batten:[2.607,1.58,.756,5.231,2.939,1.33],
  contact:[-5.122,1.58,.794,-5.623,2.52,.019],
  returnWall:[19.257,1.58,1.572,20.587,2.721,2.601],
  crossCheck:[6.42,1.58,1.837,-1,1.416,.748],
  axle:[10.544,1.58,6.527,10.642,1.751,.603],
  outOfCloset:[4.419,1.58,-3.992,6.02,1.312,1.1],
  westTee:[10.48,1.58,2.97,5.91,2.471,1.223],
  escapeEast:[21.526,1.58,1.536,9.57,1.47,1.092],
  curb:[16.351,.937,1.745,15.632,.281,2.299],
}
const takes={}
for(const [name,q] of Object.entries(standing))takes[name]={floor:'L0',name,q}
for(const [name,time] of Object.entries({sound:1,trip:3.31,dark:6.08,reveal:6.8,hand:9.07,daze:9.52,window:10.9}))
  takes[name]={floor:'L0',name,q:[5.26,1.58,1.2,19.5,1.4,1.2,0,{tape:1,copy:1}],tick:Math.round(time*60),time:9}
for(const name of chosen)assert(Object.hasOwn(takes,name),name)
writeFileSync(folder+'/cameras.json',JSON.stringify(takes,null,2))
const {measure,build,physics,frame,rooms,office,charts,layout}=await modules(`
 export {measure} from './src/v7/shared/survey'
 export {build} from './src/v7/main/office'
 export {physics} from './src/v7/shared/physics'
 export {frame,rooms} from './src/v7/shared/world'
 export {office} from './whitebox/v7h/office'
 export {charts} from './src/v7/shared/charts'
 export {layout} from './src/v7/shared/print-layout'`)
const survey=measure(build),rig=await physics(),frameL0=frame('L0'),bad=[]
const {parts,solids,lights}=survey,atlas=charts(survey)
const marks=new Map()
for(const p of parts)if(p.mat.mark)marks.set(p.mat.mark.key,p.mat.mark)
const print=layout([...marks.values()],low)
const report={counts:{parts:parts.length,solids:solids.length,lights:lights.length,
  atlas:[atlas.width,atlas.height,atlas.checksum],paper:[print.w,print.h,print.scale],marks:marks.size,
  staticHash:createHash('sha256').update(JSON.stringify([
    solids.map(({joint,...body})=>({...body,model:survey.joints[joint]})),survey.walks,lights])).digest('hex')},takes:{}}
const pathTest=[
  [[-6.38,1.2],[21.68,1.2]],
  [[4.28,-4.88],[4.28,-2.97],[5.92,-1],[5.92,.36],[6.85,1.2],[9.68,1.2],[10.56,2.08],[10.56,7.1]],
  ...office.runs.flatMap(r=>[r.player,r.enemy]),
]
const run=report.motion={runs:0,samples:0,metres:0,maxError:0,poses:Object.keys(takes).length}
const world=(x,y,z)=>frameL0.world(x,y,z)
function walk(points,crouch){
  rig.posture(crouch)
  const [{x,y,z},...dest]=points.map(([x,z])=>frameL0.pose({x,y:0,z,yaw:0,pitch:0}))
  const p={x,y,z,yaw:0,pitch:0}
  assert(rig.canStand(p)&&rig.support(x,y,z))
  run.runs++
  for(const b of dest){
    const a={...p},dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),n=Math.ceil(d/.039)
    for(let j=1;j<=n;j++){
      assert(rig.move(p,dx/n,dz/n,crouch)&&Math.abs(p.y)<.001)
      const gap=Math.hypot(a.x+j*dx/n-p.x,a.z+j*dz/n-p.z)
      assert(gap<.002,'blocked '+JSON.stringify(frameL0.pose(p,true)))
      run.maxError=Math.max(run.maxError,gap)
      run.samples++
    }
    run.metres+=d
  }
}
try{
  rig.add('L0',survey);rig.sync({})
  for(const [name,{q}] of Object.entries(takes)){
    const [x,y,z]=world(q[0],0,q[2])
    const ok=rig.support(x,y,z)
    if(!ok||Math.abs(ok.y-y)>.001||!rig.canStand({x,y,z,yaw:0,pitch:0}))bad.push(name)
  }
  assert.deepEqual(bad,[],'Unsupported views '+bad)
  for(const path of pathTest)for(const q of [path,path.slice().reverse()])for(const low of [false,true])walk(q,low)
  // Long axis stays clear. A crouch behind the low wall breaks line of
  // sight. Standing up exposes the monitor side but not the north row.
  const clear=(a,b)=>rig.line(...world(...a),...world(...b))
  for(const h of [.78,1.58])assert(clear([-6.23,h,1.2],[21.26,h,1.2]))
  for(const h of [.87,1.58]){
    assert.equal(clear([5.77,h,1.2],[5.77,h,2.94]),h>1.2)
    assert(!clear([8.13,h,1.2],[8.13,h,-.72]))
  }
  const toGate=()=>clear([14,1.43,1.2],[14,1.43,-4.21])
  assert(!toGate())
  rig.sync({ghosthall:1})
  assert(toGate())
  walk([[14,1.2],[14,-4.18]],false)
}finally{rig.dispose()}
assert.deepEqual(rooms.hall.doors.map(d=>[d.o,d.width,d.x,d.z]),[
  ['desk',2.4,-5.7,1.2],['gate',2.4,20.7,1.2],['ghost',2.4,14,-3.6],
  ['cloth',2.24,4.28,-3.6],['typing',2.2,10.56,6]])
assert.deepEqual(lights.filter(l=>l.id?.startsWith('hall:')&&l.z===1.2).map(l=>l.circuit),[1,2,3,4,5,6])
const close=(x,y)=>Math.abs(x-y)<.00001
const boxes=parts.filter(o=>o.kind==='box').map(o=>{
  const a=o.matrix.elements
  return {x:a[12],y:a[13],z:a[14],w:Math.abs(a[0])+Math.abs(a[8]),h:Math.abs(a[5])+Math.abs(a[9]),
    d:Math.abs(a[2])+Math.abs(a[6])+Math.abs(a[10]),mat:o.mat.mat}
})
const lamps=parts.filter(p=>p.mat.mat==='led'&&close(p.matrix.elements[13],.232)&&close(p.matrix.elements[14],-.32))
assert.equal(lamps.length,2)
for(const p of lamps){
  const j=survey.joints[p.moving]
  assert.equal(p.mat.circuit,7)
  assert(j?.key==='ghosthall'&&j.show&&p.mat.emit>0)
  const a=p.matrix.elements
  const lens=boxes.find(b=>b.mat==='plastic'&&close(b.z,-.32)&&close(b.y,.232)&&Math.abs(b.x-a[12])<.01)
  assert(lens&&close(Math.abs(a[12]-lens.x),(lens.w+Math.abs(a[0]))/2)&&Math.abs(a[12]-14)<Math.abs(lens.x-14))
}
const shades=report.shades=[]
for(const i of [0,1,3,5]){
  const x=-5.5+(26/6)*(i+.5)+.55,p=boxes.filter(b=>Math.abs(b.x-x)<1&&Math.abs(b.z)<.24)
  const head=p.find(b=>close(b.w,1.881)),rail=p.find(b=>close(b.w,1.873))
  const shelf=p.find(b=>close(b.w,2.051))
  assert(head&&rail&&shelf)
  const leaf=p.filter(b=>close(b.w,1.855))
  assert.equal(leaf.length,19)
  const bottom=rail.y+rail.h/2,top=head.y-head.h/2
  assert(leaf.every(b=>b.y+b.h/2<top&&b.y-b.h/2>bottom-.0001&&b.z+b.d/2<-.005))
  assert(rail.y-rail.h/2>1.344)
  for(const side of [-1,1]){
    const support=p.find(b=>close(b.x,x+side*.742)&&close(b.d,.15))
    assert(close(support.y+support.h/2,shelf.y-shelf.h/2))
    for(const face of [-1,1]){
      const tapes=p.filter(b=>b.mat==='fabric'&&close(b.x,x+side*.66)&&(b.z+.052)*face>0).sort((a,b)=>a.y-b.y)
      assert(close(tapes.at(-1).y+tapes.at(-1).h/2,top)&&close(tapes[0].y-tapes[0].h/2,bottom))
      for(let j=1;j<tapes.length;j++)assert(tapes[j-1].y+tapes[j-1].h/2>=tapes[j].y-tapes[j].h/2-.00001)
    }
  }
  shades.push({x,top,bottom})
}
for(const x of [4.455,10.806])for(const s of [-1,1]){
  const z=1.2+s*.476,plate=boxes.find(b=>close(x,b.x)&&close(z,b.z)&&close(b.h,.014))
  const bears=(a,z)=>boxes.find(b=>Math.abs(x-b.x)<=b.w/2&&Math.abs(z-b.z)<b.d/2&&close(a,b.y-b.h/2))
  const seat=bears(plate.y+plate.h/2,z)
  assert(seat&&seat.mat==='enamel')
  if(x>10)assert(bears(seat.y+seat.h/2,1.2+s*.6096))
}
console.log('L0',JSON.stringify(report.counts),'motion',JSON.stringify(run))
if(!['images','play','sight','profile','loss'].some(opt))process.exit()
const regions={
  lensDark:{lamp:[517,495,603,507]},lensOpen:{lamp:[517,495,603,507]},
  trailOff:{toe:[38,725,116,805],jamb:[708,159,742,518]},trail:{toe:[38,725,116,805],jamb:[708,159,742,518]},
  midpoint:{toe:[534,493,581,537]},midpointOpen:{toe:[534,493,581,537]},
}
const browser=await launch()
try{
  const page=await browser.newPage({offline:true,viewport:{width:1152,height:864}})
  const failed=errors(page)
  if(win)await page.addInitScript(low=>{
    Object.defineProperty(navigator,'platform',{get:()=> 'Win32'})
    Object.defineProperty(navigator,'deviceMemory',{get:()=>low?4:8})
  },low)
  await page.goto(local(target)+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA,null,{timeout:30000})
  await page.evaluate(installMeter)
  report.host=await page.evaluate(()=>{
    const gl=document.querySelector('#screen').getContext('webgl2')
    const info=gl.getExtension('WEBGL_debug_renderer_info')
    return {platform:navigator.platform,renderer:gl.getParameter(info?.UNMASKED_RENDERER_WEBGL??gl.RENDERER),
      parallel:!!gl.getExtension('KHR_parallel_shader_compile')}
  })
  report.file={bytes:statSync(target).size,sha:createHash('sha256').update(readFileSync(target)).digest('hex')}
  if(opt('images')||opt('sight'))for(const [name,take] of Object.entries(takes)){
    if(chosen.length&&!chosen.includes(name))continue
    const data=await page.evaluate(prepareTake,take)
    if(!args.some(a=>a.startsWith('--target=')))assert.equal(data.stats.find(k=>k.id==='L0').checksum,atlas.checksum)
    if(take.q[8])Object.assign(data,await page.evaluate(async q=>{
      const a=poolQA
      await a.step(84,{zoom:q[8],crouch:q[1]<1.1})
      const s=a.draw('clean')
      return {at:s.time,pose:s.pose,eye:s.y,calls:s.gpu.calls,triangles:s.gpu.triangles}
    },take.q))
    const shots=report.takes[name]={...data,q:take.q}
    if(opt('sight')){
      const metric=shots.sight=await page.evaluate(()=>{
        const a=poolQA,gl=document.querySelector('#screen').getContext('webgl2')
        const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
        const sample=enabled=>{
          a.culling(enabled)
          const {gpu,samples}=a.draw('clean'),p=new Uint8Array(4*w*h)
          gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,p)
          return {p,tris:gpu.triangles,samples}
        }
        const l=sample(false),r=sample(true)
        let n=0,peak=0,mass=0
        for(let i=0;i<l.p.length;i+=4){
          const d=Math.max(Math.abs(l.p[i]-r.p[i]),Math.abs(l.p[i+1]-r.p[i+1]),Math.abs(l.p[i+2]-r.p[i+2]))
          if(d>1)n++
          peak=Math.max(d,peak);mass+=d
        }
        return {n,peak,mass,count:w*h,samples:l.samples,all:l.tris,culled:r.tris}
      })
      const {n,peak,mass,count,samples}=metric
      assert(peak===0||(samples>1&&n<=.0001*count&&peak<=48&&mass<=.00035*count),name+' culling '+JSON.stringify(metric))
    }
    if(!opt('images'))continue
    for(const mode of opt('one')?['clean']:['clean','clay','dv']){
      const {png,pose,at,eye,light}=await page.evaluate(([mode,patch])=>{
        const api=window.poolQA,v=api.draw(mode)
        return {png:mode==='dv'?null:api.image(),pose:v.pose,at:v.time,eye:v.y,light:mode==='dv'?null:inspectLight(patch)}
      },[mode,regions[name]||{}])
      assert.deepEqual([pose,at,eye],[data.pose,data.at,data.eye],name)
      writeFileSync(folder+'/'+name+'-'+mode+'.png',png?Buffer.from(png.split(',')[1],'base64'):await page.screenshot())
      if(light){
        assert(light.hot===0&&light.peak>.01&&light.peak<8&&light.ev>0&&light.dark<.07,name+' peak '+light.peak)
        shots[mode]=light
      }
    }
    console.log(name,data.room,data.ground,data.calls,data.triangles,shots.clean.peak,shots.clean.hot,regions[name]?JSON.stringify(shots.clean.patch):'')
  }
  const {lensOpen,lensDark,trail,midpointOpen}=report.takes
  if(opt('images')&&!args.some(a=>a.startsWith('--target='))){
    if(lensOpen&&lensDark)assert(lensOpen.clean.patch.lamp.mid>2*lensDark.clean.patch.lamp.mid)
    if(trail)assert(trail.clean.patch.toe.peak<trail.clean.patch.jamb.peak&&trail.clean.patch.toe.peak>.12)
    if(midpointOpen)assert(midpointOpen.clean.patch.toe.peak<midpointOpen.clean.peak)
  }
  if(opt('play')){
    const step=(n,k={},render=false)=>page.evaluate(([n,k,r])=>poolQA.step(n,k,r),[n,k,render])
    const place=(q,f)=>page.evaluate(async ([q,f])=>{
      await poolQA.place('L0',q,f,9,q[1])
      await poolQA.wait()
      return poolQA.step(2)
    },[q,f])
    // The completed state leaves both approaches free for the same
    // continuous crossing in either direction. No teleport at a threshold.
    report.traversals=[]
    const routes=[
      [[-6.61,1.2],[21.72,1.2],['desk','hall','gate']],
      [[10.56,1.2],[10.56,7.14],['hall','typing']],
    ]
    for(const [a,b,order] of routes)for(const dir of [1,-1]){
      const [[x,z],[tx,tz]]=dir===1?[a,b]:[b,a]
      const d=Math.hypot(tx-x,tz-z),count=Math.round(d*60/2.68)+4
      let state=await place([x,1.58,z,x,1.58,z-1],{l0C:1,l0Seen:1,l0Fuse:1,shadow:3})
      const rooms=[state.room]
      for(let i=0;i<count;i+=8){
        state=await step(Math.min(count-i,8),{forward:(z-tz)/d,right:(tx-x)/d},true)
        if(rooms.at(-1)!==state.room)rooms.push(state.room)
      }
      assert.deepEqual(rooms,dir===1?order:order.slice().reverse())
      assert(Math.hypot(tx-state.local.x,tz-state.local.z)<.28,JSON.stringify([tx,tz,state.local]))
      report.traversals.push({rooms,at:state.local})
    }
    // The stagger must start at the far end, even when backtracking.
    report.blackout=[]
    for(const dir of [1,-1]){
      await place([5.26,1.58,1.2,5.26+dir*10,1.4,1.2],{tape:1,copy:1})
      const start=await step(1,{use:true})
      assert.equal(start.clip.stage,'blackout')
      let tick=0
      const at=async sec=>{
        const dest=Math.round(60*sec),s=await step(dest-tick)
        tick=dest
        return s.clip
      }
      for(let j=0;j<6;j++){
        const state=await at(1.95+j*.69)
        assert(!state.porter.visible)
        assert(state.lamps.every((v,i)=>(dir===1?5-i:i)<=j?v<.001:v>.999))
      }
      const first=await at(6.8),hand=await at(9.07),clear=await at(10.9)
      assert(first.changed>.97&&first.porter.visible&&(first.porter.x-5.26)*dir>3)
      assert(hand.porter.visible&&Math.abs(hand.porter.x-5.26)<1.77)
      assert(clear.stage==='window'&&clear.gap===1&&!clear.porter.visible)
      report.blackout.push({dir,first:first.porter.x,close:hand.porter.x,gap:clear.gap})
    }
    console.log('Crossings',report.traversals.length,'blackout',report.blackout)
  }
  if(opt('profile')){
    report.profile={}
    for(const name of ['east','return','checkIn','axle','trail']){
      await page.evaluate(prepareTake,takes[name])
      await page.evaluate(()=>{poolQA.draw('dv');poolQA.play();poolQA.resetTiming()})
      await page.waitForFunction(()=>poolQA.state().samplesMs.length>=80,null,{timeout:30000})
      const stat=report.profile[name]=await page.evaluate(()=>{
        poolQA.pause()
        const s=poolQA.state(),t=s.samplesMs.slice(16).sort((a,b)=>a-b)
        const q=k=>+t[Math.ceil(k*t.length)-1].toFixed(2)
        return {p50:q(.5),p95:q(.95),max:q(1),frames:t.length,programs:s.programs,
          buffers:s.buffers,pass:s.passCount,calls:s.gpu.calls,tris:s.gpu.triangles,
          recoveries:s.recoveries,lost:s.lost}
      })
      assert(stat.frames>=64&&stat.p50>0&&!stat.recoveries&&!stat.lost)
      console.log(name,stat.p50,stat.p95,stat.calls,stat.tris)
    }
  }
  if(opt('loss')){
    const before=await page.evaluate(prepareTake,takes.routeR)
    await page.evaluate(()=>{
      const gl=document.querySelector('#screen').getContext('webgl2')
      const ext=gl.getExtension('WEBGL_lose_context')
      gl.canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),250),{once:true})
      ext.loseContext()
    })
    await page.waitForFunction(()=>poolQA.state().recoveries>0&&!poolQA.state().lost,null,{timeout:30000})
    const restored=report.restored=await page.evaluate(()=>{
      const s=poolQA.draw('clean')
      return {room:s.room,pose:s.pose,stage:s.clip.stage,gap:s.clip.gap,n:s.recoveries,light:inspectLight()}
    })
    assert.deepEqual([restored.room,restored.pose,restored.stage,restored.gap],[before.room,before.pose,'window',1])
    assert(restored.light.peak>.02&&restored.light.dark<.07&&!restored.light.hot)
    console.log('recovered',restored.n)
  }
  assert.deepEqual(failed,[])
  writeFileSync(folder+'/report.json',JSON.stringify(report,null,2))
}finally{await browser.close()}
