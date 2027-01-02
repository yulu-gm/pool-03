// Run at repository root. The test driver moves a visitor over the published
// L0 collision set and gives the controller the same input as the host.
import assert from 'node:assert/strict'
import { modules } from './import.mjs'
import { office } from '../../whitebox/v7h/office.js'
import { yard } from '../../whitebox/v7h/pursuit.js'

const {
  measure,jointShape,structure,craft,createStory,navigation,porterRadius,Pursuit,
  evidenceText,hides,circuits,rooms,stations,heading,distance,eastRow
}=await modules(`
  export {evidenceText} from './src/v7/main/case'
  export * from './src/v7/shared/world'
  export * from './src/v7/shared/survey'
  export * from './src/v7/main/structure'
  export { craft } from './src/v7/main/craft'
  export * from './src/v7/main/story'
  export * from './src/v7/main/story/navigation'
  export * from './src/v7/main/story/pursuit'
  export * from './src/v7/main/story/stations'
  export * from './src/v7/main/story/blackout'
`)
const measured=measure(b=>{structure(b);craft(b)})
const shape=(s,values={})=>jointShape(s,measured.joints,values)
const blocks=(values={})=>measured.solids.map(b=>shape(b,values)).filter(Boolean)
const solids=blocks()
const walking=navigation(solids,.31,1.75), enemy=navigation(solids)
const point=([x,z])=>({x,z})
const visitor=(at,yaw=0)=>({x:at[0],y:0,z:at[1],yaw,pitch:0})
const aim=(p,q)=>{p.yaw=heading(p,q);p.pitch=Math.atan2(q.y-1.57,distance(p,q))}
const near=(x,y,tol=.00001)=>assert(Math.abs(x-y)<tol,x+' vs '+y)
const pilotStep=1/60
const tasks=Object.fromEntries(yard.L0.tasks.map(t=>[t.id,t]))
const trace=process.argv.includes('--trace')
const echo=(...args)=>{if(trace)console.log(...args)}
const controller=(p,flags={},extra={})=>{
  const events=[]
  const game=createStory({player:p,flags,solids,emit:e=>events.push(e),...extra})
  return {game,p,f:game.frame,events,flags}
}
for(const tape of [0,1]){
  const p=visitor([-14.785,.824])
  aim(p,stations.deskBell)
  const {game,events,f}=controller(p,{tape})
  game.step(.082,{use:true})
  assert(f.deskBell>1.55)
  game.step(1.39,{use:true})
  assert.deepEqual(events.map(e=>e.cue),['ring','impact'])
  assert(tape?events[1].x>p.x:events[1].x<p.x)
  assert.equal(f.stage,'quiet')
  game.step(.32,{})
  p.yaw=Math.PI;game.step(.17,{use:true})
  assert.equal(events.length,2)
}
console.log('PASS · one plunger stroke per press · directional reply before and after 17 · no remote lure')
function metres(path){
  return path.slice(1).reduce((n,p,i)=>n+distance(path[i],p),0)
}
function requireRoute(nav,a,b) {
  const path=nav.route(a,b)
  assert(path,'No path from '+JSON.stringify(a)+' to '+JSON.stringify(b))
  for(let j=1;j<path.length;j++)assert(nav.clear(path[j-1],path[j]),JSON.stringify(path))
  return path
}
function rings(){
  const lengths=[]
  assert.equal(circuits.length,4)
  for(const ids of circuits){
    const doors=ids.map((id,i)=>rooms[id].doors.find(q=>q.o===ids[(i+1)%ids.length]))
    let length=0
    for(let k=0;k<doors.length;k++){
      const a=doors[k], b=doors[(k+1)%doors.length]
      length+=metres(requireRoute(walking,a,b))
      requireRoute(enemy,b,a)
    }
    lengths.push(length.toFixed(1))
  }
  for(const run of office.runs){
    for(const [key,nav] of [['player',walking],['enemy',enemy]]){
      const pts=run[key].map(point)
      for(let i=1;i<pts.length;i++)assert(nav.clear(pts[i-1],pts[i]),run.name+' '+key+' leg '+i)
    }
  }
  assert(!enemy.visible({x:1,z:1.2},{x:1,z:-2.7}),'Cannot see through the linen wall')
  assert(enemy.visible({x:-12,z:1.2},{x:14,z:1.2}),'Hall axis lost')
  console.log('PASS · 4 circuits at radius .31 / '+porterRadius+' m · '+lengths.join(' / ')+' m · 3 V7H pursuit runs')
}
function checkBody(p,eye,values) {
  const head=p.y+(eye==null||eye>1?1.75:.80)
  for(const s of measured.solids){
    if(Math.abs(s.x-p.x)>s.w+s.d+1.6||Math.abs(s.z-p.z)>s.w+s.d+1.6)continue
    const b=shape(s,values)
    if(!b||b.y-b.h/2>head||b.y+b.h/2<p.y+.17)continue
    const x=p.x-b.x,z=p.z-b.z,c=Math.cos(b.yaw),sn=Math.sin(b.yaw)
    const d=Math.hypot(Math.max(0,Math.abs(x*c-z*sn)-b.w/2),Math.max(0,Math.abs(x*sn+z*c)-b.d/2))
    assert(d>=.30999,'Overlap '+b.id+' at '+JSON.stringify(p)+' '+JSON.stringify(values)+' d='+d)
  }
}
function hideTests() {
  let checkCount=0
  for(const h of hides)for(const a of h.fronts)for(const o of h.fronts){
    const p=visitor(a)
    p.yaw=heading(p,h)
    const {game,f,flags}=controller(p)
    const tick=use=>{
      game.step(pilotStep,{use})
      checkBody(p,f.eye,{[h.id]:f.locker});checkCount++
    }
    tick(false)
    assert.equal(f.action,h.id,JSON.stringify({a,h,p,prompt:f.prompt}))
    tick(true)
    for(let i=0;i<110;i++)tick(false)
    assert(f.hold&&f.hidden&&f.hide===h.id)
    near(distance(p,h),0)
    assert(h.kind==='desk'?f.eye<.8:p.y>.1)
    const restored=controller({...p},{...flags})
    assert(restored.f.hidden&&restored.f.hold&&restored.f.hide===h.id)
    p.yaw=heading(p,point(o))
    tick(true)
    for(let i=0;i<100;i++)tick(false)
    assert(!f.hold&&!f.hidden&&!f.hide)
    near(distance(p,point(o)),0)
  }
  console.log('PASS · 4 shelters · 6 entrances · both exits at both desks · '+checkCount+' moving door and tabletop clearance samples')
}
function witnessTests() {
  let entries=0
  for(const h of hides)for(const a of h.fronts) {
    const entry=point(a)
    // Pick actual walkable, seen and occluded approaches in the built level.
    // Do not make a wall porous or turn the pursuer's senses off in a test.
    let seen=null, unseen=null
    for(const d of [5.2,6.5,8,10,12,16]){
      for(let i=0;i<32;i++){
        const probe={x:entry.x+d*Math.sin(i*Math.PI/16),z:entry.z+d*Math.cos(i*Math.PI/16)}
        if(!enemy.clear(probe,probe))continue
        const sight=enemy.visible(probe,entry,2.12,1.55)
        if(sight&&!seen){
          const route=enemy.route(probe,entry)
          if(route&&metres(route)<9)seen=probe
        }
        if(!sight&&!unseen){
          const route=enemy.route(probe,entry)
          if(route&&metres(route)>7&&metres(route)<16)unseen=probe
        }
        if(seen&&unseen)break
      }
      if(seen&&unseen)break
    }
    assert(seen&&unseen,'No valid sightline pair for '+h.id+' '+a)
    for(const known of [true,false]){
      const q=known?seen:unseen,p=visitor(a)
      p.yaw=heading(p,h)
      const {game,f}=controller(p,{l0Chase:1})
      Object.assign(f.porter,q,{yaw:heading(q,p)})
      game.step(.05,{use:true})
      game.step(1.65)
      assert(f.hidden&&f.hold)
      let closest=Infinity
      for(let i=0;i<460&&f.stage==='chase';i++){
        game.step(pilotStep)
        closest=Math.min(closest,distance(entry,f.porter))
      }
      echo(h.id,entry,known?'seen':'occluded',q,'closest',closest,'outcome',f.stage)
      if(known){
        assert.equal(f.stage,'caught',h.id+' seen on entry')
        assert.match(f.caption,/搜/)
      }else{
        assert.equal(f.stage,'chase',h.id+' unwitnessed')
        assert(f.hold&&f.hidden)
        assert(closest<1.8,'pursuer did not check the last known position')
        game.step(.04,{use:true})
        game.step(1.46)
        assert(!f.hidden&&!f.hold&&f.stage==='chase')
      }
      entries++
    }
  }
  console.log('PASS · '+entries+' witnessed / unwitnessed entries with actual occluders and physical search')
}
// Being first seen emerging from the far end of a desk is evidence of the
// visitor's CURRENT position. It is not evidence of their original ingress.
function departureTests(){
  let checked=0
  for(const [k,h] of hides.entries())for(const [side] of h.fronts.entries())for(const out of h.fronts){
    const aim=point(out)
    const p=visitor([h.x,h.z],heading(h,aim))
    const {game,f}=controller(p,{l0Chase:1,l0Hide:k+1,l0Side:side})
    assert(f.hidden&&f.hold)
    // Choose a standing, unobstructed observer looking at the exit.
    let observer
    for(const d of [5.2,7.6,4.2,3.3]){
      for(let i=0;i<40;i++){
        const q={x:aim.x+d*Math.sin(i*Math.PI/20),z:aim.z+d*Math.cos(i*Math.PI/20)}
        if(enemy.clear(q,q)&&enemy.visible(q,aim,2.12,h.kind==='locker'?1.56:.77)){observer=q;break}
      }
      if(observer)break
    }
    assert(observer,h.id+' visible departure')
    Object.assign(f.porter,observer,{yaw:heading(observer,aim)})
    let spotted=false
    for(let i=0;i<86;i++){
      game.step(pilotStep,{use:i===1})
      const {witnessed,lastContact}=game.save().active.hunter
      assert(!witnessed&&!f.caption.includes('躲进'),h.id+' was only seen on exit from '+out)
      if(!f.hidden&&lastContact!==null)spotted=true
    }
    assert(spotted&&f.stage==='chase'&&!f.hidden&&!f.hold,h.id+' must still be chased when exposed')
    near(distance(p,aim),0)
    checked++
  }
  console.log('PASS · '+checked+' departures seen at the exit without disclosing an earlier hidden entrance')
}
function blackoutTest(){
  const p=visitor([5.34,1.2],-Math.PI/2)
  const {game,f,events,flags}=controller(p)
  game.step(pilotStep,{moving:true})
  assert.equal(f.stage,'blackout')
  game.step(3.4)
  assert(f.hold&&!f.porter.visible&&f.lamps[0]>.9&&f.lamps[5]<.01)
  game.step(2.34)
  assert(!f.porter.visible&&Math.max(...f.lamps)<.01)
  game.step(1.5)
  assert(f.porter.visible&&f.changed>.98&&Math.min(...f.lamps)>.5)
  game.step(1.69)
  assert(distance(p,f.porter)<2.15)
  game.step(.5)
  assert(f.daze>.7)
  game.step(1.33)
  assert.equal(f.stage,'window')
  assert(!f.porter.visible&&f.gap===1&&!f.hold)
  assert.deepEqual(events.filter(e=>e.cue==='trip').map(e=>e.x),[...eastRow].reverse())
  assert(events.find(e=>e.cue==='foot').x>events.findLast(e=>e.cue==='foot').x)
  game.step(8.02)
  assert.equal(f.stage,'chase')
  assert(!f.gap&&flags.shadow===3&&!f.power)
  game.step(.04,{use:true})
  assert.equal(f.stage,'window')
  assert.equal(flags.shadow,1)
  console.log('PASS · blackout order · footsteps and relight · near appearance · daze · 8 s timeout · re-entry')
}
for(const power of [0,1]){
  const p=visitor([14,-3.76])
  const {game,f,flags}=controller(p,{shadow:1,power,l0C:power,l0Seen:1})
  p.z=-4.19
  game.step(.16)
  assert(flags.night)
  for(const line of [f.caption,evidenceText('night',flags)]){
    assert.equal(line.includes('回程拨 041'),!power)
    assert.equal(line.includes('西门走 J 通道'),!!power)
  }
  flags.power=1
  const note=evidenceText('night',flags)
  assert(note.includes('西门走 J 通道')&&!note.includes('回程拨 041')&&note.includes('推车进梯'))
}
console.log('PASS · changing supply and the dispatch return route in the journal')
for(const clue of ['copy','wait'])for(const key of [0,1])for(const fuse of [0,1]){
  if(key&&!fuse)continue
  const p=visitor([14,-3.76])
  const {game,f,flags}=controller(p,{shadow:1,l0Fuse:fuse,l0Key:key,l0Seen:1,l0Chase:fuse},{clue})
  p.z=-4.19
  game.step(.16)
  assert(flags.night&&!flags.l0Chase&&f.stage==='quiet')
  const back=controller(visitor([-12.30,1.2]),{...flags})
  Object.assign(p,visitor([7.2,-6.9]))
  aim(p,stations.escape)
  game.step(.6,{use:true})
  assert.equal(f.escape,1)
  p.x=5.67
  game.step(.04)
  assert.equal(f.stage,'quiet')
  p.x=5.61
  game.step(.10)
  const saved=controller({...p},{...flags},{saved:game.save()})
  for(const state of [f,back.f,saved.f]){
    assert.equal(state.stage,fuse?'chase':'quiet')
    assert.equal(state.key,!!key)
    if(fuse){
      assert(state.porter.visible&&state.objective.includes(key?'C 梯':clue==='copy'?'托盘':'取号盒'))
    }
  }
  assert.equal(controller(visitor([-12.30,1.2]),{...flags,l0Chase:0,l0C:1}).f.stage,'escaped')
}
console.log('PASS · dispatch refuge until panic bar or redial · both clues · preserve key, watched wall and chase on load')
for(const x of [-29.11,-23.287,-18.35]){
  for(const power of [0,1]){
    const q=controller(visitor([x,-9.6]),{power,l0C:power})
    assert(q.f.objective.includes('复印间照明'))
    assert(controller({...q.p},{...q.flags},{saved:q.game.save()}).f.objective.includes('双控'))
    q.flags.copy=1
    assert(!q.game.step(.05).objective.includes('复印间照明'))
  }
}
function doors(){
  const p=visitor([14,-3.42],Math.PI)
  let seen=true
  const {f,game,events,flags}=controller(p,{shadow:1},{visible:()=>seen})
  game.step(.1)
  assert(f.gap)
  const mid=controller({...p,z:-3.71},{...flags})
  assert(mid.f.gap&&mid.f.stage==='window','Reload must not close a wall through the visitor')
  p.z=-4.15
  game.step(.1)
  assert(f.gap&&flags.night&&flags.shadow===2)
  const mirrored=controller({...p},{...flags},{visible:()=>seen})
  assert(mirrored.f.gap&&mirrored.flags.l0Seal,'A watched opening closed during save/load')
  mirrored.p.z=-3.75
  mirrored.game.step(.1)
  assert(mirrored.p.z<=-4.035&&mirrored.f.gap)
  p.z=-3.8
  game.step(.1)
  assert(p.z<=-3.97&&f.gap)
  seen=false
  game.step(pilotStep)
  mirrored.game.step(pilotStep)
  assert(!f.gap&&!flags.l0Seal&&!mirrored.f.gap&&!mirrored.flags.l0Seal)
  assert.equal(mirrored.events.filter(e=>e.cue==='seal').length,1)
  Object.assign(p,visitor([13.95,-7.85]))
  checkBody(p,null,{dispatch:1})
  aim(p,stations.dispatch)
  game.step(.7,{use:true})
  game.step(.1)
  assert.equal(events.filter(e=>e.cue==='dispatch').length,1)
  Object.assign(p,visitor([7.2,-6.9]))
  checkBody(p,null,{dispatch:1})
  aim(p,stations.escape)
  game.step(.6,{use:true})
  assert.equal(f.escape,1)
  p.x=5.45
  game.step(.04)
  const sill=controller({...p},{...flags})
  assert.equal(sill.f.escape,1)
  sill.p.x=5.74
  sill.game.step(.04)
  assert(sill.p.x<=5.65,'Backtracking through an open panic bar')
  p.x=4.16
  game.step(.7)
  assert.equal(f.escape,0)
  p.x=4.8; p.yaw=-Math.PI/2
  game.step(.1)
  assert.notEqual(f.action,'escape')
  for(const [where,control] of [[[ -17.88,-6.38],'copySwitch'],[[-20.12,-6.88],'wetSwitch']]){
    const c=controller(visitor(where))
    checkBody(c.p,null,{})
    aim(c.p,stations[control])
    c.game.step(.1)
    assert.equal(c.f.action,'cabinet',control)
    c.game.step(2,{use:true})
    assert.equal(c.flags.copy,1)
    assert.equal(c.f.archive,1)
  }
  for(const paper of [0,1]) {
    const c=controller({...visitor([-4.66,17.04]),y:2.12},{paper})
    c.game.step(.1)
    assert.equal(!!c.flags.fold,!paper)
    assert.equal(c.p.x,paper?-4.66:0)
  }
  const c=controller(visitor([29.5,1.20]))
  aim(c.p,stations.exit)
  c.game.step(.2,{use:true})
  assert.equal(c.f.c,0)
  assert(!c.flags.l0C&&c.flags.l0Armed)
  assert(!c.f.d&&!c.f.e)
  console.log('PASS · off-screen seal when backing through · dispatch · one-way panic bar · both archive switches · E fold · locked C/D')
}
// A fast visitor can grab the lever just before the fifth wall closes.
// Starting pursuit must neither reset a valid action nor commit a stale one.
for(const hz of [30,60,120])for(const cancel of ['none','release','turn']){
  const c=controller(visitor([11.6,10.78]),{l0Seen:1,shadow:1,l0Window:1.2})
  aim(c.p,stations.fuse)
  c.game.step(1/30)
  for(let n=0;n<Math.ceil(1.35*hz);n++){
    if(cancel==='turn'&&n===Math.floor(1.14*hz))c.p.yaw+=Math.PI
    c.game.step(1/hz,{use:cancel!=='release'||n<Math.floor(1.14*hz)})
    if(cancel==='none'&&n+1<Math.ceil(1.35*hz))near(c.f.progress,(n+1)/(1.35*hz))
  }
  assert.equal(c.f.stage,'chase')
  assert.equal(c.flags.shadow,3)
  assert.equal(!!c.flags.l0Fuse,cancel==='none')
  assert.equal(c.events.filter(e=>e.cue==='search').length,1)
  assert.equal(c.events.filter(e=>e.cue==='fuse').length,+(cancel==='none'))
  assert(!c.f.progress)
}
console.log('PASS · 30 / 60 / 120 Hz closing wall · hold through chase, release, look away')
function interruption(){
  const c=controller(visitor(tasks.fuse.p),{l0Chase:1,copy:1})
  aim(c.p,stations.fuse)
  c.game.step(.75,{use:true})
  assert(c.f.progress>.4&&c.f.progress<.7)
  c.game.step(0,{use:true})
  assert(!c.flags.l0Fuse&&!c.flags.power)
  c.p.yaw+=Math.PI
  c.game.step(.15,{use:true})
  assert(!c.flags.l0Fuse&&!c.f.action&&!c.f.progress)
  aim(c.p,stations.fuse)
  c.game.step(1.48,{use:true})
  assert(c.flags.l0Fuse&&!c.flags.power)
  const saved=JSON.parse(JSON.stringify(c.game.save()))
  const copy=controller(visitor(tasks.wait.p),{copy:1},{saved})
  aim(copy.p,stations.wait)
  copy.game.step(2,{use:true})
  assert(copy.flags.l0Checked&&!copy.flags.l0Key&&copy.flags.copy)
  const reloaded=controller(visitor(tasks.copy.p),JSON.parse(JSON.stringify(copy.flags)))
  aim(reloaded.p,stations.copy)
  reloaded.game.step(1.8,{use:true})
  assert(reloaded.flags.l0Key&&reloaded.flags.l0Checked&&reloaded.flags.copy)
  reloaded.game.step(.34,{bell:true})
  const remain=reloaded.f.bell
  reloaded.game.step(.01)
  reloaded.game.step(.01,{bell:true})
  assert(reloaded.f.bell<remain&&reloaded.events.filter(e=>e.cue==='bell').length===1)
  const passage=controller(visitor(tasks.exit.p),{...reloaded.flags})
  aim(passage.p,stations.exit)
  passage.game.step(2.5,{use:true})
  assert(passage.f.c===1&&!passage.flags.power&&passage.flags.l0C)
  const done=controller(visitor(tasks.exit.p),{},{saved:passage.game.save()})
  assert(done.f.stage==='escaped'&&done.f.c===1&&!done.f.d&&!done.f.e)
  console.log('PASS · interruption · pause · wrong tray · bell cooldown · save / restore · unlocked C without D or E')
}
function trial(clue,delay=0,alarm=true,wrong=false) {
  const p=visitor(yard.L0.start)
  const {game,f,flags}=controller(p,{l0Chase:1},{clue})
  let elapsed=0,peak=0
  const active=()=>f.stage==='chase'
  function tick(input={},dt=pilotStep) {
    const prev={...f.porter}
    game.step(dt,input)
    const d=distance(prev,f.porter)
    assert(d<=3.49*dt+.00001,'agent jumped')
    if(d>.00001)assert(enemy.clear(prev,f.porter),'agent hit wall '+JSON.stringify(f.porter))
    const rotation=f.porter.yaw-prev.yaw
    assert(Math.abs(Math.atan2(Math.sin(rotation),Math.cos(rotation)))<=5.61*dt+.0001)
    elapsed+=dt
    peak=Math.max(peak,f.pressure)
  }
  function pause(t){
    while(active()&&t>1e-8){tick({},Math.min(t,pilotStep));t-=pilotStep}
  }
  function use(id){
    const job=tasks[id]
    if(!active())return
    const route=requireRoute(walking,{...p},point(job.p))
    echo('path to',id,route.map(q=>[q.x.toFixed(1),q.z.toFixed(1)]))
    for(const end of route.slice(1)){
      p.yaw=heading(p,end)
      let d
      while(active()&&(d=distance(p,end))>.000001){
        const k=Math.min(1,4.3*pilotStep/d)
        p.x+=(end.x-p.x)*k; p.z+=(end.z-p.z)*k
        tick({moving:true,sprint:true})
      }
      if(!active())return
    }
    aim(p,stations[id])
    tick()
    assert.equal(f.action,id,id+' '+JSON.stringify({p,prompt:f.prompt,stage:f.stage}))
    for(let i=0;i<Math.ceil(job.secs*60)+1&&active();i++)tick({use:true})
    tick()
    echo('completed',id,elapsed.toFixed(2),f.stage,'hunter',f.porter.x.toFixed(2),f.porter.z.toFixed(2),f.caption)
  }
  use('fuse')
  assert(flags.l0Fuse&&!flags.power,'The panel must not power B1')
  pause(delay)
  if(alarm){
    tick({bell:true})
    assert(f.bell>12.9&&f.signal>7.9)
    pause(delay)
  }
  use(wrong?(clue==='copy'?'wait':'copy'):clue)
  if(!wrong&&active()) {
    assert(f.key)
    pause(delay)
    use('exit')
  }
  console.log(clue,alarm?'lure':'direct',delay,wrong?'empty':'',f.stage,elapsed.toFixed(2)+'s','peak',peak.toFixed(2))
  return {game,f,flags,p,peak}
}
function missions() {
  for(const clue of ['copy','wait']){
    for(const delay of [.25,.7,1,1.5,2]){
      const {f,flags,peak}=trial(clue,delay)
      assert.equal(f.stage,'escaped')
      assert(flags.l0C&&flags.l0Key&&peak>.01)
    }
    const direct=trial(clue,0,false)
    assert.equal(direct.f.stage,'caught')
    direct.game.step(.82)
    direct.game.step(.02,{use:true})
    assert.equal(direct.f.stage,'chase')
    assert(!direct.f.key&&!direct.flags.l0Fuse)
    const other=trial(clue,0,true,true)
    assert(!other.flags.l0Key&&!other.flags.l0C)
  }
}
rings()
hideTests()
witnessTests()
departureTests()
blackoutTest()
doors()
interruption()
missions()

// A police bell is useful only while the distraction persists. Loading at an
// arbitrary frame must retain the same turn, search target and footfall phase.
for(const clue of ['copy','wait']){
  const p=visitor([10.56,6]),flags={l0Chase:1,l0Fuse:1}
  const a=controller(p,flags,{clue})
  for(let i=0;i<158;i++)a.game.step(pilotStep,{moving:i%2===1})
  for(const seconds of [.0,.38,4.1]){
    a.game.step(pilotStep,{bell:!seconds})
    a.game.step(seconds,{})
    const stash=JSON.parse(JSON.stringify(a.game.save()))
    const b=controller({...p},{},{saved:stash})
    for(let i=0;i<40;i++){
      near(b.f.bell,a.f.bell);near(b.f.signal,a.f.signal)
      near(distance(a.f.porter,b.f.porter),0);near(a.f.porter.yaw,b.f.porter.yaw)
      near(a.f.porter.stride,b.f.porter.stride)
      b.game.step(pilotStep);a.game.step(pilotStep)
    }
    // Corrupt or pre-rebuild nodes cannot be used to cross a partition.
    stash.active.hunter.body.x=2200
    const c=controller({...p},{},{saved:stash})
    assert(enemy.clear(c.f.porter,c.f.porter))
  }
}
console.log('PASS · two key routes · continuous pursuit and bell through JSON saves · stale paths rejected')
