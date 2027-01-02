// Verify the recessed sash, projected daylight, opal shade and shuttered
// views through actual H+2 glass on the same offline GPU path.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {modules} from '../import.mjs'
import {launch,local,errors} from '../browser.mjs'
import {groups} from '../cameras.mjs'
import {details} from '../details.mjs'
import {installMeter} from './linear.mjs'
const args=process.argv.slice(2),low=args.includes('--low'),win=args.includes('--win')
const folder='checks/v7/facade'+(win?'-win':'')+(low?'-low':'')
mkdirSync(folder,{recursive:true})
const {build,measure,probeLayout,incidence,coatings,rooms,shellRows}=await modules(`
  export {build} from './src/v7/main/hotel'
  export {measure} from './src/v7/shared/survey'
  export {probeLayout,shellRows} from './src/v7/shared/probes'
  export {coatings} from './src/v7/main/coatings'
  export {incidence} from './src/v7/shared/incidence'
  export {rooms} from './src/v7/shared/world'`)
const hotel=measure(build),surfaces=hotel.parts.filter(p=>p.mat.reflectionBox)
const ground=surfaces.filter(p=>Math.abs(p.matrix.elements[13]-1.5575)<.001)
assert.equal(surfaces.length,336)
assert.equal(ground.length,36)
const capture=incidence(hotel),field=probeLayout(coatings.hotel,capture,true)
const {probe}=JSON.parse(readFileSync('assets/v7/main/hotel.json'))
assert.deepEqual(field,probe)
assert.equal(field.revision,5)
assert.equal(field.practicalRows,capture.rows)
assert.equal(field.height,2*capture.rows+shellRows+Math.ceil(field.positions.length/8)*48)
assert.equal(shellRows,462)
const c=rooms.court
function inCourt(x,z){return x>=c.l&&x<=c.right&&z>=c.t&&z<=c.b}
const centres=field.positions.filter(([x,,z])=>inCourt(x,z))
let farthest=0
for(const p of ground){
  const e=p.matrix.elements
  const [x,y,z]=e.slice(12,15)
  assert(Math.abs(Math.hypot(e[8],e[9],e[10])-.008)<.000001)
  const d=Math.min(...centres.map(([a,b,c,r])=>Math.hypot(a-x,b-y,c-z)/r))
  assert(d<.65,'No local reflection on a ground-floor pane')
  farthest=Math.max(farthest,d)
}
const first=surfaces[0],alias=first.mat
first.mat={...alias,reflectionBox:[-8,0,-16,11,15,1]}
assert.throws(()=>incidence(hotel),/Invalid static reflection box/)
first.mat=alias
console.log('Glazing',surfaces.length,'local captures',centres.length,'largest offset / radius',farthest)
const poses={seat188:details.find(d=>d.name==='seat188').q,
  ...Object.fromEntries(['porterCourt','eastVista','railCourt','guest501'].map(id=>[id,groups['H+2'][id]||details.find(d=>d.name===id).q]))}
const file='dist/POOL-03-V7.html'
const browser=await launch()
try{
  const report={farthest,frames:{},sweep:[]}
  const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
  const failed=errors(page)
  if(win)await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=>'Win32'}))
  await page.goto(local(file)+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA,null,{timeout:35000})
  await page.evaluate(installMeter)
  for(const [name,q] of Object.entries(poses)){
    const {image,inside,...r}=await page.evaluate(async ({name,q,save})=>{
      const a=poolQA
      await a.place('H+2',q.slice(0,6),q[7]||{},5,q[1]-(q[6]||0))
      await a.wait()
      const gl=document.querySelector('#screen').getContext('webgl2'),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
      const take=(enable)=>{
        a.facade(enable)
        const s=a.draw('clean'),p=new Uint8Array(w*h*4)
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,p)
        if(gl.getError())throw Error('GL readback failed')
        const m=inspectLight(name==='seat188'?{opal:[638,281,675,304],glass:[359,328,399,441]}:{})
        return {s,p,m,img:save?a.image():null}
      }
      // Settle a newly visible trolley before switching any optics.
      // Check both directions, including a repeated control frame.
      a.draw('clean');a.draw('clean');a.draw('clean')
      const off=take(false),on=take(true)
      if(name==='guest501'){
        const c=take(true),d=take(false)
        let values=[0,0,0]
        for(let j=0;j<w*h*4;j++){
          values[0]+=+(off.p[j]!==on.p[j])
          values[1]+=+(on.p[j]!==c.p[j])
          values[2]+=+(c.p[j]!==d.p[j])
        }
        if(values.some(x=>x!==0))throw Error('Outside the glazed court '+JSON.stringify(values))
      }
      let count=0,peak=0
      const n=w*h
      for(let i=0;i<4*n;i+=4){
        const d=Math.abs(on.p[i+1]-off.p[i+1])
        count+=+(d>3)
        peak=Math.max(peak,d)
      }
      const stats={}
      if(name==='seat188'){
        for(const [key,box] of Object.entries({opal:[638,281,675,304],glass:[359,328,399,441]})){
          const [l,t,r,b]=box.map(x=>Math.round(x*w/1152))
          const vals=[]
          for(let j=t;j<b;j++)for(let x=l;x<r;x++){
            const k=4*(w*(h-j-1)+x)
            vals.push(Math.min(on.p[k],on.p[k+1],on.p[k+2]))
          }
          vals.sort((x,y)=>x-y)
          stats[key]=[.05,.5,.95].map(f=>vals[Math.floor(f*vals.length)])
        }
      }
      const snap=s=>({calls:s.gpu.calls,faces:s.gpu.triangles,pass:s.courtPass,pose:s.pose})
      return {count,peak,n,stats,off:off.m.patch,on:on.m.patch,hot:on.m.hot,base:snap(off.s),withGlass:snap(on.s),
        image:on.img,inside:off.img}
    },{name,q,save:args.includes('--images')})
    for(const [suffix,data] of [['off',inside],['clean',image]])if(data)writeFileSync(folder+'/'+name+'-'+suffix+'.png',Buffer.from(data.split(',')[1],'base64'))
    report.frames[name]=r
    console.log(name,r.count,r.peak,r.n,JSON.stringify(r.stats),JSON.stringify(r.on))
    assert.equal(r.hot,0)
    if(name==='guest501'){
      assert.equal(r.count,0,'Out-of-room glass changed')
      assert.equal(r.peak,0)
    }else{
      assert(r.count>r.n*.03,'No readable facade on '+name)
      if(name==='seat188'){
        const [shade,,light]=r.stats.opal
        const [dark,centre,sky]=r.stats.glass
        assert(shade>156&&light<233&&light-shade>=4,'Clipped opal globe')
        assert(centre>15&&sky-dark>10&&sky<66,'Unreadable unlit bay')
        const {on,off}=r
        assert(on.glass.mean>off.glass.mean*1.2&&on.glass.mean<.024)
        const skyReturn=on.opal.mean-off.opal.mean
        assert(skyReturn>.003&&skyReturn<.049,'Skylight reflection on the globe')
        assert(on.opal.peak<.419&&on.opal.peak>1.25*on.opal.mid,'Globe has lost the upper gloss')
      }
    }
    assert.deepEqual(r.base,r.withGlass,'Camera, passes or submitted geometry changed')
  }
  report.sweep=await page.evaluate(async()=>{
    const a=poolQA,samples=[]
    for(let j=0;j<27;j++){
      await a.place('H+2',[6.32+j*.037,1.58,-6.71,8.885,1.552,-15.069],{},5)
      await a.wait()
      const s=a.draw('clean')
      const patch=inspectLight({unlatched:[566,410,586,454]})
      samples.push([s.pose.x,s.pose.z,patch.patch.unlatched.mean,patch.patch.unlatched.ripple,s.gpu.calls])
    }
    return samples
  })
  const values=report.sweep.map(s=>s[2])
  const hop=Math.max(...values.slice(1).map((v,i)=>Math.abs(v-values[i])))
  console.log('Traverse',report.sweep[0],report.sweep.at(-1),'max jump',hop)
  const [x0,z0]=report.sweep[0],[x1,z1]=report.sweep.at(-1)
  assert(Math.abs(Math.abs(x1-x0)-.962)<1e-5&&Math.abs(z1-z0)<1e-5)
  assert(hop<.0012&&Math.min(...values)>.002&&Math.max(...values)<.028,'Sudden jump on lateral travel')
  report.hop=hop
  writeFileSync(folder+'/measure.json',JSON.stringify(report,null,2))
  assert.deepEqual(failed,[])
}finally{await browser.close()}
