// L0 service vestibule. All shots use the player's actual camera, eye and
// capsule. Use --images, --play, --low, --win, --profile and --loss for live
// acceptance, or --target=old.html for a repeatable before/after comparison.
import assert from 'node:assert/strict'
import {modules} from '../import.mjs'
import {launch,local,errors} from '../browser.mjs'
import {groups} from '../cameras.mjs'
import {installMeter} from './linear.mjs'
import {writeFileSync,mkdirSync,statSync} from 'node:fs'
const args=process.argv.slice(2),has=name=>args.includes('--'+name)
const param=(id,d)=>args.find(a=>a.startsWith('--'+id+'='))?.slice(id.length+3)??d
const low=has('low'),win=has('win'),images=has('images')
const baseline=args.some(a=>a.startsWith('--target='))
const file=param('target','dist/POOL-03-V7.html')
const folder=param('out','gate')+(low?'-low':'')+(win?'-win':'')
assert(/^[\w-]+$/.test(folder))
const dir='checks/v7/'+folder
const {T,build,flights,measure,jointShape,navigation,frame,rooms,physics,layout,charts,jointMatrix,office,officeMotion}=await modules(`
  export * as T from 'three'
  export {build} from './src/v7/main/office'
  export {flights} from './src/v7/main/structure'
  export {navigation} from './src/v7/main/story/navigation'
  export {measure,jointMatrix,jointShape} from './src/v7/shared/survey'
  export {charts} from './src/v7/shared/charts'
  export {frame,rooms} from './src/v7/shared/world'
  export {physics} from './src/v7/shared/physics'
  export {layout} from './src/v7/shared/print-layout'
  export {office} from './whitebox/v7h/office.js'
  export {officeMotion} from './src/v7/main/office-state'
`)
const F=frame('L0'),officeKit=measure(build),landing=measure(flights)
const {parts,solids,joints,lights}=officeKit,marks=[...new Map(parts.flatMap(p=>p.mat.mark?[[p.mat.mark.key,p.mat.mark]]:[])).values()]
const atlas=charts(officeKit),print=layout(marks,low)
const report={file,low,win,baseline,atlas:{id:atlas.checksum,width:atlas.width,height:atlas.height,parts:parts.length,
  solids:solids.length,lights:lights.length,pixels:marks.reduce((s,m)=>s+m.w*m.h,0),
  print:[print.w,print.h,print.scale],marks:marks.length},captures:{}}
console.log('L0',report.atlas)
const open={l0Seen:1,l0C:1,l0Fuse:1,l0Key:1,copy:1,power:1,tape:1}
const half={...open,power:0},off={l0Seen:1,l0Window:8,shadow:1,tape:1}
const keyed={l0Seen:1,l0Chase:1,l0Fuse:1,l0Checked:1,l0Key:1}
const on=(q,s=open)=>[...q,0,s]
const shots={
  gate:groups.L0.gate,
  approachC:[18.611,1.58,1.281,29.414,1.205,1.261],
  aisleC:[22.172,1.58,1.555,30.583,1.32,1.091],
  teaserC:[22.172,1.58,8.025,23.337,1.211,2.193],
  foldC:[22.155,1.58,4.881,23.665,1.379,.705],
  coverC:[21.688,1.58,.606,25.006,1.412,-.876],
  postC:[22.387,1.48,.219,22.919,1.36,-.877],
  tipC:[22.432,.929,2.987,23.988,.532,3.455],
  reverseC:[26.884,1.58,.832,19.016,1.384,1.342],
  betweenC:[26.383,1.58,1.958,30.872,1.407,-.827],
  lockC:[29.476,1.58,1.307,30.764,1.228,1.329],
  barC:[30.1,.929,.998,30.82,.994,1.271],
  paneC:[30.139,1.58,1.364,30.923,1.688,1.568],
  trimC:[29.457,1.58,1.428,30.942,2.445,2.211],
  groundC:[30.087,.929,1.363,30.9,.074,1.204],
  lampC:[29.59,1.58,-.179,30.747,1.486,-.318],
  trimD:[29.122,1.58,-2.295,30.731,2.129,-1.138],
  latchD:[29.579,1.58,-1.93,30.74,1.145,-1.91],
  returnD:[30.084,.929,-1.577,29.073,.965,-2.492],
  stackC:[23.873,1.579,4.066,28.098,1.452,4.665],
  leafC:[27.808,1.493,3.914,27.306,1.41,4.831],
  scaleC:[27.229,1.58,4.314,27.38,1.748,4.813],
  toeC:[28.257,.929,3.996,28.354,.224,4.912],
  chaseC:[29.722,1.58,4.11,27.357,1.201,4.572],
  slotC:[29.603,1.58,4.408,28.427,2.353,5.212],
  plenumC:[25.499,1.58,3.992,25.501,2.578,5.503],
  runC:[29.476,1.58,-2.558,23.161,1.803,-2.291],
  riserC:[26.487,1.48,-1.693,27.388,1.175,-2.206],
  heaterC:[28.246,.929,-1.82,27.409,.338,-2.335],
  backC:[24.798,1.58,-2.281,21.771,1.441,-2.379],
  crownC:[24.662,1.58,-1.597,22.179,2.513,-2.258],
  pipeC:[24.704,1.58,-1.53,24.25,2.56,-2.438],
  serviceC:[25.442,1.58,-2.49,24.558,1.435,-1.056],
  drawingC:[25.51,1.572,4.177,25.658,1.501,3.453],
  bellC:[29.363,1.58,3.514,30.746,2.038,4.207],
  stackFace:[24.516,1.58,4.426,25.64,1.346,5.277],
  plateC:[30.342,.929,1.352,30.803,.948,1.296],
  pilotC:[30.191,1.58,-.325,30.677,1.366,-.357],
  shutC:on([28.233,1.58,4.122,28.533,1.668,4.852],off),
  liveD:on([26.064,1.58,4.231,26.23,1.736,4.816]),
  lowD:[26.064,1.58,4.231,26.23,1.736,4.816],
  stareC:on([23.21,1.585,1.294,30.62,1.375,1.15],off),
  alarmC:on([27.862,1.585,-.158,30.921,1.29,.383],off),
  openC:on([28.711,1.58,.773,31.242,1.292,1.474],half),
  insideC:on([31.744,1.58,1.281,28.422,1.017,1.142]),
  duetC:on([27.576,1.58,.737,30.983,1.28,-.214]),
  upD:on([30.199,1.58,-1.771,32.808,1.884,-1.837]),
  markC:on([30.284,1.58,.209,30.75,1.45,-.36]),
  downC:on([29.121,1.58,1.298,33.942,1.265,1.162])
}
shots.pilotKey=on(shots.pilotC,half)
shots.pilotOn=on(shots.pilotC)
shots.lineC=shots.shutC.slice(0,6)
const addresses=Object.keys(shots)
const names=args.filter(a=>!a.startsWith('--'))
for(const n of names)assert(n in shots,'Unknown gate camera '+n)
const chosen=names.length?names:addresses
// Replay the real V7H loop, plus a turn through each service aisle. Both
// postures use the stock swept capsule, a support query every 40 mm and no
// correction warps. Assess eye rays and the porter with game navigation.
const point=([x,z])=>({x,z})
const route=office.runs[2]
const tea=[[17,14.04],[18.34,12.84],[21.42,12.84],[22.12,12.1],
  [22.12,8.05],[22.12,2.15],[21.24,1.2],[18.32,1.2]]
const sideRoutes=[
  [[22.12,1.2],[22.12,3.519],[22.796,4.132],[29.277,4.132],[29.684,3.759],[29.684,1.2]],
  [[22.12,1.2],[22.12,-.69],[22.57,-1.48],[22.987,-2.152],[26.33,-2.152],
    [26.737,-1.569],[28.136,-1.569],[29.61,-1.9],[29.61,1.2]]
]
const gp=rooms.gate
assert.deepEqual([gp.x,gp.z,gp.w,gp.d,gp.h],[25.8,1.2,10.2,9.6,3.15])
for(const [id,x,z,w] of [['tea',22.12,6,2.18],['hall',20.7,1.2,2.4],['pipe',30.9,1.2,2.4],['back',30.9,-1.9,2.4]]){
  const d=gp.doors.find(d=>d.o===id)
  assert(d&&Math.hypot(d.x-x,d.z-z)<1e-4&&Math.abs(d.width-w)<1e-4,id+' moved')
}
const stat=report.walk={distance:0,samples:0,steps:0,enemy:0,occlusions:0,station:0,hinges:0}
const box=solids.map(o=>jointShape(o,joints,{})).filter(Boolean),nav=navigation(box)
for(const [id,n] of [['stair:spandrel',2],['gate:main',4],['gate:pipe',2],['electrical',3],['door:C',2],['door:D',2]]){
  assert.equal(box.filter(b=>b.x>20.8&&b.z<6&&b.z>-3.6&&b.id===id).length,n,id)
}
assert(print.scale===(low?.79:1))
const unique=marks.filter(m=>m.key.startsWith('gate:'))
const extra=unique.reduce((n,q)=>n+q.w*q.h,0)
assert(extra<335000,'gate print budget '+extra)
report.atlas.gateArt=extra
// Each leaf carries its two illumination endpoints and its own wired glass.
for(const key of ['C','D']){
  const hinges=joints.filter(q=>q.key===key&&q.swingLight)
  assert.equal(hinges.length,2)
  const plates=parts.filter(p=>p.mat.mark?.key==='gate:lites'&&joints[p.moving]?.key===key)
  assert.equal(plates.length,2)
  for(const p of plates){
    const j=joints[p.moving]
    assert(j&&j.turn&&p.opened)
    const v=new T.Vector3().setFromMatrixPosition(p.matrix),d=new T.Vector3(...j.origin)
    const r=Math.hypot(v.x-d.x,v.z-d.z)
    for(let i=0;i<=60;i++){
      const q=v.clone().applyMatrix4(jointMatrix(j,i/60,new T.Matrix4()))
      assert(Math.abs(q.y-1.73)<1e-5)
      assert(Math.abs(Math.hypot(q.x-d.x,q.z-d.z)-r)<1e-6)
      if(i===60)assert(q.x>31.28&&Math.abs(q.z-d.z)<.066)
      stat.hinges++
    }
  }
}
const pivots=joints.filter(j=>j.origin[0]>25.6&&j.origin[0]<29.17&&j.origin[2]>4.79&&j.origin[2]<4.88&&j.turn?.[2])
assert.equal(pivots.length,6)
for(const k of ['D','fuse']){
  const meters=pivots.filter(j=>j.key===k)
  assert.equal(meters.length,3)
  for(const j of meters){
    const volts=j.turn[2]*-150/1.936
    assert(volts>=117&&volts<=123)
    const ptr=parts.find(p=>p.moving===joints.indexOf(j)&&p.kind==='cyl')
    const centre=new T.Vector3().setFromMatrixPosition(ptr.matrix)
    for(const t of [0,.25,.5,.75,1]){
      const q=centre.clone().applyMatrix4(jointMatrix(j,t,new T.Matrix4()))
      const theta=Math.atan2(j.origin[0]-q.x,q.y-j.origin[1])
      assert(Math.abs(theta-(-.968+1.936*t*volts/150))<.001)
    }
  }
}
const rig=await physics()
function walk(track,crouched=false){
  const pose=F.pose({x:track[0][0],y:0,z:track[0][1],yaw:0,pitch:0})
  rig.posture(crouched)
  assert(rig.support(pose.x,0,pose.z)&&rig.canStand(pose))
  let prev=point(track[0])
  for(const dest of track.slice(1).map(point)){
    const d=Math.hypot(dest.x-prev.x,dest.z-prev.z),steps=Math.ceil(d/.04)
    const dx=(dest.x-prev.x)/steps,dz=(dest.z-prev.z)/steps
    for(let i=0;i<steps;i++){
      const support=rig.move(pose,dx,dz,crouched)
      const v=F.pose(pose,true)
      assert(support&&Math.abs(v.y)<.001&&rig.crouched===crouched)
      const gap=Math.hypot(v.x-prev.x-(i+1)*dx,v.z-prev.z-(i+1)*dz)
      assert(gap<=.003,'contact '+gap+' m at '+JSON.stringify(v)+' to '+JSON.stringify(dest))
      stat.samples++
    }
    stat.distance+=d
    prev=dest
  }
  stat.steps++
}
function loops(){
  rig.sync({})
  for(const path of [route.player,route.enemy,tea,...sideRoutes]){
    for(const track of [path,path.slice().reverse()])for(const short of [false,true])walk(track,short)
  }
  for(const path of [route.enemy,tea,...sideRoutes]){
    for(const track of [path,path.slice().reverse()]){
      for(let i=1;i<track.length;i++){
        const p=point(track[i-1]),q=point(track[i])
        assert(nav.clear(p,q),'blocked porter '+JSON.stringify([p,q]))
        stat.enemy++
      }
    }
  }
  for(const [a,b,visible] of [
    [[25.6,1.2],[25.6,4.1],false],[[25.6,1.2],[25.6,-2.15],false],
    [[22.12,4.12],[28.98,4.12],true],[[19.17,1.2],[29.62,1.2],true],
    [[29.62,1.2],[29.62,-1.9],true],[[22.12,8.05],[22.12,1.2],true],
    [[23.643,3.949],[29.641,1.2],false],[[23.41,-2.19],[29.641,1.2],false]
  ]){
    const p=point(a),q=point(b)
    for(const y of [.929,1.58]){
      assert.equal(nav.visible(p,q,2.02,y),visible,'sight '+[a,b])
      assert.equal(rig.line(...F.world(p.x,2.02,p.z),...F.world(q.x,y,q.z),.02,true),visible)
      stat.occlusions++
    }
    if(!visible)assert(nav.route(p,q)?.length>=3,'detour '+[a,b])
  }
  for(const c of [0,1])for(const d of [0,1]){
    rig.sync({C:c,D:d})
    for(const [v,z] of [[c,1.2],[d,-1.9]])for(const dz of [-.228,0,.228]){
      const p=F.pose({x:29.632,y:0,z:z+dz,yaw:0,pitch:0})
      // Aim centre shots at the actual lockset, not the 10 mm meeting
      // gap between the original leaf colliders. Keep the capsule centred.
      const rayZ=z+(dz||.108)
      assert.equal(rig.line(...F.world(29.632,.913,rayZ),...F.world(31.3,.913,rayZ)),!!v,[v,z,dz].join('/'))
      for(let i=0;i<49;i++)rig.move(p,.04,0)
      const stop=F.pose(p,true)
      if(v){
        assert(stop.x>31.55)
        walk([[31.463,z+dz],[29.582,z+dz]],false)
        walk([[29.582,z+dz],[31.463,z+dz]],true)
      }else assert(stop.x>30.39&&stop.x<30.59,'closed threshold '+stop.x)
      stat.station++
    }
  }
  stat.distance=+stat.distance.toFixed(3)
  console.log('gate',stat)
}
try{
  rig.add('L0',officeKit);rig.add('flights',landing)
  loops()
  const faults=[]
  for(const [name,[x,y,z,,, ,h=0,f={}]] of Object.entries(shots)){
    const pose=F.pose({x,y:h,z,yaw:0,pitch:0}),m={}
    officeMotion(m,undefined,f)
    rig.sync(m)
    const support=rig.support(pose.x,pose.y,pose.z)
    if(!rig.canStand(pose)||!support||Math.abs(support.y-pose.y)>.016)faults.push(name)
  }
  assert.deepEqual(faults,[])
  console.log(addresses.length,'supported views')
}finally{rig.dispose()}
if(!has('play')&&!images&&!has('loss')&&!has('profile'))process.exit()
mkdirSync(dir,{recursive:true})
writeFileSync(dir+'/cameras.json',JSON.stringify(shots))
report.bytes=statSync(file).size
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
  if(win)await page.addInitScript(low=>{
    // Exercise the platform branch only. ANGLE and the host GPU do not change.
    Object.defineProperty(navigator,'platform',{get:()=> 'Win32'})
    Object.defineProperty(navigator,'deviceMemory',{get:()=>low?4:8})
  },low)
  const issues=errors(page)
  await page.goto(local(file)+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA,null,{timeout:35000})
  await page.evaluate(installMeter)
  report.device=await page.evaluate(()=>{
    const gl=document.querySelector('#screen').getContext('webgl2')
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    return {platform:navigator.platform,driver:gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL??gl.RENDERER),
      memory:navigator.deviceMemory,parallel:!!gl.getExtension('KHR_parallel_shader_compile')}
  })
  const place=q=>page.evaluate(async q=>{
    const a=poolQA,s=await a.place('L0',q,q[7]??{},5,q[1]-(q[6]||0))
    await a.wait()
    return a.draw('clean')
  },q)
  const snap=async name=>{
    if(!images)return
    for(const mode of has('one')?['clean']:['clean','dv','clay']){
      const image=await page.evaluate(mode=>{poolQA.draw(mode);return mode==='dv'?null:poolQA.image()},mode)
      const path=dir+'/'+name+'-'+mode+'.png'
      if(image)writeFileSync(path,Buffer.from(image.split(',')[1],'base64'))
      else await page.screenshot({path})
    }
  }
  for(const name of chosen){
    const s=await place(shots[name])
    const q=shots[name]
    assert(Math.hypot(s.local.x-q[0],s.local.z-q[2])<.008,name+' shifted')
    // Linear values from the real pre-exposure buffer. The pilot lens
    // samples are checked against their peer at exactly the same viewpoint.
    const patches=name.startsWith('pilot')?{D:[563,283,603,320],C:[541,586,581,620]}:
      name==='gate'?{board:[1001,535,1134,599],spine:[104,337,181,382],passage:[771,756,839,824],drawing:[650,409,691,477]}:{}
    const meter=await page.evaluate(rect=>inspectLight(rect),patches)
    if(!report.profile){
      report.profile={gpu:s.gpu,programs:s.programs,samples:s.samples,hdr:meter.hdr,size:[meter.w,meter.h],zone:s.stats.find(q=>q.id==='L0')}
      if(!baseline)assert.equal(report.profile.zone.checksum,atlas.checksum,'rebuild game before checking gate')
    }
    assert(meter.hot===0&&meter.peak>0&&!s.lost)
    if(!baseline){
      if(name==='liveD')assert.equal(s.motion.D,1)
      if(name==='lowD')assert.equal(s.motion.D,0)
      if(name==='lineC')assert.equal(s.motion.fuse,1)
      if(name==='shutC')assert.equal(s.motion.fuse,0)
    }
    report.captures[name]={gpu:s.gpu,lights:meter,room:s.room,surface:s.lastPlane}
    await snap(name)
    console.log(name,s.gpu.calls,s.gpu.triangles,s.lastPlane,meter.ev,meter.peak,meter.hot)
  }
  const c=report.captures
  if(!baseline&&c.pilotC&&c.pilotOn&&c.pilotKey){
    const amber=patch=>patch.rgb[0]>patch.rgb[1]*1.6
    const green=patch=>patch.rgb[1]>patch.rgb[0]*1.25
    for(const [n,top,bottom] of [['pilotC',amber,amber],['pilotKey',amber,green],['pilotOn',green,green]]){
      const {D,C}=c[n].lights.patch
      assert(top(D)&&bottom(C),'bad pilot lamps '+n+' '+JSON.stringify([D.rgb,C.rgb]))
    }
  }
  if(has('play')){
    const paths=[]
    const step=(n,k={})=>page.evaluate(([n,k])=>poolQA.step(n,k),[n,k])
    // No coordinates are reset midway through these paths. Every room,
    // including both narrow service aisles, is crossed on continuous input.
    async function traverse(points,crouch=false,flags={l0Seen:1}){
      const [[x,z],[u,v]]=points
      await place(on([x,1.58,z,u,1.58,v],flags))
      const r=await page.evaluate(async({points,crouch})=>{
        const a=poolQA
        let s=a.draw('dv'),frames=0,metres=0,shots=0
        const rooms=[s.room]
        for(const [x,z] of points.slice(1)){
          for(let i=0;i<=600;i++){
            const p=s.local,dx=p.x-x,dz=p.z-z,r=Math.hypot(dx,dz)
            if(r<.046)break
            if(i===600)throw Error('Blocked at '+JSON.stringify({p,x,z}))
            const yaw=p.yaw-Math.atan2(dx,dz)
            s=await a.step(1,{dx:Math.atan2(Math.sin(yaw),Math.cos(yaw)),dy:p.pitch,
              crouch,sprint:!crouch,forward:Math.min(1,r*(crouch?4:1.7))})
            metres+=Math.hypot(s.local.x-p.x,s.local.z-p.z)
            if(s.room!==rooms.at(-1)){rooms.push(s.room);a.renderFrame();shots++}
            if(s.lost||s.clip?.stage==='caught')throw Error('Reached invalid state')
            if(++frames%41===0){a.renderFrame();shots++}
          }
        }
        const end=await a.step(11,{crouch})
        await a.wait()
        return {frames,metres:+metres.toFixed(3),shots,rooms,crouch,last:end.local,stage:end.clip?.stage}
      },{points,crouch})
      assert(Math.hypot(r.last.x-points.at(-1)[0],r.last.z-points.at(-1)[1])<.146)
      paths.push(r)
      return r
    }
    for(const p of [route.player,route.enemy]){
      for(const track of [p,p.slice().reverse()]){
        const {rooms}=await traverse(track)
        for(const room of ['gate','hall','tea','typing'])assert(rooms.includes(room))
      }
    }
    for(const p of sideRoutes){await traverse(p);await traverse(p.slice().reverse(),true)}
    const stops=[]
    for(const [x,z,u,v,axis,min,max] of [
      [26,1.2,26,3.35,'z',2.86,2.96],[26,1.2,26,-.95,'z',-.56,-.46],
      [26,4.113,26,6,'z',4.46,4.54],[27.42,-1.61,27.42,-2.2,'z',-1.79,-1.73],
      [29.6,1.2,31,1.2,'x',30.39,30.59],[29.6,-1.9,31,-1.9,'x',30.39,30.59]
    ]){
      await place([x,1.58,z,u,1.58,v])
      const s=await step(35,{forward:1,sprint:true})
      const pos=s.local[axis]
      assert(pos>=min&&pos<=max,'stop '+[x,z,axis,pos])
      stops.push(+pos.toFixed(3))
    }
    const enter=[29.63,1.58,1.24,30.71,.95,1.20]
    const chase={l0Seen:1,l0Chase:1}
    const prompts=[]
    for(const f of [chase,{...chase,l0Fuse:1},{...chase,l0Fuse:1,l0Wait:1}]){
      await place(on(enter,f))
      const held=await step(90,{use:true})
      assert(!held.motion.C&&!held.flags.l0C)
      prompts.push(held.prompt)
    }
    assert.match(prompts[0],/打字室/)
    assert.match(prompts[1],/复印间托盘/)
    assert.match(prompts[2],/等候区取号盒/)
    await place(on(enter,keyed))
    let s=await step(44,{use:true})
    assert(s.motion.keyTag&&s.motion.keyTurn&&!s.motion.C)
    s=await step(6)
    assert(!s.progress&&!s.motion.keyTurn&&!s.motion.keyTag&&!s.flags.l0C)
    const shotsHeld=[]
    for(const wait of [0,1]){
      // Crouch at the cylinder after the return leg with one clue. On
      // the other, run all the way from the break room in pursuit.
      if(wait)await place(on([30.21,.929,1.305,30.82,.916,1.308],{...keyed,l0Wait:1}))
      else{
        const r=await traverse([[22.12,8.05],[22.12,2.11],[22.965,1.2],[29.63,1.24]],false,keyed)
        assert.equal(r.stage,'chase')
      }
      const base=wait?{crouch:true}:{},turn={...base,use:true}
      s=await step(2,base)
      if(!wait){
        const q=s.local
        const pitch=Math.atan2(.95-1.58,Math.hypot(q.x-30.71,q.z-1.2))
        s=await step(1,{dx:q.yaw-Math.atan2(q.x-30.71,q.z-1.2),dy:q.pitch-pitch})
      }
      assert.equal(s.clip.action,'exit')
      s=await step(13,turn)
      assert(s.motion.keySlide>.5&&!s.motion.keyTurn&&!s.motion.C)
      if(wait)await snap('insert')
      s=await step(42,turn)
      assert(s.motion.keyTag===1&&s.motion.keyTurn===1&&!s.motion.keySlide&&!s.motion.C)
      await snap(wait?'keyKneel':'keyRun')
      s=await step(17,turn)
      assert(s.motion.keyTag>.5&&s.motion.keySlide>.5&&!s.motion.keyTurn&&!s.motion.C)
      if(wait)await snap('withdraw')
      s=await step(6,turn)
      assert(s.flags.l0C&&!s.motion.keyTurn&&!s.motion.keySlide&&!s.motion.keyTag)
      let active=0,last=0
      for(let i=0;i<63;i++){
        s=await step(1,base)
        assert(s.motion.C>=last&&s.motion.D===0&&!s.lost)
        if(s.motion.C<1)active++
        last=s.motion.C
        if(i===20&&!wait)await snap('swing')
      }
      assert(active>=48&&s.motion.C===1&&s.clip.stage==='escaped'&&!s.flags.l0Chase)
      const keySave=await page.evaluate(()=>poolQA.save())
      assert(keySave?.flags.l0C&&!keySave.flags.power)
      if(wait)await page.evaluate(data=>poolQA.load(data),keySave)
      s=await step(wait?95:53,{...base,forward:1})
      assert(s.local.x>31.24&&s.motion.C&&!s.motion.D)
      shotsHeld.push({wait,active,crossed:[s.local.x,s.local.z]})
    }
    await place(on([29.58,1.58,-1.9,30.74,1.25,-1.9],half))
    s=await step(4)
    assert.match(s.prompt,/B1/)
    s=await step(66,{forward:1})
    assert(!s.motion.D&&s.local.x<30.59)
    await place(on([29.58,1.58,-1.9,30.74,1.25,-1.9]))
    s=await step(62,{forward:1})
    assert(s.motion.D===1&&s.local.x>31.3)
    report.play={paths,stops,prompts,shotsHeld,upper:s.local}
    console.log('60 Hz',JSON.stringify({
      frames:paths.reduce((n,p)=>n+p.frames,0),metres:paths.reduce((n,p)=>n+p.metres,0),
      stops,prompts,shotsHeld,upper:s.local.x
    }))
  }
  if(has('profile')){
    report.pan={}
    for(const name of ['gate','lockC','reverseC','stackC','insideC']){
      const s=await place(shots[name])
      const r=await page.evaluate(async yaw=>{
        const a=poolQA,frames=[],submit=[]
        const programs=new Set(),surfaces=new Set(),buf=new Set()
        let calls=0,tris=0,prev,mirrors=0
        a.draw('dv')
        for(let i=0;i<80;i++){
          const t=await new Promise(requestAnimationFrame),start=performance.now()
          a.point({yaw:yaw+Math.sin(i*Math.PI/32)*.413})
          const q=await a.step(1,{},true)
          if(q.lost)throw Error('lost WebGL')
          if(i>=16){
            frames.push(t-prev);submit.push(performance.now()-start)
            calls=Math.max(calls,q.gpu.calls);tris=Math.max(tris,q.gpu.triangles)
            if(q.passCount)mirrors++
            buf.add(JSON.stringify(q.buffers));programs.add(q.programs)
            if(q.lastPlane)surfaces.add(q.lastPlane)
          }
          prev=t
        }
        function stats(v){
          v.sort((a,b)=>a-b)
          return [31,60,63].map(i=>+v[i].toFixed(2))
        }
        return {frames:frames.length,frameMs:stats(frames),submitMs:stats(submit),calls,tris,
          programs:[...programs],buffers:[...buf],mirrors,surfaces:[...surfaces]}
      },s.pose.yaw)
      report.pan[name]=r
      console.log('DV pan',name,r.frameMs,r.submitMs,r.calls,r.tris,r.programs,r.mirrors)
      assert.equal(r.programs.length,1)
      assert.equal(r.buffers.length,1)
      assert.equal(r.mirrors,0)
    }
  }
  if(has('loss')){
    await place(shots.duetC)
    report.loss=await page.evaluate(async()=>{
      const a=poolQA,start=a.draw('clean'),before=a.image()
      const screen=document.querySelector('#screen'),gl=screen.getContext('webgl2')
      const ext=gl.getExtension('WEBGL_lose_context')
      if(!ext)throw Error('WEBGL_lose_context unavailable')
      const at=performance.now()
      screen.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),187),{once:true})
      ext.loseContext()
      while(gl.isContextLost()||a.state().lost||a.state().recoveries===start.recoveries){
        if(performance.now()-at>26000)throw Error('context restore timed out')
        await new Promise(requestAnimationFrame)
      }
      const end=a.draw('clean')
      return {ms:Math.round(performance.now()-at),same:before===a.image(),room:end.room,
        C:end.motion.C,D:end.motion.D,programs:end.programs}
    })
    console.log('restored',report.loss)
    assert(report.loss.same&&report.loss.room==='gate'&&report.loss.C===1&&report.loss.D===1)
  }
  assert.deepEqual(issues,[])
  report.accepted=true
}finally{
  writeFileSync(dir+'/summary.json',JSON.stringify(report,null,2))
  await browser.close()
}
