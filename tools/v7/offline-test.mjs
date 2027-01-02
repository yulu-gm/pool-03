// Exercise the packaged page, including both the compressed source and
// embedded Rapier payload. No servers, cross-origin fonts or CDN scripts.
import {launch,local,errors} from './browser.mjs'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const file='dist/POOL-03-V7.html'
const browser=await launch(),renderings=[]
try{
  for(const option of ['native','no-base64','no-stream','rejected']){
    const page=await browser.newPage({viewport:{width:720,height:540},offline:true})
    const issues=errors(page),external=[]
    page.on('request',request=>{if(/^https?:/.test(request.url()))external.push(request.url())})
    await page.addInitScript(mode=>{
      window.inflations=0
      const decompress=globalThis.DecompressionStream
      if(mode==='no-stream')Object.defineProperty(window,'DecompressionStream',{value:undefined})
      else globalThis.DecompressionStream=class{
        constructor(type){
          window.inflations++
          if(mode==='rejected')throw new TypeError('No gzip')
          return new decompress(type)
        }
      }
      if(mode!=='native')Object.defineProperty(Uint8Array,'fromBase64',{value:undefined})
    },option)
    await page.goto(local(file)+'?qa')
    await page.waitForFunction(()=>window.poolQA&&document.body.dataset.ready==='1',null,{timeout:25000})
    const data=await page.evaluate(async()=>{
      const api=window.poolQA
      const before=api.state()
      const s=await api.step(58,{forward:1})
      const d=Math.hypot(s.pose.x-before.pose.x,s.pose.z-before.pose.z)
      const room=await api.place('N+1',[-14.91,1.58,4.124,-14.91,1.038,3.625],{power:1})
      await api.wait();await api.step(4)
      const view=api.draw('clean')
      const shot=api.image()
      await api.step(53,{use:true})
      return {calls:window.inflations,d,start:before.room,room:room.room,triangles:view.gpu.triangles,shot,paper:api.save().flags.paper}
    })
    const hash=createHash('sha256').update(data.shot).digest('hex').slice(0,14)
    console.log(option,data.calls,'inflations',data.start,data.d.toFixed(3),'m',data.room,hash)
    assert.equal(data.start,'desk')
    assert(data.d>1&&data.paper&&data.room==='pbx'&&data.triangles>1000)
    assert.equal(data.calls,option==='no-stream'?0:2)
    assert.deepEqual(external,[]);assert.deepEqual(issues,[])
    renderings.push([data.d,data.triangles])
    await page.close()
  }
  for(const row of renderings)assert.deepEqual(row,renderings[0])
  console.log('PASS · 4 decode paths, identical movement and submission counts',readFileSync(file).length,'bytes')
}finally{await browser.close()}
