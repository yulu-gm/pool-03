import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {launch,local,errors} from '../browser.mjs'
import {groups} from '../cameras.mjs'
import {installMeter} from './linear.mjs'
const args=process.argv.slice(2),low=args.includes('--low'),win=args.includes('--win')
const label=args.find(s=>s.startsWith('--out='))?.slice(6)||('pleats'+(low?'-low':win?'-win':''))
assert(/^[\w-]+$/.test(label))
const dir='checks/v7/'+label
const size=1152
mkdirSync(dir,{recursive:true})
const browser=await launch()
try{
  const p=await browser.newPage({viewport:{width:size,height:size*.75},offline:true,reducedMotion:'no-preference'})
  const issues=errors(p)
  if(win)await p.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=>'Win32'}))
  await p.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
  await p.waitForFunction(()=>window.poolQA)
  await p.evaluate(installMeter)
  const locations=groups['H+2']
  const shots={
    shade501:{up:[546,254,605,317],skirt:[542,374,609,427],under:[548,521,605,573],side:[760,375,828,469],leaf:[267,400,352,504]},
    silk501:{},
    lamp501:{plate:[422,392,454,463],rib:[493,420,666,449],cloth:[525,332,627,428],wall:[286,365,356,522]},
    guest501:{door:[191,418,289,527],flute:[657,310,707,362],paint:[805,296,883,418],cart:[779,593,847,664]},
    dark506:{cold:[541,357,609,425]},
    latch501:{},hallway:{},
  }
  const result={}
  const step=async(id,mode='clean')=>p.evaluate(async([q,mode,patch])=>{
    await poolQA.place('H+2',q.slice(0,6),{},5,q[1])
    const s=poolQA.draw(mode)
    return {light:inspectLight(patch),meta:[s.samples,s.programs,s.gpu.calls,s.gpu.triangles]}
  },[locations[id],mode,shots[id]])
  for(const [id]of Object.entries(shots)){
    const {light:l,meta}=await step(id)
    assert(l.dark<.09&&l.ev>0&&l.peak>.05&&l.hot===0,id+' clipped shadow or HDR outlier')
    console.log(id,l.ev,l.peak,...Object.entries(l.patch).map(([k,q])=>k+' '+q.mean+' ('+q.lo+'–'+q.hi+')'))
    result[id]={...l,meta}
  }
  // Compare *scene-linear* diffuse response. Tone mapping and AGC could
  // otherwise hide a reversed wall lamp, a dead bulb or an over-bright disc.
  const {up,skirt,under,side,leaf}=result.shade501.patch
  const {plate,cloth,rib,wall}=result.lamp501.patch
  const {door,flute,paint,cart}=result.guest501.patch
  assert(skirt.mean>up.mean*1.10&&up.mean>side.mean*2.5&&skirt.mean>under.mean*1.2)
  assert(side.mean>leaf.mean*2&&result.dark506.patch.cold.mean<skirt.mean*.25)
  assert(cloth.mean>wall.mean*2&&rib.mean>plate.mean*1.5&&cloth.hi>cloth.lo*1.4)
  assert(flute.mean>paint.mean*3&&paint.mean>door.mean*2&&cart.mean>door.mean)
  writeFileSync(dir+'/meter.json',JSON.stringify(result,null,2))
  assert.deepEqual(issues,[])
}finally{await browser.close()}
