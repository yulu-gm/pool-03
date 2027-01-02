// Walk through each end of the stair, lift and bridge with a moving lamp
// shadow in the foreground. Compare native scene light before metering.
import {launch,local,errors} from '../browser.mjs'
import {installMeter} from './linear.mjs'
import assert from 'node:assert/strict'
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
const args=process.argv.slice(2)
const {links}=JSON.parse(readFileSync('src/v7/shared/plan.json','utf8'))
const out='checks/v7/walk-edges'
mkdirSync(out,{recursive:true})
const browser=await launch()
try{
 const page=await browser.newPage({viewport:{width:456,height:342},offline:true})
 const issues=errors(page)
 await page.goto(local('dist/POOL-03-V7.html')+'?qa')
 await page.waitForFunction(()=>window.poolQA,null,{timeout:45000})
 await page.evaluate(installMeter)
 const report=[]
 for(const [key,v] of Object.entries(links))for(const side of ['a','b']){
   const id=key+side
   if(args.length&&!args.includes(id)&&!args.includes(key))continue
   const d=v[side],dir={E:[1,0],W:[-1,0],N:[0,-1],S:[0,1]}[d.side]
   const data=await page.evaluate(async({d,dir,key})=>{
     const [x,y,z]=d.local,[u,v]=dir,a=poolQA
     const flags={l0Fuse:1,l0Seen:1,l0C:1,l0Key:1,power:1,copy:1,drain:1,mirror:1,tape:1,paper:1,record:1,liftDown:+(d.f==='00')}
     const start=1.09
     await a.place(d.f,[x-u*start,y+1.58,z-v*start,x+.113*u,y+.01,z+.113*v],flags,7,1.58)
     await a.wait()
     const draw=enabled=>{
       a.practical(enabled)
       const s=a.draw('clean')
       let buf
       inspectLight({},false,p=>{buf=p})
       return {s,buf}
     }
     const paths=[]
     for(let leg=0;leg<2;leg++){
       if(leg){
         const {pose}=a.state()
         a.point({yaw:pose.yaw+Math.PI,pitch:pose.pitch})
         await a.step(18,{})
       }
       a.draw('clean')
       const n=leg?57:51,rows=[]
       let prev
       for(let f=0;f<n;f++){
         await a.step(1,{forward:1})
         const b=draw(false),c=draw(true),s=c.s
         let total=0,loss=0,diff=0,rise=0
         for(let i=1;i<b.buf.length;i+=4){
           const m=b.buf[i],shade=m-c.buf[i]
           loss+=shade;total+=m
           if(prev)diff+=Math.abs(shade-prev[i])
           rise=Math.max(rise,-shade)
           c.buf[i]=shade
         }
         prev=c.buf
         const p=s.pose,dx=p.x-d.world[0],dz=p.z-d.world[2]
         const distance=Math.hypot(dx,dz)
         rows.push({f,loss:loss/total,diff:diff/total,rise,owner:s.localCast?.owner||'',tag:s.tag||s.floor,room:s.room,distance})
       }
       paths.push(rows)
     }
     return paths
   },{d,dir,key})
   for(const [i,rows] of data.entries()){
     const peak=rows.reduce((b,r)=>b.diff>r.diff?b:r)
     const cross=rows.find((r,j)=>j&&r.tag!==rows[j-1].tag)
     const loss=Math.max(...rows.map(t=>t.loss))
     const distance=Math.min(...rows.map(r=>r.distance))
     console.log(id,i,rows[0].tag,rows.at(-1).tag,'gap',distance.toFixed(2),'peak',peak.diff.toFixed(4),'change',cross?.diff?.toFixed(4),'loss',loss.toFixed(4))
     // A step has to cross the opening, not just stand near the marker.
     assert.equal(rows[0].tag,i?key:d.f)
     assert.equal(rows.at(-1).tag,i?d.f:key)
     assert(distance<.055&&cross,id+' did not cross')
     assert(peak.diff<.055,id+' sudden field change')
     for(const [j,r] of rows.entries()){
       assert.equal(r.rise,0,id+' scene gained light')
       if(!j)continue
       const prev=rows[j-1]
       if(r.tag!==prev.tag)assert(r.diff<.006,id+' hard cut between layers')
       assert(Math.abs(r.loss-prev.loss)<.034,id+' exposure discontinuity')
     }
     report.push({id,i,rows})
   }
   writeFileSync(out+'/edges.json',JSON.stringify(report))
 }
 if(!args.length)assert.equal(report.length,32)
 assert.deepEqual(issues,[])
}finally{await browser.close()}
