// Probe the packed transfer data and the actual WebGL frame. --play
// launches the offline build. --low also exercises the SDR fallback.
import {mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import * as T from 'three'
import assert from 'node:assert/strict'
import {modules} from '../import.mjs'
import {chartBuffer} from '../../../bake/v7/input.mjs'
import {launch,local,errors} from '../browser.mjs'
import {groups} from '../cameras.mjs'
import {installMeter} from './linear.mjs'
const src=await modules(`
  export {build} from './src/v7/main/moon'
  export {measure,emitterFrame} from './src/v7/shared/survey'
  export * from './src/v7/shared/charts'
  export {moonRay,moonIntensity,moonTint} from './src/v7/main/moon/night'
  export {physics} from './src/v7/shared/physics'
  export {frame} from './src/v7/shared/world'
  export {moonBasin} from './src/v7/main/moon/apertures'
`)
const s=src.measure(src.build),atlas=src.charts(s)
assert.equal(atlas.width,2048)
assert(atlas.returnRows>=82&&atlas.returnRows<atlas.height/4)
const lights=s.lights.filter(l=>l.throughWater)
assert.equal(lights.length,6)
assert.equal(lights.filter(l=>l.sunPower===0&&l.power>0&&!l.tintedSun).length,5)
const disc=lights.find(l=>l.tintedSun)
assert(disc.fixedSun&&disc.transfer&&disc.power===0&&disc.color===src.moonTint)
assert.equal(disc.sunPower,src.moonIntensity)
const bytes=chartBuffer(s,atlas,src)
for(const l of lights){
  assert.deepEqual(l.throughWater,src.moonBasin)
  assert.deepEqual(l.sun,src.moonRay)
  const off=16+88*atlas.count+s.lights.indexOf(l)*112
  assert.equal(bytes.readInt32LE(off+80),l.circuit+(l.tintedSun?2048:0)+(l.transfer?8192:0))
  assert.equal(bytes.readFloatLE(off+84),Math.fround(l.sunPower))
}
const deck=s.lights.filter(l=>l.id==='moon:deck')
assert.equal(deck.length,2)
for(const z of [-11.9089,-1.7137])assert(deck.some(l=>Math.hypot(l.x-13.108,l.y-2.771,l.z-z)<.001))
const wake=[2.215,.825,.596,15.6,.669,-4.310,-.755]
const rig=await src.physics()
try{
  rig.add('00',s)
  const p=src.frame('00').pose({x:wake[0],y:wake[6],z:wake[2],yaw:0,pitch:0})
  assert(rig.canStand(p)&&rig.support(p.x,p.y,p.z))
}finally{rig.dispose()}
const flood=s.lights.filter(l=>l.y<-.38&&l.y>-.39&&l.distribution==='prism')
assert.equal(flood.length,6)
for(const side of [-1,1])for(const i of [-1,0,1]){
  const lamp=flood.find(l=>Math.hypot(l.x-7.2-side*5.568,l.z+4.2625-i*6.14)<.001)
  assert(lamp&&lamp.circuit===9&&lamp.normal[0]*side<-.8&&lamp.normal[1]<-.48)
}
disc.tintedSun=false
assert.notEqual(src.charts(s).checksum,atlas.checksum)
disc.tintedSun=true
disc.power=.13
assert.throws(()=>src.charts(s),/directional transfer/)
disc.power=0
const dir='bake/tmp/v7/main/check'
mkdirSync(dir,{recursive:true})
const exe=dir+'/lunar'+(process.platform==='win32'?'.exe':'')
execFileSync(process.env.CXX||'c++',['-std=c++17','-pthread','-O2','tools/v7/main/lunar-test.cpp','-o',exe],{stdio:'inherit'})
execFileSync(exe,[],{stdio:'inherit'})

if(process.argv.includes('--play'))await run()

async function run(){
  const low=process.argv.includes('--low'),browser=await launch()
  try{
    const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
    const failed=errors(page)
    if(process.argv.includes('--win'))await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=>'Win32'}))
    await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
    await page.waitForFunction(()=>window.poolQA,null,{timeout:40000})
    await page.evaluate(installMeter)
    const scene=groups['00']
    const fields=await page.evaluate(async({q,pool,dir})=>{
      const a=poolQA
      await a.place('00',q,{},5,q[1]);await a.wait();a.draw('clean')
      const {texture,width:w,height:h,rows}=a.waterEntry(true,'00')
      if(!texture||w!==2048||rows<82)throw Error('Missing 00 entry data')
      const gl=document.querySelector('#screen').getContext('webgl2')
      const last=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),fb=gl.createFramebuffer()
      const array=new Uint8Array(w*82*4)
      let peak=0
      try{
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb)
        gl.framebufferTexture2D(gl.READ_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0)
        gl.readPixels(0,h-rows,w,82,gl.RGBA,gl.UNSIGNED_BYTE,array)
        // A missing precision change in either encoder would leave the
        // wall around byte 177 instead of 226, halving the moving shadow.
        const stripe=new Uint8Array(w*32*4)
        for(let j=0;j<h-rows;j+=32){
          const lines=Math.min(32,h-rows-j)
          gl.readPixels(0,j,w,lines,gl.RGBA,gl.UNSIGNED_BYTE,stripe)
          for(let k=3;k<lines*w*4;k+=4)peak=Math.max(peak,stripe[k])
        }
        if(gl.getError())throw Error('Unreadable lunar chart')
      }finally{gl.bindFramebuffer(gl.READ_FRAMEBUFFER,last);gl.deleteFramebuffer(fb)}
      // Trace to the actual arch and the preceding row of piers,
      // independently of the BVH. Only count interior or umbra points
      // clear of the inclined penumbra, guard rails and 201 mm sill.
      let seams=0,full=0,dark=0,edge=0,sky=0,red=0,west=0,east=0,blocked=0,leak=0,open=0,passed=0
      for(let y=0;y<82;y++)for(let x=0;x<w;x++){
        const i=4*(w*y+x)
        if(array[i])red++
        for(const c of [1,2]){
          if(x%512===0&&array[i+c]!==array[i+c+4])seams++
          if(x%512===511&&array[i+c]!==array[i+c-4])seams++
          if(y===0&&x>=512&&array[i+c]!==array[i+c+4*(80*w-512)])seams++
          if(y===81&&x<1536&&array[i+c]!==array[i+c-4*(80*w-512)])seams++
        }
        if(x%512===0||x%512===511||y===0||y===81)continue
        const u=(x%512-.5)/510,v=(Math.floor(x/512)*80+y-.5)/320
        const g=array[i+1],b=array[i+2]
        if(g===255)full++
        else if(g===0){dark++;if(b>4)sky++}
        else edge++
        if(u<.15)west+=b
        if(u>.85)east+=b
        const X=pool.l+u*(pool.r-pool.l),Z=pool.t+v*(pool.b-pool.t)
        const t=(15.6-X)/dir[0],py=pool.level+t*dir[1],pz=Z+t*dir[2]
        const dz=Math.abs(pz+4.2625-4.3978*Math.max(-2,Math.min(2,Math.round((pz+4.2625)/4.3978))))
        if(py<.099||dz>1.91){blocked++;if(g)leak++}
        let pier=false
        const crossing=Z+(14.23-X)*dir[2]/dir[0]
        for(let j=0;j<4;j++)if(Math.abs(crossing+4.2625-(j-1.5)*5.0976)<.77)pier=true
        if(!pier&&py>.36&&py<.54&&dz>.33&&dz<1.29){open++;if(g>=244)passed++}
      }
      return {peak,seams,full,dark,edge,sky,red,gradient:east/west,blocked,leak,open,passed}
    },{q:scene.moon,pool:src.moonBasin,dir:src.moonRay})
    console.log('Lunar chart',fields)
    const maximum=128+Math.round(src.moonIntensity/.0125)
    assert(fields.peak>=maximum-2&&fields.peak<=maximum) // incidence on a facet
    assert.equal(fields.seams,0)
    assert.equal(fields.leak,0)
    assert.equal(fields.edge+fields.full+fields.dark,510*320)
    assert(fields.full>27000&&fields.dark>40000&&fields.edge>12000)
    assert(fields.sky>.92*fields.dark&&fields.red>5600&&fields.gradient>2.1)
    assert(fields.blocked>26000&&fields.open>9000&&fields.passed>.96*fields.open)
    // A one-pixel pan, sampled in twelfths. Track the projected
    // 68 mm top bar at the current render resolution. A half-pixel
    // offset used to change the mean column peak by 74/255.
    const edge=await page.evaluate(()=>{
      const a=poolQA,base=a.draw('clean'),pitch=base.pose.pitch
      const gl=document.getElementById('screen').getContext('webgl2')
      const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,s=w/1152
      const x0=Math.floor(832*s),x1=Math.floor(962*s),y0=Math.floor(550*s),y1=Math.ceil(590*s)
      const W=x1-x0,H=y1-y0,f=h*.5/Math.tan(base.optic.vfov*Math.PI/360)
      const pixels=new Uint8Array(W*H*4),rows=[]
      for(let j=0;j<=12;j++){
        const delta=(j/12)/f
        a.point({pitch:pitch+delta})
        a.draw('clean')
        gl.readPixels(x0,h-y1,W,H,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
        const peaks=[]
        for(let x=x0;x<x1;x++){
          const y=Math.round(h*.5+f*Math.tan(Math.atan((37.45*s+.11*x)/f)+delta))
          let peak=0
          for(let dy=-2;dy<=2;dy++){
            const i=4*((y1-y-dy-1)*W+x-x0)
            peak=Math.max(peak,.244*pixels[i]+.672*pixels[i+1]+.084*pixels[i+2])
          }
          peaks.push(peak)
        }
        rows.push(peaks)
      }
      a.point({pitch})
      const diff=r=>r.reduce((a,v,i)=>a+Math.abs(v-rows[0][i]),0)/W
      return {w,h,half:diff(rows[6]),worst:Math.max(...rows.map(diff)),
        mean:rows[0].reduce((a,b)=>a+b)/W}
    })
    console.log('Receding handrail',edge)
    assert(edge.mean>22&&edge.mean<148&&edge.worst<22)

    // Both pendant bowls must be visible as broken *warm* highlights
    // in the water. Locate them by reflecting the surveyed emitters in
    // the actual liquid plane, not by selecting a painted screen patch.
    const camera=new T.PerspectiveCamera(66,4/3,.032,126)
    camera.position.set(...scene.moon.slice(0,3))
    camera.lookAt(new T.Vector3(...scene.moon.slice(3,6)))
    camera.updateMatrixWorld(true)
    const points=deck.map(l=>{
      const p=new T.Vector3(l.x,2*src.moonBasin.level-l.y-.084,l.z).project(camera)
      return [.5+.5*p.x,.5+.5*p.y]
    })
    const lamps=await page.evaluate(points=>{
      poolQA.draw('clean')
      let spots
      inspectLight({},false,(f,w,h)=>{
        spots=points.map(([u,v])=>{
          let count=0,peak=0
          for(let y=Math.round(h*(v-.044));y<h*(v+.044);y++)
          for(let x=Math.round(w*(u-.029));x<w*(u+.029);x++){
            const i=4*(x+y*w),r=f[i],g=f[i+1],b=f[i+2]
            if(r>1.03*g&&g>1.03*b){peak=Math.max(peak,r);count++}
          }
          return {count,peak}
        })
      })
      return spots
    },points)
    console.log('Reflected opal',lamps)
    for(const l of lamps)assert(l.count>10&&l.peak>.095)

    // The lunar glint follows the wave phase, not a near-camera decal.
    // Compare the active aperture return to the generic shallow pass at
    // a supported standing position in the 70 cm pool.
    const flare=await page.evaluate(async q=>{
      const a=poolQA,frames=[]
      for(const t of [5,5.61]){
        await a.place('00',q.slice(0,6),{},t,q[1]-q[6]);await a.wait()
        function sample(enable){
          a.waterEntry(enable,'00');a.draw('clean')
          let f
          const {w,h}=inspectLight({},false,p=>{f=p})
          return {w,h,f}
        }
        const base=sample(false),{w,h,f}=sample(true)
        const hits=new Set()
        let off=0
        for(let y=0;y<h*.53;y++)for(let x=0;x<w;x++){
          const i=4*(y*w+x)+1
          if(f[i]-base.f[i]>.10){
            hits.add(i)
            if(Math.abs(x/w-.5)>.1||y/h<.15)off++
          }
        }
        frames.push({hits,off})
      }
      let moved=0
      for(const i of frames[0].hits)if(!frames[1].hits.has(i))moved++
      return {one:frames[0].hits.size,two:frames[1].hits.size,moved,off:frames[0].off+frames[1].off}
    },wake)
    console.log('Low moon',flare)
    assert(flare.one>100&&flare.two>100&&flare.moved>.18*flare.one&&flare.off===0)

    for(const id of ['moon','steps','water','dip','camera','cord','seawall']){
      const r=await page.evaluate(async q=>{
        const a=poolQA
        await a.place('00',q.slice(0,6),q[7]||{},4.61,q[1]-(q[6]||0));await a.wait()
        function sample(enable){
          a.waterEntry(enable,'00')
          const s=a.draw('clean')
          let g
          const {peak,w,h}=inspectLight({},false,(p,w,h)=>{
            g=new Float32Array(w*h)
            for(let i=0;i<g.length;i++)g[i]=p[i*4+1]
          })
          return {g,peak,w,h,calls:s.gpu.calls,programs:s.programs}
        }
        const left=sample(false),lit=sample(true),back=sample(false)
        a.waterEntry(true,'00')
        let area=0,spill=0,drift=0
        for(let i=0;i<lit.g.length;i++){
          if(Math.abs(lit.g[i]-left.g[i])>.001){
            area++
            if(i>=.87*lit.g.length)spill++
          }
          if(Math.abs(left.g[i]-back.g[i])>.001)drift++
        }
        return {n:lit.g.length,peak:lit.peak,area,spill,drift,
          calls:lit.calls-left.calls,programs:lit.programs-left.programs}
      },scene[id])
      console.log(id,r.area,r.spill,r.drift,r.peak)
      assert(r.peak>0&&r.peak<=8)
      for(const k of ['spill','drift','calls','programs'])assert.equal(r[k],0,id+' '+k)
      if(['camera','cord','seawall'].includes(id))assert.equal(r.area,0)
      else assert(r.area>.034*r.n,id+' water')
    }
    // A horizontal opening would leak cold pixels along the enclosed
    // room's ceiling. The camera flash remains off during this control.
    const room=await page.evaluate(async q=>{
      const a=poolQA
      await a.place('00',q,{},5,q[1]);await a.wait()
      function grab(){
        const s=a.draw('clean')
        let g,seam=0,bright=0
        inspectLight({},false,(p,w,h)=>{
          g=new Float32Array(w*h)
          for(let y=0;y<h;y++)for(let x=0;x<w;x++){
            const i=y*w+x,u=x/w,v=1-y/h
            g[i]=p[4*i+1]
            if((v>.37&&v<.392&&(u>.2&&u<.36||u>.64&&u<.81))||
               (v>.38&&v<.562&&u>.79&&u<.812)){
              seam++
              if(g[i]>.035)bright++
            }
          }
        })
        return {g,seam,bright,enabled:s.torch}
      }
      const base=grab()
      a.torch();const lit=grab();a.torch();const back=grab()
      let drift=0,change=0
      for(let i=0;i<lit.g.length;i++){
        if(Math.abs(back.g[i]-base.g[i])>.001)drift++
        if(lit.g[i]-base.g[i]>.006)change++
      }
      return {n:lit.g.length,states:[base.enabled,lit.enabled,back.enabled],
        drift,change,seam:base.seam,bright:base.bright}
    },scene.camera)
    console.log('Camera room',room)
    assert.deepEqual(room.states,[false,true,false])
    assert(room.bright<.004*room.seam&&room.change>.04*room.n&&room.drift===0)
    assert.deepEqual(failed,[])
  }finally{await browser.close()}
}
