import { mkdir, writeFile } from 'node:fs/promises'
import { openGame } from './browser.mjs'

const dest=process.env.OUT||'bake/tmp/v7-mall/game'
const scenes=process.argv.slice(2)
const modes=(process.env.MODES||'tape,clean,clay').split(',')
await mkdir(dest,{recursive:true})
const {page,browser,errors}=await openGame({query:process.env.QUERY||'qa',width:+process.env.WIDTH||1280})
try {
  const results=[]
  for(const name of scenes.length?scenes:['court','phone','prom','arcade','mezzanine']){
    let base
    for(const mode of modes){
      const stats=await page.evaluate(([name,mode])=>window.__v7.shot(name,mode),[name,mode])
      if(!base)base=stats.pose
      if(JSON.stringify(base)!==JSON.stringify(stats.pose))throw Error('Camera drift: '+name)
      if(stats.hit||!stats.supported)console.warn('Inaccessible pose: '+name,stats.hit)
      if(process.env.FINAL && (stats.hit||!stats.supported||stats.bake!=='final'))throw Error('Invalid capture '+name)
      const file=name+'-'+mode+'.jpg'
      await page.locator('#finder').screenshot({path:dest+'/'+file,quality:95,animations:'disabled'})
      results.push({file,pose:stats.pose,bake:stats.bake,size:stats.size,room:stats.room})
      console.log(file,stats.bake,stats.room,stats.size.join('x'),stats.calls,stats.triangles)
    }
  }
  await writeFile(dest+'/capture.json',JSON.stringify(results,null,2)+'\n')
  if(errors.length)throw Error(errors.join('\n'))
} finally {await browser.close()}
