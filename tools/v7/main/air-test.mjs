// Quantify atmospheric scatter upstream of exposure. The paired frames
// use one camera integration and differ only by the participating light.
import assert from 'node:assert/strict'
import {launch,local,errors} from '../browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import {reel,prepareTake} from '../reel.mjs'
import {modules} from '../import.mjs'
import {installMeter} from './linear.mjs'
const {probeLayout,air,coatings}=await modules(`
  export {probeLayout} from './src/v7/shared/probes'
  export {air,coatings} from './src/v7/main/coatings'`)
const shape=air.plant,points=coatings.plant
const mock={rows:113,checksum:'test',points:2088,faces:348,floorRows:640}
const before=probeLayout(points,mock,true),after=probeLayout(points,mock,true,shape)
assert.equal(after.height-before.height,shape.rows)
assert.equal(after.revision,6)
assert.equal(after.width,512)
assert(before.gradients.checksum===after.gradients.checksum&&before.practicalRows===after.practicalRows)
assert.throws(()=>probeLayout(points,undefined,false,shape))
assert.throws(()=>probeLayout([],mock,true,shape))
for(const v of [{density:0},{lo:[]},{rows:3.2},{hi:shape.lo},{lo:[NaN,0,0]},{rows:512}])
  assert.throws(()=>probeLayout(points,mock,true,{...shape,...v}))
const args=process.argv.slice(2),low=args.includes('--low')
const target=args.find(t=>t.startsWith('--out='))?.slice(6)||('pathLight'+(low?'Low':''))
assert(/^[\w-]+$/.test(target))
const out='checks/v7/'+target
mkdirSync(out,{recursive:true})
const browser=await launch()
try{
 const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
 const failed=errors(page)
 if(args.includes('--win'))await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=>'Win32'}))
 await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
 await page.waitForFunction(()=>window.poolQA,null,{timeout:40000})
 await page.evaluate(installMeter)
 const shots='bay nearPier pipe backup service serviceDim ramp panel video cars rise reserveLight control crossJ blockedPier'.split(' ')
 const rows=[]
 for(const t of reel(true)){
   if(!shots.includes(t.name))continue
   const initial=await page.evaluate(prepareTake,t)
   const {before,after,...data}=await page.evaluate(({save})=>{
      const a=window.poolQA
      a.air(false);a.draw('clean')
      const shot=(enabled)=>{
        a.air(enabled)
        const s=a.draw('clean',true,true,true)
        let data
        const m=inspectLight({},false,(p)=>{data=p})
        return {m,s,data,image:save?a.image():null}
      }
      const x=shot(false),y=shot(true)
      let old=0,total=0,difference=0,positive=0,maximum=0,shade=0,amount=0
      for(let i=1;i<x.data.length;i+=4){
        const a=x.data[i],b=y.data[i],d=b-a
        old+=a;total+=b;difference+=Math.abs(d);positive+=+(d>.0015);maximum=Math.max(maximum,Math.abs(d))
        if(a<.012){shade+=d;amount++}
      }
      const n=x.data.length/4
      return {old:old/n,total:total/n,difference:difference/old,positive:positive/n,shade:shade/Math.max(1,amount),
        maximum,hot:y.m.hot,calls:y.s.gpu.calls-x.s.gpu.calls,poly:y.s.gpu.triangles-x.s.gpu.triangles,ev:[x.m.ev,y.m.ev],before:x.image,after:y.image}
   },{save:args.includes('--images')})
   if(before)for(const [version,png] of [['-off',before],['-clean',after]])writeFileSync(out+'/'+t.name+version+'.png',Buffer.from(png.split(',')[1],'base64'))
   console.log(t.name,data.old.toFixed(4),data.total.toFixed(4),data.difference.toFixed(5),data.positive.toFixed(3),data.shade.toFixed(5),data.maximum.toFixed(4),data.hot)
   rows.push({id:t.name,room:initial.room,...data})
   assert.equal(data.hot,0)
   assert.equal(data.ev[0],data.ev[1])
   assert.equal(data.calls,0)
   assert.equal(data.poly,0)
 }
 writeFileSync(out+'/light.json',JSON.stringify(rows,null,2))
 for(const v of rows){
   assert(v.difference < .135,v.id+' loses contrast')
   assert(v.shade < .0049,v.id+' lifted black')
   if(low||v.id==='crossJ')assert.equal(v.difference,0,'Unexpected scattering in '+v.id)
 }
 const get=id=>rows.find(v=>v.id===id)
 for(const name of shots)assert(get(name),'Missing '+name)
 if(!low){
   assert(get('pipe').difference>.04&&get('bay').difference>.025)
   assert(get('reserveLight').shade<get('pipe').shade*.68)
   assert(get('nearPier').difference<get('bay').difference)
 }
 // Walk down the entire middle third of the pipe run. Compare the
 // linear field with the same frame rendered in vacuum. Integrate just
 // the light gained or lost, so a fixed mullion crossing a pixel is
 // not mistaken for a momentary change in the air along the view ray.
 if(args.includes('--walk')){
   await page.setViewportSize({width:576,height:432})
   const tracks=[]
   for(const power of [1,0]){
     const track=await page.evaluate(async(power)=>{
       const a=poolQA
       await a.place('B−2',[24,1.62,.35,5,1.53,.35],{power,l0C:1},5,1.62)
       await a.wait()
       const start=a.draw('clean')
       let previous,step=0,peak=0,dark=0,length=0
       const tape=[]
       for(let i=0;i<96;i++){
         const data=await a.step(3,{forward:1})
         length=Math.abs(data.local.x-start.local.x)
         if(data.room!=='pipe')throw Error('Left service aisle '+data.room)
         let old,change=0,count=0
         for(const on of [false,true]){
           a.air(on)
           const s=a.draw('clean',true,true,true)
           const m=inspectLight({},false,field=>{
             if(!on){old=field;return}
             for(let k=1;k<field.length;k+=4){
               change+=Math.abs(field[k]-old[k]);count++
             }
           })
           if(m.hot||s.lost)throw Error('Invalid frame')
           dark=Math.max(dark,m.dark)
         }
         const mean=change/count
         if(previous!==undefined)step=Math.max(step,Math.abs(previous-mean))
         peak=Math.max(peak,mean)
         tape.push(mean);previous=mean
       }
       return {power,step,peak,dark,length,tape}
     },power)
     const {tape,...info}=track
     console.log('walk',info)
     tracks.push(track)
     assert(track.length>6&&track.length<15)
     assert(track.step<.00075)
     if(low)assert.equal(track.peak,0)
     else assert(track.peak>.0004&&track.peak<.005)
   }
   writeFileSync(out+'/motion.json',JSON.stringify(tracks,null,2))
 }
 assert.deepEqual(failed,[])
}finally{await browser.close()}
