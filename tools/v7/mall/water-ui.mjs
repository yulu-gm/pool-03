// Use the real simulation clock, lossless light chart and game renderer.
// A stationary readback isolates the extra water pass from exposure changes.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { openGame } from '../browser.mjs'
import { pond } from '../../../src/v7/mall/concourse/basin.ts'

const images=process.argv.includes('--images')
const out=process.env.OUT || 'bake/tmp/v7-mall/water'
const shots=[]
if(images)await mkdir(out,{recursive:true})

async function check(compat) {
  const {page,browser,errors}=await openGame({width:+process.env.WIDTH || (images?1280:960),
    query:'qa&view=clean'+(compat?'&compat=1':'')})
  const aim=(name,mode='clean')=>page.evaluate(([n,m])=>window.__v7.shot(n,m),[name,mode])
  const state=()=>page.evaluate(()=>{
    const q=window.__v7
    const u=q.stage.active.root.getObjectByName('foam:basin').material.uniforms
    const bead=q.stage.active.root.getObjectByName('foam:drip')
    const {pose,eye,room,view,size,bake,supported,hit}=q.stats()
    return {pose,eye,room,view,size,bake,supported,hit,splash:u.splash.value.toArray(),
      bead:bead.visible?bead.position.toArray():null,wet:u.wet.value,
      image:u.tDetail.value?.image.width??0,polish:u.polish.value,gl:q.lens.renderer.getContext().getError()}
  })
  const step=n=>page.evaluate(n=>{
    const q=window.__v7
    q.start()
    for(let i=0;i<n;i++)q.step(1/120,[0,0])
    const sources=q.audio.stats().sources.map(v=>v.kind)
    q.pause()
    return sources
  },n)
  const take=async id=>{
    let first
    for(const mode of images&&!compat?['tape','clean','clay']:['clean']){
      await aim('drip',mode)
      const s=await state()
      first??=s
      assert.deepEqual([s.pose,s.eye,s.splash,s.bead],[first.pose,first.eye,first.splash,first.bead])
      assert(!s.hit && s.supported && s.gl===0)
      if(process.env.FINAL)assert.equal(s.bake,'final')
      if(images&&!compat){
        const file=id+'-'+mode+'.jpg'
        await page.locator('#finder').screenshot({path:out+'/'+file,quality:95})
        shots.push({...s,file})
      }
    }
    return first
  }
  try {
    await aim('drip')
    const ready=await state()
    assert.equal(ready.wet,compat?0:1)
    assert.equal(ready.image,compat?0:384)
    assert.equal(ready.polish,1)
    assert.deepEqual(ready.splash.slice(0,2),[pond.x,pond.z])
    if(!compat){
      await step(1)
      await page.waitForFunction(()=>window.__v7.audio.stats().banks.includes('drops'))
      assert(!(await step(123)).includes('drip'))
      const falling=await take('falling')
      const [x,y,z]=falling.bead
      assert.deepEqual([x,z],[pond.x,pond.z])
      const dt=Math.sqrt(2*(.39-pond.y)/9.81)+falling.splash[2]
      assert(Math.abs(y-(.39-4.905*dt*dt))<.0001)
      const voices=await step(13)
      const impact=await take('impact')
      assert.equal(voices.filter(k=>k==='drip').length,1)
      assert(!impact.bead && impact.splash[2]>=0 && impact.splash[2]<1/120)
      await step(58)
      const wave=await take('ripples')
      assert(Math.abs(wave.splash[2]-.485)<.0084)
      console.log('M1 leak: y',y.toFixed(4),'m →',pond.y,'m, one impact, ring at',wave.splash[2].toFixed(4),'s')
    }
    await aim('sideBasin')
    const diff=await page.evaluate(()=>{
      const q=window.__v7, gl=q.lens.renderer.getContext()
      const u=q.stage.active.root.getObjectByName('foam:basin').material.uniforms
      const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
      const save=u.wet.value
      function read(wet){
        u.wet.value=wet
        q.lens.cut()
        q.lens.draw(q.frame.time,1/60,.88)
        const bytes=new Uint8Array(w*h*4)
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
        return bytes
      }
      const a=read(0),b=read(save)
      let pixels=0,peak=0
      for(let i=0;i<a.length;i+=4) {
        const d=Math.abs(b[i+1]-a[i+1])
        if(d>=8)pixels++
        peak=Math.max(peak,d)
      }
      return {pixels,peak,gl:gl.getError()}
    })
    assert.equal(diff.gl,0)
    if(compat)assert.equal(diff.pixels,0)
    else assert(diff.pixels>250 && diff.peak>=24,JSON.stringify(diff))
    const away={...ready.pose,yaw:ready.pose.yaw+Math.PI}
    await aim(away)
    assert.equal((await state()).wet,0)
    await aim('drip','clay')
    const model=await state()
    assert(!model.wet && !model.polish)
    await aim('records')
    const shops=await state()
    assert(!shops.wet && !shops.polish && !shops.gl)
    assert.deepEqual(errors,[])
    console.log(compat?'Compatibility':'Desktop',ready.bake,'water reflection',diff,'away, clay and shop passes culled')
  } finally {await browser.close()}
}
await check(false)
await check(true)
if(images)await writeFile(out+'/water.json',JSON.stringify(shots,null,2)+'\n')
