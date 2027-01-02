// Read ungraded linear radiance before autofocus, AGC, bloom or tape.
// Full-frame tests include the tiny caps and glancing pipe runs which can
// otherwise produce a single overbright sample at a multisampled edge.
import {launch,local,errors} from '../browser.mjs'
import {groups} from '../cameras.mjs'
import {installMeter} from './linear.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const args=process.argv.slice(2),low=args.includes('--low'),win=args.includes('--win')
const tag=args.find(v=>v.startsWith('--out='))?.slice(6)||('highlights'+(low?'-low':win?'-win':''))
const target=args.find(v=>v.startsWith('--target='))?.slice(9)||'dist/POOL-03-V7.html'
assert(/^[\w-]+$/.test(tag))
const dir='checks/v7/'+tag
mkdirSync(dir,{recursive:true})
const browser=await launch()
try{
  const p=await browser.newPage({viewport:{width:1152,height:864},offline:true})
  const failures=errors(p),frames=[]
  if(win)await p.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=>'Win32'}))
  await p.goto(local(target)+'?qa'+(low?'&low':''))
  await p.waitForFunction(()=>window.poolQA)
  await p.evaluate(installMeter)
  for(const [floor,shots] of Object.entries(groups)){
    for(const [name,q] of Object.entries(shots)){
      if(args.some(a=>!a.startsWith('-'))&&!args.includes(name)&&!args.includes(floor))continue
      const data=await p.evaluate(async({floor,q,name})=>{
        const a=poolQA
        await a.place(floor,q.slice(0,6),q[7]||{},5,q[1]-(q[6]||0))
        await a.wait()
        return ['clean','clay'].map(mode=>{
          const state=a.draw(mode)
          const patches=name==='ramp'?{pipes:[1,8,428,333]}:{}
          const raw=inspectLight(patches)
          return {mode,samples:state.samples,...raw}
        })
      },{floor,q,name})
      for(const d of data){
        frames.push({name,floor,...d})
        if(d.peak>8||args.includes('--images')){
          const url=await p.evaluate(m=>{poolQA.draw(m);return poolQA.image()},d.mode)
          writeFileSync(dir+'/'+name+'-'+d.mode+'.png',Buffer.from(url.split(',')[1],'base64'))
        }
      }
    }
    const rows=frames.filter(r=>r.floor===floor)
    if(rows.length){
      const top=rows.sort((a,b)=>b.peak-a.peak)[0]
      console.log(floor,rows.length,'frames, peak',top.peak,'in',top.name,top.mode,'at',top.at,'hot samples',rows.reduce((n,d)=>n+d.hot,0))
    }
  }
  writeFileSync(dir+'/sensor.json',JSON.stringify(frames,null,2))
  assert.deepEqual(failures,[])
  assert(frames.length>0)
  if(!args.includes('--survey')){
    const peak=frames.filter(d=>d.peak>8)
    assert(!peak.length,'radiance spike in '+peak.map(r=>r.name+'/'+r.mode+' '+r.peak).join(', '))
  }
}finally{await browser.close()}
