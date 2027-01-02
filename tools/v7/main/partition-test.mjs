// Independent light-meter strips along and across the 14 / C room junction.
// Same optical positions in clean, DV and neutral material, with the six
// corridor lamp channels alive, isolated and fully restored.
import {launch,local,errors} from '../browser.mjs'
import {installMeter} from './linear.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const args=process.argv.slice(2),low=args.includes('--low'),win=args.includes('--win')
const target=args.find(v=>v.startsWith('--target='))?.slice(9)
const label=args.find(v=>v.startsWith('--out='))?.slice(6)||'partition'+(low?'-low':win?'-win':'')
assert(/^[\w-]+$/.test(label))
const dir='checks/v7/'+label
mkdirSync(dir,{recursive:true})
const b=await launch(),result={}
try{
  const p=await b.newPage({offline:true,viewport:{width:1152,height:864}})
  const failed=errors(p)
  if(win)await p.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=>'Win32'}))
  await p.goto(local(target||'dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
  await p.waitForFunction(()=>window.poolQA)
  await p.evaluate(installMeter)
  const start=[5.26,1.58,1.2,19.5,1.4,1.2],joint=[18.47,1.58,2.19,20.60,2.86,5.98]
  for(const [name,at,active] of [['far',start,'blackout'],['near',joint,'power'],['window',joint,'window'],['quiet',start,'window']]){
    const near=at===joint
    const state=await p.evaluate(async({at,active})=>{
      const a=poolQA
      await a.place('L0',at,{tape:1,copy:1,...(active==='window'?{l0Seen:1,l0Window:7.3,shadow:1}:{})})
      await a.wait()
      await a.step(2)
      if(active==='blackout'){await a.step(1,{use:true});await a.step(365)}
      return a.state().clip
    },{at,active})
    if(active==='blackout')assert(state.lamps.every(v=>v<.01))
    if(active==='window')assert.equal(state.stage,'window')
    for(const mode of ['clean','clay','dv']){
      if(mode==='dv'&&!args.includes('--images'))continue
      const data=await p.evaluate(({mode,near,images})=>{
        poolQA.draw(mode)
        const read=inspectLight(near?{joint:[579,343,585,399],left:[555,343,575,399],right:[590,343,610,399]}:
          {joint:[776,369,781,425],left:[765,369,773,425],right:[785,369,793,425],spill:[546,404,602,451]})
        const {joint,left,right,spill}=read.patch
        return {image:images&&mode!=='dv'?poolQA.image().split(',')[1]:'',metrics:{
          seam:joint.hi,peak:joint.q95,flanks:[left.mid,right.mid],contrast:joint.hi/Math.max(.0001,left.mid,right.mid),
          spill:spill?.mid,hdr:read.hdr,hot:read.hot}}
      },{mode,near,images:args.includes('--images')})
      const id=name+'-'+mode
      if(args.includes('--images')){
        const path=dir+'/'+id+'.png'
        if(mode==='dv')await p.screenshot({path})
        else writeFileSync(path,Buffer.from(data.image,'base64'))
      }
      if(mode!=='dv'){
        result[id]=data.metrics
        console.log(id,JSON.stringify(data.metrics))
      }
    }
  }
  writeFileSync(dir+'/meter.json',JSON.stringify(result,null,2))
  if(!target)for(const [id,m] of Object.entries(result)){
    assert(!m.hot&&m.contrast<1.6,id+' uncontrolled light at opaque junction · '+JSON.stringify(m))
    if(m.spill!==undefined)assert(m.spill>.05,id+' lost actual stair spill')
  }
  assert.deepEqual(failed,[])
}finally{await b.close()}
