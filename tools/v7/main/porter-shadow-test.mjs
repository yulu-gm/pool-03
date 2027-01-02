// Run after build:v7. All movement is live Story at 60 Hz. Three labelled
// fixtures restore a saved body to isolate the glazing and a solid wall.
// node tools/v7/main/porter-shadow-test.mjs [--images] [--low] [--win]
import {launch,errors,local} from '../browser.mjs'
import {installMeter} from './linear.mjs'
import {groups} from '../cameras.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const flag=k=>process.argv.includes('--'+k)
const images=flag('images'),low=flag('low'),win=flag('win')
const dir='checks/v7/porter-shadow'+(low?'-low':'')+(win?'-win':'')
mkdirSync(dir,{recursive:true})
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
  const issues=errors(page)
  await page.addInitScript(({win,low})=>{
    if(win){
      Object.defineProperty(navigator,'platform',{get:()=> 'Win32'})
      Object.defineProperty(navigator,'deviceMemory',{get:()=>low?4:8})
    }
    const p=WebGL2RenderingContext.prototype
    // ANGLE can block on the first info-log request long after a successful
    // link. Require that the coat is actually primed before the reveal.
    window.changes={links:0,frames:0,firstUse:0}
    const coat=new WeakSet(),programs=new WeakSet(),info=p.getProgramInfoLog
    const lit=new WeakSet(),source=p.shaderSource,attach=p.attachShader
    p.shaderSource=function(shader,s){
      if(s.includes('blockedLight('))lit.add(shader)
      if(s.includes('uniform float level,red,torch,clay;'))coat.add(shader)
      return source.apply(this,arguments)
    }
    p.attachShader=function(program,shader){
      if(lit.has(shader))window.wallProgram=program
      if(coat.has(shader))programs.add(program)
      return attach.apply(this,arguments)
    }
    p.getProgramInfoLog=function(program){
      if(programs.has(program))changes.firstUse++
      return info.apply(this,arguments)
    }
    for(const [name,key] of [['linkProgram','links'],['createFramebuffer','frames']]){
      const old=p[name]
      p[name]=function(...args){changes[key]++;return old.apply(this,args)}
    }
  },{win,low})
  await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(low&&!win?'&low':''))
  await page.waitForFunction(()=>window.poolQA,null,{timeout:34000})
  await page.evaluate(installMeter)
  const summary=await page.evaluate(()=>{
    const gl=document.getElementById('screen').getContext('webgl2')
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    const {samples,low,w,h,hdr}=poolQA.state()
    let samplers=0
    const p=window.wallProgram
    for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
      const u=gl.getActiveUniform(p,i)
      if(u.type===gl.SAMPLER_2D)samplers+=u.size
    }
    return {samples,low,w,h,hdr,samplers,primed:changes.firstUse,renderer:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER),
      maxSamplers:gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)}
  })
  assert.equal(summary.low,low)
  assert(summary.primed>0,'coat did not finish priming')
  assert(summary.samplers>0&&summary.samplers<=Math.min(16,summary.maxSamplers))
  const run={...summary,chrome:browser.version(),winBudget:win,checks:[]}
  const chase={l0Chase:1,l0Fuse:1,shadow:3,tape:1,copy:1}
  const hall=[5.26,1.58,1.2,19.5,1.4,1.2]
  const place=(q=hall,flags=chase)=>page.evaluate(async ([q,f])=>{
    const a=poolQA
    if(a.state().torch)a.torch()
    await a.place('L0',q,f,9);await a.wait();return a.step(2)
  },[q,flags])
  const step=(n,keys={},render=false)=>page.evaluate(args=>poolQA.step(...args),[n,keys,render])
  const torch=()=>page.evaluate(()=>poolQA.torch())
  const point=p=>page.evaluate(p=>poolQA.point(p),p)
  const pose=(x,z,yaw=-Math.PI/2)=>page.evaluate(async ([x,z,yaw])=>{
    const a=poolQA,s=a.save()
    Object.assign(s.scenes.L0.hunter.body,{x,z,yaw,speed:3.48,stride:7.81,bend:0})
    s.scenes.L0.hunter.path=[] // A relocated fixture has no previous route.
    s.elapsed+=3
    const b=await a.load(s);await a.wait()
    if(Math.abs(b.clip.porter.x-x)+Math.abs(b.clip.porter.z-z)>.01)throw Error('invalid body')
  },[x,z,yaw])
  async function capture(name,active=true,changed=active,save=images){
    const result=await page.evaluate(name=>{
      const a=poolQA,c=document.getElementById('screen'),gl=c.getContext('webgl2')
      const sample=enabled=>{
        a.porterShadow(enabled)
        const start=changes.frames
        const s=a.draw('clean'),created=changes.frames-start,bytes=new Uint8Array(4*c.width*c.height)
        gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
        if(gl.getError())throw Error('WebGL error')
        // Measure the carpet around each boot before automatic gain. A
        // newly enabled light occluder cannot brighten these same fibres.
        const bed=name==='stride'?inspectLight({
          forward:[580,791,690,835],between:[556,732,571,759],planted:[484,750,539,788]
        }).patch:null
        // Check the linear render target too. The 8-bit display can
        // conceal an invalid shadow that reached a nearby solid wall.
        let wall
        if(name==='torchWall'||name==='wall')inspectLight({},false,field=>{wall=field})
        return {s,bytes,bed,created,wall}
      }
      const primed=changes.firstUse,off=sample(false)
      const pre={...changes},on=sample(true),s=on.s
      let different=0,bright=0,dark=0,peak=0,below=0
      for(let i=0;i<off.bytes.length;i+=4){
        const k=i+1,d=off.bytes[k]-on.bytes[k]
        if(d||off.bytes[i]!==on.bytes[i]||off.bytes[i+2]!==on.bytes[i+2])different++
        if(d>8)dark++
        if(d>8&&i<off.bytes.length*.32)below++
        if(d< -8)bright++
        peak=Math.max(peak,d)
      }
      let leaks=0
      if(off.wall)for(let i=0;i<off.wall.length;i++)if(i%4!==3&&off.wall[i]!==on.wall[i])leaks++
      return {different,dark,bright,below,peak,leaks,bed:off.bed?[off.bed,on.bed]:undefined,pose:s.pose,body:s.clip.porter,stage:s.clip.stage,time:s.clip.time,
        branch:s.clip.lamps,torch:s.torch,pass:s.porterCast?.passes??0,off:off.s.porterCast?.passes??0,
        lights:s.porterCast?.source,extra:s.gpu.calls-off.s.gpu.calls,count:s.gpu.calls,triangles:s.gpu.triangles,
        programs:s.programs,queries:changes.firstUse-primed,links:changes.links-pre.links,created:on.created+off.created,buffers:s.buffers}
    },name)
    if(result.bed)for(const key of Object.keys(result.bed[0])){
      const [a,b]=result.bed.map(v=>v[key].mean)
      console.log(name,key,a,b)
      assert(b<=a+.00025,name+' carpet brightened '+key)
    }
    run.checks.push({name,...result})
    console.log(name,result.pass,'views',result.extra,'draws',result.dark,'darker',result.bright,'lighter')
    assert.equal(result.leaks,0,name+' leaked into linear scene target')
    assert.equal(result.off,0,name+' disabled')
    assert.equal(result.queries,0,name+' cold coat')
    assert.equal(result.links,0,name+' compile')
    assert.equal(result.created,0,name+' framebuffer')
    assert.equal(result.extra,result.pass*2,name+' extra geometry')
    if(active&&!low)assert(result.pass>0&&result.pass<=4,name+' view count')
    else assert.equal(result.pass,0,name+' hidden')
    if(changed&&!low)assert(result.different>300&&result.peak>8,name+' no visible shadow')
    else assert.equal(result.different,0,name+' visible through an occluder')
    if(save)for(const mode of ['clean','dv','clay'])for(const on of [false,true]){
      const path=dir+'/'+name+'-'+(on?'on':'off')+'-'+mode+'.png'
      const data=await page.evaluate(([mode,on])=>{
        const a=poolQA;a.porterShadow(on);a.draw(mode)
        return mode==='dv'?null:a.image().split(',')[1]
      },[mode,on])
      if(data)writeFileSync(path,Buffer.from(data,'base64'))
      else await page.screenshot({path})
    }
    return result
  }
  await place(hall,{tape:1,copy:1})
  assert.equal((await step(1,{use:true})).clip.stage,'blackout')
  let prior=0
  for(const [tick,name] of [[365,'out'],[408,'reveal'],[477,'approach'],[544,'lunge'],[571,'afterimage']]){
    const s=await step(tick-prior);prior=tick
    const active=name!=='out'&&name!=='afterimage'
    assert.equal(s.clip.porter.visible,active)
    await capture(name,active)
    if(name==='lunge'){await torch();await capture('lungeTorch');await torch()}
  }
  await place()
  await point({yaw:Math.PI/2,pitch:-.095})
  let frame=2
  for(const [tick,name] of [[380,'threshold'],[500,'walk'],[524,'stride']]){
    const s=await step(tick-frame);frame=tick
    assert.equal(s.clip.stage,'chase')
    const check=await capture(name)
    if(!low&&name!=='threshold')assert(check.below>200,name+' feet')
  }
  // Hold a torch while the hunt crosses the open bay and turns into the
  // typing room aisle. Process every solver tick on both sides of the turn.
  const bay=[10.56,1.58,4.7,10.56,1.,1.2]
  await place(bay,{...chase,l0Fuse:0});await torch()
  await step(635)
  const ages=[]
  for(let i=0;i<7;i++){
    const s=await step(10,{},true),v=s.clip.porter
    assert.equal(s.clip.stage,'chase');assert.equal(s.clip.power,false)
    ages.push(v.yaw)
    await point({yaw:Math.atan2(s.local.x-v.x,s.local.z-v.z),pitch:-.09})
    if(i===0||i===2||i===3||i===4)await capture('turn'+i)
  }
  assert(Math.abs(ages.at(-1)-ages[0])>.74)
  // A controlled pose in the same bay isolates the fingers against the
  // blind headrail. The second and third poses are beyond a solid wall.
  await place([10.43,1.58,2.8,10.32,.865,1.18],{...chase,l0Fuse:0})
  await pose(10.32,1.18);await torch()
  const test=await capture('hand')
  if(!low)assert(test.pass===4&&test.dark>3400)
  await place([8.35,1.58,4.77,8.35,1.25,7.18])
  await pose(8.35,7.18)
  await capture('wall',true,false,false);await torch()
  await capture('torchWall',true,false,false)
  await pose(8.35,10.5)
  await capture('behind',false,false,false)
  // Lose and restore the context while the pursuer is visible. No scene
  // reload or position change may be needed to recreate the shared atlas.
  await place();await point({yaw:Math.PI/2,pitch:-.095});await step(522);await torch()
  const before=await capture('before',true,true,false)
  await page.evaluate(()=>{
    const c=document.getElementById('screen'),ext=c.getContext('webgl2').getExtension('WEBGL_lose_context')
    c.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),180),{once:true})
    ext.loseContext()
  })
  await page.waitForFunction(()=>poolQA.state().recoveries===1&&!poolQA.state().lost,null,{timeout:18000})
  const after=await capture('restored',true,true,false)
  assert.deepEqual(after.body,before.body)
  assert.equal(after.pass,before.pass)
  // Leave L0 and come back. No retained wall instance, draw or new target
  // during the first resumed pursuit frame.
  const remote=await page.evaluate(async q=>{
    const a=poolQA
    await a.place('P−1',q);await a.wait()
    return a.draw('clean')
  },groups['P−1'].onDeck)
  assert(!remote.active.includes('L0'))
  assert.equal(remote.porterCast?.passes??0,0)
  assert.equal(remote.porterCast?.walls,undefined)
  await place();await point({yaw:Math.PI/2,pitch:-.095});await step(522)
  await capture('reloaded',true,true,false)
  assert.deepEqual(issues,[])
  writeFileSync(dir+'/measure.json',JSON.stringify(run,null,2)+'\n')
}finally{await browser.close()}
