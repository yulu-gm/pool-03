// Run from the repository root after build:v7. --images records the same
// fixed DV, clay and colour poses. --target and --out allow paired captures.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync,statSync} from 'node:fs'
import {modules} from '../import.mjs'
import {launch,local,errors} from '../browser.mjs'
import {prepareTake} from '../reel.mjs'
import {groups} from '../cameras.mjs'
import {installMeter} from './linear.mjs'
const args=process.argv.slice(2),opt=k=>args.includes('--'+k)
const get=(key,d)=>args.find(k=>k.startsWith('--'+key+'='))?.split('=')[1]??d
const low=opt('low'),win=opt('win'),images=opt('images')
const file=get('target','dist/POOL-03-V7.html')
const dir='checks/v7/'+get('out','diffusers'+(win?'-win':'')+(low?'-low':''))
assert(/^checks\/v7\/[\w-]+$/.test(dir))
mkdirSync(dir,{recursive:true})
const {measure,suspended,frame}=await modules(`
  export {measure} from './src/v7/shared/survey'
  export {suspended} from './src/v7/main/structure/ceiling'
  export {frame} from './src/v7/shared/world'`)
const scene=measure(suspended),world=frame('L0').world
const near=(a,b)=>Math.abs(a-b)<1e-6
const boxes=scene.parts.filter(p=>p.kind==='box').map(p=>{
  const {0:w,5:h,10:d,12:x,13:y,14:z}=p.matrix.elements
  return {x,y,z,w,h,d,mat:p.mat}
})
const pans=boxes.filter(b=>near(b.w,.586)&&near(b.d,1.195))
const rails=boxes.filter(b=>near(b.w,.022)&&b.d>.8||near(b.d,.019))
const glasses=boxes.filter(b=>b.mat.mat==='lamp'&&near(b.d,1.126))
const supply=boxes.filter(b=>near(b.w,.577)&&(near(b.d,1.18)||near(b.d,.58)))
const opened=glasses.filter(b=>b.mat.emit>0),split=opened.filter(b=>near(b.w,.264))
const measured={pans:pans.length,glasses:glasses.length,split:split.length,open:opened.length,rails:rails.length,registers:supply.length}
assert.deepEqual([measured.pans,measured.open,measured.split],[107,106,4])
const clear=(a,b)=>Math.max(Math.abs(a.x-b.x)-(a.w+b.w)*.5,Math.abs(a.z-b.z)-(a.d+b.d)*.5)
for(const pan of pans){
  for(const part of [...rails,...supply])assert(clear(pan,part)>.0005,'Pan clashes with tee or grille '+[pan.x,pan.z])
  const pair=glasses.filter(t=>clear(t,pan)<0).sort((a,b)=>a.x-b.x)
  assert(near(pair.reduce((a,g)=>a+g.w,0),.528))
  if(pair.length>1){
    const [a,b]=pair
    assert.equal(a.mat.emit,0);assert(b.mat.emit>0&&near(clear(a,b),0))
    assert.equal(a.mat.circuit,b.mat.circuit)
  }
}
for(const p of opened){
  const l=scene.lights.find(a=>near(p.x,a.x)&&near(p.z,a.z))
  assert(l&&near(l.w,p.w)&&near(l.d,p.d)&&near(l.y,p.y-p.h*.5-.0008))
  assert.equal(l.circuit,p.mat.circuit)
  assert.equal(!!p.mat.batwing,l.distribution==='batwing','Wide diffuser must share the baked lobe of its emitter')
  assert(near(l.power*4.3*(p.w<.39?2:1),p.mat.emit))
}
console.log('Installed',measured)
const hall=scene.lights.find(l=>l.circuit===3&&near(l.z,1.2))
const {x,z}=hall,Y=hall.y+.0008
const poses={
  working:[x,1.58,z+.49,x,Y,z],lowView:[x+1.82,1.58,z,x,Y,z],
  edgeView:[x+4.41,1.58,z,x,Y,z],prisms:[x,1.58,z+1.57,x,Y,z,0,{},2.73],
  split:groups.L0.ballast,
  unlit:[-12.3,1.61,2.96,-12.3,Y,1.2],
  seat:[-9.056,1.59,2.52,-8.57,Y,.8,0,{},3.53],
  tees:[-9.355,1.58,2.68,-9.58,3.15,1.04,0,{},2.78],
  aisle:[-.88,1.58,1.44,2.65,2.74,.58],
  supply:[-9.85,1.58,1.08,-11.08,3.10,-.326,0,{},1.67],
  returnAir:[-3.23,1.58,1.38,-1.335,3.07,2.36],
  warm:[13.205,1.58,8.33,16.3,3.096,12.9],
  trip:[5.26,1.58,1.2,x+.408,Y,z,0,{tape:1,copy:1}],
}
const point=(x,y,z,r)=>[...world(x,y,z),r]
const check=(cx,cz,r)=>({
  left:point(cx-.118,Y,cz,r),right:point(cx+.118,Y,cz,r),valley:point(cx,Y,cz,r),
  end:point(cx+.118,Y,cz-.527,r),outside:point(cx-.248,Y,cz,r),board:point(cx-.48,3.15,cz,2*r)
})
const splitX=split.find(s=>s.x<0).x-.132
const samples={
  working:check(x,z,7),lowView:check(x,z,5),edgeView:check(x,z,2),
  split:check(splitX,z,5),unlit:check(-12.3,z,5),trip:check(x,z,6),
  tees:{board:point(-9.58,3.15,1.04,100)},
}
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:1152,height:864},offline:true,deviceScaleFactor:1})
  const problems=errors(page)
  if(win)await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=> 'Win32'}))
  await page.goto(local(file)+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA,null,{timeout:30000})
  await page.evaluate(installMeter)
  const report={size:statSync(file).size,browser:browser.version(),poses,measured,frames:{}}
  for(const [name,q] of Object.entries(poses)){
    let state=await page.evaluate(prepareTake,{name,floor:'L0',q,zoom:q[8],tick:name==='trip'?360:0})
    if(name==='trip'){
      state=await page.evaluate(()=>{
        // The scripted glance has ended. Return the camera to the third lamp.
        poolQA.point({pitch:1.29,yaw:-Math.PI/2})
        const s=poolQA.draw('clean')
        return {pose:s.pose,at:s.time,optic:s.optic,lamps:s.clip.lamps}
      })
      assert(state.lamps.every(x=>x<.01))
    }
    const shot=report.frames[name]={}
    for(const mode of images?['clean','dv','clay']:['clean']){
      const data=await page.evaluate(([mode,sites,images])=>{
        const s=poolQA.draw(mode),m=poolQA.sensorInput().projection,patches={}
        for(const [name,[x,y,z,r]] of Object.entries(sites)){
          const part=i=>x*m[i]+y*m[i+4]+z*m[i+8]+m[i+12]
          const a=576*(1+part(0)/part(3)),b=432*(1-part(1)/part(3))
          patches[name]=[a-r,b-r,a+r,b+r]
        }
        return {pose:s.pose,time:s.time,optic:s.optic,gpu:s.gpu,
          meter:inspectLight(patches),image:images&&mode!=='dv'?poolQA.image():null}
      },[mode,samples[name]??{},images])
      assert.deepEqual([data.pose,data.time,data.optic],[state.pose,state.at,state.optic],name)
      if(images)writeFileSync(dir+'/'+name+'-'+mode+'.png',
        data.image?Buffer.from(data.image.split(',')[1],'base64'):await page.screenshot())
      delete data.image
      shot[mode]=data
      assert.equal(data.meter.hot,0,name+' '+mode)
      if(mode==='clean')console.log(name,data.meter.peak,Object.values(data.meter.patch).map(t=>t.mean).join(' '))
    }
  }
  if(opt('play')){
    // Follow a real forward input along the aisle. Meter the same pieces
    // of acrylic through the changing mip levels and viewing angles.
    report.walk=await page.evaluate(async({x,z,y,patches})=>{
      const a=poolQA,frames=[]
      await a.place('L0',[x+3.08,1.58,z,x,y+1.58,z],{l0Seen:1},9)
      await a.wait()
      for(let i=0;i<53;i++){
        await a.step(1,{forward:1})
        const s=a.draw('clean'),m=a.sensorInput().projection,sites={}
        for(const name of ['left','right','valley']){
          const [x,y,z]=patches[name]
          const part=k=>x*m[k]+y*m[k+4]+z*m[k+8]+m[k+12]
          const u=576*(1+part(0)/part(3)),v=432*(1-part(1)/part(3))
          sites[name]=[u-6,v-6,u+6,v+6]
        }
        const {peak,hot,patch:p}=inspectLight(sites)
        frames.push([s.local.x,s.local.z,s.room,hot,peak,p.left.mean,p.right.mean,p.valley.mean])
      }
      return frames
    },{x,z,y:Y,patches:samples.working})
    const w=report.walk,distance=w[0][0]-w.at(-1)[0]
    assert(distance>1.91&&distance<2.4,'walk blocked '+distance)
    assert(w.every(([u,v,room,hot])=>room==='hall'&&Math.abs(v-z)<.025&&hot===0))
    let jitter=0
    for(let i=1;i<w.length-1;i++)for(const c of [5,6]){
      const adj=(w[i-1][c]+w[i+1][c])*.5
      jitter=Math.max(jitter,Math.abs(w[i][c]-adj)/adj)
    }
    console.log('Walk',w.length,'frames',distance.toFixed(2),'m, worst one-frame excursion',jitter.toFixed(4))
    report.jitter=jitter
  }
  if(opt('profile')){
    report.profile={}
    for(const name of ['aisle','split','prisms']){
      await page.evaluate(prepareTake,{name,floor:'L0',q:poses[name],zoom:poses[name][8]})
      await page.evaluate(()=>{poolQA.draw('dv');poolQA.play();poolQA.resetTiming()})
      await page.waitForFunction(()=>poolQA.state().samplesMs.length>=96,null,{timeout:30000})
      const stats=report.profile[name]=await page.evaluate(()=>{
        poolQA.pause()
        const s=poolQA.state(),samples=s.samplesMs.slice(16).sort((a,b)=>a-b)
        const q=p=>+samples[Math.ceil(samples.length*p)-1].toFixed(2)
        return {p50:q(.5),p95:q(.95),max:q(1),frames:samples.length,programs:s.programs,
          buffers:s.buffers,calls:s.gpu.calls,tris:s.gpu.triangles,recoveries:s.recoveries,lost:s.lost}
      })
      assert(!stats.lost&&!stats.recoveries&&stats.p50>0)
      console.log('DV',name,stats.p50,stats.p95,stats.calls,stats.tris)
    }
  }
  writeFileSync(dir+'/report.json',JSON.stringify(report,null,2))
  assert.deepEqual(problems,[])
  const read=k=>report.frames[k].clean.meter.patch
  const working=read('working'),edge=read('edgeView'),on=working.right.mean
  assert(on>.65&&working.left.mean>.65&&edge.right.mean>.41,'Dark tubes')
  assert(Math.min(on,working.left.mean)>working.valley.mean*1.099,'Merged tubes')
  assert(working.end.mean<.85*on&&working.outside.mean<.79*on,'Missing end caps')
  if(report.frames.working.clean.meter.hdr)assert(edge.right.mean<.784*on,'No angular falloff')
  assert(read('split').right.mean>3*read('split').left.mean)
  assert(read('split').left.mean>.52*read('unlit').left.mean)
  assert(read('unlit').right.mean<.17*on&&read('unlit').right.mean>.003)
  assert(read('trip').right.mean<.035*on,'Light survived trip')
  const texture=read('tees').board
  assert(texture.ripple>.012&&texture.ripple<.142,'Board texture outside range')
  if(report.walk)assert(report.jitter<.09,'Unstable lens in motion')
}finally{await browser.close()}
