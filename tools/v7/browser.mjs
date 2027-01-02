import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
export const local=file=>pathToFileURL(resolve(file==='dist/POOL-03-V7.html'&&process.argv.includes('--main-only')?'dist/main/POOL-03-V7.html':file)).href
export async function launch(){
  return chromium.launch({channel:'chrome',args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--mute-audio',
    ...(process.platform==='darwin'?['--use-angle=metal']:[])]})
}
export function errors(page){
  const failed=[]
  page.on('pageerror',e=>{console.error(e.message.slice(0,1200));failed.push(e.message)})
  page.on('console',m=>{
    if(m.type()==='error'){console.log(m.text().slice(0,1700));failed.push(m.text())}
    else if(!m.text().includes('ReadPixels'))console.log(m.text().slice(0,650))
  })
  return failed
}
