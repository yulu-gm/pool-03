// Exercises the usable spaces behind the lectern and all six treatment bays.
// Run --play for offline Chrome captures at matching DV, clean and clay poses.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {modules} from '../import.mjs'
import {launch,local,errors} from '../browser.mjs'

const {build,measure,frame,physics,rooms}=await modules(`
  export {build} from './src/v7/main/north'
  export {measure} from './src/v7/shared/survey'
  export {frame,rooms} from './src/v7/shared/world'
  export {physics} from './src/v7/shared/physics'
`)
const data=measure(build),zone='N+1',f=frame(zone),medical=rooms.med,school=rooms.north
const dir='checks/v7/north-room'
mkdirSync(dir,{recursive:true})
const log=(name,value)=>writeFileSync(dir+'/'+name+'.json',JSON.stringify(value,null,2))
const pose=(room,[x,z])=>f.pose({x:x+room.x,y:0,z:z+room.z,yaw:0,pitch:0})
const read=(room,p)=>{
  const [x,,z]=f.local(p.x,p.y,p.z)
  return [x-room.x,z-room.z]
}
const inRoom=(r,[x,z])=>Math.abs(x-r.x)<r.w/2&&Math.abs(z-r.z)<r.d/2
const solids=(r,id)=>data.solids.filter(o=>o.id===id&&inRoom(r,[o.x,o.z]))
const scene=await physics()
const close=(a,b)=>Math.abs(a-b)<1e-5
const table=solids(school,'worktable'),desk=table.find(o=>close(o.x,school.x))
const [lip]=solids(school,'chalk-tray'),[apron]=solids(school,'lectern-apron')
const wings=solids(school,'lectern-return')
assert.equal(table.length,5);assert.equal(wings.length,2)
assert.equal(solids(school,'chair').length,12)
assert.equal(solids(medical,'bedside-drawers').length,6)
assert.equal(solids(medical,'privacy-curtain').length,4)
assert.equal(solids(medical,'hospital-cot').length,6)
assert.equal(solids(medical,'sealed-wing').length,1)

const front=table.find(o=>o.x>school.x+.5&&o.z>school.z)
const dx=front.x-front.w*.5-(desk.x+apron.w*.5)
const dz=desk.z-desk.d*.5-(front.z+front.d*.5)
const cut=(apron.w-desk.w)*.5
// The closest point must lie on the cut itself, not its extension.
const t=Math.min(cut,Math.max(0,(dx+cut-dz)*.5))
const before=Math.hypot(dx,dz),after=Math.hypot(dx+cut-t,dz+t)
const rear=lip.z-lip.d*.5-(desk.z+desk.d*.5)
assert(before<.602&&after>.72&&rear>.749)
assert(close(apron.w,2.42)&&close(desk.d,.77)&&close(desk.z-school.z,3.975))
assert(wings.every(o=>close(o.yaw,Math.PI/4)&&close(o.w,Math.SQRT2*cut)&&close(o.w,o.d)))
assert(close(dx,.28)&&close(dz,.5315)&&close(cut,.216))
const geometry={before,after,rear,cut}

// The former square envelope is tested against the same world, removing
// only the added tray and restoring the one rectangular worktable.
function original(){
  const added=new Set([lip,apron,...wings])
  return {...data,solids:data.solids.filter(o=>!added.has(o)).map(o=>o===desk?{...o,w:2.42}:o)}
}

let steps=0,distance=0
function walk(room,path,mode){
  const p=pose(room,path[0])
  const record={steps:0,metres:0,blocked:null}
  assert(scene.canStand(p),'blocked start '+path[0])
  for(const pt of path.slice(1)){
    const end=pose(room,pt),x0=p.x,z0=p.z,dx=end.x-x0,dz=end.z-z0
    const d=Math.hypot(dx,dz),n=Math.ceil(d/.032)
    for(let i=1;i<=n;i++){
      const x=x0+dx*i/n,z=z0+dz*i/n
      const crouch=mode==='switch'?Math.floor(record.steps/17)%2===1:mode==='crouch'
      const ground=scene.move(p,x-p.x,z-p.z,crouch)
      assert(ground&&close(p.y,end.y)&&scene.crouched===crouch)
      record.steps++
      if(Math.hypot(p.x-x,p.z-z)>.003){
        record.blocked=read(room,p)
        return record
      }
      record.metres+=d/n
    }
  }
  steps+=record.steps;distance+=record.metres
  return record
}
const leg=[[0,.13],[.6,2.09],[.84,2.92225],[1.63,3.71225],[2.01,4.092],[1.81,4.54],[1.58,4.685],[1.33,4.724],[0,4.724]]
function diagonals(legacy){
  const traces=[]
  for(const side of [-1,1])for(const mode of ['stand','crouch'])for(const reverse of [false,true]){
    const half=leg.map(([x,z])=>[x*side,z])
    const result=walk(school,reverse?half.reverse():half,mode)
    assert.equal(Boolean(result.blocked),legacy,'front corner '+JSON.stringify(result))
    traces.push({side,mode,reverse,...result})
  }
  return traces
}
function open(room,path,mode='switch'){
  const result=walk(room,path,mode)
  assert.equal(result.blocked,null,'unexpected stop '+JSON.stringify([result,path]))
}
function stop(room,start,end,crouch){
  const p=pose(room,start),goal=pose(room,end)
  assert(scene.canStand(p))
  scene.move(p,goal.x-p.x,goal.z-p.z,crouch)
  assert(Math.hypot(goal.x-p.x,goal.z-p.z)>.15,'missing stop '+end)
  return read(room,p)
}
function sight(room,x,z,u,v,y){
  const p=pose(room,[x,z]),q=pose(room,[u,v])
  return scene.line(p.x,p.y+y,p.z,q.x,q.y+y,q.z,.015)
}

const shots={
  atTray:[-24.635,.913,12.552,-24.454,.901,13.02],
  schoolDoor:[-23.286,1.612,4.33,-22.714,.936,2.266],
  classEnd:[-23.85,1.59,10.268,-22.65,1.755,12.965],
  frontRow:[-22.073,1.572,11.877,-26.219,1.423,12.039],
  chalkEdge:[-25.248,1.453,12.372,-25.052,1.167,12.912],
  classroom:[-23.716,1.58,3.483,-23.357,1.024,11.875],
  practice:[-24.314,1.446,12.475,-24.067,.833,11.715],
  trainer:[-23.632,1.573,12.475,-24.004,.826,11.752],
  pad:[-25.562,1.392,5.937,-25.873,.761,5.12],
  insideCorner:[-22.418,1.58,11.117,-23.33,.838,11.707],
  fromBeds:[.112,1.587,-5.583,-4.89,1.203,-5.557],
  medJamb:[-3.244,1.442,-5.63,-4.83,.763,-4.153],
  supplyDial:[5.48,1.375,-8.291,6.674,1.227,-8.273],
  admitDial:[5.467,1.347,-1.288,6.591,1.216,-1.279],
  medical:[-3.886,1.58,-5.113,3.69,1.355,-6.592],
  fullBed:[.089,1.393,-10.009,1.633,.931,-11.231],
  cot02:[1.128,1.578,-9.271,1.108,.914,-11.764],
  head02:[.091,1.342,-11.882,1.409,.939,-11.943],
  fork02:[.035,.908,-10.432,.78,.415,-10.556],
  eyelet:[1.924,1.693,-9.601,2.779,2.027,-9.874],
  folds:[.211,1.537,-10.151,-.602,1.532,-9.442],
  lowHem:[-.001,.928,-8.641,-.602,.403,-9.27],
  blinds:[-.152,1.608,-11.708,.006,2.303,-13.29],
  closed:[5.81,1.647,-4.711,6.842,1.519,-5.646],
}
try{
  scene.add(zone,original());scene.sync({})
  const oldRoutes=diagonals(true)
  scene.remove(zone);assert.equal(scene.count,0)
  scene.add(zone,data);scene.sync({})
  const newRoutes=diagonals(false)
  const slides=[]
  for(const side of [-1,1]){
    const loop=leg.map(([x,z])=>[x*side,z]).concat(leg.slice(0,-1).reverse().map(([x,z])=>[-x*side,z]))
    for(const mode of ['stand','crouch','switch'])open(school,loop,mode)
    for(const crouch of [false,true]){
      // Hold the diagonal into the bevel. A flat end or a projecting
      // collider seam would halt this move before reaching the far side.
      const p=pose(school,[.858*side,3.014])
      let slip=0
      for(let i=0;i<48;i++){
        const x=p.x,z=p.z
        scene.move(p,.022*side,.023,crouch)
        assert(Math.hypot(p.x-x,p.z-z)>.012,'snag at furniture seam')
        slip+=Math.hypot(p.x-x-.022*side,p.z-z-.023)
      }
      const [x,z]=read(school,p)
      assert(x*side>1.85&&z>4&&slip>.005,'no slide on the cut')
      slides.push({side,crouch,x,z,slip})
      const [,edge]=stop(school,[0,4.724],[0,5.273],crouch)
      assert(edge>4.78&&edge<4.816,'eye enters the chalk tray')
      stop(medical,[4.155,1.058],[5.95,.81],crouch)
    }
    open(school,[[0,0],[0,.79],[side*4.61,.79]])
    open(school,[[0,-5.525],[0,-4.46],[side*4.21,-4.46]])
    for(const x of [3.35,-.03,-3.41]){
      const bay=[[x+.964,5.784],[x+.964,4.282],[x,3.781],
        [x-1.01,4.284],[x-1.01,7.272],[x+.962,7.272]].map(([u,v])=>[u,v*side])
      open(medical,bay);open(medical,bay.slice().reverse())
      for(const crouch of [false,true])stop(medical,[x,3.73*side],[x,5.62*side],crouch)
    }
    for(const x of [1.65,-1.73]){
      const z=side*4.63
      assert(!sight(medical,x-.51,z,x+.51,z,1.58))
      assert(sight(medical,x-.51,z,x+.51,z,2.34))
      stop(medical,[x-.55,z],[x+.55,z],false)
    }
  }
  for(const [name,[x,,z]] of Object.entries(shots)){
    const p=f.pose({x,y:0,z,yaw:0,pitch:0})
    assert(scene.canStand(p),name+' camera inside collision')
  }

  const curtains=data.parts.filter(p=>p.mat.mat==='fabric'&&[4,5].includes(p.geometry?.userData.lightFace))
  assert.equal(curtains.length,8)
  const rings=data.parts.filter(p=>p.geometry?.type==='TorusGeometry'&&close(p.original.elements[13],2.031))
  assert.equal(rings.length,76)
  for(const p of curtains){
    const {min,max}=p.geometry.boundingBox
    assert(min.z>=-.059&&max.z<=.059&&min.x>=-2.068&&max.x<=2.068)
    const e=p.original.elements,a=p.geometry.attributes.position
    const tops=[]
    for(let i=0;i<a.count;i++)if(close(a.getY(i),2.004)){
      tops.push([e[12]+a.getZ(i),e[14]-a.getX(i)])
    }
    assert.equal(tops.length,19)
    for(const [x,z] of tops)assert(rings.some(q=>{
      const at=q.original.elements
      return Math.hypot(at[12]-x,at[14]-z)<.002
    }),'curtain fixing off centre')
  }
  const wheels=data.parts.filter(p=>{
    const e=p.matrix.elements
    return p.kind==='cyl'&&p.mat.mat==='rubber'&&inRoom(medical,[e[12],e[14]])&&close(e[13],.05)
  })
  assert.equal(wheels.length,24)
  for(const p of wheels){
    const e=p.matrix.elements
    assert(close(e[13]-.5*Math.hypot(e[1],e[5],e[9]),0),'wheel loses contact')
  }
  const copies=data.parts.filter(o=>o.mat.mark?.key.startsWith('N-switchboard-'))
  assert.equal(copies.length,9)
  for(const p of copies){
    const dir=p.original.elements[6]
    assert(p.mat.mark.key.endsWith('instructor')?dir<-.92:dir>.92,'exercise facing away from reader')
  }
  log('walk',{geometry,steps,distance,oldRoutes,newRoutes,slides})
  console.log(zone,geometry,steps,'samples',distance.toFixed(2),'m,',newRoutes.length,'diagonals,',slides.length,'slides')
  scene.remove(zone)
  assert.equal(scene.count,0)
}finally{scene.dispose()}

// The same local page, no service, no player saves. The frame intervals
// include display pacing; this is a comparison on the host, not a GPU timer.
if(process.argv.includes('--play')){
  const browser=await launch()
  const report=[]
  try{
    for(const low of [false,true]){
      const tier=low?'low':'full',width=low?864:1152
      const page=await browser.newPage({offline:true,viewport:{width,height:width*.75}})
      const seen=errors(page)
      const pageURL=local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':'')
      await page.goto(pageURL)
      await page.waitForFunction(()=>window.poolQA,null,{timeout:30000})
      const target=async q=>page.evaluate(async({zone,q})=>{
        const api=window.poolQA
        await api.place(zone,q,{},5,q[1])
        await api.wait()
        const s=api.draw('clean')
        return {room:s.room,calls:s.gpu.calls,triangles:s.gpu.triangles,programs:s.programs,lost:s.lost,
          buffers:s.buffers,area:s.stats.find(v=>v.id===zone)}
      },{zone,q})
      const frames=[]
      for(const [name,q] of Object.entries(shots)){
        if(low&&!['classroom','insideCorner','practice','fullBed','medical','eyelet'].includes(name))continue
        const meta=await target(q)
        const wanted=inRoom(medical,[q[0],q[2]])?'med':'north'
        assert.equal(meta.room,wanted)
        assert(!meta.lost&&meta.area&&meta.calls>0&&meta.triangles>0)
        frames.push({name,q,...meta})
        if(!process.argv.includes('--images'))continue
        for(const view of ['clean','dv','clay']){
          const path=dir+'/'+tier+'-'+name+'-'+view+'.png'
          const png=await page.evaluate(mode=>{
            const api=window.poolQA
            api.draw(mode)
            return mode==='dv'?null:api.image()
          },view)
          if(png)writeFileSync(path,Buffer.from(png.split(',')[1],'base64'))
          else await page.screenshot({path})
        }
      }
      // One entry per loop. Drive the ordinary walker with analogue
      // forward motion, turns and crouch. No coordinate edits after spawn.
      const walks=await page.evaluate(async({leg,x0,z0})=>{
        const q=window.poolQA,records=[]
        for(const side of [1,-1])for(const crouch of [false,true]){
          const route=leg.map(([x,z])=>[x*side,z])
          route.push(...leg.slice(0,-1).reverse().map(([x,z])=>[-x*side,z]))
          await q.place('N+1',[x0,1.58,z0+leg[0][1],x0,1.58,z0+3],{},5,1.58)
          let s=q.draw('dv'),steps=0,distance=0
          for(const [u,v] of route.slice(1)){
            for(let i=0;i<=165;i++){
              const {x,z}=s.local,dx=x0+u-x,dz=z0+v-z,d=Math.hypot(dx,dz)
              if(d<.04)break
              if(i===165||s.lost||s.room!=='north')throw Error('blocked at '+[x-x0,z-z0])
              const turn=s.pose.yaw-Math.atan2(-dx,-dz)
              s=await q.step(1,{forward:Math.min(1,d/.32),dx:Math.atan2(Math.sin(turn),Math.cos(turn)),crouch},steps%30===0)
              distance+=Math.hypot(s.local.x-x,s.local.z-z)
              steps++
            }
          }
          records.push({side,crouch,steps,distance,eye:s.y})
        }
        return records
      },{leg,x0:school.x,z0:school.z})
      assert(walks.every(q=>q.distance>13&&q.distance<15&&(q.crouch?q.eye<1:q.eye>1.5)))
      const sweeps=[]
      for(const room of ['medical','classroom']){
        await target(shots[room])
        const result=await page.evaluate(async()=>{
          const api=window.poolQA
          api.draw('dv')
          const base=api.state().pose.yaw
          const frames=[],calls=[],triangles=[]
          let prev=0
          for(let i=0;i<80;i++){
            const now=await new Promise(requestAnimationFrame)
            api.point({yaw:base+.67*Math.sin(i*Math.PI/32)})
            const s=await api.step(1,{},true)
            if(s.lost)throw Error('context lost')
            if(i>=16){
              frames.push(now-prev)
              calls.push(s.gpu.calls)
              triangles.push(s.gpu.triangles)
            }
            prev=now
          }
          const sorted=frames.slice().sort((a,b)=>a-b)
          return {medianMs:sorted[32],p95Ms:sorted[60],worstMs:sorted[63],frames:frames.length,
            maxCalls:Math.max(...calls),maxTriangles:Math.max(...triangles)}
        })
        sweeps.push({room,...result})
      }
      assert.equal(seen.length,0,seen[0])
      report.push({tier,width,frames,walks,sweeps})
      console.log(tier,frames.length,'legal views',JSON.stringify(sweeps))
      await page.close()
    }
    log('render',report)
  }finally{await browser.close()}
}
