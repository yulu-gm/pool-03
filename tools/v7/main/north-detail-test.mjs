// Same-pose optical test of the event. A signal bit by itself does not
// establish that the carriage, release or strip ever moved on screen.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {launch,local,errors} from '../browser.mjs'
import {groups} from '../cameras.mjs'

const dir='checks/v7/north-detail'
mkdirSync(dir,{recursive:true})
const browser=await launch()
try{
  for(const low of [false,true]){
    const width=low?864:1152
    const page=await browser.newPage({viewport:{width,height:width*.75},offline:true})
    const errorsSeen=errors(page)
    await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
    await page.waitForFunction(()=>window.poolQA,null,{timeout:30000})
    const at=async(name,flags={})=>page.evaluate(async({p,flags})=>{
      const q=window.poolQA
      await q.place('N+1',p.slice(0,6),flags,5,p[1])
      await q.wait()
      return q.step(1)
    },{p:groups['N+1'][name],flags})
    const step=(count=1,use=false)=>page.evaluate(([count,use])=>window.poolQA.step(count,{use}),[count,use])
    const flag=(key,x)=>assert.equal(!!x.flags[key],true,'missing '+key)
    let flags={power:1}
    for(const [name,key] of [['post','letter'],['clinic','clinic']]){
      const s=await at(name,flags)
      assert(s.prompt.includes('E'),name+' is out of reach')
      const used=await step(41,true)
      flag(key,used)
      assert(!used.flags.paper)
      flags=used.flags
    }
    const before=await at('paper',flags)
    assert.equal(before.room,'pbx')
    assert(before.prompt.includes('06'))
    const interrupted=await step(34,true)
    assert(!interrupted.flags.paper&&interrupted.progress>.5)
    assert.equal((await step()).progress,0)

    const shot=async name=>{
      const data=await page.evaluate(()=>{
        const q=window.poolQA
        q.draw('clean')
        return q.image()
      })
      writeFileSync(dir+'/'+(low?'low':'full')+'-'+name+'.png',Buffer.from(data.split(',')[1],'base64'))
      return data
    }
    const start=await shot('call')
    const active=await step(60,true)
    flag('paper',active)
    assert(active.motion.paper>.1&&active.motion.paper<.5)
    const moving=await shot('carriage')
    const release=await step(20)
    assert(release.motion.paper>.5&&release.motion.paper<1)
    const stripped=await shot('strip')
    assert.equal((await step(24)).motion.paper,1)
    const save=await page.evaluate(()=>window.poolQA.save())
    const after=await shot('return')
    await at('clinic',{})
    await page.evaluate(s=>window.poolQA.load(s),save)
    const restored=await step(1)
    for(const key of ['power','letter','clinic','paper'])flag(key,restored)
    assert.equal(restored.motion.paper,1)
    assert.equal(restored.prompt,'')
    const reload=await shot('reload')
    const diff=await page.evaluate(async images=>{
      const pixels=await Promise.all(images.map(async url=>{
        const bitmap=await createImageBitmap(await (await fetch(url)).blob())
        const ctx=new OffscreenCanvas(720,540).getContext('2d')
        ctx.drawImage(bitmap,0,0,720,540)
        bitmap.close()
        return ctx.getImageData(0,0,720,540).data
      }))
      function count(a,b,left,top,right,bottom){
        let hits=0
        for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
          const p=(y*720+x)*4
          let d=0
          for(let k=0;k<3;k++)d+=Math.abs(pixels[a][p+k]-pixels[b][p+k])
          if(d>46)hits++
        }
        return hits
      }
      return {
        head:count(0,1,175,89,515,149),
        release:count(0,3,516,295,613,336),
        lamp:count(0,3,517,252,628,287),
        paper:count(1,2,251,327,469,539),
        reload:count(3,4,140,80,635,510)
      }
    },[start,moving,stripped,after,reload])
    console.log(low?'compatible':'default',diff)
    assert(diff.head>70&&diff.release>27&&diff.lamp>52&&diff.paper>10000,'return mechanism was not visible')
    assert(diff.reload<175,'PBX investigation state changed on reload')
    assert.deepEqual(errorsSeen,[])
    writeFileSync(dir+'/'+(low?'low':'full')+'.json',JSON.stringify({diff,flags:restored.flags}))
    await page.close()
  }
  console.log('PASS · letter, admission register, interrupted use, carriage, return relay, strip and reload')
}finally{await browser.close()}
