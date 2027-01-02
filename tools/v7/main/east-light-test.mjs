// Measured beneath the six actual lamp centres. Sample a square of the
// same carpet at the same incidence from each station, in linear light,
// upstream of the iris, shoulder curve, white balance and tape emulation.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {launch,local,errors} from '../browser.mjs'
import {modules} from '../import.mjs'
import {installMeter} from './linear.mjs'
const args=process.argv.slice(2),win=args.includes('--win'),low=args.includes('--low')
const label=args.find(x=>x.startsWith('--out='))?.slice(6)||('east-light'+(win?'-win':'')+(low?'-low':''))
const target=args.find(x=>x.startsWith('--target='))?.slice(9)||'dist/POOL-03-V7.html'
assert(/^[\w-]+$/.test(label))
const dir='checks/v7/'+label
mkdirSync(dir,{recursive:true})
const {measure,frame,build,hallLights}=await modules(`
  export {measure} from './src/v7/shared/survey'
  export {frame} from './src/v7/shared/world'
  export {build} from './src/v7/main/office'
  export {hallLights} from './src/v7/main/structure/ceiling'`)
const s=measure(build),floor=frame('L0')
const boxes=s.parts.filter(p=>p.kind==='box'&&p.moving<0).map(p=>{
  const m=p.matrix.elements
  return {x:m[12],y:m[13],z:m[14],w:m[0],h:m[5],d:m[10]}
})
const near=(a,b)=>Math.abs(a-b)<.00001
const pans=boxes.filter(p=>near(p.w,.586)&&near(p.d,1.195)&&near(p.y,3.138))
const runners=boxes.filter(p=>near(p.w,.022)&&near(p.y,3.147)&&p.d>1.2)
const beams=s.solids.filter(p=>p.id==='ceiling:beam')
assert.equal(pans.length,107)
assert.equal(beams.length,8)
let bearings=0
for(const p of pans){
  for(const side of [-1,1]){
    const rail=runners.filter(a=>near(a.x,p.x+side*.3048)&&Math.abs(a.z-p.z)<(a.d-p.d)/2)
    assert.equal(rail.length,1,'missing support at '+[p.x,p.z,side])
    assert(near(Math.abs(rail[0].x-p.x)-(rail[0].w+p.w)/2,.0008))
    bearings++
  }
  for(const b of beams)assert(Math.abs(b.x-p.x)>(p.w+b.w)/2||Math.abs(b.z-p.z)>(p.d+b.d)/2)
}
const posts=s.solids.filter(p=>p.id==='desk:column')
for(const b of beams){
  assert(b.y-b.h/2>2.68&&near(b.y+b.h/2,3.118))
  for(const side of [-1,1]){
    const z=b.z+side*b.d/2
    assert(near(z,-3.5)||near(z,5.9)||posts.some(p=>near(b.x,p.x)&&near(z,p.z-side*p.d/2)))
  }
}
const fittings=s.lights.filter(l=>l.id?.startsWith('hall:')&&near(l.z,1.2))
assert.deepEqual(fittings.map(l=>l.circuit),[1,2,3,4,5,6])
for(const [i,l] of fittings.entries())assert(near(l.x,hallLights[i])&&l.distribution==='prism')
console.log(pans.length+' pans, '+bearings+' supports, '+beams.length+' encased beam segments')
if(args.includes('--structure'))process.exit()
const browser=await launch(),results=[]
try{
  const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
  const bad=errors(page)
  if(win)await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=>'Win32'}))
  await page.goto(local(target)+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA)
  await page.evaluate(installMeter)
  for(const [i,x] of hallLights.entries()){
    const q=[x-1.255,1.58,1.2,x,0,1.2]
    const aim=floor.world(x,.001,1.2)
    for(const mode of ['clean','clay']){
      const data=await page.evaluate(async({q,aim,mode,art})=>{
        if(mode==='clean')await poolQA.place('L0',q,{},4,q[1])
        poolQA.draw(mode)
        const {projection:m}=poolQA.sensorInput()
        const [x,y,z]=aim
        const v=k=>x*m[k]+y*m[k+4]+z*m[k+8]+m[k+12]
        const u=576*(1+v(0)/v(3)),t=432*(1-v(1)/v(3))
        const {patch,hot,peak}=inspectLight({swatch:[u-61,t-57,u+61,t+57]})
        return {patch:patch.swatch,hot,peak,u,t,png:art?poolQA.image():null}
      },{q,aim,mode,art:args.includes('--images')})
      const {png,...sample}=data
      if(png)writeFileSync(dir+'/'+i+'-'+mode+'.png',Buffer.from(png.split(',')[1],'base64'))
      results.push({i,x,mode,...sample})
      assert(!sample.hot&&sample.peak<8&&sample.patch.lo>.002)
    }
  }
  writeFileSync(dir+'/report.json',JSON.stringify(results,null,2))
  assert.deepEqual(bad,[])
  for(const mode of ['clay','clean']){
    const row=results.filter(x=>x.mode===mode).map(x=>x.patch)
    const stops=[0,2,4].map(i=>Math.log2(row[i].mean/row[i+1].mean))
    console.log(mode,row.map(p=>p.mean).join(' '),'EV',stops.map(s=>s.toFixed(2)).join(' '),'weave',row.map(p=>p.ripple).join(' '))
    if(!args.includes('--survey')){
      assert(Math.min(...stops)>.34&&Math.max(...stops)>1.16)
      assert(row.every(p=>mode==='clean'?p.ripple>.017:p.ripple<.02))
    }
  }
}finally{await browser.close()}
