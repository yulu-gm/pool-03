// node tools/v7/main/breakroom-test.mjs --play --profile
// Add --win for simulated platform selection, --low for the low setting.
// --images with no actions saves all views. Supply pose names for a subset.
// --poses validates all tripods from source without starting the browser.
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {launch,local,errors} from '../browser.mjs'
import {modules} from '../import.mjs'
import {groups} from '../cameras.mjs'
import {installMeter} from './linear.mjs'
const {tea,typing,tape,switchBack,sink,circuit}=groups.L0
const cams={
  tea,sink,typing,tape,switchBack,circuit,
  rightBowl:[27.312,1.584,7.783,26.893,1.019,6.832],
  water:[26.984,1.58,7.698,26.827,1.123,6.735],
  faucets:[26.873,1.133,7.715,26.68,1.189,6.68],
  hinges:[26.697,.929,7.791,26.37,.864,7.251],
  coffee:[25.273,1.56,7.734,25.16,1.21,6.804],
  cupboard:[24.978,1.61,7.866,26.58,1.641,6.587],
  drying:[28.517,1.427,7.798,28.112,1.138,6.826],
  rack:[27.766,1.451,7.844,28.229,1.113,6.848],
  bag:[28.927,1.451,10.544,28.337,.889,9.843],
  flask:[29.19,1.308,10.281,28.419,.864,9.73],
  canister:[29.594,1.564,7.851,29.145,1.154,6.842],
  taps:[22.122,.94,13.521,21.854,.841,14.524],
  cooler:[22.113,1.588,12.652,21.785,1.061,14.447],
  bottle:[21.785,1.625,13.783,21.837,1.411,14.489],
  counter:[24.873,1.633,7.886,27.593,1.146,6.872],
  fromDoor:[22.104,1.562,6.527,23.007,1.217,14.512],
  wall:[23.885,1.58,13.874,29.438,1.219,12.513],
  entrance:[19.034,1.555,12.81,23.11,1.391,12.281],
  eastSeat:[29.486,1.583,9.774,28.212,.932,9.486],
  nearTray:[29.377,1.412,9.53,28.257,.88,9.546],
  lunch:[28.923,1.582,10.46,28.23,.818,9.553],
  plates:[25.864,1.57,12.267,27.156,.736,9.94],
  booth:[24.845,1.531,12.194,26.836,.66,14.918],
  cushions:[26.345,.928,13.891,26.385,.517,14.71],
  chair:[25.085,.928,10.78,25.961,.479,10.533],
  return:[19.231,1.58,12.857,14.486,1.272,10.16],
  typer:[17.337,1.611,9.549,14.849,1.03,8.457],
  stack:[15.046,1.565,9.437,14.427,1.036,8.422],
  ribbon:[16.631,1.562,9.29,15.953,.912,8.526],
  bay:[9.147,1.588,9.301,8.393,.932,8.519],
  rear:[12.25,1.585,7.087,14.911,1.301,7.982],
  atDoor:[10.58,1.579,6.74,13.216,1.321,9.014],
  dark:[10.58,1.579,6.74,13.216,1.321,9.014,{shadow:3,l0Seen:1,l0Chase:1}],
  board:[16.57,1.58,13.801,18.988,1.452,15.48],
  south:[10.737,1.55,14.471,15.809,1.401,14.673],
  pinboard:[14.537,1.584,9.982,14.926,1.057,8.38],
  payClock:[29.846,1.59,11.394,30.68,1.453,11.42],
  slots:[30.132,1.589,11.477,30.74,1.512,11.017],
  nightLetter:[16.813,1.472,9.357,15.927,1.028,8.385],
  stand:[15.128,1.477,9.415,15.559,1.062,8.372],
  machine:[13.318,1.534,9.326,12.542,1.019,8.461],
  dispatchShelf:[18.074,1.417,14.361,17.403,1.412,15.424],
  sorter:[17.39,1.485,14.845,17.526,1.476,15.389],
  inbox:[14.639,1.58,10.265,14.557,1.091,8.477],
  carrier:[9.65,1.49,9.034,8.662,1.082,8.41],
  clock:[17.862,1.58,10.647,20.56,1.36,13.713],
}
const args=process.argv.slice(2),low=args.includes('--low'),win=args.includes('--win')
const label=args.find(v=>v.startsWith('--out='))?.slice(6)||('breakroom'+(low?'-low':win?'-win':''))
const target=args.find(v=>v.startsWith('--target='))?.slice(9)||'POOL-03-V7'
for(const id of [label,target])assert(/^[\w-]+$/.test(id))
const names=args.filter(s=>!s.startsWith('--')),action=args.includes('--play')||args.includes('--profile')
for(const name of names)assert(Object.hasOwn(cams,name),'Unknown view '+name)
const dir='checks/v7/'+label
mkdirSync(dir,{recursive:true})
const {physics,frame,measure,build,hides,office}=await modules(`
  export {physics} from './src/v7/shared/physics'
  export {frame,hides} from './src/v7/shared/world'
  export {office} from './whitebox/v7h/office.js'
  export {measure} from './src/v7/shared/survey'
  export {build} from './src/v7/main/office'
`)
const m=measure(build),world=frame('L0'),rig=await physics(),blocked=[]
rig.add('L0',m)
try{
  for(const [name,q]of Object.entries(cams)){
    rig.sync({fuse:1,copywet:0})
    const [x,y,z]=world.world(q[0],0,q[2])
    if(!rig.support(x,y,z)||!rig.canStand({x,y,z,yaw:0,pitch:0}))blocked.push(name)
  }
}finally{rig.dispose()}
assert.deepEqual(blocked,[],'Invalid viewpoint '+blocked)
console.log(Object.keys(cams).length,'standing poses validated')
if(args.includes('--poses'))process.exit(0)
const browser=await launch(),checks=[]
try{
  const page=await browser.newPage({offline:true,viewport:{width:1152,height:864}})
  const faults=errors(page)
  if(args.includes('--profile'))await page.addInitScript(()=>{
    const p=WebGL2RenderingContext.prototype
    window.passCounts={linkProgram:0,createFramebuffer:0}
    for(const key in passCounts){
      const original=p[key]
      p[key]=function(...args){passCounts[key]++;return original.apply(this,args)}
    }
  })
  if(win)await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=>'Win32'}))
  await page.goto(local('dist/'+target+'.html')+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA)
  await page.evaluate(installMeter)
  const place=(q,flags=q[7]||q[6]||{})=>page.evaluate(async({q,flags})=>{
    const a=poolQA
    await a.place('L0',q.slice(0,6),flags,5,q[1])
    await a.wait()
    return a.draw('clean')
  },{q,flags})
  for(const [name,q]of Object.entries(cams)){
    if((names.length||action)&&!names.includes(name))continue
    const frame=await place(q)
    const modes=args.includes('--one')?['clean']:['clean','dv','clay']
    for(const mode of modes){
      const {image,light}=await page.evaluate(({mode,images})=>{
        poolQA.draw(mode)
        return {image:images&&mode!=='dv'?poolQA.image():null,light:mode==='dv'?null:inspectLight({})}
      },{mode,images:args.includes('--images')})
      if(light)assert(light.peak<=8&&!light.hot&&light.ev>0,name+' '+mode+' peak '+light.peak)
      if(mode==='clean'){
        const {room,gpu,samples,stats}=frame
        checks.push({name,q,room,light,gpu,samples,stats})
        console.log(name,room,gpu.triangles,gpu.calls,light.peak)
      }
      if(!args.includes('--images'))continue
      const path=dir+'/'+name+'-'+mode+'.png'
      if(image)writeFileSync(path,Buffer.from(image.split(',')[1],'base64'))
      else await page.screenshot({path})
    }
  }
  if(args.includes('--play')){
    // Replay the actual design polyline through Rapier both ways. Include
    // the hunter's shortcut, plus a free walk beside the far counter.
    const source=office.runs.find(r=>r.marks.some(([x])=>x===29.73)),runs=[]
    assert(source,'V7H east return missing')
    const traverse=async(points,crouch=false)=>{
      const [[x,z],[u,v]]=points
      await place([x,1.58,z,u,1.58,v])
      const state=await page.evaluate(async({points,crouch})=>{
        const a=poolQA
        let s=a.state(),ticks=0,metres=0
        const rooms=[s.room]
        for(const [x,z] of points.slice(1)){
          for(let i=0;i<=720;i++){
            const p=s.local,dx=p.x-x,dz=p.z-z,r=Math.hypot(dx,dz)
            if(r<.049)break
            if(i===720)throw Error('Blocked at '+JSON.stringify({p,x,z}))
            s=await a.step(1,{dx:p.yaw-Math.atan2(dx,dz),dy:p.pitch,crouch,sprint:!crouch,forward:Math.min(1,r*(crouch?4:1.7))})
            metres+=Math.hypot(s.local.x-p.x,s.local.z-p.z)
            if(s.room!==rooms.at(-1)){rooms.push(s.room);a.renderFrame()}
            if(s.lost||s.clip?.stage==='caught')throw Error('Lost context or caught during replay')
            ticks++
          }
        }
        const end=await a.step(9,{crouch})
        await a.wait()
        return {rooms,ticks,metres,local:end.local,crouch}
      },{points,crouch})
      runs.push(state)
      return state
    }
    for(const path of [source.player,[...source.player].reverse(),source.enemy]){
      const run=await traverse(path)
      for(const room of ['tea','typing','hall'])assert(run.rooms.includes(room),room+' not reached')
    }
    await traverse([[22.12,8],[23.85,7.798],[28.5,7.798],[29.87,8.04],[29.87,11.89],[24.65,11.89],[22.12,12.84]],true)
    const blocked=[]
    for(const [name,x,z,u,v,axis,stop]of [
      ['basins',26.87,8.17,26.87,6,'z',7.703],
      ['cooler',21.811,13.31,21.811,15,'z',13.964],
      ['pantry',22.12,9.74,25,9.74,'x',22.917],
      ['bench',15.138,9.848,15.138,8,'z',9.277],
      ['mail',17.53,14.03,17.53,16,'z',15.14],
    ]){
      await place([x,1.58,z,u,1.58,v])
      const {local}=await page.evaluate(()=>poolQA.step(60,{sprint:true,forward:1}))
      assert(Math.abs(local[axis]-stop)<.015,name+' '+local[axis])
      blocked.push({name,local})
    }
    // The proofing desk has an entry and an exit on both sides.
    const hide=hides.find(h=>h.id==='typingDesk'),exits=[]
    for(const [i,[x,z]]of hide.fronts.entries()){
      await place([x,1.58,z,hide.x,1.58,hide.z])
      const end=await page.evaluate(async()=>{
        const a=poolQA
        let s=await a.step(2)
        if(s.clip.action!=='typingDesk')throw Error('Unable to reach typing desk')
        s=await a.step(95,{use:true})
        if(!s.clip.hidden||Math.abs(s.y-.63)>.02)throw Error('Desk did not conceal player')
        a.renderFrame()
        await a.step(5)
        await a.step(1,{use:true})
        return a.step(115)
      })
      const [tx,tz]=hide.fronts[1-i]
      assert(!end.clip.hidden&&Math.hypot(end.local.x-tx,end.local.z-tz)<.04)
      exits.push(end.local)
    }
    console.log('runs',runs.map(r=>[r.metres.toFixed(2),r.rooms.join('/')]),'blocked',blocked.length,'exits',exits.length)
    writeFileSync(dir+'/play.json',JSON.stringify({runs,blocked,exits},null,2))
  }
  if(args.includes('--profile')){
    // No screenshots, extra readbacks or probe passes between measured frames.
    // Draw the shipping DV path while moving sideways along actual clear aisles.
    const profile=[]
    for(const [id,x,z,tz,n]of [
      ['sink',24.81,7.797,6.8,95],['meals',24.91,11.68,10.13,104],
      ['typing',12.32,10.726,8.474,112],['mail',19.38,14.114,15.45,78]
    ]){
      const q=[x,1.58,z,x,1.047,tz]
      await place(q)
      const r=await page.evaluate(async([n,x,z])=>{
        const gl=document.querySelector('#screen').getContext('webgl2')
        const ext=gl.getExtension('WEBGL_debug_renderer_info')
        const renderer=gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)
        const a=poolQA,s=a.draw('dv'),counts={...passCounts}
        const times=[]
        let triangles=0,calls=0,metres=0
        for(let i=0;i<n;i++){
          times.push(await new Promise(done=>requestAnimationFrame(done)))
          const t=await a.step(1,{right:1},true)
          const d=Math.hypot(t.local.x-x,t.local.z-z)
          if(d<=metres+.001||t.lost||t.programs!==s.programs||t.room!==s.room)throw Error('Interrupted pan '+JSON.stringify({x,z,i,d,metres,local:t.local,room:t.room}))
          metres=d
          triangles=Math.max(triangles,t.gpu.triangles)
          calls=Math.max(calls,t.gpu.calls)
        }
        const ms=times.slice(11).map((t,i)=>t-times[i+10]).sort((a,b)=>a-b)
        const p=f=>+ms[Math.floor(f*ms.length)].toFixed(2)
        if(gl.getError()||gl.isContextLost())throw Error('WebGL context error')
        return {renderer,platform:navigator.platform,programs:s.programs,samples:s.samples,stats:s.stats,
          frames:n,metres,p50:p(.5),p95:p(.95),max:ms.at(-1),triangles,calls,
          links:passCounts.linkProgram-counts.linkProgram,allocations:passCounts.createFramebuffer-counts.createFramebuffer}
      },[n,x,z])
      assert.equal(r.links+r.allocations,0,id+' unexpected shader link or target allocation')
      profile.push({id,...r})
      console.log(id,'frames',n,'p95',r.p95,'calls',r.calls,'triangles',r.triangles)
    }
    writeFileSync(dir+'/profile.json',JSON.stringify(profile,null,2))
  }
  assert.deepEqual(faults,[])
}finally{
  writeFileSync(dir+'/checks.json',JSON.stringify(checks,null,2))
  await browser.close()
}
