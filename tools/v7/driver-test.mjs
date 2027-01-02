// node tools/v7/driver-test.mjs [--main-only] [--restore]
// Hold COMPLETION_STATUS_KHR false on a healthy GL context. Do not fake
// the application clock or force an error through the game QA interface.
import assert from 'node:assert/strict'
import {launch,local,errors} from './browser.mjs'
const browser=await launch()
const recover=process.argv.includes('--restore')
try{
  const page=await browser.newPage({viewport:{width:960,height:720},offline:true})
  const failed=errors(page)
  await page.addInitScript(recover=>{
    Object.defineProperty(navigator,'platform',{get:()=>'Win32'})
    const v=window.watch={queries:0,links:0,frames:0,lost:0,restored:0,start:0,lock:!recover}
    const P=WebGL2RenderingContext.prototype
    const query=P.getProgramParameter,link=P.linkProgram
    P.getProgramParameter=function(p,key){
      if(key===0x91b1&&v.lock){
        if(!v.start)v.start=performance.now()
        v.queries++
        return false
      }
      return query.apply(this,arguments)
    }
    P.linkProgram=function(){v.links++;return link.apply(this,arguments)}
    document.addEventListener('webglcontextlost',()=>v.lost++,true)
    document.addEventListener('webglcontextrestored',()=>v.restored++,true)
    function count(){v.frames++;requestAnimationFrame(count)}
    requestAnimationFrame(count)
  },recover)
  await page.goto(local('dist/POOL-03-V7.html')+'?qa',{waitUntil:'domcontentloaded'})
  const capable=await page.evaluate(()=>!!document.getElementById('screen').getContext('webgl2').getExtension('KHR_parallel_shader_compile'))
  if(!capable)console.log('Host has no KHR_parallel_shader_compile')
  else{
    const ready=()=>page.waitForFunction(()=>!!window.poolQA&&!poolQA.state().lost&&document.getElementById('fault').hidden,null,{timeout:30000})
    const reset=()=>page.evaluate(()=>{
      const ext=document.getElementById('screen').getContext('webgl2').getExtension('WEBGL_lose_context')
      ext.loseContext()
      setTimeout(()=>ext.restoreContext(),330)
    })
    if(recover){
      await ready()
      await page.evaluate(()=>{watch.lock=true})
      await reset()
    }
    await page.waitForFunction(()=>!document.getElementById('fault').hidden&&document.getElementById('again').textContent.includes('兼容'),null,{timeout:68000})
    const notice=await page.evaluate(()=>({...watch,delay:performance.now()-watch.start,focus:document.activeElement.id}))
    console.log('Driver fallback',notice)
    assert(notice.delay>=44900&&notice.delay<65000&&notice.queries>150&&notice.frames>250)
    assert.equal(notice.focus,'again')
    assert.equal(notice.lost,+recover)
    if(!recover)assert.equal(notice.links,1)
    await page.waitForFunction(t=>watch.frames>t+15,notice.frames)
    assert.equal(await page.evaluate(()=>watch.queries),notice.queries)
    await page.locator('#again').click()
    await ready()
    const current=await page.evaluate(()=>({s:poolQA.draw('clean').gpu,...watch}))
    assert.equal(current.queries,notice.queries)
    assert(current.s.calls>0&&current.s.triangles>0)
    assert(current.links>notice.links)
    // Keep the native extension stalled. Rebuilding the GL state after a
    // second incident must reuse the user's selection without a reload.
    await reset()
    await page.waitForFunction(n=>watch.restored>n&&poolQA.state().recoveries>n,notice.lost,{timeout:30000})
    await ready()
    const after=await page.evaluate(()=>({s:poolQA.draw('dv').gpu,...watch}))
    assert.equal(after.queries,notice.queries)
    assert.equal(after.lost,notice.lost+1)
    assert.equal(after.restored,after.lost)
    assert(after.s.calls>0&&after.s.triangles>0)
    assert.deepEqual(failed,[])
    console.log('Rebuilt in place',after)
  }
}finally{await browser.close()}
