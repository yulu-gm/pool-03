// Approach the actual red bail from its return aisle and from the typing
// pool. Opposite, occluded and out-of-frame approaches must not operate it.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {launch,local,errors} from '../browser.mjs'
const low=process.argv.includes('--low'),pictures=process.argv.includes('--images')
const dir='checks/v7/offices'+(low?'-low':'')
mkdirSync(dir,{recursive:true})
const browser=await launch()
const records=[]
try{
  const p=await browser.newPage({viewport:{width:960,height:720},offline:true,reducedMotion:'no-preference'})
  const issues=errors(p)
  await p.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
  await p.waitForFunction(()=>window.poolQA)
  const dark={l0Seen:1,shadow:1,l0Window:8,tape:1}
  const step=(n,k={})=>p.evaluate(([n,k])=>poolQA.step(n,k),[n,k])
  const place=(q,flags=dark)=>p.evaluate(async ([q,f])=>{
    await poolQA.place('L0',q,f,6,q[1]);await poolQA.wait()
    return poolQA.step(2)
  },[q,flags])
  const snap=async name=>{
    if(!pictures)return
    for(const mode of ['clean','dv','clay']){
      const img=await p.evaluate(mode=>{
        poolQA.draw(mode,mode!=='dv')
        return mode==='dv'?null:poolQA.image()
      },mode)
      const path=dir+'/'+name+'-'+mode+'.png'
      if(img)writeFileSync(path,Buffer.from(img.split(',')[1],'base64'))
      else await p.screenshot({path})
    }
  }
  function record(id,s){
    const {fuse,fuseHandle,fuseCover}=s.motion
    records.push({id,position:s.local,prompt:s.prompt,progress:s.progress,stage:s.clip.stage,fuse,fuseHandle,fuseCover})
    console.log(id,s.clip.stage,s.prompt||'—',[fuse,fuseHandle,fuseCover].map(n=>n.toFixed(2)).join(' '))
  }
  const grip=[11.6,1.197,9.433]
  const aisle=[10.515,1.58,9.148,...grip],front=[11.41,1.58,10.488,11.695,1.344,9.266]
  for(const [id,q,yes] of [
    ['aisle',aisle,true],['forward',front,true],
    ['corner',[10.67,1.58,9.525,...grip],true],
    ['boxBack',[10.798,1.58,8.421,...grip],false],
    ['turned',[10.52,1.58,9.521,8.1,1.58,10],false],
    ['locker',[10.56,1.58,10.512,14.26,1.68,11.287],false],
    ['top',[10.56,1.58,10.512,11.6,3.06,9.43],false],
  ]){
    let s=await place(q)
    record(id,s)
    assert.equal(s.clip.action==='fuse',yes,id)
    assert(Math.hypot(s.local.x-q[0],s.local.z-q[2])<.012,id+' dislodged')
    if(id==='aisle'||id==='locker')await snap(id)
    s=await step(84,{use:true})
    assert.equal(!!s.flags.l0Fuse,yes,id+' should match flag')
    if(!yes)assert.equal(s.progress,0)
  }
  let s=await place(front)
  s=await step(47,{use:true});record('part',s)
  assert(s.motion.fuseHandle>.22&&s.motion.fuseHandle<.47&&!s.motion.fuse&&!s.motion.fuseCover)
  const save=await p.evaluate(()=>poolQA.save())
  assert(save&&!save.flags.l0Fuse)
  await snap('part')
  const bar=await p.evaluate(()=>{poolQA.draw('dv',false);const b=document.querySelector('#hint i');return [b.clientWidth,b.clientHeight,b.parentElement.clientWidth]})
  assert(bar[1]>=3&&Math.abs(bar[0]/bar[2]-47/81)<.018)
  s=await step(15);record('release',s)
  assert(!s.flags.l0Fuse&&!s.motion.fuseHandle&&!s.motion.fuseCover&&!s.motion.testRadio&&!s.progress)
  await p.evaluate(s=>poolQA.load(s),save)
  s=await step(2);record('reload',s)
  assert(!s.flags.l0Fuse&&!s.motion.fuseHandle&&!s.motion.fuseCover&&!s.progress)
  s=await step(85,{use:true});record('detent',s)
  assert(s.flags.l0Fuse&&!s.flags.power&&s.motion.fuseHandle>.68&&s.motion.fuseCover<.46)
  await snap('detent')
  s=await step(25);record('open',s)
  assert(s.motion.testRadio>.5)
  assert.equal(s.motion.fuseCover,1)
  assert.equal(s.motion.fuseHandle,1)
  await snap('open')
  s=await place([11.6,1.58,10.78,11.6,1.19,9.433],{...dark,l0Window:1.2})
  s=await step(69,{use:true});record('window69',s)
  assert.equal(s.clip.stage,'window')
  assert(Math.abs(s.progress-69/81)<.001)
  s=await step(3,{use:true});record('window72',s)
  assert.equal(s.clip.stage,'chase')
  assert(Math.abs(s.progress-72/81)<.001)
  await snap('switchChase')
  s=await step(9,{use:true})
  assert(s.flags.l0Fuse&&s.clip.stage==='chase')
  for(const wait of [0,1]){
    const q=[29.63,1.58,1.24,30.71,.95,1.2]
    const f={l0Seen:1,l0Chase:1,l0Wait:wait}
    let s=await place(q,f)
    assert.match(s.prompt,/打字室/)
    s=await place(q,{...f,l0Fuse:1});record('destination'+wait,s)
    assert.match(s.prompt,wait?/取号盒/:/托盘/)
    s=await place(q,{...f,l0Fuse:1,l0Checked:1,l0Key:1})
    assert.equal(s.clip.action,'exit')
    s=await step(13,{use:true})
    assert(s.motion.keySlide>.5&&s.motion.keyTag>.5&&!s.motion.keyTurn)
    s=await step(42,{use:true})
    assert(!s.motion.keySlide&&s.motion.keyTag===1&&s.motion.keyTurn===1&&!s.motion.C)
    if(wait)await snap('turn')
    s=await step(17,{use:true});record('withdraw'+wait,s)
    assert(s.motion.keySlide>=.5&&s.motion.keyTag>=.5&&!s.motion.keyTurn&&!s.motion.C)
    s=await step(8,{use:true})
    assert(s.flags.l0C&&!s.motion.keyTag&&!s.motion.keySlide&&!s.motion.keyTurn&&s.motion.C>0)
    const approach=wait?[-24,1.58,8.22,-24,1.24,9.39]:[-12.42,1.58,-9.64,-11.31,1.02,-9.6]
    s=await place(approach,{...f,l0Fuse:1})
    assert.equal(s.clip.action,wait?'wait':'copy')
    s=await step(wait?72:66,{use:true})
    assert(s.motion[wait?'waitPrize':'copyPrize']>.64)
    await snap(wait?'foundWait':'foundCopy')
    s=await step(40,{use:true})
    assert(s.flags.l0Key&&!s.motion.waitPrize&&!s.motion.copyPrize)
  }
  // Stand at the third troffer facing the side wall. React only to sound,
  // keep mouse authority, and leave the steady camera and feet alone.
  const side=[5.327,1.58,1.16,5.327,1.58,6.5]
  for(const mode of ['glance','manual','steady','reduced']){
    if(mode==='steady')await p.evaluate(()=>poolQA.stabilize())
    if(mode==='reduced'){
      const button=await p.evaluate(()=>{
        document.getElementById('settings').click()
        const el=document.getElementById('flashes')
        el.click();return el.textContent
      })
      assert.match(button,/开/)
    }
    const start=await place(side,{tape:1})
    await step(1,{use:true})
    const partial=await step(55)
    assert.equal(partial.clip.stage,'blackout')
    if(mode==='manual')await step(1,{dx:.45})
    const t=await step(352)
    const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
    assert(t.clip.porter.visible&&t.clip.changed>.95)
    assert(Math.hypot(t.local.x-start.local.x,t.local.z-start.local.z)<.012)
    if(mode==='glance'){
      assert(Math.abs(Math.sin(t.local.yaw))>.986)
      await snap(mode)
    }else if(mode==='manual'){
      assert(Math.abs(wrap(t.local.yaw-partial.local.yaw+.45))<.006)
    }else assert(Math.abs(wrap(t.local.yaw-start.local.yaw))<.006)
    if(mode==='steady')await p.evaluate(()=>poolQA.stabilize())
    record(mode,t)
  }
  assert.deepEqual(issues,[])
  writeFileSync(dir+'/checks.json',JSON.stringify(records,null,2))
}finally{await browser.close()}
