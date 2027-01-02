// node tools/v7/main/tv-store-test.mjs [--play] [--profile] [--images] [--low] [--win]
// The default pass needs no browser. The other passes use the packaged file
// with the network disabled. --win exercises the JS budget, not a Windows GPU.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {launch,local,errors} from '../browser.mjs'
import {installMeter} from './linear.mjs'
import {modules} from '../import.mjs'
const {build,frame,measure,physics,archives}=await modules(`
  export {build} from './src/v7/main/plant'
  export {archives} from './src/v7/main/plant/archive'
  export {measure} from './src/v7/shared/survey'
  export {physics} from './src/v7/shared/physics'
  export {frame} from './src/v7/shared/world'`)
const id='B−2',f=frame(id),a=measure(archives),s=measure(build)
const close=(x,y)=>Math.abs(x-y)<.00001
const parts=a.parts.map(p=>{
  const m=p.matrix.elements
  const extent=i=>Math.abs(m[i])+Math.abs(m[i+4])+Math.abs(m[i+8])
  return {kind:p.kind,segments:p.seg,x:m[12],y:m[13],z:m[14],w:extent(0),h:extent(1),d:extent(2)}
})
const side=[-1,1]
const tiles=parts.filter(p=>p.kind==='box'&&close(p.w,.3032)&&close(p.d,.3032))
assert(tiles.length>0)
for(const p of tiles){
  const i=(Math.abs(p.x)-12.9)/.3048-.5,j=(p.z+10.85)/.3048-.5
  assert(close(i,Math.round(i))&&close(j,Math.round(j))&&close(p.y,p.h*.5),'VCT moved off its seams')
}
const banks=a.solids.filter(k=>k.id.startsWith('cabinet:'))
assert.equal(banks.length,60)
assert.equal(a.solids.filter(k=>k.id==='storage:carton').length,23)
// The forty splice plates must each bridge exactly two neighbouring backs.
const plates=parts.filter(p=>close(p.w,.183)&&close(p.h,.054)&&close(p.d,.005))
assert.equal(plates.length,40)
for(const p of plates)assert.equal(banks.filter(k=>close(Math.abs(k.x-p.x),.59)&&
  close(Math.abs(k.z-p.z),.373)&&close(k.h-p.y,.184)).length,2)
const pulls=parts.filter(p=>p.kind==='mesh'&&close(p.w,.269))
assert.equal(pulls.length,240)
for(const k of banks){
  const row=pulls.filter(p=>close(p.x,k.x)&&Math.abs(p.z-k.z)<.37)
  assert.equal(row.length,4)
  for(const p of row)assert(Math.abs(p.z-k.z)+p.d*.5<k.d*.5,'Pull beyond capsule stop')
}
for(const v of side)for(const t of side){
  const z=-10.85+t*2.134
  const run=parts.filter(p=>p.x*v>0&&close(p.z,z)&&close(p.d,.301)&&close(p.h,.025))
  const wires=parts.filter(p=>p.x*v>0&&p.kind==='cyl'&&p.w>25&&Math.abs(p.z-z)<.1)
  assert.equal(run.length,68);assert.equal(wires.length,3)
  for(const p of wires){
    assert.equal(p.segments%4,0,'The polygonal jacket must touch the rung')
    assert(run.every(b=>close(p.y-p.h*.5,b.y+b.h*.5)),'Unsupported feeder')
    assert(close(Math.abs(p.x)-p.w*.5,.13)&&close(Math.abs(p.x)+p.w*.5,25.62),'Feeder missed firestop')
  }
}
const at=(x,z)=>f.pose({x,z,y:0,yaw:0,pitch:0})
const scene=await physics()
let samples=0,distance=0,stops=0
try{
  scene.add(id,s);scene.sync({power:1})
  for(const crouch of [false,true]){
    for(const k of banks)for(const dir of side){
      const p=at(k.x,k.z+dir*.96)
      assert(scene.canStand(p))
      scene.move(p,0,-dir*1.26,crouch)
      const local=f.pose(p,true)
      assert(Math.abs((local.z-k.z)*dir-k.d*.5-.31)<.004,'Cabinet collision mismatch')
      stops++
    }
    // Every inter-bank gap, on the floor slab in both directions.
    for(const t of side)for(const zSign of side)for(let j=0;j<5;j++){
      const x=t*12.9-10+j*4.56,z=-10.85+zSign*3.67
      const route=[[x-1.1,z-1],[x+3.46,z-1],[x+3.46,z+1],[x-1.1,z+1],[x-1.1,z-1]]
      for(const path of [route,[...route].reverse()]){
        const p=at(...path[0])
        for(const q of path.slice(1)){
          const prev={...p},end=at(...q),dx=end.x-p.x,dz=end.z-p.z,len=Math.hypot(dx,dz)
          const n=Math.ceil(len/.055)
          distance+=len
          for(let i=1;i<=n;i++){
            const u=prev.x+i*dx/n,v=prev.z+i*dz/n
            const support=scene.move(p,u-p.x,v-p.z,crouch)
            assert(support&&Math.hypot(u-p.x,end.y-p.y,v-p.z)<.004,'Lost aisle at '+f.local(u,end.y,v))
            samples++
          }
        }
      }
    }
  }
}finally{scene.dispose()}
console.log('PASS · 240 pulls and 40 splices, 12 feeders ·',stops,'cabinet stops ·',samples,'standing/crouched capsule samples ·',distance.toFixed(2),'m')

const args=process.argv.slice(2),images=args.includes('--images'),profile=args.includes('--profile')
if(images||profile||args.includes('--play'))await inspect()
async function inspect(){
  const low=args.includes('--low'),win=args.includes('--win')
  const tag=args.find(v=>/^--tag=[\w-]+$/.test(v))?.slice(6)||'tv-store'
  const out='checks/v7/'+tag+(win?'-win':'')+(low?'-low':'')
  mkdirSync(out,{recursive:true})
  const browser=await launch()
  try{
    const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
    const failures=errors(page)
    if(win)await page.addInitScript(low=>{
      Object.defineProperty(navigator,'platform',{get:()=>'Win32'})
      Object.defineProperty(navigator,'deviceMemory',{get:()=>low?4:8})
    },low)
    await page.goto(local(process.env.V7_HTML||'dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
    await page.waitForFunction(()=>window.poolQA,null,{timeout:45000})
    await page.evaluate(installMeter)
    // One spawn in the bay. Turn the head and feed normal input without
    // resetting speed, warping to the panel or injecting its power flag.
    const route=await page.evaluate(async id=>{
      const q=window.poolQA,nodes=[]
      const path=[[-12.9,-4.42],[-12.9,-6.03],[-10.326,-6.03],[-10.326,-9.735],[-7.9,-10.614],
        [-2.46,-10.85],[2.2,-10.85],[13.64,-10.85],[16.42,-9.22],[18.15,-9.22]]
      await q.place(id,[-12.9,1.58,-4.42,-12.9,1.58,-5.8],{l0C:1,tape:1},5)
      await q.wait()
      let s=q.draw('dv'),ticks=0
      for(const [i,[x,z]] of [...path.slice(1),...path.slice(0,-1).reverse()].entries()){
        const u=s.local.x-x,v=s.local.z-z
        q.point({yaw:Math.atan2(u,v),pitch:-.07})
        const n=Math.round(Math.hypot(u,v)*60/2.68)
        await q.step(n,{forward:1});s=await q.step(22)
        ticks+=n+22
        if(Math.hypot(s.local.x-x,s.local.z-z,s.local.y)>.044)throw Error('Blocked at '+JSON.stringify(s.local))
        if(i===3||i===8){
          q.point({yaw:0,pitch:i===3?.015:-.083})
          await q.step(5);s=await q.step(72,{use:true});await q.step(5)
          ticks+=82
        }
        s=q.draw('dv')
        nodes.push({room:s.room,x:s.local.x,z:s.local.z,power:s.flags.power,record:s.flags.record})
        if(s.lost)throw Error('Context lost')
      }
      return {nodes,ticks,layer:s.stats.find(p=>p.id===id),low:s.low,hdr:s.hdr}
    },id)
    assert(!route.nodes[2].power&&route.nodes[3].power,'Breaker missed')
    assert(!route.nodes[7].record&&route.nodes[8].record,'Tape missed')
    assert(route.nodes.at(-1).room==='bay'&&route.nodes.at(-1).record)
    console.log('PASS · bay → switch → tv → bay · lever and recorder via E ·',route.ticks,'ticks',route.layer)
    writeFileSync(out+'/route.json',JSON.stringify(route,null,2))

    if(profile){
      // Frame intervals include rAF pacing. Count unexpected allocations on
      // a warm, uninterrupted first-person pass down the main aisle.
      const perf=await page.evaluate(async id=>{
        const q=poolQA,gl=document.querySelector('#screen').getContext('webgl2')
        const device=gl.getExtension('WEBGL_debug_renderer_info')
        await q.place(id,[2.106,1.58,-10.85,19,1.3,-10.85],{power:1,l0C:1},5)
        await q.wait()
        const start=q.draw('dv')
        await q.step(12,{},true)
        const peak={calls:0,triangles:0},alloc={},old={},times=[]
        for(const name of ['createFramebuffer','createTexture','createProgram']){
          old[name]=gl[name];alloc[name]=0
          gl[name]=function(...args){alloc[name]++;return old[name].apply(this,args)}
        }
        for(let i=0;i<240;i++){
          times.push(await new Promise(resolve=>requestAnimationFrame(resolve)))
          const s=await q.step(1,{forward:1},true)
          if(s.lost||s.programs!==start.programs||s.passCount||s.room!=='tv')throw Error('Unexpected pass or crossing')
          for(const key in peak)peak[key]=Math.max(peak[key],s.gpu[key])
        }
        for(const k in old)gl[k]=old[k]
        const dt=times.slice(11).map((t,i)=>t-times[i+10]).sort((a,b)=>a-b)
        return {p50:dt[114],p95:dt[217],peak,alloc,frames:times.length,travel:q.state().local.x-start.local.x,
          adapter:gl.getParameter(device?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)}
      },id)
      assert(Object.values(perf.alloc).every(v=>v===0))
      assert(perf.travel>10.4&&perf.travel<10.8)
      console.log('DV, TV aisle',perf)
      writeFileSync(out+'/profile.json',JSON.stringify(perf,null,2))
    }
    if(images){
      const views={
        entry:[-12.91,1.596,-4.302,-12.9,1.584,-7.602],
        cable:[-10.36,1.62,-6.337,-9.637,.973,-9.899],
        post:[-10.376,1.616,-9.611,-7.665,1.406,-12.01],
        opening:[-7.33,1.601,-10.359,-.044,1.369,-10.816],
        vista:[2.038,1.606,-10.561,18.071,1.601,-10.875],
        dark:[2.038,1.606,-10.561,18.071,1.601,-10.875],
        side:[9.205,1.592,-9.936,13.293,1.142,-14.08],
        pocket:[17.683,1.531,-8.105,17.753,1.407,-7.522],
        feet:[17.052,.847,-8.393,17.46,.452,-7.432],
        tag:[-10.283,1.604,-7.094,-9.874,1.47,-7.181],
        rear:[-11.724,1.566,-6.016,-12.496,1.175,-6.815],
        under:[19.315,.872,-12.518,19.092,2.935,-11.575],
        upper:[-8.977,1.606,-8.676,-9.658,1.896,-7.326],
        carton:[-9.497,1.595,-8.018,-9.36,1.903,-7.413],
        rack:[20.698,1.565,-10.137,25.43,1.52,-11.008],
        returns:[24.672,1.572,-9.463,25.516,1.62,-9.571],
        wiring:[14.47,1.481,-11.455,18.774,2.936,-12.756],
        conduit:[2.034,1.58,-10.781,.153,2.81,-12.845],
        plenum:[-21.491,1.62,-10.951,-25.591,2.381,-12.39],
        back:[21.775,1.57,-12.935,17.948,1.351,-11.129]
      }
      const report={}
      for(const [name,q] of Object.entries(views)){
        const lowLight=name==='dark'
        report[name]=await page.evaluate(async({id,q,lowLight})=>{
          await poolQA.place(id,q,{power:lowLight?0:1},5,q[1]);await poolQA.wait()
          const {gpu,lost,lastPlane,room}=poolQA.draw('clean')
          if(lost||lastPlane)throw Error('Unexpected reflection or context loss')
          return {gpu,room,light:inspectLight({centre:[465,324,670,545]})}
        },{id,q,lowLight})
        for(const mode of ['clean','dv','clay']){
          const path=out+'/'+name+'-'+mode+'.png'
          const buf=await page.evaluate(mode=>{poolQA.draw(mode);return mode==='dv'?null:poolQA.image()},mode)
          if(buf)writeFileSync(path,Buffer.from(buf.split(',')[1],'base64'))
          else await page.screenshot({path})
        }
      }
      assert(report.dark.light.patch.centre.mean<report.vista.light.patch.centre.mean)
      writeFileSync(out+'/measure.json',JSON.stringify(report,null,2))
      console.log('PASS ·',Object.keys(views).length,'matched DV, clean and clay views')
    }
    assert.deepEqual(failures,[])
  }finally{await browser.close()}
}
