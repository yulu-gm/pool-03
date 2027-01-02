// Walk both sides of the 04 banks on the real reflected floor. --play
// also walks in from 03, operates the hand wheel and locker and returns
// through the arch without a cut or a state override after the first pose.
import assert from 'node:assert/strict'
import {modules} from '../import.mjs'
import {launch,local,errors} from '../browser.mjs'
import {installMeter} from './linear.mjs'

const {physics,frame,measure,build,Mesh,Raycaster,Vector3}=await modules(`
  export {physics} from './src/v7/shared/physics'
  export {measure} from './src/v7/shared/survey'
  export {frame} from './src/v7/shared/world'
  export {build} from './src/v7/main/pools'
  export {Mesh,Raycaster,Vector3} from 'three'
`)
const s=measure(build),f=frame('P−1')
const flag=k=>process.argv.includes('--'+k)
const deck=s.walks.filter(w=>w.id==='lock')
assert.equal(deck.length,1)
assert.deepEqual([deck[0].w,deck[0].d,deck[0].y],[20.24,11.52,0])

// A solid walk support is separate from the two lift-out screens.
const bars=s.parts.filter(p=>{
  const e=p.matrix.elements
  return p.kind==='box'&&Math.abs(e[14]-10.627)<.001&&Math.abs(e[13]+.009)<.0001&&Math.abs(e[0]-.02)<1e-5
}).map(p=>p.matrix.elements[12]).sort((a,b)=>a-b)
assert.equal(bars.length,36)
for(let i=1;i<bars.length;i++)if(i!==18)assert(Math.abs(bars[i]-bars[i-1]-.0315)<.00001)

const task=s.lights.filter(l=>l.id?.endsWith(' task')&&l.id.startsWith('04 '))
const lenses=s.lights.filter(l=>l.id?.startsWith('04 ')&&!l.id.endsWith(' edge'))
const rims=s.lights.filter(l=>l.id?.startsWith('04 ')&&l.id.endsWith(' edge'))
assert.equal(task.length,2)
assert.equal(lenses.length,12)
assert.equal(rims.length,lenses.length*2)
for(const light of lenses){
  assert(light.y>2.8)
  const pair=rims.filter(l=>Math.hypot(l.x-light.x,l.z-light.z)<.106)
  assert.equal(pair.length,2)
  assert(Math.abs(pair[0].normal[0]+pair[1].normal[0])<1e-6)
  assert(Math.abs(pair[0].normal[2]+pair[1].normal[2])<1e-6)
  assert(pair.every(l=>l.color===light.color&&l.circuit===light.circuit))
}
const door=s.parts.find(p=>s.joints[p.moving]?.key==='locker17'&&p.kind==='mesh'&&p.geometry.boundingBox.max.y>1.9)
assert(door)
const panel=new Mesh(door.geometry)
const hit=y=>new Raycaster(new Vector3(.1,y,.3),new Vector3(0,0,-1)).intersectObject(panel).length
for(const low of [.299,1.524])for(let i=0;i<3;i++){
  assert.equal(hit(low+i*.064),0)
  assert(hit(low+.032+i*.064)>0)
}
panel.material.dispose()
const rig=await physics()
let steps=0,distance=0
try{
  rig.add('P−1',s)
  const floor=([x,z])=>f.pose({x,y:0,z,yaw:0,pitch:0})
  for(const t of [0,1]){
    rig.sync({tape:t,drain:t,locker17:t})
    for(const route of [
      [[16.74,11.52],[8.77,10.91],[6.4,11.52],[5.57,13.02],[3.103,13.132]],
      [[5.14,12.91],[5.14,16.21],[-3.891,16.21],[-3.891,6.73],[5.14,6.73],[5.14,10.31]],
      [[11.35,10.627],[6.74,10.627],[6.74,7.712],[11.35,7.712],[11.35,10.627]],
      [[5.29,9.917],[-3.823,9.917],[-3.823,12.72],[5.29,12.72]]
    ])for(const path of [route,[...route].reverse()]){
      const p=floor(path[0])
      assert(rig.canStand(p))
      for(const end of path.slice(1)){
        const b=floor(end),a={...p},len=Math.hypot(b.x-a.x,b.z-a.z)
        const n=Math.ceil(len/.04)
        distance+=len
        for(let j=1;j<=n;j++){
          const x=a.x+(b.x-a.x)*j/n,z=a.z+(b.z-a.z)*j/n
          rig.move(p,x-p.x,z-p.z)
          assert(Math.hypot(x-p.x,z-p.z,b.y-p.y)<.005,'04 blocked near '+f.local(p.x,p.y,p.z))
          steps++
        }
      }
    }
  }
}finally{rig.dispose()}
console.log('04 ·',steps,'capsule samples ·',distance.toFixed(2),'m · 6 vents ·',lenses.length,'lenses ·',rims.length,'returns')
if(!flag('play'))process.exit()
const browser=await launch()
try{
  const page=await browser.newPage({offline:true,viewport:{width:1152,height:864}})
  const failed=errors(page)
  if(flag('win'))await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=>'Win32'}))
  await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(flag('low')?'&low':''))
  await page.waitForFunction(()=>window.poolQA,null,{timeout:45000})
  await page.evaluate(installMeter)
  const {frames,views}=await page.evaluate(async()=>{
    const a=poolQA,frames=[],views={}
    await a.place('P−1',[6.767,1.58,11.732,14.39,1.55,11.39]);await a.wait()
    for(const m of ['clean','clay']){
      a.draw(m)
      views[m]=inspectLight({arch:[519,388,602,535],door:[531,622,588,687],left:[241,616,332,681],tile:[717,253,816,324]})
    }
    await a.place('P−1',[16.767,1.58,11.52,9.536,1.55,11.03]);await a.wait()
    let s=a.draw('dv')
    const step=async keys=>{
      s=await a.step(1,keys,true)
      if(s.lost||s.recoveries||s.under||Math.abs(s.local.y)>.009)throw Error('04 lost floor or context')
      frames.push([s.gpu.calls,s.gpu.triangles])
    }
    const aim=(x,y,z)=>{
      const dx=x-s.local.x,dz=z-s.local.z
      return {dx:s.pose.yaw-Math.atan2(dx,-dz),dy:s.pose.pitch-Math.atan2(y-1.58,Math.hypot(dx,dz))}
    }
    async function go(x,z){
      for(let i=0;i<320;i++){
        const d=Math.hypot(s.local.x-x,s.local.z-z)
        if(d<.039)return
        await step({...aim(x,1.58,z),forward:Math.min(1,d*2.32)})
      }
      throw Error('Blocked on the way to '+[x,z]+' at '+[s.local.x,s.local.z])
    }
    async function operate(key,count,x,y,z){
      for(let i=0;i<count+16;i++)await step({...aim(x,y,z),use:i>=10&&i<count+10})
      if(!s.flags[key])throw Error('Missed '+key+' '+s.prompt)
    }
    await go(8.77,10.978)
    await operate('drain',86,8.77,1.55,9.52)
    await go(7.55,11.52);await go(6.194,13.132);await go(3.103,13.132)
    await operate('tape',47,2.809,1.097,14.458)
    await go(5.72,12.88);await go(6.32,11.52);await go(16.54,11.52)
    if(s.room!=='sun'||!s.flags.drain||!s.flags.tape||!(s.motion.locker17>.99))throw Error('04 return incomplete')
    return {frames,views}
  })
  const {arch,door,left,tile}=views.clean.patch
  assert(views.clean.peak>0&&views.clay.peak>0&&arch.mean>tile.mean*2)
  assert(door.mid>left.mid*1.12,'Missing glancing return')
  console.log('04 ·',frames.length,'frames · 03 → valve → 17 → 03 · peak submissions',Math.max(...frames.map(f=>f[0])),Math.max(...frames.map(f=>f[1])))
  console.log('04 · arch / wet / dry / tile',arch.mean,door.mid,left.mid,tile.mean)
  assert.equal(failed.length,0)
}finally{await browser.close()}
