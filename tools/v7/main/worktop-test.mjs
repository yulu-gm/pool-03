// Recessed ceiling lights and desk surfaces viewed on the regular offline path.
// Read both scene-linear light and the recorded pixels of the clean pass.
import {launch,local,errors} from '../browser.mjs'
import {groups} from '../cameras.mjs'
import {details} from '../details.mjs'
import {modules} from '../import.mjs'
import {installMeter} from './linear.mjs'
import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync} from 'node:fs'
const args=process.argv.slice(2),low=args.includes('--low')
const target=args.find(x=>x.startsWith('--target='))?.slice(9)||'dist/POOL-03-V7.html'
const label=args.find(x=>x.startsWith('--out='))?.slice(6)||'tasks'+(low?'-low':'')
const root='checks/v7/'+label
mkdirSync(root,{recursive:true})
const art=await modules(`
export {build} from './src/v7/main/office'
export {measure} from './src/v7/shared/survey'
export * from './src/v7/shared/charts'`)
const survey=art.measure(art.build),charts=art.charts(survey)
const broad=survey.lights.filter(l=>l.distribution==='batwing')
assert.deepEqual(broad.map(l=>l.id).sort(),['desk:6','typing:2','typing:6','typing:9'])
const fitting=broad.find(l=>l.id==='typing:2')
assert(Math.hypot(fitting.x-11.3712,fitting.y-3.0842,fitting.z-8.3616)<.001)
assert(fitting.power>.75&&fitting.power<.94)
const checksum=charts.checksum
fitting.distribution='prism'
assert.notEqual(art.charts(survey).checksum,checksum,'Rebake after a change of optic')
const refs=groups.L0
const shots={
 // Same entrance, same chief ray as normal play. The pale paper stack
 // has a 3-4 px exposed top here. Compare it with adjacent laminate
 // at the same depth, away from the phone and the visitor's pen.
 register:[refs.desk,{sheet:[416,460,431,462],surface:[443,460,459,465],inactive:[478,167,563,186]}],
 typing:[refs.typing,{writing:[47,664,144,717],back:[659,376,711,420],metal:[243,487,263,649],wall:[780,362,813,440]}],
 startup:[details.find(d=>d.name==='startup').q,{pier:[431,357,457,435],top:[453,451,511,457],files:[235,415,313,475],header:[585,260,643,275],paint:[756,358,780,480]}],
 writing:[ [10.30,1.58,8.38,11.665,.823,8.376],{mat:[566,422,586,442]}],
 lowEye:[ [10.30,.938,8.38,11.665,.823,8.376],{mat:[568,427,584,437]}],
 tea:[refs.tea,{wall:[949,288,1015,513],floor:[91,686,432,796]}],
 tape:[refs.tape,{drawer:[530,375,612,410]}]
}
const report={}
const browser=await launch()
try{
 const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
 const failed=errors(page)
 if(args.includes('--win'))await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=>'Win32'}))
 await page.goto(local(target)+'?qa'+(low?'&low':''))
 await page.waitForFunction(()=>window.poolQA,null,{timeout:40000})
 await page.evaluate(installMeter)
 for(const [name,[q,area]] of Object.entries(shots)){
   for(const mode of ['clean','clay']){
     const {img,...data}=await page.evaluate(async({q,area,mode,save})=>{
       const a=poolQA
       if(mode==='clean'){
         await a.place('L0',q.slice(0,6),q[7]||{},5,q[1]-(q[6]||0))
         await a.wait()
       }
       const s=a.draw(mode)
       const gl=document.getElementById('screen').getContext('webgl2')
       const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,rgba=new Uint8Array(w*h*4)
       gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
       const {patch,ev,peak}=inspectLight(area)
       for(const [key,box] of Object.entries(area)){
         const [l,t,r,b]=box.map(x=>Math.round(x*w/1152))
         const rgb=[]
         for(let j=t;j<b;j++)for(let i=l;i<r;i++){
           const p=4*(w*(h-j-1)+i)
           rgb.push(Math.min(rgba[p],rgba[p+1],rgba[p+2]))
         }
         rgb.sort((a,b)=>a-b)
         const p=q=>rgb[Math.floor(q*rgb.length)]
         Object.assign(patch[key],{min05:p(.05),min50:p(.5),min95:p(.95),hot:rgb.filter(x=>x>=240).length/rgb.length})
       }
       return {patch,ev,peak,calls:s.gpu.calls,img:save?a.image():null}
     },{q,area,mode,save:args.includes('--images')})
     const key=name+'-'+mode
     report[key]=data
     if(img)writeFileSync(root+'/'+key+'.png',Buffer.from(img.split(',')[1],'base64'))
     console.log(key,Object.entries(data.patch).map(([p,u])=>[p,u.mid,u.min05,u.min95,u.hot.toFixed(3)].join(' ')).join(' / '))
   }
 }
 if(!args.some(k=>k.startsWith('--target=')))for(const mode of ['clean','clay']){
   const take=key=>report[key+'-'+mode].patch
   const {surface,sheet,inactive}=take('register')
   const separation=sheet.mid/surface.mid
   if(mode==='clean')assert(separation>1.55&&separation<3.3,'Read paper apart from phenolic top')
   else assert(separation>.79&&separation<1.18,'No unpainted hotspot under the forms')
   assert(inactive.mid<.041&&inactive.mid>.008&&inactive.hot===0,'Spent pan still receives room light')
   const {pier,top}=take('startup')
   assert(pier.mid>.23&&pier.mid<.55&&pier.hot<.035)
   assert(top.hot<.14,'Register sheets clipped in '+mode)
   const {writing,wall,metal,back}=take('typing')
   for(const patch of [writing,take('writing').mat,take('lowEye').mat]){
     assert(patch.hot<.025&&patch.min95<238,'No detail on the machine bench')
     assert(patch.mid>.23&&patch.mid<.54,'Diffuse surface out of range')
   }
   assert(wall.mid>.032&&wall.mid<writing.mid*.62)
   assert(metal.mid>.012&&metal.mid<wall.mid)
   assert(back.mid>.062&&back.mid<.38)
 }
 assert.deepEqual(failed,[])
 writeFileSync(root+'/report.json',JSON.stringify(report,null,2))
}finally{await browser.close()}
