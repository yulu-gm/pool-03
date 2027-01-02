// Isolated save/position fixtures complement pilot.mjs's uninterrupted run.
// Every interaction, hold, failed attempt and movement uses the real game.
import {launch,local,errors} from './browser.mjs'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const plan=JSON.parse(readFileSync('src/v7/shared/plan.json','utf8'))
const args=process.argv.slice(2)
const out='checks/v7/incidents'
mkdirSync(out,{recursive:true})
const browser=await launch()
const log=[]
try{
  const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
  const failures=errors(page)
  await page.goto(local('dist/POOL-03-V7.html')+'?qa')
  await page.waitForFunction(()=>window.poolQA,null,{timeout:23000})
  const step=(n=1,k={})=>page.evaluate(([n,k])=>poolQA.step(n,k),[n,k])
  const use=n=>step(n,{use:true})
  const load=s=>page.evaluate(s=>poolQA.load(s),s)
  const save=()=>page.evaluate(()=>poolQA.save())
  const wait=()=>page.evaluate(()=>poolQA.wait())
  const set=(floor,eye,flags={},t=9,h=1.58)=>page.evaluate(async a=>{
    await poolQA.place(...a);await poolQA.wait();return poolQA.step(2)
  },[floor,eye,flags,t,h])
  function record(name,s,extra={}){
    const row={name,floor:s.floor,room:s.room,at:s.local,prompt:s.prompt,stage:s.clip?.stage,time:s.time,...extra}
    log.push(row)
    console.log(name,s.room,s.clip?.stage??'',s.prompt||s.caption||'')
    writeFileSync(out+'/run.json',JSON.stringify(log,null,2))
    assert.deepEqual(failures,[])
  }
  async function photo(name,full=true,captions=false){
    if(args.includes('--no-images'))return
    for(const mode of full?['dv','clean','clay']:['clean']){
      const result=await page.evaluate(([mode,captions])=>{
        poolQA.draw(mode,!captions||mode!=='dv')
        return mode==='dv'?null:poolQA.image().split(',')[1]
      },[mode,captions])
      const path=out+'/'+name+'-'+mode+'.png'
      if(result)writeFileSync(path,Buffer.from(result,'base64'))
      else await page.screenshot({path})
    }
  }
  const all=!args.some(q=>!q.startsWith('--')),test=name=>all||args.includes(name)
  let s
  if(test('blackout')){
    s=await set('L0',[5.26,1.58,1.2,19.5,1.4,1.2],{tape:1,copy:1})
    s=await use(1);assert.equal(s.clip.stage,'blackout')
    assert.equal(await save(),null)
    const timeline=[[1,'echo'],[3.31,'trips'],[6.08,'out'],[6.8,'reveal'],[9.07,'lunge'],[9.25,'snap'],[9.52,'afterimage'],[10.26,'returnOfLight'],[10.9,'window']]
    let prior=0
    for(const [t,name] of timeline){
      s=await step(Math.round(60*t)-prior)
      prior=Math.round(t*60)
      const b=s.clip.porter
      record(name,s,{lamps:s.clip.lamps,visible:b.visible,atX:b.x,changed:s.clip.changed})
      assert.equal(s.motion.tracks041,+(t>=6.8),'Wet guide disappeared at '+name)
      if(name==='returnOfLight')assert(!s.motion.redShift&&!s.motion.ghosthall)
      if(t<6.17)assert(!b.visible)
      if(name==='trips'){assert(s.clip.lamps[5]<.01&&s.clip.lamps[0]>.99)}
      if(name==='out')assert(s.clip.lamps.every(v=>v<.01))
      if(name==='reveal')assert(b.visible&&s.clip.changed>.97)
      if(name==='lunge')assert(b.visible&&Math.abs(b.x-s.local.x)<1.77)
      await photo(name)
    }
    assert.equal(s.clip.stage,'window')
    s=await step(482)
    record('missed',s)
    assert.equal(s.motion.tracks041,0)
    assert.equal(s.clip.stage,'chase');assert.equal(s.flags.shadow,3)
    s=await use(1)
    record('second chance',s)
    assert.equal(s.clip.stage,'window')
    s=await step(482)
    assert.equal(s.clip.stage,'chase')
    for(let j=0;j<600&&s.clip.stage!=='caught';j++)s=await step(4)
    record('caught',s);assert.equal(s.clip.stage,'caught')
    assert.equal(await save(),null)
    s=await step(50);s=await use(1)
    record('retry',s)
    assert(s.flags.tape&&s.flags.copy&&s.flags.l0Chase&&!s.flags.l0Key&&!s.flags.l0Fuse)
    assert.equal(s.clip.stage,'chase')
    assert(Math.abs(s.local.x-6.3)<1e-5&&Math.abs(s.local.z-1.2)<1e-5)
    await photo('retry')
    const again=await save()
    for(const [sprint,n] of [[true,181],[false,350]]){
      if(!sprint)await load(again)
      s=await step(1)
      assert(s.prompt.includes('重开北墙')&&s.objective.includes('合闸')&&(!sprint||s.caption.includes('跳闸')))
      s=await step(n,{forward:1,sprint})
      assert.equal(s.room,'typing',JSON.stringify(s.local))
      assert(s.clip.stage==='chase'&&s.local.z>7.1)
      record(sprint?'sprint past the jamb':'walk past the jamb',s)
      if(sprint)await photo('firstDoor')
    }
  }
  if(test('hide')){
    // A distant pursuer turns into the typing room after the visitor is
    // already under the desk. Catching a glimpse of the far exit cannot
    // disclose the original entrance or produce a new entry warning.
    await set('L0',[15.92,1.58,13.88,15.92,.65,12.38],{l0Seen:1,l0Fuse:1,l0Chase:1},5)
    await step(9);await use(1);s=await step(737)
    assert(s.clip.hidden&&s.prompt.includes('另一侧'))
    await use(1);s=await step(45)
    assert(!s.clip.hidden&&s.clip.hold&&!s.caption.includes('躲进')&&s.local.z<12.04)
    await photo('emerging')
    s=await step(46)
    const runner=(await save()).scenes.L0.hunter
    assert(!runner.witnessed&&runner.lastContact>12&&s.clip.stage==='chase')
    record('typing desk, first sight on exit',s,{lastContact:runner.lastContact})
    for(const h of plan.hides)for(const [i,[x,z]] of h.fronts.entries()){
      s=await set('L0',[x,1.58,z,h.x,1.58,h.z])
      assert.equal(s.clip.action,h.id,h.id+' '+s.prompt)
      for(let n=0;n<60&&!s.clip.hidden;n++)s=await use(2)
      assert(s.clip.hide&&s.clip.hidden&&s.clip.hold)
      assert.equal(await save(),null,'Eye is concealed before the step inside finishes')
      s=await use(90);record(h.id+' in '+i,s)
      assert(s.clip.hidden&&s.clip.hold&&s.clip.hide===h.id)
      assert(Math.hypot(s.local.x-h.x,s.local.z-h.z)<.03)
      assert(Math.abs(s.y-(h.kind==='locker'?1.48:.63))<.02)
      await photo(h.id+i,i===0)
      const inside=await save()
      await load(inside)
      s=await step(4)
      assert(s.clip.hidden)
      s=await use(2);assert.equal(await save(),null);s=await step(120)
      assert(!s.clip.hidden&&!s.flags.l0Hide)
      const far=h.fronts[h.kind==='locker'?0:1-i]
      assert(Math.hypot(s.local.x-far[0],s.local.z-far[1])<.04,h.id+' exit')
      record(h.id+' out '+i,s)
      if(h.kind==='desk'){
        await load(inside)
        await step(1,{dx:Math.PI});await use(1);s=await step(117)
        assert(Math.hypot(s.local.x-x,s.local.z-z)<.04,h.id+' near exit')
        record(h.id+' same '+i,s)
      }
    }
  }
  if(test('stance')){
    for(const z of [-1.12,1.12]){
      const at=[-4.51,-.525,z,-7.5,-.525,z],flags={power:1,drain:1,tape:1}
      s=await set('P−1',at,flags)
      s=await step(55,{forward:1,crouch:true})
      s=await step(39,{crouch:true})
      const atRest=await save()
      assert(atRest.crouched&&s.local.x< -5.4)
      s=await step(41)
      assert(s.y<1.02,'Low overhead must keep the player crouched')
      for(const current of [true,false]){
        await set('P−1',at,flags)
        await step(60)
        s=await load(current?atRest:{...atRest,crouched:undefined})
        assert(s.y<1.02,'Eye height on restore')
        s=await step(47)
        assert(s.y<1.02&&Math.hypot(s.pose.x-atRest.pose.x,s.pose.z-atRest.pose.z)<.015,'Arch pushed the player sideways')
        record('arch '+z+' crouched '+(current?'saved':'inferred'),s)
      }
    }
  }
  if(test('interaction')){
    s=await set('P−1',[-17.1,-9.4,-26.38,-22.5,-5.3,-41.68],{diving:1})
    s=await load(await save())
    assert(s.objective.includes('上浮')&&s.objective.includes('爬梯'))
    record('diving objective on reload',s)
    for(const h of [1.58,1.50,.95]){
      s=await set('L0',[27.118,1.58,1.2,30.71,h,1.2],{shadow:3,l0Chase:1,l0Fuse:1,l0Seen:1,l0Key:1})
      s=await step(55,{sprint:true,forward:1,use:true})
      assert(s.progress>.37&&s.clip.action==='exit','C hold interrupted on contact')
      s=await step(59,{sprint:true,forward:1,use:true})
      assert(s.flags.l0C&&s.clip.stage==='escaped')
      record('sprinting at C, aim '+h,s)
    }
    for(const [floor,id,x,z,u,v,fl] of [
      ['P−1','waterdoor',-6.77,-40.25,-5.45,-40.25,{power:1,drain:1}],
      ['B−2','power',-7.9,-10.52,-7.9,-11.67,{}],
      ['B−2','record',18.15,-9.22,18.15,-10.45,{power:1,tape:1}],
      ['N+1','paper',-14.91,4.124,-14.91,3.625,{}],
      ['H+2','mirror',3.82,14.1,3.82,15.17,{}],
      ['00','badge',7.56,12.72,7.56,13.86,{mirror:1,liftDown:1}]
    ]){
      s=await set(floor,[x,1.58,z,u,1.58,v],fl)
      assert(s.prompt,'no reachable '+id+' on approach')
      await step(46,{forward:1});await step(23)
      await step(1,{dx:Math.PI,dy:-1.27})
      await step(5)
      s=await use(86)
      record('behind body · '+id,s)
      assert(!s.flags[id]&&!s.progress&&!s.prompt&&s.floor===floor,id+' triggered behind camera')
    }
    for(const power of [0,1]){
      await set('L0',[14,1.58,-3.15,14,1.58,-8.3],{shadow:1,power,l0C:power,l0Seen:1,l0Window:7.2})
      s=await step(35,{forward:1})
      assert(s.flags.night&&s.caption.includes(power?'西门走 J 通道':'回程拨 041'),s.caption)
      assert(!s.caption.includes(power?'回程拨 041':'西门走 J 通道'),s.caption)
      record('dispatch supply '+power,s,{line:s.caption})
      await photo('dispatch'+power,true,true)
    }
    s=await set('L0',[14,1.58,-4.18,14,1.58,1.2],{shadow:1,l0Seen:1,l0Window:7.2})
    assert.equal(s.clip.gap,1)
    s=await load(await save())
    s=await step(25)
    assert(s.clip.gap&&s.flags.l0Seal)
    record('reload while backing into dispatch',s)
    await step(1,{dx:Math.PI},true)
    await page.evaluate(()=>poolQA.draw('clean'))
    s=await step(4)
    assert(!s.clip.gap&&!s.flags.l0Seal)
    record('look away seals dispatch',s)
  }
  if(test('locks')){
    for(const [x,z,yaw,name] of [[29.32,1.2,1,'C'],[29.32,-1.9,1,'D']]){
      s=await set('L0',[x,1.58,z,x+yaw,1.58,z])
      s=await step(130,{forward:1,sprint:true})
      record(name+' without key',s)
      assert(s.floor==='L0'&&s.local.x<32.79&&!s.flags.power&&!s.flags.l0C)
    }
    s=await set('L0',[0,1.58,14.62,0,1.58,18])
    s=await step(51,{forward:1})
    s=await step(12)
    s=await step(1,{dx:s.pose.yaw-Math.PI*.5})
    for(let j=0;j<112&&!s.flags.fold;j++)s=await step(1,{forward:1,sprint:true})
    record('E returns to tape',s)
    assert(s.flags.fold&&s.floor==='L0'&&s.room==='stair')
    // Descend from 06 without ever visiting the PBX. A physical stop
    // here should explain the locked return, never trigger the L0 fold.
    const upper={version:7,floor:'N+1',elapsed:861,visited:['desk','south','pbx'],flags:{power:1,l0C:1},
      pose:{x:-50.97035,y:3.0458333,z:17.04003,yaw:-Math.PI/2,pitch:-.35}}
    s=await load(upper)
    s=await step(8)
    record('E exchange side locked',s)
    assert(s.tag==='E'&&s.prompt.includes('试拉后梯门'))
    await photo('rearLatch',true,true)
    s=await use(11)
    assert(s.caption.includes('06 总机')&&!s.flags.paper&&!s.flags.fold)
    await photo('rearLatchTry',true,true)
    s=await step(55,{forward:1,use:true})
    assert(s.pose.x< -49.76&&s.floor==='N+1'&&!s.flags.fold&&!s.prompt)
    record('E latched pull',s,{line:s.caption})
    s=await load({...upper,pose:{...upper.pose,yaw:Math.PI*.5}})
    await step(5)
    s=await use(11)
    assert(!s.caption.includes('06 总机')&&!s.prompt)
    s=await load({...upper,flags:{...upper.flags,paper:1}})
    await step(8)
    s=await step(60,{forward:1,sprint:true})
    assert(s.pose.x> -49.1&&!s.flags.fold&&!s.prompt)
    record('E open after line release',s)
    s=await set('M1',[-39.1,1.58,5.95,-43,1.58,5.95],{night:1})
    s=await step(132,{forward:1,sprint:true})
    record('J without garage power',s)
    assert(s.floor==='M1'&&s.local.x> -40.95&&!s.tag)
    s=await set('L0',[7.1,1.58,-6.90,5.82,1.04,-6.90],{night:1,shadow:2})
    assert.equal(s.clip.action,'escape')
    await use(1);await step(42);s=await step(43,{forward:1,sprint:true})
    record('panic bar',s);assert.equal(s.room,'cloth')
    s=await step(45);s=await step(86,{forward:-1,sprint:true})
    assert(s.local.x<5.7&&s.room==='cloth')
    record('panic bar reverse blocked',s)
    for(const flags of [{},{power:1},{drain:1},{drain:1,power:1}]){
      s=await set('P−1',[-6.77,1.58,-40.25,-5.45,1.03,-40.25],flags)
      assert(s.prompt.includes('水痕'),s.prompt)
      s=await use(72)
      record('waterline '+Object.keys(flags).join('+'),s)
      if(flags.drain&&flags.power){
        assert.equal(s.room,'linen')
        s=await use(32);assert.equal(s.room,'linen')
      }else assert.equal(s.room,'abyss')
    }
    for(const flags of [{badge:1,master:1},{master:1,paper:1},{badge:1,record:1},{master:1,badge:1,paper:1}]){
      s=await set('H+2',[8.586,1.58,6.87,8.586,1.234,5.63],flags)
      assert(s.prompt)
      s=await use(100)
      record('finish '+Object.keys(flags).join('+'),s)
      assert.equal(!!s.flags.done,!!(flags.master&&flags.badge&&flags.paper))
    }
  }
  if(test('lift')){
    s=await set('H+2',[1.75,1.58,17.63,1.75,1.424,21],{mirror:1})
    assert.equal(s.tag,'H')
    await photo('liftInside')
    s=await use(1);assert(s.ride);await wait()
    assert.equal(await save(),null)
    s=await step(76)
    assert(s.motion.liftTop<.01&&s.motion.liftBottom<.01)
    await photo('sealed',false)
    s=await step(236)
    assert(s.pose.y<0&&s.pose.y> -12&&s.ride)
    record('between landings',s)
    await photo('crossing')
    s=await step(327)
    record('through car',s);assert(s.floor==='00'&&!s.ride)
    assert(s.motion.liftBottom>.99&&s.motion.liftTop<.01)
    await photo('exit00')
    s=await step(83,{forward:1})
    assert.equal(s.room,'clock')
  }
  assert.deepEqual(failures,[])
  console.log(log.length,'interaction checks passed')
}finally{await browser.close()}
