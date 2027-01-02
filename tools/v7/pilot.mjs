// Traverse the actual offline game through its input API. After spawning the
// visitor, only look and movement axes and physical controls can change pose.
// A failed stage can be replayed from a diagnostic save with --from=stage.
import {launch,local,errors} from './browser.mjs'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const plan=JSON.parse(readFileSync('src/v7/shared/plan.json','utf8'))
const args=process.argv.slice(2),variant=args.includes('--wait')?'wait':'copy'
const label=args.find(s=>s.startsWith('--out='))?.slice(6)||'pilot-'+variant
assert(/^[\w-]+$/.test(label),'Use a single run label')
const dir='checks/v7/'+label
const from=args.find(s=>s.startsWith('--from='))?.slice(7)
const to=args.find(s=>s.startsWith('--to='))?.slice(5)
const stages=['pool','well','dive','archive','dispatch','pursuit','plant','J','return','north','rear','hotel','moon','finish']
mkdirSync(dir,{recursive:true})
const results=[]
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:960,height:720}})
  const failures=errors(page)
  await page.goto(local('dist/POOL-03-V7.html')+'?qa')
  await page.waitForFunction(()=>window.poolQA,null,{timeout:24500})
  if(from){
    assert(stages.includes(from))
    await page.evaluate(s=>window.poolQA.load(s),JSON.parse(readFileSync(dir+'/'+from+'.save.json')))
  }else await page.evaluate(async wait=>{
    const api=window.poolQA
    const first=api.save()
    first.flags={l0Wait:+wait}
    await api.load(first)
  },variant==='wait')
  await page.evaluate(async({plan,variant})=>{
    const api=window.poolQA,{floors,links}=plan
    const pi=Math.PI,{atan2,hypot,sin,cos,min,max,abs}=Math
    let s=api.state(),ticks=0,total=0,stage,loads=0,top=0,peak=0,frames=0,events=[]
    const world=(f,x,z)=>{
      const {origin:o,axisX:a,axisZ:b}=floors[f]
      return [o[0]+x*a[0]+z*b[0],o[2]+x*a[2]+z*b[2]]
    }
    function status(){
      const {x,y,z}=s.local
      return s.floor+' / '+s.room+' ('+[x,y,z].map(k=>k.toFixed(2)).join(',')+')  '+(s.clip?.stage||'')+' '+(s.prompt||s.caption||'')
    }
    function verify(ok,label){
      if(!ok)throw Error(label+' — '+status())
    }
    async function tick(n=1,input={},render=false){
      const prev=s
      s=await api.step(n,input,render);ticks+=n
      if(s.clip?.stage==='caught')throw Error('Caught at '+status())
      if(!s.ride&&s.ground&&!prev.ride&&prev.ground&&s.floor===prev.floor&&n===1)top=max(top,abs(s.pose.y-prev.pose.y))
      if(prev.floor===s.floor)total+=hypot(s.pose.x-prev.pose.x,s.pose.z-prev.pose.z)
      peak=max(peak,s.active.length)
      if(s.tag&&prev.tag!==s.tag){s=await api.wait();loads++}
      if(s.room!==prev.room||s.clip?.stage!==prev.clip?.stage){
        events.push([ticks,s.floor,s.room,s.clip?.stage])
        api.renderFrame();frames++
      }
      return s
    }
    async function journey(points,f=s.floor){
      for(let i=0;i<points.length;i++){
        const [x,z]=points[i],target=f?world(f,x,z):points[i]
        const tolerance=i===points.length-1?.045:.147
        let progress=Infinity,stuck=0
        for(let j=0;j<2000;j++){
          const X=target[0]-s.pose.x,Z=target[1]-s.pose.z,d=hypot(X,Z)
          if(d<tolerance)break
          if(progress>d+.006){progress=d;stuck=0}
          else if(++stuck>61||j===1999)throw Error('Blocked approaching '+JSON.stringify([f,x,z])+' #'+i+' '+status())
          const speed=min(1,d*(i===points.length-1?1.62:3.22))
          const yaw=atan2(-X,-Z),dyaw=s.pose.yaw-yaw
          await tick(1,{forward:speed,sprint:true,dx:atan2(sin(dyaw),cos(dyaw)),dy:s.pose.pitch})
          if(s.clip?.stage==='blackout')return
        }
      }
      await tick(10)
    }
    async function look(x,y,z){
      const [a,b]=world(s.floor,x,z),u=s.pose.x-a,v=s.pose.z-b
      const yaw=atan2(u,v),pitch=atan2(y-s.local.y-s.y,hypot(u,v))
      await tick(1,{dx:s.pose.yaw-yaw,dy:s.pose.pitch-pitch})
      await tick(1)
      api.renderFrame();frames++
    }
    async function use(label,n=64,at){
      await tick(2)
      if(at)await look(...at)
      verify(s.prompt.includes(label),'Expected '+label)
      await tick(1,{use:true})
      await tick(n-1,{use:true})
      await tick(2)
      api.renderFrame();frames++
    }
    async function pass(tag,reverse=false){
      const L=links[tag],a=reverse?L.b:L.a,b=reverse?L.a:L.b
      verify(a.f===s.floor,'Incorrect start for '+tag)
      const path=L.path.map(([x,,z])=>[x,z])
      if(reverse)path.reverse()
      const [x,z]=path.at(-1),[u,v]=path.at(-2),m=.76/hypot(x-u,z-v)
      path.push([x+m*(x-u),z+m*(z-v)])
      await journey(path,null)
      verify(s.floor===b.f,'Wrong floor after '+tag)
      verify(s.room===b.room,'Wrong landing after '+tag)
    }
    const run=(...p)=>journey(p)
    const garage=[[-5.234,4.412],[-1.12,4.412],[-1.12,.35],[3,.35],[24.86,.35]]
    const cable=[[-5.234,4.412],[-5.22,.431],[-12.921,.431],[-12.921,-6.031],[-10.326,-6.031],[-10.326,-9.735],[-7.9,-10.52]]
    const vcr=[[-7.9,-10.52],[-2.55,-10.85],[1,-10.85],[13.668,-10.85],[16.42,-9.22],[18.15,-9.22]]
    const corridor=[[17.75,7.8],[-4.845,7.8],[-11.4,7.8]]
    const standby=[[1.75,8.05],[1.75,14.1],[3.82,14.1]]
    const moonIn=[[-14.92,1.2375],[-8.4,1.2375],[1.065,1.2375]]
    const camera=[moonIn.at(-1),[1.065,-9.7625],[-6.936,-9.7625],[-7.194,-8.47],[-8.4,-8.47]]
    const cord=[moonIn.at(-1),[1.065,5.46],[7.2,5.571],[7.2,10.924],[7.56,12.72]]
    const routes={
      async pool(){
        verify(!s.flags.l0C&&!s.flags.power&&!s.flags.paper&&!s.flags.mirror,'All locks must begin closed')
        await run([-16.21,1.2],[-24.9,1.2],[-30.46,1.2]);await pass('A')
        await run([35.209,7.2],[35.209,-1.666],[16.767,-1.666],[16.767,11.52],[7.55,11.52],[6.194,13.132],[3.103,13.132])
        await use('17 号',44,[2.52,1.18,14.35])
        verify(s.flags.tape,'No transfer cassette')
        await run([6.194,13.132],[7.55,11.52],[8.77,10.978])
        await use('手轮',88,[8.77,1.55,9.52])
        verify(s.flags.drain,'Drain failed')
      },
      async well(){
        await run([10.104,11.52],[16.767,11.52],[16.767,1.44],[13.265,1.44],[13.265,0])
        await tick(230)
        await run([7.143,0],[-2.34,1.03])
        await use('轮印',28,[-2.30,-2.0,0])
        verify(s.flags.tracks,'Missing tracks')
        await run([-5.15,0],[-14.052,1.62],[-21.56,1.62],[-21.56,-6.781],[-20.019,-7.14],[-20.019,-11.52],[-20,-19.203])
        await run([-6.77,-19.284],[-6.77,-39.36])
        await use('08 号',32,[-7.49,1.31,-39.36])
        verify(s.flags.deep,'Missing deep log')
      },
      async dive(){
        await run([-6.77,-19.284],[-23.39,-19.203],[-23.39,-20.16])
        await use('下水',36,[-23.39,-.08,-20.94]);await tick(111)
        verify(s.flags.diving,'Not swimming')
        await tick(269,{crouch:true,sprint:true});verify(s.under&&s.local.y< -11,'Dive could not descend')
        api.renderFrame();frames++
        await tick(291,{rise:true,sprint:true})
        verify(!s.under,'Could not ascend')
        await use('上岸',32,[-23.39,-.08,-20.94]);await tick(110)
        verify(!s.flags.diving,'Failed to climb')
      },
      async archive(){
        await run([-23.39,-19.203],[-20,-19.203],[-20.019,-11.52],[-3.996,-11.52],[4.4,-8.01],[.036,-9.242],[.036,-13.14],[7.933,-13.14],[10.4,-13.14])
        await pass('B')
        await run([-21.3,-9.61],[-20.03,-9.61],[-20.03,-6.88])
        await use('照明',48,[-19.06,1.28,-6.88]);await tick(70)
        verify(s.flags.copy,'Double switch')
        await run([-20.22,-9.6],[-16.42,-9.6],[-14.68,-12.69],[-13.07,-12.52],[-12.3,-9.62],[-11.4,-8.7],[-6.2,-9.4],[-1.55,-9.1],[-6.2,-9.4],[-11.4,-8.7],[-12.3,-9.62],[-12.3,1.2],[0,1.2],[5.38,1.2])
        verify(s.clip.stage==='blackout','No blackout')
        await tick(400);verify(s.clip.porter.visible&&s.clip.changed>.91,'No relight')
        api.renderFrame();frames++
        await tick(260);verify(s.clip.stage==='window','No threshold')
      },
      async dispatch(){
        await run([13.98,1.2],[13.98,-4.91],[13.95,-7.955])
        verify(s.flags.night,'Could not reach the dispatch room')
        await use('夜班',41,[13.95,1.06,-9.03])
        verify(s.floor==='M−1','Dispatch transport failed')
        verify(s.room==='sorting'&&Math.abs(s.local.yaw)<.02&&s.local.z>9.6,'Arrival faces away from sorting desk')
        await run([-8.15,8.72]);await use('西门',3,[-8.15,1.32,7.58])
        verify(s.floor==='M1','Fixture transport failed')
        await use('来电',3,[-35.45,1.41,-5]);await use('回拨',3,[-35.45,1.41,-5])
        verify(s.room==='desk'&&!s.flags.call&&s.flags.night,'Invalid return or fixture evidence leaked')
      },
      async pursuit(){
        await run([-7.11,1.2],[6.3,1.2],[9.4,2.1],[10.56,7.5],[10.56,10.8])
        await use('送电',84,[11.60,1.34,9.43])
        verify(s.flags.l0Fuse&&!s.flags.power,'Circuit mix')
        await tick(1,{bell:true});verify(s.clip.signal>7,'Bell failed')
        if(variant==='copy'){
          await run([10.56,5.5],[9.2,1.7],[6.4,-.3],[4.22,-3.68],[-1.6,-9.1],[-6.2,-9.57],[-11.6,-8.7],[-12.3,-9.6])
          await use('托盘',107,[-11.31,1.02,-9.60])
          await run([-11.4,-8.7],[-6.2,-9.3],[-1.4,-9.1],[4.25,-3.68],[7.0,-.5],[7.2,.5],[29.5,1.2])
        }else{
          await run([1.23,10.7],[-5.7,10.64],[-18.9,10.74],[-20.4,10.5],[-24,8])
          await use('取号盒',117,[-24,1.24,9.39])
          await run([-18.8,10.59],[-12.8,10.51],[-12.24,5.5],[-10.6,4.3],[-5.6,1.39],[29.5,1.2])
        }
        verify(s.flags.l0Key,'No C key')
        await use('钥匙',81,[30.71,.95,1.2]);await tick(65)
        verify(s.clip.stage==='escaped'&&s.motion.C===1,'C still latched')
      },
      async plant(){
        await pass('C')
        await journey([...garage].reverse());await journey(cable)
        await use('录像回路',64,[-7.90,1.55,-11.67])
        verify(s.flags.power,'No power')
        await journey(vcr);await use('转存带',51,[18.15,1.05,-10.45])
        verify(s.flags.record,'Missing voice track')
        await journey([...vcr].reverse());await journey([...cable].reverse())
      },
      async J(){
        await run([-5.25,11.2],[24.3,11.2]);await pass('J')
        verify(s.room==='phone','J landing')
        await pass('J',true)
        await run([-5.25,11.2],garage[0])
      },
      async return(){
        await journey(garage);await pass('C',true)
        await run([29.26,1.2],[29.26,-1.9]);await pass('D')
        await journey(corridor)
      },
      async north(){
        await run([-17.955,7.8],[-23.655,7.8],[-23.655,-5.525],[-25.386,-6.563])
        await use('信封',40,[-25.756,.921,-7.386])
        const path=[[-23.655,-5.525],[-17.955,-5.525],[-4.845,-5.525],[3.281,-5.525],[4.871,-4.23],[5.23,-1.935]]
        await journey(path)
        await use('登记簿',41,[6.392,1.11,-1.935])
        await run([4.871,-4.23],[3.281,-5.525],[-11.4,-5.525],[-11.4,4.124],[-14.91,4.124])
        await use('纸带',54,[-14.91,1.038,3.625])
        verify(s.flags.paper&&s.flags.clinic&&s.flags.letter,'North checks')
      },
      async rear(){
        await run([-11.4,4.124],[-11.4,12.6]);await pass('E')
        await run([0,10.8],[-12.3,10.8],[-20.4,10.5],[-24,8],[-20.4,10.5],[-12.3,10.8],[0,10.8],[10.56,10.8],[18.8,11.3],[20.7,12.84],[22.12,12.84],[22.12,5.51],[23.8,2.5],[28.2,-.5])
        await run([28.97,1.2],[29.26,-1.9]);await pass('D')
        await run([17.75,7.8],[28.29,7.8]);await pass('F')
      },
      async hotel(){
        await run([-20.9,6.3],[-17.15,7.08],[-17.15,-11.39],[-17.15,-1.05],[-7.7,-1.05],[1.75,-1.05],[1.75,-7.35],[12.25,-7.35],[19.03,-7.35])
        verify(s.local.y>2.32,'Gallery height')
        await run([12.25,-7.35],[1.75,-7.35],[1.75,8.05],[18.9,8.05],[6,8.05],[6,6.87])
        await use('值班簿',40,[6,1.18,5.631])
        await run([6,8.05],...standby)
        await use('开门键',41,[3.82,1.167,15.17]);await tick(72)
        await run([1.75,14.1],[1.75,17.63])
        await use('下行',2);await api.wait();await tick(668)
        verify(s.floor==='00'&&s.motion.liftBottom>.99,'Cab did not reach 00')
      },
      async moon(){
        await journey(moonIn);await journey(camera)
        await use('原带',60,[-8.48,1.55,-9.43]);await journey([...camera].reverse())
        await journey(cord);await use('红绳',63,[7.56,.46,13.86]);await journey([...cord].reverse())
        verify(s.flags.master&&s.flags.badge,'Evidence at moon pool')
        await journey([...moonIn].reverse())
        await run([-17.73,1.2375]);await use('上行',2);await api.wait();await tick(668)
        verify(s.floor==='H+2'&&s.motion.liftTop>.99,'Cab did not return')
      },
      async finish(){
        await run([1.75,8.05],[8.586,8.05],[8.586,6.87])
        await use('对齐',94,[8.586,1.234,5.63])
        verify(s.flags.done,'No ending')
      }
    }
    window.tour=async id=>{
      stage=id
      try{
        s=api.state()
        await routes[id]()
        api.draw('dv',false)
        return {ok:true,id,status:status(),visited:s.visited,flags:s.flags,ticks,total,loads,top,peak,frames,events:events.splice(0)}
      }catch(e){
        api.draw('clean',false)
        return {ok:false,id,error:e.message,stack:e.stack.slice(0,450),status:status(),flags:s.flags,pose:s.local,events:events.slice(-8)}
      }
    }
  },{plan,variant})
  for(const id of stages.slice(from?stages.indexOf(from):0)){
    const save=await page.evaluate(()=>window.poolQA.save())
    if(save)writeFileSync(dir+'/'+id+'.save.json',JSON.stringify(save))
    const row=await page.evaluate(async key=>window.tour(key),id)
    console.log(id,row.status,Math.round(row.total||0)+'m',row.ticks,row.visited?.length)
    results.push(row)
    writeFileSync(dir+'/run.json',JSON.stringify(results,null,2))
    await page.screenshot({path:dir+'/'+id+'.png'})
    if(!row.ok){console.error(JSON.stringify(row));process.exitCode=1;break}
    assert.deepEqual(failures,[])
    if(to===id)break
    if(id==='finish'&&!from){
      const missed=Object.keys(plan.rooms).filter(k=>!row.visited.includes(k))
      assert.deepEqual(missed,[],'Missed main building rooms '+missed)
      assert(row.flags.done)
    }
  }
}finally{await browser.close()}
