// Run after the offline build: node tools/v7/main/choices-test.mjs [paper|water|recover] [--images] [--compare]
// Branch tests from the real front desk. The player only uses movement, look
// and action keys. Reload checks pass the game's unmodified save back to it.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {launch,local,errors} from '../browser.mjs'

const plan=JSON.parse(readFileSync('src/v7/shared/plan.json','utf8'))
const out='checks/v7/choices'
const args=process.argv.slice(2)
const branches=['paper','water','recover']
const selected=args.filter(a=>!a.startsWith('--'))
for(const a of args)assert([...branches,'--images','--compare'].includes(a),'Unknown argument '+a)
mkdirSync(out,{recursive:true})
const browser=await launch()
try{
  for(const branch of selected.length?selected:branches){
    const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
    const faults=errors(page)
    await page.goto(local('dist/POOL-03-V7.html')+'?qa')
    await page.waitForFunction(()=>window.poolQA,null,{timeout:45000})
    const rows=[]
    await page.exposeFunction('recordChoice',row=>{
      rows.push(row)
      console.log(branch,row.test,row.room,Math.round(row.distance)+'m',row.objective)
      writeFileSync(out+'/'+branch+'.json',JSON.stringify(rows,null,2))
    })
    await page.exposeFunction('captureChoice',async name=>{
      await page.screenshot({path:out+'/'+branch+'-'+name+'.png'})
    })
    try{
      const final=await page.evaluate(async ({plan,branch,images,compare})=>{
        const api=window.poolQA,{hypot,atan2,min,cos,sin}=Math
        let s=api.state(),distance=0,peak=0,nearest=Infinity,steps=0
        const flags=()=>s.flags
        const need=(ok,what)=>{
          if(!ok)throw Error(what+' @ '+s.floor+'/'+s.room+' '+JSON.stringify(s.local)+' '+[s.prompt,s.caption,s.objective].join(' / '))
        }
        const world=(floor,[x,z])=>{
          if(!floor)return [x,z]
          const {origin:o,axisX:u,axisZ:v}=plan.floors[floor]
          return [o[0]+x*u[0]+z*v[0],o[2]+x*u[2]+z*v[2]]
        }
        async function tick(n=1,keys={}){
          if(n>1&&s.clip?.stage==='chase'){
            for(let i=0;i<n;i++)await tick(1,keys)
            return
          }
          const prev=s,stage=prev.clip?.stage
          s=await api.step(n,keys)
          steps+=n
          if(s.tag&&s.tag!==prev.tag)s=await api.wait()
          need(!s.floor.startsWith('M')&&s.tag!=='J','Unexpected crossing')
          need(s.clip?.stage!=='caught','Caught during route')
          if(s.clip?.stage==='chase'&&s.clip.porter.visible){
            nearest=min(nearest,hypot(s.local.x-s.clip.porter.x,s.local.z-s.clip.porter.z))
            peak=Math.max(peak,s.clip.pressure)
          }
          if(s.floor===prev.floor)distance+=hypot(s.pose.x-prev.pose.x,s.pose.z-prev.pose.z)
          if(s.room!==prev.room||s.clip?.stage!==stage)api.renderFrame()
        }
        async function log(test,resume=false){
          if(resume){
            const save=api.save(),prior=s.clip
            need(save,'No save at '+test)
            await api.load(JSON.parse(JSON.stringify(save)))
            s=await api.wait()
            need(s.floor===save.floor&&hypot(...['x','y','z'].map(k=>s.pose[k]-save.pose[k]))<.001,'Moved on reload')
            for(const [key,value] of Object.entries(save.flags))need(s.flags[key]===value,'Reload dropped '+key)
            if(prior?.stage==='chase'){
              const after=s.clip
              need(after?.stage==='chase'&&after.clue===prior.clue,'Lost active chase')
              for(const key of ['bell','signal'])need(Math.abs(after[key]-prior[key])<.02,'Lost '+key+' on reload')
              need(after.porter.visible===prior.porter.visible&&
                hypot(after.porter.x-prior.porter.x,after.porter.z-prior.porter.z)<.02,'Pursuer moved on reload')
            }
            await tick(3)
          }
          // Pause the simulation at the same eye height for every comparison.
          const pair=compare&&['desk','window','night','bell','playback','waterline','no-date','finish'].includes(test)
          if(pair)for(const mode of ['clean','clay']){
            api.draw(mode)
            await window.captureChoice(test+'-'+steps+'-'+mode)
          }
          api.draw('dv',false)
          if(images||pair)await window.captureChoice(test+'-'+steps+'-dv')
          api.key('KeyJ')
          const objective=document.querySelector('#objective').textContent
          const evidence=Array.from(document.querySelectorAll('#evidence dt'),e=>e.textContent)
          api.key('KeyJ')
          need(objective,'Empty journal at '+test)
          if(test==='tape-return')need(/B1|C 梯/.test(objective),'Sent back to the locker')
          if(test==='power'&&!flags().tape)need(/留底|录像机|资料室/.test(objective),'No clue to the backup')
          if(test==='no-date')need(/总机|纸带/.test(objective),'No way to verify the date')
          if(test==='new-tape'){
            need(/C 梯.*转存带.*D 梯/.test(objective),'Playback alternative not visible at C/D')
            const entry=Array.from(document.querySelectorAll('#evidence dd'),e=>e.textContent).join(' ')
            need(entry.includes('核对声道')&&!entry.includes('得找 17 号'),'Stale 17 instruction')
          }
          if(test==='recovered')need(!evidence.some(t=>t.includes('留底')),'Stale preview in journal')
          await window.recordChoice({test,resume,floor:s.floor,room:s.room,at:s.local,stage:s.clip?.stage,
            distance,steps,peak,nearest:Number.isFinite(nearest)?nearest:null,objective,evidence,
            prompt:s.prompt,caption:s.caption,flags:flags(),visited:s.visited,
            bell:s.clip?.bell,signal:s.clip?.signal,porter:s.clip?.porter})
        }
        async function walk(path,floor=s.floor,reloadAt=-1){
          for(const point of path){
            const [tx,tz]=world(floor,point),last=point===path.at(-1)
            let best=Infinity,blocked=0
            while(true){
              const x=s.pose.x-tx,z=s.pose.z-tz,d=hypot(x,z)
              if(d<(last?.045:.145))break
              if(d<best-.005){best=d;blocked=0}
              need(++blocked<60,'Blocked approaching '+point)
              const dx=s.pose.yaw-atan2(x,z)
              await tick(1,{forward:min(1,d*(last?1.62:3.22)),sprint:true,dx:atan2(sin(dx),cos(dx)),dy:s.pose.pitch})
              if(s.clip?.stage==='blackout')return
            }
            if(point===path[reloadAt]){
              need(!!s.tag,'No stair under player')
              await log('landing-'+s.tag+'-'+s.floor,true)
            }
          }
          await tick(10)
        }
        const go=(...path)=>walk(path)
        async function pass(tag){
          const {path,a,b}=plan.links[tag],reverse=s.floor===b.f,target=reverse?a:b
          need(s.floor===(reverse?b:a).f,'Wrong stair '+tag)
          const points=path.map(([x,,z])=>[x,z])
          if(reverse)points.reverse()
          const [x,z]=points.at(-1),[u,v]=points.at(-2),k=.82/hypot(x-u,z-v)
          await walk([...points,[x+k*(x-u),z+k*(z-v)]],null,Math.floor(points.length/2))
          need(s.floor===target.f&&s.room===target.room,'Landing '+tag)
        }
        async function look(at){
          if(at){
            const [x,y,z]=at,[u,v]=world(s.floor,[x,z]),a=s.pose.x-u,b=s.pose.z-v
            await tick(1,{dx:s.pose.yaw-atan2(a,b),dy:s.pose.pitch-atan2(y-s.local.y-s.y,hypot(a,b))})
          }
          await tick(2)
          api.renderFrame()
        }
        async function use(label,frames,at){
          await look(at)
          need(s.prompt.includes(label),'No prompt for '+label)
          await tick(frames,{use:true})
          await tick(2)
        }
        const sun=[[35.209,7.2],[35.209,-1.666],[16.767,-1.666],[16.767,11.52],[7.55,11.52],[6.194,13.132],[3.103,13.132]]
        const route=[[-16.21,1.2],[-24.9,1.2],[-30.46,1.2]]
        const garage=[[24.86,.35],[3,.35],[-1.12,.35],[-1.12,4.412],[-5.234,4.412],[-5.22,.431],[-12.921,.431],
          [-12.921,-6.031],[-10.326,-6.031],[-10.326,-9.735],[-7.9,-10.52]]
        const tv=[[-7.9,-10.52],[-2.55,-10.85],[1,-10.85],[13.668,-10.85],[16.42,-9.22],[18.15,-9.22]]
        const south=[[17.75,7.8],[28.29,7.8]]
        const pbx=[[17.75,7.8],[-11.4,7.8],[-11.4,4.124],[-14.91,4.124]]
        const guest=[[-20.9,6.3],[-17.15,7.08],[-17.15,8.05],[1.75,8.05]]
        const console05=[[1.75,8.05],[8.586,8.05],[8.586,6.87]]
        const recorder=[8.586,1.234,5.63]
        const moon=[[-14.92,1.2375],[-8.4,1.2375],[1.065,1.2375]]
        const camera=[[1.065,1.2375],[1.065,-9.7625],[-6.936,-9.7625],[-7.194,-8.47],[-8.4,-8.47]]
        const cord=[[1.065,1.2375],[1.065,5.46],[7.2,5.571],[7.2,10.924],[7.56,12.72]]
        const back=points=>walk([...points].reverse())
        async function ride(){
          const down=s.floor==='H+2'
          if(down)await go([1.75,14.1],[1.75,17.63])
          else {await back(moon);await go([-17.73,1.2375])}
          await use(down?'下行':'上行',2)
          need(!api.save(),'Elevator allowed save during trip')
          await api.wait();await tick(661)
          need(s.floor===(down?'00':'H+2')&&!s.ride,'Lift stalled')
          if(down)await walk(moon)
          else await go([1.75,8.05])
        }
        need(s.room==='desk'&&!Object.keys(flags()).some(k=>k!=='l0Wait'&&flags()[k]),'Expected a fresh case')
        await log('desk')
        const water=branch==='water',recover=branch==='recover'
        // Water: verify from the restored B1 recording and skip north entirely.
        // Paper: take two lift journeys before going back for the PBX date.
        if(water){
          await walk(route);await pass('A');await walk(sun)
          await use('17 号',44,[2.809,1.097,14.458])
          need(flags().tape&&!flags().drain,'Valve acted with locker')
          await back(sun);await pass('A');await back(route)
          await log('tape-return',true)
        }
        await go([-16.21,1.2],[-7.11,1.2],[6.3,1.2])
        need(s.clip.stage==='blackout','Missed blackout')
        need(!api.save(),'Saved during a light cue')
        await tick(661)
        need(s.clip.stage==='window','Missing wet opening')
        await log('window')
        await tick(482)
        need(s.clip.stage==='chase'&&flags().shadow===3&&!flags().night,'Missed window blocked chase')
        await log('missed')
        if(recover){
          // The second chance leads into the sorting room. Leave via the
          // panic bar, without taking the optional dispatch to the mall.
          await use('听脚步',2)
          need(s.clip.stage==='window','Cannot reopen wet wall')
          await go([13.98,1.2],[13.98,-4.91],[13.95,-7.955])
          need(s.room==='ghost'&&flags().night&&!flags().l0Chase,'No dispatch note')
          await log('night',true)
          await go([13.95,-6.9],[7.1,-6.9])
          await use('推杆',2,[5.84,1.03,-6.9]);await tick(41)
          await go([5.54,-6.9]);await log('sill',true)
          await go([4.19,-6.9],[4.28,-3.68],[5.26,1.2])
          need(s.clip.stage==='chase'&&flags().night,'No chase after returning through linen')
        }
        await go([6.3,1.2],[9.4,2.1],[10.56,7.5],[10.56,10.8])
        await use('送电',84,[11.6,1.34,9.43])
        need(flags().l0Fuse&&!flags().power,'Wrong circuit')
        // Leave time to inspect the sign. An immediate bell and perfect sprint
        // can keep the pursuer at the other end of the building for the run.
        await tick(flags().l0Wait?240:420)
        await tick(1,{bell:true})
        need(s.clip.signal>7,'No decoy')
        await tick(24) // Save partway through the signal, well before it expires.
        await log('bell',true)
        if(flags().l0Wait){
          await go([1.23,10.7],[-5.7,10.64],[-18.9,10.74],[-20.4,10.5],[-24,8])
          await use('取号盒',117,[-24,1.24,9.39])
          await go([-18.8,10.59],[-12.8,10.51],[-12.24,5.5],[-10.6,4.3],[-5.6,1.39],[29.5,1.2])
        }else{
          await go([10.56,5.5],[9.2,1.7],[6.4,-.3],[4.22,-3.68],[-1.6,-9.1],[-6.2,-9.57],[-11.6,-8.7],[-12.3,-9.6])
          await use('托盘',107,[-11.31,1.02,-9.6])
          await go([-11.4,-8.7],[-6.2,-9.3],[-1.4,-9.1],[4.25,-3.68],[7,-.5],[7.2,.5],[29.5,1.2])
        }
        need(flags().l0Key,'Key absent')
        await use('钥匙',81,[30.71,.95,1.2]);await tick(65)
        need(s.clip.stage==='escaped'&&s.motion.C===1,'C locked')
        need(peak>.42&&nearest<11,'Chase did not reach the player')
        await log('escape')
        await pass('C');await walk(garage)
        await use('录像回路',64,[-7.9,1.55,-11.67])
        need(flags().power,'B1 circuit')
        await log('power')
        await walk(tv)
        await use(water?'转存带':'留底',51,[18.15,1.05,-10.45])
        need(water?flags().record:flags().preview&&!flags().record,'Wrong recording')
        await log('playback',true)
        await back(tv);await back(garage);await pass('C')
        if(recover){
          // Go back for the missing transfer tape. Approach the archive
          // without draining, then operate the switch from the wet side.
          await go([29.26,1.2],[-7.11,1.2],...route);await pass('A');await walk(sun)
          await use('17 号',44,[2.809,1.097,14.458])
          need(flags().preview&&flags().tape&&!flags().drain,'Lost preview or drained wrong circuit')
          await go([6.194,13.132],[7.55,11.52],[16.767,11.52],[16.767,1.44],[13.265,1.44],
            [13.265,-4.77],[4.4,-4.77],[4.4,-8.01],[.036,-9.242],[.036,-13.14],[7.933,-13.14],[10.4,-13.14])
          await pass('B')
          need(!flags().copy,'Archive was already connected')
          await go([-21.3,-9.61],[-20.03,-9.61],[-20.03,-6.88])
          await use('照明',48,[-19.06,1.28,-6.88]);await tick(70)
          need(flags().copy,'Wet switch failed')
          await go([-20.22,-9.6],[-16.42,-9.6],[-14.68,-12.69],[-13.07,-12.52],[-12.3,-9.62],[-12.3,1.2],[0,1.2],[29.5,1.2])
          await log('new-tape',true)
          await pass('C');await walk(garage);await walk(tv)
          await use('转存带',51,[18.15,1.05,-10.45])
          need(flags().record&&!flags().preview,'Playback failed to replace preview')
          await log('recovered',true)
          await back(tv);await back(garage);await pass('C')
        }
        if(!water){
          await go([29.26,1.2],[29.26,-1.9]);await pass('D')
          await walk(south);await pass('F');await walk(guest)
        }else{
          await go([29.26,1.2],[-7.11,1.2],...route);await pass('A')
          await go(...sun.slice(0,4),[8.77,10.978])
          await use('手轮',88,[8.77,1.55,9.52])
          need(flags().drain,'Pump failed')
          await go([10.104,11.52],[16.767,11.52],[16.767,1.44],[13.265,1.44],[13.265,0])
          await tick(230)
          await go([7.143,0],[-2.34,1.03])
          await use('轮印',28,[-2.3,-2,0])
          await go([-5.15,0],[-14.052,1.62],[-21.56,1.62],[-21.56,-6.781],[-20.019,-7.14],[-20.019,-11.52],[-20,-19.203],[-6.77,-19.284],[-6.77,-39.36])
          await use('08 号',32,[-7.49,1.31,-39.36])
          await go([-6.77,-40.25])
          await look([-5.45,1.03,-40.25]);await log('waterline')
          await use('水痕',72,[-5.45,1.03,-40.25])
          need(s.room==='linen'&&flags().tracks&&flags().deep,'Wrong waterline exit')
          await log('linen',true)
          await go([18.9,8.05],[1.75,8.05])
        }
        need(!flags().paper&&!flags().ledger&&!flags().mirror,'Unrequested evidence')
        await go([1.75,14.1],[3.82,14.1])
        await use('开门键',41,[3.82,1.167,15.17]);await tick(72)
        await ride();await walk(cord);await use('红绳',63,[7.56,.46,13.86])
        need(flags().badge&&!flags().master,'Badge should be first')
        await log('badge')
        await back(cord)
        if(branch==='paper'){
          await ride();await walk(console05);await use('原带',96,recorder)
          need(!flags().done,'Finish without master')
          await log('no-master')
          await back(console05);await ride()
        }
        await walk(camera);await use('原带',60,[-8.48,1.55,-9.43])
        need(flags().master,'Master lost')
        await back(camera);await ride();await walk(console05)
        if(branch==='paper'){
          await use('北楼',96,recorder)
          need(!flags().done&&!flags().call&&!flags().record,'Preview verified the call')
          await log('no-date',true)
          await back(console05);await back(guest);await pass('F')
          await back(south);await walk(pbx)
          await use('纸带',54,[-14.91,1.038,3.625])
          need(flags().paper,'No paper')
          await log('return-pbx')
          await back(pbx);await walk(south);await pass('F');await walk(guest);await walk(console05)
        }
        await use('对齐',94,recorder)
        need(flags().done&&!!flags().night===recover&&!flags().call&&!flags().ledger,'Incorrect ending')
        await log('finish',true)
        return {distance,seconds:steps/60,peak,nearest,rooms:s.visited.length,clue:flags().l0Wait?'wait':'copy'}
      },{plan,branch,images:args.includes('--images'),compare:args.includes('--compare')})
      assert.deepEqual(faults,[])
      console.log(branch,final)
    }catch(e){
      await page.evaluate(()=>{window.poolQA.draw('dv',false)})
      await page.screenshot({path:out+'/'+branch+'-fault.png'})
      throw e
    }finally{await page.close()}
  }
}finally{await browser.close()}
