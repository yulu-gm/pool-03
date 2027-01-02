// QA only, before automatic exposure, on the actual offline WebGL image.
// node tools/v7/main/passage-wear-test.mjs --main-only [--before=previous.html]
// Use a build with the same bake, camera and lighting for --before.
// Optional --win --low runs the reduced memory path. --images saves triplets.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {launch,local,errors} from '../browser.mjs'
import {prepareTake,reel} from '../reel.mjs'
import {installMeter} from './linear.mjs'
const args=process.argv.slice(2),has=k=>args.includes('--'+k)
const option=(k,d)=>args.find(s=>s.startsWith('--'+k+'='))?.split('=')[1]??d
const low=has('low'),win=has('win'),before=option('before')
const input=option('target',has('main-only')?'dist/main/POOL-03-V7.html':'dist/POOL-03-V7.html')
const dir='checks/v7/passage-wear'+(win?'-win':'')+(low?'-low':'')
mkdirSync(dir,{recursive:true})
const list=reel(true)
// Spot checks at the turn, handrail and collar, in 1152 × 864 screen units.
// The unmodified wings include C/D, which share a single shader and chart.
const points={repairedE:[546,697,691,803],latchE:[365,312,580,429],
  footF:[464,444,556,579],railF:[91,595,262,711],
  vergeJ:[550,302,598,398],crossJ:[165,639,327,840]}
const controls=['desk','landingA','landingB','switchbackC','voidD']
const browser=await launch()
async function render(file,label){
  const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
  const failed=errors(page)
  if(win)await page.addInitScript(low=>{
    Object.defineProperty(navigator,'platform',{get:()=> 'Win32'})
    Object.defineProperty(navigator,'deviceMemory',{get:()=>low?4:8})
  },low)
  await page.goto(local(file)+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA,null,{timeout:60000})
  await page.evaluate(installMeter)
  const shots={}
  for(const name of [...Object.keys(points),...controls]){
    const spot=points[name]
    const pose=await page.evaluate(prepareTake,list.find(t=>t.name===name))
    const images={}
    for(const mode of spot?['clean','dv','clay']:['clean']){
      const state=await page.evaluate(async({mode,spot})=>{
        const {optic,pose,time,y}=poolQA.draw(mode)
        let sum=0,raw
        const cells=spot?undefined:new Array(24*18).fill(0)
        const data=inspectLight(spot?{spot}:{},false,(f,w,h)=>{
          for(let i=0;i<f.length;i+=4){
            const l=.2126*f[i]+.7152*f[i+1]+.0722*f[i+2]
            sum+=l
            if(cells){
              const x=i/4%w,row=Math.floor(i/4/w)
              cells[Math.floor(x*24/w)+24*Math.floor(row*18/h)]+=l*24*18/(w*h)
            }
          }
          sum/=w*h
          raw=crypto.subtle.digest('SHA-256',f)
        })
        const hash=Array.from(new Uint8Array(await raw),x=>x.toString(16).padStart(2,'0')).join('')
        return {optic,pose,time,y,hash,cells,mean:sum,zone:data.patch.spot?.mean,hot:data.hot,ev:data.ev}
      },{mode,spot})
      const {optic,pose:at,time,y,...record}=state
      assert.deepEqual([optic,at,time,y],[pose.optic,pose.pose,pose.at,pose.eye],name+' '+mode)
      assert(record.mean>.0001&&record.ev>0,name+' missing frame')
      if(spot){
        assert.equal(record.hot,0,name+' excess highlights')
        if(has('images'))await page.screenshot({path:dir+'/'+label+'-'+name+'-'+mode+'.jpg',quality:92})
      }
      images[mode]=record
    }
    assert.deepEqual(failed,[])
    const {calls,triangles,programs,pose:position,optic}=pose
    shots[name]={frame:{position,optic,calls,triangles,programs},images}
  }
  await page.close()
  return {sha:createHash('sha256').update(readFileSync(file)).digest('hex'),shots}
}
try{
  const prior=before?await render(before,'before'):null
  const current=await render(input,'after')
  writeFileSync(dir+'/meter.json',JSON.stringify({win,low,prior,current},null,2))
  if(prior)for(const [name,{frame,images}] of Object.entries(current.shots)){
    const base=prior.shots[name]
    assert.deepEqual(frame,base.frame,name+' render budget or camera')
    for(const [mode,a] of Object.entries(images)){
      const b=base.images[mode],key=name+' '+mode
      if(mode==='clay')assert.equal(a.hash,b.hash,key+' must be unchanged')
      else if(!points[name]){
        // Compiling extra code into the same fragment shader can change
        // half-float rounding. Check a full grid as well as the mean.
        const gap=Math.max(...a.cells.map((v,i)=>Math.abs(v-b.cells[i])))
        console.log(name,'maximum cell drift',gap)
        assert(gap<.0001&&Math.abs(a.mean/b.mean-1)<.00002&&a.ev===b.ev,key+' spill')
      }else{
        assert.notEqual(a.hash,b.hash,key+' missing finish')
        assert(Math.abs(a.ev/b.ev-1)<.047&&Math.abs(a.mean/b.mean-1)<.047,key+' global shift')
      }
    }
    if(points[name]){
      const a=images.clean.zone,b=base.images.clean.zone
      console.log(name,'local luminance',b,'→',a)
      // Wear darkens the concrete and bolt seats. The handled upper
      // quadrant of each handrail should pick up a stronger reflection.
      if(name!=='crossJ')assert((a/b-1)*(['latchE','railF'].includes(name)?1:-1)>.008,name+' wear direction')
    }
  }
  console.log('Passage wear:',Object.keys(points).length,'locked clean/DV/clay views,',controls.length,'controls')
}finally{await browser.close()}
