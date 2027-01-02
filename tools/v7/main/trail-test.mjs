// Check the actual irregular wheel marks, the low arch and all four
// soaked sheets. The trail remains an optional clue, with one shared hold.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {launch,local,errors} from '../browser.mjs'
import {modules} from '../import.mjs'
const {trailTargets,measure,build,interaction,nextNote,waters}=await modules(`
  export {trailTargets} from './src/v7/main/pools/trail'
  export {waters,build} from './src/v7/main/pools'
  export {measure} from './src/v7/shared/survey'
  export {interaction,nextNote} from './src/v7/main/case'`)
const marks=trailTargets(),floor=waters.well.bottom
const printed=measure(build).parts.filter(p=>p.mat.mark?.key.startsWith('pool:wheelprint:')||p.mat.mark?.key==='pool:25 archive')
assert.equal(marks.length,printed.length)
for(const {at,paper,bounds}of marks){
  const found=printed.findIndex(q=>at.every((v,i)=>Math.abs(q.matrix.elements[12+i]-v)<1e-7))
  assert(found!==-1,'missing print at '+at)
  const p=printed.splice(found,1)[0]
  assert.equal(p.mat.mark.key==='pool:25 archive',paper)
  const [w,h,d]=bounds[0]
  assert(w<=.37&&d<=.21&&h<=.005)
}
assert.equal(marks.filter(t=>t.paper).length,4)
const start={x:-7.7,y:floor,z:0,yaw:Math.PI/2,pitch:-.649}
const goal=(p,flags,open=true)=>interaction('lane',p,1.58,flags,()=>open,40)
for(const f of [{},{tracks:1,drain:1}])assert(!goal(start,f))
assert(!goal(start,{drain:1},false))
assert.equal(goal(start,{drain:1}).id,'tracks')
assert.match(nextNote('P−1',{tape:1,drain:1},'lane'),/台阶.*轮印/)
for(const tape of [0,1]){
  const msg=nextNote('B−2',{tape,power:1},'switch')
  assert.match(msg,/右边.*录像/)
  assert.doesNotMatch(msg,/橙线/)
  assert.match(nextNote('B−2',{tape,power:1,[tape?'record':'preview']:1},'tv'),/先回闸箱.*橙线/)
}
assert.match(nextNote('N+1',{},'pbx'),/机柜背后.*纸带/)
assert.match(nextNote('00',{master:1},'moon'),/壁灯旁的门/)
assert.doesNotMatch(nextNote('00',{master:1},'cord'),/壁灯旁/)
console.log('PASS',marks.length,'anchored traces, 4 wet reports, 6 contextual directions')
const args=process.argv.slice(2)
if(!args.some(k=>['--images','--play'].includes(k)))process.exit()
const low=args.includes('--low')
const out='checks/v7/trail'+(low?'-low':'')
mkdirSync(out,{recursive:true})
const log=[]
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:960,height:720},offline:true})
  const faults=errors(page)
  await page.goto(local('dist/'+(args.includes('--main-only')?'main/':'')+'POOL-03-V7.html')+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA)
  await page.exposeFunction('atTrail',async data=>{
    log.push(data)
    if(data.window)console.log(data.name,data.start.toFixed(2),data.end.toFixed(2),data.window.toFixed(2),'s')
    if(data.hold)console.log(data.name,Math.round(data.hold*100)+'%',data.prompt)
    if(args.includes('--images'))await page.screenshot({path:out+'/'+data.name+'.png'})
  })
  await page.evaluate(async floor=>{
    const q=window.poolQA
    let s
    const step=async(n=1,k={})=>s=await q.step(n,k)
    const check=(ok,reason)=>{if(!ok)throw Error(reason+' '+JSON.stringify([s.local,s.progress,s.caption,s.prompt]))}
    async function shot(name,data={}){
      q.draw('dv',false)
      const {local,room,prompt,time,progress}=s
      await window.atTrail({name,local,room,prompt,time,progress,...data})
    }
    async function place(x,z,u,v,dy=0,level=floor){
      await q.place('P−1',[x,level+1.58,z,u,level+1.58+dy,v],{tape:1,drain:1},30)
      await q.wait();await step(4)
    }
    // At the printed wet line both approaches must have enough
    // continuous reading time, including the seam between rooms.
    for(const [name,sprint,crouch,slant,reverse]of [
      ['walk'],['run',true],['duck',false,true,-.13],['slant',true,false,-.31],
      ['back',true,false,-.16,true],['back-walk',false,false,0,true]
    ]){
      const sign=reverse?1:-1
      await place(reverse?-10.18:12.9,0,reverse?0:2,0,0,reverse?floor:0)
      await step(1,{dy:-(slant||0)})
      const k={forward:1,sprint,crouch}
      let start=null,at=null,end=null,window=0,seen=0,steps=0,skipped=0
      for(let i=0;i<1260;i++){
        await step(1,k)
        const x=s.local.x
        if(s.prompt.includes('轮印')){
          if(start==null)start=x
          seen++;end=x
          if(!at&&sign*(x+5.72)>0){at=x;await shot(name+'-gate')}
        }else if(start!=null&&x>=-8.35&&x<=.4)skipped++
        if(reverse?x>-.7:x< -9.54)break
        steps++
      }
      window=seen/60
      await shot(name,{start,end,window,skipped,steps})
      check(at&&steps<1259&&window>1.5&&skipped===0,'broken prompt '+name)
    }
    for(const [name,x,z,u,v,crouch]of [
      ['original',-2.34,1.03,-2.30,0,false],
      ['under',-5.58,0,-6.50,.33,true],
      ['beyond',-7.7,0,-8.4,-.33,false],
      ['docket',-21.24,1.971,-21.239,1.104,false]
    ]){
      await place(x,z,u,v,-1.56)
      await step(55,{crouch})
      check(s.prompt.includes('轮印'),name+' not accessible')
      if(name==='docket')check(s.prompt.includes('湿纸'),'docket')
      await step(8,{crouch,use:true})
      check(s.progress>0&&s.progress<1,name+' initial')
      if(name==='docket')check(s.prompt.includes('湿纸'),'wrong paper during hold')
      await shot(name,{hold:s.progress})
      await step(4,{crouch})
      check(!s.progress&&!s.flags.tracks,name+' released')
      await step(8,{crouch,use:true})
      await step(1,{crouch,use:true,dy:s.local.pitch-1})
      await step(28,{crouch,use:true})
      check(!s.progress&&!s.flags.tracks,name+' ceiling')
      await step(1,{crouch,dy:s.local.pitch+.8})
      await step(18,{crouch,use:true})
      check(s.flags.tracks&&!s.progress,name+' acquisition')
      await q.load(q.save());await step(3)
      check(!s.prompt&&s.flags.tracks,name+' reload')
    }
    for(const reverse of [true,false]){
      const x=reverse?-7.65:-3.595
      await place(x,0,-5.72,0,-.55)
      const k={sprint:true,forward:1}
      for(let i=0;i<180&&Math.abs(s.local.x+5.72)>.259;i++)await step(1,k)
      const before=s.room
      await step(8,{...k,use:true})
      await shot(reverse?'crossing-back':'crossing',{hold:s.progress})
      check(s.progress>0,'lost progress while moving')
      await step(13,{...k,use:true})
      check(s.flags.tracks&&s.room!==before,'lost progress across threshold')
    }
  },floor)
  assert.deepEqual(faults,[])
  console.log('PASS · both directions, downward glance, stance changes, read, interruption, arch threshold and reload')
}finally{
  writeFileSync(out+'/walk.json',JSON.stringify(log,null,2))
  await browser.close()
}
