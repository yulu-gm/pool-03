// H+2 • fixed views of the F / 05 axis and the side passages.
// Run after the full-quality hotel bake and offline build. --images saves
// the same tick in all three modes. --one keeps just the clean image.
import assert from 'node:assert/strict'
import {mkdirSync,statSync,writeFileSync} from 'node:fs'
import {modules} from '../import.mjs'
import {launch,errors,local} from '../browser.mjs'
import {groups} from '../cameras.mjs'
import {prepareTake} from '../reel.mjs'
import {installMeter} from './linear.mjs'
import {walkTest} from './hotel-walk.mjs'
import {Box3,Triangle,Vector3} from 'three'
const args=process.argv.slice(2),has=x=>args.includes('--'+x)
const selected=args.filter(x=>!x.startsWith('--')),low=has('low')
const id='H+2',g=groups[id]
const cameras={
  hallway:g.hallway,toF:g.toF,guest501:g.guest501,runner:g.runner,
  approach:[-26.192,1.538,7.061,-9.166,.841,7.497],
  cart501:[-21.355,1.579,6.626,-23.632,.943,8.836],
  fork:[-22.348,1.58,6.081,-17.125,1.185,5.85],
  side188:[-16.478,1.588,7.392,-17.66,1.332,-1.376],
  door05:[-12.592,1.58,6.773,-7.118,1.253,8.631],
  pot504:[-21.75,1.575,5.912,-20.63,.175,5.066],
  low504:[-21.172,.925,5.706,-20.62,.125,5.034],
  china504:[-20.597,.925,5.695,-20.59,.114,5.047,0,{},2.11],
  railCourt:g.railCourt
}
if(has('camera-list')){console.log(JSON.stringify(cameras));process.exit()}
const {measure,build,layout,charts,incidence,physics,frame,tea}=await modules(`
 export {measure} from './src/v7/shared/survey'
 export {frame} from './src/v7/shared/world'
 export {physics} from './src/v7/shared/physics'
 export {build} from './src/v7/main/hotel'
 export {tea} from './src/v7/main/hotel/tea'
 export {layout} from './src/v7/shared/print-layout'
 export {charts} from './src/v7/shared/charts'
 export {incidence} from './src/v7/shared/incidence'`)
const s=measure(build),atlas=charts(s),field=incidence(s)
const marks=[...new Map(s.parts.flatMap(p=>p.mat.mark?[[p.mat.mark.key,p.mat.mark]]:[])).values()]
const sheet=layout(marks,low)
const info={atlas:[atlas.width,atlas.height,atlas.checksum],field:field.rows,sheet:[sheet.w,sheet.h,sheet.scale],parts:s.parts.length,
  lights:s.lights.length,blocks:s.solids.length,walks:s.walks.length,shots:{}}
console.log(id,JSON.stringify(info))
assert(atlas.height<=2048&&field.rows<=512&&sheet.scale===(low?.79:1))
const service=s.solids.find(b=>b.id==='504-service')
const close=(a,b)=>Math.abs(a-b)<1e-6
const number=n=>s.parts.find(p=>p.mat.mark?.key==='suite-'+n).matrix.elements
const key=number(501)
assert(close(key[12],-25.1366)&&close(key[13],1.692)&&close(key[14],9.6825),'501 moved')
const doors={}
for(let n=501;n<=508;n++){
  const s=n%2?1:-1,e=number(n)
  if(n>502)assert(close(e[12]-number(n-2)[12],n%2?4.59:n===506?7.272:3.662),'suite pitch '+n)
  doors[n]=[e[12],1.58,e[14]-s*2.96,e[12],1.58,e[14]]
}
// The continuous rail facing 188 used to have two rear wall bodies.
// Check that the combined body still covers exactly the old union.
const rear=s.solids.find(b=>b.id==='suite-rear'&&b.w>7)
assert(close(rear.x-rear.w/2,-15.345)&&close(rear.x+rear.w/2,-8.021)&&rear.yaw===0)
assert(close(rear.z,.928)&&close(rear.d,.13)&&close(rear.y,1.37)&&close(rear.h,2.74))
const line=s.parts.find(p=>p.mat.mark?.key==='H:guest-runner').matrix.elements
const high=line[14]+line[10]/2,lowEdge=line[14]-line[10]/2
const box=new Box3(new Vector3(-.5,-.5,-.5),new Vector3(.5,.5,.5))
const tray=measure(tea)
const size=new Box3(),face=new Triangle(),normal=new Vector3(),v=new Vector3()
for(const p of tray.parts){
  size.union(box.clone().applyMatrix4(p.matrix))
  if(!p.geometry)continue
  const {attributes:{position,normal:vertex},index}=p.geometry
  const corners=[face.a,face.b,face.c]
  for(let i=0;i<index.count;i+=3){
    normal.setScalar(0)
    for(let j=0;j<3;j++){
      const k=index.getX(i+j)
      corners[j].fromBufferAttribute(position,k)
      normal.add(v.fromBufferAttribute(vertex,k))
    }
    // A lathe's axis can give a zero-area triangle at its pole.
    if(face.getArea()>1e-12)assert(face.getNormal(v).dot(normal)>0,'inverted normal at 504')
  }
}
assert(Math.abs(size.min.y)<1e-7&&size.max.y<service.h+.0001)
assert(size.max.x<=service.w/2+.0001&&size.min.x>=-service.w/2-.0001)
assert(size.max.z<=service.d/2+.0001&&size.min.z>=-service.d/2-.0001)
const span=(b,swapped=false)=>Math.abs(Math.sin(b.yaw))*(swapped?b.d:b.w)/2+Math.abs(Math.cos(b.yaw))*(swapped?b.w:b.d)/2
const door=number(504)
const trolley=s.solids.find(b=>b.id==='trolley'&&b.x<-21)
const gaps={lock:service.x-span(service,true)-door[12]-.605,
  base:service.z-span(service)-door[14]-.028,
  rug:lowEdge-service.z-span(service),cart:trolley.z-span(trolley)-high}
console.log('clearances, mm',Object.fromEntries(Object.entries(gaps).map(([k,v])=>[k,Math.round(v*1000)])))
assert(gaps.lock>.065&&gaps.base>.09&&gaps.rug>.22&&gaps.cart>.035)
const rig=await physics(),f=frame(id)
try{
  rig.add(id,s);rig.sync({})
  for(const [name,[x,,z]] of Object.entries({...cameras,...doors})){
    const pose=f.pose({x,y:0,z,yaw:0,pitch:0})
    assert(rig.canStand(pose)&&rig.support(pose.x,pose.y,pose.z),'unreachable camera '+name)
  }
  for(const crouch of [false,true]){
    const at=(x,z)=>f.pose({x,y:0,z,yaw:0,pitch:0})
    const p=at(service.x,6.33),target=at(service.x,service.z)
    rig.move(p,target.x-p.x,target.z-p.z,crouch)
    assert(!rig.fits(target)&&rig.fits(p)&&p.z-target.z>.44,'walked into the porcelain')
  }
}finally{rig.dispose()}
await walkTest(id,'hotel',{
  'skirt 504': [[-24.1,5.71],[-21.65,5.66],[-20.48,5.65],[-18.62,5.68],[-17.15,5.67]],
  '188 return': [[-17.15,6.29],[-17.15,-1.05],[-7.7,-1.05],[1.75,-1.05],[1.75,8.05],[-7.7,8.05],[-17.15,6.29]],
  'both sides of 501': [[-25.13,9.064],[-25.13,7.882],[-22.345,7.882],[-22.345,9.062]]
},{},[['188 back wall',[-12,-.88],[-12,1.314]],['504 tea',[-20.61,6.044],[-20.61,5.033]]])
if(!has('images')&&!has('play')&&!has('profile')&&!has('doors'))process.exit()
const folder=args.find(t=>t.startsWith('--out='))?.slice(6)||('guest-depth'+(low?'-low':''))
assert(/^[\w-]+$/.test(folder))
const dir='checks/v7/'+folder
mkdirSync(dir,{recursive:true})
const file=args.find(t=>t.startsWith('--target='))?.slice(9)||'dist/POOL-03-V7.html'
info.bytes=statSync(file).size
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:1152,height:864},offline:true,deviceScaleFactor:1})
  const failures=errors(page)
  await page.goto(local(file)+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA,null,{timeout:40000})
  await page.evaluate(installMeter)
  info.device=await page.evaluate(()=>{
    const gl=document.querySelector('#screen').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info')
    return gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER)
  })
  const patch={
    hallway:{runner:[501,536,560,564],near:[338,732,506,763],farDoor:[475,454,552,481],wall:[599,406,636,458]},
    guest501:{cart:[779,593,847,664],flute:[657,310,707,362],door:[191,418,289,527]},
  }
  // Every suite on axis at the same distance and focal length. Record
  // linear input before AGC, including the leaf at unlit 506.
  if(has('doors')){
    info.suites={}
    for(const [name,q] of Object.entries(doors)){
      await page.evaluate(prepareTake,{name,q,floor:id})
      const x=576+(+name%2?96:-96)
      const r=await page.evaluate(rect=>inspectLight(rect),{
        number:[548,397,604,416],lock:[x-7,556,x+7,582],
        leaf:[531,481,621,528],foot:[515,739,637,773],pile:[524,812,628,843]
      })
      assert(!r.hot&&r.dark<.08&&r.patch.leaf.mid>.0003,'lost suite door '+name)
      info.suites[name]={q,...r}
      console.log(name,'dark',r.dark,...Object.entries(r.patch).map(([k,p])=>k+' '+p.mean))
    }
  }
  if(has('images'))for(const name of selected.length?selected:Object.keys(cameras)){
    const q=cameras[name]
    assert(q,'unknown camera '+name)
    const p=await page.evaluate(prepareTake,{name,q,floor:id,zoom:q[8]})
    const light=await page.evaluate(rect=>inspectLight(rect),patch[name]||{})
    assert.equal(p.stats.find(r=>r.id===id).checksum,atlas.checksum,'stale offline build')
    if(name==='railCourt')assert.equal(p.pass,'H+2 mirror -17.899')
    if(name==='hallway'){
      const {near,runner,farDoor}=light.patch
      assert(near.mid>.003&&runner.mid>.004&&farDoor.mid>runner.mid*1.5,'lost separation at 05')
    }
    if(name==='guest501'){
      const {door,cart,flute}=light.patch
      assert(flute.mean>3*cart.mean&&cart.mean>3*door.mean,'lost 501 sconce')
    }
    assert(!light.hot&&light.peak>.01,'bad sensor input '+name)
    info.shots[name]={q,...p,light}
    console.log(name,p.room,p.calls,p.triangles,p.pass,light.peak,...Object.entries(light.patch).map(([k,v])=>k+' '+v.mean))
    for(const mode of has('one')?['clean']:['clean','clay','dv']){
      const {pose,at,png}=await page.evaluate(mode=>{
        const v=poolQA.draw(mode)
        return {pose:v.pose,at:v.time,png:mode==='dv'||v.w!==innerWidth||v.h!==innerHeight?null:poolQA.image()}
      },mode)
      assert.deepEqual([pose,at],[p.pose,p.at])
      const path=dir+'/'+name+'-'+mode+'.png'
      if(png)writeFileSync(path,Buffer.from(png.split(',')[1],'base64'))
      else await page.screenshot({path})
    }
  }
  if(has('play')){
    info.walk=await page.evaluate(async()=>{
      const a=poolQA
      await a.place('H+2',[-25.44,1.58,6.3,-16.982,1.58,5.9],{},5)
      await a.wait()
      let metres=0,ticks=0
      const rooms=new Set()
      for(const [x,z] of [[-22.5,5.742],[-19.884,5.687],[-17.15,6.14],[-17.15,-1.05],
        [-7.7,-1.05],[1.75,-1.05],[1.75,8.05],[-8.76,8.05],[-17.15,7.14],[-20.384,6.35],[-23.6,7.243],[-25.44,6.3]]){
        const p=a.state().local,d=Math.hypot(x-p.x,z-p.z),n=Math.ceil(60*d/2.68)
        a.point({yaw:Math.atan2(x-p.x,p.z-z),pitch:-.145})
        metres+=d
        for(let i=0;i<n;i++){
          const s=await a.step(1,{forward:60*d/(2.68*n)},i%8===0)
          if(!s.ground)throw Error('unsupported at '+JSON.stringify(s.local))
          rooms.add(s.room)
        }
        const s=await a.step(32)
        a.draw('dv')
        if(Math.hypot(x-s.local.x,z-s.local.z,s.local.y)>.022)throw Error('obstruction '+JSON.stringify(s.local))
        ticks+=n+32
      }
      return {metres,ticks,rooms:[...rooms]}
    })
    assert.deepEqual(info.walk.rooms,['guest','court','front'])
    console.log('F → 504 → 188 → 05 → F',info.walk.ticks,info.walk.metres.toFixed(2)+' m')
  }
  if(has('profile')){
    info.timing={}
    for(const name of ['hallway','low504','toF']){
      await page.evaluate(prepareTake,{name,q:cameras[name],floor:id})
      await page.evaluate(()=>{poolQA.draw('dv');poolQA.play();poolQA.resetTiming()})
      await page.waitForFunction(()=>poolQA.state().samplesMs.length>=96,null,{timeout:30000})
      const result=await page.evaluate(()=>{
        poolQA.pause()
        const s=poolQA.state(),time=s.samplesMs.slice(16).sort((a,b)=>a-b)
        const at=q=>+time[Math.ceil(time.length*q)-1].toFixed(2)
        return {n:time.length,p50:at(.5),p95:at(.95),max:at(1),calls:s.gpu.calls,tris:s.gpu.triangles,lost:s.lost}
      })
      assert(result.n>=80&&!result.lost&&result.p50>0)
      console.log(name,result)
      info.timing[name]=result
    }
  }
  assert.deepEqual(failures,[])
}finally{
  await browser.close()
  writeFileSync(dir+'/results.json',JSON.stringify(info,null,2))
}
