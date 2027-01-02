// node tools/v7/main/claims-test.mjs
// node tools/v7/main/claims-test.mjs --play --images --profile --loss [--win --low]
// Append pose names to limit captures. --out=NAME writes checks/v7/NAME.
// Claim 041 passes from Mail to First Aid. Keep the withdrawal ticket legible
// on both visits and the central and side aisles open after the call to 06.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync,statSync} from 'node:fs'
import {modules} from '../import.mjs'
import {launch,local,errors} from '../browser.mjs'
import {groups} from '../cameras.mjs'
import {installMeter} from './linear.mjs'

const {build,claim,measure,charts,layout,physics,frame,rooms,carriage,drive,
  firstPost,pitch,shelf,tray,lip,fileRows,drawerHeight,Vector3,Raycaster,Mesh,BoxGeometry,
  CylinderGeometry,SphereGeometry,PlaneGeometry,MeshBasicMaterial,DoubleSide}=await modules(`
  export {build} from './src/v7/main/north'
  export {claim} from './src/v7/main/north/records'
  export {bank as carriage,drive} from './src/v7/main/north/compactor'
  export {firstPost,pitch,shelf,tray,lip} from './src/v7/main/north/claim-carton'
  export {fileRows,drawerHeight} from './src/v7/main/north/claim-cards'
  export {Vector3,Raycaster,Mesh,BoxGeometry,CylinderGeometry,SphereGeometry,PlaneGeometry,MeshBasicMaterial,DoubleSide} from 'three'
  export {measure} from './src/v7/shared/survey'
  export {charts} from './src/v7/shared/charts'
  export {layout} from './src/v7/shared/print-layout'
  export {frame,rooms} from './src/v7/shared/world'
  export {physics} from './src/v7/shared/physics'
`)
const args=process.argv.slice(2)
const mode=value=>args.includes('--'+value)
const arg=(n,def)=>args.find(x=>x.startsWith('--'+n+'='))?.slice(n.length+3)??def
const low=mode('low'),win=mode('win'),images=mode('images')
const name=arg('out','claims'+(low?'-low':'')+(win?'-win':''))
const source=arg('target','dist/POOL-03-V7.html')
assert(/^[\w-]+$/.test(name))
const dir='checks/v7/'+name
mkdirSync(dir,{recursive:true})

const zone='N+1',f=frame(zone),r=rooms.claim,C=groups[zone]
const data=measure(build),bank=measure(claim),rig=await physics()
const marks=array=>[...new Map(array.filter(p=>p.mat.mark).map(p=>[p.mat.mark.key,p.mat.mark])).values()]
const area=s=>s.w*s.h
const print=marks(data.parts)
const atlas=charts(data)
const stats={parts:data.parts.length,blocks:data.solids.length,light:atlas.checksum,texels:atlas.width*atlas.height,
  slip:print.length,pixels:print.reduce((n,m)=>n+area(m),0),
  normal:area(layout(print,false)),fallback:area(layout(print,true)),claim:bank.parts.length,
  claimed:marks(bank.parts).reduce((n,m)=>n+area(m),0)}
console.log('N+1',JSON.stringify(stats))

// Cameras use local metres, optional last value selects the ordinary lens zoom.
const shots={
  claim:C.claim,claimTag:C.claimTag,
  across:[-5.658,1.578,-5.128,-16.79,1.264,-5.54],
  centre:[-11.541,1.585,-1.046,-11.81,1.616,-11.491],
  incident:[-6.586,1.562,-4.367,-5.961,1.29,-3.571],
  handle:[-6.96,.929,-4.212,-6.093,1.163,-3.691],
  lock:[-6.417,.929,-4.232,-6.161,.206,-3.649],
  brass:[-6.033,1.58,-4.137,-5.705,1.61,-3.671,2.6],
  track:[-6.819,.929,-2.665,-6.057,.036,-1.524],
  stop:[-11.172,.929,-7.219,-10.082,.143,-7.731],
  slider:[-8.621,1.578,-3.921,-9.656,1.19,-3.694],
  hole:[-6.778,1.575,-1.452,-6.317,1.412,-1.527],
  tabs:[-8.584,1.577,-1.437,-8.012,1.414,-1.432],
  corner:[-14.271,.929,-9.55,-14.716,.973,-9.51],
  rows:[-8.562,1.616,-11.134,-8.585,1.186,-6.119],
  against:[-6.782,1.547,-7.147,-6.773,1.155,-11.355],
  low:[-8.681,.929,-7.558,-9.133,.84,-9.634],
  liminal:[-11.713,1.618,-10.978,-11.419,1.176,2.541],
  tears:[-10.726,1.57,-10.862,-9.344,1.879,-8.303],
  packet:[-8.526,1.597,-11.824,-8.014,.928,-12.636],
  folded:[-8.648,1.582,-8.451,-8.05,1.705,-8.757],
  thumb:[-8.49,1.579,-8.367,-8.052,1.373,-8.266,2.43],
  worn:[-9.746,.929,-6.792,-9.274,1.214,-7.418,1.91],
  strip:[-9.717,.929,-6.945,-9.274,1.214,-7.418,2.5],
  year:[-10.164,1.597,-6.824,-9.762,2.11,-7.401],
  casters:[-11.249,.929,-9.507,-9.476,.071,-9.604,1.92],
  rail:[-8.611,.929,-9.481,-8.329,.03,-9.57,1.88],
  note:[-5.999,1.589,-4.264,-5.672,1.553,-3.646,1.52],
  returnTag:[-5.912,1.562,-4.521,-5.739,1.59,-3.648],
  holder:[-6.117,1.568,-4.247,-5.991,1.632,-3.633,2.125],
  dome:[-10.039,.932,-6.873,-9.325,1.194,-7.434],
  keyway:[-5.999,.932,-4.146,-6.012,1.19,-3.61,1.505],
  serviceSide:[-6.714,.929,-3.217,-6.292,1.148,-3.416],
  package:[-8.549,1.591,-9.637,-8.058,1.441,-9.829],
  seal:[-8.602,1.587,-9.508,-8.052,1.536,-9.937,2.31],
  tear:[-10.524,1.579,-2.236,-9.831,1.442,-2.033,1.81],
  sticky:[-6.424,.931,-5.986,-6.61,.011,-4.799],
  aisleEntry:[-7.434,1.557,-5.073,-5.915,1.364,-3.594],
  sideLamp:[-8.629,1.577,-9.969,-7.998,1.418,-9.571],
  acrossCart:[-7.727,1.578,-6.616,-5.131,1.327,-3.731],
  straight:[-11.373,1.533,-6.411,-5.039,1.313,-5.181],
  priorClaim:[-6.537,1.577,-4.652,-5.863,1.248,-3.666],
  alcove:[-11.394,1.564,-6.225,-7.289,1.676,-11.775],
  desk:[-16.028,1.618,-11.753,-15.749,1.002,-12.691],
}
// Read the input before camera response, including the narrow soffit and
// sill of the drive recess. An averaged room meter can miss a black return.
const patches={
  claimTag:{ticket:[145,305,239,414],drawer:[513,278,679,382],sill:[231,793,343,804]},
  keyway:{soffit:[69,162,337,218],wheel:[302,253,770,645],panel:[826,279,898,517]},
  holder:{index:[179,361,578,474],pull:[132,601,567,723]},
  package:{stock:[514,332,807,418],board:[564,465,806,548]}
}
function hardware(){
  const near=(a,b)=>Math.abs(a-b)<.00001
  const bounds=p=>{
    const a=p.matrix.elements
    const [x,y,z]=a.slice(12,15)
    const [dx,dy,dz]=[0,1,2].map(j=>.5*(Math.abs(a[j])+Math.abs(a[j+4])+Math.abs(a[j+8])))
    return {x,y,z,dx,dy,dz}
  }
  const racks=bank.solids.filter(p=>p.id==='rolling-file')
  const rails=bank.parts.filter(p=>p.kind==='box').map(bounds)
    .filter(o=>near(o.y,.0065)&&near(o.dz,.0255))
  assert.equal(rails.length,12)
  assert.equal(racks.length,12)
  assert.equal(bank.solids.filter(p=>p.id==='worktable').length,4)
  assert.deepEqual([r.w,r.h,r.d],[13.11,3.3,15.6])
  assert.deepEqual(f.world(r.x,0,r.z),[-54.4,4.3,-5.525])
  let boxes=0,handholds=0,rollers=0,sweep=0,lidGap=Infinity,clear=Infinity,pulls=0
  let tagged=0,taped=0,bowed=0,reveal=Infinity
  for(const [index,location]of racks.entries()){
    const {parts,solids:[body]}=measure(b=>carriage(b,index))
    assert.deepEqual([body.x,body.y,body.z,body.w,body.h,body.d],[0,1.148,.023,.852,2.296,4.366])
    const map=parts.map(bounds)
    for(const [i,p]of parts.entries()){
      const {x,y,z,dx,dy,dz}=map[i]
      assert(Math.abs(x)+dx<=.42601&&y+dy<=2.29601&&y-dy>=.00699&&z+dz<=2.20601&&z-dz>=-2.16001,
        'outside rolling-file collider '+index+' '+JSON.stringify(map[i]))
      if(p.kind==='cyl'&&near(y,.042)&&near(dx,.035)){
        const u=location.x+x*Math.cos(location.yaw),v=location.z+(z-body.z)*Math.cos(location.yaw)
        const guide=rails.find(o=>Math.abs(o.x-u)+dx<=o.dx&&Math.abs(o.z-v)+dz<o.dz)
        assert(guide&&near(guide.y+guide.dy,y-dy),'roller missing support')
        rollers++
      }
      if(p.mat.mark?.key.startsWith('N-kraft-')){
        boxes++
        // Derive the shelf index from the base of each carton. Short
        // incident jackets and full-height folders share the same rail.
        const j=Math.floor((y-dy-shelf(0)-tray/2)/.493+.5)
        const base=shelf(j)+tray/2
        assert(near(y-dy,base)&&j>=0&&j<4)
        const col=Math.round((z-firstPost)/pitch-.5),centre=firstPost+(col+.5)*pitch
        assert(col>=0&&col<5)
        const lid=map[i+1]
        assert(near(y+dy,lid.y-lid.dy),'air gap under lid')
        assert(lid.y+lid.dy<shelf(j+1)-tray/2)
        for(const q of [map[i],lid]){
          assert(Math.abs(q.x)-q.dx>.019&&Math.abs(q.x)+q.dx<lip)
          const gap=pitch/2-.016-Math.abs(q.z-centre)-q.dz
          lidGap=Math.min(lidGap,gap)
          assert(gap>.002,'box intersects upright '+gap)
        }
        if(lid.dy>.0265)bowed++
        const sealed=p.mat.mark.key.endsWith('-0')
        const next=parts.slice(i+2,i+5),card=next.find(q=>q.mat.mark?.key==='N-record-stock')
        // A card and optional tape follow the lid. Measure in the actual
        // carton's axes, allowing for the small skew of the paper label.
        if(index===11&&j===3)assert(!card,'October 1998 has already been filed')
        else{
          assert(card,'missing index card')
          const pos=card.geometry.attributes.position,uv=card.geometry.attributes.uv
          assert.equal(pos.count,8)
          const local=p.original.clone().invert().multiply(card.original)
          for(let v=0;v<pos.count;v++){
            const corner=new Vector3().fromBufferAttribute(pos,v).applyMatrix4(local)
            assert(near(corner.z,.0012))
            assert(corner.x>-.18&&corner.x<.18&&corner.y>.193&&corner.y<.329,'index clips seal, opening or lid')
            if(v<4)assert.equal(Math.floor(4*(1-uv.getY(v))),j,'wrong filing quarter')
          }
          tagged++
        }
        if(sealed){
          assert.equal(next[0].mat.mark.key,'N-seal-tape')
          const strip=next[0],pos=strip.geometry.attributes.position
          const local=p.original.clone().invert().multiply(strip.original)
          for(let v=0;v<pos.count;v++){
            const a=new Vector3().fromBufferAttribute(pos,v).applyMatrix4(local)
            assert(a.x>-.255&&a.x<-.186,'seal clips label')
            assert(a.y>.387||(a.y<.335?a.z>.001:a.z>.006),'seal clips front')
          }
          taped++
        }else{
          const pos=p.geometry.attributes.position
          for(let j=0;j<8;j++){
            assert(near(pos.getZ(j+12),0)&&near(pos.getZ(j+20),-.032))
          }
          handholds++
        }
      }
      if(near(dx,.1)&&near(dz,.021)&&p.kind==='mesh'){
        assert(fileRows.some(h=>near(y,h-.038)));pulls++
      }
    }
    const spinner=map[parts.findIndex(p=>p.geometry?.type==='LatheGeometry')]
    assert(spinner&&near(Math.hypot(spinner.x-drive.x,spinner.y-drive.y),drive.r))
    const guards=map.filter(p=>near(p.dy,.002)&&near(p.dz,.053)&&near(p.dx,.374))
    assert.equal(guards.length,2)
    for(const g of guards){
      const gap=Math.min(Math.abs(g.y-fileRows[1]),Math.abs(g.y-fileRows[2]))-g.dy-drawerHeight/2
      assert(near(gap,.002),'drive guard scrapes drawer')
      reveal=Math.min(reveal,Math.abs(g.y-drive.y)-g.dy-drive.r-Math.max(spinner.dx,spinner.dy))
    }
    assert(reveal>.035,'handle contacts guard')
    // Sweep the outer edge of each grip against the adjacent drawer
    // bodies, accounting for the proud withdrawal drawer.
    for(let j=0;j<360;j++){
      const y=drive.y+Math.cos(j*Math.PI/180)*drive.r,edge=Math.max(spinner.dx,spinner.dy)
      const gap=Math.min(y-fileRows[1],fileRows[2]-y)-edge-drawerHeight*.5
      assert(gap>.04,'crank interferes with drawer')
      clear=Math.min(clear,gap);sweep++
    }
  }
  assert.equal(boxes,480)
  assert.equal(rollers,72)
  assert.equal(pulls,48)
  assert(handholds>300&&handholds<400)
  assert.equal(handholds+taped,boxes)
  assert.equal(tagged,470)
  assert(bowed>0&&bowed<30)
  return {boxes,handholds,tagged,taped,bowed,rollers,pulls,sweep,lidGap,clear,reveal}
}
function ticket(){
  const front=data.parts.find(p=>p.mat.mark?.key==='N-compactor-ticket')
  assert(front?.geometry&&front.original)
  const mark=front.geometry.attributes.position
  const origin=new Vector3().setFromMatrixPosition(front.matrix)
  const material=new MeshBasicMaterial({side:DoubleSide})
  const cube=new BoxGeometry(),flat=new PlaneGeometry(),blockers=[]
  for(const p of data.parts){
    if(p===front||p.mat.mat==='glass'||p.mat.mat==='trace')continue
    const centre=new Vector3().setFromMatrixPosition(p.matrix)
    if(centre.distanceTo(origin)>1.6)continue
    const g=p.geometry??(p.kind==='box'?cube:p.kind==='print'?flat:
      p.kind==='ball'?new SphereGeometry(.5,p.seg):new CylinderGeometry(.5,.5,1,p.seg))
    const mesh=new Mesh(g,material)
    mesh.matrixWorld.copy(p.original??p.matrix)
    blockers.push(mesh)
  }
  let rays=0
  for(const q of [shots.claimTag,shots.incident,shots.returnTag,shots.brass,shots.note]){
    const eye=new Vector3(...q.slice(0,3))
    // Sample the part of the actual curved ticket containing 041, the
    // signature and the destination, staying clear of the retaining clip.
    for(let j=2;j<=8;j++)for(let i=1;i<=5;i++){
      const aim=new Vector3().fromBufferAttribute(mark,j*7+i).applyMatrix4(front.original)
      const direction=aim.sub(eye),length=direction.length()
      const line=new Raycaster(eye,direction.normalize(),0,length-.0005)
      assert.equal(line.intersectObjects(blockers,false).length,0,'blocked 041 ticket')
      rays++
    }
  }
  material.dispose()
  return rays
}
const details={...hardware(),ticketRays:ticket()}
console.log('support',details)
rig.add(zone,data);rig.sync({})
for(const [key,[x,y,z]]of Object.entries(shots)){
  const p=f.pose({x,y:0,z,yaw:0,pitch:0})
  assert(rig.canStand(p),'camera collision '+key)
  assert(rig.support(p.x,p.y,p.z),'missing camera support '+key)
}
console.log(Object.keys(shots).length,'camera positions')
function walkGeometry(){
  const at=([x,z])=>f.pose({x:r.x+x,y:0,z:r.z+z,yaw:0,pitch:0})
  let samples=0,metres=0,stops=0
  function walk(route,crouch){
    const p=at(route[0])
    assert(rig.canStand(p))
    for(const point of route.slice(1)){
      const t=at(point),x=p.x,z=p.z,d=Math.hypot(t.x-x,t.z-z),n=Math.ceil(d/.033)
      for(let j=1;j<=n;j++){
        const u=x+(t.x-x)*j/n,v=z+(t.z-z)*j/n
        const ground=rig.move(p,u-p.x,v-p.z,crouch)
        assert(ground&&rig.crouched===crouch&&Math.hypot(u-p.x,v-p.z)<.003,'blocked '+f.local(p.x,p.y,p.z))
        samples++
      }
      metres+=d
    }
  }
  const side=[-1,1]
  // The eight 928 mm aisles are retrieval bays, not exits through the
  // backs of the four sorting tables. Change posture before reversing.
  for(const crouch of [false,true]){
    for(const t of side)for(const s of side){
      for(const x of [2.84*s,4.62*s]){
        const route=[[x-.443,.52*t],[x-.125,1.631*t],[x+.122,3.861*t],[x-.123,5.83*t],[x,6.255*t]]
        walk(route,crouch)
        walk(route.reverse(),crouch)
      }
      for(const x of [1.95,3.73,5.51]){
        const p=at([s*x,.15*t])
        rig.move(p,0,t*3.2,crouch)
        const [,,z]=f.local(p.x,p.y,p.z)
        assert(Math.abs((z-r.z)*t-1.514)<.012,'front stop '+z)
        stops++
      }
    }
    for(const s of side){
      walk([[-7.98*s,.617*s],[0,-.714*s],[7.98*s,.457*s]],crouch)
      walk([[-.512*s,8.426],[.82*s,1.033],[-.678*s,-6.443]],crouch)
    }
  }
  console.log(samples,'samples,',metres.toFixed(2),'m,',stops,'bank stops')
  return {samples,metres,stops}
}
const routes=walkGeometry()
rig.dispose()
if(!images&&!mode('play')&&!mode('profile')&&!mode('loss'))process.exit()
const keep=args.filter(x=>!x.startsWith('--'))
const report={stats,routes,details,bytes:statSync(source).size,shots:{}}
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
  if(win)await page.addInitScript(low=>{
    Object.defineProperty(navigator,'platform',{get:()=>'Win32'})
    Object.defineProperty(navigator,'deviceMemory',{get:()=>low?4:8})
  },low)
  const seen=errors(page)
  const start=performance.now()
  await page.goto(local(source)+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA,null,{timeout:30000})
  report.boot=performance.now()-start
  await page.evaluate(installMeter)
  for(const [name,q]of Object.entries(shots)){
    if(keep.length&&!keep.includes(name))continue
    const t=performance.now()
    const audit=await page.evaluate(async({q,zone,patches})=>{
      const api=window.poolQA
      await api.place(zone,q.slice(0,6),{power:1},5,q[1])
      await api.wait()
      if(q[6])await api.step(83,{zoom:q[6],crouch:q[1]<1})
      const s=api.draw('clean')
      const input=window.inspectLight(patches)
      return {room:s.room,calls:s.gpu.calls,triangles:s.gpu.triangles,programs:s.programs,lost:s.lost,
        buffers:s.buffers,area:s.stats.find(v=>v.id===zone),input}
    },{zone,q,patches:patches[name]})
    report.shots[name]={...audit,q,ms:performance.now()-t}
    assert.equal(audit.room,'claim')
    assert(!audit.lost&&audit.area&&audit.triangles>0&&audit.calls>0)
    if(source==='dist/POOL-03-V7.html'){
      assert.equal(audit.area.checksum,stats.light)
      const {soffit,sill,ticket,index,wheel,stock}=audit.input.patch
      for(const part of [soffit,sill])if(part)assert(part.mid>.003,'drive return is black in '+name)
      for(const part of [ticket,index,wheel,stock])if(part){
        assert(part.mid>.006&&part.hi>part.lo*1.16&&part.ripple>.008,'lost contrast in '+name)
      }
    }
    assert.equal(audit.input.hot,0,'over-bright '+name)
    console.log(name,audit.triangles,audit.calls,audit.input.peak,audit.input.ev)
    if(!images)continue
    for(const view of ['clean','dv','clay']){
      const path=dir+'/'+name+'-'+view+'.png'
      const png=await page.evaluate(mode=>{
        const api=window.poolQA
        api.draw(mode)
        return mode==='dv'?null:api.image()
      },view)
      if(png)writeFileSync(path,Buffer.from(png.split(',')[1],'base64'))
      else await page.screenshot({path})
    }
  }
  if(mode('play')){
    // Reset at the letter only. First delivery, interruption, 06, reverse,
    // an index aisle, return to the ticket and a save all share one body.
    report.walk=await page.evaluate(async({post,clinic,paper,tag})=>{
      const api=window.poolQA
      let s=await api.place('N+1',post,{power:1},5,post[1])
      await api.wait()
      let metres=0,steps=0,frames=0
      const route=[],flags=[]
      function check(ok,why){
        if(!ok||s.lost)throw Error(why+' in '+s.room+' '+JSON.stringify(s.local)+' '+s.prompt)
      }
      async function tick(n=1,k={}){
        s=await api.step(n,k)
        steps+=n
      }
      function snap(){
        api.renderFrame();frames++
      }
      async function walk(points,crouch=false){
        for(const [x,z]of points){
          let j=0
          for(;j<485;j++){
            const {x:a,z:b,yaw,pitch}=s.local,dx=a-x,dz=b-z,d=Math.hypot(dx,dz)
            if(d<.027)break
            await tick(1,{dx:yaw-Math.atan2(dx,dz),dy:pitch,crouch,sprint:!crouch,forward:Math.min(1,d*(crouch?4:1.77))})
            metres+=Math.hypot(s.local.x-a,s.local.z-b)
            if(j%26===0)snap()
          }
          check(j<485,'route blocked before '+[x,z])
        }
        await tick(16,{crouch});snap()
        route.push(s.room)
      }
      async function aim(q){
        const [,,,x,y,z]=q,a=s.local
        await tick(1,{dx:a.yaw-Math.atan2(a.x-x,a.z-z),dy:a.pitch-Math.atan2(y-s.y-a.y,Math.hypot(a.x-x,a.z-z))})
        await tick(4);snap()
      }
      async function read(q,key){
        await aim(q);check(s.prompt.includes('E'),'missing '+key)
        if(key==='paper'){
          await tick(24,{use:true});check(!s.flags.paper&&s.progress>.1,'premature paper')
          await tick(8);check(!s.progress,'call did not disengage')
        }
        await tick(61,{use:true});await tick(5)
        check(s.flags[key],'missed '+key)
        flags.push(key)
      }
      api.draw('dv')
      await read(post,'letter')
      await walk([[-23.655,-5.525],[-17.955,-5.525],[-11.4,-5.525],[tag[0],tag[2]]])
      await aim(tag);check(s.room==='claim'&&!s.prompt,'false input at ticket')
      await walk([[-5.743,-5.51],[-4.845,-5.525],[3.281,-5.525],[4.871,-4.23],[clinic[0],clinic[2]]])
      await read(clinic,'clinic')
      await walk([[4.871,-4.23],[3.281,-5.525],[-4.845,-5.525],[-11.4,-5.525]])
      await walk([[-11.4,2.275],[-11.4,4.124],[paper[0],paper[2]]])
      await read(paper,'paper')
      await tick(53)
      check(s.motion.paper===1,'06 carriage did not return')
      await walk([[-11.4,4.124],[-11.4,2.275],[-11.4,-5.525],[-8.56,-5.525]])
      await walk([[-8.56,-7.117],[-8.66,-10.80],[-8.561,-11.778]],true)
      check(s.y<1.02,'did not crouch')
      await walk([[-8.545,-10.46],[-8.488,-7.901],[-8.56,-5.54],[tag[0],tag[2]]])
      await aim(tag)
      check(!s.prompt&&s.room==='claim','return blocked')
      const save=api.save(),at=s.local
      await walk([[-8.56,-5.54],[-17.955,-5.525],[-23.655,-5.525]])
      s=await api.load(save);await tick(2);snap()
      check(s.room==='claim'&&Math.hypot(s.local.x-at.x,s.local.z-at.z)<.011,'ticket reload')
      for(const key of flags)check(s.flags[key],'lost '+key)
      await walk([[-4.845,-5.525],[-3.517,-5.525]])
      check(s.room==='med','exit after reload')
      return {route,flags,metres,steps,frames}
    },{post:C.post,clinic:C.clinic,paper:C.paper,tag:C.claimTag})
    console.log('60 Hz input',JSON.stringify(report.walk))
  }
  if(mode('profile')){
    // Include pacing and the ordinary DV post pass, not just command
    // submission. Timings are camera sweeps on the local driver's queue.
    report.profile={}
    for(const id of ['claim','rows','incident']){
      const p=await page.evaluate(async q=>{
        const a=window.poolQA,ms=[],submit=[]
        await a.place('N+1',q,{power:1,paper:1},5,q[1]);await a.wait()
        const angle=a.draw('dv').pose.yaw
        let prev=0,calls=0,triangles=0
        for(let i=0;i<80;i++){
          const t=await new Promise(requestAnimationFrame),t0=performance.now()
          a.point({yaw:angle+.556*Math.sin(i*Math.PI/36)})
          const s=await a.step(1,{},true)
          if(s.lost||s.passCount)throw Error('unexpected reflection or context loss in claims')
          if(i>=16){
            ms.push(t-prev);submit.push(performance.now()-t0)
            calls=Math.max(calls,s.gpu.calls);triangles=Math.max(triangles,s.gpu.triangles)
          }
          prev=t
        }
        const quantiles=v=>{
          v.sort((a,b)=>a-b)
          return [v[32],v[60],v[63]].map(t=>Math.round(t*100)/100)
        }
        return {frames:ms.length,calls,triangles,frameMs:quantiles(ms),submitMs:quantiles(submit)}
      },shots[id])
      report.profile[id]=p
      console.log('profile',id,JSON.stringify(p))
    }
  }
  if(mode('loss')){
    const compare=await page.evaluate(async q=>{
      const a=window.poolQA,canvas=document.querySelector('#screen'),gl=canvas.getContext('webgl2')
      const ext=gl.getExtension('WEBGL_lose_context')
      if(!ext)throw Error('context loss unavailable')
      await a.place('N+1',q,{power:1,letter:1,paper:1,clinic:1},5,q[1])
      await a.wait()
      a.draw('clean')
      const before=a.image(),recoveries=a.state().recoveries
      const start=performance.now()
      canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),161),{once:true})
      ext.loseContext()
      while(a.state().recoveries===recoveries||gl.isContextLost()||a.state().lost){
        if(performance.now()-start>22000)throw Error('context restore timed out')
        await new Promise(requestAnimationFrame)
      }
      const end=a.draw('clean')
      return {same:before===a.image(),flags:end.flags,ms:Math.round(performance.now()-start)}
    },C.claimTag)
    for(const key of ['power','letter','paper','clinic'])assert(compare.flags[key])
    assert(compare.same,'context restoration changed the 041 cabinet')
    report.loss=compare
    console.log('restore',JSON.stringify(compare))
  }
  assert.deepEqual(seen,[])
  writeFileSync(dir+'/report.json',JSON.stringify(report,null,2))
}finally{await browser.close()}
