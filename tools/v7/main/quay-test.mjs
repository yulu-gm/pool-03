// The harbour lies outside the 00 rail. Check the actual player support
// and the same 4:3 framing, including a crouched recording through the rail.
// --images --play --sight --profile --loss --low --win --out=x --target=dist/file.html
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync,statSync} from 'node:fs'
import {Vector3 as V,Box3,Raycaster,Mesh,MeshBasicMaterial,DoubleSide} from 'three'
import {launch,local,errors} from '../browser.mjs'
import {modules} from '../import.mjs'
import {groups} from '../cameras.mjs'
import {installMeter} from './linear.mjs'
const args=process.argv.slice(2),has=k=>args.includes('--'+k)
const low=has('low'),win=has('win')
const take=k=>args.find(s=>s.startsWith('--'+k+'='))?.slice(k.length+3)
const target=take('target')||'dist/POOL-03-V7.html'
const label=take('out')||'quay'+(win?'-win':'')+(low?'-low':'')
assert(/^[a-zA-Z0-9_-]+$/.test(label))
const dir='checks/v7/'+label
const {build,measure,physics,frame,roomAt,charts,berth,apertures,oceanHeight,vessel,landing,stations,dolphinsAtWall,harbour,channelLight}=await modules(`
  export {build} from './src/v7/main/moon'
  export {berth,launch as vessel,stations} from './src/v7/main/moon/launch'
  export {landing,dolphinsAtWall} from './src/v7/main/moon/quay'
  export {seaward as apertures,oceanHeight} from './src/v7/main/moon/apertures'
  export {channelLight} from './src/v7/main/moon/horizon'
  export {harbour} from './src/v7/main/moon/harbour'
  export {physics} from './src/v7/shared/physics'
  export {charts} from './src/v7/shared/charts'
  export {measure} from './src/v7/shared/survey'
  export {frame,roomAt} from './src/v7/shared/world'`)
const shots={
  offshore:groups['00'].offshore,seawall:groups['00'].seawall,seaFoam:groups['00'].seaFoam,
  ferry00:[14.79,1.58,4.71,29.84,-.562,16.34],
  first00:[14.601,1.58,-8.38,29.22,.412,16.43],
  stern00:[14.681,1.58,4.856,29.136,-.411,15.276,0,{},3.8],
  deck00:[15.02,1.58,-.71,26.58,-.432,15.117,0,{},3.78],
  pilot00:[14.74,.929,4.46,30.931,-.042,16.834,0,{},3.78],
  quay00:[14.881,1.58,4.29,24.042,-.431,12.967,0,{},3.62],
  beam00:[14.944,1.58,-9.237,31.01,-.324,17.627,0,{},3.66],
  huts00:[14.67,1.58,.101,53.313,.086,38.769,0,{},3.66],
  gate00:[14.816,1.58,4.471,64.971,.426,8.67,0,{},3.74],
  beacon00:[14.6,1.58,-8.372,54.68,.293,-46.11,0,{},3.72],
  inlet00:[7.33,1.58,13.36,12.927,.118,19.731],
  rings00:[12.968,1.58,13.74,12.717,.144,19.41,0,{},3.42],
  piling00:[1.51,1.58,14.352,.918,.181,19.96,0,{},3.76],
  chine00:[14.883,1.58,-13.969,31.416,-.417,17.93,0,{},3.8],
  springline00:[1.021,1.58,14.526,.923,-.121,19.996,0,{},2.34],
  salt00:[12.779,1.58,14.55,12.939,-.336,19.49,0,{},2.321],
  buoy00:[11.114,1.58,13.37,19.991,2.37,61.924,0,{},3.72],
}
if(has('camera-list')){console.log(JSON.stringify(shots));process.exit()}
const selected=args.filter(s=>!s.startsWith('--'))
for(const n of selected)assert(Object.hasOwn(shots,n),n)
const f=frame('00'),survey=measure(build),a=charts(survey)
const report={checksum:a.checksum,checks:0,stops:0,distance:0,captures:{}}
const near=(u,v,d=.00001)=>assert(Math.abs(u-v)<d,u+' instead of '+v)
for(const xyz of [[7.2,0,6.7375],[.46,oceanHeight,19.942],[berth.x,0,berth.z]]){
  const [x,y,z]=xyz
  const q=f.world(...xyz)
  const goal=[-40.0125-z,-16.2+y,38.06+x]
  near(new V(...q).distanceTo(new V(...goal)),0)
  near(new V(...f.local(...q)).distanceTo(new V(...xyz)),0)
}
assert(!survey.walks.some(w=>w.z+w.d/2>15.263||w.x+w.w/2>15.601))
// Check shore components in their own surveyed frame before the floor and
// launch transforms. The same geometry is used in the packed game.
const boat=measure(vessel),pier=measure(landing),posts=measure(dolphinsAtWall)
// A single isolated pair of mounted parts can still be suspended together.
// Test the connectivity of the actual transformed bounds. The bounding
// component pass complements the exact hull and line checks below.
function supports(s){
  assert(!s.walks.length&&!s.solids.length)
  const unit=new Box3(new V(-.5,-.5,-.5),new V(.5,.5,.5))
  const boxes=s.parts.map(p=>{
    const box=new Box3()
    if(p.geometry){
      const attr=p.geometry.attributes.position
      for(let i=0;i<attr.count;i++)box.expandByPoint(new V().fromBufferAttribute(attr,i).applyMatrix4(p.original))
    }else if(p.kind==='cyl'){
      for(let i=0;i<p.seg;i++)for(const y of [-.5,.5]){
        const a=i*2*Math.PI/p.seg
        box.expandByPoint(new V(.5*Math.sin(a),y,.5*Math.cos(a)).applyMatrix4(p.matrix))
      }
    }else box.copy(unit).applyMatrix4(p.matrix)
    return box.expandByScalar(.001)
  })
  let groups=0
  const seen=new Set()
  for(let i=0;i<boxes.length;i++){
    if(seen.has(i))continue
    const list=[i]
    seen.add(i);groups++
    for(const j of list){
      const b=boxes[j]
      for(let k=0;k<boxes.length;k++)if(!seen.has(k)&&b.intersectsBox(boxes[k])){
        list.push(k);seen.add(k)
      }
    }
  }
  return groups
}
assert.deepEqual([boat,pier,posts,measure(harbour),measure(channelLight)].map(supports),[1,1,2,3,1],'unsupported groups')
const get=(p,i)=>p.matrix.elements[i]
const scale=(p,i)=>Math.hypot(...p.matrix.elements.slice(i,i+3))
const material=new MeshBasicMaterial({side:DoubleSide})
const skin=boat.parts.filter(p=>p.geometry?.attributes.color&&p.geometry.attributes.position.count%stations.length===0)
const ends=boat.parts.filter(p=>p.kind==='mesh'&&p.mat.density===8&&!p.geometry?.attributes.color&&p.geometry?.attributes.position.count<=10)
assert.equal(skin.length,8)
assert.equal(ends.length,8)
const profiles=[...skin,...ends].map(p=>new Mesh(p.geometry,material))
const edges=new Map()
for(const {geometry:g} of profiles){
  const vertices=g.attributes.position,ix=g.index
  const key=i=>new V().fromBufferAttribute(vertices,ix.getX(i)).toArray().join('/')
  for(let i=0;i<ix.count;i+=3)for(let j=0;j<3;j++){
    const a=key(i+j),b=key(i+(j+1)%3),pair=[a,b].sort().join('_')
    assert.notEqual(a,b)
    const e=edges.get(pair)||{count:0,sign:0,a,b}
    e.count++;e.sign+=a<b?1:-1
    edges.set(pair,e)
  }
}
// The only free edges are below the water and below the teak deck.
for(const e of edges.values()){
  if(e.count===2){assert.equal(e.sign,0,'inverted panel '+e.a);continue}
  assert.equal(e.count,1)
  for(const p of [e.a,e.b]){
    const y=Number(p.split('/')[1])
    assert(y<oceanHeight||Math.abs(y+.943)<.00001,'open seam '+p)
  }
}
const ray=new Raycaster()
let rays=0
for(let i=0;i<127;i++){
  const theta=Math.PI*2*(i+.33)/127
  for(let j=0;j<56;j++){
    ray.set(new V(0,oceanHeight+(j+.5)*.882/56,0),new V(Math.cos(theta),0,Math.sin(theta)))
    const hits=ray.intersectObjects(profiles,false)
    assert.equal(hits.length,1,'hull leak or self-intersection at '+[i,j])
    assert(hits[0].face.normal.dot(ray.ray.direction)>.001,'reversed plate')
    rays++
  }
}
// At deck height every ray should find the inner and outer shell. The
// board must cover the inner edge without projecting through the outer.
const teak=boat.parts.find(p=>p.geometry?.type==='ShapeGeometry'&&p.mat.mat==='wood')
assert(teak)
const boards=new Mesh(teak.geometry,material)
boards.matrixAutoUpdate=false
boards.matrix.copy(teak.original);boards.updateMatrixWorld(true)
const up=new V(0,1,0)
for(let i=0;i<919;i++){
  const a=(i+.59)/919*2*Math.PI,v=new V(Math.cos(a),0,Math.sin(a))
  const origin=new V(-.05,-.931,0)
  ray.set(origin,v)
  const hits=ray.intersectObjects(profiles,false)
  assert.equal(hits.length,2,'missing bulwark')
  for(const [j,h] of hits.entries()){
    const q=origin.clone().addScaledVector(v,h.distance+.00002).addScaledVector(up,.013)
    ray.set(q,up.clone().negate())
    assert.equal(ray.intersectObject(boards,false).length,j===0?1:0,j===0?'open deck seam':'deck through bow')
  }
}
material.dispose()
// The lettering must be on the supported plate face at long distance.
const plate=boat.parts.find(p=>p.mat.mark?.key==='00:service-launch')
assert(plate?.geometry,'second coplanar sheet at the transom')
const {uv,normal}=plate.geometry.attributes
for(let i=0;i<uv.count;i++){
  if(normal.getZ(i)<.99)assert(uv.getX(i)<.05,'lettering wraps behind the plate')
  else assert(Math.abs(uv.getX(i)-.5)>.49,'lettering does not span the plate')
}
const risers=pier.parts.filter(p=>p.mat.axialStep&&Math.abs(scale(p,0)-.25)<1e-6)
assert.equal(risers.length,berth.count*2)
for(const p of risers){
  const x=get(p,12),z=get(p,14),y=get(p,13),r=.125
  assert(y-scale(p,4)/2<oceanHeight&&y+scale(p,4)/2>0)
  for(const q of pier.parts.filter(v=>v.kind==='box'&&Math.abs(get(v,13)+.459)<.003)){
    const ox=Math.max(0,Math.abs(x-get(q,12))-scale(q,0)*.5)
    const oz=Math.max(0,Math.abs(z-get(q,14))-scale(q,8)*.5)
    assert(Math.hypot(ox,oz)>r+.009,'uncut board at '+[x,z])
  }
}
const lines=boat.parts.filter(p=>p.geometry?.parameters?.path?.points?.length===40)
assert.equal(lines.length,2)
let clearance=Infinity,rides=Infinity
for(const p of lines){
  const {path,radius}=p.geometry.parameters,points=path.points
  const pos=points[0],end=points[8]
  const [cx,cz]=berth.offset
  const post=risers.find(v=>Math.hypot(get(v,12)-end.x-cx,get(v,14)-end.z-cz)<.15)
  assert(post)
  // Tangent at the last loaded point, winding around the cap centre.
  const ax=end.x+cx-get(post,12),az=end.z+cz-get(post,14)
  near(Math.hypot(ax,az),.1486)
  near(ax*(end.x-pos.x)+az*(end.z-pos.z),0)
  for(let j=1;j<8;j++)assert(points[j].y<(1-j/8)*pos.y+j/8*end.y,'unsupported upward bend')
  for(let j=0;j<=2048;j++){
    const q=path.getPoint(j/2048)
    for(const v of risers){
      const gap=Math.hypot(q.x+cx-get(v,12),q.z+cz-get(v,14))-radius-.125
      clearance=Math.min(clearance,gap)
    }
    if(q.z+cz+radius> -berth.pier/2)rides=Math.min(rides,q.y+.4125-radius)
  }
}
assert(clearance>0&&clearance<.0015,'line through post '+clearance)
assert(rides>.043,'line dragged across deck '+rides)
const fenders=boat.parts.filter(p=>p.kind==='cyl'&&Math.abs(scale(p,0)-.332)<.00001)
assert.equal(fenders.length,2)
for(const p of fenders){
  const z=get(p,14),r=scale(p,0)*.5
  assert(z-r>berth.beam*.5+.022&&z+r+berth.offset[1]<-berth.pier*.5-.022)
}
const ropes=posts.parts.filter(p=>p.geometry?.type==='TubeGeometry'&&p.geometry.attributes.color)
assert.equal(ropes.length,2)
console.log('00 slip',rays,'hull rays, clearance',clearance.toFixed(4),'m on post',rides.toFixed(4),'m over boards')
report.mooring={rays,deck:919,clearance,rides}
const scene=await physics(),pose=(x,z)=>f.pose({x,y:0,z,yaw:0,pitch:0})
const localP=p=>f.pose(p,true)
try{
  scene.add('00',survey)
  for(const [name,[x,,z]] of Object.entries(shots)){
    const p=pose(x,z)
    assert(scene.canStand(p)&&scene.support(p.x,p.y,p.z),name+' is not a playable stance')
    assert(roomAt('00',x,z),name+' room')
  }
  for(const crouch of [false,true]){
    for(const d of apertures){
      const east=d.room==='moon'
      for(let i=0;i<d.count;i++)for(let j=-24;j<=24;j++){
        // Aim for the middle and both returns of every bay, allowing
        // for the separate 041 rail a metre before the south openings.
        const offset=d.span*((i+.5)/d.count-.5)+j*.052
        const point=v=>pose(east?d.x+v:d.x+offset,east?d.z+offset:d.z+v)
        const actor=point(east?-1:-2.03)
        if(!scene.canStand(actor))continue
        const to=point(2),u=localP(actor)
        for(let i=0;i<34;i++){
          const h=Math.hypot(to.x-actor.x,to.z-actor.z)
          assert(scene.move(actor,.093*(to.x-actor.x)/h,.093*(to.z-actor.z)/h,crouch))
          report.checks++
          const p=localP(actor)
          assert(Math.abs(p.y)<.001&&p.x<15.269&&p.z<14.936,'over the edge '+p.x+','+p.z)
        }
        const end=localP(actor)
        report.stops++;report.distance+=Math.hypot(end.x-u.x,end.z-u.z)
      }
    }
  }
}finally{scene.dispose()}
assert(report.stops>600,String(report.stops))
console.log('00 quay',report.stops,'stops',report.checks,'capsule samples',report.distance.toFixed(2),'m')
if(!['images','play','sight','profile','loss'].some(has))process.exit()
report.bytes=statSync(target).size
mkdirSync(dir,{recursive:true})
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:1152,height:864},deviceScaleFactor:1,offline:true})
  report.browser=browser.version()
  const issues=errors(page)
  if(win)await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=>'Win32'}))
  await page.goto(local(target)+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA)
  await page.evaluate(installMeter)
  if(has('images')||has('sight'))for(const [name,q] of Object.entries(shots)){
    if(selected.length&&!selected.includes(name))continue
    const state=await page.evaluate(async ({q,name})=>{
      const a=poolQA
      await a.place('00',q.slice(0,6),q[7]||{},5,q[1])
      await a.wait()
      if(q[8])await a.step(120,{zoom:q[8],crouch:q[1]<1})
      const s=a.draw('clean')
      const meter=inspectLight(name==='deck00'?{cabin:[222,250,352,321],hull:[237,456,336,573]}:
        name==='gate00'?{headland:[58,453,165,479]}:{})
      const raw=a.state().stats.find(v=>v.id==='00')
      return {pose:s.pose,local:s.local,room:s.room,clock:s.time,eye:s.y,calls:s.gpu.calls,triangles:s.gpu.triangles,
        programs:s.programs,coast:s.seaActive,raw,samples:s.samples,platform:navigator.platform,area:s.seaArea,passes:s.passCount,meter}
    },{q,name})
    if(!has('prior'))assert.equal(state.raw.checksum,a.checksum)
    if(win||low)assert.equal(state.samples,0)
    if(low)assert(!state.meter.hdr)
    if(win)assert.equal(state.platform,'Win32')
    assert.equal(state.room,roomAt('00',q[0],q[2]))
    assert.equal(state.meter.hot,0,name)
    if(!has('prior')){
      const {cabin,hull,headland}=state.meter.patch
      if(cabin){
        assert(cabin.mean>1.39*hull.mean&&hull.mean>.002,'loss of diffused cabin or hull light')
        assert(cabin.rgb[0]>cabin.rgb[2]&&hull.rgb[2]>hull.rgb[0],'lost warm cabin over cold transom')
      }
      if(headland)assert(headland.peak<.015&&headland.lo>.004,'stray quay light over the ridge')
    }
    report.captures[name]={q,...state}
    if(has('sight')){
      // With and without the sea pass, then with and without reflection
      // cropping. Sample the same stationary exposure in the real camera.
      const check=await page.evaluate(()=>{
        const a=poolQA
        const capture=(coast,culling)=>{
          a.culling(culling);a.coast(coast)
          const s=a.draw('clean')
          let pixels
          const m=inspectLight({},false,field=>{pixels=field})
          return {pixels,passes:s.passCount,active:s.seaActive,tolerance:m.hdr?.001:.0035}
        }
        const off=capture(false,true),all=capture(true,false),crop=capture(true,true)
        let hits=0,changed=0,peak=0
        for(let i=0;i<crop.pixels.length;i+=4){
          let delta=0,response=0
          for(let j=i;j<i+3;j++){
            delta=Math.max(delta,Math.abs(crop.pixels[j]-all.pixels[j]))
            response=Math.max(response,Math.abs(crop.pixels[j]-off.pixels[j]))
          }
          peak=Math.max(peak,delta)
          if(delta>crop.tolerance)changed++
          if(response>crop.tolerance)hits++
        }
        return {extra:crop.passes-off.passes,active:crop.active,changed,hits,peak}
      })
      report.captures[name].sight=check
      console.log('reflection',name,check.changed,check.hits,check.peak)
      assert(check.active&&check.extra===1&&check.hits>400&&check.changed<8,name+' sea pass '+JSON.stringify(check))
    }
    if(!has('images'))continue
    for(const mode of has('one')?['clean']:['clean','dv','clay']){
      const s=await page.evaluate(mode=>{
        const a=poolQA,r=a.draw(mode)
        return {pose:r.pose,time:r.time,eye:r.y,png:mode==='dv'?null:a.image()}
      },mode)
      assert.deepEqual([state.pose,state.eye,state.clock],[s.pose,s.eye,s.time])
      const path=dir+'/'+name+'-'+mode+'.png'
      const data=s.png?Buffer.from(s.png.split(',')[1],'base64'):await page.screenshot()
      writeFileSync(path,data)
    }
    console.log(name,state.meter.ev,state.meter.peak,state.triangles,state.calls,state.coast)
  }
  if(has('play')){
    report.path=await page.evaluate(async()=>{
      // One load and a single uninterrupted first-person input sequence.
      // The exterior walkway remains closed by the two actual rail bands.
      const api=poolQA
      let s=await api.place('00',[-4.16,1.58,1.2375,1.05,1.58,1.2375],
        {mirror:1,liftDown:1,paper:1,power:1,master:1},5)
      await api.wait()
      const rooms=[],starts=s.programs
      let metres=0,ticks=0,frames=0
      const check=(ok,message)=>{
        if(!ok||s.lost)throw Error(message+' at '+JSON.stringify(s.local)+' '+s.prompt)
      }
      async function step(input={},n=1,render=false){
        const u=s.local
        s=await api.step(n,input,render)
        metres+=Math.hypot(s.local.x-u.x,s.local.z-u.z)
        ticks+=n
        if(render)frames+=n
        if(rooms.at(-1)!==s.room)rooms.push(s.room)
        check(s.floor==='00'&&Math.abs(s.local.y)<.002,'left the dry walk')
      }
      function shot(){
        s=api.draw('clean')
        check(s.programs===starts,'unexpected program change')
        frames++
      }
      async function walk(...path){
        for(const [x,z] of path){
          let i=0
          while(i++<470){
            const {x:u,z:v,yaw,pitch}=s.local,d=Math.hypot(u-x,v-z)
            if(d<.023)break
            await step({sprint:true,dx:yaw-Math.atan2(u-x,v-z),dy:pitch,forward:Math.min(1,d*1.76)})
            if(!(i%11))shot()
          }
          check(i<470,'blocked towards '+x+','+z)
        }
        await step({},18);shot()
      }
      async function aim(x,y,z,crouch=false){
        const {x:u,z:v,yaw,pitch}=s.local
        await step({crouch,dx:yaw-Math.atan2(u-x,v-z),dy:pitch-Math.atan2(y-s.y,Math.hypot(u-x,v-z))})
      }
      await walk([.998,1.2375],[.998,5.538],[13.42,5.538],[14.953,4.762])
      await aim(21,1.1,s.local.z)
      await step({forward:1,sprint:true},31,true)
      check(s.local.x>15.097&&s.local.x<15.223,'east rail')
      const east=s.local.x
      await step({forward:1,crouch:true},31,true)
      check(s.local.x<15.223&&s.y<1.03,'crouch slipped through east rail')
      await aim(29.13,-.419,15.54,true)
      await step({crouch:true,zoom:3.8,use:true},83,true);shot()
      check(!s.prompt&&!s.flags.badge&&s.seaActive,'unintended action at launch')
      await walk([14.74,4.721],[13.417,5.077],[13.418,-13.63],[14.828,-13.65])
      await aim(30.6,0,17.708)
      await step({zoom:3.4},64,true);shot()
      check(s.seaActive,'open water disappeared')
      await walk([13.417,-13.636],[13.417,5.496],[7.197,5.496],[7.201,9.186],[7.56,12.719])
      await aim(7.56,.486,13.88)
      await step({},4)
      check(/铜牌/.test(s.prompt),'missing 041')
      await step({use:true},56,true)
      await step({},58,true);shot()
      check(s.flags.badge&&s.motion.badge===1&&s.flags.master,'evidence not taken')
      check(/05/.test(s.objective),'missing return clue')
      await walk([7.2,7.446],[12.882,7.446],[12.967,14.181])
      await aim(s.local.x,.067,19.19)
      await step({forward:1},43,true)
      check(s.local.z>14.801&&s.local.z<14.885,'south rail')
      const south=s.local.z
      await step({forward:1,crouch:true,zoom:2.65},45,true);shot()
      check(s.local.z<14.885&&s.y<1.03&&s.seaActive,'south crouch failed')
      const save=api.save()
      check(save?.crouched&&save.flags.badge,'cannot save at south rail')
      await walk([12.981,7.466],[7.237,7.466],[7.237,5.603],[1.058,5.603],[1.058,1.24],[-3.84,1.24])
      check(s.room==='clock'&&s.flags.badge,'missed return through clock')
      s=await api.load(save)
      await step({crouch:true},21,true);shot()
      check(s.room==='cord'&&s.flags.badge&&s.motion.badge===1&&s.seaActive,'could not restore at south rail')
      return {metres,ticks,frames,rooms,east,south,restored:s.room}
    })
    console.log('quay return',report.path)
  }
  if(has('profile')){
    report.profile={}
    for(const name of ['offshore','deck00','piling00']){
      report.profile[name]=await page.evaluate(async q=>{
        const api=poolQA,zoom=q[8]||1
        await api.place('00',q.slice(0,6),{},4,q[1]);await api.wait()
        if(zoom>1)await api.step(103,{zoom})
        const frames=[],cpu=[],start=api.draw('dv')
        let last=0,max=0,calls=0
        for(let i=0;i<112;i++){
          const now=await new Promise(requestAnimationFrame),t=performance.now()
          await api.step(1,{right:Math.cos(i*.084)*.28,zoom,dx:.0011*Math.sin(i*.141)},true)
          if(i>=16){frames.push(now-last);cpu.push(performance.now()-t)}
          const s=api.state()
          max=Math.max(max,s.gpu.triangles);calls=Math.max(calls,s.gpu.calls)
          if(s.lost||!s.seaActive||s.programs!==start.programs)throw Error('lost coast while walking')
          last=now
        }
        const pair=a=>{a.sort((x,y)=>x-y);return [.5,.95].map(q=>+a[Math.floor(a.length*q)].toFixed(2))}
        return {samples:frames.length,ms:pair(frames),cpu:pair(cpu),calls,max,draws:api.state().seaDraws-start.seaDraws}
      },shots[name])
      console.log('profile',name,report.profile[name])
    }
  }
  if(has('loss')){
    report.loss=await page.evaluate(async q=>{
      const a=window.poolQA
      await a.place('00',q.slice(0,6),{badge:1,master:1,mirror:1,liftDown:1},4,q[1])
      await a.wait()
      const s=a.draw('clean'),before=a.image()
      const screen=document.querySelector('#screen'),gl=screen.getContext('webgl2'),loss=gl.getExtension('WEBGL_lose_context')
      if(!loss)throw Error('No context loss extension')
      const start=performance.now()
      screen.addEventListener('webglcontextlost',()=>setTimeout(()=>loss.restoreContext(),167),{once:true})
      loss.loseContext()
      while(gl.isContextLost()||a.state().lost||a.state().recoveries===s.recoveries){
        if(performance.now()-start>26000)throw Error('restore timeout')
        await new Promise(requestAnimationFrame)
      }
      const r=a.draw('clean')
      return {same:a.image()===before,ms:Math.round(performance.now()-start),coast:r.seaActive,
        evidence:!!(r.flags.badge&&r.flags.master&&r.flags.liftDown&&r.flags.mirror)}
    },shots.ferry00)
    assert(report.loss.same&&report.loss.coast&&report.loss.evidence,JSON.stringify(report.loss))
    console.log('restore',report.loss)
  }
  assert.deepEqual(issues,[])
}finally{
  writeFileSync(dir+'/report.json',JSON.stringify(report,null,2))
  await browser.close()
}
