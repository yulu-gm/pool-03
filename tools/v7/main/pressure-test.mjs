// Read the six actual blades in the survey. Check the bleed line and
// sound against each other and against the physical grating. --play
// runs the release bundle and changes pressure with the real breaker.
import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync} from 'node:fs'
import {modules} from '../import.mjs'
import {launch,local,errors} from '../browser.mjs'
import {installMeter} from './linear.mjs'
const {T,build,measure,jointMatrix,frame,physics,pressure,manometer,bleed,hits,fixtures,pits}=await modules(`
  export {pits} from './src/v7/main/plant/sump-floor'
  export * as T from 'three'
  export {build} from './src/v7/main/plant'
  export {measure,jointMatrix} from './src/v7/shared/survey'
  export {frame} from './src/v7/shared/world'
  export {physics} from './src/v7/shared/physics'
  export * from './src/v7/main/plant/pressure'
  export {fixtures} from './src/v7/main/foley'
`)
const s=measure(build),floor='B−2',f=frame(floor)
const flag=k=>process.argv.includes('--'+k),arg=k=>process.argv.find(v=>v.startsWith('--'+k+'='))?.slice(k.length+3)
const low=flag('low'),win=flag('win')
const close=(a,b,eps=1e-6)=>assert(Math.abs(a-b)<eps,a+' != '+b)
const parts=key=>s.parts.filter(p=>s.joints[p.moving]?.key===key)
const point=(p,t)=>{
  const v=new T.Vector3().setFromMatrixPosition(p.matrix),j=s.joints[p.moving]
  return v.applyMatrix4(jointMatrix(j,t,new T.Matrix4()))
}
const m={power:0},symbols=parts('fireGauge').concat(parts('returnGauge')).filter(p=>p.kind==='box'&&p.mat.mat==='enamel')
assert.equal(symbols.length,6)
const ranges=symbols.map(()=>[Infinity,-Infinity])
let readings=0
for(let i=0;i<=4320;i++){
  m.power=Math.min(1,i/216)
  pressure(m,i/60)
  for(const [k,p] of symbols.entries()){
    const j=s.joints[p.moving],t=m[j.key],{base,range,key}=manometer(k)
    assert.equal(key,j.key)
    assert(t>=0&&t<=1)
    const v=point(p,t).sub(new T.Vector3(...j.origin))
    if(j.axis)v.applyAxisAngle(new T.Vector3(0,1,0),-j.axis)
    close(v.z,0);close(v.length(),.075)
    const psi=120+Math.atan2(v.x,v.y)/.0189
    close(psi,base+t*range)
    if(i>=216){
      const r=ranges[k]
      r[0]=Math.min(r[0],psi);r[1]=Math.max(r[1],psi)
      if(k===1)assert(psi>90&&psi<92,'Mismatch with inspection sheet')
    }
    readings++
  }
}
for(const [lo,hi] of ranges)assert(hi-lo>.21&&hi-lo<1.66)
const droplets=parts('drip35')
assert.equal(droplets.length,3)
const bead=droplets[0],q=point(bead,0),e=point(bead,1)
close(q.x,bleed.x);close(q.z,bleed.z)
close(q.y+bleed.radius,bleed.lip);close(e.y-bleed.radius,bleed.impact)
const rib=s.parts.find(p=>{
  const m=p.matrix.elements
  return p.kind==='box'&&Math.abs(m[12]-e.x)<1e-6&&Math.abs(m[14]-4.016)<1e-6&&Math.abs(m[0]-.015)<1e-6&&m[13]>-.01
})
assert(rib)
close(rib.matrix.elements[13]+.5*rib.matrix.elements[5],bleed.impact)
assert(Math.abs(e.z-4.016)+bleed.radius<.1235)
// Pierce all horizontal surfaces, including both translucent deposits.
// Rays in a slot should meet a recessed trap or its strainer, never a
// floating stain. A vertical ray beside each cut must still see the slab.
const slabs=s.parts.filter(p=>p.geometry?.userData.flatReceiver)
assert.equal(slabs.length,3)
assert(slabs.every(p=>p.geometry.userData.lightFace===2))
assert.deepEqual(pits.pipe,[[12.564,-3.316,0],[13.177,4.016,0]])
assert.deepEqual(pits.bay,[[-4.586,4.656,0]])
assert.deepEqual(pits.ramp,[[1.274,9.347,Math.PI/2],[20.268,9.32,Math.PI/2]])
const test=new T.Raycaster(),cube=new T.BoxGeometry(),mat=new T.MeshBasicMaterial({side:T.DoubleSide})
let surveyed=0,wheels=0
for(const [room,holes] of Object.entries(pits))for(const [x,z,yaw] of holes){
  const co=Math.cos(yaw),si=Math.sin(yaw),rise=room==='pipe'?.0092:.0051
  const pit=s.parts.flatMap(p=>{
    const m=p.matrix.elements
    if(!slabs.includes(p)&&(Math.abs(m[12]-x)>1||Math.abs(m[14]-z)>1||m[13]>.04||p.moving>=0)&&
      !p.mat.mark?.key.startsWith('B1:tyre:'))return []
    const g=p.geometry??(p.kind==='box'?cube:p.kind==='cyl'?new T.CylinderGeometry(.5,.5,1,p.seg):null)
    if(!g)return []
    const mesh=new T.Mesh(g,mat)
    mesh.matrixWorld.copy(p.original??p.matrix)
    mesh.userData.p=p
    return [mesh]
  })
  const ray=(dx,dz)=>{
    test.set(new T.Vector3(x+dx*co+dz*si,.03,z+dz*co-dx*si),new T.Vector3(0,-1,0))
    const hits=test.intersectObjects(pit,false)
    surveyed++
    return hits[0]
  }
  for(let j=-11;j<=11;j++)for(const dz of [-.097,-.073,-.032,.019,.078,.1]){
    const hit=ray(j*.033,dz)
    assert(hit.point.y>=rise-.00002&&hit.point.y<rise+.0009)
    wheels++
    if(j<11)for(const w of [.011,.014,.017,.021]){
      const slat=ray(j*.033+w,dz)
      assert(slat&&slat.point.y<-.07&&slat.point.y>=-.14401,'Slot blocked '+[x,j,w,dz,slat?.point.y])
    }
  }
  for(const a of [-1,1])for(let k=-50;k<=50;k++){
    for(const [dx,dz] of [[.462*a,.002*k],[.0073*k,.201*a]]){
      const top=ray(dx,dz)
      assert(top.point.y>=-1e-6&&top.point.y<.0031,'Crack beside grating '+[room,x,z,dx,dz,top?.point.y,top?.object.userData.p.mat.mark?.key])
    }
  }
}
console.log(surveyed,'cover rays,',wheels,'bearing surfaces')
// The glass and light use the same pivot and point at the indicated
// valve. A ray should start immediately outside the actual front face.
const lamps=s.lights.filter(l=>l.id==='service-opal')
assert.equal(lamps.length,2)
for(const lamp of lamps){
  assert.equal(lamp.circuit,7)
  const n=new T.Vector3(...lamp.normal),p=new T.Vector3(lamp.x,lamp.y,lamp.z)
  const goal=lamp.z<0?new T.Vector3(12.564,1.913,-3.74):new T.Vector3(13.177,.968,4.016)
  const found=s.parts.filter(q=>{
    if(q.mat.mat!=='lamp'||q.mat.circuit!==7)return false
    return new T.Vector3(0,0,.5).applyMatrix4(q.matrix).distanceTo(p)<.0011
  })
  assert.equal(found.length,1)
  const glass=found[0].matrix
  close(new T.Vector3().setFromMatrixColumn(glass,0).length(),lamp.w)
  close(new T.Vector3().setFromMatrixColumn(glass,1).length(),lamp.d)
  close(n.dot(new T.Vector3(0,0,1).transformDirection(glass)),1)
  assert(n.dot(goal.sub(p).normalize())>.99999)
  assert(p.y>.0&&p.y-.5*lamp.d>2.32)
}
let sounds=0,falls=0
const events=[],audio=fixtures((cue,at)=>{if(cue==='drop')events.push(at)})
const p=f.pose({x:13.25,y:0,z:3,yaw:Math.PI,pitch:0})
const state={floor,room:'pipe',motion:m,flags:{power:1},dt:1/300}
const tick=t=>audio.update({...state,clock:t},p)
const impact=f.world(bleed.x,bleed.impact,bleed.z)
let last=0
for(let i=0;i<300*112;i++){
  const t=i/300
  pressure(m,t)
  tick(t)
  const pos=point(bead,m.drip35)
  if(events.length){
    assert.equal(events.length,1)
    const hit=events.pop()
    assert.deepEqual(hit,impact)
    assert.equal(m.drip35,0)
    assert(last>.965,'Audio onset must follow impact')
    sounds++
  }
  if(m.drip35>0){
    falls++
    if(last>0)close((Math.sqrt(q.y-pos.y)-Math.sqrt(last*(q.y-e.y)))*300,Math.sqrt(9.81/2),1e-5)
  }
  assert.equal(sounds,hits(t))
  last=m.drip35
}
tick(2);tick(3604);tick(3604)
assert.equal(events.length,0,'Replay of unloaded valve')
console.log({readings,sounds,falls,ranges})
const poses={
  dial32:[11.985,1.58,-2.944,11.802,2.069,-3.726,0,{power:1},3.07],
  gland32:[12.332,1.58,-2.886,12.563,1.701,-3.817,0,{power:1},1.7],
  line35:[13.625,1.58,2.636,13.234,.468,4.242,0,{power:1}],
  purge35:[13.049,.93,3.342,13.218,.243,4.082,0,{power:1},2.4],
  outlet35:[13.554,.93,3.513,13.243,.154,4.098,0,{power:1},3.62],
  dial35:[13.893,.93,3.683,13.939,1.109,4.425,0,{power:1},2.85],
  dry35:[13.893,.93,3.683,13.939,1.109,4.425,0,{},2.85],
  toe35:[12.949,.93,3.596,13.238,.055,4.011,0,{power:1}],
  seat31:[4.686,1.58,-2.826,4.613,1.862,-4,0,{power:1},2.144]
}
const rig=await physics()
let blocks=0,below=0
try{
  rig.add(floor,s)
  rig.sync(m)
  for(const [name,v] of Object.entries(poses)){
    const pose=f.pose({x:v[0],y:0,z:v[2],yaw:0,pitch:0})
    assert(rig.canStand(pose)&&rig.support(pose.x,pose.y,pose.z),'Tripod '+name)
  }
  for(const b of s.solids.filter(b=>b.id==='pipe:valve'))for(const dx of [-.233,0,.237])for(const low of [false,true]){
    const d=Math.sign(b.z),z=b.z-d*b.d*.5
    const pose=f.pose({x:b.x+dx,y:0,z:z-d*.984,yaw:0,pitch:0})
    assert(rig.canStand(pose))
    const end=f.pose({x:b.x+dx,y:0,z:z+d*.11,yaw:0,pitch:0})
    for(let i=0;i<43;i++)rig.move(pose,(end.x-pose.x)*.27,(end.z-pose.z)*.27,low)
    const gap=d*(z-f.pose(pose,true).z)
    if(low&&b.y-b.h*.5>1.12){
      // One can crouch beneath the high wheel. Releasing crouch inside
      // the hardware must not make the player's head intersect it.
      assert(gap<-.102&&!rig.canStand(pose))
      rig.move(pose,0,0,false)
      assert(rig.crouched)
      const retreat=f.pose({x:b.x+dx,y:0,z:z-d*.984,yaw:0,pitch:0})
      for(let i=0;i<43;i++)rig.move(pose,(retreat.x-pose.x)*.27,(retreat.z-pose.z)*.27,false)
      assert(rig.canStand(pose)&&!rig.crouched)
      below++
    }else{
      assert(gap>.29&&gap<.335,'Valve clearance '+JSON.stringify({gap,b,dx,low}))
      blocks++
    }
  }
}finally{rig.dispose()}
assert.equal(blocks,27);assert.equal(below,9)
console.log('B−2 ·',below,'safe crouch/stand returns,',blocks,'blocked valve approaches,',Object.keys(poses).length,'tripods')
if(!flag('images')&&!flag('play')&&!flag('loss'))process.exit()
const out='checks/v7/'+(arg('out')||'pressure'+(low?'-low':'')+(win?'-win':''))
assert(/^checks\/v7\/[a-zA-Z0-9-]+$/.test(out))
mkdirSync(out,{recursive:true})
const browser=await launch()
const report={surveyed,readings,sounds,falls,ranges,blocks,below,views:{}}
try{
  const page=await browser.newPage({offline:true,viewport:{width:1152,height:864}})
  const failures=errors(page)
  if(win)await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=> 'Win32'}))
  await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA,null,{timeout:27000})
  await page.evaluate(installMeter)
  if(flag('images'))for(const [name,q] of Object.entries(poses)){
    const take=await page.evaluate(async ({floor,q})=>{
      const a=window.poolQA
      await a.place(floor,q.slice(0,6),q[7],5.64-84/60,q[1])
      if(q[8])await a.step(84,{crouch:q[1]<1.1,zoom:q[8]})
      const {local:pose,time,y,room,programs,gpu,motion}=a.draw('clean')
      return {pose,time,y,room,programs,calls:gpu.calls,triangles:gpu.triangles,motion}
    },{floor,q})
    assert.equal(take.room,'pipe')
    if(name==='outlet35')assert(take.motion.drip35>.25&&take.motion.drip35<.55)
    for(const mode of ['clean','dv','clay']){
      const {png,meter,time}=await page.evaluate(mode=>{
        const s=poolQA.draw(mode)
        return {time:s.time,png:mode==='dv'?null:poolQA.image(),meter:mode==='dv'?null:inspectLight()}
      },mode)
      close(time,take.time)
      if(meter){assert(meter.hot===0&&meter.peak<8&&meter.peak>.002,name);take[mode]=meter}
      writeFileSync(out+'/'+name+'-'+mode+'.png',png?Buffer.from(png.split(',')[1],'base64'):await page.screenshot())
    }
    report.views[name]={q,...take}
    console.log(name,take.calls,take.triangles,take.clean.peak)
  }
  if(flag('play')){
    const turns=await page.evaluate(async()=>{
      const a=poolQA
      await a.place('B−2',[-7.9,1.58,-10.52,-7.9,1.55,-11.67],{},4)
      await a.step(2,{},true)
      const states=[]
      for(let j=0;j<312;j++){
        const s=await a.step(1,{use:j<70},true)
        states.push([s.time,s.motion.power,s.motion.fireGauge,s.motion.returnGauge,s.motion.drip35,s.lost])
      }
      return states
    })
    assert.equal(turns.at(-1)[1],1)
    assert.equal(turns[0][1],0)
    for(const [t,p,a,b,d,lost] of turns){
      m.power=p;pressure(m,t)
      assert(!lost);close(m.drip35,d);close(m.fireGauge,a);close(m.returnGauge,b)
    }
    report.frames=turns.length
    console.log('312 frames · circuit, opening shutter, both gauges and bleed')
  }
  if(flag('loss')){
    report.loss=await page.evaluate(async q=>{
      const api=window.poolQA,canvas=document.querySelector('#screen')
      const gl=canvas.getContext('webgl2'),extension=gl.getExtension('WEBGL_lose_context')
      if(!extension)throw Error('Context-loss extension missing')
      await api.place('B−2',q.slice(0,6),q[7],5.64,q[1])
      await api.wait()
      const before=api.draw('clean'),frame=api.image(),start=performance.now()
      canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>extension.restoreContext(),150),{once:true})
      extension.loseContext()
      while(gl.isContextLost()||api.state().lost||api.state().recoveries===before.recoveries){
        if(performance.now()-start>22000)throw Error('Failed to restore the valve room')
        await new Promise(requestAnimationFrame)
      }
      const after=api.draw('clean')
      return {same:frame===api.image(),room:after.room,ms:Math.round(performance.now()-start),
        power:after.flags.power,fall:after.motion.drip35-before.motion.drip35,gl:gl.getError()}
    },poses.line35)
    console.log('V-35 loss',report.loss)
    assert.equal(report.loss.room,'pipe')
    assert(report.loss.same&&report.loss.power&&report.loss.fall===0&&!report.loss.gl)
  }
  assert.deepEqual(failures,[])
  writeFileSync(out+'/report.json',JSON.stringify(report,null,2))
}finally{await browser.close()}
