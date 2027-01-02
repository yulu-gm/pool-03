// P−1, 01 and shallow hall. --images [pose ...] captures the offline
// package. --play / --profile / --loss / --sun / --cull exercise the offline game.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync,statSync} from 'node:fs'
import {modules} from '../import.mjs'
import {launch,local,errors} from '../browser.mjs'
import {groups} from '../cameras.mjs'
import {installMeter} from './linear.mjs'
const {build,measure,charts,layout,physics,frame,roomAt,waters,links,flights,liquidId}=await modules(`
  export {build,waters} from './src/v7/main/pools'
  export {build as flights} from './src/v7/main/flights'
  export {measure} from './src/v7/shared/survey'
  export {layout} from './src/v7/shared/print-layout'
  export {charts} from './src/v7/shared/charts'
  export {physics} from './src/v7/shared/physics'
  export {frame,roomAt,links} from './src/v7/shared/world'
  export {liquidId} from './src/v7/main/pools/optics'
`)
const args=process.argv.slice(2)
const opt=k=>args.includes('--'+k),arg=k=>args.find(s=>s.startsWith('--'+k+'='))?.slice(k.length+3)
const mode=args.filter(s=>!s.startsWith('--'))
const images=opt('images'),win=opt('win'),low=opt('low')
const folder=arg('out')||('board'+(low?'-low':'')+(win?'-win':''))
assert(/^[\w-]+$/.test(folder))
const dest='checks/v7/'+folder,file=arg('target')||'dist/POOL-03-V7.html'
const f=frame('P−1'),survey=measure(build),metric=charts(survey)
const marks=[...new Map(survey.parts.filter(p=>p.mat.mark).map(p=>[p.mat.mark.key,p.mat.mark])).values()]
const chart=layout(marks,low)
const {deck,columns}=groups['P−1']
const plates=Object.fromEntries(Object.entries(waters).map(([id,w])=>[id,'P−1 water '+(f.oy+w.level).toFixed(3)]))
const up=(x,z,u,y,v,h=1.58)=>[x,h+2.695,z,u,y,v,2.695]
const shots={
  deck,columns,
  aisleCam:[-33.025,1.58,-10.467,-16.315,1.139,-11.932],
  stairCam:[-3.034,1.58,-9.389,6.937,2.456,-12.373],
  reveal01:[4.392,1.58,-6.981,6.711,1.651,-12.412],
  arc01:[4.387,1.58,-4.951,3.627,1.806,-10.385],
  hatch01:[11.002,1.58,-9.326,12.136,1.091,-11.145],
  return01:[11.716,.95,-10.423,12.592,.938,-11.123],
  drain01:[8.954,.95,-9.944,9.656,.076,-10.998],
  exit01:[11.27,1.58,-7.57,-3.04,1.731,-12.34],
  clerestory01:[9.797,1.58,-7.449,14.462,3.604,-9.232],
  grate01:[13.618,.95,-7.744,14.26,.235,-9.482],
  stack01:[13.874,1.58,-15.526,13.9,1.622,-16.999],
  cleanout01:[13.808,.95,-15.726,13.871,.55,-16.864],
  underside01:[-1.937,1.58,-14.658,3.964,1.546,-15.771],
  turn01:[-.97,1.58,-16.433,.061,1.837,-16.535],
  steps01:[.419,.95,-13.318,1.53,.551,-14.052],
  nose01:[1.18,1.58,-11.431,2.927,.921,-12.771],
  overhead01:[-4.481,1.58,-14.605,-2.878,2.716,-15.811],
  borrow01:up(11.072,-13.676,14.442,4.061,-13.927),
  sash01:up(12.706,-13.827,14.422,4.294,-14.406),
  returnB01:up(7.342,-12.839,10.328,4.114,-17.341),
  penumbra01:up(11.627,-13.122,10.243,2.797,-15.728),
  sunCorner01:up(11.917,-13.729,10.162,2.784,-16.327),
  footpath01:up(11.006,-16.028,10.663,2.773,-16.991,.95),
  cornerPier:[13.904,.95,-15.441,13.382,.008,-16.869],
  approach01:[-.462,.95,-12.264,1.492,.128,-13.514],
  hinge01:[12.279,.95,-10.339,11.668,.872,-11.12],
  threshold01:up(9.473,-15.687,9.01,3.763,-17.199),
  balcony01:up(10.261,-16.281,-2.384,3.519,-13.412),
  above01:up(8.968,-12.43,1.685,.423,-12.127),
  diving01:up(-.827,-15.603,-3.599,3.396,-15.666),
  rope01:up(-2.809,-15.882,-3.582,3.183,-15.744,.95),
  socket01:up(-2.944,-15.126,-3.43,2.788,-14.55,.95),
  casement01:up(-2.524,-15.383,6.93,3.94,-15.311),
  toward08:[-20.369,1.58,-7.213,-19.434,1.686,-17.126],
  toward25:[-19.819,1.58,-16.193,-21.62,1.534,-5.949],
  arch08:[-20.53,1.58,-13.273,-19.745,1.526,-17.634],
  pier08:[-20.528,.95,-12.971,-21.428,.171,-14.114],
  sign08:[-17.742,1.58,-15.95,-18.063,1.562,-17.136],
  flood25:[-21.81,.95,-6.951,-21.176,.027,-5.938],
  flooded01:[-6.943,1.58,-11.388,-28.351,1.205,-11.519],
  weep01:[-7.827,.95,-10.076,-8.578,.149,-8.971],
  shallow01:[-6.987,.95,-11.652,-5.888,.109,-10.748],
  reverse01:[-4.726,1.58,-11.421,-14.431,1.481,-11.763],
  colonnade:[-21.292,1.58,-11.781,-36.209,1.477,-11.587],
  capital:[-22.648,1.58,-12.423,-21.694,3.994,-14.118],
  poolVent:[-25.382,1.58,-7.252,-23.116,2.396,-5.865],
  arcade:[-32.465,1.58,-7.645,-36.195,1.717,-15.091],
  shallows:[-31.655,1.58,-10.327,-36.396,1.767,-12.435],
  soffit:[-34.182,1.58,-11.42,-37.351,3.064,-12.097],
  pane:[-35.931,1.58,-12.491,-37.199,2.535,-13.189],
  cobble:[-36.194,.95,-11.368,-37.173,.111,-11.836],
  scupper:[-36.193,.95,-13.892,-37.195,.498,-14.4],
  eyelet:[-24.37,.95,-12.846,-24.848,1.094,-13.644],
  outlet:[-21.954,.95,-10.63,-21.91,.004,-11.514],
  westPier:[-35.47,.95,-9.475,-34.687,.176,-8.894],
  northBay:[-34.86,1.58,-15.424,-12.495,1.184,-16.103],
  southBay:[-8.814,1.58,-7.589,-30.694,1.01,-7.23],
  aisle:[-23.328,.95,-9.532,-21.411,.423,-10.04],
  twoRows:[-27.598,1.58,-15.871,-23.979,1.871,-9.616],
  paired:[-14.844,.95,-11.193,-8.012,.64,-11.732]
}
const near=(a,b,t=.0001)=>Math.abs(a-b)<t
const world=([x,y,z])=>f.pose({x,y,z,yaw:0,pitch:0})
const rig=await physics(),checks={}
function construction(){
  const boxes=survey.parts.filter(p=>p.kind==='box').map(p=>{
    const e=p.matrix.elements
    const radius=i=>(Math.abs(e[i])+Math.abs(e[i+4])+Math.abs(e[i+8]))/2
    return {p,x:e[12],y:e[13],z:e[14],w:radius(0),h:radius(1),d:radius(2)}
  })
  const source=survey.lights.filter(q=>q.id==='01 eastern light')
  // Both side windows see the same exterior sun. The prismatic
  // rooflights bend that incident direction at their two interfaces.
  const solar=survey.lights.find(q=>q.id==='03 / 0').sun
  const roofs=survey.lights.filter(q=>['02 rooflight','08 roof'].includes(q.id))
  assert.equal(roofs.length,14)
  for(const roof of roofs){
    const [x,h,z]=roof.sun,cos=Math.cos(.24),sin=Math.sin(.24)
    // Trace the outgoing ray back up through the 13.75° ribs.
    const tangent=z*cos-h*sin
    const normal=Math.sqrt(1.493**2-x*x-tangent*tangent)
    const rz=sin*normal+cos*tangent
    const air=[x,Math.sqrt(1-x*x-rz*rz),rz]
    assert(air.every((v,i)=>near(v,solar[i],.00001)),'Exterior sun differs above '+roof.id)
    assert(h>solar[1]&&roof.sunPower*h<=6.13*solar[1],'Roof glazing must not amplify sunlight')
  }
  assert.equal(source.length,2)
  for(const light of source){
    assert(light.fixedSun&&light.normal[0]<-.999)
    assert(light.sun.every((v,i)=>near(v,solar[i])),'01 must see the same exterior sun as 02 and 03')
    const cover=boxes.filter(b=>b.p.mat.mat==='sky'&&near(b.x,14.641)&&Math.abs(b.z-light.z)<light.w/2)
    assert.equal(cover.length,6)
    assert(cover.every(b=>near(2*b.d,.78)&&near(b.y,light.y)))
  }
  // Test the actual rendered boundary at two heights, through all three
  // sills and both corners of each. Neither a line on the tile nor a
  // collision-only proxy constitutes a watertight wall.
  const w=waters.columns
  const ring=boxes.filter(b=>b.y<.29&&b.y+b.h>w.level&&b.y-b.h<.018&&
    b.x+b.w>w.l-.02&&b.x-b.w<w.r+.02&&b.z+b.d>w.t-.02&&b.z-b.d<w.b+.02)
  let water=0
  const closed=(x,z)=>{
    for(const y of [.018,w.level+.004]){
      assert(ring.some(b=>Math.abs(b.x-x)<b.w+.00001&&Math.abs(b.z-z)<b.d+.00001&&
        Math.abs(b.y-y)<b.h+.00001),'open edge at '+[x,y,z])
      water++
    }
  }
  for(let i=0;i<=3260;i++){
    const x=w.l+(w.r-w.l)*i/3260
    closed(x,w.t);closed(x,w.b)
  }
  for(let i=0;i<=1310;i++){
    const z=w.t+(w.b-w.t)*i/1310
    closed(w.l,z);closed(w.r,z)
  }
  const drains=survey.parts.filter(p=>p.mat.mark?.key==='pool:rinse outlet')
  assert.equal(drains.length,3)
  for(const p of drains)assert.equal(liquidId(p,'P−1'),3)
  const stacks=survey.solids.filter(b=>b.id==='01-stack')
  assert.equal(stacks.length,2)
  assert(Math.abs(stacks[0].x-stacks[1].x)>(stacks[0].w+stacks[1].w)/2+.125)
  const tie=boxes.filter(b=>near(b.y,2.107)&&near(b.h,.011)&&b.p.mat.mat==='rubber')
  assert.equal(tie.length,4)
  for(const t of tie){
    assert(boxes.some(b=>near(b.y+b.h,t.y-t.h)&&Math.abs(b.x-t.x)+t.w<b.w&&Math.abs(b.z-t.z)+t.d<b.d))
    assert(boxes.some(b=>near(b.y-b.h,t.y+t.h)&&Math.abs(b.x-t.x)+t.w<b.w&&near(b.z,t.z)&&b.d>.152))
  }
  const boots=survey.solids.filter(b=>b.id==='rinse-boot')
  assert.equal(boots.length,18)
  const cuts=[]
  for(const p of boots){
    assert(near(p.w,.919)&&near(p.d,.919)&&near(p.y,p.h/2))
    const base=boxes.find(b=>near(p.x,b.x)&&near(p.z,b.z)&&near(b.w,p.w/2)&&near(b.d,p.d/2)&&b.h>w.level)
    const shaft=boxes.find(b=>near(p.x,b.x)&&near(p.z,b.z)&&near(b.w,.44)&&near(b.d,.44)&&b.h>1.73)
    assert(base&&shaft)
    for(const part of [base,shaft]){
      const pitch=.1016*Math.round(part.p.mat.scale*1024)/1024
      for(const v of [part.x-part.w,part.x+part.w,part.z-part.d,part.z+part.d]){
        const d=Math.abs(v-Math.round(v/pitch)*pitch)
        assert(d>=.019,'narrow corner cut at '+[v,pitch])
        cuts.push(d)
      }
    }
    assert(survey.solids.some(b=>b.id==='shallow-pier'&&near(p.x,b.x)&&near(p.z,b.z)&&near(b.y-b.h/2,p.h)))
  }
  const beams=boxes.filter(b=>b.p.mat.mat==='plaster'&&near(b.y+b.h,5.45)&&b.d>5.6&&b.h>.18)
  assert.equal(beams.length,4)
  const lintel=survey.solids.find(s=>s.id==='lintel:deckwet')
  for(const b of beams){
    assert(near(b.z-b.d,-17.13)&&near(b.z+b.d,-5.86))
    assert(Math.abs(lintel.x-b.x)>lintel.w/2+b.w,'beam intersects B frame')
  }
  const sockets=survey.solids.filter(b=>b.id==='rinse-clevis')
  assert.equal(sockets.length,4)
  for(const s of sockets){
    const z=boots.find(b=>near(b.x,s.x)&&Math.abs(s.z-b.z)<.7)?.z
    assert(near(Math.abs(s.z-z),.44+s.d/2),'floating eye')
  }
  const rails=survey.solids.filter(s=>s.id==='01-additional-rail')
  assert.equal(rails.length,1)
  assert(rails[0].w>5.14&&near(rails[0].y-rails[0].h/2,2.695))
  const anchors=boxes.filter(b=>near(b.y,2.697)&&near(b.w,.08)&&near(b.z,-14.563))
  assert.equal(anchors.length,4)
  for(const b of anchors)
    assert(b.z+b.d< -14.4&&b.x+b.w<6.65,'rail foot outside slab')
  return {water,boots:boots.length,drains:drains.length,stacks:stacks.length,bearings:tie.length,
    beams:beams.length,corners:cuts.length,shortestMM:+(Math.min(...cuts)*1e3).toFixed(2)}
}
function walk(){
  const local=p=>f.local(p.x,p.y,p.z).map(v=>Number(v.toFixed(3)))
  const line=(a,b)=>rig.line(...f.world(...a),...f.world(...b))
  let metres=0,samples=0,impacts=0,rays=0,rise=0
  function both(route,crouch=false){
    for(const path of [route,[...route].reverse()]){
      const p=world(path[0])
      assert(rig.canStand(p),'bad start '+path[0])
      for(const item of path.slice(1)){
        const {x,z}=p,t=world(item)
        const d=Math.hypot(x-t.x,z-t.z),n=Math.ceil(d/.038)
        metres+=d
        for(let i=1;i<=n;i++){
          const a=x+(t.x-x)*i/n,b=z+(t.z-z)*i/n,y=p.y
          rig.move(p,a-p.x,b-p.z,crouch)
          assert(Math.hypot(p.x-a,p.z-b)<.004,'obstruction on way to '+item+' at '+local(p))
          rise=Math.max(rise,Math.abs(p.y-y));samples++
        }
        assert(near(t.y,p.y,.006),'wrong landing '+item+' at '+local(p))
      }
    }
  }
  const walk=(...rows)=>rows.map(([x,z])=>[x,0,z])
  const landing=(...rows)=>rows.map(([x,z])=>[x,2.695,z])
  for(const sign of [-1,1]){
    const back=-11.52+sign*4.43
    both(walk([-35.944,-11.52],[-35.944,back],[-7.076,back],[-7.076,-11.52]))
    for(const offset of [-.526,0,.526]){
      const x=(sign<0?-20:-21.56)+offset
      const z=sign<0?-18.673:-4.538
      both(walk([x,back],[x,z]),offset>0)
    }
  }
  for(const d of [-.54,0,.54]){
    both(walk([-36.311,-11.52+d],[.074,-11.52+d]))
    const exit=links.B.path.slice(0,2).map(p=>f.local(...p))
    both([[.109,0,-13.14+d],...landing([7.743,-13.14+d],[10.4,-13.14+d]),...exit],d<0)
    both(landing([10.4,-15.647+d],[-2.89,-15.647+d]))
  }
  both(walk([-.976,-16.435],[-.976,-10.659],[13.842,-10.659],[13.842,-16.084]))
  both(walk([1.081,-15.75],[3.901,-15.75]))
  for(const short of [false,true]){
    for(const [start,direction,axis,stop]of [
      [[14.085,0,-15.42],[0,-2.4],2,-16.303],
      [[13.66,0,-15.42],[0,-2.4],2,-16.41],
      [[12.19,0,-10.423],[0,-1.671],2,-10.801],
      [[-2.908,2.695,-15.42],[-1,0],0,-3.267],
      [[-34.56,0,-11.52],[0,3.45],2,-9.649],
      [[-24.81,0,-11.52],[0,-3.45],2,short?-13.34:-13.274]
    ]){
      const p=world(start),end=world([start[0]+direction[0],start[1],start[2]+direction[1]])
      rig.move(p,end.x-p.x,end.z-p.z,short)
      const at=local(p)
      assert(near(at[axis],stop,.042),'bad stop '+at+' vs '+stop+' crouch='+short)
      impacts++
    }
    for(let k=0;k<53;k++){
      const x=1.42+k*.096
      const p=world([x,2.695,-15.421])
      rig.move(p,0,1.423,short)
      assert(near(local(p)[2],-14.904,.012),'open high rail '+local(p))
      impacts++
    }
  }
  for(const [x,z,side]of [[-5.72,-11.52,true],[-20,-17.28,false],[-21.56,-5.76,false]]){
    for(const y of [.456,.95,1.58])for(let j=-28;j<=28;j++){
      const d=j*.05
      const a=side?[x-.48,y,z+d]:[x+d,y,z-.48]
      const b=side?[x+.48,y,z+d]:[x+d,y,z+.48]
      for(const [start,end]of [[a,b],[b,a]]){
        assert.equal(line(start,end),Math.abs(d)<1.04,'portal sight at '+start+' to '+end)
        rays++
      }
    }
  }
  // The face of the landing hides the cleanouts. The service pocket
  // can be watched through the opening between its two bearings. Both
  // paths remain open under the board when the operator crouches.
  for(const h of [.95,1.58]){
    for(const [a,b,open]of [
      [[-1.024,-15.621],[2.951,-15.621],false],
      [[-1.024,-14.487],[1.126,-14.487],true],
      [[1.122,-15.651],[3.934,-15.651],true],
      [[11.057,-8.947],[13.882,-15.988],false],
      [[13.763,-8.947],[13.763,-15.988],true],
      [[-25.902,-14.14],[-23.674,-14.14],false],
      [[-25.902,-11.52],[-23.674,-11.52],true],
      [[-25.902,-8.9],[-23.674,-8.9],false],
      [[-35.917,-12.311],[-38,-12.311],false]
    ])for(const [u,v]of [[a,b],[b,a]]){
      assert.equal(line([u[0],h,u[1]],[v[0],h,v[1]]),open,'line at '+[u,h,v])
      rays++
    }
  }
  assert(rise<.17)
  return {metres:Number(metres.toFixed(3)),samples,impacts,rays,rise:Number(rise.toFixed(5))}
}
try{
  rig.add('P−1',survey)
  rig.add('flights',measure(flights))
  rig.sync({})
  const issues=[]
  for(const [key,[x,,z,,,,y=0]]of Object.entries(shots)){
    const p=world([x,y,z]),h=rig.support(p.x,p.y,p.z)?.y
    if(!near(h,p.y,.003)||!rig.canStand(p)||!roomAt('P−1',x,z))issues.push([key,x,y,z,h-p.y])
  }
  assert.deepEqual(issues,[])
  checks.shell=construction()
  checks.walk=walk()
  console.log(checks)
  console.log(Object.keys(shots).length,'poses',survey.parts.length,'parts',metric.width,metric.height,metric.checksum,chart.w,chart.h,chart.scale)
}finally{rig.dispose()}
if(!images&&!opt('play')&&!opt('profile')&&!opt('loss')&&!opt('sun')&&!opt('cull'))process.exit()
mkdirSync(dest,{recursive:true})
const report={file,bytes:statSync(file).size,shots:{}}
if(!arg('target'))Object.assign(report,{checks,atlas:[metric.width,metric.height,metric.checksum],print:[chart.w,chart.h,chart.scale]})
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
  if(win)await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=> 'Win32'}))
  if(opt('serial'))await page.addInitScript(()=>{
    const gl=WebGL2RenderingContext.prototype,fn=gl.getExtension
    gl.getExtension=function(key){return key==='KHR_parallel_shader_compile'?null:fn.call(this,key)}
  })
  const faults=errors(page)
  await page.goto(local(file)+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA,null,{timeout:42000})
  await page.evaluate(installMeter)
  report.renderer=await page.evaluate(()=>{
    const g=document.querySelector('#screen').getContext('webgl2')
    const {low,hdr,samples}=poolQA.state()
    const debug=g.getExtension('WEBGL_debug_renderer_info')
    return {low,hdr,samples,platform:navigator.platform,
      driver:g.getParameter(debug?.UNMASKED_RENDERER_WEBGL??g.RENDERER),
      multi:!low&&!!g.getExtension('WEBGL_multi_draw'),parallel:!!g.getExtension('KHR_parallel_shader_compile')}
  })
  for(const [name,q]of Object.entries(shots)){
    if(mode.length&&!mode.includes(name))continue
    if(!images&&!opt('cull')&&!mode.length&&!['deck','columns','stack01','flooded01','pier08','diving01','toward08'].includes(name))continue
    const sample=await page.evaluate(async({q,name})=>{
      const a=window.poolQA
      await a.place('P−1',q.slice(0,6),q[7]||{},5,q[1]-(q[6]||0))
      await a.wait()
      const s=a.draw('clean'),areas={centre:[478,325,644,541]}
      const {ev,peak,dark,patch,hdr}=inspectLight(areas)
      return {room:s.room,gpu:s.gpu,shading:s.lastPlane,programs:s.programs,mem:s.buffers,stats:s.stats.find(x=>x.id==='P−1'),ev,peak,dark,patch,hdr}
    },{name,q})
    report.shots[name]={q,...sample}
    if(!arg('target'))assert.equal(sample.stats.checksum,metric.checksum,'stale P−1 bake')
    console.log(name,sample.room,sample.gpu.triangles,sample.gpu.calls,sample.ev,sample.peak,sample.patch.centre.mid)
    if(images)for(const v of opt('one')?['clean']:['clean','dv','clay']){
      const png=await page.evaluate(mode=>{poolQA.draw(mode);return mode==='dv'?null:poolQA.image()},v)
      const path=dest+'/'+name+'-'+v+'.png'
      if(png)writeFileSync(path,Buffer.from(png.split(',')[1],'base64'))
      else await page.screenshot({path})
    }
    if(opt('cull')){
      // Read the live framebuffer twice without changing the player, sun
      // or water simulation. The low and Win32 paths are single-sampled.
      const r=await page.evaluate(()=>{
        const a=window.poolQA
        const c=document.querySelector('#screen'),g=c.getContext('webgl2'),n=c.width*c.height
        const draw=enabled=>{
          a.culling(enabled)
          const s=a.draw('clean'),pixels=new Uint8Array(n*4)
          g.readPixels(0,0,c.width,c.height,g.RGBA,g.UNSIGNED_BYTE,pixels)
          return {pixels,triangles:s.gpu.triangles,planes:s.passCount,targets:[s.lastPlane,s.secondPlane],samples:s.samples}
        }
        const before=draw(false),after=draw(true)
        let changed=0,max=0,mass=0
        for(let j=0;j<n*4;j+=4){
          let e=0
          for(let k=0;k<3;k++)e=Math.max(e,Math.abs(before.pixels[j+k]-after.pixels[j+k]))
          if(e>1)changed++
          max=Math.max(e,max);mass+=e
        }
        return {n,max,changed,mass,samples:after.samples,planes:after.planes,targets:after.targets,full:before.triangles,visible:after.triangles}
      })
      sample.cull=r
      assert(r.planes<=2&&r.visible<=r.full)
      if(r.planes===2)assert.deepEqual(r.targets,[sample.room==='deck'?plates.well:plates.abyss,plates.columns],'unexpected pair at '+name)
      if(name==='arch08')assert.equal(r.planes,2,'missing water through 08')
      assert(r.max<=1||r.samples>1&&r.changed<=.0001*r.n&&r.max<=48&&r.mass<=.00035*r.n,
        'culling difference '+name+' '+JSON.stringify(r))
    }
    assert.deepEqual(faults,[])
  }
  if(opt('play')){
    // Start on the dry north return and follow physical input to both
    // ends of the high board. The wet walk also works with 02 still full.
    report.tours=await page.evaluate(async()=>{
      const a=window.poolQA,results=[]
      for(const drain of [0,1]){
        const start=drain?[-21.56,-4.684,'lane']:[4.4,-4.811,'well']
        const route=drain?
          [[-21.56,-6.659],[-20.021,-6.928],[-20.021,-11.52],[-3.496,-11.52],[.054,-11.52]]:
          [[4.4,-7.633],[.054,-8.82],[.054,-11.52]]
        const path=[...route,[.054,-13.14],[8.37,-13.14],[10.4,-13.14],[10.4,-18.41],
          [10.4,-15.699],[-2.935,-15.699],[9.608,-15.699],[9.608,-13.14],[.054,-13.14],
          [.054,-11.52],[-20,-11.52],[-20,-18.64],[-20,-11.52],[-35.982,-11.52]]
        await a.place('P−1',[start[0],1.58,start[1],start[0],1.58,-10],{drain,tape:1},5)
        let s=await a.wait()
        let ticks=0,metres=0,rise=0,highest=-1,frames=0
        const rooms=[s.room]
        for(const [x,z]of path){
          let stuck=0,previous=Infinity
          for(;;){
            const u=x-s.local.x,v=z-s.local.z,d=Math.hypot(u,v)
            if(d<.099)break
            if(d<previous-.003)stuck=0
            else if(++stuck>35)throw Error('stalled '+JSON.stringify({x,z,pose:s.local}))
            previous=d
            const last=s.local
            const draw=++ticks%31===0
            if(draw)frames++
            s=await a.step(1,{forward:Math.min(1,d*2.43),sprint:!!drain,dx:s.pose.yaw-Math.atan2(u,-v)},draw)
            if(s.tag==='B'&&rooms.at(-1)!=='B')s=await a.wait()
            if(s.room!==rooms.at(-1))rooms.push(s.room)
            if(s.lost||s.floor!=='P−1'||s.under||s.flags.drain!==drain)throw Error('unexpected floor, state or context')
            rise=Math.max(rise,Math.abs(last.y-s.local.y))
            highest=Math.max(highest,s.local.y)
            metres+=Math.hypot(last.x-s.local.x,last.z-s.local.z)
          }
        }
        results.push({drain,ticks,frames,rooms,rise,highest,metres})
      }
      return results
    })
    console.log('walk',report.tours)
    // Unassisted streaming, both ways. Start farther than the preload
    // radius. Enter both landings on foot and let each old floor unload.
    report.crossings=await page.evaluate(async link=>{
      const a=window.poolQA,path=link.path.map(([x,,z])=>[x,z])
      const flags={drain:1,tape:1,tracks:1}
      const [x,y,z]=link.a.local
      let s=await a.place('P−1',[x,y+1.58,z+4.14,x,y+1.58,z],flags,5,1.58)
      a.draw('dv')
      const summary=[]
      for(const reverse of [false,true]){
        const end=reverse?link.a:link.b
        if(s.active.includes(end.f))throw Error('unexpected live landing '+end.f)
        const route=reverse?[...path].reverse():path.slice()
        route.push([end.world[0],end.world[2]+(reverse?4.14:5.71)])
        let rise=0,onStair=0,peak=0,frames=0,ticks=0,request=0,resident=0,metres=0
        async function step(input){
          const old=s.pose
          s=await a.step(1,input)
          ticks++
          metres+=Math.hypot(s.pose.x-old.x,s.pose.z-old.z)
          if(s.tag==='B')onStair++
          if(s.lost||!s.ground||!s.flags.tracks||!s.flags.drain)throw Error('invalid B state')
          rise=Math.max(rise,Math.abs(s.pose.y-old.y))
          peak=Math.max(peak,s.active.length)
          if(!request&&s.wanted.includes(end.f))request=performance.now()
          if(!resident&&s.active.includes(end.f))resident=performance.now()
          if(ticks%8===0||request&&!resident){
            await new Promise(requestAnimationFrame)
            a.renderFrame()
            frames++
          }
        }
        for(const [u,v]of route){
          let misses=0,prev=Infinity
          for(;;){
            const dx=u-s.pose.x,dz=v-s.pose.z,d=Math.hypot(dx,dz)
            if(d<.11)break
            if(d<prev-.002)misses=0
            else if(++misses>43)throw Error('blocked B '+JSON.stringify(s.pose))
            prev=d
            await step({sprint:true,forward:Math.min(1,d*3.1),dx:s.pose.yaw-Math.atan2(-dx,-dz),dy:s.pose.pitch})
          }
        }
        for(let k=0;k<40;k++)await step({})
        if(!request||!resident||!onStair||s.floor!==end.f||s.room!==end.room||
           s.active.length!==2||!s.active.includes('flights')||rise>.221||peak>3)
          throw Error('missed B streaming handoff '+JSON.stringify({s:s.floor,room:s.room,active:s.active,request,resident,onStair,rise}))
        summary.push({floor:s.floor,room:s.room,onStair,rise,frames,ticks,metres,loadMs:Math.round(resident-request),peak,active:s.active})
      }
      return summary
    },links.B)
    console.log('crossings',JSON.stringify(report.crossings))
    for(const t of report.tours){
      assert.deepEqual(t.rooms,[...(t.drain?['lane','columns']:['well']),'deck','B','deck','columns','abyss','columns'])
      assert(t.rise<.17&&near(t.highest,2.695))
    }
  }
  if(opt('sun')){
    // The operator can block the baked window pattern, never the fill.
    // Check two patches of sun on the B landing and a dry
    // comparison under the board, before sensor gain or display mapping.
    report.light={}
    for(const id of ['penumbra01','sunCorner01','steps01']){
      const p=await page.evaluate(async q=>{
        const a=window.poolQA
        await a.place('P−1',q.slice(0,6),{},5,q[1]-(q[6]||0));await a.wait()
        const samples=[]
        for(const on of [false,true]){
          a.sunlight(on)
          const s=a.draw('clean')
          let data
          const {w,h,ev}=inspectLight({},false,pixels=>data=pixels)
          samples.push({w,h,ev,count:s.sunFrames,sign:s.solar,data})
        }
        const [off,on]=samples
        let peak=0,dimmer=0,brighter=0,minimum=1,lit=0
        for(let i=1;i<on.data.length;i+=4){
          const delta=off.data[i]-on.data[i]
          if(delta>.058){
            if(delta>peak){peak=delta;minimum=on.data[i];lit=off.data[i]}
            dimmer++
          }
          if(delta<-.023)brighter++
        }
        return {sign:on.sign,count:on.count-off.count,pixels:on.w*on.h,peak,minimum,lit,dimmer,brighter}
      },shots[id])
      report.light[id]=p
      console.log('sun',id,JSON.stringify(p))
      if(!arg('target')){
        assert(p.count<=1)
        if(id==='steps01')assert.equal(p.dimmer,0)
        else{
          assert(p.sign&&p.count===1)
          assert(p.dimmer>.005*p.pixels&&p.dimmer<.13*p.pixels)
          assert(p.peak>.12&&p.minimum>.037&&p.brighter<.0002*p.pixels)
        }
      }
    }
  }
  if(opt('profile')){
    // Wall time per animation callback and CPU frame submission cost.
    // Neither metric estimates GPU execution time. Keep the reflection
    // budget independent of refresh rate and the driver.
    report.profile={}
    for(const id of ['deck','returnB01','sash01','flooded01','arch08','columns']){
      const result=await page.evaluate(async({q,plates})=>{
        const a=window.poolQA
        await a.place('P−1',q.slice(0,6),{},5,q[1]-(q[6]||0))
        await a.wait()
        const start=a.draw('dv'),yaw=start.pose.yaw
        const interval=[],submit=[],planes={}
        let calls=0,triangles=0,programs=0,reflections=0,shadows=0,previous=0
        for(let i=0;i<80;i++){
          const frame=await new Promise(requestAnimationFrame),t=performance.now()
          a.point({yaw:yaw+.536*Math.sin(i*Math.PI/32)})
          const s=await a.step(1,{},true)
          if(s.lost||s.passCount>2||s.passCount===2&&(s.lastPlane!==(s.room==='deck'?plates.well:plates.abyss)||s.secondPlane!==plates.columns))
            throw Error('lost context or invalid return pair '+s.lastPlane+' / '+s.secondPlane)
          if(i>=16){
            interval.push(frame-previous);submit.push(performance.now()-t)
            calls=Math.max(calls,s.gpu.calls);triangles=Math.max(triangles,s.gpu.triangles)
            programs=Math.max(programs,s.programs)
            reflections+=s.passCount
            if(s.solar)shadows++
            if(s.passCount)planes[s.lastPlane]=(planes[s.lastPlane]||0)+1
          }
          previous=frame
        }
        const stats=a=>{
          a.sort((x,y)=>x-y)
          return [a[32],a[60],a[63]].map(n=>Number(n.toFixed(2)))
        }
        return {frames:interval.length,calls,triangles,reflections,planes,programs,shadows,
          frameMs:stats(interval),submitMs:stats(submit)}
      },{q:shots[id],plates})
      report.profile[id]=result
      console.log('profile',id,JSON.stringify(result))
      if(!arg('target')){
        if(['returnB01','sash01'].includes(id))assert.equal(result.reflections,0,'water visible looking away')
        // Compatibility mode submits cells individually. Keep a separate
        // limit for the same triangles when WEBGL_multi_draw is absent.
        assert(result.triangles<350000&&result.calls<(report.renderer.multi?134:390),'local pan budget at '+id)
      }
    }
  }
  if(opt('loss')){
    report.restore=await page.evaluate(async q=>{
      const a=window.poolQA,gl=document.querySelector('#screen').getContext('webgl2')
      const ext=gl.getExtension('WEBGL_lose_context')
      if(!ext)throw Error('context loss extension unavailable')
      await a.place('P−1',q.slice(0,6),{tape:1,drain:1,tracks:1},5,q[1]-q[6])
      await a.wait()
      const first=a.draw('clean'),before=a.image(),start=performance.now()
      gl.canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),157),{once:true})
      ext.loseContext()
      while(a.state().recoveries===first.recoveries||gl.isContextLost()||a.state().lost){
        if(performance.now()-start>36000)throw Error('restore timeout')
        await new Promise(requestAnimationFrame)
      }
      const s=a.draw('clean')
      return {same:before===a.image(),room:s.room,flags:s.flags,ms:Math.round(performance.now()-start)}
    },shots.returnB01)
    console.log('restore',JSON.stringify(report.restore))
    for(const k of ['tracks','drain','tape'])assert(report.restore.flags[k])
    assert.equal(report.restore.room,'deck')
    assert(report.restore.same)
  }
  assert.deepEqual(faults,[])
  writeFileSync(dest+'/cameras.json',JSON.stringify(shots,null,2))
}finally{
  writeFileSync(dest+'/report.json',JSON.stringify(report,null,2))
  await browser.close()
}
