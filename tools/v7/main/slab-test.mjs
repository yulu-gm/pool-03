// Resolve reflections against the real fixture centres and the C3 column.
// Read the linear scene, before gain, optical diffusion or tape encoding.
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {modules} from '../import.mjs'
import {launch,local,errors} from '../browser.mjs'
import {installMeter} from './linear.mjs'
const {measure,build,frame,incidence}=await modules(`
 export {measure} from './src/v7/shared/survey'
 export {build} from './src/v7/main/plant'
 export {frame} from './src/v7/shared/world'
 export {incidence} from './src/v7/shared/incidence'`)
const low=process.argv.includes('--low'),win=process.argv.includes('--win')
const dir='checks/v7/slab'+(win?'-win':'')+(low?'-low':'')
mkdirSync(dir,{recursive:true})
const s=measure(build),id='B−2',world=frame(id).world
assert.equal(incidence(s).floorRows,640)
const light=(x,z)=>s.lights.find(a=>Math.hypot(a.x-x,a.z-z)<.08&&!a.circuit)
const a=light(-14.831,5.85),pipe=light(12.789,.35)
const c=s.solids.find(p=>p.id.startsWith('pier:')&&Math.hypot(p.x+12.22,p.z-8.11)<.01)
assert(a&&pipe&&c)
const spots={},eye=1.62
function take(name,l,x,z,power=true){
  const h=eye/l.y
  const q=[x+(x-l.x)*h,eye,z+(z-l.z)*h,x,0,z,0,power?{power:1,l0C:1}:{}]
  spots[name]={q,mirror:world(l.x,-l.y,l.z)}
}
// Sight a virtual lamp in its reflection, in front of the base of
// a post that blocks the real light path but not the viewer.
const x=a.x+1.425*(c.x-a.x),z=a.z+1.425*(c.z-a.z)
for(let i=-9;i<=9;i++)take('pier'+i,a,x-i*.103,z+i*.119)
for(const on of [1,0])take(on?'line':'reserve',pipe,pipe.x+3.81,pipe.z,!!on)
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
  const fails=errors(page)
  if(win)await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=>'Win32'}))
  await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA)
  await page.evaluate(installMeter)
  const result={}
  for(const [name,{q,mirror}] of Object.entries(spots)){
    const data=await page.evaluate(async({id,q,mirror})=>{
      const api=poolQA
      await api.place(id,q.slice(0,6),q[7],5,q[1]);await api.wait()
      const state=api.draw('clean')
      const m=api.sensorInput().projection,[x,y,z]=mirror
      const part=i=>x*m[i]+y*m[i+4]+z*m[i+8]+m[i+12]
      const u=576*(1+part(0)/part(3)),v=432*(1-part(1)/part(3)),r=8
      const spot=[u-r,v-r,u+r,v+r]
      function sample(enabled){
        api.floorSpec(enabled)
        api.draw('clean')
        const a=inspectLight({spot})
        return {patch:a.patch.spot,hot:a.hot}
      }
      const plain=sample(false),lit=sample(true)
      return {room:state.room,local:state.local,u,v,plain,lit,added:lit.patch.mean-plain.patch.mean}
    },{id,q,mirror})
    result[name]=data
    assert(data.room===('line'===name||'reserve'===name?'pipe':'bay'))
    assert(!data.plain.hot&&!data.lit.hot)
    assert(Math.hypot(data.local.x-q[0],data.local.z-q[2])<.005,name+' obstructed')
    assert(Math.hypot(data.u-576,data.v-432)<1,name+' off axis')
    console.log(name,data.lit.patch.mean,data.added.toFixed(5))
  }
  writeFileSync(dir+'/shots.json',JSON.stringify(spots,null,2))
  writeFileSync(dir+'/meter.json',JSON.stringify(result,null,2))
  assert.deepEqual(fails,[])
  if(low)assert(Object.values(result).every(v=>v.added===0))
  else{
    assert(result.line.added>.015)
    assert(result.reserve.added<result.line.added*.08)
    const delta=i=>result['pier'+i].added
    assert(delta(0)<.0002)
    assert(delta(-9)>.002&&delta(9)>.002)
  }
}finally{await browser.close()}
