// Local V7 lobby checks. See --camera-list for both real room-local sets.
// Use --images --play --loss [--win --low] [--meter] [--profile] [--cull]
// --target=checks/v7/base.html and --out=base for a retained earlier version.
import assert from 'node:assert/strict'
import {statSync,mkdirSync,writeFileSync} from 'node:fs'
import * as T from 'three'
import {modules} from '../import.mjs'
import {groups} from '../cameras.mjs'
import {launch,local,errors} from '../browser.mjs'
import {installMeter} from './linear.mjs'
const args=process.argv.slice(2)
const has=k=>args.includes('--'+k),opt=(k,d)=>args.find(s=>s.startsWith('--'+k+'='))?.slice(k.length+3)??d
const low=has('low'),win=has('win'),src=opt('target','dist/POOL-03-V7.html'),prior=src!=='dist/POOL-03-V7.html'
const out='checks/v7/'+opt('out','lobby'+(win?'-win':'')+(low?'-low':''))
const open={paper:1,tape:1,power:1,l0C:1,l0Key:1,l0Fuse:1,l0Seen:1,copy:1,record:1}
const ax=(x,y,z,u,v,w,zoom)=>[x,y,z,u,v,w,0,{},zoom]
const rearLive=(...q)=>{const a=ax(...q);a[7]=open;return a}
const views={
  west:groups.L0.west,
  entryA:[-19.44,1.58,1.51,-25.4,1.53,1.95],
  lobbyA:[-25.21,1.58,1.571,-30.87,1.419,.949],
  fromA:[-30.441,1.58,.879,-19.43,1.27,1.25],
  payA:[-29.027,1.58,5.52,-29.41,1.498,-2.33],
  markerA:[-28.66,1.58,-1.89,-30.744,1.421,-.64],
  signA:[-24.412,1.58,.661,-25.429,1.49,-.85],
  endA:[-26.987,1.58,.176,-27.808,.905,-.952],
  socketA:[-26.973,.929,2.373,-26.301,.321,3.22],
  railA:[-25.57,.929,.376,-24.417,.781,-.851],
  bellA:ax(-27.362,1.58,1.557,-29,2.713,1.2,2.222),
  gongA:ax(-27.362,1.58,1.557,-29,2.438,1.2,2.1),
  mountA:ax(-30.048,1.58,1.091,-29,3.038,1.2,1.65),
  sillA:[-29.406,.929,1.493,-30.817,.021,1.167],
  matA:[-27.481,1.58,1.71,-29.632,.098,1.157],
  leftA:[-30.017,1.58,-.889,-30.731,1.414,-.613],
  rightA:[-30.027,1.58,2.552,-30.72,1.528,2.911],
  lintelA:[-28.521,1.58,.27,-30.786,2.568,1.281],
  chairsA:[-26.959,1.58,4.053,-23.59,.65,4.935],
  fileA:[-29.191,1.58,-1.611,-25.893,1.198,-2.54],
  slotA:[-25.649,1.58,-1.725,-26.294,1.258,-2.534],
  rearA:[-20.719,1.58,-2.543,-27.63,1.34,-1.562],
  ductA:[-24.611,1.58,1.367,-26.119,3.119,2.419],
  ventA:[-24.821,1.58,1.267,-23.68,3.10,-.324],
  rear:groups.L0.rear,
  crossE:[-4.981,1.58,11.433,2.23,1.43,9.952],
  returnE:[5.133,1.58,11.523,-2.143,1.44,9.778],
  lobbyE:[.039,1.58,9.991,-.143,1.365,15.523],
  stairE:ax(-.546,1.58,12.754,.315,1.768,15.48),
  matE:[-.313,.929,12.32,-.178,.012,14.522],
  lintelE:ax(.866,1.58,13.787,.068,2.62,15.393,1.21),
  guardE:[1.138,.929,14.51,1.125,.254,15.435],
  signE:[1.21,1.58,14.608,1.527,1.568,15.437],
  aisleE:[-4.993,1.58,8.012,1.501,1.406,8.323],
  boardE:[.017,1.58,11.727,-.12,1.483,9.226],
  foldedE:[0,1.58,14.5,0,1.58,9.222],
  onlineE:rearLive(0,1.58,14.5,0,1.58,9.222),
  pilotE:[2.398,1.58,10.114,2.117,1.494,9.214],
  relayE:rearLive(2.398,1.58,10.114,2.117,1.494,9.214),
  stripE:ax(2.926,1.58,9.92,2.221,1.392,9.222,1.66),
  tapeE:ax(1.071,1.58,10.198,.973,1.52,9.214,1.762),
  noticeE:ax(-.816,1.58,10.109,-.431,1.583,9.228,1.351),
  edgeE:ax(-1.944,1.58,9.795,-1.265,1.596,9.258,1.564),
  railE:[1.787,.929,9.803,.985,.719,9.092],
  fixE:[-2.952,.929,9.755,-2.501,.192,9.224],
  filesE:[-1.606,1.58,13.242,-4.426,1.122,14.367],
  drawerE:[-3.502,1.58,13.738,-3.721,1.451,14.342],
  ductE:[.344,1.58,10.657,-1.218,3.109,12.022],
  ceilingE:[-1.098,1.58,11.661,1.204,3.115,9.221]
}
if(has('camera-list')){console.log(JSON.stringify(views));process.exit()}
const names=args.filter(s=>!s.startsWith('--'))
for(const id of names)assert(id in views,'unknown '+id)
assert(/^checks\/v7\/[a-zA-Z0-9_-]+$/.test(out))
const {survey,measure,physics,frame,charts,links,rooms,layout,approaches,postings,craft,occupation}=await modules(`
 export {build as survey} from './src/v7/main/office'
 export {measure} from './src/v7/shared/survey'
 export {physics} from './src/v7/shared/physics'
 export {frame,links,rooms} from './src/v7/shared/world'
 export {charts} from './src/v7/shared/charts'
 export {layout} from './src/v7/shared/print-layout'
 export {craft} from './src/v7/main/craft'
 export {occupation} from './src/v7/main/craft/occupation'
 export {approaches} from './src/v7/main/craft/lobby'
 export {postings} from './src/v7/main/craft/lobby-board'
`)
const plan=measure(survey),L=frame('L0'),atlas=charts(plan),sim=await physics()
function printBudget(){
 const unique=parts=>[...new Map(parts.flatMap(p=>p.mat.mark?[[p.mat.mark.key,p.mat.mark]]:[])).values()]
 const count=marks=>marks.reduce((sum,m)=>sum+m.w*m.h,0)
 const furniture=count(unique([...measure(craft).parts,...measure(occupation).parts]))
 assert(furniture<4e6,'furnishings print budget')
 const marks=unique(plan.parts)
 function sheet(low){
   const {w,h,scale,cells}=layout(marks,low)
   assert(w<=2048&&h<=4096)
   assert.equal(scale,low?.79:1,'scaled down print atlas')
   assert.equal(cells.size,marks.length)
   return {w,h,scale,pixels:w*h}
 }
 return {furniture,count:marks.length,native:count(marks),full:sheet(false),low:sheet(true)}
}
// The cap of each slotted screw is a nine-sided cylinder of h/r=.48
// followed by its slot. Cast back into the real caps, plates and sleeves.
function fittings(){
 const extra=measure(k=>{approaches(k);postings(k)})
 assert.deepEqual([extra.solids,extra.walks,extra.lights],[[],[],[]])
 const box=new T.BoxGeometry(),paper=new T.PlaneGeometry(),mat=new T.MeshBasicMaterial({side:T.DoubleSide})
 const heads=[],seats=[],key=p=>p.matrix.elements.join('/')
 const fit=new Set(extra.parts.map(key))
 let slot=false
 for(const p of plan.parts){
   const [x,,z]=p.matrix.elements.slice(12,15)
   if(p.mat.bakeOnly||p.moving>=0||!(x>=-31.25&&x<=-18.8&&z>-3.8&&z<6.2||Math.abs(x)<=5.8&&z>=5.8&&z<=15.7))continue
   if(slot){slot=false;continue}
   const {x:w,y:h}=new T.Vector3().setFromMatrixScale(p.matrix)
   if(p.kind==='cyl'&&p.seg===9&&Math.abs(h/w-.24)<1e-6&&fit.has(key(p))){
     slot=true;heads.push(p);continue
   }
   const g=p.geometry??(p.kind==='box'?box:p.kind==='print'?paper:null)
   if(!g||p.mat.mat==='trace')continue
   const mesh=new T.Mesh(g,mat)
   mesh.matrixWorld.copy(p.original??p.matrix)
   seats.push(mesh)
 }
 let maxGap=0,hidden=0
 for(const p of heads){
   const cm=new T.Vector3().setFromMatrixPosition(p.matrix),v=new T.Vector3(0,-1,0).transformDirection(p.matrix)
   const {x:d}=new T.Vector3().setFromMatrixScale(p.matrix)
   const centre=cm.addScaledVector(v,d*.115)
   const ray=new T.Raycaster(centre.clone().addScaledVector(v,-.004),v,0,.034)
   const hit=ray.intersectObjects(seats,false)[0]
   const gap=hit?.distance-.004
   assert(hit&&Math.abs(gap)<.0001,'screw not seated at '+centre.toArray()+' by '+gap)
   maxGap=Math.max(maxGap,gap);hidden=Math.min(hidden,gap)
 }
 assert(heads.length>180)
 assert.deepEqual(extra.joints.map(j=>[j.key,j.show,j.hide]),[['E',false,true],['E',true,false]])
 return {heads:heads.length,maxGap,hidden,planes:surfaces(fit)}
}
// Opposed butt joints are intentional. Count only same-side planes of
// straight boxes introduced here, against the original room assembly.
function surfaces(fit){
 const planes=new Map()
 let count=0
 for(const p of plan.parts){
   if(p.kind!=='box'||p.mat.bakeOnly||p.moving>=0)continue
   const e=p.matrix.elements,x=e[12],z=e[14]
   if(!(x>=rooms.west.l-.06&&x<=rooms.west.right+.05&&z>=rooms.west.t&&z<=rooms.west.b+.01||
     x>=rooms.stair.l-.04&&x<=rooms.stair.right+.04&&z>=rooms.stair.t&&z<=rooms.stair.b+.035))continue
   const added=fit.has(e.join('/'))
   const h=[0,1,2].map(i=>[e[i],e[i+4],e[i+8]].filter(v=>Math.abs(v)>1e-6))
   if(h.some(v=>v.length!==1))continue
   const half=h.map(v=>Math.abs(v[0])/2)
   for(let a=0;a<3;a++)for(const side of [-1,1]){
     const key=[a,side,Math.round(1e4*(e[12+a]+side*half[a]))].join('/')
     const u=(a+1)%3,v=(a+2)%3,faces=planes.get(key)??[]
     const x=e[12+u],y=e[12+v]
     for(const [X,Y,U,V,lobby]of faces)if(added||lobby){
       assert(Math.abs(x-X)>=U+half[u]-.0002||Math.abs(y-Y)>=V+half[v]-.0002,'overlap '+key)
     }
     faces.push([x,y,half[u],half[v],added]);planes.set(key,faces)
     count++
   }
 }
 return count
}
const report={solids:plan.solids.length,parts:plan.parts.length,charts:atlas.checksum,walks:plan.walks.length,emitters:plan.lights.length,stations:Object.keys(views).length}
report.sheets=printBudget();report.fittings=fittings()
assert.equal(plan.solids.filter(p=>p.id==='ceiling:beam').length,8)
assert.equal(report.solids,394+8)
assert.equal(report.walks,13)
assert.equal(report.emitters,114)
try{
 sim.add('L0',plan)
 for(const [id,q]of Object.entries(views)){
   const [x,,z,,,,feet=0]=q
   const w=L.world(x,feet,z)
   assert(sim.support(...w)&&sim.canStand({x:w[0],y:w[1],z:w[2],yaw:0,pitch:0}),id+' cannot stand')
 }
}finally{sim.dispose()}
console.log(report)
if(!['play','meter','images','profile','loss','cull'].some(has))process.exit(0)
mkdirSync(out,{recursive:true})
writeFileSync(out+'/cameras.json',JSON.stringify(views))
// A and E start inside each room. After placement only forward motion,
// steering, sprint, the decoy bell and a real save/load are used.
function journeys(){
 const legs=[]
 const framePoint=([x,z])=>L.world(x,0,z)
 const extend=([x,y,z],[a,,b],d)=>[x+Math.sign(x-a)*d,y,z+Math.sign(z-b)*d]
 for(const tag of ['A','E'])for(const back of [false,true]){
   const {a,b,path}=links[tag]
   const from=back?b:a,to=back?a:b
   const track=back?path.slice().reverse():path.slice()
   const start=extend(track[0],track[1],from.f==='L0'?tag==='A'?10.5:4.8:1.22)
   const goal=extend(track.at(-1),track.at(-2),to.f==='L0'?tag==='A'?10.5:4.8:1.22)
   track.push(goal)
   const f=frame(from.f),q=[...f.local(...start),...f.local(...track[0])]
   q[1]+=1.58;q[4]+=1.58
   legs.push({id:tag+(back?'-back':'-out'),tag,track,q,from:from.f,to:to.room,sprint:back,flags:tag==='E'?open:{}})
   if(tag==='E'&&back)legs.push({...legs.at(-1),id:'foldE',fold:true,to:from.room,flags:{}})
 }
 const desk=[-12.3,1.2],meet=[-12.3,10.8]
 const west=[[-29.31,1.2],desk,meet,[-19.84,10.78],[-20.58,10.2],[-20.58,8.21],[-24,8.22],[-28.63,8],[-29.31,7.3],[-29.31,1.2]]
 const rear=[[10.56,10.8],[1.23,10.7],[-5.7,10.64],meet,desk,[7.54,1.2],[9.43,1.76],[10.56,7.52],[10.56,10.8]]
 for(const [name,points]of Object.entries({west,rear}))for(const back of [false,true]){
   const route=back?points.slice().reverse():points
   const [[x,z],[u,v]]=route
   const leg={id:name+(back?'-cw':'-ccw'),track:route.slice(1).map(framePoint),from:'L0',to:name==='west'?'west':'typing',
     sprint:true,flags:open,q:[x,1.58,z,u,1.58,v]}
   legs.push(leg)
   if(!back)legs.push({...leg,id:name+'-chase',chase:true,flags:{l0Fuse:1,l0Seen:1,l0Chase:1,l0Wait:+(name==='west'),shadow:3}})
   if(!back&&name==='rear')legs.push({...leg,id:'rear-wait',chase:true,flags:{l0Fuse:1,l0Seen:1,l0Chase:1,l0Wait:1,shadow:3}})
 }
 return legs
}
async function walk({legs,open}){
 const a=poolQA,{hypot,min,atan2,abs}=Math
 const results={}
 for(const {id,tag,track,q,from,to,sprint,flags,fold,chase}of legs){
   await a.place(from,q,flags)
   let s=await a.wait(),distance=0,steps=0,step=0,joined=false,bell=0,near=Infinity,stage=s.clip?.stage
   const rooms=[s.room]
   function test(ok,label){
     if(!ok)throw Error(id+' '+label+' '+JSON.stringify([steps,rooms,s.local,s.motion.E,s.clip?.stage,s.flags]))
   }
   if(chase){
     test(stage==='chase','no pursuit')
     s=await a.step(1,{bell:true})
     bell=s.clip.signal
     test(bell>7,'no decoy')
   }
   for(const [i,[x,,z]]of track.entries()){
     const last=i===track.length-1
     for(let n=0;;n++){
       const p=s.pose,d=hypot(p.x-x,p.z-z)
       if(d<(last?.051:.108))break
       test(n<732,'blocked toward '+i+' '+[x,z])
       s=await a.step(1,{dx:p.yaw-atan2(p.x-x,p.z-z),dy:p.pitch,sprint,forward:min(1,d*(last?1.72:3.4))})
       steps++
       if(s.tag&&!joined){
         test(s.tag===tag,'wrong landing')
         joined=true;s=await a.wait()
       }
       if(rooms.at(-1)!==s.room){rooms.push(s.room);a.renderFrame()}
       if(fold&&s.flags.fold)break
       distance+=hypot(s.pose.x-p.x,s.pose.z-p.z)
       step=Math.max(step,abs(s.pose.y-p.y))
       test(s.ground&&step<.206,'footing')
       if(chase){
         test(s.clip?.stage==='chase','lost pursuit')
         const m=s.clip.porter
         if(m.visible)near=min(near,hypot(s.local.x-m.x,s.local.z-m.z))
       }
     }
     if(fold&&s.flags.fold)break
     a.renderFrame()
   }
   test(joined===!!tag&&s.room===to&&!s.tag,'destination')
   if(fold)test(s.flags.fold&&hypot(s.local.x,s.local.z-14.5)<.01,'wrong E return')
   if(chase)test(Number.isFinite(near)&&rooms.includes('meet')&&rooms.includes('desk')&&rooms.includes(id.startsWith('west')?'wait':'stair'),'loop skipped')
   const end=s.pose
   if(fold||chase||s.floor==='L0'){
     s=await a.step(12)
     const save=a.save()
     test(save,'cannot save')
     await a.load(JSON.parse(JSON.stringify(save)))
     s=await a.wait()
     test(hypot(s.pose.x-save.pose.x,s.pose.z-save.pose.z)<.001&&s.room===to,'moved after reload')
     if(chase)test(s.clip.stage==='chase','lost chase on reload')
     if(s.floor==='L0')test(!!s.motion.E===!!s.flags.paper,'wrong E switch')
   }
   results[id]={rooms,distance,steps,step,bell,near,stage,end}
 }
 const contact=[]
 for(const [x,z,dir,surface]of [[-25.8,.02,-1,-.8125],[-25.73,2.344,1,3.2125],[-26.52,-1.611,-1,-2.5015],
    [-25.51,4.064,1,4.773],[1.95,10.21,-1,9.2135],[-1.24,8.054,1,8.9205],[3.6,13.102,1,14.2835],[-2.951,8.143,-1,7.3175]]){
   await a.place('L0',[x,1.58,z,x,1.58,z+dir],open)
   await a.wait()
   const s=await a.step(53,{forward:1,sprint:true}),clearance=dir*(surface-s.local.z)
   if(Math.abs(clearance-.31)>.0015)throw Error('unexpected contact '+[x,z,s.local.z,clearance])
   contact.push({x,z,room:s.room,surface,at:s.local.z,clearance})
 }
 return {results,contact}
}
// Check the pool direction plate continuously while approaching it.
// A depth tie can blank a whole sign on a single frame at normal entry.
async function sweep({q,corners}){
 const a=poolQA,rows=[]
 await a.place('L0',q,{})
 await a.wait()
 for(let n=0;n<16;n++){
   if(n)await a.step(14,{forward:1})
   const s=a.draw('clean'),{projection:p}=a.sensorInput()
   const xy=corners.map(([x,y,z])=>{
     const axis=i=>p[i]*x+p[i+4]*y+p[i+8]*z+p[i+12]
     return [576*(1+axis(0)/axis(3)),432*(1-axis(1)/axis(3))]
   })
   const col=i=>xy.map(c=>c[i])
   const rect=[Math.min(...col(0)),Math.min(...col(1)),Math.max(...col(0)),Math.max(...col(1))]
   if(rect[0]<3)break
   const reading=inspectLight({arrow:rect}).patch.arrow
   rows.push({x:s.local.x,box:rect.map(Math.round),mid:reading.mid,ripple:reading.ripple,contrast:reading.q95/reading.q05})
 }
 return rows
}
const nearLamp={amber:[440,376,452,388],green:[440,443,452,455],plate:[508,345,642,389],paint:[683,367,731,452]}
const farLamp={amber:[824,433,826,435],green:[824,445,826,447],field:[786,402,853,464]}
const fields={
 lobbyA:{pool:[326,401,369,448],west:[239,374,297,469],lip:[470,297,546,305],mat:[446,659,611,722],floor:[269,665,353,721]},
 entryA:{pool:[539,422,556,443]},
 west:{pool:[424,414,444,441]},
 rightA:{ink:[516,267,667,474]},
 gongA:{gong:[477,204,698,379]},
 lobbyE:{field:[488,326,632,540]},
 foldedE:farLamp,onlineE:farLamp,pilotE:nearLamp,relayE:nearLamp,
 matE:{coir:[366,500,786,712],floor:[74,713,205,787]},
 noticeE:{memo:[470,265,698,568]},
 ductA:{slats:[439,245,717,582]},ductE:{slats:[401,274,650,572]}
}
const result={src,bytes:statSync(src).size,report,shots:{}}
const store=()=>writeFileSync(out+'/report.json',JSON.stringify(result,null,2))
const browser=await launch()
try{
 const width=low?952:1152,height=width*.75
 const page=await browser.newPage({viewport:{width,height},offline:true})
 if(win)await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=> 'Win32'}))
 const failed=errors(page)
 page.on('request',e=>{if(/^https?:/.test(e.url()))failed.push(e.url())})
 const start=performance.now()
 await page.goto(local(src)+'?qa'+(low?'&low':''))
 await page.waitForFunction(()=>window.poolQA,null,{timeout:30000})
 result.startup=performance.now()-start
 result.version=browser.version()
 result.profile=await page.evaluate(()=>{
   const gl=document.querySelector('#screen').getContext('webgl2')
   const debug=gl.getExtension('WEBGL_debug_renderer_info')
   const {w,h,hdr,samples,stats,programs}=poolQA.state()
   return {w,h,hdr,samples,office:stats.find(v=>v.id==='L0'),programs,platform:navigator.platform,renderer:gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)}
 })
 if(!prior)assert.equal(result.profile.office.checksum,report.charts)
 if(win)assert.equal(result.profile.platform,'Win32')
 if(low||win)assert.equal(result.profile.samples,0)
 if(low)assert(!result.profile.hdr)
 await page.evaluate(installMeter)
 if(has('images')||has('meter')||has('cull'))for(const [name,q] of Object.entries(views)){
   if(names.length&&!names.includes(name))continue
   const row=await page.evaluate(async({q,windows,cull})=>{
     const a=poolQA
     await a.place('L0',q.slice(0,6),q[7]||{},5,q[1]-(q[6]||0))
     await a.wait()
     if(q[8])await a.step(96,{zoom:q[8],crouch:q[1]<1.1})
     const s=a.draw('clean')
     let full,linear,delta
     const raw=inspectLight(windows,false,pixels=>{if(cull)linear=pixels})
     if(cull){
       a.culling(false);a.draw('clean')
       inspectLight({},false,pixels=>full=pixels)
       let peak=0,diff=0,mass=0,index=0
       for(let i=0;i<linear.length;i+=4){
         const d=Math.max(Math.abs(linear[i]-full[i]),Math.abs(linear[i+1]-full[i+1]),Math.abs(linear[i+2]-full[i+2]))
         if(d>peak){peak=d;index=i/4}
         if(d>.001)diff++
         mass+=d
       }
       delta={peak,diff,mass,point:[index%raw.w,raw.h-1-Math.floor(index/raw.w)]}
       a.culling(true);a.draw('clean')
     }
     return {room:s.room,tag:s.tag,optic:s.optic,at:s.time,pose:s.pose,y:s.y,calls:s.gpu.calls,tris:s.gpu.triangles,samples:s.samples,raw,delta}
   },{q,windows:fields[name],cull:has('cull')})
   const room=name==='west'||name.endsWith('A')?'west':'stair'
   assert.equal(row.room,room,name+' room')
   assert(!row.raw.hot&&row.raw.peak>.003&&row.raw.dark<.22,name+' invalid camera input')
   if(!prior){
     const {pool,west,mat,floor,amber,green}=row.raw.patch
     if(name==='lobbyA')assert(pool.ripple>.08&&pool.mid<west.mid&&mat.mid<floor.mid,'missing sign or scraper')
     if(name==='pilotE'||name==='foldedE')assert(amber.mid>green.mid*4&&amber.rgb[0]>amber.rgb[1]*2,'missing open line lamp')
     if(name==='relayE'||name==='onlineE')assert(green.mid>amber.mid*4&&green.rgb[1]>green.rgb[0]*1.3,'missing on-line lamp')
     if(row.delta)assert(row.delta.diff===0||row.samples>1&&row.delta.diff<=4&&row.delta.peak<.01&&row.delta.mass<.05,name+' cull '+JSON.stringify(row.delta))
   }
   result.shots[name]=row
   console.log(name,row.room,row.raw.peak,row.raw.dark,row.calls,row.tris,row.delta?.diff||0)
   if(has('images'))for(const mode of has('one')?['clean']:['clean','dv','clay']){
      const take=await page.evaluate(mode=>{
        const a=poolQA,s=a.draw(mode)
        return {pose:s.pose,at:s.time,optic:s.optic,y:s.y,png:mode==='dv'?undefined:a.image()}
      },mode)
      for(const key of ['pose','y','at','optic'])assert.deepEqual(take[key],row[key],name+' moved '+key)
      const png=take.png?Buffer.from(take.png.split(',')[1],'base64'):await page.screenshot()
      assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[width,height])
      writeFileSync(out+'/'+name+'-'+mode+'.png',png)
   }
 }
 store()
 if(has('play')){
   result.play=await page.evaluate(walk,{legs:journeys(),open})
   const corners=[-1,1].flatMap(u=>[-1,1].map(v=>L.world(-30.7361,1.485+.186*u,2.816+.155*v)))
   result.guide=await page.evaluate(sweep,{q:[-19.48,1.58,1.2,-29.1,1.58,1.2],corners})
   store()
   if(!prior)assert(result.guide.length>=13&&result.guide.every(row=>row.contrast>1.5),'blank pool sign')
   console.log('Passed',Object.keys(result.play.results).length,'journeys and',result.play.contact.length,'contacts')
   store()
 }
 if(has('profile')){
   result.timing={}
   for(const id of ['west','fromA','crossE','pilotE']){
     const data=await page.evaluate(async q=>{
       const a=poolQA,wall=[],cpu=[]
       await a.place('L0',q.slice(0,6),q[7]||{},5,q[1])
       await a.wait()
       const initial=a.draw('dv')
       let stamp=0,calls=0,triangles=0
       for(let i=0;i<112;i++){
         const time=await new Promise(requestAnimationFrame),begin=performance.now()
         a.point({yaw:initial.pose.yaw+.437*Math.sin(i*Math.PI/24)})
         const s=await a.step(1,{},true)
         if(s.lost||s.passCount||s.programs!==initial.programs)throw Error('lost context, extra pass or shader change')
         if(i>=16){
           calls=Math.max(calls,s.gpu.calls);triangles=Math.max(triangles,s.gpu.triangles)
           cpu.push(performance.now()-begin);wall.push(time-stamp)
         }
         stamp=time
       }
       function pct(v){
         v.sort((a,b)=>a-b)
         return [v[48],v[91],v[95]].map(n=>+n.toFixed(2))
       }
       return {frames:wall.length,calls,triangles,programs:initial.programs,frameMs:pct(wall),submitMs:pct(cpu)}
     },views[id])
     console.log(id,data)
     result.timing[id]=data;store()
   }
 }
 if(has('loss')){
   result.restore=[]
   for(const id of ['lobbyA','relayE']){
     const before=await page.evaluate(async({q,windows})=>{
       const a=poolQA
       await a.place('L0',q.slice(0,6),q[7]||{},5,q[1])
       await a.wait()
       const gl=document.querySelector('#screen').getContext('webgl2'),ext=gl.getExtension('WEBGL_lose_context')
       const s=a.draw('clean'),raw=inspectLight(windows)
       if(!ext)throw Error('WEBGL_lose_context unavailable')
       gl.canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),251),{once:true})
       ext.loseContext()
       return {pose:s.pose,room:s.room,e:s.motion.E,peak:raw.peak,patch:raw.patch,n:s.recoveries}
     },{q:views[id],windows:fields[id]})
     await page.waitForFunction(n=>poolQA.state().recoveries>n&&!poolQA.state().lost,before.n,{timeout:32000})
     const after=await page.evaluate(windows=>{
       const s=poolQA.draw('clean'),raw=inspectLight(windows)
       return {pose:s.pose,room:s.room,e:s.motion.E,peak:raw.peak,patch:raw.patch,n:s.recoveries}
     },fields[id])
     result.restore.push({id,before,after});store()
     assert.deepEqual(after.pose,before.pose,id+' moved')
     assert.equal(after.room,before.room)
     assert.equal(after.e,before.e)
     assert(after.peak>.04&&after.n>before.n)
     for(const [key,p] of Object.entries(before.patch))assert(Math.abs(p.mean-after.patch[key].mean)<.003,id+' changed '+key)
     console.log(id,'restored',after.n)
   }
 }
 assert.deepEqual(failed,[])
}finally{await browser.close()}
