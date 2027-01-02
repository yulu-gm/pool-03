// N+1 emergency call exercise. Use --play --images for offline
// sensor pairs, --low --win for the alternate texture and upload paths.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {launch,local,errors} from '../browser.mjs'
import {modules} from '../import.mjs'
import {installMeter} from './linear.mjs'
import {groups} from '../cameras.mjs'

const args=process.argv.slice(2)
const has=flag=>args.includes('--'+flag)
const option=name=>args.find(x=>x.startsWith('--'+name+'='))?.slice(name.length+3)
const win=has('win'),low=has('low'),zone='N+1'
const label=option('out')||'seminar'+(low?'-low':'')+(win?'-win':'')
assert(/^[\w-]+$/.test(label))
const path='checks/v7/'+label,file=option('target')||'dist/POOL-03-V7.html'
mkdirSync(path,{recursive:true})
const write=(name,data)=>writeFileSync(path+'/'+name+'.json',JSON.stringify(data,null,2))
const shots={
  training:groups[zone].training,
  classReturn:[-28.26,1.58,11.61,-21.46,1.19,4.916],
  classSide:[-18.83,1.58,7.8,-25.62,1.19,7.89],
  secondRow:[-26.43,1.58,3.314,-23.72,1.445,13.02],
  wallSeat:[-19.602,1.58,3.34,-21.467,.621,4.717],
  classEntry:[-23.49,1.58,4.208,-21.972,.92,4.896],
  openBook:[-23.176,1.58,4.662,-21.596,.782,5.064,0,{},2.05],
  secondPad:[-25.562,1.392,5.937,-25.873,.761,5.12],
  aisleSeat:[-22.98,1.58,7.844,-21.61,.725,9.79],
  repairedBack:[-21.218,.932,8.603,-21.483,.755,9.191,0,{},1.388],
  rackFocus:[-22.191,1.58,8.502,-21.624,.847,9.165,0,{},2.05],
  frontPlace:[-22.323,1.58,9.847,-21.573,.697,10.487],
  tornVinyl:[-21.262,.932,8.564,-21.618,.782,9.194,0,{},2.25],
  cupRim:[-21.812,1.58,11.289,-21.327,.813,10.644,0,{},2.912],
  aislePad:[-22.33,1.58,9.785,-21.589,.773,10.441,0,{},2.36],
  looseFoot:[-22.228,.932,9.722,-21.531,.08,9.723,0,{},1.97],
  backSpring:[-22.398,.932,9.35,-21.889,.504,9.331,0,{},2.33],
  chairTrack:[-22.27,.932,9.758,-21.691,.118,9.491],
  leftDesk:[-24.912,1.58,9.448,-25.816,.729,10.479,0,{},1.82],
  chalkLesson:[-22.235,.932,9.657,-23.91,1.165,13.023],
  tutorView:[-23.74,1.58,12.49,-21.69,.685,9.862],
  callStand:[-22.471,1.58,11.036,-23.54,.91,11.727],
  orientation:[-21.342,1.58,11.662,-21.584,.785,10.371,0,{},1.62],
  sideRow:[-24.014,.932,9.91,-20.829,.408,9.915],
  returnShift:[-21.041,1.58,8.323,-23.902,.932,11.397],
  classroomExit:[-22.337,1.58,8.551,-17.758,1.197,7.796],
}
write('cameras',shots)

const {measure,physics,frame,rooms,charts,layout,classSeat,build,clearSeat,pulled,returned,T}=await modules(`
  export {measure} from './src/v7/shared/survey'
  export {frame,rooms} from './src/v7/shared/world'
  export {physics} from './src/v7/shared/physics'
  export {charts} from './src/v7/shared/charts'
  export {layout} from './src/v7/shared/print-layout'
  export {build} from './src/v7/main/north'
  export {classSeat} from './src/v7/main/north/seating'
  export {clearSeat,pulled,returned} from './src/v7/main/north/seat-plan'
  export * as T from 'three'`)
const scene=measure(build),f=frame(zone),room=rooms.north
const near=(a,b)=>Math.abs(a-b)<.00001
const inside=(x,z)=>({x:room.x+x,z:room.z+z,y:0,yaw:-2.32,pitch:-.421})
const place=p=>f.pose(p)
const marks=[...new Map(scene.parts.filter(b=>b.mat.mark).map(p=>[p.mat.mark.key,p.mat.mark])).values()]
const area=a=>a.w*a.h,atlas=charts(scene)
const budget={full:area(layout(marks,false)),low:area(layout(marks,true)),map:atlas.width*atlas.height,checksum:atlas.checksum}
assert(budget.full<7200000&&budget.low<4600000&&budget.map<=2048*1440)
assert.deepEqual([room.w,room.h,room.d],[11.4,3.3,11.05])
assert.deepEqual(room.doors.map(d=>[d.o,d.width,d.x,d.z]).sort(),[['pbx',2.4,-17.955,7.8],['post',2.4,-23.655,2.275]])
for(const [x,z,X,Z] of [[room.x,room.z,-66.655,7.8],[-17.955,7.8,-60.955,7.8],[-23.655,2.275,-66.655,2.275]]){
  const [u,v,w]=f.world(x,0,z)
  assert(near(u,X)&&near(v,4.3)&&near(w,Z))
  const [a,b,c]=f.local(X,4.3,Z)
  assert(near(a,x)&&near(b,0)&&near(c,z))
}
const seats=scene.solids.filter(p=>p.id==='chair'&&Math.abs(p.x-room.x)<5.6&&Math.abs(p.z-room.z)<5.48)
assert.equal(seats.length,12)
const forms=scene.parts.filter(p=>p.mat.mark?.key.startsWith('N-switchboard-'))
assert.equal(forms.length,9)
assert.equal(forms.filter(p=>p.mat.mark.key.endsWith('notes')).length,2)
const runs=scene.parts.filter(p=>p.mat.mark?.key==='N-seat-imprint')
assert.equal(runs.length,2)
for(const p of runs){
  const e=p.matrix.elements
  // Keep both carpet runs in the same 10.24 m transparency cell as
  // the main skid marks, also checked from F by wing-test --win --low.
  assert.equal(Math.floor(e[12]/10.24),Math.floor(room.x/10.24))
  assert.equal(Math.floor(e[14]/10.24),Math.floor(room.z/10.24))
}
const feet=runs.flatMap(p=>{
  const a=p.geometry.attributes,ix=p.geometry.index
  assert.equal(a.position.count,96)
  assert.equal(ix.count,144)
  return Array.from({length:24},(_,i)=>{
    const center=new T.Vector3()
    for(let j=i*4;j<i*4+4;j++){
      assert(a.normal.getY(j)>.999)
      center.add(new T.Vector3().fromBufferAttribute(a.position,j))
    }
    return center.multiplyScalar(.25).applyMatrix4(p.original)
  })
})
assert.equal(feet.length,48)

function physical(){
  const m=measure(k=>classSeat(k,9,pulled)),box=new T.BoxGeometry()
  const rivets=m.parts.filter(p=>p.geometry?.userData.seatRivet)
  const skid=m.parts.filter(p=>p.mat.mark?.key==='N-seat-pile')
  const shoes=m.parts.filter(p=>p.geometry?.userData.rubberFoot&&p.mat.mat==='rubber')
  for(const p of shoes){
    const a=p.geometry.attributes
    assert.equal(p.geometry.index.count,66)
    const pos=j=>new T.Vector3().fromBufferAttribute(a.position,p.geometry.index.getX(j))
    for(let i=0;i<66;i+=3){
      const origin=pos(i),normal=pos(i+1).sub(origin).cross(pos(i+2).sub(origin)).normalize()
      if(i<48)assert(normal.dot(origin)>.014&&Math.abs(normal.y)<1e-5)
      else assert(normal.y>.999)
    }
    for(let i=0;i<a.position.count;i++){
      const v=new T.Vector3().fromBufferAttribute(a.position,i)
      assert(near(Math.abs(v.y),.014)&&near(Math.hypot(v.x,v.z),.016))
      if(i>=18)assert(a.normal.getY(i)>.999)
    }
  }
  assert.deepEqual([rivets.length,skid.length,shoes.length],[4,4,4])
  const legs=m.parts.filter(p=>p.geometry?.type==='CylinderGeometry')
  assert.equal(legs.length,4)
  const sockets=m.parts.filter(p=>p.kind==='box').map(p=>p.matrix.clone().invert())
  let ends=0
  // Every exposed steel tube has both caps buried. Check all cut
  // vertices against the steel channel and the plug at floor level.
  for(const [i,p] of legs.entries()){
    const v=p.geometry.attributes.position,foot=shoes[i].matrix.elements
    for(let j=0;j<v.count;j++){
      const q=new T.Vector3().fromBufferAttribute(v,j).applyMatrix4(p.original)
      if(q.y>.1){
        assert(sockets.some(inv=>q.clone().applyMatrix4(inv).toArray().every(n=>Math.abs(n)<.5)))
      }else assert(q.y>0&&q.y<.028&&Math.hypot(q.x-foot[12],q.z-foot[14])<.016)
      ends++
    }
  }
  for(const chair of seats)for(const u of [-1,1])for(const v of [-1,1]){
    const {x,z,yaw}=chair,c=Math.cos(yaw),s=Math.sin(yaw)
    const X=x+.238*u*c+(.222*v-.004)*s,Z=z-.238*u*s+(.222*v-.004)*c
    assert.equal(feet.filter(p=>near(p.x,X)&&near(p.z,Z)&&p.y>0&&p.y<.0016).length,1)
  }
  const models=m.parts.filter(o=>o.mat.mat!=='trace'&&!o.geometry?.userData.seatRivet&&(o.kind==='box'||o.geometry)).map(o=>{
    const model=new T.Mesh(o.geometry||box,new T.MeshBasicMaterial({side:T.DoubleSide}))
    model.matrixWorld.copy(o.original||o.matrix)
    return model
  })
  for(const p of rivets){
    const dir=new T.Vector3(0,1,0).transformDirection(p.original)
    const center=new T.Vector3().setFromMatrixPosition(p.original)
    const ray=new T.Raycaster(center.clone().addScaledVector(dir,.004),dir.negate(),0,.1)
    const [seat,board,underside]=ray.intersectObjects(models,false)
    assert(near(seat.distance,.004)&&near(underside.distance,.021))
    assert(board.distance>seat.distance&&board.distance<underside.distance)
  }
  const vertices=(p,j)=>new T.Vector3().fromBufferAttribute(p.geometry.attributes.position,j).applyMatrix4(p.original)
  let maxError=0,pileSamples=0
  for(const [n,path] of skid.entries()){
    const foot=shoes[n].matrix.elements,rows=path.geometry.attributes.position.count/2
    const x=n<2?-.238:.238,z=n%2?.222:-.222
    assert(near(foot[13],.014)&&near(foot[5],.028))
    for(let row=0;row<rows;row++){
      const t=row/(rows-1)
      const yaw=returned.yaw+t*t*(3-2*t)*(pulled.yaw-returned.yaw)
      const c=Math.cos(yaw),s=Math.sin(yaw)
      const X=returned.x*(1-t)+pulled.x*t+c*x+s*z
      const Z=returned.z*(1-t)+pulled.z*t+c*z-s*x
      const q=vertices(path,row*2).lerp(vertices(path,row*2+1),.5)
      assert(near(q.x,X)&&near(q.z,Z)&&q.y>0&&q.y<.001)
      if(row===rows-1)maxError=Math.max(maxError,Math.hypot(q.x-foot[12],q.z-foot[14]))
      pileSamples++
    }
  }
  assert(maxError<.000001)
  return {pileSamples,maxError,ends,contacts:feet.length}
}

function axis(b,p){
  const u=p.x-b.x,v=p.z-b.z,c=Math.cos(b.yaw),s=Math.sin(b.yaw)
  return [Math.abs(u*c-v*s)-b.w/2,Math.abs(u*s+v*c)-b.d/2]
}
const margin=(b,p)=>Math.hypot(...axis(b,p).map(e=>Math.max(0,e)))
const projected=chair=>({
  ...inside(3.38+chair.x+.004*Math.sin(chair.yaw),2.70+chair.z+.004*Math.cos(chair.yaw)),
  yaw:chair.yaw,w:.55,d:.562
})
const current=projected(pulled),old=projected(returned)
const index=seats.findIndex(q=>near(q.x,current.x)&&near(q.z,current.z))
assert(index>=0&&near(seats[index].yaw,current.yaw))
const other=seats.filter((_,i)=>i!==index)
const south=room.z+2.7-.717/2

// Compare the back, both sides and the rounded corners of two 301 mm
// capsule sweeps. Include near-contacts from old imported records.
async function clearance(){
  const rig=await physics()
  const changes={count:0,corner:0,kept:0,max:0,dx:0,dz:0,other:Infinity}
  const cases={}
  try{
    rig.add(zone,scene);rig.sync({})
    for(const [name,[x,,z]] of Object.entries(shots)){
      const p={x,y:0,z,yaw:0,pitch:0}
      assert(rig.canStand(place(p))&&!clearSeat(p),'camera in body '+name)
    }
    for(let i=-712;i<=712;i+=2)for(let j=-712;j<=712;j+=2){
      const p={x:current.x+i*.001,z:current.z+j*.001,y:0,pitch:-.44,yaw:2.36}
      const q={...p}
      if(margin(old,p)<.292||p.z>south-.292||other.some(c=>margin(c,p)<.292))continue
      const was=margin(current,p)
      const hit=clearSeat(q)
      if(!hit){
        assert(was>=.300999&&q.x===p.x&&q.z===p.z,'missed contact '+[i,j])
        changes.kept++;continue
      }
      const dx=Math.abs(q.x-p.x),dz=Math.abs(q.z-p.z),d=Math.hypot(dx,dz)
      if(dx>changes.dx)cases.east={p,q}
      if(dz>changes.dz)cases.north={p,q}
      if(d>changes.max)cases.farthest={p,q}
      changes.dx=Math.max(dx,changes.dx);changes.dz=Math.max(dz,changes.dz)
      changes.max=Math.max(d,changes.max)
      changes.other=Math.min(changes.other,south-q.z,...other.map(c=>margin(c,q)))
      changes.count++
      if(axis(current,p).every(e=>e>0)){
        if(Math.abs(dx-dz)<.002&&d>.08)cases.corner={p,q}
        changes.corner++
      }
      assert(was<.301001&&near(margin(current,q),.313)&&rig.canStand(place(q)))
      assert(q.y===p.y&&q.yaw===p.yaw&&q.pitch===p.pitch&&!clearSeat(q))
    }
    assert(changes.max<.416&&changes.dx<.375&&changes.dz<.375&&changes.other>.316)
    assert(changes.count>123000&&changes.corner>44000&&changes.kept>80000)
    assert.equal(Object.keys(cases).length,4)
    for(const {p} of Object.values(cases))assert(!clearSeat({...p,y:4.3}))
    return {changes,cases}
  }finally{rig.dispose()}
}
const evidence={budget,physical:physical(),...await clearance()}
console.log(JSON.stringify({budget,hardware:evidence.physical,clearance:evidence.changes}))
write('survey',evidence)

async function inspect(page,items){
  await page.evaluate(installMeter)
  const result={}
  for(const [name,q] of Object.entries(items)){
    await page.evaluate(async({zone,q})=>{
      const a=poolQA
      await a.place(zone,q.slice(0,6),q[7]||{},5,q[1])
      await a.wait()
      if(q[8])await a.step(84,{zoom:q[8],crouch:q[1]<1.11})
    },{zone,q})
    for(const mode of has('images')?['clean','dv','clay']:['clean','clay']){
      const {png,stats}=await page.evaluate(({mode,images})=>{
        const a=poolQA,s=a.draw(mode),m=inspectLight({middle:[482,343,685,536]})
        return {png:images&&mode!=='dv'?a.image().split(',')[1]:null,
          stats:{pose:s.pose,optic:s.optic,time:s.time,room:s.room,lost:s.lost,reflections:s.passCount,
          area:s.stats.find(d=>d.id==='N+1'),gpu:s.gpu,light:m}}
      },{mode,images:has('images')})
      const id=name+'-'+mode
      result[id]=stats
      assert.equal(stats.room,'north',id)
      assert(stats.area&&!stats.lost&&!stats.reflections)
      if(mode!=='dv'){
        assert(stats.light.hot===0,id+' peak '+stats.light.peak)
        if(!option('target'))assert(stats.gpu.triangles<320000&&stats.gpu.calls<90,id+' render budget '+JSON.stringify(stats.gpu))
      }
      if(mode==='clean')console.log(name,stats.gpu.calls,stats.gpu.triangles,stats.light.peak)
      else{
        assert.deepEqual(stats.pose,result[name+'-clean'].pose)
        assert.equal(stats.time,result[name+'-clean'].time)
      }
      if(has('images')){
        const filename=path+'/'+id+'.png'
        if(png)writeFileSync(filename,Buffer.from(png,'base64'))
        else await page.screenshot({path:filename})
      }
    }
  }
  return result
}

async function walkthrough(page){
  const route=[[0,-13.325],[0,-5.525],[0,-4.48],[-4.91,-4.48],[4.91,-4.48],[0,-4.48],
    [0,0],[1.06,.536],[1.088,1.69],[1.236,1.963],[0,2.334],[0,.09],
    [4.78,.74],[5.7,0],[12.255,0]].map(([x,z])=>[room.x+x,room.z+z])
  const walks=await page.evaluate(async route=>{
    const a=poolQA,walks=[]
    for(const reverse of [false,true])for(const crouch of [false,true]){
      const [[x,z],...targets]=reverse?[...route].reverse():route
      await a.place('N+1',[x,1.58,z,targets[0][0],1.58,targets[0][1]],{power:1,paper:1})
      let state=await a.wait(),steps=0,metres=0
      const rooms=[state.room]
      for(const [u,v] of targets){
        for(let i=0;;i++){
          const p=state.local,d=Math.hypot(p.x-u,p.z-v)
          if(d<.058)break
          if(i>607||state.lost||!state.ground)throw Error('blocked '+[u,v,steps,p.x,p.z])
          const yaw=state.pose.yaw-Math.atan2(p.x-u,p.z-v)
          state=await a.step(1,{dx:Math.atan2(Math.sin(yaw),Math.cos(yaw)),crouch,
            forward:Math.min(1,d/.31),sprint:reverse},steps%13===0)
          steps++
          metres+=Math.hypot(state.local.x-p.x,state.local.z-p.z)
          if(state.room!==rooms.at(-1))rooms.push(state.room)
        }
        a.renderFrame()
      }
      walks.push({reverse,crouch,rooms,steps,metres,eye:state.y})
    }
    return walks
  },route)
  for(const w of walks){
    assert.deepEqual(w.rooms,w.reverse?['pbx','north','post']:['post','north','pbx'])
    assert(w.metres>47&&w.metres<54&&(w.crouch?w.eye<1:w.eye>1.5),JSON.stringify(w))
  }
  console.log('walking',walks.map(w=>[w.rooms.join('/'),w.steps,+w.metres.toFixed(3)]))
  return walks
}

// Run --restore after arrive() has been wired to clearSeat().
async function reload(page){
  const cases=Object.values(evidence.cases).map(({p,q})=>({old:place(p),current:place(q)}))
  const result=await page.evaluate(async cases=>{
    const report=[],a=poolQA
    for(const {old,current} of cases)for(const crouched of [false,true]){
      const save={version:7,floor:'N+1',pose:old,elapsed:775,crouched,flags:{letter:1,paper:1,power:1},visited:['north','post','pbx']}
      const s=await a.load(save),q=a.save()
      const error=Math.hypot(current.x-q.pose.x,current.z-q.pose.z)
      const r=await a.load(q),again=a.save()
      const drift=Math.hypot(q.pose.x-again.pose.x,q.pose.z-again.pose.z)
      if(s.room!=='north'||r.room!=='north'||!s.ground||s.time!==775||
        Math.abs(q.pose.yaw-old.yaw)>.00001||q.pose.pitch!==old.pitch||
        !!q.crouched!==crouched||!q.flags.letter||!q.flags.paper||!q.flags.power)
        throw Error('restore mismatch '+JSON.stringify(q))
      report.push({crouched,error,drift})
    }
    return report
  },cases)
  for(const r of result)assert(r.error<.00001&&r.drift<.00001)
  return result
}

async function recover(page){
  const result=await page.evaluate(async q=>{
    const a=poolQA,canvas=document.querySelector('#screen'),gl=canvas.getContext('webgl2')
    const ext=gl.getExtension('WEBGL_lose_context')
    if(!ext)throw Error('no context loss extension')
    await a.place('N+1',q.slice(0,6),{power:1,paper:1,letter:1},775,q[1])
    await a.wait()
    const initial=a.draw('clean'),frame=a.image(),t=performance.now()
    canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),170),{once:true})
    ext.loseContext()
    while(a.state().lost||gl.isContextLost()||a.state().recoveries===initial.recoveries){
      if(performance.now()-t>24000)throw Error('context recovery timeout')
      await new Promise(requestAnimationFrame)
    }
    const final=a.draw('clean')
    return {ms:performance.now()-t,same:frame===a.image(),flags:final.flags,room:final.room,time:final.time}
  },shots.aisleSeat)
  assert(result.same&&result.time===775&&result.room==='north'&&result.flags.letter&&result.flags.paper)
  console.log('context restored',Math.round(result.ms),'ms')
  return result
}

async function play(){
  const assets=readFileSync(file)
  const report={file,sha256:createHash('sha256').update(assets).digest('hex'),bytes:assets.length,win,low}
  const browser=await launch()
  try{
    const page=await browser.newPage({offline:true,viewport:{width:1152,height:864}})
    const failed=errors(page)
    if(win)await page.addInitScript(low=>{
      Object.defineProperty(navigator,'platform',{get:()=>'Win32'})
      Object.defineProperty(navigator,'deviceMemory',{get:()=>low?4:8})
    },low)
    await page.goto(local(file)+'?qa'+(low?'&low':''))
    await page.waitForFunction(()=>window.poolQA,null,{timeout:35000})
    const select=args.filter(a=>!a.startsWith('--'))
    for(const n of select)assert(shots[n],'unknown shot '+n)
    const views=select.length?Object.fromEntries(select.map(n=>[n,shots[n]])):shots
    report.frames=await inspect(page,views)
    if(!option('target'))report.walks=await walkthrough(page)
    if(has('restore'))report.recovery=await reload(page)
    if(has('loss'))report.loss=await recover(page)
    write('report',report)
    assert.deepEqual(failed,[])
  }finally{await browser.close()}
}
if(has('play'))await play()
