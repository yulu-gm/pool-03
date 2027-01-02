// Freeze a real camera in front of the return pattern, then a metre-wide
// control patch behind 03. Measure sensor radiance, never tone-mapped DV.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {launch,errors,local} from '../browser.mjs'
import {groups} from '../cameras.mjs'
import {installMeter} from './linear.mjs'
const args=process.argv.slice(2),low=args.includes('--low'),save=args.includes('--images')
const file=args.find(k=>k.startsWith('--target='))?.slice(9)||'dist/POOL-03-V7.html'
const id=args.find(k=>k.startsWith('--out='))?.slice(6)||'return03'+(low?'-low':'')
if(!/^[\w-]+$/.test(id))throw Error('Use a folder name')
const folder='checks/v7/'+id
mkdirSync(folder,{recursive:true})
const results={}
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:960,height:720},offline:true})
  const problems=errors(page)
  await page.goto(local(file)+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA,null,{timeout:44000})
  await page.evaluate(installMeter)
  for(const name of ['bounce03','tile03','static03','dry03','dawn03']){
    // The deeper glazing admits a water return at the base of the
    // numerals. Keep that full sample. Separate its direct shadow on
    // the same pixels, and independently use the last bay (z > 15)
    // where the entire glazed opening is below the required angle.
    const q=name==='dry03'?[16.64,1.58,15.52,14.52,1.26,15.52]:groups['P−1'][name==='static03'?'tile03':name]
    const {png,...report}=await page.evaluate(async({name,q,save})=>{
      const a=poolQA
      await a.place('P−1',q,{},5,q[1]);await a.wait()
      a.wallReturn(name!=='static03')
      let width=0,height=0,png,points=[],programs
      const roi=name==='bounce03'?[.29,.17,.78,.78]:name!=='dawn03'?[.36,.536,.64,.88]:[.17,.661,.59,.883]
      const images=[],totals=[],peaks=[],ev=[],costs=[]
      for(let j=0;j<12;j++){
        const t=5+j*.263
        const s=await a.place('P−1',q,{},t,q[1])
        programs??=s.programs
        if(s.programs!==programs||s.lost)throw Error('New shader or lost context in stationary take')
        costs.push({triangles:s.gpu.triangles,calls:s.gpu.calls,targets:s.buffers.textures})
        if(save&&(j===0||j===9))(png??=[]).push(a.image())
        const v=window.inspectLight({},false,(f,w,h)=>{
          if(!points.length){
            width=w;height=h
            for(let y=Math.round(h*roi[1]);y<h*roi[3];y+=2)for(let x=Math.round(w*roi[0]);x<w*roi[2];x+=2)
              points.push(4*(x+(h-1-y)*w))
          }
          const frame=points.map(i=>.244*f[i]+.672*f[i+1]+.084*f[i+2])
          totals.push(frame.reduce((x,y)=>x+y,0)/frame.length)
          images.push(frame)
        })
        peaks.push(v.peak);ev.push(v.ev)
      }
      const spans=points.map((_,i)=>{
        let lo=Infinity,hi=0
        for(const frame of images){lo=Math.min(lo,frame[i]);hi=Math.max(hi,frame[i])}
        return (hi-lo)/Math.max(.004,.5*(hi+lo))
      }).sort((a,b)=>a-b)
      const qtile=p=>spans[Math.floor(p*spans.length)]
      const mean=totals.reduce((x,y)=>x+y,0)/totals.length
      const drift=(Math.max(...totals)-Math.min(...totals))/mean
      return {width,height,programs,taps:points.length,png,mean,drift,mid:qtile(.5),p90:qtile(.9),p99:qtile(.99),
        totals,peaks,ev,costs}
    },{name,q,save})
    if(png)for(const [i,b] of png.entries())
      writeFileSync(folder+'/'+name+'-'+i+'.png',Buffer.from(b.split(',')[1],'base64'))
    results[name]=report
    const {taps,mean,drift,mid,p90,p99}=report
    console.log(name,taps,'samples, mean, drift, temporal range median/90%/99%',...[mean,drift,mid,p90,p99].map(n=>n.toFixed(5)))
    assert.deepEqual(problems,[])
  }
}finally{await browser.close()}
writeFileSync(folder+'/samples.json',JSON.stringify(results,null,2))
if(!args.includes('--survey')){
  const {bounce03:b,tile03:t,dawn03:w}=results
  assert(b.mid>.024&&b.mid<1.19&&b.drift<.17,'wall caustics must move without pulsing the whole surface')
  assert(results.static03.p90<.002,'direct shadow behind 03 must stay fixed')
  assert(results.dry03.p90<.002,'dry shadow must stay fixed with all water optics on')
  assert(t.mid<.002&&t.p99>.003&&t.p99<.1&&t.drift<.003,'reflected band should be local to the foot of the wall')
  assert(w.p90>.07,'water is stationary')
  for(const r of Object.values(results)){
    assert(Math.max(...r.peaks)<8)
    assert.equal(new Set(r.costs.map(c=>c.targets)).size,1)
  }
}
