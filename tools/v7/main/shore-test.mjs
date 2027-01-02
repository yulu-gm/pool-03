// Measured in floor-local metres, then again through the live 4:3 lens.
// --play, --low, --win, --images. Optional --target=path --survey for a
// previous build that does not have an independent sea pass yet.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {Vector3} from 'three'
import {launch,local,errors} from '../browser.mjs'
import {modules} from '../import.mjs'
import {groups} from '../cameras.mjs'
const {measure,castsMesh,frame,build,berth,moonRay,oceanHeight,basinHeight}=await modules(`
  export {build} from './src/v7/main/moon'
  export {berth} from './src/v7/main/moon/horizon'
  export {moonRay} from './src/v7/main/moon/night'
  export * from './src/v7/main/moon/apertures'
  export {frame} from './src/v7/shared/world'
  export {measure} from './src/v7/shared/survey'
  export {castsMesh} from './src/v7/shared/charts'`)
const {parts}=measure(build)
const cut=parts.filter(p=>p.mat.mark?.key.startsWith('00:limestone:'))
assert.equal(cut.length,8*29)
let prev=null,gaps=0
for(const stone of cut){
  assert(castsMesh(stone))
  const ends=s=>[-.5,.5].map(t=>new Vector3(s,0,t).applyMatrix4(stone.matrix))
  const start=ends(.5)
  if(prev&&start.some((x,i)=>x.distanceTo(prev[i])>1e-5))gaps++
  prev=ends(-.5)
}
assert.equal(gaps,7)
const gap=Math.abs(berth.offset[1])-(berth.beam+berth.pier)*.5
assert(gap>.34&&gap<.5)
assert(Math.abs(basinHeight-oceanHeight-1.77)<1e-6)
const f=frame('00'),ray=new Vector3(...f.world(...moonRay)).sub(new Vector3(...f.world(0,0,0)))
assert(ray.distanceTo(new Vector3(-moonRay[2],moonRay[1],moonRay[0]))<1e-6)
console.log(cut.length,'dressed soffits, 8 arches, fender gap',gap.toFixed(3),'m, 1.770m level difference')

const args=process.argv.slice(2),low=args.includes('--low'),win=args.includes('--win')
const target=args.find(s=>s.startsWith('--target='))?.slice(9)||'dist/POOL-03-V7.html'
const survey=args.includes('--survey'),images=args.includes('--images')
if(!images&&!args.includes('--play'))process.exit(0)
const dir='checks/v7/shore'+(survey?'-before':'')+(low?'-low':win?'-win':'')
mkdirSync(dir,{recursive:true})
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
  const faults=errors(page)
  if(win)await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=>'Win32'}))
  await page.goto(local(target)+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA)
  await page.evaluate(()=>{
    const gl=document.querySelector('#screen').getContext('webgl2')
    const fb=gl.createFramebuffer()
    // Capture the sensor input before metering and automatic gain.
    window.readRect=(cx,cy,rw,rh)=>{
      const {hdr,width,height,scene}=poolQA.sensorInput()
      const data=hdr?new Float32Array(rw*rh*4):new Uint8Array(rw*rh*4)
      const last=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb)
      gl.framebufferTexture2D(gl.READ_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,scene,0)
      const px=Math.round(cx*width-rw*.5),py=Math.round((1-cy)*height-rh*.5)
      gl.readPixels(px,py,rw,rh,gl.RGBA,hdr?gl.FLOAT:gl.UNSIGNED_BYTE,data)
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,last)
      if(gl.getError()!==gl.NO_ERROR)throw Error('Cannot sample scene')
      return {data,px,py,width,height,hdr}
    }
    window.measureDisk=()=>{
      const {data,px,py,width,height,hdr}=readRect(.5,.5,190,110)
      let x=0,y=0,n=0
      for(let i=0;i<data.length;i+=4){
        if(data[i+1]<(hdr?.61:196))continue
        x+=px+((i/4)%190)+.5-width*.5
        y+=height*.5-py-Math.floor(i/760)-.5;n++
      }
      return {x:x/n,y:y/n,n}
    }
  })
  const arc=await page.evaluate(async([rx,ry,rz])=>{
    const a=poolQA,x=13.941,z=-4.779,y=1.58
    await a.place('00',[x,y,z,x+rx*15,y+ry*15,z+rz*15],{},5,y)
    a.stabilize()
    const list=[]
    for(let i=0;i<41;i++){
      if(i)await a.step(1,{right:1})
      const s=a.draw('clean')
      list.push({...measureDisk(),sx:s.local.x,sz:s.local.z,sea:s.seaActive,programs:s.programs})
    }
    return list
  },moonRay)
  const span=Math.hypot(arc.at(-1).sx-arc[0].sx,arc.at(-1).sz-arc[0].sz)
  const delta=arc.reduce((n,b)=>Math.max(n,Math.hypot(b.x-arc[0].x,b.y-arc[0].y)),0)
  console.log('Moon',arc[0],arc.at(-1),'axis delta',delta.toFixed(3),'px over',span.toFixed(3),'m')
  // At the far sill a static frustum rejects a 62 m high cap just
  // before it enters the image. Check both the direct and mirrored edges
  // against unrestricted geometry. Toggle the sea pass independently so
  // its reflected sky is tested even if the direct view is correct.
  const horizons={}
  const apertures={
    landing:[13.959,1.58,-13.834,33.959,1.58,-13.834],
    sill:[15.08,1.58,-13.85,35.08,1.58,-13.85],
    raised:[15.08,1.58,-13.85,35.08,1.78,-13.85],
    dipped:[15.08,1.58,-13.85,35.08,1.38,-13.85],
    return:[7.19,1.58,14.56,7.19,1.58,34.56],
  }
  for(const [name,q] of Object.entries(apertures)){
    const result=await page.evaluate(async q=>{
      const a=poolQA
      await a.place('00',q,{},5)
      function pair(cull,sea){
        a.culling(cull);a.coast(sea)
        const s=a.draw('clean')
        const {width:w,height:h,hdr}=a.sensorInput(),band=Math.floor(h/8),t=band/(2*h)
        return {sky:readRect(.5,t,w,band).data,sea:readRect(.5,1-t,w,band).data,
          hdr,active:s.seaPass,gpu:s.gpu.triangles}
      }
      const dry=pair(false,false),ref=pair(false,true),img=pair(true,true)
      const difference=(a,b)=>{
        let n=0
        for(let i=0;i<a.length;i+=4)
          if(Math.abs(a[i+1]-b[i+1])>(img.hdr?.0005:1))n++
        return n
      }
      return {direct:difference(img.sky,ref.sky),reflected:difference(img.sea,ref.sea),
        seaPixels:difference(dry.sea,ref.sea),pass:img.active,triangles:img.gpu}
    },q)
    horizons[name]=result
    console.log('00 sky',name,...Object.values(result))
    if(images&&name==='sill')for(const flag of [false,true]){
      const bytes=await page.evaluate(flag=>{
        poolQA.culling(flag);poolQA.draw('clean')
        return poolQA.image().split(',')[1]
      },flag)
      writeFileSync(dir+'/sill-'+(flag?'normal':'reference')+'.png',Buffer.from(bytes,'base64'))
    }
    if(!survey){
      assert(result.direct<8,name+' cropped sky')
      assert(result.reflected<8,name+' cropped sea reflection')
      assert(result.pass,name+' missing shore pass')
    }
  }
  if(!survey)assert(horizons.sill.seaPixels>500,'No reflected sky at the far sill')
  const frames=[]
  if(!survey)for(const name of ['moon','dip','distantPier','lowTide','seaFoam','beyondCord','camera','across','clock','steps','offshore','spring00','seawall','cord']){
    const q=groups['00'][name]
    const {on,off,...r}=await page.evaluate(async([q,images])=>{
      const a=poolQA
      await a.place('00',q.slice(0,6),{},5,q[1]-(q[6]||0))
      const capture=flag=>{
        a.coast(flag)
        const s=a.draw('clean')
        const {width,height}=a.sensorInput()
        const {data,hdr}=readRect(.5,.5,width,height)
        return {data,hdr,s,png:images?a.image():null}
      }
      const b=capture(false)
      a.culling(false)
      const uncropped=capture(true)
      a.culling(true)
      const f=capture(true),s=f.s
      let n=0,peak=0,min=1e6,max=0,errors=0
      for(let i=0;i<f.data.length;i+=4){
        const delta=Math.abs(f.data[i+1]-b.data[i+1])
        if(Math.abs(f.data[i+1]-uncropped.data[i+1])>(f.hdr?.001:1))errors++
        if(delta<(f.hdr?.00092:3))continue
        n++;peak=Math.max(peak,delta)
        const y=Math.floor(i/(4*s.w))
        min=Math.min(min,s.h-1-y);max=Math.max(max,s.h-1-y)
      }
      return {n,peak,min,max,errors,area:s.seaArea,passes:s.passCount,coast:s.seaActive,interior:b.s.passCount,
        calls:s.gpu.calls,extra:s.gpu.triangles-b.s.gpu.triangles,off:b.png,on:f.png}
    },[q,images])
    console.log(name,r.passes,+r.coast,r.n,r.extra,r.area.toFixed(3),r.errors)
    if(images&&r.coast)for(const [label,data]of [['on',on],['off',off]])
      writeFileSync(dir+'/'+name+'-'+label+'.png',Buffer.from(data.split(',')[1],'base64'))
    frames.push({name,...r})
  }
  const rest=survey?null:await page.evaluate(async q=>{
    const a=poolQA
    await a.place('00',q,{},4,q[1])
    a.stabilize()
    const from=a.draw('clean')
    for(let i=0;i<48;i++){await a.step(1);a.draw('clean',false,false)}
    const stand=a.state()
    await a.step(8,{right:-.75})
    const move=a.draw('clean',false,false)
    return {rest:stand.seaDraws-from.seaDraws,move:move.seaDraws-stand.seaDraws}
  },groups['00'].lowTide)
  writeFileSync(dir+'/measure.json',JSON.stringify({arc,delta,span,frames,rest,horizons},null,2))
  if(!survey){
    console.log('idle / motion',rest)
    assert(span>1.08&&delta<.45&&arc.every(x=>x.n>8&&x.sea&&x.programs===arc[0].programs))
    assert(rest.rest<=1&&rest.move===1)
    for(const s of frames){
      assert.equal(s.passes,s.interior+Number(s.coast))
      assert(s.errors<8,s.name+' reflection crop drift in the raw scene')
      if(['moon','dip','distantPier'].includes(s.name))assert(s.passes===2&&s.n>70,s.name)
      if(['beyondCord','across'].includes(s.name))assert(s.interior===1&&!s.coast,s.name)
      if(['camera','spring00'].includes(s.name))assert.equal(s.passes,0,s.name)
      if(!s.coast)assert.equal(s.n,0,s.name)
    }
  }
  assert.deepEqual(faults,[])
}finally{await browser.close()}
