import {launch,local,errors} from '../browser.mjs'
import {installMeter} from './linear.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {groups} from '../cameras.mjs'
const args=process.argv.slice(2),low=args.includes('--low')
const full=args.includes('--full')
const dir='checks/v7/footprint'+(full?'Exact':'')+(low?'Low':'')
mkdirSync(dir,{recursive:true})
const browser=await launch()
try{
 const page=await browser.newPage({offline:true,viewport:{width:1152,height:864}})
 const failed=errors(page)
 if(args.includes('--win'))await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=>'Win32'}))
 await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(full?'&fullCast':'')+(low?'&low':''))
 await page.waitForFunction(()=>window.poolQA,null,{timeout:33000})
 await page.evaluate(installMeter)
 const survey=[]
 const poses={
   hall:[6.36,1.56,1.221,7.73,.014,1.221],
   east:[6.52,1.56,1.221,12.213,.174,1.22],
   feet:[6.04,1.56,1.221,6.12,.014,1.24],
   follow:[6.76,1.56,1.221,7.94,.014,1.22],
   slant:[6.75,1.56,1.54,8.31,.021,2.14],
   kneel:[6.37,.92,1.21,6.99,.017,1.23],
   dead:[6.38,1.56,1.2,4.892,.07,1.26],
   counter:[-15.46,1.59,1.05,-13.32,.55,.83],
   startup:groups.L0.east
 }
 for(const [name,q] of Object.entries(poses)){
   const r=await page.evaluate(async({name,q,save})=>{
     const a=poolQA
     await a.place('L0',q.slice(0,6),q[7]||{},4,q[1]-(q[6]||0));await a.wait()
     a.draw('clean');a.draw('clean');a.draw('clean')
     const frame=(b)=>{
       a.practical(b)
       const s=a.draw('clean')
       let pixels
       const m=inspectLight({},false,(p,w,h)=>{pixels=p})
       return {pixels,photo:save?a.image():null,m,s}
     }
     const x=frame(false),y=frame(true)
     let max=0,deep=0,up=0,total=0,loss=0,at=0,increase=0
     const {w,h}=x.m
     for(let i=1;i<x.pixels.length;i+=4){
       const p=x.pixels[i],q=y.pixels[i],d=p-q
       total+=p;loss+=d;deep+=+(d>.008&&d>.074*p)
       if(d<-.00001){up++;increase=Math.max(increase,-d)}
       if(p>.01&&d/p>max){max=d/p;at=(i-1)/4}
     }
     const detail=({s,m})=>({calls:s.gpu.calls,poly:s.gpu.triangles,p:s.programs,hot:m.hot})
     return {name,max,deep,up,increase,loss:loss/total,at:[at%w,h-1-Math.floor(at/w)],tag:y.s.room,pose:y.s.local,cast:y.s.localCast,x:detail(x),y:detail(y),before:x.photo,after:y.photo}
   },{name,q,save:args.includes('--images')})
   const {before,after,...data}=r
   if(before)for(const [img,mode] of [[before,'off'],[after,'clean']])writeFileSync(dir+'/'+name+'-'+mode+'.png',Buffer.from(img.split(',')[1],'base64'))
   const {x,y,cast}=data,count=cast?.views??0
   assert.equal(x.hot+y.hot,0)
   assert.equal(x.p,y.p,'Unexpected shader compilation')
   assert.equal(y.calls-x.calls,+!!count)
   assert.equal(y.poly-x.poly,count*(full?19745:1775))
   assert.equal(data.up,0)
   assert(count>=0&&count<=(low?0:4))
   if(low)assert.equal(data.deep+data.loss,0)
   else if(['hall','follow','slant','kneel','feet'].includes(name)){
     assert.equal(cast.owner,'L0')
     assert(data.deep>27000&&data.max>.214&&data.max<.955&&data.loss>.019,name+' insufficient shadow')
   }
   survey.push(data)
   console.log(name,count,y.poly-x.poly,data.deep,data.loss.toFixed(5))
 }
 assert.deepEqual(failed,[])
 writeFileSync(dir+'/survey.json',JSON.stringify(survey,null,2))
}finally{await browser.close()}
