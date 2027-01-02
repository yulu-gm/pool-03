// The through car's secondary call, overlapping carriers and optical seals.
// Without flags this is a deterministic CPU test. --play crosses both landings
// and uses the two call stations in the offline game. --images adds locked
// DV/clear/clay pairs. --loss interrupts a call and a passenger between stops.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync,readFileSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {modules} from '../import.mjs'
import {launch,local,errors} from '../browser.mjs'
import {installMeter} from './linear.mjs'
const {T,measure,car,build,frame,links,physics,elevator,charts,layout,hotel,moon,coatings,trolleyGauge}=await modules(`
  export * as T from 'three'
  export {measure} from './src/v7/shared/survey'
  export {build as hotel} from './src/v7/main/hotel'
  export {build as moon} from './src/v7/main/moon'
  export {build,car} from './src/v7/main/lift'
  export {elevator} from './src/v7/main/lift-control'
  export {links,frame} from './src/v7/shared/world'
  export {physics} from './src/v7/shared/physics'
  export {charts} from './src/v7/shared/charts'
  export {coatings} from './src/v7/main/coatings'
  export {trolleyGauge} from './src/v7/main/continuity'
  export {layout} from './src/v7/shared/print-layout'`)
const args=process.argv.slice(2),images=args.includes('--images'),low=args.includes('--low'),win=args.includes('--win')
const label=args.find(v=>v.startsWith('--out='))?.slice(6)||'cab-drive'+(win?'-win':'')+(low?'-low':'')
assert(/^[a-z0-9_-]+$/i.test(label))
const out='checks/v7/'+label
mkdirSync(out,{recursive:true})
const model=measure(build),{parts,joints}=model
const entry=['H+2','00'],door=['liftTop','liftBottom']
const unit=new T.Box3().setFromCenterAndSize(new T.Vector3(),new T.Vector3(1,1,1))
const moving=j=>j?.key==='liftTravel'||!!j?.carrier
const landmarks=[]
for(const stop of [0,1]){
  const {f,local:here,world}=stop?links.H.b:links.H.a
  const height=stop?car.bottom:car.top,z=stop?car.south:car.north
  assert.deepEqual(frame(f).world(...here).map(v=>+v.toFixed(5)),world)
  assert.deepEqual(world,[car.x,height,z])
  assert.deepEqual(links.H.path[stop+1],[car.x,height,car.z])
  landmarks.push({f,here,world})
}
assert.equal(+car.drop.toFixed(2),25.05)
// The room captures are in the moving rest frame and terminate before
// the pocket's outer skin. Conversely, the lifted wheel marks must remain
// in line with the stationary marks across both uneven threshold returns.
for(const [x,y,z,r] of coatings.lift){
  assert(Math.abs(x-car.x)<1.05&&y>car.top&&y<car.top+2.26)
  assert(Math.abs(z-car.z)+r<=1.83,'Projection reaches exterior skin')
}
for(const key of ['H:rubber:','H:approach:']){
  const pair=parts.filter(p=>p.mat.mark?.key.startsWith(key))
  assert.equal(pair.length,2)
  for(const p of pair)assert(Math.abs(Math.abs(p.matrix.elements[12]-car.x)-trolleyGauge/2)<.00001)
}
// Landing 05: the account of two linen tracks must remain true outside
// the mirror. The other trolley has a wider axle, inside the reveal.
const upper=measure(hotel)
const marksAt=(s,prefix)=>s.parts.filter(p=>p.mat.mark?.key.startsWith(prefix)).map(p=>unit.clone().applyMatrix4(p.matrix))
const linen=marksAt(upper,'H-service-track'),wheel=marksAt(model,'H:approach:')
assert.equal(linen.length,2)
const gap=Math.min(...wheel.map(b=>b.min.z))-Math.max(...linen.map(b=>frame('H+2').world(...b.max.toArray())[2]))
assert(gap>.012&&gap<.09,'Parallel wheel tracks at the mirror '+gap)
assert.equal(parts.filter(p=>p.mat.mark?.key==='H:maintenance').length,1)
for(const key of ['callLeft','callRight','cabPress00','cabPress05']){
  const j=joints.find(o=>o.key===key)
  assert(j&&Math.abs(Math.hypot(...j.delta)-.010)<1e-7)
  assert.equal(!!j.carrier,key.startsWith('cab'))
}
const timer=performance.now()
let swept=0,rays=0,shoes=0,clearance=Infinity
for(const stop of [0,1]){
  const floor=stop?car.bottom:car.top,end=stop?car.south:car.north,s=stop?1:-1
  const here=parts.flatMap((p,i)=>{
    if(p.mat.bakeOnly)return[]
    const j=joints[p.moving],b=unit.clone().applyMatrix4(p.matrix)
    if(moving(j))b.translate(new T.Vector3(0,-stop*car.drop,0))
    if(b.min.y>floor+2.81||b.max.y<floor-.06)return[]
    const dx=j?.key===door[stop]?j.delta[0]:0
    return [{i,j,b,dx}]
  })
  // Continuous swept bounds. Every sliding part translates parallel to X.
  // The interval of relative travel catches trims passing through one another
  // even when neither endpoint image shows the overlap.
  let leaves=0
  for(const p of here){
    if(!p.dx)continue
    if(Math.abs(p.b.max.y-floor-.008)<.00001&&Math.abs(p.b.max.z-p.b.min.z-.012)<.00001){
      const channel=here.find(q=>!q.dx&&Math.abs(q.b.min.z-p.b.min.z+.002)<.00001&&
        Math.abs(q.b.max.z-p.b.max.z-.002)<.00001&&Math.abs(q.b.max.y-floor+.0046)<.00001)
      assert(channel,'Unsupported guide '+p.i)
      assert(p.b.min.y-channel.b.max.y>.001&&floor+.004-p.b.min.y>.006)
      for(const dx of [0,p.dx])assert(p.b.min.x+dx>channel.b.min.x&&p.b.max.x+dx<channel.b.max.x)
      shoes++
    }
    if(!p.j.carrier){
      const furthest=Math.max(Math.abs(p.b.min.x+p.dx-car.x),Math.abs(p.b.max.x+p.dx-car.x))
      clearance=Math.min(clearance,1.55-furthest)
    }
    for(const q of here){
      if(q.dx===p.dx||q.dx&&q.i<p.i)continue
      const overlap=a=>Math.min(p.b.max[a],q.b.max[a])-Math.max(p.b.min[a],q.b.min[a])
      if(overlap('y')<1e-6||overlap('z')<1e-6)continue
      const a=(q.b.min.x-p.b.max.x)/(p.dx-q.dx),b=(q.b.max.x-p.b.min.x)/(p.dx-q.dx)
      const lo=Math.max(0,Math.min(a,b)),hi=Math.min(1,Math.max(a,b))
      assert(lo>=hi-1e-6,'Door solids '+p.i+' and '+q.i+' overlap at '+lo+'…'+hi)
      swept++
    }
    if(p.j.carrier&&Math.abs(p.b.max.x-p.b.min.x-.393)<1e-5)leaves++
  }
  assert.equal(leaves,4)
  // Each closed door must stop its own grazing rays. Do not let either
  // set conceal a slit in the other. Sample the seam every quarter mm.
  const ray=new T.Ray()
  for(const cabin of [false,true]){
    const boxes=here.filter(o=>o.dx&&!!o.j.carrier===cabin&&parts[o.i].kind==='box').map(o=>o.b)
    const jointsAt=cabin?[0,.388,-.388]:[0,.38,-.38,.76,-.76]
    const centre=cabin?car.z+1.88*s:end-.067*s
    for(const x of jointsAt)for(let g=-20;g<=20;g++)for(let v=-340;v<=340;v++){
      const k=g*.25
      ray.direction.set(k,0,-s).normalize()
      ray.origin.set(car.x+x+v*.00025-k*.17,floor+1.33,centre+s*.17)
      assert(boxes.some(b=>ray.intersectsBox(b)),'Unbacked '+door[stop]+' seam '+[cabin,x,g,v])
      rays++
    }
  }
}
assert(clearance>.015)
assert.equal(shoes,40)
const rig=await physics()
let paths=0,positions=0
try{
  rig.add('lift',model)
  rig.add('H+2',upper)
  rig.add('00',measure(moon))
  for(const stop of [0,1]){
    const y=stop?car.bottom:car.top,end=stop?car.south:car.north,dir=stop?1:-1
    for(let j=0;j<=100;j++){
      const open=j/100
      rig.sync({liftTravel:stop,[door[stop]]:open})
      // Traverse the same stationary aperture in both directions. Check
      // narrow and open endpoints separately from sliding contact at 0.4.
      for(const side of [-1,1]){
        const p={x:car.x,y,z:side===1?car.z:end+dir*.96,yaw:0,pitch:0}
        const target=side===1?end+dir*.96:car.z
        assert(rig.canStand(p))
        for(let v=0;v<61;v++){
          const dz=Math.min(.058,Math.max(-.058,target-p.z))
          if(Math.abs(dz)<.0001)break
          assert(rig.move(p,0,dz))
          assert(Math.abs(p.y-y)<.0001)
          positions++
        }
        const crossed=Math.abs(p.z-target)<.01
        if(open<.39)assert(!crossed,'Capsule passed through '+open)
        if(open>.42)assert(crossed,'Cannot enter at '+open+' '+side)
        paths++
      }
    }
  }
}finally{rig.dispose()}

const calls=[]
for(const direction of [0,1])for(const reloadAt of [-1,7,22,79,352,529,533,536,547,565,584,609,612,701]){
  const y=direction?car.bottom:car.top,z=direction?car.south:car.north,side=direction?1:-1
  const p={x:car.x+1.03,y,z:z+side,yaw:0,pitch:0}
  const flags={mirror:1,liftDown:1-direction}
  let drive=elevator(),motion={},events=[],attempts=0,ready=()=>{attempts++;return true}
  const tick=(i,pressed=false)=>drive.move(1/60,p,entry[direction],flags,motion,pressed,ready,
    (id,at)=>events.push({id,i,at}),141+i/60)
  assert.match(tick(0).prompt,/呼叫/)
  for(let i=1;i<=677;i++){
    if(i===reloadAt){
      const last=motion
      drive=elevator();motion={}
      drive.restore(p,entry[direction],flags,motion,141+(i-1)/60)
      for(const key in last)assert(Math.abs((motion[key]||0)-last[key])<1e-6,'First draw '+key+' at '+i)
    }
    if(reloadAt===701&&i===211)i=667 // return to a floor unloaded during recall
    const action=tick(i,i===1||i===199)
    assert(!drive.active&&!action.dest&&!drive.destination,'Caller moved with car')
    assert.equal(p.y,y)
    if(i===8&&direction)assert(motion.callRight===1&&!motion.callLeft)
    if(i===202)assert(motion.liftTravel>0&&motion.liftTravel<1&&!motion[door[direction]])
    if(i===420)assert.equal(flags.liftDown,1-direction)
    if(i===540)assert.equal(flags.liftDown,direction)
  }
  assert(!flags.liftCallAt&&motion[door[direction]]===1&&!motion[door[1-direction]])
  assert.equal(attempts,0)
  const bells=events.filter(e=>e.id==='arrive')
  assert.equal(bells.length,reloadAt===701?0:1)
  if(bells.length){
    const [x,h,d]=bells[0].at
    assert(Math.abs(x-car.x)<.001&&Math.abs(h-y-2.29)<.001&&Math.abs(d-z)<.22)
  }
  assert.equal(events.filter(e=>e.id==='servo').length,reloadAt===701?0:1)
  assert.equal(events.filter(e=>e.id==='grip').length,1)
  assert(!events.some(e=>e.id==='motor'))
  calls.push({direction,reloadAt,events})
}
for(const down of [false,true]){
  // The caller leaves the landing and the game advances far away.
  // No chime or motor should follow them, even into the other landing.
  for(const sameFloor of [false,true]){
    const floor=entry[+down],flags={mirror:1,liftDown:+!down},drive=elevator(),motion={},sound=[]
    const p={x:car.x,y:down?car.bottom:car.top,z:down?car.south+.89:car.north-.89,yaw:0,pitch:0}
    const tick=(i,f)=>drive.move(1/60,p,f,flags,motion,i===0,()=>false,s=>sound.push(s),i/60)
    tick(0,floor)
    p.x+=sameFloor?17:0
    for(let i=1;i<638;i++)tick(i,sameFloor?floor:entry[+!down])
    assert.deepEqual(sound,['grip'])
    assert(!flags.liftCallAt&&flags.liftDown===+down)
  }
  const drive=elevator(),flags={mirror:1,liftDown:+!down},dest=down?'00':'H+2'
  const p={x:car.x,y:down?car.top:car.bottom,z:car.z,yaw:0,pitch:0}
  const motion={[door[+!down]]:1},events=[]
  let f=down?'H+2':'00',waiting=0
  for(let i=0;i<870;i++){
    const action=drive.move(1/60,p,f,flags,motion,i>0,()=>i>718,s=>events.push(s),i/60)
    if(action.dest)f=action.dest
    if(i===8)assert.equal(motion[down?'cabPress00':'cabPress05'],1)
    if(i===20)assert(drive.active&&drive.destination===dest)
    if(i>540&&i<720){
      assert(!motion.liftTop&&!motion.liftBottom&&drive.active&&!action.dest)
      if(action.prompt.includes('等待'))waiting++
    }
    if(i>733)assert.equal(action.prompt.includes('等待'),false)
  }
  assert(waiting>136&&f===dest&&!drive.active&&Math.abs(p.y-(down?car.bottom:car.top))<.0001)
  assert.deepEqual(events,['seal','motor','arrive'])
}
const atlas=charts(model)
const marks=new Map(parts.filter(p=>p.mat.mark).map(p=>[p.mat.mark.key,p.mat.mark]))
const sheet=layout([...marks.values()],low)
const info={landmarks,swept,rays,shoes,paths,positions,trackGap:+gap.toFixed(5),clearance:+clearance.toFixed(5),calls,
  parts:parts.length,lights:model.lights.length,walks:model.walks.length,solids:model.solids.length,
  checksum:atlas.checksum,atlas:[atlas.width,atlas.height],print:[sheet.w,sheet.h,sheet.scale]}
console.log(info.checksum,shoes,'shoes',swept,'door sweeps',rays,'seam rays',paths,'Rapier paths',positions,'positions',
  info.clearance*1000,'mm wall clearance',calls.length,'empty recalls',Math.round(performance.now()-timer),'ms')
writeFileSync(out+'/drive.json',JSON.stringify(info,null,2))

const cameras={}
const view=(name,floor,eye,target,flags,frames=0)=>{
  const f=frame(floor),p=f.local(...eye).map(v=>+v.toFixed(5)),look=f.local(...target).map(v=>+v.toFixed(5))
  cameras[name]={floor,q:[...p,...look,0,flags],frames}
}
const {x,top,bottom,z,north,south}=car
for(const [name,px,pz,y,tx,tz,h,t] of [
  ['inspectionH',.718,-.056,1.58,1.19,.017,1.492,0],
  ['serviceH',.123,-.489,1.58,1.18,-.301,1.29,0],
  ['keyH',.527,-.594,1.58,1.183,-.681,1.36,0],
  ['detailH',.768,-.645,1.58,1.187,-.688,1.362,0],
  ['depressedH',.768,-.645,1.58,1.187,-.688,1.362,7],
  ['plateH',.527,-.594,1.58,1.183,-.681,1.36,296],
  ['lensH',.07,.591,1.58,.013,1.74,2.295,242],
  ['prismH',-.38,-.334,1.58,.14,1.238,2.327,246],
  ['bendH',-.55,-.781,1.58,-1.166,-1.461,.865,292],
  ['brakeH',-.41,1.01,.943,-1.145,1.511,.201,0],
  ['paperH',-.075,.955,1.58,.074,1.89,1.36,573],
  ['runnerH',-.27,-.783,1.58,-.356,-2.212,.321,35],
  ['traceH',.03,-1.161,.932,-.129,.447,.028,0],
  ['tongueH',-.431,-.623,1.58,-.742,-1.945,1.352,43]
])view(name,'H+2',[x+px,top+y,z+pz],[x+tx,top+h,z+tz],{mirror:1},t)
for(const [name,px,pz,y,tx,tz,h,d] of [
  ['pocketH',0,1.823,1.58,0,-.482,1.366,1],
  ['returnSillH',0,1.144,.938,.285,-.426,.033,1],
  ['callH',1.116,.775,1.58,1.352,.191,1.14,0],
  ['contactH',-1.143,.772,.938,-1.352,.191,1.134,0],
  ['capH',-.641,.477,1.58,-.984,-.178,1.074,1]
])view(name,'00',[x+px,bottom+y,south+pz],[x+tx,bottom+h,south+tz],{mirror:1,liftDown:d})
view('shoesH','H+2',[x-.277,top+1.58,north-1.445],[x,top+1.524,z],{mirror:1})
view('runner05H','H+2',[x+.024,top+1.58,north-1.187],[x-.026,top+.265,z-.92],{mirror:1})
const chosen=args.filter(s=>!s.startsWith('--'))
for(const name of chosen)assert(cameras[name],'Unknown view '+name)
writeFileSync(out+'/cameras.json',JSON.stringify(cameras,null,2))
if(!args.some(s=>['--images','--play','--loss','--profile'].includes(s)))process.exit(0)

const target=args.find(s=>s.startsWith('--target='))?.slice(9)??'dist/POOL-03-V7.html'
const browser=await launch()
try{
  const width=images?1152:800
  const page=await browser.newPage({viewport:{width,height:width*.75},offline:true})
  if(win)await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=> 'Win32'}))
  const failed=errors(page),report={browser:browser.version(),width,low,win,shots:{},loss:[],runs:[],restores:[]}
  const html=target==='dist/POOL-03-V7.html'&&args.includes('--main-only')?'dist/main/POOL-03-V7.html':target
  report.bytes=statSync(html).size
  report.sha256=createHash('sha256').update(readFileSync(html)).digest('hex')
  await page.goto(local(target)+'?qa'+(low?'&low':''))
  const start=async()=>{
    await page.waitForFunction(()=>window.poolQA,null,{timeout:25000})
    await page.evaluate(installMeter)
    await page.evaluate(()=>{
      // No point teleports. Turn and walk with the fixed simulation input.
      window.walkTo=async points=>{
        const a=window.poolQA
        let s=a.state(),n=0,m=0,frames=0
        for(const [x,z] of points){
          for(let i=0;i<=330;i++){
            const u=x-s.pose.x,v=z-s.pose.z,d=Math.hypot(u,v)
            if(d<.031)break
            if(i===330)throw Error('Stuck at '+[s.pose.x,s.pose.z]+' seeking '+[x,z])
            const last=s.pose,draw=n%8===0
            s=await a.step(1,{forward:Math.min(1,d*2.34),dx:s.pose.yaw-Math.atan2(-u,-v),dy:s.pose.pitch},draw)
            if(!s.ground||s.ride||s.lost)throw Error('Invalid boarding at '+[s.pose.x,s.pose.z])
            m+=Math.hypot(s.pose.x-last.x,s.pose.z-last.z)
            if(draw)frames++
            n++
          }
        }
        s=await a.step(19,{},true)
        return {n,m,frames:frames+19,x:s.pose.x,z:s.pose.z,room:s.room,tag:s.tag,ground:s.ground,prompt:s.prompt}
      }
    })
  }
  await start()
  const place=async({floor,q},tripod=false)=>page.evaluate(async({floor,q,tripod})=>{
    const a=poolQA
    await a.place(floor,q.slice(0,6),q[7]||{},4,q[1])
    await a.wait();return tripod?a.state():a.step(2)
  },{floor,q,tripod})
  const lightChecks={
    pocketH:{left:[172,201,295,623],right:[865,201,970,623]},
    serviceH:{rim:[286,287,400,396],rail:[586,561,911,664]},
    keyH:{rail:[439,745,818,794],bezel:[484,364,632,507]},
    detailH:{indicator:[688,581,699,590]},
    depressedH:{indicator:[688,581,699,590]}
  }
  const snap=async(name,patches=lightChecks[name]??{})=>{
    const reading=await page.evaluate(patches=>{
      const s=poolQA.draw('clean')
      const {ev,dark,peak,hot,patch}=inspectLight(patches)
      return {floor:s.floor,tag:s.tag,room:s.room,ride:s.ride,y:s.pose.y,programs:s.programs,
        calls:s.gpu.calls,triangles:s.gpu.triangles,active:s.active,ev,dark,peak,hot,patch}
    },patches)
    assert(!reading.hot&&reading.peak>0&&reading.dark<.24,name+' luma '+JSON.stringify(reading))
    if(name==='pocketH'&&!args.includes('--prior')){
      for(const panel of Object.values(reading.patch))assert(panel.mid>.002&&panel.hi<.15,
        'Missing or clipped lower pocket illumination '+JSON.stringify(panel))
    }
    report.shots[name]=reading
    if(images)for(const mode of ['clean','dv','clay']){
      const png=await page.evaluate(mode=>{
        poolQA.draw(mode)
        return mode==='dv'?null:poolQA.image()
      },mode)
      const path=out+'/'+name+'-'+mode+'.png'
      if(png)writeFileSync(path,Buffer.from(png.split(',')[1],'base64'))
      else await page.screenshot({path})
    }
    return reading
  }
  const press=async()=>page.evaluate(()=>poolQA.step(1,{use:true}))
  const wait=async()=>page.evaluate(()=>poolQA.wait())
  const step=async(n=1,keys={})=>page.evaluate(([n,keys])=>poolQA.step(n,keys),[n,keys])
  const save=async()=>page.evaluate(()=>poolQA.save())
  const walk=async points=>{
    const trace=await page.evaluate(points=>window.walkTo(points),points)
    report.runs.push(trace)
    return trace
  }
  const loss=async name=>{
    if(!args.includes('--loss'))return
    const before=await page.evaluate(()=>{
      const gl=document.querySelector('#screen').getContext('webgl2'),ext=gl.getExtension('WEBGL_lose_context')
      const s=poolQA.draw('clean')
      const light=inspectLight()
      gl.canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),220),{once:true})
      ext.loseContext()
      return {s,light}
    })
    const t=performance.now()
    await page.waitForFunction(k=>!poolQA.state().lost&&poolQA.state().recoveries>k,before.s.recoveries,{timeout:30000})
    const after=await page.evaluate(()=>({s:poolQA.draw('clean'),light:inspectLight()}))
    for(const k of ['floor','room','ride','flags','motion','time','pose','active'])assert.deepEqual(after.s[k],before.s[k],name+' '+k)
    assert(Math.abs(after.light.ev-before.light.ev)<.015,'Restored exposure '+name)
    assert(after.light.dark<.17&&after.light.hot===0)
    report.loss.push({name,elapsed:Math.round(performance.now()-t),ride:after.s.ride,y:after.s.pose.y,ev:after.light.ev})
  }
  if(images)for(const [name,cam] of Object.entries(cameras)){
    if(chosen.length&&!chosen.includes(name))continue
    let s=await place(cam,!cam.frames)
    if(cam.frames){
      s=await press()
      assert(s.ride)
      await wait()
      s=await step(cam.frames)
    }
    assert.equal(s.ground!=null||s.ride,true)
    assert(!s.lost)
    const reading=await snap(name)
    console.log(name,reading.room,reading.ev,reading.dark,reading.peak)
  }


  const {detailH:rest,depressedH:pushed}=report.shots
  if(rest&&pushed&&!args.includes('--prior'))
    assert(pushed.patch.indicator.mid>rest.patch.indicator.mid*1.77,'Call pilot did not light')
  if(args.includes('--play')||args.includes('--loss')){
    // Front, middle and rear of the shaft, no landing in the viewport.
    // The raw signal on the rail must not move relative to its grain.
    await place(cameras.keyH);await press();await wait()
    report.rest=[]
    let cursor=0
    for(const tick of [116,302,499]){
      const s=await step(tick-cursor)
      cursor=tick
      const probe=await page.evaluate(patch=>{
        const s=poolQA.draw('clean')
        const {ev,hot,peak,patch:q}=inspectLight(patch)
        return {y:s.pose.y,ev,hot,peak,rail:q.rail.mid,bezel:q.bezel.mid}
      },lightChecks.keyH)
      assert(s.ride&&probe.hot===0)
      report.rest.push(probe)
    }
    for(const k of ['rail','bezel','peak']){
      const values=report.rest.map(r=>r[k])
      assert(Math.min(...values)>.005&&Math.max(...values)<Math.min(...values)*1.04+.001,
        'Moving frame drift in '+k+' '+values)
    }
    // The first descent starts at the signed register's physical button.
    // Enter the car, reload at a landing, return through the opposite door.
    let s=await place({floor:'H+2',q:[3.82,1.58,14.35,3.82,1.167,15.17,0,{ledger:1}]})
    assert(s.prompt.includes('开门键')&&!s.flags.mirror&&!s.motion.liftTop)
    await step(43,{use:true});s=await step(73)
    assert(s.flags.mirror&&s.motion.liftTop===1)
    let path=await walk([[x,north-1.22],[x,z]])
    assert(path.tag==='H'&&path.prompt.includes('下行'))
    for(const down of [true,false]){
      const here=down?0:1,target=1-here
      const prev=await save()
      assert(prev&&prev.floor===entry[here])
      s=await press()
      assert(s.ride&&!s.motion[door[target]])
      await wait();s=await step(7)
      assert(s.motion[down?'cabPress00':'cabPress05']===1&&s.motion[down?'cabRun00':'cabRun05']===1)
      assert.equal(await save(),null)
      s=await step(88)
      assert(!s.motion.liftTop&&!s.motion.liftBottom&&!s.motion.cabPress05&&!s.motion.cabPress00)
      s=await step(205,{forward:1,use:true})
      assert(s.ride&&Math.abs(s.pose.y-(top+bottom)*.5)<.27)
      assert(Math.hypot(s.pose.x-prev.pose.x,s.pose.z-prev.pose.z)<.0001)
      if(down)await loss('ride')
      s=await step(333,{use:true})
      assert(!s.ride&&s.floor===entry[target]&&s.motion[door[target]]===1&&!s.motion[door[here]])
      assert(!s.motion.cabRun00&&!s.motion.cabRun05)
      const saved=await save()
      assert(saved&&saved.floor===entry[target]&&+saved.flags.liftDown===target)
      await page.evaluate(data=>poolQA.load(data),saved)
      await wait();s=await step(3)
      assert.deepEqual(s.pose,saved.pose)
      path=await walk([[x,down?south+1.52:north-1.47]])
      assert.equal(path.room,down?'clock':'front')
      if(down){
        path=await walk([[x,z]])
        assert(path.tag==='H'&&path.prompt.includes('上行'))
      }
    }
    const restoreCall=async(label,s,reload=false)=>{
      const data=await save()
      assert(data&&data.flags.liftCallAt&&data.floor===s.floor)
      if(reload){await page.reload();await start()}
      const first=await page.evaluate(data=>poolQA.load(data),data)
      for(const key of ['liftTop','liftBottom','liftTravel','callRight','callLeft','cabRun00','cabRun05'])
        assert(Math.abs((first.motion[key]||0)-(s.motion[key]||0))<.00001,'First frame '+label+' '+key)
      assert(!first.ride&&first.pose.y===s.pose.y&&first.time===s.time)
      assert.equal(first.flags.liftDown,s.flags.liftDown)
      await wait()
      report.restores.push({label,floor:first.floor,time:first.time,reload,top:first.motion.liftTop,
        bottom:first.motion.liftBottom,travel:first.motion.liftTravel})
      return first
    }
    for(const bottomCall of [true,false]){
      const pose=bottomCall?cameras.callH:{floor:'H+2',q:[3.75,1.58,14.38,3.82,1.30,15.16,0,{ledger:1,mirror:1,liftDown:1}]}
      const from=bottomCall?0:1,to=1-from,here=entry[to]
      s=await place(pose)
      assert(s.prompt.includes('呼叫')&&s.motion.liftTravel===from)
      s=await press()
      assert(!s.ride&&s.flags.liftCallAt)
      s=await step(7)
      if(bottomCall){
        assert(s.motion.callRight===1&&!s.motion.callLeft)
        await snap('callLitH')
      }
      const now=s.pose
      s=await step(16,{forward:-.69})
      assert(!s.ride&&Math.hypot(s.pose.x-now.x,s.pose.z-now.z)>.24,'Locked during call')
      assert(s.motion[door[from]]>0&&s.motion[door[from]]<1)
      await restoreCall('closing',s)
      s=await step(246)
      assert(!s.ride&&!s.motion.liftTop&&!s.motion.liftBottom&&s.motion.liftTravel>.31&&s.motion.liftTravel<.69)
      assert(s.floor===here&&s.ground&&!s.active.includes(entry[from])&&s.flags.liftDown===from)
      if(bottomCall)await loss('recall')
      await restoreCall('travel',s,true)
      const reloaded=await step(1)
      assert(Math.abs(reloaded.motion.liftTravel-s.motion.liftTravel)<.003)
      assert.equal(reloaded.pose.y,now.y)
      assert(!reloaded.ride&&!reloaded.active.includes(entry[from]))
      s=await step(264)
      assert(!s.motion[door[to]]&&s.flags.liftDown===to&&s.flags.liftCallAt)
      await restoreCall('arrival',s)
      s=await step(38)
      assert(s.motion[door[to]]>.2&&s.motion[door[to]]<.8&&s.flags.liftDown===to&&s.flags.liftCallAt)
      await restoreCall('opening',s)
      if(bottomCall)await snap('openingH')
      s=await step(64)
      assert(!s.flags.liftCallAt)
      assert(s.motion[door[to]]===1&&s.motion.liftTravel===to&&s.floor===here&&!s.ride)
      assert((await save()).flags.liftDown===to)
      const loaded=await walk([[x,bottomCall?south+1.04:north-1.14],[x,z]])
      assert(loaded.tag==='H'&&loaded.prompt.includes(bottomCall?'上行':'下行'))
    }
    console.log('Game walk',report.runs.reduce((v,r)=>v+r.m,0).toFixed(2),'m, calls both directions, saved trips, loss',report.loss)
  }
  if(args.includes('--profile')){
    report.profile={}
    for(const name of ['keyH','pocketH','shoesH','plateH']){
      await place(cameras[name])
      if(name==='plateH'){await press();await wait();await step(162)}
      await page.evaluate(()=>{poolQA.draw('dv');poolQA.play();poolQA.resetTiming()})
      await page.waitForFunction(()=>poolQA.state().samplesMs.length>149,null,{timeout:25000})
      const data=await page.evaluate(()=>{
        const s=poolQA.state()
        poolQA.pause()
        const times=s.samplesMs.slice(16).sort((a,b)=>a-b)
        const at=p=>+times[Math.ceil(p*times.length)-1].toFixed(2)
        return {samples:times.length,p50:at(.5),p95:at(.95),max:at(1),calls:s.gpu.calls,
          triangles:s.gpu.triangles,buffers:s.buffers,programs:s.programs,lost:s.lost,ride:s.ride}
      })
      assert(!data.lost&&data.p50>0&&data.samples>128)
      report.profile[name]=data
      console.log(name,data.samples,'frames p50',data.p50,'p95',data.p95,data.calls,'calls',data.triangles,'triangles')
    }
  }
  assert.deepEqual(failed,[])
  writeFileSync(out+'/report.json',JSON.stringify(report,null,2))
}finally{await browser.close()}
