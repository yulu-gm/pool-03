import {launch,local,errors} from './browser.mjs'
import {shots} from './cameras.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
const dir='checks/v7/'+(process.argv[2]||'first')
if(!/^checks\/v7\/[\w-]+$/.test(dir))throw Error('Local study folder only')
mkdirSync(dir,{recursive:true})
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:1152,height:864}})
  const failures=errors(page)
  await page.goto(local('checks/v7/study.html'))
  await page.waitForFunction(()=>typeof window.take==='function',null,{timeout:32000})
  for(const [id,point] of Object.entries(shots)){
    if(process.argv.length>3&&!process.argv.slice(3).includes(id))continue
    for(const view of ['clean','clay','dv']){
      const photo=await page.evaluate(({point,view})=>{
        const result=window.take(point,view)
        return {result,png:document.querySelector('canvas').toDataURL('image/png')}
      },{point,view})
      if(failures.length)throw Error('GL errors '+failures.length)
      if(view==='clean')console.log(id,JSON.stringify(photo.result))
      writeFileSync(dir+'/'+id+'-'+view+'.png',Buffer.from(photo.png.split(',')[1],'base64'))
    }
  }
}finally{await browser.close()}
