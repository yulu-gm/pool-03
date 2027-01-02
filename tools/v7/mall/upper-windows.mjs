import assert from 'node:assert/strict'

// Count real secondary camera submissions. A room can be visible through
// an open landing and still have no reason to update its own mirrors.
export async function checkReflections(page) {
  const rows=await page.evaluate(async()=>{
    const q=__v7, r=q.lens.renderer, results=[]
    for(const [name,mode] of [['court','tape'],['landingK','tape'],['gallery','tape'],
        ['tickets','tape'],['tickets','clay'],['cinema','tape']]){
      await q.shot(name,mode)
      const s=q.stats(), restore=[], draws={}, render=r.render
      let owner='',idlePrints=0
      for(const area of q.stage.registry.all()){
        if(!area.render)continue
        const original=area.render
        area.render=function(frame) {
          owner=area.floor
          try{return original.call(this,frame)}finally{owner=''}
        }
        restore.push(()=>{area.render=original})
      }
      r.render=function(scene,camera){
        if(scene===q.lens.scene && camera!==q.lens.camera)draws[owner]=(draws[owner]??0)+1
        if(camera.name==='M2/print/camera')idlePrints++
        return render.apply(this,arguments)
      }
      try {
        q.start()
        for(let i=0;i<24;i++){
          q.save.pose.yaw=s.pose.yaw+Math.sin(i*.15)*.23
          await new Promise(requestAnimationFrame)
        }
        results.push({name,mode,floor:s.pose.floor,visible:s.visible,draws,idlePrints,glError:r.getContext().getError()})
      } finally {
        q.pause()
        r.render=render
        for(const reset of restore)reset()
      }
    }
    return results
  })
  for(const row of rows){
    const {name,mode,floor,visible,draws,idlePrints,glError}=row
    assert.equal(glError,0)
    assert.equal(idlePrints,0,'Projector ran without a print at '+name)
    assert(Object.keys(draws).every(id=>id===floor),'Inactive mirror pass at '+name)
    if(name==='landingK'||name==='gallery')assert(visible.includes('M1')&&visible.includes('M2'))
    if(mode==='clay'||name==='cinema')assert.deepEqual(draws,{})
    else if(name!=='landingK')assert(draws[floor]>0,'Missing active reflection at '+name)
  }
  console.log('Mirror passes by owner',rows)
  return rows
}

// Read only the projected 4:3 centre. Comparing the full frame could hide
// an erased reel behind a perfectly restored but much larger auditorium.
async function readScreen(){
  const q=__v7
  await q.shot('cinema','clean')
  const gl=q.lens.renderer.getContext()
  const w=Math.floor(gl.drawingBufferWidth*.175),h=Math.floor(gl.drawingBufferHeight*.16)
  const data=new Uint8Array(w*h*4)
  q.lens.cut()
  q.lens.draw(q.frame.time,1/60,q.stage.active.ambient(q.save.pose).outside)
  gl.readPixels(Math.floor((gl.drawingBufferWidth-w)*.5),Math.floor(gl.drawingBufferHeight*.55-h/2),
    w,h,gl.RGBA,gl.UNSIGNED_BYTE,data)
  const pixels=[]
  for(let i=0;i<data.length;i+=16)pixels.push(Math.round((data[i]+2*data[i+1]+data[i+2])/4))
  const mean=pixels.reduce((a,b)=>a+b,0)/pixels.length
  const contrast=Math.sqrt(pixels.reduce((sum,x)=>sum+(x-mean)**2,0)/pixels.length)
  const {frame,time,take,bells}=q.stage.active.root.userData.game.gate
  return {pixels,mean,contrast,frame,time,take,bells,error:gl.getError(),pose:q.stats().pose}
}

async function restorePrint(page) {
  await page.evaluate(()=>{__v7.start();__v7.invoke('action')})
  await page.waitForFunction(()=>__v7.stage.active.root.userData.game.gate.time>2.7)
  await page.evaluate(()=>__v7.pause())
  const {pixels,...before}=await page.evaluate(readScreen)
  assert.equal(before.error,0)
  assert(before.time>2.6&&before.time<5.4&&before.contrast>5,'No visible film before interruption')
  await page.evaluate(()=>{
    const q=__v7,gl=q.lens.renderer.getContext(),ext=gl.getExtension('WEBGL_lose_context')
    q.start()
    // The driver can deliver its DOM event one refresh after loseContext().
    // Take the transport snapshot at the event, not at the extension call.
    gl.canvas.addEventListener('webglcontextlost',()=>{
      const {time,frame}=q.stage.active.root.userData.game.gate
      winTest.interrupted={time,frame}
      setTimeout(()=>ext.restoreContext(),250)
    },{once:true})
    ext.loseContext()
  })
  await page.waitForFunction(()=>winTest.restored===1&&!__v7.stats().lost&&document.body.dataset.mode==='paused',
    null,{timeout:45000})
  const {pixels:restored,...after}=await page.evaluate(readScreen)
  const difference=pixels.reduce((sum,x,i)=>sum+Math.abs(x-restored[i]),0)/pixels.length
  assert.equal(after.error,0)
  const interrupted=await page.evaluate(()=>winTest.interrupted)
  assert(interrupted.time>=before.time && interrupted.time-before.time<=.08,'Late loss event')
  assert.equal(after.frame,interrupted.frame,'Projector frame changed while the device was lost')
  assert.equal(after.time,interrupted.time,'Projector clock changed while the device was lost')
  assert.equal(after.take,before.take)
  assert.equal(after.bells,before.bells)
  assert.deepEqual(after.pose,before.pose)
  assert(after.contrast>5&&difference<4,'Lost or corrupted film after device reset: '+difference)
  await page.evaluate(()=>__v7.start())
  await page.waitForFunction(()=>__v7.stage.active.root.userData.game.gate.time<0)
  const end=await page.evaluate(()=>{
    __v7.pause()
    return {bells:__v7.stage.active.root.userData.game.gate.bells,action:__v7.stats().action,
      images:winTest.images,bytes:winTest.bytes,error:__v7.lens.renderer.getContext().getError()}
  })
  assert.equal(end.bells,3)
  assert.equal(end.action,'重放第三声铃')
  assert.equal(end.error,0)
  assert(Object.values(end.bytes).every(x=>x>=0))
  return {before,interrupted,after,difference,end}
}

export async function checkProjection(page) {
  const result=await page.evaluate(async()=>{
    const q=__v7, r=q.lens.renderer, log=winTest
    await q.shot('cinema','tape')
    const {gate}=q.stage.active.root.userData.game
    const cycles=[], render=r.render
    for(const take of ['first','repeat','repeat']){
      const targets=new Map(), draws=new Map(), intervals=[]
      const start=performance.now(),allocated=log.allocations
      let last=start
      r.render=function(scene,camera){
        if(camera.name==='M2/print/camera' && gate.time>=0){
          const t=r.getRenderTarget()
          if(scene===q.lens.scene||!t)throw Error('Print camera rendered into the mall')
          targets.set(t.texture.id,[t.width,t.height])
          draws.set(gate.frame,(draws.get(gate.frame)??0)+1)
        }
        return render.apply(this,arguments)
      }
      try {
        log.mark=take
        q.start()
        q.invoke('action')
        if(gate.time<0 || gate.take!==take)throw Error('Projection failed to start: '+take)
        while(gate.time>=0){
          await new Promise(requestAnimationFrame)
          const t=performance.now()
          if(t-start>30000)throw Error('Stalled projection')
          intervals.push(t-last)
          last=t
        }
      } finally {q.pause();r.render=render}
      const s=q.stats()
      intervals.sort((a,b)=>a-b)
      cycles.push({take,bells:gate.bells,turn:[...gate.turn],targets:[...targets],frames:draws.size,
        peakPasses:Math.max(...draws.values()),glError:r.getContext().getError(),
        viewFrames:intervals.length,fps:1000*intervals.length/(last-start),
        p95:intervals[Math.floor(.95*intervals.length)],max:intervals.at(-1),
        newAllocations:log.allocations-allocated,bytes:{...log.bytes},geometries:s.geometries,
        textures:s.textures,programs:s.programs,images:log.images,resident:s.resident})
    }
    return {compat:q.stats().compat,cycles}
  })
  for(const c of result.cycles){
    assert.equal(c.glError,0)
    assert.equal(c.bells,3)
    assert.deepEqual(c.resident,['M2'],'Cinema must not retain a hidden M1')
    assert.equal(c.images,9)
    const limit=result.compat?74:147
    assert(c.frames>=40 && c.frames<=limit,'Invalid projection cadence: '+c.frames)
    assert.equal(c.peakPasses,c.take==='first'?1:2,'Unbounded or missing reflection pass')
    assert(c.targets.length>0 && c.targets.length<=2,'Rebuilt a target during a take')
    for(const [, [w,h]] of c.targets)assert(w*3===h*4 && w<=1024,'Invalid projection dimensions')
  }
  const [first,warm,again]=result.cycles
  assert(first.turn[0]>5 && first.turn[1]===0 && warm.turn[1]>5 && again.turn[1]>warm.turn[1])
  for(const key of ['targets','bytes','textures','programs','geometries'])
    assert.deepEqual(again[key],warm[key],'Projection leak: '+key)
  assert.equal(again.newAllocations,0,'Repeated projection requested new GL storage')
  result.restore=await restorePrint(page)
  console.log('Projection cycles',result.cycles,'restored frame',result.restore.after.frame,
    'mean absolute difference',result.restore.difference)
  return result
}
