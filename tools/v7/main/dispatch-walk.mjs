// Install into the same Playwright world as pilot and the independent
// routes. Use each route's own tick so its ground, distance and loading
// checks still observe every step. No camera placement or forced loads.
export function installDispatchWalk(){
  window.walkDispatch=async(tick,read,crouch=false)=>{
    const {abs,hypot}=Math
    const check=(ok,message)=>{
      if(ok)return
      const {floor,room,local,motion,flags}=read()
      throw Error(message+' '+JSON.stringify({floor,room,local,swing:motion.dispatchSwing,hatch:flags.l0Hatch,posted:flags.l0Posted}))
    }
    const released=read()
    check(released.room==='ghost'&&released.flags.l0Hatch&&!released.flags.l0Posted,'E must only unlatch the door')
    // Fast-forwarded QA input outruns asynchronous scene mounting.
    // Yield real frames until the sorting room can safely be revealed.
    for(let i=0;i<120&&!read().active.includes('M−1');i++){
      await new Promise(resolve=>requestAnimationFrame(resolve))
      await tick(1,{crouch})
    }
    await tick(1,{crouch})
    check(read().motion.dispatchSwing>0&&read().motion.dispatchSwing<1,'Door did not start swinging')
    await tick(45,{crouch})
    const open=read()
    check(open.floor==='L0'&&open.room==='ghost'&&open.motion.dispatchSwing>=.999,'Door failed to open in place')
    check(hypot(open.local.x-released.local.x,open.local.z-released.local.z)<.01,'Door pulled the visitor across')
    const input={forward:1,crouch}
    let distance=0,dx,dz
    for(let i=0;i<120;i++){
      const a=read().local
      await tick(1,input)
      const s=read(),b=s.local
      check(s.ground,'Unsupported dispatch step')
      if(s.floor==='L0'){
        dx=b.x-a.x;dz=b.z-a.z
        distance+=hypot(dx,dz)
        continue
      }
      check(a.z>=-9.608&&a.z< -9.55&&abs(a.x-13.95)<.578,'Skipped the threshold')
      check(s.floor==='M−1'&&s.room==='sorting'&&s.flags.night&&s.flags.l0Posted&&!s.flags.l0Hatch,'Missing one-way arrival')
      check(b.z>9.6&&b.z<=9.801&&dz<-.015,'Arrival on wrong side of sorting desk')
      // Both floor frames face -Z. Translate by the surveyed threshold
      // separation and preserve the fractional step that crossed the seam.
      check(hypot((b.x+8.15)-(a.x-13.95)-dx,(b.z-9.8)-(a.z+9.608)-dz)<.003,'Lost step at the threshold')
      check(abs(b.yaw-open.local.yaw)<1e-5&&abs(b.pitch-open.local.pitch)<1e-5,'Dispatch changed view')
      check(abs(s.y-open.y)<.01&&(s.y<1.1)===crouch,'Dispatch changed posture')
      return distance+hypot(dx,dz)
    }
    check(false,'Blocked at open dispatch door')
  }
}
