import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {launch,local,errors} from '../browser.mjs'
import {groups} from '../cameras.mjs'
import {installMeter} from './linear.mjs'
const args=process.argv.slice(2),low=args.includes('--low'),win=args.includes('--win')
const label=args.find(s=>s.startsWith('--out='))?.slice(6)||('pleats'+(low?'-low':win?'-win':''))
assert(/^[\w-]+$/.test(label))
const dir='checks/v7/'+label,file=args.find(s=>s.startsWith('--target='))?.slice(9)||'dist/POOL-03-V7.html'
const size=1152
mkdirSync(dir,{recursive:true})
// Read the actual delivered pixels. The old DV lens and the clean view
// cover slightly different rectangles at the same camera pose. Integrate
// vertically before measuring contrast across the repeated folds.
async function transmission(p,rect){
  const [x,y,width,height]=rect
  const png=await p.screenshot({clip:{x,y,width,height}})
  return p.evaluate(async([uri,box])=>{
    const im=new Image()
    im.src=uri
    await im.decode()
    const [,,w,h]=box,c=document.createElement('canvas')
    c.width=w;c.height=h
    const g=c.getContext('2d')
    g.drawImage(im,0,0)
    const {data}=g.getImageData(0,0,w,h)
    const columns=new Float64Array(w)
    for(let i=0;i<w*h;i++)columns[i%w]+=(.2126*data[4*i]+.7152*data[4*i+1]+.0722*data[4*i+2])/h
    const mean=columns.reduce((a,b)=>a+b)/w
    const sigma=Math.sqrt(columns.reduce((a,b)=>a+(b-mean)**2,0)/w)
    const step=columns.reduce((a,b,i)=>a+(i?Math.abs(b-columns[i-1]):0),0)/(w-1)
    return {box,mean,sigma,step}
  },['data:image/png;base64,'+png.toString('base64'),rect])
}
const browser=await launch()
try{
  const p=await browser.newPage({viewport:{width:size,height:size*.75},offline:true,reducedMotion:'no-preference'})
  const issues=errors(p)
  if(win)await p.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=>'Win32'}))
  await p.goto(local(file)+'?qa'+(low?'&low':''))
  await p.waitForFunction(()=>window.poolQA)
  await p.evaluate(installMeter)
  const locations=groups['H+2']
  const shots={
    shade501:{up:[546,254,605,317],skirt:[542,374,609,427],under:[548,521,605,573],
      arm:[568,531,584,554],left:[523,531,545,554],right:[607,531,629,554],side:[760,375,828,469],leaf:[267,400,352,504]},
    silk501:{},
    lamp501:{plate:[422,392,454,463],rib:[493,420,666,449],cloth:[525,332,627,428],wall:[286,365,356,522]},
    guest501:{door:[191,418,289,527],flute:[657,310,707,362],paint:[805,296,883,418],cart:[779,593,847,664]},
    dark506:{cold:[541,357,609,425]},
    latch501:{},hallway:{},
  }
  const result={}
  const step=async(id,mode='clean')=>p.evaluate(async([q,mode,patch])=>{
    await poolQA.place('H+2',q.slice(0,6),{},5,q[1])
    await poolQA.wait()
    const s=poolQA.draw(mode)
    return {light:inspectLight(patch),meta:[s.samples,s.programs,s.gpu.calls,s.gpu.triangles]}
  },[locations[id],mode,shots[id]])
  for(const [id]of Object.entries(shots)){
    const {light:l,meta}=await step(id)
    // The extinguished 506 fitting just reaches the 0.05 linear floor.
    // Check the representable value on the fallback sRGB8 framebuffer.
    const code=Math.round((1.055*.05**(1/2.4)-.055)*255)
    const floor=id==='dark506'&&!l.hdr?((code/255+.055)/1.055)**2.4:.05
    assert(l.dark<.09&&l.ev>0&&l.peak>=floor&&l.hot===0,id+' clipped shadow or HDR outlier')
    console.log(id,l.ev,l.peak,...Object.entries(l.patch).map(([k,q])=>k+' '+q.mean+' ('+q.lo+'–'+q.hi+')'))
    result[id]={...l,meta}
    if(id==='guest501'){
      const clean=await transmission(p,[661,311,43,20])
      await p.evaluate(()=>poolQA.draw('dv'))
      const dv=await transmission(p,[668,299,49,22])
      result[id].folds={clean,dv}
      console.log('Upper pleats, mean / column sigma / step',...[clean,dv].map(q=>[q.mean,q.sigma,q.step].map(x=>x.toFixed(2)).join(' / ')))
    }
  }
  // Compare *scene-linear* diffuse response. Tone mapping and AGC could
  // otherwise hide a reversed wall lamp, a dead bulb or an over-bright disc.
  const {up,skirt,under,side,leaf,arm,left,right}=result.shade501.patch
  const {plate,cloth,rib,wall}=result.lamp501.patch
  const {door,flute,paint,cart}=result.guest501.patch
  const {clean,dv}=result.guest501.folds
  writeFileSync(dir+'/meter.json',JSON.stringify(result,null,2))
  assert(arm.mean<.84*Math.min(left.mean,right.mean),'missing shadow under the return arm')
  assert(clean.sigma>5&&clean.step>4&&dv.sigma>3.2&&dv.step>1.75&&dv.mean<248,'washed-out upper pleats')
  assert(skirt.mean>up.mean*1.10&&up.mean>side.mean*2.5&&skirt.mean>under.mean*1.2)
  const cold=result.dark506.patch.cold
  assert(side.mean>leaf.mean*2&&cold.mean<skirt.mean*.25)
  assert(cold.lo>.008&&cold.hi>cold.lo*1.15,'unlit 506 shade lost reflected light or detail')
  assert(cloth.mean>wall.mean*2&&rib.mean>plate.mean*1.5&&cloth.hi>cloth.lo*1.4)
  assert(flute.mean>paint.mean*3&&paint.mean>door.mean*2&&cart.mean>door.mean)
  assert.deepEqual(issues,[])
}finally{await browser.close()}
