// Entry returns in the offline build. Drift across both sides using
// movement input, not teleport events. Optional --win --low --loss --profile.
import assert from 'node:assert/strict'
import {launch,local,errors} from '../browser.mjs'
import {reel,prepareTake} from '../reel.mjs'
import {modules} from '../import.mjs'
import {installMeter} from './linear.mjs'
const {frame,waters,drawdown,fileLeak,physics,measure,build}=await modules(`
  export {frame} from './src/v7/shared/world'
  export {waters,drawdown,build} from './src/v7/main/pools'
  export {fileLeak} from './src/v7/main/continuity'
  export {physics} from './src/v7/shared/physics'
  export {measure} from './src/v7/shared/survey'`)
const args=process.argv.slice(2),low=args.includes('--low'),win=args.includes('--win')
const floor='P−1',f=frame(floor)
const water=(y,zone=floor)=>zone+' water '+(frame(zone).oy+y).toFixed(3)
const sun=water(waters.sun.level),wet=water(fileLeak.level,'L0')
const deep=water(waters.abyss.level),shallow=water(waters.columns.level)
const full=water(waters.well.level),pumped=water(waters.well.level-drawdown)
const rig=await physics()
try{
  // The same opaque movement envelope still blocks interactions and
  // operator-lighting rays. Only the water test sees through its gaps.
  rig.add(floor,measure(build))
  const line=[...f.world(4.39,.74,-4.15),...f.world(4.39,.74,-3.51),.01]
  assert(!rig.line(...line)&&!rig.line(...line,true))
  assert(rig.line(...line,'water'))
  assert(!rig.line(...f.world(1.65,.74,-6.34),...f.world(1.65,.74,-5.1),.01,'water'))
}finally{rig.dispose()}
const shots=Object.fromEntries(reel(true).map(v=>[v.name,v]))
const extra={
  landingA:['L0',-39.1,-3.87,-7.17,-37.38,-3.93,-7.19,-5.45],
  turnA:['L0',-43.97,-3.87,-7.17,-44.275,-3.7,-4.81,-5.45],
  awayA:['L0',-29.4,1.58,1.2,-30.9,1.4,1.2],
  foldA:[floor,37.337,7.03,15.601,31.2,5.957,15.60,5.45],
  sideB:['L0',-13.937,.401,-33.215,-11.75,.02,-33.211,-1.3775],
  turnB:[floor,21.2,7.03,-16.58,18.85,6.92,-18.96,5.45],
  landingB:[floor,21.28,7.03,-2.18,21.29,6.65,-.13,5.45],
  stair01:['L0',-10.4,-1.175,-33.22,-4.4,-3.86,-21.96,-2.755],
  turn08:[floor,-20.32,1.58,-16.90,-20,1.05,-20.75],
  back08:[floor,-20.063,1.58,-19.45,-20,0,-14.782],
  deck02:[floor,4.387,1.58,-7.36,4.21,-.221,-3.118],
  deck2d:[floor,4.387,1.58,-7.36,4.21,-.221,-3.118,0,{drain:1}],
  high02:[floor,4.4,4.275,-15.5,4.4,-.056,.045,2.695],
  lane08:[floor,-21.514,1.58,-5.30,-21.56,.81,-6.96,0,{drain:1}],
  lockSide:[floor,12.98,1.58,14.26,14.8,.51,11.535],
  lockLow:[floor,12.52,.929,14.9,14.8,-.141,11.535],
  lane02:[floor,-8.236,-.525,.216,-4.49,-.96,.105,-2.105,{drain:1}],
  back03:[floor,18.182,1.58,-.934,12.517,.498,2.874],
  back3d:[floor,18.182,1.58,-.934,12.517,.498,2.874,0,{drain:1}],
}
for(const [name,[floor,...q]] of Object.entries(extra))shots[name]={name,floor,q}
// The identical pose can be restored from either end of a connector.
for(const name of ['poolFeed','archiveB']){
  const {floor:origin,q}=shots[name],id=name+'Return',dest=origin===floor?'L0':floor
  const a=frame(origin),b=frame(dest)
  const map=i=>b.local(...a.world(...q.slice(i,i+3)))
  shots[id]={name:id,floor:dest,q:[...map(0),...map(3),a.oy+q[6]-b.oy,q[7]]}
}
const expected={
  awayA:[],turnA:[],poolFeed:[sun],poolFeedReturn:[sun],landingA:[sun],sunlight:[sun],
  foldA:[],sideB:[shallow],stackB:[wet],archiveB:[wet],archiveBReturn:[wet],landingB:[wet],turnB:[],stair01:[full],
  deck02:[full],deck2d:[pumped],high02:[full],lane02:[pumped],drained:[pumped],
  back03:[sun,full],back3d:[sun,pumped],opening:[sun],lockSide:[sun],lockLow:[sun],gauge04:[],tap:[],
  lane08:[deep,shallow],arch08:[deep,shallow],threshold08:[deep,shallow],turn08:[deep],back08:[shallow]
}
const fields={
  poolFeed:{far:[514,460,639,492]},
  archiveB:{toe:[463,464,555,471],lamp:[583,649,599,664],field:[549,649,567,664]},
  threshold08:{far:[299,82,890,174],near:[321,551,834,785],tile:[402,225,758,335]},
  arch08:{far:[487,452,672,555]},deck2d:{remnant:[426,388,669,429]}
}
function measureView(patches){
  const a=poolQA,c=document.querySelector('#screen'),gl=c.getContext('webgl2')
  function read(enabled){
    a.culling(enabled)
    const s=a.draw('clean'),pixels=new Uint8Array(c.width*c.height*4)
    gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    return {s,pixels}
  }
  const all=read(false),trim=read(true),s=trim.s
  let max=0,mass=0,changed=0
  for(let i=0;i<all.pixels.length;i+=4){
    let e=0
    for(let k=i;k<i+3;k++)e=Math.max(e,Math.abs(all.pixels[k]-trim.pixels[k]))
    if(e>1)changed++
    max=Math.max(e,max);mass+=e
  }
  if(s.lost||s.recoveries||s.gpu.triangles>all.s.gpu.triangles||s.passCount!==all.s.passCount)
    throw Error('Visibility changed reflection selection')
  const {patch}=patches?inspectLight(patches):{}
  return {patch,planes:[s.lastPlane,s.secondPlane].filter(Boolean),count:s.passCount,room:s.room,
    active:s.active,area:s.returnArea,second:s.secondArea,programs:s.programs,triangles:s.gpu.triangles,
    calls:s.gpu.calls,full:all.s.gpu.triangles,samples:s.samples,n:c.width*c.height,max,mass,changed}
}
const tracks=[
  ['A','L0',[-44.2,-3.87,-7.2,-37.2,-4.13,-7.2,-5.45],'x',-79.25,'sun',sun],
  ['B',floor,[21.3,7.03,-16.1,21.3,6.42,1.1,5.45],'z',-14.39,'wet',wet],
  ['08',floor,[-20,1.58,-14.1,-20,.62,-20.3],'z',f.world(0,0,-19.36)[2],'abyss',deep],
  ['08 low',floor,[-20,.929,-15.25,-20,.048,-16.79],'z',f.world(0,0,-19.36)[2],'abyss',deep],
  ['02',floor,[4.4,1.58,-7.85,4.4,.705,-4.29],'z',f.world(0,0,-4.52)[2],'well',full],
  ['02 pumped',floor,[4.4,1.58,-7.85,4.4,-.27,-3.44,0,{drain:1}],'z',f.world(0,0,-4.52)[2],'well',pumped],
  ['25',floor,[-8.65,-.525,.05,-4.48,-1.211,.05,-2.105,{drain:1}],'x',f.world(-3.66,0,0)[0],'well',pumped]
]
async function walk([name,floor,q,axis,goal,room,plane]){
  const a=poolQA
  await a.place(floor,q.slice(0,6),q[7]||{},5,q[1]-(q[6]||0))
  await a.wait()
  const start=a.draw('dv'),home=start.pose[axis],dir=Math.sign(goal-home)
  let s=start,count=0,mixed=0,peak=0,rise=0,joins=[],max=0
  const names=[s.room],crouch=name.endsWith('low')
  for(const [to,forward,want] of [[goal,1,room],[home,-1,start.room]]){
    const sign=dir*forward
    for(let step=0;(to-s.pose[axis])*sign>.021;step++){
      if(step>660)throw Error(name+' blocked at '+JSON.stringify(s.pose))
      const old=s
      s=await a.step(1,{forward,crouch,sprint:name==='B'},true)
      if(s.lost||!s.ground||s.passCount>2||s.lastPlane!==plane)
        throw Error(name+' return missing '+JSON.stringify([s.pose,s.room,s.lastPlane,s.secondPlane]))
      const other=axis==='x'?'z':'x'
      max=Math.max(max,Math.abs(s.pose[other]-start.pose[other]))
      rise=Math.max(rise,Math.abs(s.pose.y-old.pose.y))
      peak=Math.max(peak,s.gpu.triangles);count++
      if(s.secondPlane)mixed++
      if(old.room!==s.room)names.push(s.room)
      if(old.secondPlane!==s.secondPlane)joins.push(+s.pose[axis].toFixed(3))
    }
    if(s.room!==want)throw Error(name+' arrived at '+s.room+' instead of '+want)
  }
  return {name,count,mixed,joins,names,peak,rise,max}
}
async function sweep(){
  const a=poolQA,start=a.draw('dv'),interval=[],submit=[],mark={...window.changes}
  let triangles=0,calls=0,pairs=0,last
  for(let i=0;i<88;i++){
    const tick=await new Promise(requestAnimationFrame),t=performance.now()
    a.point({yaw:start.pose.yaw+.839*Math.sin(i*.126)})
    const s=await a.step(1,{},true)
    if(s.lost||s.programs!==start.programs||s.passCount>2)throw Error('unstable return sweep')
    if(i>=16){interval.push(tick-last);submit.push(performance.now()-t)}
    triangles=Math.max(triangles,s.gpu.triangles);calls=Math.max(calls,s.gpu.calls)
    if(s.secondPlane)pairs++
    last=tick
  }
  const stats=v=>[.5,.95,1].map(t=>+v.sort((a,b)=>a-b)[Math.floor((v.length-1)*t)].toFixed(2))
  return {triangles,calls,pairs,interval:stats(interval),submit:stats(submit),
    targets:changes.createFramebuffer-mark.createFramebuffer,links:changes.linkProgram-mark.linkProgram}
}
async function loss(){
  const a=poolQA,g=document.querySelector('#screen').getContext('webgl2'),ext=g.getExtension('WEBGL_lose_context')
  const first=a.draw('clean'),before=a.image(),start=performance.now()
  g.canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),174),{once:true})
  ext.loseContext()
  while(a.state().recoveries===first.recoveries||g.isContextLost()||a.state().lost){
    if(performance.now()-start>36000)throw Error('restore timeout')
    await new Promise(requestAnimationFrame)
  }
  const s=a.draw('clean')
  return {same:before===a.image(),planes:[s.lastPlane,s.secondPlane],ms:Math.round(performance.now()-start)}
}
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
  await page.addInitScript(({win,low})=>{
    if(win){
      Object.defineProperty(navigator,'platform',{get:()=> 'Win32'})
      Object.defineProperty(navigator,'deviceMemory',{get:()=>low?4:8})
    }
    const gl=WebGL2RenderingContext.prototype
    window.changes={createFramebuffer:0,linkProgram:0}
    for(const key of Object.keys(changes)){
      const call=gl[key]
      gl[key]=function(...args){changes[key]++;return call.apply(this,args)}
    }
  },{win,low})
  const errorsSeen=errors(page)
  await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(low&&!win?'&low':''))
  await page.waitForFunction(()=>window.poolQA,null,{timeout:45000})
  await page.evaluate(installMeter)
  const state=await page.evaluate(()=>poolQA.state())
  if(low)assert(state.low&&!state.hdr)
  if(low||win)assert.equal(state.samples,0)
  const result={}
  for(const [name,planes] of Object.entries(expected)){
    await page.evaluate(prepareTake,shots[name])
    const r=result[name]=await page.evaluate(measureView,fields[name])
    console.log(name,r.room,r.planes,r.triangles,r.calls,r.max,r.changed,r.patch?JSON.stringify(r.patch):'')
    assert.equal(r.count,planes.length,name+' return count')
    assert.deepEqual(r.planes,planes,name+' return receiver')
    assert.equal(+!!r.area,+!!r.count)
    assert.equal(+!!r.second,+(r.count===2))
    assert(r.max<=1||r.samples>1&&r.changed<=.0001*r.n&&r.max<=48&&r.mass<=.00035*r.n,
      'culling difference '+name+' '+JSON.stringify(r))
    if(['awayA','turnA','foldA','turnB'].includes(name))assert(r.active.includes('L0')&&r.active.includes(floor))
    if(r.patch?.far){
      const p=r.patch.far
      assert(p.q95>p.q05*3.2&&p.q95>.38&&p.ripple>.044,name+' flat return')
    }
    if(name==='threshold08')assert(r.patch.near.mean>.083&&r.patch.tile.mean>.07)
    if(name==='archiveB')assert(r.patch.lamp.q95>1.6*r.patch.field.q95&&r.patch.toe.mean<.03,
      'missing return or bright rim on wet vinyl')
  }
  if(args.includes('--play'))for(const track of tracks){
    const r=await page.evaluate(walk,track)
    console.log('walk',JSON.stringify(r))
    assert(r.rise<=.075&&r.max<.052)
    assert.deepEqual(r.names,[r.names[0],track[5],r.names[0]])
    if(r.name.startsWith('08'))assert(r.mixed>6&&r.joins.length===2)
    else assert.equal(r.mixed,0,'looked through a deck on '+r.name)
  }
  if(args.includes('--profile'))for(const name of ['poolFeed','archiveB','arch08','deck2d']){
    await page.evaluate(prepareTake,shots[name])
    const r=await page.evaluate(sweep)
    console.log('sweep',name,JSON.stringify(r))
    assert.equal(r.targets+r.links,0)
    if(name==='arch08')assert(r.pairs>20)
  }
  if(args.includes('--loss')){
    await page.evaluate(prepareTake,shots.threshold08)
    const r=await page.evaluate(loss)
    console.log('restore',JSON.stringify(r))
    assert(r.same);assert.deepEqual(r.planes,[deep,shallow])
  }
  assert.deepEqual(errorsSeen,[])
}finally{await browser.close()}
