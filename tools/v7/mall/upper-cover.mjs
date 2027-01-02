import assert from 'node:assert/strict'
import {Joinery} from '../../../src/galleria/kit.ts'
import {upperGeometry} from '../../../src/v7/mall/upper/geometry.ts'
import {upperSite} from '../../../src/v7/mall/upper/solids.ts'
import {upperGame} from '../../../src/v7/mall/upper/game.ts'
import {lens,upperViews} from '../../../src/v7/mall/upper/views.ts'
import {rooms,roomAt,chases,hides} from '../../../src/v7/mall/upper/plan.ts'
import {staticSurvey} from '../../../src/v7/mall/solids.ts'
import {WALKER} from '../../../src/v7/shared/space.ts'
import {crossing,transfer} from '../../../src/v7/shared/seams.ts'
import {fresh,deserialize} from '../../../src/v7/shared/save.ts'
import {at,dist} from '../../../src/v7/mall/gameplay/state.ts'
import {facing} from '../../../src/v7/mall/gameplay/steer.ts'

// Exercise the real chase clock, navigation, dynamic doors and collision
// cylinders. Only the contact tests seed an actor on an opposing aisle.
const data=staticSurvey()
for(const _ of upperGeometry(new Joinery(()=>{}),data.survey)){}
const map=upperSite(data),{ground,height,nav}=map
const roomOf=p=>roomAt(...p)?.id
const stats={activeFrames:0,hidden:0,seen:0,crawls:0,corners:0,decoys:0}
function session(start,look,dt=1/60){
  map.set(0)
  const save=fresh(lens(...start,...look,1.586,height(...start)),{film:1})
  const p=save.pose, events=[]
  const f={pose:p,eye:WALKER.eye,dt,speed:0,active:true,time:0,clay:false,flash:0}
  const game=upperGame({save,emit:v=>events.push({...v,time:f.time}),message:v=>events.push({message:v,time:f.time})},map,map.set)
  const s=game.state,h=s.hunter
  function tick(speed=0){
    const was=h.visible, before=at(h)
    f.eye=WALKER.eye
    f.time+=dt
    f.speed=speed
    game.update(f)
    if(s.phase!=='idle'||s.cover)assert(!game.canSave())
    const hit=ground.hit(...at(p),p.y,f.eye<.93?.8:WALKER.height)
    assert(!hit,'operator clipped '+hit?.id+' at '+at(p))
    if(!h.visible)return
    stats.activeFrames++
    const y=height(h.x,h.z)
    assert.equal(ground.floor(h.x,h.z,y),y)
    const collision=ground.hit(h.x,h.z,y,2.1,.316)
    assert(!collision,'hunter clipped '+collision?.id+' at '+at(h))
    if(was)assert(dist(at(h),before)<3.601*dt,'hunter jumped')
  }
  function until(predicate,limit=45){
    const end=f.time+limit
    while(!predicate()&&f.time<end)tick()
    assert(predicate(),'timeout at '+f.time+' phase '+s.phase+' player '+at(p)+' hunter '+at(h))
  }
  function place(spot,i=0) {
    assert(game.startChase(i))
    until(()=>h.visible)
    assert(nav.clear(spot,spot),'blocked setup '+spot+' '+ground.hit(...spot,height(...spot),2.10,.32)?.id)
    h.x=spot[0];h.z=spot[1];h.yaw=facing(at(h),at(p))
  }
  return {game,save,s,h,p,f,tick,until,place,events}
}

// Unseen entries must remain safe through a real search. An observed
// entry requires a return to the correct opening before discovery.
for(const hide of hides)for(const [index,front] of hide.fronts.entries()){
  const cabinet=hide.kind==='locker'
  const trial=hide.id==='kitchen-prep'?0:2
  for(const distance of [0,2.2,2.8,3.5,4,4.7,5.1,6]){
    const {s,p,h,f,game,save,events,tick,until}=session(front,[hide.x,hide.z],1/30)
    assert(game.startChase(trial))
    if(distance)until(()=>h.visible && s.phase!=='warning' && dist(at(h),front)<distance && nav.visible(at(h),front),21)
    const enter=game.action(p)
    assert.match(enter?.label??'',cabinet?/躲进/:/钻进/)
    enter.run()
    const sound=cabinet?'locker':'cloth'
    let cursor=events.length,inspection=0
    let seen=false,inside=false,caught=false
    const end=f.time+26
    while(f.time<end && s.phase!=='idle'){
      tick()
      seen||=s.witnessed
      inside||=s.hidden
      while(cursor<events.length){
        const event=events[cursor++]
        if(event.sound!==sound || event.gain!==undefined)continue
        // The cue must come from the chosen approach, after the actor
        // has reached it. The cabinet latch itself has a separate gain.
        assert(distance>0 && s.hidden && dist(at(h),front)<.55)
        assert.deepEqual([event.at[0],event.at[2]],front)
        assert(nav.clear(at(h),front))
        inspection=f.time
      }
      if(s.phase==='caught')caught=true
    }
    assert.equal(s.phase,'idle')
    assert.equal(seen,distance>0)
    assert.equal(caught,distance>0)
    if(distance){
      stats.seen++
      assert(!save.areas.mall['chase.upper.'+trial])
      assert(!s.cover && !s.hidden && !s.witnessed)
      assert(dist(at(p),front)<1e-5 && game.canSave())
      if(distance===6) {
        assert(inside && inspection>0)
        const capture=events.find(v=>v.sound==='caught')
        assert(capture && capture.time-inspection>.43)
        assert(events.some(v=>v.message?.includes('看见')))
      }
    } else {
      stats.hidden++
      assert(s.hidden && !s.witnessed && game.locked() && s.angle===0)
      assert(save.areas.mall['chase.upper.'+trial]===1)
      assert(!events.some(v=>v.sound==='caught'))
      const exit=game.action(p)
      assert.match(exit?.label??'',cabinet?/出柜/:/另一侧/)
      exit.run()
      until(()=>!game.locked(),2.1)
      assert(dist(at(p),hide.fronts.at(-1-index))<1e-5)
      assert(!s.hidden && !s.cover && game.canSave())
    }
  }
  if(cabinet) {
    const {s,p,game,until}=session(front,[hide.x,hide.z])
    // Look and sweep at the pane of the leaf, off the 12 mm centre seam.
    const gaze=[hide.x,hide.z+.2],lip=[(hide.x+front[0])*.5,hide.z]
    const barrier=()=>{
      assert(!ground.sight(gaze,front,1.58,true))
      assert.equal(ground.hit(...lip)?.id,hide.id+':leaf')
    }
    barrier()
    game.action(p).run()
    until(()=>s.angle===1,1)
    assert(ground.sight(gaze,front,1.58,true))
    assert(!ground.hit(...lip))
    until(()=>s.hidden&&s.angle===0,2)
    barrier()
  } else for(const dt of [1/60,.08]){
    // Leave while the pursuer is still checking the original approach.
    // The block under the far apron must not stand the operator up early.
    const {s,h,p,game,until}=session(front,[hide.x,hide.z],dt)
    assert(game.startChase(trial))
    game.action(p).run()
    until(()=>s.hidden && h.visible && dist(front,at(h))<.80,16)
    assert(!s.witnessed && !game.canSave())
    const exit=game.action(p)
    assert.match(exit?.label??'',/另一侧/)
    exit.run()
    until(()=>!game.locked(),1.4)
    assert(h.visible && !s.cover && !s.witnessed)
    assert(dist(at(p),hide.fronts.at(-1-index))<1e-5)
    stats.crawls++
  }
}
assert.equal(stats.hidden,6)
assert.equal(stats.seen,42)
assert.equal(stats.crawls,8)
console.log('Six fronts: unseen shelter, observed entry at seven ranges, door sweep, exit and recovery')

// Off-axis entry keeps the operator on the alignment path longer. At
// these two approaches the rotating leaf used to overtake the runner's
// stride, even though the previous door pose had been clear.
let swings=0
for(const dt of [1/60,.08])for(const [id,start,foot,range] of [
  ['film-coat',[19.25,-6.92],[10.764,-4.919],2.29],
  ['reel-locker',[23.95,-2.02],[15.649,-22.370],2.48]
]){
  const site=hides.find(v=>v.id===id)
  const {game,save,p,s,h,f,events,tick,until}=session(start,at(site),dt)
  save.areas.mall.portrait=1
  game.entered(id==='film-coat'?'L':'K')
  for(const q of nav.route(start,foot).slice(1)){
    while(dist(at(p),q)>.0001){
      const before=at(p),k=Math.min(1,4.28*dt/dist(before,q))
      ground.move(p,(q[0]-p.x)*k,(q[1]-p.z)*k)
      assert(dist(before,at(p))>0 && f.time<12)
      tick(dist(before,at(p))/dt)
    }
  }
  until(()=>h.visible && s.phase==='hunt' && dist(at(h),foot)<range,20)
  p.yaw=facing(at(site),at(p))
  game.action(p).run()
  assert.equal(s.cabinet,id)
  const end=f.time+7
  let moving=false
  while(s.phase!=='caught' && f.time<end){
    tick()
    if(s.angle>0){
      moving=true
      for(const b of ground.moving)if(b.id===id+':leaf'){
        const gap=Math.hypot(Math.max(0,b.x0-h.x,h.x-b.x1),Math.max(0,b.z0-h.z,h.z-b.z1))
        assert(gap>.646,'Running sleeve in '+id+' at '+f.time)
      }
    }
    // Trying to open the door against the inspector must not pin the
    // pursuer outside the cabinet or reset the discovery clock.
    game.action(p)?.run()
  }
  assert(moving && s.phase==='caught' && s.witnessed)
  assert(events.some(e=>e.message?.includes('柜门被挡住')))
  swings++
}
// With the runner already shoulder-to-shoulder with the leaf, the
// handle is blocked. An attempted entry must not lock either actor.
for(const dt of [1/60,.08]){
  const site=hides.find(v=>v.id==='reel-locker'),front=site.fronts[0]
  const {game,p,h,s,events,until}=session(front,at(site),dt)
  assert(game.startChase(2))
  until(()=>s.phase==='hunt' && dist(at(h),front)<1.01,16)
  game.action(p).run()
  assert(!game.locked() && !s.cabinet && !s.angle)
  assert(events.at(-1).message?.includes('柜门被挡住'))
  until(()=>s.phase==='caught',2)
}
console.log('M2 locker sweeps:',swings,'off-axis runs, two obstructed entries and witnessed capture')

// Inside an otherwise valid capture distance, sight across velvet is
// possible. Contact only becomes valid after walking around the post.
for(const block of data.blocks.filter(b=>b.id==='queue:velvet')){
  const c=(block.x0+block.x1)/2
  for(const side of [-1,1]){
    const a=[c-side*.37,-1],b=[c+side*.37,-1]
    assert(nav.visible(a,b) && !nav.clear(a,b))
    assert(ground.sight(a,b,.52,true) && ground.sight(a,b,1.35,true))
    assert(!ground.sight(a,b,.92,true))
    const {s,h,place,until}=session(a,b)
    place(b)
    until(()=>s.phase!=='warning',1)
    assert.equal(s.phase,'hunt')
    until(()=>s.phase==='caught',4)
    assert(h.distance>2.5 && ground.sight(at(h),a,.92,true))
    stats.corners++
  }
}
assert.equal(stats.corners,8)

// A pitched eye line must pass the lower rail on its way down but
// intersect the taller return. Neither constant-height ray does both.
const landing=[7.22,-9.90], under=[8.37,-13.20], beyond=[8.37,-14.20]
assert(height(...landing)>1.6 && height(...under)===0)
for(const q of [under,beyond]){
  assert(!ground.sight(landing,q,1.58))
  assert(ground.sight(landing,q,1.58+height(...landing)))
  assert.equal(nav.visible(landing,q),q===beyond)
  assert.equal(nav.visible(q,landing),q===beyond)
}
const desk=[-2.30,-2.895],behind=[-2.30,-4.997]
const counter=data.blocks.find(b=>b.id==='ticket-counter')
assert(counter)
assert(nav.visible(behind,desk) && !ground.sight(behind,desk,1.58,true))
for(const [a,b,visible,min] of [
  [desk,behind,true,7.8],[landing,under,false,8],[landing,beyond,true,8]
]){
  const {s,h,place,until}=session(a,b)
  place(b)
  until(()=>s.phase!=='warning',1)
  assert.equal(s.phase,visible?'hunt':'search')
  // The 696 mm space between the counter and the stanchion admits
  // the 632 mm actor. Check the actual detour past an end, not a
  // longer path around the queue that depends on the raster origin.
  let around=false
  until(()=>{
    if(h.z>counter.z0 && h.z<counter.z1 &&
       (h.x<=counter.x0-.316 || h.x>=counter.x1+.316))around=true
    return s.phase==='caught'
  },9)
  if(a===desk)assert(around,'Contact through the counter')
  assert(h.distance>min,'cut through an obstacle')
}

// Grazing the upholstered corner of A16 with a 55 mm path sample and
// rechecking the same edge in shorter strides used to strand the actor.
for(const dt of [1/60,1/50,1/30,.08]){
  const a=[0,-17.5],b=[7.2,-17.5]
  const {s,h,place,until}=session(a,b,dt)
  assert(nav.visible(a,b) && !nav.clear(a,b))
  assert(!ground.sight(a,b,.91+height(...a),true))
  place(b)
  until(()=>s.phase==='caught',6)
  assert(h.distance>dist(a,b))
}
console.log('Contact checks: both sides of four ropes, ticket glass, rake guard and seat detours at 60/50/30 Hz and 80 ms')

// At the screen, two perpendicular faces are each 313 mm away. At the
// snack counter a curved end squeezes the player against the east wall.
// Both fit the player but fail the 320 mm route clearance. Walk there
// under pursuit from the normal starting point, no actor placement.
for(const dt of [1/60,.08])for(const [start,corner] of [
  [[-7.151,-23.156],[-7.071,-23.236]], // side return and stage
  [[-5.2845,-22.105],[-5.3645,-22.185]], // speaker and stage
  [[8.53,-4.07],[8.56,-3.65]],
  [[8.53,-2.12],[8.56,-2.55]]
]){
  const {game,s,h,p,tick,until,save}=session(start,corner,dt)
  assert(nav.clear(start,start) && !nav.clear(corner,corner))
  if(roomOf(start)==='boxOffice')assert(game.startChase(0))
  const n=Math.ceil(dist(start,corner)/(4.3*dt))
  for(let i=0;i<n;i++){
    ground.move(p,(corner[0]-start[0])/n,(corner[1]-start[1])/n)
    tick(dist(start,corner)/(n*dt))
  }
  assert(dist(at(p),corner)<1e-5 && s.phase==='warning')
  until(()=>s.phase==='caught',20)
  assert(dist(at(h),corner)<.76 && ground.sight(at(h),corner,.91,true,.91,.515))
  until(()=>s.phase==='idle',2)
  assert(game.canSave() && !save.areas.mall['chase.upper.0'])
}
console.log('Curtain, speaker and both counter corners: approach, contact and recovery at two tick rates')

// The visible chase reaches the side aisle. Replaying the other print
// redirects the actor up the steps, then requires an actual search turn.
for(const dt of [1/60,.08]){
  const {game,save,p,s,h,f,tick,until}=session([0,-20],[0,-23.8],dt)
  save.areas.mall.projection=1
  game.entered('K')
  tick(.85)
  until(()=>h.visible && dist(at(h),at(p))<8 && roomOf(at(h))==='film',21)
  const rerun=game.action(p)
  assert.match(rerun?.label??'',/重放/)
  rerun.run()
  tick()
  assert.equal(s.phase,'lured')
  const target=[game.gate.lens,-9.94]
  until(()=>dist(at(h),target)<.04,6.4)
  assert(s.phase==='lured' && height(...at(h))>1.6)
  until(()=>s.phase!=='lured',4)
  assert.equal(s.phase,'search')
  const walked=h.distance
  until(()=>h.distance>walked+.80,2)
  assert(save.areas.mall.replay)
  until(()=>s.phase==='idle',25)
  assert(game.canSave() && !h.visible && f.eye===WALKER.eye)
  stats.decoys++
}
console.log('Projector lure: climb to lit port, turn to search and finish retreat')

// Going behind either machine must not defeat the chase. The player
// stands still after the leader and the actor enters at its own cue.
for(const dt of [1/60,.08])for(const spot of [
  at(upperViews.projectionist),[-3.045,-8.255],[-.765,-8.255],[2.92,-7.845],[3.045,-8.255]
]){
  const {tick,until,s,h,p}=session(spot,[0,-20],dt)
  const path=nav.route([-8.63,-11.2],spot)
  assert(path && path.slice(1).every((q,i)=>nav.clear(path[i],q)),'No booth route to '+spot)
  tick(.6)
  assert.equal(s.phase,'warning')
  until(()=>s.phase==='caught',32)
  assert(dist(at(h),at(p))<.76)
}
console.log('Projectionist, both machines and rear aisle reached at two tick rates')

// An 8 px touch deflection moves below the normal walking trigger.
// A save at the threshold would lose the direction of the crossing.
for(const dt of [1/60,.08])for(const via of ['L','K',undefined]){
  for(const film of [0,1]){
    const {game,save,s,tick}=session([19.25,-6.9843],chases[1].dest,dt)
    save.flags.film=film
    game.entered(via)
    tick(2.05*8/57)
    for(let i=0;i<8;i++)tick()
    const active=via==='L' && !!film
    assert.equal(s.phase,active?'warning':'idle')
    assert.equal(game.canSave(),!active)
    game.leave()
    assert(!save.areas.mall['chase.upper.1'])
  }
}

// Crossing L by a few centimetres already starts the next gallery cue.
// Reversing that stride must not consume the chase, even once the actor
// is moving out of sight. A real escape down the same stairs still counts.
for(const dt of [1/60,.08])for(const spotted of [true,false]){
  const {game,save,p,s,h,f,tick,until}=session([19.25,-6.97],chases[1].dest,dt)
  const above={...p},below=transfer({...p,z:-7.03},'M1')
  const key='chase.upper.1'
  function ascend(){
    const end=transfer(above,'M1')
    assert.equal(crossing(below,[end.x,end.y,end.z]),'L')
    Object.assign(p,above)
    game.entered('L')
    tick(.06/dt)
  }
  function descend(){
    const end=transfer(below,'M2')
    assert.equal(crossing(p,[end.x,end.y,end.z]),'L')
    game.leave()
    Object.assign(p,below)
    assert(!h.visible && !game.locked() && game.canSave() && !s.circuit.drop)
    const persisted=deserialize(JSON.stringify(save))
    assert.deepEqual(persisted.flags,{film:1})
    return persisted.areas.mall[key]
  }
  for(const [delay,phase,spawned] of [[0,'warning',false],[2.1,'warning',true],[3.3,'search',true]]){
    ascend()
    assert.equal(s.phase,'warning')
    const start=f.time
    until(()=>f.time-start>=delay,4)
    assert.equal(s.phase,phase)
    assert.equal(h.visible,spawned)
    assert(!nav.visible(at(p),at(h)))
    assert.equal(descend(),undefined,'reversing at L spent the encounter')
  }
  ascend()
  if(spotted){
    until(()=>s.phase==='hunt',14)
    assert(nav.visible(at(p),at(h)))
  }else{
    // The operator enters the gallery and doubles back unseen. Breaking
    // sight is a valid tactic and does not require presenting a target.
    until(()=>s.phase==='search',4)
    for(const z of [-3,above.z]){
      const n=Math.ceil(Math.abs(z-p.z)/(dt*4.3)),step=(z-p.z)/n
      for(let i=0;i<n;i++){
        ground.move(p,0,step)
        tick(Math.abs(step)/dt)
        assert(!nav.visible(at(p),at(h)))
      }
      assert(Math.abs(p.z-z)<.00001)
    }
  }
  assert.equal(descend(),1,'escaping an active pursuit down L did not count')
  ascend()
  assert.equal(s.phase,'idle')
}
console.log('L: immediate retreat, warning, occluded approach, active pursuit and return at two tick rates')

// Hold speed fixed. Changing the selected doors alone should change
// whether the operator meets the pursuer or can reach the other stairs.
const door=(a,b)=>at(rooms.find(r=>r.id===a).doors.find(d=>d.o===b))
const approaches=[
  [0,'film filmExit eastLink',false],
  [1,'eastLink promenade',true],
  [1,'eastLink promenade filmExit film lightTrap boxOffice food promenade',false],
  [2,'bride promenade boxOffice food promenade',false]
]
for(const [i,via,intercept] of approaches)for(const dt of [1/60,.08]){
  const {start,dest}=chases[i]
  const {s,h,p,f,game,save,events,tick,until}=session(start,dest,dt)
  save.areas.mall.projection=save.areas.mall.portrait=1
  game.entered(i===1?'L':'K')
  tick(.6)
  assert.equal(s.phase,'warning')
  const path=via.split(' ')
  const targets=path.slice(1).map((to,j)=>door(path[j],to))
  let cursor=0,relays=0,near=Infinity,awareness=0
  walk: for(const target of [...targets,dest]){
    const route=nav.route(at(p),target)
    assert(route,'missing '+via+' leg to '+target)
    for(const end of route.slice(1)){
      while(dist(at(p),end)>.0001){
        const before=at(p), scale=Math.min(1,4.3*dt/dist(before,end))
        p.yaw=facing(end,before)
        ground.move(p,(end[0]-p.x)*scale,(end[1]-p.z)*scale)
        const step=dist(before,at(p))
        assert(step>.000001 && f.time<28,'stuck at '+before)
        tick(step/dt)
        awareness=Math.max(awareness,s.pressure)
        while(cursor<events.length){
          const cue=events[cursor++]
          if(!cue.at)continue
          const [x,y,z]=cue.at
          if(cue.sound==='heavy')near=Math.min(near,Math.hypot(x-p.x,y-p.y-f.eye,z-p.z))
          if(cue.sound==='switch' && ground.sight(at(p),[x,z],p.y+f.eye,false,y))relays++
        }
        if(s.phase==='caught')break walk
      }
    }
  }
  assert.equal(s.phase==='caught',intercept)
  assert(near<11,'no audible nearby footstep or speaker on '+via)
  if(i!==2)assert(relays>0,'every warning source is occluded on '+via)
  if(i!==0)assert(awareness>.2,'chase has no pressure on '+via)
  console.log(via+' ('+Math.round(dt*1000)+' ms)',s.phase,f.time.toFixed(2)+' s',
    'nearest footstep '+near.toFixed(2)+' m, clear relay rays '+relays)
  if(intercept){
    until(()=>s.phase==='idle',2)
    assert(dist(at(p),start)<1e-5 && !save.areas.mall['chase.upper.'+i])
  }else{
    assert(dist(at(p),dest)<.0002)
    game.leave()
    assert(save.areas.mall['chase.upper.'+i]===1)
    if(i===0){
      // Escape through the east door, then climb back up L. The next
      // cue must be identical whether M2 was kept in memory or rebuilt.
      const below=transfer({...p,z:-7.03},'M1')
      const above=transfer({...p,z:-6.97},'M1')
      assert.equal(crossing(below,[above.x,above.y,above.z]),'L')
      Object.assign(p,below)
      const scene=deserialize(JSON.stringify(save))
      for(const kept of [true,false]){
        const current=kept?game:upperGame({save:scene,emit(){},message(){}},map,map.set)
        const pose=kept?p:scene.pose
        Object.assign(pose,transfer(above,'M2'))
        current.entered('L')
        current.update({...f,pose,speed:2,time:f.time+25})
        assert.equal(current.state.phase,'warning','Lost L encounter after cinema escape, kept='+kept)
        current.leave()
        assert(!save.areas.mall['chase.upper.1']&&!scene.areas.mall['chase.upper.1'])
      }
    }
  }
  assert(!h.visible && game.canSave())
}
// Optional broader scan for actors stalled at corners during a visible
// pursuit. Keep it repeatable by distributing samples deterministically.
if(process.argv.includes('--stress')){
  for(const [i,q] of chases.entries()){
    const r=roomAt(...q.start)
    let count=0
    for(let j=0;j<46;j++){
      const a=[r.l+.5+(j*3.719%1)*(r.w-1),r.t+.5+(j*.319%1)*(r.d-1)]
      const y=height(...a)
      if(!Number.isFinite(ground.floor(...a,y)) || ground.hit(...a,y) || dist(a,q.hunter)<3)continue
      const {game,f,tick,s,h}=session(a,q.dest,[1/60,1/30,.08][j%3])
      assert(game.startChase(i))
      let stalled=0
      while(f.time<30 && !['idle','caught'].includes(s.phase)){
        const d=h.distance
        tick()
        stalled=s.phase==='hunt' && h.distance<d+.001 ? stalled+f.dt : 0
        assert(stalled<3,'stalled at '+at(h)+' on approach to '+a)
      }
      assert(['idle','caught'].includes(s.phase),'Unresolved pursuit at '+a+' ('+s.phase+')')
      count++
    }
    assert(count>10)
    console.log('Additional approach checks in '+r.id,count)
  }
}
console.log(stats)
