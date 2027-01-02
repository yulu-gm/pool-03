// L0 filing room, two-way light switch, one-way night dispatch.
// Run with --images for identical DV, material and neutral captures.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {launch,local,errors} from '../browser.mjs'
import {modules} from '../import.mjs'
import {groups} from '../cameras.mjs'
import {installMeter} from './linear.mjs'
import {installDispatchWalk} from './dispatch-walk.mjs'
const args=process.argv.slice(2),low=args.includes('--low'),win=args.includes('--win')
const label=args.find(x=>x.startsWith('--out='))?.slice(6)||('filing'+(low?'-low':win?'-win':''))
assert(/^[\w-]+$/.test(label))
const dir='checks/v7/'+label
mkdirSync(dir,{recursive:true})
const night={night:1,shadow:2},open={copy:1}
const cams={
  archive:groups.L0.archive,spill:groups.L0.spill,backdoor:groups.L0.backdoor,
  indexBay:[-23.128,1.576,-11.019,-24.651,1.214,-12.427],
  rowEnd:[-23.389,1.58,-9.558,-24.945,1.28,-11.726],
  fileFace:[-23.402,1.593,-13.08,-24.662,1.51,-12.975],
  toe:[-23.841,.943,-10.045,-24.93,.167,-10.906],
  crossing:[-26.706,.924,-11.94,-25.2,.186,-9.134],
  passage:[-20.97,1.555,-14.823,-22.029,1.47,-5.098],
  backing:[-24.064,1.601,-9.529,-19.014,1.024,-7.764],
  switchWet:[-20.03,1.61,-6.88,-19.06,1.28,-6.88],
  switchOpen:[-21.013,1.472,-8.64,-18.182,1.316,-9.087,0,open],
  pressure:[-21.48,.953,-9.145,-21.797,.263,-7.48],
  fileA:[-26.52,1.573,-8.86,-28.23,1.29,-6.695],
  southFiles:[-20.737,1.555,-7.81,-21.591,1.337,-6.661],
  outlet:[-27.03,1.619,-9.627,-19.767,1.326,-9.551,0,open],
  westWall:[-28.37,1.58,-10.45,-30.467,.85,-9.122],
  reverseExit:[-24.823,1.593,-9.92,-21.379,1.408,-14.769],
  nightApproach:[14,1.581,-4.39,13.947,1.347,-9.107,0,night],
  jam:[14.59,1.512,-8.07,14.139,1.011,-9.14,0,night],
  delivery:[13.087,.95,-8.17,13.788,.088,-9.045,0,night],
  shelf:[15.953,1.624,-8.119,15.219,1.496,-9.126,0,night],
  sorting:[12.878,1.601,-6.984,10.577,1.437,-4.517,0,night],
  sortingNote:[10.675,1.526,-5.754,10.871,1.06,-4.878,0,night],
  sortingLeft:[8.446,1.581,-5.982,7.668,1.36,-4.811,0,night],
  hampers:[15.663,1.563,-8.077,17.609,.804,-5.718,0,night],
  routeBag:[17.16,1.57,-7.994,17.739,.872,-6.556,0,night],
  returnCart:[15.828,.938,-5.972,16.976,.192,-5.514,0,night],
  panic:[12.58,1.631,-6.502,5.913,1.265,-6.885,0,night],
  forward:[6.932,1.637,-6.881,14.267,1.413,-7.112,0,night],
  ghostLook:[14,1.58,-2.96,13.97,1.544,-9.1,0,{l0Seen:1,shadow:1,l0Window:8}],
}
const {physics,frame,measure,build,archive,ghost,craft,occupation,jointShape,jointVisible,jointMatrix,officeMotion}=await modules(`
  export {physics} from './src/v7/shared/physics'
  export {frame} from './src/v7/shared/world'
  export {measure,jointShape,jointMatrix,jointVisible} from './src/v7/shared/survey'
  export {officeMotion} from './src/v7/main/office-state'
  export {build} from './src/v7/main/office'
  export {ghost,archive} from './src/v7/main/craft/records'
  export {craft} from './src/v7/main/craft'
  export {occupation} from './src/v7/main/craft/occupation'
`)
const f=frame('L0'),m=measure(build),rig=await physics(),faults=[]
const summary={}
function report(name,s){
  const marks=new Map(),pixels=new Map()
  for(const p of s.parts){
    const art=p.mat.mark
    if(art){marks.set(art.key,art.w*art.h);if(art.key.startsWith('filing:'))pixels.set(art.key,art.w*art.h)}
  }
  const sum=m=>[...m.values()].reduce((p,c)=>p+c,0)
  const table={parts:s.parts.length,blocks:s.solids.length,marks:marks.size,totalPixels:sum(marks),addedPixels:sum(pixels)}
  summary[name]=table
  console.log(name,JSON.stringify(table))
}
report('archive',measure(archive));report('ghost',measure(ghost));report('objects',measure(b=>{craft(b);occupation(b)}))
// Registration is in metres. V7H puts the bodies of these two rooms
// 43 m west of the layer origins. No sign flip on L0.
assert.deepEqual(f.world(-24.9,0,-9.6),[-67.9,0,-9.6])
assert.deepEqual(f.world(12.6,0,-6.9),[-30.4,0,-6.9])
const archiveParts=measure(archive),nightParts=measure(ghost)
const close=(a,b)=>assert(Math.abs(a-b)<.0001,a+' vs '+b)
let n=0
for(let i=0;i<3;i++)for(const d of [-1,1]){
  if(d===-1&&i===2)continue
  const block=archiveParts.solids[n++]
  assert.equal(block.id,'files')
  close(block.x,-28.18+3.19*i+.021);close(block.z,-9.6+3.12*d)
  close(block.w,3.65);close(block.h,1.88);close(block.d,.719);close(block.yaw,Math.PI/2)
}
assert.equal(n,5)
assert.equal(archiveParts.solids.length,5)
for(const opening of [0,.499,.5,1]){
  const active=nightParts.solids.map(q=>jointShape(q,nightParts.joints,{dispatch:opening})).filter(Boolean)
  const door=opening>=.5
  assert.equal(active.filter(q=>q.id==='dispatch-door').length,+door)
  assert.equal(active.filter(q=>q.id==='dispatch-jamb').length,2*door)
  assert.equal(active.filter(q=>q.id==='files').length,9-door)
  assert.equal(active.filter(q=>q.id==='parcel-cart').length,2)
  for(let i=0;i<9;i++){
    const box=active.find(q=>Math.abs(q.x-6.73-i*1.444)<.0001)
    assert(box)
    if(i===5&&door){
      close(box.z,-9.107);close(box.w,1.164);close(box.d,.102)
      close(box.y,1.18);close(box.h,2.36)
    }else{close(box.z,-9.559);close(box.w,1.401);close(box.d,.898)}
  }
}
const soaked=archiveParts.parts.filter(p=>p.mat.mark?.key==='filing:soaked')
assert(soaked.length>=2)
for(const p of soaked){
  const box=p.geometry.boundingBox.clone().applyMatrix4(p.original)
  assert(box.min.y>0&&box.min.y<.004&&box.max.y>.014&&box.max.y<.045)
}
const sole=nightParts.parts.find(p=>p.kind==='mesh'&&p.mat.mat==='brass')
assert(sole)
const bounds=sole.geometry.boundingBox.clone().applyMatrix4(sole.original)
close(bounds.min.y,0);close(bounds.max.y,.018)
assert(bounds.max.z< -8.75)
const mask=nightParts.parts.find(p=>p.mat.mark?.key==='filing:undercut')
assert(mask&&mask.moving>=0&&nightParts.joints[mask.moving].show)
const barParts=nightParts.parts.filter(p=>nightParts.joints[p.moving]?.key==='dispatchPull')
const rail=barParts.find(p=>p.mat.mat==='brass')
const rub=barParts.find(p=>p.mat.mark)
const bolt=barParts.find(p=>p.kind==='box'&&p.mat.mat==='steel'&&p.matrix.elements[13]>2.3)
assert(rail&&rub&&bolt&&rub.moving===rail.moving&&bolt.moving!==rail.moving)
let detents=0
for(const lit of [0,1])for(let i=0;i<=120;i++){
  const motion={}
  officeMotion(motion,{action:'dispatch',progress:i/120},{night:lit})
  const k=motion.dispatchPull
  for(const p of barParts)assert.equal(jointVisible(nightParts.joints[p.moving],k),!!lit)
  if(lit){
    const m=part=>jointMatrix(nightParts.joints[part.moving],k,part.matrix.clone()).multiply(part.matrix).elements
    const depth=m(rail)[14]+.042
    close(m(rub)[14],depth+.001)
    assert(depth>=-9.002001&&depth<=-8.973999)
    assert(m(bolt)[13]>=2.29399&&m(bolt)[13]<=2.32001)
    if(i===0||i===120){
      close(depth,i?-9.002:-8.974)
      close(m(bolt)[13],i?2.294:2.32)
    }
  }else assert.equal(k,0)
  detents++
}
summary.detents=detents
const data=summary.objects
assert(data.addedPixels<90000&&data.totalPixels<4e6)
try{
  rig.add('L0',m)
  for(const [name,q]of Object.entries(cams)){
    rig.sync({copywet:q[7]?.copy||0,dispatch:q[7]?.night||0,ghosthall:+(q[7]?.shadow===1)})
    const [x,y,z]=f.world(q[0],0,q[2])
    if(!rig.support(x,y,z)||!rig.canStand({x,y,z,yaw:0,pitch:0}))faults.push(name)
  }
  // The posted end cards and bowed paper must leave a normal turn in all
  // six aisles. Drive the same standing and crouched capsules into front,
  // back and both ends of every cabinet. Repeat with the night detent.
  let probes=0
  for(const crouched of [false,true])for(const dispatch of [0,1]){
    rig.sync({dispatch,ghosthall:+!dispatch})
    function push(x,z,dx,dz,expect){
      let [X,Y,Z]=f.world(x,0,z)
      const pose={x:X,y:Y,z:Z,yaw:0,pitch:0}
      assert(rig.canStand(pose),'Start inside a bank at '+[x,z])
      rig.move(pose,dx,dz,crouched)
      const [u,,v]=f.local(pose.x,pose.y,pose.z)
      const got=dx?u:v
      assert(Math.abs(got-expect)<.008,'Blocked at '+got+' instead of '+expect)
      probes++
    }
    for(const q of archiveParts.solids){
      for(const s of [-1,1]){
        for(let k=-5;k<=5;k++)push(q.x+s*1.024,q.z+.321*k,-s*1.6,0,q.x+s*(q.d/2+.31))
        for(const d of [-.244,0,.244])push(q.x+d,q.z+s*2.34,0,-s,q.z+s*(q.w/2+.31))
      }
    }
    for(let i=0;i<9;i++)for(const d of [-.43,0,.43]){
      const lip=dispatch&&i===5?-9.056:-9.11
      push(6.73+1.444*i+d,-8.149,0,-1.2,lip+.31)
    }
  }
  summary.probes=probes
  console.log(probes,'standing and crouched contacts passed')
}finally{rig.dispose()}
assert.deepEqual(faults,[],'Invalid viewpoint '+faults)
console.log(Object.keys(cams).length,'standing positions passed')
if(args.includes('--poses'))process.exit(0)
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:1152,height:864},offline:true,reducedMotion:'no-preference'})
  const issues=errors(page)
  if(win)await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=>'Win32'}))
  await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA&&document.body.dataset.ready==='1',null,{timeout:35000})
  await page.evaluate(installMeter)
  const checks=[]
  for(const [name,q]of Object.entries(cams)){
    if(args.some(a=>!a.startsWith('--'))&&!args.includes(name))continue
    await page.evaluate(async q=>{
      await poolQA.place('L0',q.slice(0,6),q[7]||{},5,q[1])
      await poolQA.wait()
    },q)
    for(const mode of !args.includes('--images')||args.includes('--one')?['clean']:['clean','dv','clay']){
      const {state,light,png}=await page.evaluate(([mode,img])=>{
        const state=poolQA.draw(mode)
        return {state,light:mode==='clean'?inspectLight():null,png:img&&mode!=='dv'?poolQA.image():null}
      },[mode,args.includes('--images')])
      if(mode==='clean'){
        const s=state
        const drift=Math.hypot(s.local.x-q[0],s.local.z-q[2])
        console.log(name,s.room,'d'+drift.toFixed(3),s.gpu.triangles,s.gpu.calls,'peak'+light.peak,s.prompt||'')
        assert(light.dark<.96&&light.ev>0&&light.peak<8&&light.hot===0,name+' luminance')
        checks.push({name,q,room:s.room,position:s.local,drift,prompt:s.prompt,light,gpu:s.gpu,samples:s.samples})
      }
      if(!args.includes('--images'))continue
      const path=dir+'/'+name+'-'+mode+'.png'
      if(png)writeFileSync(path,Buffer.from(png.split(',')[1],'base64'))
      else await page.screenshot({path})
    }
  }
  if(args.includes('--play')){
    const closeUp=[]
    await page.evaluate(async q=>{
      await poolQA.place('L0',q.slice(0,6),q[7],5,q[1])
      await poolQA.step(2)
      window.underLoad=null
    },cams.jam)
    for(const [name,t,down] of [['railRest',2,false],['railHalf',16,true],['railDown',17,true],['railReturn',4,false],['railReleased',10,false],['railReload',1,false]]){
      const s=await page.evaluate(async([name,t,down])=>{
        if(name==='railReload')await poolQA.load(window.underLoad)
        const s=await poolQA.step(t,{use:down})
        if(name==='railDown')window.underLoad=poolQA.save()
        return s
      },[name,t,down])
      assert.equal(s.clip.action,'dispatch',name+' '+s.prompt)
      assert(s.flags.night&&s.floor==='L0'&&s.motion.dispatch&&s.motion.dispatchPull>=.5)
      closeUp.push({name,k:s.motion.dispatchPull,progress:s.progress,at:s.local})
      if(args.includes('--images')){
        for(const mode of ['clean','dv','clay']){
          const png=await page.evaluate(mode=>{poolQA.draw(mode);return mode!=='dv'?poolQA.image():null},mode)
          const path=dir+'/'+name+'-'+mode+'.png'
          if(png)writeFileSync(path,Buffer.from(png.split(',')[1],'base64'))
          else await page.screenshot({path})
        }
      }
    }
    const [lo,half,full,rebound,end,reload]=closeUp
    assert(lo.k===.5&&half.k>.5&&half.k<1&&full.k===1&&full.progress<1)
    assert(rebound.k>.5&&rebound.k<1&&!rebound.progress)
    assert(end.k===.5&&reload.k===.5&&!reload.progress)
    console.log('Rail return',closeUp.map(q=>q.k.toFixed(3)).join(' / '))
    summary.closeUp=closeUp
    // Each route uses real 60 Hz input. Camera placement is only used to
    // reset at the start of an independent path or before a saved branch.
    await page.evaluate(installDispatchWalk)
    summary.game=await page.evaluate(async({cams})=>{
      const qa=poolQA,{abs,hypot,atan2,min}=Math
      let s=qa.state(),walk=0,ticks=0,frames=0
      const routes=[]
      const check=(condition,id)=>{if(!condition)throw Error(id+' in '+s.room+' '+JSON.stringify(s.local)+' '+s.prompt)}
      const snap=()=>{qa.renderFrame();frames++}
      async function place(q){
        s=await qa.place('L0',q.slice(0,6),q[7]||{},5,q[1])
        await qa.wait()
        await tick(2)
      }
      async function tick(n=1,k={}){
        s=await qa.step(n,k)
        ticks+=n
        if(s.tag)await qa.wait()
        check(s.clip?.stage!=='caught','Caught')
      }
      async function follow(...points){
        for(const [x,z] of points){
          let steps=0
          for(;steps<520;steps++){
            const a=s.local,dx=a.x-x,dz=a.z-z,d=hypot(dx,dz)
            if(d<.041)break
            await tick(1,{dx:a.yaw-atan2(dx,dz),dy:a.pitch,forward:min(1,d*2.1),sprint:true})
            walk+=hypot(a.x-s.local.x,a.z-s.local.z)
            if(steps%19===0)snap()
          }
          check(steps<520,'Blocked before '+[x,z])
        }
        await tick(12)
        routes.push({room:s.room,x:s.local.x,z:s.local.z})
        snap()
      }
      async function aim(x,y,z){
        const a=s.local
        await tick(1,{dx:a.yaw-atan2(a.x-x,a.z-z),dy:a.pitch-atan2(y-a.y-s.y,hypot(a.x-x,a.z-z))})
        await tick(2);snap()
      }
      await place([-20.2,1.58,-9.6,-18.2,1.29,-9.6])
      await tick(116,{forward:1,sprint:true})
      check(!s.flags.copy&&abs(s.local.x+18.3155)<.017,'Passed shut rack')
      await place(cams.switchWet)
      check(s.clip.action==='cabinet','Missing reverse switch')
      await tick(32,{use:true});check(!s.flags.copy&&s.progress>.5,'Premature trip')
      await tick(3);check(!s.motion.copywet&&!s.progress,'Stayed tripped')
      await tick(47,{use:true});await tick(84)
      check(s.flags.copy&&s.motion.copywet===1,'Rack did not release')
      await follow([-20.19,-9.6],[-16.51,-9.61]);check(s.room==='copy','Missing exit')
      await follow([-20.27,-9.62],[-20.27,-5.33],[-20.69,-4.104],[-23.398,-4.104],[-23.398,-14.991],[-26.53,-14.991],
        [-26.53,-4.136],[-29.72,-4.136],[-29.72,-14.998],[-29.72,-9.661],[-21.298,-9.661],[-21.298,-14.823])
      check(s.room==='wet','B landing')
      await follow([-21.316,-9.631],[-16.58,-9.631]);check(s.room==='copy','Return')
      await place(cams.ghostLook)
      check(!s.flags.night&&!s.motion.dispatch&&!s.motion.dispatchPull,'Premature night shift')
      await follow([13.99,-6.892],[13.95,-7.991]);await tick(12)
      check(s.flags.night&&s.motion.dispatch===1&&s.motion.dispatchPull===.5&&!s.clip.gap,'Night swap')
      await aim(13.95,1.06,-9.03)
      check(s.clip.action==='dispatch','Missing exit rail')
      await tick(22,{use:true});check(s.progress>.42&&s.room==='ghost'&&!s.flags.l0Hatch&&s.motion.dispatchSwing===0,'Short hold opened early')
      await tick(3);check(!s.progress,'Incomplete hold')
      const branch=qa.save()
      await tick(44,{use:true});await tick(2);snap()
      walk+=await window.walkDispatch(tick,()=>s,true);snap()
      check(s.floor==='M−1'&&s.room==='sorting'&&s.flags.night,'Dispatch')
      routes.push({room:s.room,x:s.local.x,z:s.local.z})
      await qa.load(branch);await tick(3)
      check(s.motion.dispatch===1&&s.motion.dispatchSwing===0&&s.room==='ghost'&&s.flags.night&&!s.flags.l0Hatch&&!s.flags.l0Posted,'Door on reload')
      await follow([13.96,-6.86],[15.88,-6.99],[16.13,-7.96],[18.42,-7.96],[16.18,-7.96],[15.71,-6.84],[10.718,-6.361],[6.926,-6.894])
      await aim(5.84,1.03,-6.9)
      check(s.clip.action==='escape','Push bar not available')
      await tick(1,{use:true});await tick(62)
      await follow([4.61,-6.9]);check(s.room==='cloth','One-way exit')
      return {walk,ticks,frames,routes}
    },{cams})
    console.log('Real input',summary.game.walk.toFixed(2)+' m',summary.game.ticks+' ticks',summary.game.frames+' draws',summary.game.routes.map(q=>q.room).join(' > '))
  }
  assert.deepEqual(issues,[])
  writeFileSync(dir+'/measure.json',JSON.stringify({summary,checks},null,2))
}finally{await browser.close()}
