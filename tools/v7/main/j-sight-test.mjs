// Check the far mouth of the straight J corridor before entering it.
// --main-only selects the two test bays even on a retail checkout.
// --images writes real, synchronized clean / clay / DV views. No mocked GL.
import {launch,local,errors} from '../browser.mjs'
import {modules} from '../import.mjs'
import {installMeter} from './linear.mjs'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'

const args=process.argv.slice(2),has=k=>args.includes('--'+k)
const option=(k,d)=>args.find(s=>s.startsWith('--'+k+'='))?.split('=')[1]??d
const legacy=has('legacy'),low=has('low'),win=has('win'),solo=has('main-only')
const file=option('target',solo?'dist/main/POOL-03-V7.html':'dist/POOL-03-V7.html')
const dir='checks/v7/'+option('out','j-sight'+(legacy?'-old':'')+(solo?'-main':'')+(win?'-win':'')+(low?'-low':''))
mkdirSync(dir,{recursive:true})
const {throughJ,links,floors,streaming,Regions}=await modules(`
 export {throughJ,streaming} from './src/v7/app/stream'
 export {Regions} from './src/v7/shared/registry'
 export {links,floors} from './src/v7/shared/world'`)
const {a,b}=links.J
const [X,Y,Z]=a.world,U=b.world[0]
assert.deepEqual([U-X,Y,Z],[15.25,-11.65,12.2])
let rays=0
for(const dir of [1,-1]){
 const [near,far]=dir===1?[a,b]:[b,a]
 for(let d=.125;d<60;d+=.5)for(let l=-.95;l<.951;l+=.1)for(let r=-.95;r<.951;r+=.1){
   const p={x:near.world[0]-dir*d,y:Y,z:Z+l+(l-r)*d/(U-X),yaw:0,pitch:0}
   assert.equal(throughJ(near.f,p,{}),undefined)
   assert.equal(throughJ(near.f,p,{power:1}),far.f)
   assert.equal(throughJ(near.f,{...p,z:Z+20},{power:1}),undefined)
   rays++
 }
}
// Visibility must not usurp a partner's own independent prefetch slot.
{
 const ids=new Set([a.f,b.f,'J','flights','M2'])
 const regions=new Regions(async def=>({def,dispose(){}}))
 for(const id of ids)regions.register(id,async()=>({id,approaches:id===b.f?[{to:'M2',at:[b.local[0]+6,0,b.local[2]],radius:2}]:[]}))
 const stream=streaming(regions,ids,e=>{throw e})
 const p={x:U+6,y:Y,z:Z,yaw:0,pitch:0}
 await stream.load(b.f)
 stream.seek(b.f,p,{power:1},'',0)
 assert.deepEqual([...regions.wanted].sort(),[a.f,b.f,'J','M2'].sort())
 stream.seek(b.f,{...p,z:Z+12},{power:1},'',1.4)
 assert.deepEqual([...regions.wanted].sort(),[b.f,'J'].sort())
 regions.dispose()
}
console.log(rays,'sightline checks · independent neighbour retained')
if(has('geometry'))process.exit(0)

const browser=await launch()
try{
 const page=await browser.newPage({offline:true,viewport:{width:960,height:720}})
 const faults=errors(page)
 if(win)await page.addInitScript(low=>{
   Object.defineProperty(navigator,'platform',{get:()=> 'Win32'})
   Object.defineProperty(navigator,'deviceMemory',{get:()=>low?4:8})
 },low)
 await page.goto(local(file)+'?qa'+(low?'&low':''))
 await page.waitForFunction(()=>window.poolQA)
 await page.evaluate(installMeter)
 const report={rays,sha:createHash('sha256').update(readFileSync(file)).digest('hex'),win,low,solo,readings:[]}
 const save=option('save','')
 const log=()=>writeFileSync(dir+'/report.json',JSON.stringify(report,null,2))
 const start=save?JSON.parse(readFileSync(save,'utf8')):null
 report.route=await page.evaluate(async({links,start,origin})=>{
   const {a,b}=links.J
   const [x0,y,z0]=a.world,x1=b.world[0]
   const q=poolQA
   let s=start?await q.load(start):await q.place(a.f,[-5.24,1.58,4.412,-5.24,1.58,11.2],{l0C:1,l0Key:1,l0Fuse:1})
   const frames=[],rounds=[],saves=[],requests=[],release=[],peak={active:0,calls:0,triangles:0}
   let count=0,length=0,queued=0,missing=0,requested,view=0,blocked=0,passes=0,t0
   const need=(ok,why)=>{if(!ok)throw Error(why+' '+JSON.stringify([s.pose,s.tag,s.room,s.active,s.wanted,s.prompt]))}
   need(!s.flags.power,'must start without garage power')
   const refresh=async()=>{
     await new Promise(r=>requestAnimationFrame(r))
     const t=performance.now()
     if(t0)frames.push(t-t0)
     t0=t;queued=0
     q.renderFrame()
     const d=q.state()
     peak.calls=Math.max(d.gpu.calls,peak.calls)
     peak.triangles=Math.max(d.gpu.triangles,peak.triangles)
   }
   function record(name){
     const v=q.save()
     need(v,'snapshot unavailable')
     saves.push({name,v})
   }
   async function tick(input={}){
     const prev=s
     s=await q.step(1,input);count++
     length+=Math.hypot(s.pose.x-prev.pose.x,s.pose.z-prev.pose.z)
     need(s.ground&&!s.lost&&!s.loading,'lost ground')
     if(!s.flags.power)need(!s.wanted.includes(b.f),'early west door')
     const to=s.floor===a.f?b.f:a.f
     if(s.tag==='J'&&prev.tag!=='J')passes++
     peak.active=Math.max(peak.active,s.active.length)
     if(s.wanted.includes(to)&&!prev.wanted.includes(to)){
       requested={to,tick:count,start:performance.now(),p:s.pose}
       requests.push(requested)
     }
     if(requested&&s.active.includes(requested.to)){
       requested.loaded=count;requested.ms=performance.now()-requested.start;requested=null
     }
     if(!s.wanted.includes(to)&&prev.wanted.includes(to))release.push([to,count])
     const d=s.floor===a.f?x0-s.pose.x:s.pose.x-x1
     const visible=(s.tag==='J'||d>0&&Math.abs(s.pose.z-z0)<.95+1.9*d/(x1-x0))
     if((s.floor===a.f||s.floor===b.f)&&s.flags.power&&visible){
       view++
       if(!s.active.includes(to))missing++
     }
     // Give each in-flight generation a real display frame, even on
     // the M1 approach where the caller is still in the phone bay.
     const loading=s.wanted.some(id=>!s.active.includes(id))
     if(++queued>=(loading?1:6))await refresh()
   }
   async function hold(n,input){for(let i=0;i<n;i++)await tick(input)}
   async function walk(x,z){
     let quiet=0,last=Infinity
     for(let i=0;;i++){
       const u=s.pose.x-x,v=s.pose.z-z,d=Math.hypot(u,v)
       if(d<.044)return
       if(d<last-.003){last=d;quiet=0}
       else need(++quiet<61,'blocked to '+[x,z])
       need(i<1700,'travel timer')
       await tick({forward:Math.min(1,d*2.6),dx:s.pose.yaw-Math.atan2(u,v),dy:s.pose.pitch,sprint:true})
     }
   }
   async function run(points){for(const [x,z] of points)await walk(x+origin[0],z+origin[2])}
   async function look(yaw,pitch=0){
     await tick({dx:s.pose.yaw-yaw,dy:s.pose.pitch-pitch})
     await hold(9)
   }
   async function take(name,direction){
     await hold(20)
     const yaw=-direction*Math.PI/2
     await look(yaw+Math.PI)
     await look(yaw)
     record(name)
     const out={name,p:s.pose,active:s.active,tag:s.tag,room:s.room}
     q.draw('clean')
     out.mean=inspectLight({centre:[570,428,582,436]}).patch.centre.mean
     rounds.push(out)
   }
   if(start){
     for(const [x,,z] of links.C.path)await walk(x,z)
     await run([[24.86,.35],[3,.35],[-1.12,.35],[-1.12,4.412],[-5.234,4.412]])
   }
   await run([[-5.25,11.2]])
   await hold(10)
   await look(-Math.PI/2)
   await hold(99,{forward:1,sprint:true})
   blocked=s.local.x
   need(blocked<-.37&&blocked>-.54,'shutter failed')
   const cable=[[-5.25,11.2],[-5.234,4.412],[-5.22,.431],[-12.921,.431],[-12.921,-6.031],[-10.326,-6.031],[-10.326,-9.735],[-7.9,-10.52]]
   await run(cable)
   await hold(17);await look(0,-.037)
   need(s.prompt.includes('录像回路'),'power handle')
   await hold(63,{use:true});await hold(2)
   need(s.flags.power&&!s.wanted.includes(b.f),'unexpected far room at switch')
   const back=[...cable].reverse()
   await run(back)
   await take('bay',1)
   await walk(x0-9,z0);await take('ramp9',1)
   await walk(x0-3.43,z0);await take('ramp3',1)
   await walk(x0+2,z0);await take('through',1)
   await walk(x1+5.5,z0);await take('phone5',-1)
   for(let i=0;i<2;i++){
     await walk(x1+5.5,2.63);await hold(32)
     need(s.floor===b.f&&s.room==='phone'&&!s.wanted.includes(a.f)&&!s.active.includes(a.f),'garage retained by telephone')
     if(!i)record('telephone')
     await walk(x1+5.5,z0)
     await take('reface'+i,-1)
   }
   await walk(x1+3.43,z0);await take('phone3',-1)
   await walk(x1-2,z0);await take('return',-1)
   await walk(x0-10,z0);await take('reverse',1)
   await run(cable.slice(0,4));await hold(44)
   need(s.floor===a.f&&s.room==='bay'&&!s.wanted.includes(b.f)&&!s.active.includes(b.f),'west door retained off axis')
   need(passes===2,'J crossing count')
   frames.sort((a,b)=>a-b)
   return {saves,rounds,count,length,view,missing,passes,blocked,requests,release,peak,
     rendered:frames.length,p95:frames[Math.floor(frames.length*.95)],maxFrame:frames.at(-1)}
 },{links,start,origin:floors[a.f].origin})
 const saves=report.route.saves
 delete report.route.saves
 log()
 console.log('Walk',JSON.stringify({...report.route,rounds:undefined}))
 for(const {name,v} of saves){
   const row=await page.evaluate(async({v,name})=>{
     const q=poolQA
     q.draw('clean')
     const first=await q.load(v),stamp=q.save()
     const centre=()=>inspectLight({patch:[570,428,582,436]}).patch.patch.mean
     const one=centre()
     const delta=Math.hypot(...Object.keys(v.pose).map(k=>v.pose[k]-first.pose[k]))
     const res={name,first:first.active,origin:first.floor,tag:first.tag,room:first.room,delta,
       elapsed:stamp.elapsed,flags:stamp.flags,one}
     await q.wait()
     q.draw('clean')
     res.steady=centre()
     if(name!=='telephone'){
       await q.step(106,{zoom:3.8})
       const {optic,active,culled,gpu}=q.draw('clean')
       res.zoom=optic.zoom;res.active=active;res.culled=culled;res.triangles=gpu.triangles;res.calls=gpu.calls
       res.meter=inspectLight({centre:[546,420,606,444]}).patch.centre
       if(name==='phone5')res.jamb=inspectLight({
         left:[94,232,134,481],right:[1018,232,1058,481],wall:[14,232,54,481]
       }).patch
     }
     return res
   },{name,v})
   if(has('images'))writeFileSync(dir+'/'+name+'.save.json',JSON.stringify(v))
   assert.equal(row.elapsed,v.elapsed)
   assert.deepEqual(row.flags,v.flags)
   assert(row.delta<.00001)
   report.readings.push(row)
   log()
   if(has('images')&&['ramp3','phone3','phone5','through'].includes(name)){
     for(const mode of ['clean','clay','dv']){
       const png=await page.evaluate(m=>{poolQA.draw(m);return m==='dv'?null:poolQA.image()},mode)
       const path=dir+'/'+name+'-'+mode+'.png'
       if(png)writeFileSync(path,Buffer.from(png.split(',')[1],'base64'))
       else await page.screenshot({path})
     }
   }
   if(name==='telephone'){assert(!row.first.includes(a.f));continue}
   console.log(name,row.first.join('/'),row.one,row.steady,row.meter.mean)
   if(!legacy){
     assert(row.first.includes(a.f)&&row.first.includes(b.f))
     if(row.jamb){
       const {left,right,wall}=row.jamb
       console.log('J return collars',left.mean,right.mean,'adjacent wall',wall.mean)
       // The 63 mm jacket is dark green paint, below the concrete return
       // but still receives indirect light from the opposite direction.
       assert(Math.min(left.mean,right.mean)>.006&&Math.max(left.mean,right.mean)<.065)
       assert(Math.abs(left.mean-right.mean)<.006&&wall.mean>.052)
     }
     assert(row.one>.005&&row.steady>.005&&row.meter.mean>.005,'Empty far aperture '+name)
   }
 }
 if(legacy)assert(report.route.missing>30)
 else{
   assert.equal(report.route.missing,0,'brief interruption while turning')
   assert(report.route.peak.active<=4)
   assert.equal(report.route.requests.filter(v=>v.loaded).length,3)
 }
 assert.deepEqual(faults,[])
}finally{await browser.close()}
