// Run node tools/v7/main/reach-test.mjs from the repository root.
// Add --play to drive the offline game, or --images for DV and clean pairs.
import * as T from 'three'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {modules} from '../import.mjs'
import {launch,local,errors} from '../browser.mjs'
const {physics,measure,frame,roomAt,locations,providers,interaction}=await modules(`
  export {providers} from './src/v7/app/providers'
  export {physics} from './src/v7/shared/physics'
  export {measure} from './src/v7/shared/survey'
  export {frame,roomAt} from './src/v7/shared/world'
  export {locations,interaction} from './src/v7/main/case'
`)

// Test the opening spool, replay controls and collection order in the
// same rooms. The two ladders each need a deck and an in-water approach.
const sites=[
  ['P−1','tape',3.103,13.132],
  ['P−1','drain',8.77,10.978],
  ['P−1','deep',-6.77,-39.36],
  ['P−1','waterdoor',-6.77,-40.25,{power:1,drain:1}],
  ['P−1','tracks',-2.30,1.05,{drain:1},-2.105],
  ['P−1','dive',-23.39,-20.16,{},0,[-23.39,-.08,-20.94]],
  ['P−1','ladder',-23.39,-21.72,{diving:1},-1.48,[-23.39,-.08,-20.94]],
  ['P−1','dive',-12.30,-54,{},0,[-12.3,-.08,-53.22]],
  ['P−1','ladder',-12.30,-52.44,{diving:1},-1.48,[-12.3,-.08,-53.22]],
  ['B−2','power',-7.9,-10.52],
  ['B−2','preview',18.15,-9.22,{power:1}],
  ['B−2','record',18.15,-9.22,{power:1,tape:1}],
  ['N+1','paper',-14.91,4.124],
  ['N+1','letter',-25.386,-6.563],
  ['N+1','clinic',5.23,-1.935],
  ['H+2','ledger',6,6.87],
  ['H+2','finish',8.586,6.87,{master:1,badge:1,paper:1}],
  ['H+2','mirror',3.82,14.1],
  ['00','master',-8.48,-8],
  ['00','badge',7.56,12.72],
]
const target=id=>locations[id==='preview'?'record':id]
const defs={}
providers((id,load)=>{defs[id]=load},()=>{})
const rig=await physics()
let samples=0,crouched=0,occluded=0,angles=0
const look=(x,y,z,eye,[u,v,t])=>({x,y,z,yaw:Math.atan2(x-u,z-t),pitch:Math.atan2(v-y-eye,Math.hypot(x-u,z-t))})
try{
  for(const [floor,id,x,z,flags={},y=0,at=target(id)] of sites){
    const f=frame(floor),room=roomAt(floor,x,z)
    if(!rig.zones.has(floor))rig.add(floor,measure((await defs[floor]()).build))
    rig.sync(flags)
    const [u,,t]=at,yaw=Math.atan2(x-u,z-t),sx=Math.sin(yaw),sz=Math.cos(yaw)
    // Inspect a reachable strip around each operating position. Use actual
    // colliders in the building frame, including reversed X and rotated 00.
    let accessible=0
    for(const eye of flags.diving?[1.58]:[1.58,.929]){
      for(let j=-4;j<=4;j++)for(let i=-5;i<=6;i++){
        const a=x+sx*.08*i+sz*.09*j,b=z+sz*.08*i-sx*.09*j
        const p=look(a,y,b,eye,at),q=f.pose(p)
        if(Math.hypot(a-u,b-t)>1.72||roomAt(floor,a,b)!==room)continue
        if(!rig.canStand(q)||!flags.diving&&!rig.support(q.x,q.y,q.z))continue
        const clear=v=>rig.line(q.x,q.y+eye,q.z,...f.world(...v),.012)
        const open=clear(at)
        if(open)accessible++
        else occluded++
        for(const zoom of [1,3.8]){
          const mark=interaction(room,p,eye,flags,clear,5,zoom)
          samples++
          if(eye<1)crouched++
          assert.equal(mark?.id===id,open,[floor,id,a,b,eye,zoom].join(' '))
        }
      }
    }
    assert(accessible>25,id+' has no working aisle')
  }
  // Compare against an independent Three.js camera in the assembly. A
  // centred slot must always work, a completely absent tape well cannot.
  const f=frame('00'),camera=new T.PerspectiveCamera(66,4/3,.032,126)
  const card=new T.Vector3(...f.world(...locations.master))
  const well=new T.Box3().setFromPoints([[-8.78,1.45,-9.56],[-8.17,1.702,-9.344]].map(x=>new T.Vector3(...f.world(...x))))
  const frustum=new T.Frustum(),matrix=new T.Matrix4()
  for(const eye of [1.58,.929])for(const zoom of [1,1.8,3.8]){
    camera.zoom=zoom;camera.updateProjectionMatrix()
    for(let pan=-64;pan<=64;pan+=2)for(let tilt=-62;tilt<=62;tilt+=2){
      const p={x:-8.48,y:0,z:-8,yaw:pan*Math.PI/180,pitch:tilt*Math.PI/180}
      const q=f.pose(p)
      camera.position.set(q.x,q.y+eye,q.z)
      camera.rotation.set(q.pitch,q.yaw,0,'YXZ')
      camera.updateMatrixWorld(true)
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      const mark=interaction('camera',p,eye,{},()=>true,5,zoom)
      if(frustum.containsPoint(card))assert.equal(mark?.id,'master')
      if(!frustum.intersectsBox(well))assert(!mark,[pan,tilt,zoom,eye].join(' '))
      angles++
    }
  }
  console.log('PASS ·',samples,'sight checks including',crouched,'crouched ·',occluded,'blocked positions ·',angles,'lens poses')
}finally{rig.dispose()}

// All tests below run in the actual offline game. Rotate an otherwise
// usable station out of frame, aim at a casing or shoot from behind it.
// A completed use must be tested in addition to the absence of a hint.
const args=process.argv.slice(2),images=args.includes('--images'),low=args.includes('--low')
if(!images&&!args.includes('--play'))process.exit(0)
const misses=[
  ['locker18','tape',3.103,13.132,56],
  ['logBack','deep',-7.51,-40.33],
  ['tracksHigh','tracks',-2.3,.08,0,56],
  ['ladderHigh','dive',-23.39,-20.16,0,62],
  ['light','power',-7.9,-10.52,0,64],
  ['chair','record',18.15,-9.22,0,-53],
  ['caseSide','record',16.58,-10.59],
  ['mailCeiling','letter',-25.386,-6.563,0,57],
  ['canopy','clinic',5.23,-1.935,0,57],
  ['nightSign','paper',-14.91,4.124,0,47.37,3.8],
  ['printerSide','paper',-13.04,3.46],
  ['deskSkirt','ledger',6,6.87,0,0,1,true],
  ['mirrorAway','mirror',3.82,14.1,60],
  ['receiverHigh','finish',8.586,6.87,0,58],
  // Exact off-axis playtest views. The lamp and the end plate both
  // used to operate their adjacent station with nothing useful visible.
  ['lamp041','finish',9.17476,6.37256,-46.42181811,-3.9421552],
  ['corner04','master',-7.13891,-8.44327,46.35591659,-8.96757533],
  ['lensSide','master',-7.51,-9.602],
  ['blankWall','master',-8.48,-8,59],
  ['zoomWall','master',-8.48,-8,-29,0,3.8],
  ['tooFar','master',-8.48,-7.36],
  ['aboveKnot','badge',7.56,12.72,0,65]
]
const dir='checks/v7/reach'+(low?'-low':'')
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:960,height:720},offline:true})
  const faults=errors(page)
  await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA,null,{timeout:30000})
  const step=(n,k={})=>page.evaluate(([n,k])=>poolQA.step(n,k),[n,k])
  async function show(name){
    if(!images)return
    mkdirSync(dir,{recursive:true})
    const png=await page.evaluate(()=>{poolQA.draw('clean');return poolQA.image()})
    writeFileSync(dir+'/'+name+'-clean.png',Buffer.from(png.split(',')[1],'base64'))
    await page.evaluate(()=>poolQA.draw('dv',false))
    await page.screenshot({path:dir+'/'+name+'-dv.png'})
  }
  async function place(site,dx=0,dy=0,zoom=1,crouch=false){
    const [floor,id,x,z,flags={},y=0,at=target(id)]=site
    const pose=look(x,y,z,crouch?.929:1.58,at)
    const yaw=pose.yaw+dx*Math.PI/180,pitch=pose.pitch+dy*Math.PI/180
    const q=[x,y+1.58,z,x-Math.sin(yaw),y+1.58+Math.tan(pitch),z-Math.cos(yaw)]
    const s=await page.evaluate(async([floor,q,flags,k])=>{
      await poolQA.place(floor,q,flags,5)
      await poolQA.wait()
      return poolQA.step(68,k)
    },[floor,q,flags,{zoom,crouch}])
    assert(Math.hypot(s.local.x-x,s.local.z-z)<.012,id+' started inside a wall')
    return s
  }
  function done(s,id){
    if(id==='dive')return !!s.flags.diving
    if(id==='ladder')return !s.flags.diving
    if(id==='waterdoor')return s.room==='linen'
    return !!s.flags[id==='finish'?'done':id]
  }
  for(const [name,id,x,z,pan,tilt,zoom=1,crouch=false] of misses){
    const site=[...sites.find(s=>s[1]===id)]
    site[2]=x;site[3]=z
    let s=await place(site,pan,tilt,zoom,crouch)
    assert(!s.prompt,name+' produced '+s.prompt)
    await show(name)
    s=await step(140,{zoom,crouch,use:true})
    assert(!s.progress&&!s.prompt&&!done(s,id),name+' accepted input')
  }
  // Confirm that the shifted frustum retains a held contact up to the
  // edge but lets go promptly during a deliberate pan or zoom.
  const camera=sites.find(s=>s[1]==='master')
  await place(camera)
  let s=await step(21,{use:true})
  assert(s.progress>.38)
  s=await step(1,{use:true,dx:50.5*Math.PI/180})
  assert(s.progress>.4)
  s=await step(1,{use:true,dx:.19})
  assert(!s.progress&&!s.prompt)
  await place(camera,29)
  s=await step(27,{use:true})
  assert(s.progress>.49)
  s=await step(45,{use:true,zoom:3.8})
  assert(!s.prompt&&!s.progress&&!s.flags.master)
  s=await place(camera,0,0,3.8,true)
  assert(s.prompt)
  await show('lowLens')
  assert((await step(56,{use:true,zoom:3.8,crouch:true})).flags.master)
  // Carry a use into the collision boundary, with no manual pose changes.
  for(const site of sites){
    const [,id,x]=site
    const label=id+((id==='dive'||id==='ladder')&&x> -20?'North':'')
    s=await place(site)
    assert(s.prompt,label)
    await show(label)
    s=await step(17,{use:true,forward:id==='ladder'?0:1})
    if(id!=='tracks')assert(s.progress>0,label+' lost on approach')
    s=await step(126,{use:true})
    assert(done(s,id),label+' failed during use')
  }
  assert.deepEqual(faults,[])
  console.log('PASS ·',misses.length,'out of view, beyond reach or blocked ·',sites.length,'approaches · hold, pan, zoom, crouch')
}finally{await browser.close()}
