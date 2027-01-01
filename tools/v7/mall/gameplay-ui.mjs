// Requires the V7 server or POOL03_V7_URL pointing at an offline build.
// --images holds each in-game pose for DV / unfiltered / clay triplets.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { openGame } from '../browser.mjs'
import plan from '../../../src/v7/mall/m1.json' with {type:'json'}

const images=process.argv.includes('--images')
const captures=[]
const out=process.env.OUT || 'bake/tmp/v7-mall/gameplay'
if(images)await mkdir(out,{recursive:true})
const {page,browser,errors}=await openGame({width:Number(process.env.WIDTH)||960,query:'qa&scene=handle'})
const stats=()=>page.evaluate(()=>window.__v7.stats())
const wait=fn=>page.waitForFunction(fn,null,{timeout:16000})
const warp=async name=>page.evaluate(async n=>{
  const qa=window.__v7
  await qa.warp(typeof n==='string'?qa.views[n]:n)
  await new Promise(requestAnimationFrame)
},name)
const shot=async name=>{
  if(images)await page.locator('#finder').screenshot({path:out+'/'+name+'.jpg',quality:95})
}
async function review(name) {
  if(!images)return
  const before=await stats()
  let base
  for(const mode of ['tape','clean','clay']) {
    const frame=await page.evaluate(([pose,mode])=>window.__v7.shot(pose,mode),[before.pose,mode])
    assert.equal(frame.view,mode)
    if(process.env.FINAL)assert.equal(frame.bake,'final')
    const snapshot={pose:frame.pose,eye:frame.eye,game:frame.game}
    if(!base)base=snapshot
    assert.deepEqual(snapshot,base,'Operator or actor moved during '+name)
    await shot(name+'-'+mode)
    captures.push({file:name+'-'+mode+'.jpg',pose:frame.pose,eye:frame.eye,room:frame.room,
      phase:frame.game.phase,cover:frame.game.cover,hidden:frame.game.hidden,
      cart:frame.game.cart,hunter:frame.game.hunter,time:frame.time,size:frame.size,bake:frame.bake})
  }
  await page.evaluate(mode=>{window.__v7.picture(mode);window.__v7.start()},before.view)
}
const use=async(pattern,key='KeyX')=>{
  await page.waitForFunction(pattern=>new RegExp(pattern).test(document.getElementById('action').innerText),
    pattern.source,{timeout:6000})
  assert.match((await stats()).action??'',pattern)
  await page.keyboard.press(key)
}
const aim=(x,z,u,v,y=1.32)=>({
  floor:'M1',x,y:0,z,yaw:Math.atan2(x-u,z-v),pitch:Math.atan2(y-1.586,Math.hypot(x-u,z-v))
})
try {
  await page.evaluate(()=>window.__v7.start())
  await wait(()=>!document.getElementById('action').hidden)
  assert.equal((await stats()).view,'tape')
  // Walk up against the actual closed leaf, then approach the handle.
  await page.keyboard.down('KeyW')
  await wait(()=>window.__v7.stats().pose.x>5.63)
  await page.keyboard.up('KeyW')
  assert((await stats()).pose.x<5.74)
  await use(/店员衣柜/)
  await wait(()=>window.__v7.stats().action==='出柜')
  const inside=await stats()
  assert(inside.game.hidden && !inside.game.angle && Math.abs(inside.eye-1.531)<.001)
  await review('locker')
  await page.keyboard.press('KeyV')
  assert.equal((await stats()).view,'clean')
  await page.keyboard.press('Escape')
  assert.equal((await stats()).mode,'paused')
  await page.evaluate(()=>window.__v7.start())
  await use(/出柜/,'KeyE')
  await wait(()=>!window.__v7.stats().game.cover)
  assert(Math.abs((await stats()).pose.x-5.05)<.01)
  for(const id of ['lab-print','books-wrap','arcade-change']) {
    const h=plan.hides.find(h=>h.id===id)
    await warp(aim(...h.fronts[0],h.x,h.z,1.12))
    await use(new RegExp(h.name))
    await wait(()=>window.__v7.stats().game.hidden && !!window.__v7.stats().action)
    await review(id)
    await page.locator('#action').click()
    await wait(()=>!window.__v7.stats().game.cover)
    const after=await stats(),end=h.fronts.at(-1)
    assert(Math.hypot(after.pose.x-end[0],after.pose.z-end[1])<.01 && !after.hit)
  }
  console.log('Real W / X / E / V / Esc and clickable action, all four shelters')

  await warp('mezzanine')
  await wait(()=>window.__v7.stats().game.slide===1)
  assert(await page.evaluate(()=>{
    const {save}=window.__v7
    return !!save.flags.view && !!save.areas.mall.plateView && !save.flags.roller
  }))
  await review('bridge')
  await wait(()=>window.__v7.stage.active.canSave() && !window.__v7.stats().game.slide)
  console.log('K gallery demonstration left the street crossing available')

  await warp('phone')
  await use(/存根/)
  await wait(()=>window.__v7.save.areas.mall.stub===1)
  await warp('lab')
  await use(/底片/)
  await wait(()=>window.__v7.save.areas.mall.prints===1)

  // Watch the strip release only after the entire operator has crossed.
  await warp(aim(...plan.anchors.store,...plan.anchors.foam))
  await page.keyboard.down('KeyW')
  await wait(()=>window.__v7.stats().pose.x<9.3)
  await page.keyboard.up('KeyW')
  await wait(()=>window.__v7.stats().game.slide===1)
  await review('freight')
  await page.keyboard.down('KeyW')
  await wait(()=>window.__v7.stats().pose.x<6.07)
  await page.keyboard.up('KeyW')
  assert.equal(await page.evaluate(()=>window.__v7.save.flags.roller),2)
  await wait(()=>!window.__v7.stats().game.cart.visible && !window.__v7.stats().game.slide)
  console.log('Read the stub and negatives, crossed the sliding gate with keyboard input')

  // The real game loop and the test driver both call Journey.move().
  // Feed measured travel at 4.3 m/s, keeping the real collision result
  // for the next step, never injecting poses between the five doors.
  const trial=plan.chases[0]
  const ids=['prom','disc','alley','lab','prom','foam']
  const points=ids.slice(1).map((id,i)=>{
    const q=plan.rooms.find(r=>r.id===ids[i]).doors.find(d=>d.o===id)
    return [q.x,q.z]
  })
  await warp(aim(...trial.start,...points[0]))
  const trip=await page.evaluate(async goals=>{
    const qa=window.__v7
    const {nav,root}=qa.stage.active, {game}=root.userData,p=qa.save.pose
    let steps=0,walked=0,warning=false,seen=false
    for(const goal of goals) {
      const path=nav.route([p.x,p.z],goal)
      if(!path)throw Error('blocked doorway '+goal)
      for(const [x,z] of path) {
        while(Math.hypot(x-p.x,z-p.z)>.0001) {
          const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
          const scale=Math.min(1,4.3/30/d)
          p.yaw=Math.atan2(-dx,-dz)
          p.pitch=0
          qa.step(1/30,[dx*scale,dz*scale])
          walked+=d*scale
          if(game.state.phase==='warning')warning=true
          if(game.state.hunter.visible)seen=true
          if(game.locked() || ++steps>1200)throw Error('intercepted at '+[p.x,p.z])
          if(steps%30===0)await new Promise(requestAnimationFrame)
        }
      }
    }
    return {steps,walked,warning,seen,room:qa.stats().room}
  },[...points,trial.dest])
  assert(trip.warning && trip.seen && trip.room==='foam' && trip.walked>50)
  await wait(()=>window.__v7.stats().game.phase==='idle')
  assert.equal(await page.evaluate(()=>window.__v7.save.areas.mall['chase.0']),1)
  console.log('Inner street → record shop → alley → photo shop → court',trip)

  await warp('records')
  await use(/试听耳机/)
  await wait(()=>window.__v7.stats().game.hunter.visible)
  await use(/唱机/)
  await wait(()=>window.__v7.stats().game.phase==='lured')
  await wait(()=>window.__v7.stats().game.phase==='caught')
  await wait(()=>window.__v7.stats().game.phase==='idle')
  const final=await stats()
  assert.equal(final.room,'disc')
  assert(!final.hit && final.supported && !final.lost)
  console.log('Repeat encounter, turntable lure, interception and safe restart')
  if(images) {
    await warp(aim(...trial.start,...trial.hunter,1.55))
    assert(await page.evaluate(()=>window.__v7.stage.active.root.userData.game.startChase(0)))
    await wait(()=>{
      const {pose,game}=window.__v7.stats()
      return game.phase==='hunt' && Math.hypot(game.hunter.x-pose.x,game.hunter.z-pose.z)<7
    })
    await review('hunter')
    await writeFile(out+'/gameplay.json',JSON.stringify(captures,null,2)+'\n')
  }
  assert.deepEqual(errors,[])
} catch(error) {
  console.error(await stats())
  await shot('failure')
  throw error
} finally {
  await browser.close()
}
