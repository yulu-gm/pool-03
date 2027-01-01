// Record short cues through real movement, without constructing or moving
// an actor in the test. Freeze each instant across all three camera modes.
import assert from 'node:assert/strict'
import { mkdir,writeFile } from 'node:fs/promises'
import { openGame } from '../browser.mjs'
import { rows } from '../../../src/v7/mall/circuits.ts'

const out=process.env.OUT || 'bake/tmp/v7-mall/takes'
const capture=process.argv.includes('--images')
const width=Number(process.env.WIDTH)||(capture?1280:800)
const results=[]
if(capture)await mkdir(out,{recursive:true})
const {browser,page,errors}=await openGame({width})
const at=(x,z,tx,tz,ty)=>({x,z,floor:'M1',y:0,yaw:Math.atan2(x-tx,z-tz),pitch:Math.atan2(ty-1.586,Math.hypot(x-tx,z-tz))})
const mark=pose=>page.evaluate(p=>window.__v7.shot(p,'clean'),pose)
const walk=(frames,x=0,z=0)=>page.evaluate(([frames,x,z])=>{
  const q=window.__v7
  q.start()
  const cues=[]
  for(let i=0;i<frames;i++){
    const before=q.stats().game.circuit.low
    q.step(1/60,[x/frames,z/frames])
    const t=q.stats()
    const {low,high,drop}=t.game.circuit
    if(drop>0 && low!==before)cues.push([low,high])
    if(t.hit||!t.supported||t.lost)throw Error(JSON.stringify(t.pose)+' '+t.hit)
  }
  q.pause()
  return {cues,...q.stats()}
},[frames,x,z])
async function take(id) {
  const start=await page.evaluate(()=>window.__v7.stats())
  const {pose,eye,game}=start
  console.log(id,game.phase,'actor',game.hunter.visible,game.hunter.distance.toFixed(3),
    'pressure',game.weight.toFixed(3),'fittings',game.circuit)
  if(!capture)return
  for(const mode of ['tape','clean','clay']){
    const r=await page.evaluate(([p,m])=>window.__v7.shot(p,m),[pose,mode])
    assert.deepEqual([r.pose,r.eye,r.game],[pose,eye,game],'Motion during '+id)
    assert(!r.hit&&r.supported&&!r.lost)
    if(process.env.FINAL)assert.equal(r.bake,'final')
    const file=id+'-'+mode+'.jpg'
    await page.locator('#finder').screenshot({path:out+'/'+file,quality:95,animations:'disabled'})
    results.push({file,pose,eye,phase:game.phase,cart:game.cart,hunter:game.hunter,circuit:game.circuit,
      room:r.room,size:r.size,bake:r.bake,time:r.time})
  }
}
try {
  await mark(at(2.31,-10,14.9,-10,2.7))
  assert.equal((await walk(1,.04)).game.phase,'warning')
  await take('street')
  const a=await walk(63)
  assert(!a.game.hunter.visible&&a.game.circuit.drop===1)
  await take('relays')
  const b=await walk(37)
  assert.equal(b.game.circuit.drop,1)
  assert(!b.game.hunter.visible)
  assert.deepEqual([...a.cues,...b.cues].map(([x])=>x),rows.prom.x.slice(-6).reverse())
  await take('blackout')
  const c=await walk(35)
  assert.equal(c.game.circuit.drop,0)
  assert(c.game.hunter.visible&&c.game.phase==='hunt')
  await take('silhouette')
  const d=await walk(163)
  assert(d.game.hunter.visible&&d.game.hunter.distance>9&&d.game.phase==='hunt')
  await take('pursuit')
  const e=await walk(160)
  assert.equal(e.game.phase,'idle')
  assert(!e.game.hunter.visible&&!e.game.blackout)
  await mark(at(1.15,9.11,1.15,8.2,1.633))
  await walk(60,0,2.76)
  const f=await walk(210)
  assert(f.game.cart.visible&&f.game.slide===1&&f.game.weight===1)
  assert.equal(f.game.cart.z,8.2)
  await take('effigy')
  // Walk back to the clear side of the track while the carriage is held.
  const g=await walk(69,2.46,-3.98)
  assert(Math.abs(g.pose.x-3.61)<.001&&Math.abs(g.pose.z-7.89)<.001)
  await mark(at(g.pose.x,g.pose.z,8.72,5.95,1.525))
  await take('open')
  await walk(48,1.56,-1.94)
  const past=await walk(64,4,0)
  assert.equal(past.room,'store')
  assert.equal(await page.evaluate(()=>window.__v7.save.flags.roller),2)
  const done=await walk(306)
  assert(!done.game.slide&&!done.game.cart.visible)
  if(capture)await writeFile(out+'/takes.json',JSON.stringify(results,null,2)+'\n')
  assert.deepEqual(errors,[])
  console.log('Six successive relays, restoration, interception, recovery, pressure and crossing OK')
}finally{await browser.close()}
