// node tools/v7/main/post-room-test.mjs
// node tools/v7/main/post-room-test.mjs --play --images --profile --loss [--win --low]
// Append pose names to limit captures. --out=NAME writes checks/v7/NAME.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync,statSync} from 'node:fs'
import {modules} from '../import.mjs'
import {launch,local,errors} from '../browser.mjs'
import {groups} from '../cameras.mjs'
import {installMeter} from './linear.mjs'
// Both rooms share the N+1 bake, room frame and 041 investigation state.
const {build,post,back,measure,charts,layout,physics,frame,rooms,Vector3,Raycaster,Mesh}=await modules(`
  export {build} from './src/v7/main/north'
  export {Vector3,Raycaster,Mesh} from 'three'
  export {post} from './src/v7/main/north/records'
  export {back} from './src/v7/main/north/corridor'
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
const name=arg('out','post-room'+(low?'-low':'')+(win?'-win':''))
const source=arg('target','dist/POOL-03-V7.html')
assert(/^[\w-]+$/.test(name))
const dir='checks/v7/'+name
mkdirSync(dir,{recursive:true})

const zone='N+1',f=frame(zone),C=groups[zone]
const data=measure(build),bank=measure(post),bay=measure(back),rig=await physics()
const marks=array=>[...new Map(array.filter(p=>p.mat.mark).map(p=>[p.mat.mark.key,p.mat.mark])).values()]
const area=s=>s.w*s.h
const print=marks(data.parts)
const atlas=charts(data)
const stats={parts:data.parts.length,blocks:data.solids.length,light:atlas.checksum,texels:atlas.width*atlas.height,
  slip:print.length,pixels:print.reduce((n,m)=>n+area(m),0),
  normal:area(layout(print,false)),fallback:area(layout(print,true)),back:bay.parts.length,post:bank.parts.length,
  mail:marks(bank.parts).reduce((n,m)=>n+area(m),0)}
console.log('N+1',JSON.stringify(stats))

// Cameras use local metres, optional last value selects the ordinary lens zoom.
const pose=r=>(x,y,z,u,v,w,...lens)=>[x+r.x,y,z+r.z,u+r.x,v,w+r.z,...lens]
const m=pose(rooms.post),s=pose(rooms.back)
const shots={
  post:C.post,back:C.back,
  entry:m(.37,1.59,6.975,-1.04,1.216,-2.82),
  opposite:m(.213,1.58,-5.972,-.825,1.274,6.75),
  slots:m(-2.782,1.535,-5.771,-3.628,1.21,-7.052),
  slotEdge:m(1.789,1.57,-6.265,2.213,1.367,-7.058,1.91),
  sort:m(2.77,1.575,-2.14,3.156,.915,-3.87),
  tally:m(2.992,1.532,-2.86,2.831,1.062,-3.967,1.98),
  reserve:m(3.072,1.564,-5.546,2.798,.964,-4.1),
  four:m(4.925,1.59,-1.37,-3.14,1.22,-3.876),
  caddy:m(-1.003,1.57,-.797,-2.152,.852,-1.893),
  folded:m(-1.73,1.57,-1.038,-2.049,.924,-1.84,2.404),
  route:m(-1.8,1.53,-.627,2.56,.483,-.1),
  return:m(-3.846,1.54,-1.72,-2.215,.88,-2.01),
  lock:m(-4.756,.955,.927,-5.2,.92,4.01),
  exit:m(-.8,1.58,.271,-3.456,1.077,6.072),
  landing:s(10.37,1.571,-4.601,8.64,1.435,.061),
  towards:s(-11.346,1.585,-.227,9.7,1.42,.317),
  grille:s(-2.612,.953,.203,-3.382,.801,-1.004),
  alert:s(2.173,1.467,.239,1.26,1.85,-1.03),
  fan:s(1.176,1.583,.237,2.191,1.212,3.112),
  panel:s(2.139,1.551,1.903,2.049,1.261,2.777),
  bay:s(5.979,1.58,.301,6.497,1.268,-4.377),
  elbow:s(6.144,1.553,-3.751,7.781,1.07,-5.111),
  clamp:s(-2.195,.927,-4.257,-2.848,.926,-5.142),
  pump:s(-1.599,1.591,-2.061,-2.239,1.18,-4.941),
  gauge:s(5.629,1.581,.062,5.968,1.796,1.017),
  vent:s(-4.173,.956,-.172,-3.306,.746,-1.021,1.427),
  starter:s(2.771,1.543,1.993,2.074,1.28,2.797,1.82),
  feeder:s(2.387,1.623,1.612,1.613,2.19,3.177),
  terminal:s(1.824,1.558,2.109,2.118,1.324,2.798,2.4),
  drain:s(-1.102,.937,-3.889,-1.642,.614,-4.839,2.357),
  duct:s(-1.482,.944,-2.112,-3.487,.987,-1.273),
  cover:s(-3.115,1.476,-4.133,-3.884,1.267,-5.061,1.428),
  plug:s(-2.267,.927,-3.842,-1.493,.686,-4.897),
  knees:s(7.045,1.579,-4.224,7.675,1.254,-5.117,1.782),
  collar:s(4.967,.944,-4.163,5.743,1.124,-5.041,2.264),
  panelDoor:s(9.217,1.599,-1.461,8.156,1.455,1.315),
  chase:s(-1.645,.969,-4.343,-3.872,.921,-5.043),
  incoming:m(-4.478,1.568,-5.817,-3.894,1.068,-4.264),
  roll:m(-1.726,1.555,-6.298,-3.094,1.284,-7.248,1.37),
  wet:m(-1.145,1.573,-.337,1.46,.076,-.119),
  glancing:s(-3.842,1.576,.51,.554,1.67,-.784),
}
// Read the linear scene before CCD response. The paired regions test
// physical transfers at the same scale on the HDR and compatibility path.
const patches={
  post:{address:[512,416,643,439],plaque:[476,655,671,709]},
  folded:{stain:[620,444,700,465],stock:[374,430,417,436],mercer:[387,378,651,430]},
  slotEdge:{stop:[103,173,520,230],back:[672,283,840,443]},
  clamp:{band:[608,330,857,481],pipe:[301,558,432,594]},
  terminal:{dial:[455,341,731,542],needle:[565,406,664,538]},
  alert:{lens:[550,384,637,405],throw:[577,470,671,554],wall:[852,459,939,552]},
  drain:{valve:[440,246,705,497]},
  // Compare to the paper immediately beside the pull, on the same
  // sun stripe. The lip above the opening casts a separate shadow.
  incoming:{cut:[655,462,721,494],panel:[725,469,755,492]},
}

const near=(a,b,epsilon=.00001)=>Math.abs(a-b)<epsilon
const postRoom=rooms.post,backRoom=rooms.back
function geometry(){
  for(const [room,dims,doors]of [
    [postRoom,[-23.655,-5.525,11.4,15.6],[['claim','E',-17.955,-5.525],['north','S',-23.655,2.275]]],
    [backRoom,[7.41,7.8,24.51,11.05],[['gate','N',17.75,2.275],['pbx','W',-4.845,7.8],['south','E',19.665,7.8]]]
  ]){
    assert.deepEqual([room.x,room.z,room.w,room.d,room.h],[...dims,3.3])
    assert.deepEqual(room.doors.map(d=>[d.o,d.s,d.x,d.z,d.width]),doors.map(d=>[...d,2.4]))
  }
  const count=(module,key)=>module.solids.filter(v=>v.id===key)
  const trays=count(bank,'pigeonholes')
  assert.equal(trays.length,2)
  for(const u of trays){
    assert(near(Math.abs(u.x),2.75)&&near(u.z,-7.27)&&near(u.w,4.934)&&near(u.h,2.246))
  }
  for(const [id,n]of Object.entries({'mail-divider':4,'worktable':4,'mail-box':8,chair:8,trolley:2,files:2}))
    assert.equal(count(bank,id).length,n,id)
  for(const [id,n]of Object.entries({'corridor-partition':23,'back-pipe':3,'service-rack':6,
    'air-return':3,'duct-pressure':1,'fault-lamp':1,'service-drain':1,'return-duct':2}))
    assert.equal(count(bay,id).length,n,id)
  const sort=marks(bank.parts).filter(p=>p.key.startsWith('N-sort-rail-'))
  assert.equal(sort.length,10)
  const m=p=>p.matrix.elements
  const xyz=p=>m(p).slice(12,15)
  const sections=bay.parts.filter(p=>p.mat.axialStep&&Math.abs(m(p)[4])>1)
  const bands=bay.parts.filter(p=>p.mat.axialStep&&near(Math.abs(m(p)[1]),.246))
  assert.equal(bands.length,12)
  const faces=bank.parts.filter(p=>p.geometry?.userData.dispatch)
  assert.equal(faces.length,8)
  assert(faces.every(p=>p.geometry.userData.lightFace===4&&p.mat.density>=30))
  const plate=new Mesh(faces[0].geometry)
  const opening=(x,y)=>!new Raycaster(new Vector3(x,y,.22),new Vector3(0,0,-1)).intersectObject(plate).length
  for(const x of [-.069,-.051,-.031,.002,.017,.05,.067]){
    assert(opening(x,.287),'closed handhold')
    for(const y of [.253,.314])assert(!opening(x,y),'broken paperboard')
  }
  for(const x of [-.083,.083])assert(!opening(x,.285))
  plate.material.dispose()
  assert.equal(bank.parts.filter(p=>p.mat.mark?.key==='N-wet-wheel').length,5)
  assert.equal(sections.length,6)
  let total=0
  for(const p of sections){
    const [x,y,z]=xyz(p)
    assert(near(z,-5.135)&&[.65,1.06,1.47].some(v=>near(v,y)))
    assert((near(x,-24.11/12)||near(x,(24.11/6+7.566)/2))&&p.kind==='cyl'&&p.seg%8===0)
    const len=Math.abs(m(p)[4]),rows=Math.ceil(len/p.mat.axialStep)
    total+=rows
    assert(near(Math.abs(m(p)[1]),.24)&&rows>=14&&len/rows<=.27)
  }
  // The three sleeves are real apertures through the 136 mm separation.
  const cores=bay.parts.filter(p=>p.geometry?.type==='ExtrudeGeometry')
  assert.equal(cores.length,5)
  for(const p of cores){
    const {shapes,options}=p.geometry.parameters
    assert(near(options.depth,.136)&&shapes.holes.length===3)
    for(const [j,hole]of shapes.holes.entries()){
      const arc=hole.curves[0]
      assert(near(arc.aY,.65+j*.41)&&near(arc.xRadius,.162))
    }
  }
  assert.equal(bay.parts.filter(p=>p.mat.mark?.key==='N-service-ammeter').length,3)
  assert.equal(bay.lights.length,2)
  assert(bay.lights.every(p=>p.circuit===7&&p.power>.03&&p.w*p.d>.01))
  const lamp=data.lights.find(p=>near(p.x,7.41+3*.6096)&&near(p.z,7.8+3*.6096))
  assert(lamp&&lamp.power>.42&&lamp.y>3.224)
  assert(stats.normal<7200000&&stats.fallback<4600000&&stats.texels<=2048*1440,'N+1 atlas regression')
  return {rows:sort.length,sections:sections.length,axialSamples:total,holes:cores.length*3}
}
const details=geometry()
rig.add(zone,data);rig.sync({})
const foot=(r,[x,z])=>f.pose({x:r.x+x,y:0,z:r.z+z,yaw:0,pitch:0})
for(const [key,[x,,z]]of Object.entries(shots)){
  const p=f.pose({x,y:0,z,yaw:0,pitch:0})
  assert(rig.canStand(p)&&rig.support(p.x,p.y,p.z),'camera collision '+key)
}
function traverse(){
  let samples=0,metres=0,stops=0,walks=0
  const line=(r,[x,y,z],[u,v,w])=>rig.line(...f.world(x+r.x,y,z+r.z),...f.world(u+r.x,v,w+r.z))
  assert(line(backRoom,[-12.52,1.54,0],[12.52,1.54,0]),'exchange to F sight line')
  assert(line(backRoom,[10.34,1.58,-5.42],[10.34,1.58,.3]),'stair D sight line')
  assert(!line(backRoom,[2.05,1.4,1.83],[-1.65,1.4,.2]),'cabinet seen through partition')
  assert(line(postRoom,[-1.731,1.565,-1.038],[-2.101,.921,-1.861]),'letter obstructed')
  function walk(room,path,crouch){
    const p=foot(room,path[0])
    assert(rig.canStand(p),'walk start '+path[0])
    for(const q of path.slice(1)){
      const t=foot(room,q),x=p.x,z=p.z,d=Math.hypot(t.x-x,t.z-z),n=Math.ceil(d/.032)
      for(let i=1;i<=n;i++){
        const u=x+(t.x-x)*i/n,v=z+(t.z-z)*i/n
        const ground=rig.move(p,u-p.x,v-p.z,crouch)
        assert(ground&&rig.crouched===crouch&&Math.hypot(p.x-u,p.z-v)<.003&&near(p.y,t.y),
          'blocked '+room.id+' '+JSON.stringify({path,q,at:f.local(p.x,p.y,p.z)}))
        samples++
      }
      metres+=d
    }
    walks++
  }
  function stop(room,start,end,point,crouch){
    const p=foot(room,start),e=foot(room,end),goal=foot(room,point)
    assert(rig.canStand(p),'stop start '+start)
    assert(rig.move(p,e.x-p.x,e.z-p.z,crouch))
    assert(Math.hypot(p.x-goal.x,p.z-goal.z)<.016,
      'stop '+room.id+' '+JSON.stringify({start,point,at:f.local(p.x,p.y,p.z)}))
    stops++
  }
  for(const crouch of [false,true]){
    for(const reverse of [false,true]){
      const route=(r,path)=>walk(r,reverse?path.reverse():path,crouch)
      route(postRoom,[[0,8.42],[0,0],[-1.731,-1.038],[0,0],[6.43,0]])
      for(const t of [-1,1])route(postRoom,[[0,2.252],[.73*t,-5.59],[4.983*t,-5.936],[5.041*t,.453]])
      for(const z of [-.542,0,.542])route(backRoom,[[-13.2,z],[13,z]])
      route(backRoom,[[10.34,-5.525],[10.34,0],[2.34,0],[2.34,1.88],[.451,2.023]])
      route(backRoom,[[-1.57,0],[-1.57,-3.76],[-2.843,-4.198],[-3.423,-1.835]])
      route(backRoom,[[6.569,0],[6.569,-4.177],[7.377,-4.214],[7.415,-1.598]])
    }
    for(const s of [-1,1]){
      stop(postRoom,[s*2.75,-5.366],[s*2.75,-7.23],[s*2.75,-6.668],crouch)
      stop(postRoom,[s*3.024,1.72],[s*3.024,3.99],[s*3.024,3.02],crouch)
      const x=s>0?6.35:-2.258
      stop(backRoom,[x,-2.22],[x,-5.23],[x,-4.682],crouch)
    }
    for(const x of [-7,-3.282,4])stop(backRoom,[x,.222],[x,-1.74],[x,-.605],crouch)
    stop(backRoom,[-3.282,-2.26],[-3.282,-.73],[-3.282,-1.7145],crouch)
    stop(backRoom,[4.501,-2.36],[4.501,-.78],[4.501,-1.7145],crouch)
    stop(backRoom,[2.32,1.703],[2.32,3.44],[2.32,2.477],crouch)
    stop(backRoom,[-1.663,-3.481],[-1.663,-5.15],[-1.663,-4.4825],crouch)
  }
  console.log('survey',JSON.stringify({samples,metres,stops,walks}))
  return {samples,metres,stops,walks}
}
const routes=traverse()

rig.dispose()
if(!images&&!mode('play')&&!mode('profile')&&!mode('loss')&&!mode('readings'))process.exit()
const keep=args.filter(x=>!x.startsWith('--'))
assert(keep.every(id=>Object.hasOwn(shots,id)), 'unknown camera')
const report={stats,routes,details,bytes:statSync(source).size,low,win,shots:{}}
writeFileSync(dir+'/cameras.json',JSON.stringify(shots,null,2))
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
  report.client=await page.evaluate(()=>({
    platform:navigator.platform,memory:navigator.deviceMemory,renderer:document.querySelector('#screen').getContext('webgl2').getParameter(WebGL2RenderingContext.RENDERER)
  }))
  if(win)assert.equal(report.client.platform,'Win32')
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
    assert.equal(audit.room,q[0]<rooms.post.right?'post':'back')
    if(low)assert.equal(audit.input.hdr,false)
    assert(audit.calls<90&&audit.triangles<320000,'render work '+name)
    assert(!audit.lost&&audit.area&&audit.triangles>0&&audit.calls>0)
    if(source==='dist/POOL-03-V7.html')assert.equal(audit.area.checksum,stats.light)
    const p=audit.input.patch
    if(mode('readings')&&Object.keys(p).length)console.log(name,JSON.stringify(p))
    if(p.lens){
      // SRGB8 clamps the saturated red emitter channel. Its luminance
      // can fall below a lit beige wall even when the lens is intact.
      assert(p.throw.mid>p.wall.mid*1.65&&p.lens.mid>p.wall.mid*1.8,'missing amber pool')
      if(audit.input.hdr)assert(p.lens.mid>p.throw.mid,'dull emergency lens')
      assert(p.lens.rgb[0]>p.lens.rgb[1]*3&&p.lens.rgb[0]>p.throw.rgb[0],'lost red filter')
      assert(p.throw.rgb[0]>p.throw.rgb[2]*1.37,'amber spill lost colour')
    }
    for(const tag of ['address','plaque','mercer','stop','dial','needle','valve','band','cut']){
      const v=p[tag]
      if(v)assert(v.mid>.002&&v.ripple>.007&&v.q95>v.q05*1.16,'missing '+tag+' at '+name)
    }
    if(p.stain)assert(p.stain.mid<p.stock.mid*.94,'lost water stain')
    if(p.pipe)assert(p.pipe.mid>.008&&p.pipe.q05>.004,'lost pipe illumination')
    if(p.panel)assert(p.cut.lo<p.panel.mid*.25,'handhold disappeared')
    if(p.back)assert(p.back.mid>.002,'slot backing is black')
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
    // One body from landing D to F, both recesses, exchange, mail cart
    // and admissions. Only the save test reloads a previously seen room.
    report.walk=await page.evaluate(async({post,clinic,paper,landing,starter,drain})=>{
      const api=window.poolQA
      let s=await api.place('N+1',landing,{power:1},5,landing[1])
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
        if(key==='letter'||key==='paper'){
          await tick(12,{use:true});check(!s.flags[key]&&s.progress>.1,'premature '+key)
          await tick(8);check(!s.progress,'investigation did not disengage')
        }
        await tick(61,{use:true});await tick(5)
        check(s.flags[key],'missed '+key)
        flags.push(key)
      }
      api.draw('dv')
      await walk([[17.75,7.8],[20.74,7.8]])
      check(s.room==='south','missed F')
      await walk([[17.75,7.8],[13.975,7.8],[13.975,3.667]],true)
      check(s.y<1.08&&s.room==='back','north service bay')
      await walk([[13.975,7.8],[9.955,7.8],[starter[0],starter[2]]])
      await aim(starter);check(!s.prompt&&!s.flags.paper,'false starter interaction')
      await walk([[9.94,7.8],[5.948,7.8],[drain[0],drain[2]]],true)
      check(!s.prompt&&!s.flags.letter,'false pipe interaction')
      await walk([[5.948,7.8],[-4.845,7.8],[-11.4,7.8]])
      check(s.room==='pbx','missing PBX')
      await walk([[-17.955,7.8],[-23.655,7.8]])
      check(s.room==='north','missing training room')
      await walk([[-23.655,2.275],[-23.655,-5.525],[-23.655,-11.206],[-26.74,-11.276]],true)
      check(s.room==='post'&&!s.prompt,'false sort rack interaction')
      await walk([[-23.655,-11.206],[-23.655,-5.525],[post[0],post[2]]])
      await read(post,'letter')
      const at=s.local,save=api.save()
      await walk([[-23.655,-5.525],[-17.955,-5.525],[-11.4,-5.525]])
      check(s.room==='claim'&&!s.flags.clinic&&!s.flags.paper,'premature investigation')
      s=await api.load(save);await tick(4);snap()
      check(s.room==='post'&&s.flags.letter&&!s.prompt&&Math.hypot(s.local.x-at.x,s.local.z-at.z)<.011,'041 save')
      await walk([[-23.655,-5.525],[-17.955,-5.525],[-11.4,-5.525],[-4.845,-5.525]])
      await walk([[3.281,-5.525],[4.871,-4.23],[clinic[0],clinic[2]]])
      await read(clinic,'clinic')
      await walk([[4.871,-4.23],[3.281,-5.525],[-11.4,-5.525],[-11.4,2.275],[-11.4,4.124],[paper[0],paper[2]]])
      await read(paper,'paper')
      await tick(61);check(s.motion.paper===1,'return circuit')
      await walk([[-11.4,4.124],[-11.4,7.8],[-4.845,7.8],[17.75,7.8],[17.75,3.181]])
      check(s.room==='back'&&flags.every(key=>s.flags[key]),'return to D')
      return {steps,metres,frames,route,flags}
    },{post:C.post,clinic:C.clinic,paper:C.paper,landing:shots.landing,starter:shots.starter,drain:shots.drain})
    console.log('60 Hz input',JSON.stringify(report.walk))
  }
  if(mode('profile')){
    // Include pacing and the ordinary DV post pass, not just command
    // submission. Timings are camera sweeps on the local driver's queue.
    report.profile={}
    for(const id of ['post','entry','back','panel']){
      const p=await page.evaluate(async q=>{
        const a=window.poolQA,ms=[],submit=[]
        await a.place('N+1',q,{power:1,paper:1},5,q[1]);await a.wait()
        const angle=a.draw('dv').pose.yaw
        let prev=0,calls=0,triangles=0
        for(let i=0;i<80;i++){
          const t=await new Promise(requestAnimationFrame),t0=performance.now()
          a.point({yaw:angle+.556*Math.sin(i*Math.PI/36)})
          const s=await a.step(1,{},true)
          if(s.lost||s.passCount)throw Error('unexpected reflection or context loss in the north wing')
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
    },C.post)
    for(const key of ['power','letter','paper','clinic'])assert(compare.flags[key])
    assert(compare.same,'context restoration changed the 041 letter')
    report.loss=compare
    console.log('restore',JSON.stringify(compare))
  }
  assert.deepEqual(seen,[])
  writeFileSync(dir+'/report.json',JSON.stringify(report,null,2))
}finally{await browser.close()}
