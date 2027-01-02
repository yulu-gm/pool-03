// No DOM, no renderer. Use the final joinery, wall openings, support
// planes, articulated panels and A* implementation from the live scene.
import assert from 'node:assert/strict'
import { buildSite } from './site.mjs'
import { modules } from '../modules.mjs'

const {gameplay,fresh,look,views,WALKER}=await modules(`
  export {gameplay} from './src/v7/mall/gameplay/index.ts'
  export {fresh} from './src/v7/shared/save.ts'
  export {look,views} from './src/v7/mall/views.ts'
  export {WALKER} from './src/v7/shared/space.ts'
`)
const m=await buildSite()
const pos=p=>[p.x,p.z]
const gap=(p,q)=>Math.hypot(q[0]-p[0],q[1]-p[1])
const stats={frames:0,pursuit:0,steps:0,closet:0,crawl:0}
function fixture(pose,flags={},dt=1/30,data=m,mall={}) {
  const map=m.site(data),save=fresh(pose,flags),p=save.pose
  Object.assign(save.areas.mall,mall)
  const cues=[],notes=[],rifts=[],prefetches=[],stereo=[]
  const ctx={save,message:x=>notes.push(x),emit:x=>{cues.push(x.sound);if(x.stereo)stereo.push([x.sound,Math.sign(x.stereo)])},
    prefetch:x=>prefetches.push(x),rift:x=>rifts.push(x)}
  const game=gameplay(ctx,map,map.set),s=game.state
  const frame={pose:p,time:0,dt,eye:WALKER.eye,speed:0,active:true,flash:0,clay:false}
  game.entered()
  function tick(speed=0) {
    const before=pos(s.hunter),was=s.hunter.visible
    frame.time+=dt
    frame.speed=speed
    frame.eye=WALKER.eye
    game.update(frame)
    if(process.argv.includes('--trace') && s.hunter.visible && Math.round(frame.time/dt)%12===0)
      console.log(frame.time.toFixed(2),s.phase,'player',pos(p).map(x=>x.toFixed(1)),'hunter',pos(s.hunter).map(x=>x.toFixed(1)))
    stats.frames++
    for(const f of [s.pressure,s.angle,s.slide,s.weight,s.loss,s.blackout])assert(f>=0 && f<=1)
    const h=frame.eye<.93?.8:WALKER.height
    const ob=map.ground.hit(p.x,p.z,p.y,h)
    assert(!ob,'operator blocked by '+ob?.id+' at '+pos(p)+' t='+frame.time)
    assert(Number.isFinite(map.ground.floor(p.x,p.z,p.y)))
    if(s.hunter.visible) {
      stats.pursuit++
      const q=pos(s.hunter),hit=map.ground.hit(...q,0,2.1,.31)
      assert(!hit,'hunter blocked by '+hit?.id+' at '+q+' t='+frame.time)
      if(was)assert(gap(before,q)<=dt*3.601,'hunter skipped a turn')
      assert(Number.isFinite(s.hunter.yaw))
    }
    if(s.cover)stats[s.cabinet?'closet':'crawl']++
  }
  function until(test,limit,reason) {
    const end=frame.time+limit
    while(!test() && frame.time<end)tick()
    assert(test(),reason+' at '+frame.time+': '+JSON.stringify(s))
  }
  const wait=time=>{for(let i=0;i<Math.ceil(time/dt);i++)tick()}
  function follow(route,speed=4.3) {
    assert(route?.length)
    for(const target of route) {
      while(gap(pos(p),target)>.0001) {
        const start=pos(p)
        const amount=Math.min(1,dt*speed/gap(start,target))
        assert(!game.locked(),'intercepted at '+pos(p)+' t='+frame.time)
        map.ground.move(p,(target[0]-p.x)*amount,(target[1]-p.z)*amount)
        const d=gap(start,pos(p))
        assert(d>1e-6,'stalled at '+start+' heading to '+target)
        tick(d/dt)
        stats.steps++
      }
    }
  }
  function use(expected) {
    const a=game.action(p)
    assert.match(a?.label??'',expected)
    a.run()
  }
  return {game,map,save,p,s,frame,tick,until,wait,follow,use,cues,notes,rifts,prefetches,stereo}
}

for(const h of m.hides)for(const [side,front] of h.fronts.entries()) {
  for(const dt of [1/60,.08]) {
    const t=fixture(look(...front,h.x,h.z,1.05),{},dt)
    assert(!t.game.locked() && t.game.canSave())
    t.use(/躲进|钻进/)
    assert(t.game.locked() && !t.game.canSave())
    assert(!t.game.action(t.p))
    t.until(()=>!!t.game.action(t.p),2.6,'enter '+h.id)
    assert(t.s.hidden && t.s.angle===0 && !t.s.witnessed)
    if(h.kind==='locker') {
      assert(Math.abs(t.p.y-.15)<1e-5 && Math.abs(t.p.y+t.frame.eye-1.681)<1e-5)
      assert(Math.cos(t.p.yaw-h.a)<-.99)
    } else assert(t.frame.eye<.68 && t.map.ground.hit(t.p.x,t.p.z))
    t.wait(.8)
    const reverse=h.kind==='desk' && dt===.08
    if(reverse)t.p.yaw+=Math.PI
    t.use(h.kind==='locker'?/出柜/:reverse?/退回/:/另一侧/)
    t.until(()=>!t.game.locked(),2,'exit '+h.id)
    const end=reverse?front:h.fronts[h.fronts.length-1-side]
    assert(gap(pos(t.p),end)<.0001 && t.frame.eye===WALKER.eye)
    assert(!t.s.hidden && t.game.canSave())
  }
}
console.log('Shelters: 4, upright entries: 6, 60 Hz and 80 ms frames, both desk exit directions')

for(const [start,end] of [[m.anchors.store,m.anchors.foam],[m.anchors.foam,m.anchors.store]]) {
  const t=fixture(look(...start,...end),{power:1})
  t.tick(2)
  assert(!t.map.nav.clear(start,end) && !t.game.canSave())
  t.until(()=>t.s.cart.visible,1,'cart arrival')
  t.until(()=>t.s.slide===1,4.6,'pressure door')
  assert.equal(t.save.flags.roller,1)
  assert.equal(t.s.cart.z,8.2)
  assert(t.map.nav.clear(start,end))
  t.follow([[7.051,5.95]])
  t.wait(6)
  assert.equal(t.s.slide,1,'foot still on threshold')
  t.follow([end])
  assert.equal(t.save.flags.roller,2)
  t.wait(5)
  assert(!t.map.nav.clear(start,end) && t.game.canSave())
  assert(t.cues.includes('wheels') && t.cues.filter(k=>k==='gate').length===2)
}
{
  const t=fixture(views.store)
  t.tick(1)
  t.until(()=>t.s.slide===1,5,'missed opening')
  t.wait(10)
  assert.equal(t.save.flags.roller,3)
  assert(!t.map.nav.clear(m.anchors.store,m.anchors.foam))
  t.follow([[13,5.95],m.anchors.store])
  t.until(()=>t.s.slide===1,5,'repeat pressure door')
  t.game.leave()
  assert.equal(t.save.flags.roller,3)
  assert(!t.s.cart.visible && !t.s.slide && !t.map.dynamic.some(b=>b.id==='trolley-effigy'))
}
{
  // Blocking the carriage physically must not move the leaves remotely.
  const t=fixture(look(1.15,4.9,1.15,8.2))
  t.tick(2)
  t.wait(6)
  assert(t.s.weight>.37 && t.s.weight<.8 && !t.s.slide)
  t.follow([[3,4.9]])
  t.until(()=>t.s.slide===1,3,'unblocked carriage')
}
console.log('Freight: both directions, strip held 6 s, obstruction, miss, retry, reset')

for(const roller of [undefined,2,3]) {
  const t=fixture(views.mezzanine,roller?{roller}:{})
  t.p.yaw+=Math.PI
  t.wait(1.1)
  assert(t.game.canSave()&&!t.save.flags.view)
  t.p.yaw-=Math.PI
  t.wait(.5)
  assert(t.game.canSave(),'brief glance triggered a crossing')
  t.until(()=>t.s.slide===1,5,'K gallery mechanism')
  assert(t.s.cart.visible && t.s.weight===1 && !t.game.canSave())
  assert(t.save.flags.view && t.save.areas.mall.plateView)
  assert(t.map.nav.clear(m.anchors.foam,m.anchors.store))
  assert.equal(t.save.flags.roller,roller)
  if(roller===undefined) {
    t.until(()=>t.game.canSave(),12,'preview release')
    Object.assign(t.p,views.store)
    t.tick(2)
    t.until(()=>t.s.slide===1,5,'first floor crossing after K preview')
    assert.equal(t.save.flags.roller,1)
    continue
  }
  t.wait(14)
  assert(t.game.canSave() && !t.s.cart.visible && !t.s.slide)
  assert.equal(t.cues.filter(x=>x==='gate').length,2,'preview repeated')
  assert.equal(t.save.flags.roller,roller)
}
{
  const t=fixture(views.store,{film:1})
  t.tick(2)
  assert.deepEqual(t.cues,['heavy'],'first warning buried under relays')
  t.until(()=>t.s.slide===1,5,'store opening')
  assert(!t.cues.includes('ring')&&t.s.hunter.visible)
  t.follow([m.anchors.foam])
  t.until(()=>!t.s.cart.visible,6,'store release')
  assert(!t.cues.includes('ring'))
  t.until(()=>t.cues.includes('ring'),2,'lost west call after motor stopped')
}
console.log('K gallery pressure demonstration preserves crossing and spaces the west call after the motor')

for(const flags of [{},{power:1},{night:1},{power:1,night:1}]) {
  const t=fixture(views.phone,flags)
  t.use(/存根/)
  assert(!t.save.flags.call)
  t.save.flags.film=1
  t.wait(1)
  assert(t.cues.includes('ring'))
  assert(Math.abs(t.s.rattle)>.01)
  assert(t.game.canSave())
  t.use(/接起/)
  assert.equal(t.save.flags.call,1)
  assert(!t.game.canSave(),'Saved a disconnected line before either knock')
  t.frame.active=false
  t.tick()
  assert(!t.game.canSave() && t.cues.at(-1)==='pickup')
  t.frame.active=true
  t.wait(2)
  assert.equal(t.s.receiver,1)
  assert(!t.game.action(t.p),'the 041 dial cannot cut off the first recording')
  t.wait(.9)
  assert(!t.game.canSave(),'Saved during the first recording')
  t.tick()
  assert(t.game.canSave() && t.s.receiver===0)
  assert.deepEqual(t.cues.slice(-4),['pickup','knock','knock','scrape'])
  assert(!t.stereo.length,'payphone must stay spatial')
  if(flags.night && !flags.power) {
    assert.deepEqual(t.prefetches,['L0'])
    t.use(/041/)
      assert(t.game.locked()&&!t.game.canSave())
      t.wait(.4)
      assert.deepEqual(t.rifts,[],'wait for all three keys')
      t.wait(.1)
    assert.deepEqual(t.rifts,['redial'])
  } else {
    t.use(/重听/)
    assert(!t.rifts.length)
  }
}
{
  const t=fixture(look(-35.45,-6.5,-35.45,-5),{film:1,night:1})
  assert(!t.game.action(t.p),'phone through back plate')
  Object.assign(t.p,views.phone)
  t.p.yaw+=Math.PI
  assert(!t.game.action(t.p),'phone behind camera')
  Object.assign(t.p,views.lab)
  t.use(/底片/)
    for(let frame=1;frame<=42;frame++) {
      t.tick()
      if([1,13,32].includes(frame))assert(t.s.printsFlash>.9)
      if([6,20,40].includes(frame))assert(!t.s.printsFlash)
    }
  assert.equal(t.cues.filter(x=>x==='shutter').length,3)
  assert(t.save.areas.mall.prints)
  Object.assign(t.p,views.records)
  t.use(/耳机/)
    t.wait(.5)
    assert(t.s.discSpin>.95&&!t.s.clockStopped)
    t.wait(2)
    assert(t.s.clockStopped)
  assert(t.s.hunter.visible)
  t.use(/唱机/)
  t.tick()
  assert.equal(t.s.phase,'lured')
  t.wait(1.4)
  assert.deepEqual(t.stereo,[['knock',1],['knock',1],['scrape',-1]],'only the headphones use ear cues')
  t.game.leave()
  assert(t.game.canSave() && !t.s.hunter.visible)
}
console.log('Evidence: stub, third bell, timed knocks, 041, negatives, headphones, deliberate decoy')
// Race the caller from the west chase trigger. Being caught before
// the final digit lands must not also transport the player to the desk.
for(const dt of [1/60,1/30,.08])for(const late of [false,true]){
  const t=fixture(look(...m.chases[2].start,...m.anchors.call),{night:1,shadow:2,repair:1,film:1},dt)
  t.tick(2)
  assert.equal(t.s.phase,'warning')
  t.follow(t.map.nav.route(pos(t.p),m.anchors.call))
  t.p.yaw=views.phone.yaw
  t.use(/接起/)
  t.until(()=>t.s.phase==='hunt' && gap(pos(t.s.hunter),pos(t.p))<(late?1.58:3.2) &&
    t.game.action(t.p)?.label==='回拨 041',14,'west pursuit')
  t.use(/041/)
  t.until(()=>t.s.phase==='caught'||t.rifts.length,1,'race to 041')
  if(late){
    assert.equal(t.s.phase,'caught')
    t.until(()=>!t.game.locked(),2,'west recovery')
    assert(t.save.flags.call && t.s.dial===-1)
    assert.deepEqual(t.rifts,[],'Dial completed after capture')
  }else assert.deepEqual(t.rifts,['redial'])
}
console.log('West chase: early redial, late capture and recovery at 60 Hz, 30 Hz and 80 ms')
{
  const t=fixture(views.lab)
  t.use(/底片/)
  t.frame.active=false
  t.wait(1.1)
  assert.deepEqual(t.cues,['shutter'])
  t.frame.active=true
  t.wait(.48)
  assert.deepEqual(t.cues,['shutter','shutter'])
  t.game.leave()
  t.game.entered()
  t.wait(1.1)
  assert.equal(t.cues.length,2,'pending shutter followed operator out of the area')
}

for(const [i,trial] of m.chases.entries()) {
  const t=fixture(look(...trial.start,...trial.hunter),i===2?{film:1}:{})
  t.tick(2)
  assert.equal(t.s.phase,'warning')
  assert(!t.s.hunter.visible && t.cues.includes('heavy'))
  t.until(()=>t.s.phase==='caught',16,'near catch '+i)
  if(i===1)assert(t.frame.time>=3.64 && t.frame.time<4,'north corner recognition time')
  assert(t.game.locked() && !t.game.canSave())
  assert(t.cues.includes('caught'))
  t.until(()=>!t.game.locked(),2,'recovery '+i)
  assert(gap(pos(t.p),trial.start)<.001 && !t.s.cover && !t.s.hunter.visible)
  assert.equal(t.save.areas.mall.courtGraceMs,7000)
  const recoveredAt=t.frame.time
  t.wait(2.5)
  const again=fixture(t.p,t.save.flags,t.frame.dt,m,t.save.areas.mall)
  for(const v of [t,again]){
    v.tick(2)
    assert.equal(v.s.phase,'idle','Reload cancelled capture grace')
    v.wait(4.55)
    assert.equal(v.save.areas.mall.courtGraceMs,undefined)
    v.tick(2)
    assert.equal(v.s.phase,'warning','Reload granted extra grace')
    v.game.leave()
  }
  assert(t.game.startChase(i),'repeatable chase')
  console.log(trial.label,'standing still → caught and recovered after',recoveredAt.toFixed(2),'s')
}
{
  const h=m.hides.find(h=>h.id==='disc-staff')
  for(const witness of [false,true]) {
    const t=fixture(look(...h.fronts[0],h.x,h.z))
    t.game.startChase(0)
    if(witness)t.until(()=>t.s.phase==='hunt' && gap(pos(t.p),pos(t.s.hunter))<6,9,'witness approach')
    t.use(/躲进/)
    t.until(()=>t.s.hidden,2,'locker')
    assert.equal(t.s.witnessed,witness)
    if(witness) {
      t.until(()=>t.s.phase==='caught',5,'locker inspection')
      assert(gap(pos(t.s.hunter),h.fronts[0])<.56)
      t.until(()=>!t.game.locked(),2,'escape after inspection')
      assert(!t.map.ground.hit(t.p.x,t.p.z))
    } else {
      t.until(()=>t.s.phase==='idle',20,'silent locker')
      assert(t.s.hidden && !t.cues.includes('caught'))
      t.use(/出柜/)
      t.wait(2)
      assert(!t.game.locked())
    }
  }
}
console.log('Witnessed locker entry inspected from the front, unseen operator survives')
{
  // Stronger than a thick wall. A blocked pair of cylinders on opposite
  // sides of 22 mm glass can get closer than the usual capture distance.
  const glass={id:'glass',x0:10,x1:19,z0:-9.641,z1:-9.619,top:2.5,bottom:0,transparent:true}
  const t=fixture(look(14.9,-6,14.9,-10),{},1/30,{
    blocks:[glass],supports:[{id:'foyer',x0:11,x1:18,z0:-14,z1:-2,y:0}],
  })
  assert(t.game.startChase(0))
  t.wait(2.5)
  t.follow([[14.9,-9.29]])
  t.wait(1.3)
  assert(t.map.nav.visible(pos(t.s.hunter),pos(t.p)))
  assert(gap(pos(t.s.hunter),pos(t.p))<.76 && !t.cues.includes('caught'))
}
console.log('No capture through transparent glazing inside normal reach')
// V7H shopRuns' real door order with the player now controlling their
// own path. The pursuer has no access to those waypoints.
const runs=[
  ['prom','disc','alley','lab','prom','foam'],
  ['northWalk','arcade','stockRun','electro','northWalk','eastCut','prom'],
  ['store','prom','lab','phoneLink','phone'],
]
for(const [i,ids] of runs.entries()) {
  const trial=m.chases[i]
  const t=fixture(look(...trial.start,...trial.dest),i===2?{film:1}:{})
  t.tick(2)
  const points=ids.slice(1).map((id,j)=>{
    const d=m.byId[ids[j]].doors.find(d=>d.o===id)
    return [d.x,d.z]
  })
  for(const q of [...points,trial.dest])t.follow(t.map.nav.route(pos(t.p),q))
  const reached=t.frame.time
  t.until(()=>t.s.phase==='idle',12,'losing the trail')
  assert(!t.cues.includes('caught') && t.save.areas.mall['chase.'+i])
  console.log(ids.join(' → '),reached.toFixed(2),'s')
}
console.log(stats)
