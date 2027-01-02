// Regression for hardware still operable while the lens only saw the
// ceiling. Also test every physical way into and out of a shelter.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {launch,local,errors} from '../browser.mjs'
import {modules} from '../import.mjs'
const {stations,hides}=await modules(`
  export {stations} from './src/v7/main/story/stations'
  export {hides} from './src/v7/shared/world'`)
const args=process.argv.slice(2),low=args.includes('--low')
const dir='checks/v7/office-focus'+(low?'-low':'')
mkdirSync(dir,{recursive:true})
const data=[]
const hunt={l0Seen:1,l0Chase:1,l0Fuse:1,shadow:3}
const night={night:1,l0Seen:1,shadow:2}
const targets=[
  ['deskBell',-14.795,1.05,2.45,{}],
  ['copySwitch',-17.88,-6.38,2.55,{},'cabinet'],
  ['wetSwitch',-20.03,-6.88,2.48,{},'cabinet'],
  ['exit',29.5,1.2,2.4,{...hunt,l0Key:1}],
  ['copy',-12.30,-9.6,2.18,hunt],
  ['wait',-24,8,2.90,{...hunt,l0Wait:1}],
  ['dispatch',13.95,-7.955,2.29,night],
  ['escape',6.91,-6.9,2.68,night],
  ['fuse',10.56,10.512,3.06,{...hunt,l0Fuse:0}]
]
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:960,height:720},offline:true})
  const faults=errors(page)
  await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA)
  const place=(q,f={},n=2,k={})=>page.evaluate(async([q,f,n,k])=>{
    const a=poolQA
    await a.place('L0',q,f,6,q[1])
    await a.wait()
    return a.step(n,k)
  },[q,f,n,k])
  const step=(n,k={})=>page.evaluate(([n,k])=>poolQA.step(n,k),[n,k])
  async function snap(name){
    if(!args.includes('--images'))return
    await page.evaluate(()=>poolQA.draw('dv',false))
    await page.screenshot({path:dir+'/'+name+'.png'})
  }
  const note=(id,mode,s)=>data.push({id,mode,action:s.clip?.action,pose:s.local,prompt:s.prompt,progress:s.progress})
  for(const [id,x,z,top,flags,action=id]of targets){
    const t=stations[id]
    const aim=[x,1.58,z,t.x,t.y,t.z],sky=[x,1.58,z,t.x,top,t.z]
    let s=await place(sky,flags)
    note(id,'above',s)
    assert.equal(s.clip.action,null,id+' still active at ceiling')
    if(['copy','wait','exit','deskBell'].includes(id))await snap(id+'-miss')
    s=await step(118,{use:true})
    assert(s.floor==='L0'&&!s.progress&&!s.clip.action&&!s.flags.copy&&!s.flags.l0C&&
      !s.flags.l0Bar&&!s.flags.l0Checked&&!s.flags.l0Hide&&!s.clip.deskBell,id+' changed while aiming high')
    s=await place(aim,flags)
    note(id,'grip',s)
    assert.equal(s.clip.action,action,id+' not found head-on')
    if(['copy','wait','exit','deskBell'].includes(id))await snap(id+'-aim')
    // A zoomed view with the control horizontally clear of the narrower
    // field must not start a hold, even with the same feet and pitch.
    const wide=id==='escape'||id==='dispatch'
    const offset=(wide?1.043:.635)*(id==='copySwitch'?-1:1)
    await step(1,{dx:offset,zoom:3.8})
    s=await step(52,{zoom:3.8})
    note(id,'offAxis',s)
    assert.notEqual(s.clip.action,action,id+' zoom')
    s=await place([x,1.58,z,t.x,t.y+.651,t.z],flags,47,{zoom:2.34,crouch:true})
    note(id,'low',s)
    assert.equal(s.clip.action,action,id+' crouched')
    if(id==='wait'||id==='copy'||id==='exit'||id==='fuse'){
      s=await step(21,{use:true,crouch:true,zoom:2.34})
      assert(s.progress>0&&s.progress<1)
      await step(1,{use:true,crouch:true,dy:-1.189,zoom:2.34})
      s=await step(100,{use:true,crouch:true,zoom:2.34})
      assert(!s.progress&&!s.flags.l0C&&!s.flags.l0Checked&&!!s.flags.l0Fuse===!!flags.l0Fuse,id+' pan retained grip')
    }
  }
  for(const h of hides)for(const [side,[x,z]]of h.fronts.entries()){
    let s=await place([x,1.58,z,h.x,7,h.z])
    assert(!s.clip.action,h.id+' offered from the ceiling')
    s=await step(1,{use:true})
    assert(!s.flags.l0Hide)
    s=await place([x,1.58,z,h.x,h.kind==='locker'?1.33:.694,h.z])
    assert.equal(s.clip.action,h.id)
    await step(1,{use:true})
    s=await step(130)
    note(h.id,'hidden-'+side,s)
    assert(s.clip.hidden&&s.flags.l0Hide)
    await step(1,{dy:-1.3})
    await step(1,{use:true})
    s=await step(165)
    assert(!s.flags.l0Hide&&!s.clip.hidden&&!s.clip.hold)
  }
  assert.deepEqual(faults,[])
  console.log('PASS',targets.length,'face, ceiling, zoom and crouch sets · both desk ends · every locker · 4 interrupted holds')
}finally{
  writeFileSync(dir+'/result.json',JSON.stringify(data,null,2))
  await browser.close()
}
