// Check the water-side triangles, including their shared vertices. A
// top-down screenshot cannot detect a decal disappearing into a chord.
import {launch,local,errors} from '../browser.mjs'
import {modules} from '../import.mjs'
import {installMeter} from './linear.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {sampleDepth} from './read-depth.mjs'
const {T,frame,measure,build,liquidId,refractionMesh,waters}=await modules(`
  export * as T from 'three'
  export {frame} from './src/v7/shared/world'
  export {measure} from './src/v7/shared/survey'
  export {build} from './src/v7/main/pools'
  export {waters} from './src/v7/main/pools/data'
  export * from './src/v7/main/pools/optics'
`)
const args=process.argv.slice(2),low=args.includes('--low'),win=args.includes('--win')
const {l,r,t,b,bottom,level}=waters.sun,pitch=.1016
const y=bottom+1.58
const shots={}
for(const [prefix,u,v] of [['d1',31.8,5.2],['d2',31.8,9.2],['stripes',33.379,7.2],['line',25,3.6]]){
  for(const [i,[dx,dz]] of [[-.56,-.45],[.97,-.03],[0,.271],[.266,.761],[-.84,.292],[-1,.67],[.63,.32],[.19,-.171],[-.223,.181]].entries()){
    const x=u+dx,z=v+dz,air=y-level,water=level-bottom,d=Math.hypot(dx,dz)
    if(x>r-.36)continue
    let lo=0,hi=d
    for(let j=0;j<64;j++){
      const s=(lo+hi)*.5
      if(.7502*s/Math.hypot(s,air)>(d-s)/Math.hypot(d-s,water))hi=s
      else lo=s
    }
    shots[prefix+i]=[x,y,z,u,level-air*(d-lo)/lo,v,bottom,{},1.88]
  }
}
if(args.includes('--camera-list')){console.log(JSON.stringify(shots));process.exit()}
const {parts}=measure(build)
const box=parts.filter(p=>{
  const e=p.matrix.elements
  return p.kind==='box'&&liquidId(p,'P−1')===1&&Math.abs(e[0])>17&&e[10]>15&&Math.abs(e[13]+e[5]/2-bottom)<1e-5
})
assert.equal(box.length,1)
const g=refractionMesh(box[0],new T.BoxGeometry(),1),ix=g.index.array
const {position:pos,color}=g.attributes
const exact=(a,b,tol=.00001)=>assert(Math.abs(a-b)<tol,[a,b])
const pts=Array.from({length:pos.count},(_,i)=>{
  const p=new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(box[0].matrix)
  exact(p.y,bottom)
  return [p.x,p.z]
})
const edges=new Map(),degree=new Map()
function side(a,b,blue){
  const id=[a.join(),b.join()].sort().join('/')
  if(!edges.has(id))edges.set(id,{a,b,n:0,ink:0})
  const e=edges.get(id);e.n++;e.ink+=blue
}
let area=0,dark=0,trim=0,border=0
for(let i=0;i<ix.length;i+=3){
  const ids=[ix[i],ix[i+1],ix[i+2]],[a,c,d]=ids.map(i=>pts[i])
  const area2=(c[1]-a[1])*(d[0]-a[0])-(c[0]-a[0])*(d[1]-a[1])
  assert(area2>1e-9)
  const x=(a[0]+c[0]+d[0])/3,z=(a[1]+c[1]+d[1])/3
  const band=Number(color.getX(ids[0])<.5)
  for(const id of ids)exact(color.getX(id),color.getX(ids[0]))
  const I=Math.floor(x/pitch),J=Math.floor(z/pitch)
  assert.equal(band,Number(I>=198&&I<329&&[35,70,106].some(v=>Math.abs(v-J)<=((I===198||I===328)?4:0))))
  assert(![5.2,9.2].some(v=>Math.abs(x-31.8)<.234&&Math.abs(z-v)<.174))
  area+=area2*.5;dark+=area2*.5*band
  side(a,c,band);side(c,d,band);side(d,a,band)
}
for(const {a,b:c,n,ink} of edges.values()){
  assert(n===1||n===2,'Overlapping triangle')
  const dist=Math.hypot(a[0]-c[0],a[1]-c[1])
  if(n===2){
    if(ink===1){
      trim+=dist
      for(const k of [0,1])if(a[k]===c[k])exact(a[k]/pitch,Math.round(a[k]/pitch))
    }
    continue
  }
  border+=dist
  for(const p of [a,c])degree.set(p.join(),(degree.get(p.join())||0)+1)
}
for(const n of degree.values())assert.equal(n,2,'T junction')
exact(area,(r-l)*(b-t)-2*.468*.348)
exact(border,2*(r-l+b-t)+4*(.468+.348))
exact(dark,3*(131+2*8)*pitch**2)
exact(trim,3*(2*131+2+4*8)*pitch,.00004)
// Locate the actual bars and backing by world transform. Every slot
// must expose the well when viewed between its two cross braces.
let slots=0
for(const z of [5.2,9.2]){
  const local=parts.filter(p=>{
    const e=p.matrix.elements
    return p.kind==='box'&&Math.abs(e[12]-31.8)<.241&&Math.abs(e[14]-z)<.19&&Math.abs(e[13]-bottom)<.05
  }).map(p=>p.matrix.elements)
  function surface(x,v){
    return Math.max(...local.filter(e=>Math.abs(e[12]-31.8-x)<e[0]/2&&Math.abs(e[14]-z-v)<e[10]/2)
      .map(e=>e[13]+e[5]/2-bottom))
  }
  exact(surface(.02,0),.0036)
  for(const side of [-1,1])for(let i=-7;i<7;i++){
    const x=(i+.5)*.028875
    for(const gap of [-.0065,0,.0065]){
      exact(surface(x+gap,side*.059),-.028)
      exact(surface(x+gap,side*.093),-.0082)
      exact(surface(x+gap,side*.126),-.028)
    }
    for(const k of [-.007,.007])exact(surface(x+k,side*.063),.0036)
    slots++
  }
}
console.log('03 bed',{triangles:ix.length/3,area,dark,trim,border,slots})
if(!args.includes('--play')&&!args.includes('--images'))process.exit()
const path='checks/v7/bed03'+(low?'-low':win?'-win':'')
mkdirSync(path,{recursive:true})
writeFileSync(path+'/cameras.json',JSON.stringify(shots,null,2))
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
  if(win)await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=>'Win32'}))
  const failed=errors(page)
  await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA)
  await page.evaluate(installMeter)
  const heights=[],record={}
  const p=frame('P−1')
  for(const [name,q] of Object.entries(shots)){
    const entry=await page.evaluate(async q=>{
      const a=poolQA
      await a.place('P−1',q.slice(0,6),q[7],5,q[1]-q[6])
      await a.wait()
      await a.step(96,{zoom:q[8]})
      const r=a.draw('clean'),m=inspectLight({centre:[502,389,650,475]})
      return {local:r.local,y:r.y,ground:r.ground,under:r.under,hot:m.hot,dark:m.dark,patch:m.patch.centre}
    },q)
    assert.equal(entry.ground,'03-pan')
    exact(entry.local.x,q[0],.0002);exact(entry.local.z,q[2],.0002)
    exact(entry.local.y,bottom,.0002)
    assert(!entry.under&&!entry.hot&&entry.dark<.001,JSON.stringify([name,entry]))
    const d=await page.evaluate(sampleDepth)
    const projection=new T.Matrix4().fromArray(d.projection),inv=projection.clone().invert()
    const reference=bottom+(name[0]==='d'?.0036:0)
    const values=d.values.map((z,i)=>{
      const v=new T.Vector3(((i%7)-2.5)*2/d.w,(Math.floor(i/7)-2.5)*2/d.h,z*2-1).applyMatrix4(inv)
      const pc=new T.Vector3(...p.world(...q.slice(0,3)))
      const cos=pc.sub(v).normalize().y,eta=.7502
      const ty=level-(level-reference)*eta*cos/Math.sqrt(1-eta*eta*(1-cos*cos))
      const mm=(v.y-p.oy-ty)*1000
      const c=v.clone();c.y=ty+p.oy;c.applyMatrix4(projection);v.applyMatrix4(projection)
      return {mm,delta:.5*Math.hypot((c.x-v.x)*d.w,(c.y-v.y)*d.h)}
    })
    const actual={mm:values.map(v=>v.mm).sort((a,b)=>a-b)[24],delta:Math.max(...values.map(v=>v.delta))}
    record[name]={...entry,...actual}
    heights.push(actual)
    console.log(name,actual.mm.toFixed(3),actual.delta.toFixed(3),entry.patch.mid,entry.patch.hi)
    if(args.includes('--images'))for(const mode of ['clean','clay','dv']){
      const bytes=await page.evaluate(mode=>{
        poolQA.draw(mode)
        return mode==='dv'?null:poolQA.image().split(',')[1]
      },mode)
      const file=path+'/'+name+'-'+mode+'.png'
      if(bytes)writeFileSync(file,Buffer.from(bytes,'base64'))
      else await page.screenshot({path:file})
    }
  }
  const passes=await page.evaluate(async({bottom})=>{
    const a=poolQA,walks=[]
    for(const [x,z,tx,tz] of [[29.3,5.2,33.59,5.2],[33.63,9.2,29.32,9.2],[31.8,3.07,31.8,11.74],[33.36,12,33.36,2.45]]){
      const y=bottom+1.58
      await a.place('P−1',[x,y,z,tx,y-.81,tz],{},4,1.58)
      await a.wait()
      let steps=0,dist=0,sx=x,sz=z
      const D=Math.hypot(tx-x,tz-z)
      while(steps<800&&dist<D){
        const s=await a.step(1,{forward:1})
        const jump=Math.hypot(s.local.x-sx,s.local.z-sz)
        if(jump>.085||s.under||s.ground!=='03-pan'||Math.abs(s.local.y-bottom)>.0002)throw Error('floor snag '+JSON.stringify([s.local,jump,s.ground]))
        dist+=jump;steps++;sx=s.local.x;sz=s.local.z
        if(!(steps%31))a.draw('clean')
      }
      walks.push({steps,dist,gap:Math.hypot(tx-sx,tz-sz)})
    }
    return walks
  },{bottom})
  writeFileSync(path+'/data.json',JSON.stringify({record,passes},null,2))
  assert.equal(heights.length,35)
  const maxMm=Math.max(...heights.map(a=>Math.abs(a.mm))),maxPx=Math.max(...heights.map(a=>a.delta))
  console.log(heights.length*49,'raw samples, maximum median height (mm) and reprojection error (px)',maxMm,maxPx)
  assert(maxMm<1.2&&maxPx<.8,'apparent depth at the lane or cover')
  for(const name of ['line0','stripes0','stripes2']){
    const {lo,hi}=record[name].patch
    assert(hi>lo*1.48,name+' lost its dark tiles')
  }
  for(const r of passes)assert(r.gap<.086,JSON.stringify(r))
  assert.deepEqual(failed,[])
  console.log('35 sightlines through water, 4 walks',passes)
}finally{await browser.close()}
