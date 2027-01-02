import {launch,local,errors} from './browser.mjs'
import {installMeter} from './main/linear.mjs'
import {principal,highlights,inspectSceneLighting} from './main/light-study.mjs'
import {reel,prepareTake} from './reel.mjs'
import {mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const args=process.argv.slice(2)
const dir='checks/v7/'+(args.shift()||'review')
if(!/^checks\/v7\/[\w-]+$/.test(dir))throw Error('Relative folder required')
const hash=data=>createHash('sha256').update(data).digest('hex')
const file=args.find(x=>x.startsWith('--target='))?.slice(9)||(args.includes('--main-only')?'dist/main/POOL-03-V7.html':'dist/POOL-03-V7.html')
const sha256=()=>hash(readFileSync(file))
const modes=args.includes('--one')?['clean']:['clean','dv','clay']
const book=args.includes('--photometry'),light=book||args.includes('--light-study')
const extended=light||args.includes('--album')
const list=reel(extended)
const selected=args.filter(n=>!n.startsWith('--'))
if(light&&!selected.length)selected.push(...principal,...(book?highlights:[]))
const tasks=list.filter(({name,floor})=>!selected.length||selected.includes(name)||selected.includes(floor))
for(const n of selected)if(!tasks.some(t=>t.name===n||t.floor===n))throw Error('Unknown shot '+n)
mkdirSync(dir,{recursive:true})
const source=sha256()
const browser=await launch()
try{
  // Match the camera's 8 x 6 render grid and 680k budget by default.
  // A larger explicit viewport is a display test: all three images must
  // use its compositor scale, while the light meter retains native pixels.
  const width=Number(process.env.WIDTH||(args.includes('--low')?952:1152)),height=width*.75
  if(width%4||width<4)throw Error('Use an integral 4:3 viewport')
  const page=await browser.newPage({viewport:{width,height},offline:true,deviceScaleFactor:1})
  const failures=errors(page)
  await page.goto(local(file)+'?qa'+(args.includes('--low')?'&low':''))
  await page.waitForFunction(()=>window.poolQA,null,{timeout:20000})
  if(light)await page.evaluate(installMeter)
  const saved=[]
  for(const take of tasks){
    const {name,floor}=take
    try{
      const p=await page.evaluate(prepareTake,take)
      console.log(name,p.room,p.triangles,p.calls,p.pass)
      const shots={}
      for(const mode of modes){
        const {pose,at,eye,optic,png}=await page.evaluate(mode=>{
          const api=window.poolQA,s=api.draw(mode)
          return {optic:s.optic,pose:s.pose,at:s.time,eye:s.y,png:mode==='dv'||s.w!==innerWidth||s.h!==innerHeight?null:api.image()}
        },mode)
        assert.deepEqual([pose,at,eye,optic],[p.pose,p.at,p.eye,p.optic],'Tripod changed '+name)
        if(light&&mode!=='dv'){
          p.radiance??={}
          p.radiance[mode]=await page.evaluate(inspectSceneLighting)
        }
        const path=dir+'/'+name+'-'+mode+'.png'
        const data=png?Buffer.from(png.split(',')[1],'base64'):await page.screenshot()
        assert.deepEqual([data.readUInt32BE(16),data.readUInt32BE(20)],[width,height],'Capture size')
        shots[mode]=hash(data)
        if(!existsSync(path)||hash(readFileSync(path))!==shots[mode])writeFileSync(path,data)
        if(failures.length)throw Error(failures[0].slice(0,280))
      }
      saved.push({...take,...p,shots})
    }catch(e){console.log('FAILED',floor,name,e.message.slice(0,350));process.exitCode=1;if(failures.length)throw e}
  }
  assert.equal(sha256(),source,'Offline build changed while collecting screenshots')
  writeFileSync(dir+'/measure.json',JSON.stringify(saved,null,2))
  writeFileSync(dir+'/capture.json',JSON.stringify({file,sha256:source,width,height,extended,profile:args.includes('--low')?'low':'default',
    browser:browser.version(),modes,shots:saved.length,complete:!selected.length&&saved.length===list.length},null,2))
}finally{await browser.close()}
