// The third bell unlocks the phone, independently of the film running
// through its tail leader. Exercise the same apertures and walls as play.
import assert from 'node:assert/strict'
import { Joinery } from '../../../src/galleria/kit.ts'
import { staticSurvey } from '../../../src/v7/mall/solids.ts'
import { upperGeometry } from '../../../src/v7/mall/upper/geometry.ts'
import { upperSite } from '../../../src/v7/mall/upper/solids.ts'
import { upperGame } from '../../../src/v7/mall/upper/game.ts'
import { duration } from '../../../src/v7/mall/upper/show.ts'
import { film, hides, rooms } from '../../../src/v7/mall/upper/plan.ts'
import { westBell } from '../../../src/v7/mall/plan.ts'
import { upperViews, lens } from '../../../src/v7/mall/upper/views.ts'
import { WALKER } from '../../../src/v7/shared/space.ts'
import { crossing, transfer } from '../../../src/v7/shared/seams.ts'
import { fresh, deserialize } from '../../../src/v7/shared/save.ts'

const data=staticSurvey()
for(const _ of upperGeometry(new Joinery(()=>{}),data.survey)){}
const map=upperSite(data), {ground}=map
const screen=(x,z)=>lens(x,z,0,film.centre[2],film.centre[1],map.height(x,z))
const restore=s=>deserialize(JSON.stringify(s))
function visit(save,via){
  const events=[],messages=[],p=save.pose
  const frame={pose:p,eye:WALKER.eye,time:0,flash:0,clay:false}
  const game=upperGame({save,emit:cue=>events.push({...cue,time:frame.time}),
    message:value=>messages.push(value)},map,map.set)
  game.entered(via)
  function tick(dt,speed=0,active=true){
    frame.time+=dt
    game.update({...frame,dt,speed,active})
  }
  return {game,gate:game.gate,p,save,frame,tick,events,messages}
}

{
  const {game}=visit(fresh(upperViews.cinema))
  const canRun=p=>game.action(p)?.label==='放映试片'
  let n=0,aimed=0,available=0
  for(const r of rooms)for(let x=r.l+.2;x<r.right;x+=.41)for(let z=r.t+.2;z<r.b;z+=.41){
    const p=screen(x,z)
    if(ground.hit(x,z,p.y)||!Number.isFinite(ground.floor(x,z,p.y)))continue
    n++
    const offered=canRun(p)
    if(offered)available++
    if(r.id!=='film')assert(!offered,'Playback in '+r.id)
    else if(ground.sight([x,z],[0,film.centre[2]+.05],p.y+WALKER.eye,false,film.centre[1])){
      aimed++
      assert(offered,'Missed a clear view at '+[x,z])
    }
  }
  assert(n>5000&&aimed>600)
  for(const p of [upperViews.stalls,upperViews.cinema,upperViews.spools,upperViews.projectionist,
      screen(-8.8,-11.2),screen(8.8,-11.2),screen(0,-20),{...screen(0,-22.15),pitch:0}]){
    assert(!ground.hit(p.x,p.z,p.y)&&canRun(p),'Missing controls at '+[p.x,p.z])
    assert(!canRun({...p,pitch:-1.42}))
    assert(!canRun({...p,floor:'M1'}))
  }
  for(const p of [screen(0,-8),screen(3,-8.7),screen(8.12,-24.2),upperViews.orchestra,
      {...screen(1.9,-9.8),yaw:Math.PI},{...upperViews.cinema,pitch:1.39}]){
    assert(!ground.hit(p.x,p.z,p.y)&&!canRun(p),'Remote control through a wall at '+[p.x,p.z])
  }
  console.log('M2',n,'standing positions,',aimed,'clear centre lines,',available,'screen or machine actions')
}

{
  const {x,z,fronts:[front,back]}=hides.find(h=>h.id==='proof-table')
  const {save,p,game,gate,tick,events}=visit(fresh(lens(...front,x,z,1.19)))
  const target=(u,v,pitch)=>game.action({...lens(u,v,x,z,1.19),pitch})?.label
  assert.match(target(...front,0),/钻进/)
  assert.match(target(...back,-.32),/钻进/)
  assert.notEqual(target(23,-1.5,-.32),'翻看试拍样片')
  assert.notEqual(target(23,-1.5,1.39),'翻看试拍样片')
  assert.equal(target(...front,-.32),'翻看试拍样片')
  // Aiming underneath the bench must let the operator duck, not lift
  // the print again. Both hints are available from the same footprint.
  for(const point of [front,[upperViews.samples.x,upperViews.samples.z]]){
    for(const y of [0,.4,.612])assert.match(game.action(lens(...point,x,z,y)).label,/钻进/)
    assert.equal(game.action(lens(...point,x,z,1.19)).label,'翻看试拍样片')
  }
  const press=game.action(p)
  press.run()
  tick(.93)
  const lifted=gate.sample
  assert(lifted>2 && !game.action(p) && !game.canSave())
  assert.match(game.action(lens(...front,x,z,.4)).label,/钻进/)
  press.run()
  tick(0)
  tick(.4,0,false)
  assert.equal(gate.sample,lifted)
  assert.equal(events.filter(v=>v.sound==='cloth').length,1)
  assert(save.areas.mall.portrait && !save.flags.film)
  // The low gaze is debounced, but raising the camera still lets the
  // operator hide without waiting for the cradle to fold down.
  p.pitch=0
  game.action(p).run()
  assert(game.locked() && !game.canSave())
  game.leave()
  assert(!gate.sample && game.canSave() && !game.locked())
}

// A reload previously kept the portrait clue but discarded the moving
// carrier. One step towards L then woke the pursuer only on the reload.
for(const flags of [{power:1,film:1},{night:1,repair:1,film:1}]){
  for(const delay of [0,.81,1.4,2.52,3.519,3.52]){
    const a=visit(fresh(upperViews.samples,flags))
    assert(a.game.canSave())
    let slot=restore(a.save)
    a.game.action(a.p).run()
    a.tick(delay)
    const left=a.gate.sample
    a.tick(5,0,false)
    assert.equal(a.gate.sample,left)
    assert.equal(a.game.canSave(),delay>=3.52)
    if(a.game.canSave())slot=restore(a.save)
    const resumed=visit(slot)
    assert.equal(!!slot.areas.mall.portrait,delay>=3.52)
    function step(play){
      assert(!play.game.locked())
      ground.move(play.p,-.05,0)
      play.tick(.025,2)
      return play.game.state.phase
    }
    assert.equal(step(a),delay+.025>=3.52?'warning':'idle')
    assert.equal(step(resumed),delay>=3.52?'warning':'idle')
  }
}
console.log('M2 portrait: paused saves at 12 boundaries, prior slot and first step after release')

// The right edge of the proof reader is outside the original chase mark.
// A sprint may cross the whole activation boundary on its first step.
for(const dt of [1/60,.08])for(const x of [24.811,25.6,25.75]){
  const start=lens(x,-1.807,24.79,-3.271,1.075)
  assert(!ground.hit(start.x,start.z,0))
  const a=visit(fresh(start,{film:1}))
  const lift=a.game.action(a.p)
  assert.equal(lift.label,'翻看试拍样片')
  lift.run()
  a.tick(3.52)
  assert(a.game.canSave() && a.game.state.phase==='idle')
  for(const play of [a,visit(restore(a.save))]){
    ground.move(play.p,0,4.3*dt)
    assert(Math.abs(play.p.z-start.z-4.3*dt)<1e-6)
    play.tick(dt,4.3)
    assert.equal(play.game.state.phase,'warning','studio sprint from '+x)
    assert(!play.game.canSave())
    play.game.leave()
    assert.equal(play.save.areas.mall['chase.upper.2'],1)
  }
  const away=visit(fresh({...start,z:-.3},{film:1}))
  away.save.areas.mall.portrait=1
  away.tick(dt,4.3)
  assert.equal(away.game.state.phase,'idle','chase followed the clue away from the reader')
}
console.log('M2 proof reader: centre, off-axis and edge departures after lowering or loading')

for(const repeat of [false,true]){
  const marks=[.44,1.78,repeat?2.49:2.96,3.12,4.46]
  for(const time of [...marks.flatMap(t=>[t-.001,t]),duration-.001,duration]){
    const save=fresh(upperViews.cinema,repeat?{film:1}:{})
    const {p,game,gate,events,tick,messages}=visit(save)
    const action=game.action(p)
    action.run()
    action.run()
    // A single large seek must deliver all cues, once and in order.
    tick(time)
    const seen=marks.filter((t,i)=>time>=t && (i<4 || !repeat)).length
    assert.deepEqual(events.map(e=>e.sound),['switch','projector',
      ...['bell','bell','pickup','bell','westEcho'].slice(0,seen)])
    if(seen===5){
      assert.equal(events.at(-1).floor,'M1')
      assert.deepEqual(events.at(-1).at,westBell)
      assert.equal(gate.bells,3)
    }
    assert.equal(messages.length,+(time>=(repeat?3.12:4.46)))
    if(messages.length)assert.match(messages[0],repeat?/早动了半拍/:/楼下西门/)
    assert.equal(game.canSave(),time>=duration)
    assert.equal(!!save.areas.mall.projection,time>=duration)
    assert.equal(!!save.areas.mall.replay,repeat&&time>=duration)
    game.leave()
    assert(game.canSave() && gate.time<0 && !gate.dim && !gate.bells && !gate.speed)
    const next=visit(restore(save))
    const heard=repeat||time>=3.12
    assert.equal(!!next.save.flags.film,heard)
    assert.equal(next.game.action(next.p).label,heard?'重放第三声铃':'放映试片')
    next.tick(1.5)
    assert(!next.events.some(v=>v.sound==='westEcho') && !next.messages.length,'Late answer after leaving')
    next.tick(.03,1)
    assert.equal(next.game.state.phase,heard?'warning':'idle')
  }
}
console.log('M2 print controls, 24 interruption / save boundaries and single first-floor answer OK')

// Start in the open east door. Sprint all the way to the actual L seam
// before the leader. Save downstairs, then walk back upstairs. An earlier
// build suppressed all three pursuits on such a save until a full replay.
for(const step of [1/60,.08]){
  const {game,save,p,gate,tick}=visit(fresh(screen(8.8,-11.2)))
  game.action(p).run()
  const path=map.nav.route([p.x,p.z],[19.25,-6.99])
  assert(path)
  let metres=0
  for(const [x,z] of path.slice(1)){
    const gap=()=>Math.hypot(x-p.x,z-p.z)
    while(gap()>.00001){
      const d=gap(),move=Math.min(4.3*step,d)
      ground.move(p,(x-p.x)*move/d,(z-p.z)*move/d)
      assert(Math.abs(d-gap()-move)<1e-5 && !ground.hit(p.x,p.z,p.y))
      metres+=move
      tick(move/4.3,4.3)
    }
  }
  assert.equal(crossing(p,[p.x,p.y,-7.02]),'L')
  assert(gate.time>=3.12&&gate.time<duration && gate.bells===3)
  assert(!game.canSave())
  game.leave()
  const up={...p}
  save.pose=transfer({...p,z:-7.02},'M1')
  const saved=restore(save)
  assert(saved.flags.film && !saved.areas.mall.projection && !saved.areas.mall.replay)
  const below=transfer(up,'M1')
  assert.equal(crossing(saved.pose,[below.x,below.y,below.z]),'L')
  saved.pose=transfer(below,'M2')
  const returned=visit(saved,'L')
  returned.tick(step,2)
  assert.equal(returned.game.state.phase,'warning')
  let caught=false
  while(returned.frame.time<25 && returned.game.state.phase!=='idle'){
    if(returned.game.state.phase==='caught'){
      caught=true
      assert(returned.game.locked() && !returned.game.action(returned.p))
    }
    assert(!returned.game.canSave())
    returned.tick(step)
  }
  assert(caught && returned.game.canSave() && !returned.game.locked())
  assert(saved.flags.film && !saved.areas.mall['chase.upper.1'] && !saved.areas.mall.projection)
  assert(Math.hypot(returned.p.x-up.x,returned.p.z-up.z)<.0001)
  console.log('M2 L return',Math.round(step*1000),'ms,',metres.toFixed(2),'m in',
    (metres/4.3).toFixed(2),'s, capture and recovery after',returned.frame.time.toFixed(2),'s')
}

// Luring a pursuer already within arm's reach cannot erase contact.
// Recovery resets the operator, not a running projector. Do not save
// between the two or replay the missed sounds after recovery.
for(const step of [1/60,.08]){
  const {game,p,save,frame,tick,events,gate}=visit(fresh(upperViews.cinema,{film:1}))
  save.areas.mall.projection=1
  const {hunter}=game.state
  tick(step,1)
  while(frame.time<24 && (!hunter.visible || Math.hypot(p.x-hunter.x,p.z-hunter.z)>1.56))tick(step)
  assert(frame.time<24 && game.state.phase==='hunt')
  game.action(p).run()
  assert.equal(gate.take,'repeat')
  while(gate.time>=0 && gate.time<1 && game.state.phase!=='caught')tick(step)
  assert.equal(game.state.phase,'caught')
  while(game.state.phase==='caught' && frame.time<28)tick(step)
  assert(!game.locked() && !game.canSave() && gate.time>1 && gate.time<3.12)
  while(gate.time>=0 && frame.time<32)tick(step)
  assert(game.canSave() && save.flags.film && save.areas.mall.replay)
  for(const [kind,n] of [['caught',1],['projector',1],['pickup',1],['bell',3]])
    assert.equal(events.filter(e=>e.sound===kind).length,n)
}
console.log('M2 contact during replay, independent operator and machine clocks OK')
