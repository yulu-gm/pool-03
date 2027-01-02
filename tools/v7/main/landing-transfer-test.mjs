// C and D share a landing outside the L0 walk. A test that finishes each
// flight in its terminal room cannot exercise a direct change of stairs.
import {launch,local,errors} from '../browser.mjs'
import {modules} from '../import.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const args=process.argv.slice(2),win=args.includes('--win'),low=args.includes('--low')
const target=args.find(v=>v.startsWith('--target='))?.slice(9)??'dist/POOL-03-V7.html'
const out='checks/v7/landing-transfer'+(win?'-win':'')+(low?'-low':'')
mkdirSync(out,{recursive:true})
const {links,saveKey}=await modules(`
 export {links} from './src/v7/shared/world'
 export {saveKey} from './src/v7/shared/registry'`)
const {C,D}=links
import {landingRecords} from './transfer-shots.mjs'
const {open,atDoor,atPipe}=landingRecords(links)
const chrome=await launch()
const result={routes:[],resumed:[]}
const mode=low?'?low':''
const legacy=args.includes('--legacy')
try{
 const page=await chrome.newPage({offline:true,viewport:{width:1080,height:810}})
 const faults=errors(page)
 if(win)await page.addInitScript(low=>{
    Object.defineProperty(navigator,'platform',{get:()=> 'Win32'})
    Object.defineProperty(navigator,'deviceMemory',{get:()=>low?4:8})
 },low)
 const file=local(target)
 await page.goto(file+'?qa'+(low?'&low':''))
 await page.waitForFunction(()=>window.poolQA)
 for(const [name,v,room,to,tag] of [['north',atDoor,'back',D.b.f,'D'],['garage',atPipe,'pipe',C.b.f,'C']]){
   const s=await page.evaluate(async v=>{
     const a=poolQA
     const t=await a.load(v)
     const first=t.active
     await a.wait()
     const {floor,pose,active,tag,visited,time}=a.draw('dv')
     return {floor,pose,active,tag,visited,time,first}
   },v)
   assert.equal(s.tag,tag)
   assert.equal(s.time,v.elapsed)
   for(const key in v.pose)assert(Math.abs(s.pose[key]-v.pose[key])<1e-11,'drift at '+key)
   assert.deepEqual(s.visited,v.visited)
   if(args.includes('--images'))for(const view of ['dv','clean','clay']){
      const raw=await page.evaluate(mode=>{poolQA.draw(mode);return mode==='dv'?null:poolQA.image()},view)
      const path=out+'/'+(legacy?'old-':'')+name+'-'+view+'.png'
      if(raw)writeFileSync(path,Buffer.from(raw.split(',')[1],'base64'))
      else await page.screenshot({path})
   }
   const end=await page.evaluate(async tag=>{
      const a=poolQA
      let s=a.state()
      if(tag==='D'){
        const x=-25.25,z=1.51
        for(let i=0;i<80;i++){
          const {pose:p}=s,d=Math.hypot(p.x-x,p.z-z)
          if(d<.071)break
          s=await a.step(1,{crouch:true,forward:Math.min(1,d*4),dx:p.yaw-Math.atan2(p.x-x,p.z-z)})
        }
        s=await a.step(1,{crouch:true,dx:s.pose.yaw-Math.PI})
      }
      s=await a.step(103,{forward:1,crouch:true})
      const {tag:t,pose,room,floor,active,visited}=s
      return {tag:t,pose,room,floor,active,visited}
   },tag)
   if(legacy){
     assert.equal(end.tag,tag);assert(!end.active.includes(to))
   }else{
     assert.equal(s.floor,'L0')
     assert.deepEqual(s.first.sort(),['L0','flights',to,...(to===C.b.f?['J']:[])].sort())
     assert.equal(end.floor,to)
     assert.equal(end.room,room)
     assert(end.visited.includes(room))
   }
   console.log('resume',v.floor,tag,s.active.join('/'),end.room,end.pose)
   result.resumed.push({name,s,end})
 }
 if(!legacy){
   // Do not cut, teleport, or pre-place a capsule on L0. Follow the V7H
   // paths end to end via the centre of the external apron.
   const route=await page.evaluate(async({C,D,atDoor})=>{
      const a=poolQA,routes=[]
      const start=(k)=>[k.b.world[0]+(k===C?-.92:0),k.b.world[1],k.b.world[2]+(k===D?.94:0)]
      const [x,y,z]=start(C)
      await a.load({...atDoor,pose:{x,y,z,yaw:-Math.PI/2,pitch:0},crouched:false})
      let s=await a.wait()
      for(const [from,to] of [[C,D],[D,C]]){
        const tags=[],changes=[],seen=[],path=[...from.path.slice(1).reverse(),...to.path.slice(1),start(to)]
        // Both treads at x=-10.2 border a guard. Go through the opening
        // between x=-12.1 and -10.2, without ever visiting the gate room.
        path.splice(from.path.length-2,2,[-11.21,0,from.path[0][2]],[-11.21,0,to.path[0][2]])
        let frames=0,length=0,peak=0
        const check=(ok,msg)=>{if(!ok)throw Error(msg+' '+JSON.stringify([s.pose,s.tag,s.room,s.floor,s.active,s.wanted]))}
        check(s.room===from.b.room,'wrong starting room')
        for(const [i,[x,,z]] of path.entries()){
          const last=i===path.length-1
          for(let j=0;;j++){
            const p=s.pose,dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz)
            if(d<(last?.06:.106))break
            check(j<660,'stalled at '+i+' '+[x,z])
            s=await a.step(1,{forward:Math.min(1,d*(last?1.84:3.5)),sprint:from===D,dx:p.yaw-Math.atan2(dx,dz),dy:p.pitch})
            const rise=Math.abs(s.pose.y-p.y)
            peak=Math.max(peak,rise);frames++
            length+=Math.hypot(s.pose.x-p.x,s.pose.z-p.z)
            check(rise<.206&&s.ground&&!s.lost&&!s.loading,'lost ground')
            check(s.room!=='gate','unexpected office detour')
            if(changes.at(-1)!==s.floor)changes.push(s.floor)
            if(s.tag&&tags.at(-1)!==s.tag){
              tags.push(s.tag);s=await a.wait();seen.push(s.active)
            }
            if(s.tag)check(s.wanted.includes('L0')&&s.wanted.includes((s.tag==='C'?C:D).b.f),'missing endpoint')
          }
          a.renderFrame()
        }
        s=await a.step(16)
        check(s.room===to.b.room&&s.floor===to.b.f,'wrong exit')
        check(tags.join('')===(from===C?'CD':'DC'),'missing change of stair')
        check(changes.join('/')===[from.b.f,'L0',to.b.f].join('/'),'wrong floor sequence')
        routes.push({tags,changes,frames,length,peak,seen})
      }
      return routes
   },{C,D,atDoor})
   console.log('traversals',route);result.routes=route
   // Other walks with flush sills can also be saved while the eye
   // already sees across the seam. Check the very first frame, no wait().
   result.thresholds=[]
   for(const key of ['A','B','C','D','E','F','J']){
     const link=links[key]
     for(const reverse of [false,true]){
        const from=reverse?link.b:link.a,to=reverse?link.a:link.b
        const [v,u]=reverse?link.path:[...link.path].reverse()
        const k=.23/Math.hypot(v[0]-u[0],v[2]-u[2])
        const pose={x:v[0]+k*(u[0]-v[0]),y:v[1],z:v[2]+k*(u[2]-v[2]),
          yaw:Math.atan2(u[0]-v[0],u[2]-v[2]),pitch:0}
        const r=await page.evaluate(async fixture=>{
          const a=poolQA,s=await a.load(fixture)
          const end=await a.step(22,{forward:1})
          return {first:s.active,origin:s.floor,tag:s.tag,room:end.room,floor:end.floor}
        },{...atDoor,crouched:false,pose,floor:from.f})
        assert.equal(r.tag,key)
        assert.equal(r.origin,from.f)
        assert(r.first.includes(to.f),key+' missing '+to.f)
        assert.equal(r.floor,to.f)
        assert.equal(r.room,to.room)
        result.thresholds.push(r)
     }
   }
   console.log('first-frame sills',result.thresholds.length)
   // A real localStorage reload and keyboard traversal, no QA controller.
   const save={...atDoor,pose:{x:-25.21,y:4.3,z:2.27492,yaw:Math.PI,pitch:-.12}}
   await page.evaluate(({save,key})=>localStorage.setItem(key,JSON.stringify(save)),{save,key:saveKey})
   await page.goto(file+mode)
   await page.waitForSelector('body[data-ready="1"]')
   assert(!await page.evaluate(()=>window.poolQA))
   await page.locator('#play').click()
   await page.keyboard.down('w')
   await page.waitForFunction(()=>document.querySelector('#tc').textContent==='0:12:56')
   await page.keyboard.up('w');await page.keyboard.press('p')
   await page.waitForSelector('#menu')
   const loaded=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),saveKey)
   assert.equal(loaded.floor,D.b.f)
   assert(loaded.visited.includes('back')&&loaded.pose.z>D.b.world[2]+.5)
   for(const k of Object.keys(open))assert.equal(loaded.flags[k],open[k])
   result.offline={floor:loaded.floor,elapsed:loaded.elapsed,pose:loaded.pose}
   console.log('offline keyboard reload',result.offline)
 }
 assert.deepEqual(faults,[])
 writeFileSync(out+'/'+(legacy?'old-':'')+'report.json',JSON.stringify(result,null,2))
}finally{await chrome.close()}
