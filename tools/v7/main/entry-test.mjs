// Decode the received production atlas in the active rendering context.
// A CPU-only test can miss a flipped, premultiplied or stale light map.
import {launch,local,errors} from '../browser.mjs'
import {groups} from '../cameras.mjs'
import {installMeter} from './linear.mjs'
import {modules} from '../import.mjs'
import assert from 'node:assert/strict'
const src=await modules("export {waters,sunDir,sill03} from './src/v7/main/pools/data'")
const low=process.argv.includes('--low')
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
  const failed=errors(page)
  await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA,null,{timeout:40000})
  await page.evaluate(installMeter)
  const fields=await page.evaluate(async({q,pool,dir,sill})=>{
    const a=poolQA
    await a.place('P−1',q,{},5,q[1]);await a.wait();a.draw('clean')
    const {texture,width:w,height:h,rows}=a.waterEntry()
    if(!texture||w!==2048||rows<82)throw Error('Missing entry data')
    const gl=document.querySelector('#screen').getContext('webgl2')
    const last=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),fb=gl.createFramebuffer()
    const array=new Uint8Array(w*82*4)
    try{
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb)
      gl.framebufferTexture2D(gl.READ_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0)
      gl.readPixels(0,h-rows,w,82,gl.RGBA,gl.UNSIGNED_BYTE,array)
      if(gl.getError())throw Error('Entry texture cannot be read')
    }finally{gl.bindFramebuffer(gl.READ_FRAMEBUFFER,last);gl.deleteFramebuffer(fb)}
    // Project a receiver through both media. The encoded field is
    // incident power before Beer extinction, with 1 encoding darkness.
    const H=Math.hypot(...dir),cosA=dir[1]/H,eta=.7502
    const cosW=Math.sqrt(1-eta**2*(1-cosA**2))
    const wet=(pool.level-pool.bottom)*eta/(H*cosW)
    const s=(cosA-eta*cosW)/(cosA+eta*cosW),p=(eta*cosA-cosW)/(eta*cosA+cosW)
    const clear=1+Math.round(254*6.13*cosA*(1-.5*(s*s+p*p)))
    let lo=256,hi=0,deep=0,soft=0,lit=0,independent=0,escaped=0,clean=0,conform=0
    let gaps=0,day=0,shade=0,faint=0,mist=0,blocked=0,unexplained=0,front=0,back=0,centres=0,direct=0
    for(let y=0;y<82;y++)for(let x=0;x<w;x++){
      const i=4*(w*y+x)
      for(const c of [1,2,3]){
        if(x%512===0&&array[i+c]!==array[i+c+4])gaps++
        if(x%512===511&&array[i+c]!==array[i+c-4])gaps++
        if(y===0&&x>=512&&array[i+c]!==array[i+c+4*(80*w-512)])gaps++
        if(y===81&&x<1536&&array[i+c]!==array[i+c-4*(80*w-512)])gaps++
      }
      if(x%512===0||x%512===511||y===0||y===81)continue
      const u=(x%512-.5)/510,v=(Math.floor(x/512)*80+y-.5)/320
      const g=array[i+1],b=array[i+2]
      if(g===255)day++
      else if(g===0){shade++;if(b>6)mist++}
      else faint++
      if(v>.85)front+=b
      if(v<.15)back+=b
      // Project the cell centre toward the three architectural bays.
      // Only compare points safely away from the solar penumbra. Do
      // not reuse the light solver's planes, UVs, clipping or BVH.
      const X=pool.l+u*(pool.r-pool.l),Z=pool.t+v*(pool.b-pool.t)
      const energy=array[i+3]
      lo=Math.min(lo,energy);hi=Math.max(hi,energy)
      if(energy===1)deep++
      else if(energy>=clear-2)lit++
      else soft++
      // Refraction preserves the horizontal azimuth, so the sill and
      // rails can extinguish a lit patch between the two parallel planes
      // even where vertical framing is almost exactly aligned.
      if(energy>=clear-2&&g<5||g>250&&energy<3)independent++
      const ex=X+dir[0]*wet,ez=Z+dir[2]*wet
      const ix=Math.floor(510*(ex-pool.l)/(pool.r-pool.l))
      const iy=Math.floor(320*(ez-pool.t)/(pool.b-pool.t))
      if(ix>0&&ix<510&&iy>0&&iy<320){
        const gate=array[4*(ix+1+Math.floor(iy/80)*512+w*(iy%80+1))+1]
        if(gate===255||gate===0){
          clean++
          if(gate===255?energy>=clear-7:energy<8)conform++
        }
      }
      const wyBed=pool.level+(17.36-ez)*dir[1]/dir[2]
      if((ex>pool.r+.056||ez>pool.b+.056||wyBed<sill-.096)&&energy>1)escaped++
      const travel=(17.36-Z)/dir[2]
      const wx=X+travel*dir[0],wy=pool.level+travel*dir[1]
      const a=Math.min(...[20.373333,25.96,31.546667].map(x=>Math.abs(wx-x)))
      if(a>2.76||wy<sill-.09||wy>4.13){blocked++;if(g>0)unexplained++}
      if(a<.54&&wy>1.54&&wy<2.54){centres++;if(g>240)direct++}
    }
    return {bed:{lo,hi,clear,lit,soft,deep,independent,escaped,clean,conform},gaps,day,shade,faint,mist,blocked,unexplained,centres,direct,gradient:front/back}
  },{q:groups['P−1'].sunlight,pool:src.waters.sun,dir:src.sunDir,sill:src.sill03})
  console.log('Water entry',fields)
  assert.equal(fields.gaps,0)
  const {lo,hi,clear,lit,soft,deep,independent,escaped}=fields.bed
  assert.equal(lo,1)
  assert(Math.abs(hi-clear)<3,'Fresnel throughput changed')
  assert(lit>12000&&deep>24000&&soft>4800&&independent>2500,'Bed field missing or identical to water surface')
  assert(fields.bed.clean>85000&&fields.bed.conform>fields.bed.clean*.90,'Refracted centres fail to match the folded surface field')
  assert.equal(escaped,0,'Window frame bypass under water')
  assert.equal(fields.day+fields.shade+fields.faint,510*320)
  assert(fields.day>20000&&fields.shade>20000&&fields.faint>3900)
  assert(fields.blocked>10000&&fields.unexplained===0)
  assert(fields.centres>3300&&fields.direct>fields.centres*.96)
  assert(fields.mist>.84*fields.shade&&fields.gradient>2)
  for(const id of ['sunlight','pool','lane','well']){
    const result=await page.evaluate(async q=>{
      const a=poolQA
      await a.place('P−1',q.slice(0,6),q[7]||{},4.61,q[1]-(q[6]||0));await a.wait()
      function take(on){
        a.waterEntry(on)
        const state=a.draw('clean')
        let pixels
        const {peak,ev}=inspectLight({},false,(f,w,h)=>{pixels={f,w,h}})
        return {...pixels,peak,ev,calls:state.gpu.calls,programs:state.programs}
      }
      const ref=take(false),now=take(true),other=take(false)
      let delta=0,sky=0,drift=0
      for(let i=0;i<ref.f.length;i+=4){
        const d=Math.abs(now.f[i+2]-ref.f[i+2])+Math.abs(now.f[i+1]-ref.f[i+1])
        if(d>.009){delta++;if(i/(4*ref.w*ref.h)>.81)sky++}
        if(Math.abs(other.f[i+1]-ref.f[i+1])>.001)drift++
      }
      a.waterEntry(true)
      return {delta,sky,drift,peak:now.peak,ev:now.ev,calls:now.calls-ref.calls,programs:now.programs-ref.programs,area:now.w*now.h}
    },groups['P−1'][id])
    console.log(id,result)
    assert(result.peak>0&&result.peak<=8)
    for(const k of ['calls','programs','drift','sky'])assert.equal(result[k],0,id+' '+k)
    if(['sunlight','pool'].includes(id))assert(result.delta>.1*result.area)
    else assert.equal(result.delta,0)
  }
  // Oblique throw to the rescue-ring wall. A narrow direct solar
  // silhouette must not return upside down in the rippled reflection.
  const reflected=await page.evaluate(async q=>{
    const a=poolQA
    await a.place('P−1',q,{},5,q[1]);await a.wait()
    function lit(on){
      a.sunlight(on)
      const s=a.draw('clean')
      let capture
      inspectLight({},false,(p,w,h)=>{capture={p,w,h}})
      return {...capture,sign:s.solar}
    }
    const l=lit(false),r=lit(true)
    const changes=[]
    let maxDrop=0,err=0,x0=1e3,y0=1e3,x1=0,y1=0
    for(let y=Math.round(l.h*.303);y<l.h*.543;y++)for(let x=Math.round(l.w*.122);x<l.w*.34;x++){
      const id=4*(x+(l.h-y-1)*l.w)+1
      const difference=(l.p[id]-r.p[id])/Math.max(.025,l.p[id])
      maxDrop=Math.max(maxDrop,difference)
      if(difference>.017){
        changes.push(difference)
        x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)
      }
      if(difference<-.004)err++
    }
    return {maxDrop,count:changes.length,sum:changes.reduce((a,b)=>a+b,0),x0,y0,x1,y1,err,sign:r.sign}
  },[30.021,1.58,16.529,15.58,1.054,5.288])
  console.log('Backlit wall',reflected)
  assert.equal(reflected.sign,1)
  assert.equal(reflected.err,0)
  assert(reflected.count>1200&&reflected.maxDrop>.036&&reflected.maxDrop<.25)
  assert(reflected.x1-reflected.x0>34&&reflected.y1-reflected.y0>40)
  assert.deepEqual(failed,[])
}finally{await browser.close()}
