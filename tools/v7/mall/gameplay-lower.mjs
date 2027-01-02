// Run both V7H service missions against the real whitebox, station
// colliders and stair undercarriage. Every step sweeps the player body.
import assert from 'node:assert/strict'
import { modules } from '../modules.mjs'

const {lower,buildDeck,stationBlocks,Ground,navigation,fresh,deserialize,walkTo}=await modules(`
  export {lower} from './src/v7/mall/gameplay/lower.ts'
  export {buildDeck} from './src/v7/mall/adjacent/index.ts'
  export {stationBlocks} from './src/v7/mall/stations.ts'
  export {Ground} from './src/v7/shared/body.ts'
  export {navigation} from './src/v7/shared/navigation.ts'
  export {fresh,deserialize} from './src/v7/shared/save.ts'
  export {walkTo} from './src/v7/shared/world.ts'
`)
const d=buildDeck('M−1')
d.blocks.push(...stationBlocks())
const ground=new Ground(d),nav=navigation(ground,d.bounds)
const at=p=>[p.x,p.z],dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const units={
  mains:[[-20.8,11.25],[-21.46,12.01],/接通广播/,1.45],
  deck:[[-8.15,9.8],[-7.14,10.13],/接入试音带/,1.65],
  feed:[[-7.2,-11.2],[-6.43,-11.886],/临时电源/,1.45],
  reel:[[18.55,-12.85],[18.55,-12.05],/倒回试音带/,1.85],
  hatch:[[15.9,12.2],[16.01,13.19],/抽出维修单/,1.54],
}
const starts={M:'market',N:'escalator',dispatch:'sorting',lab:'serviceLab'}
const stats={frames:0,walk:0,chase:0,shock:0,missions:0}
function fixture(via,dt=1/30,raw){
  const [x,z]=d.anchors[starts[via]]
  const origin={floor:'M−1',x,y:0,z,yaw:0,pitch:0}
  const flags=via==='dispatch'?{night:1}:{power:1}
  const save=raw?deserialize(raw):fresh(origin,flags),p=save.pose,notes=[],cues=[]
  const game=lower({save,emit:q=>cues.push(q.sound),message:text=>notes.push(text)},{ground,nav})
  const s=game.state,frame={pose:p,eye:1.586,speed:0,time:0,dt,active:true,flash:0,clay:false}
  const retry=()=>game.entered(via==='lab'?undefined:via)
  if(raw)game.entered()
  else retry()
  let walked=0
  function tick(speed=0){
    const old=at(s.hunter),was=s.hunter.visible
    frame.speed=speed
    frame.time+=dt
    game.update(frame)
    stats.frames++
    if(process.argv.includes('--trace')&&s.hunter.visible&&Math.round(frame.time/dt)%18===0)
      console.log(frame.time.toFixed(2),s.phase,at(p).map(v=>v.toFixed(2)),at(s.hunter).map(v=>v.toFixed(2)))
    const hit=ground.hit(p.x,p.z)
    assert(!hit,'player blocked by '+hit?.id+' at '+at(p))
    assert.equal(ground.floor(p.x,p.z),0)
    if(s.hunter.visible){
      const q=at(s.hunter)
      assert(nav.clear(q,q),'actor blocked at '+q)
      if(was)assert(dist(q,old)<=3.861*dt,'operator intercepted by a skipped step')
      stats.chase++
    }
    for(const value of [s.pressure,s.blackout])assert(value>=0&&value<=1)
    if(s.blackout>.92)stats.shock++
    assert.equal(save.flags.power,flags.power,'the basement must not power the ramp')
    assert.equal(!!save.flags.repair,s.step===3)
    for(const k of ['M','N'])assert.equal(walkTo(k,'M−1',save.flags),s.step===3?'M1':undefined)
  }
  function until(test,limit,msg){
    const end=frame.time+limit
    while(!test()&&frame.time<end)tick()
    assert(test(),msg+' at '+frame.time+' '+JSON.stringify(s))
  }
  function go(point,speed=4.3){
    const route=nav.route(at(p),point)
    assert(route,'no route '+at(p)+' to '+point)
    for(const q of route.slice(1)){
      p.yaw=Math.atan2(p.x-q[0],p.z-q[1])
      while(dist(q,at(p))>.0001){
        assert(!game.locked(),'intercepted at '+at(p)+' going to '+point)
        const from=at(p),portion=Math.min(1,speed*dt/dist(q,from))
        ground.move(p,(q[0]-p.x)*portion,(q[1]-p.z)*portion)
        const delta=dist(from,at(p))
        assert(delta>1e-7,'blocked at '+from+' -> '+q)
        stats.walk+=delta
        walked+=delta
        tick(delta/dt)
      }
    }
  }
  function visit(id,speed){
    const [foot,[x,z]]=units[id]
    go(foot,speed)
    p.yaw=Math.atan2(p.x-x,p.z-z)
    assert(!game.locked())
  }
  function use(pattern){
    const action=game.action(p)
    assert.match(action?.label??'',pattern)
    action.run()
  }
  function perform(id){
    const [,,pattern,secs]=units[id]
    const begin=frame.time
    use(pattern)
    assert.equal(s.job,id)
    assert(!game.action(p)&&!game.canSave())
    until(()=>!s.job,secs+.1,'stuck at '+id)
    assert(frame.time>=begin+secs-1e-8&&!game.locked())
  }
  return {p,s,save,frame,game,notes,cues,tick,until,go,visit,use,perform,origin,retry,walked:()=>walked}
}

// A checkpoint near a breaker may be several rooms away from the entrance.
// Dispatch also crosses the market before saving, so a positional guess
// would use M's spawn for that route instead.
for(const dt of [1/60,1/30,.08])for(const via of ['N','M','dispatch'])for(const id of ['mains','feed']){
  const live=fixture(via,dt)
  if(via==='dispatch')live.go(d.anchors.market)
  else live.visit(id)
  assert(live.game.canSave())
  const loaded=fixture(via,dt,JSON.stringify(live.save))
  assert(!loaded.notes[0].includes('背门'))
  const delay=id==='feed'?2:via==='N'?9.1:4.75
  const spawn=id==='mains'?[21.8,.1]:via==='M'?[-29.18,.1]:[-20.8,11.25]
  for(const t of [live,loaded]){
    if(via==='dispatch')t.visit(id)
    t.perform(id)
    assert.deepEqual(at(t.s.hunter),spawn,via+' '+id+' spawn')
    const frames=Math.ceil(delay/dt)
    for(let i=1;i<frames;i++)t.tick()
    assert.equal(t.s.phase,'warning',via+' '+id+' early wake at dt '+dt)
    assert.equal(t.s.hunter.distance,0)
    t.tick()
    assert(t.s.hunter.distance>0,via+' '+id+' wake after '+delay+' s')
    if(via==='N'&&id==='mains'){
      for(let i=frames;i<10/dt;i++)t.tick()
      t.visit('deck',2.05)
      t.perform('deck')
      t.use(/播送/)
      t.visit('hatch',2.05)
      t.until(()=>t.s.latched,16,'missed copper plate after 10 s at mains')
      t.perform('hatch')
      assert.equal(t.s.phase,'won')
      assert.equal(t.save.areas.mall.lowerEntry,undefined)
    }
    t.game.leave()
    assert.equal(t.save.areas.mall.lowerEntry,undefined)
  }
}
console.log('M−1 live and reloaded M, N and dispatch spawns, warning thresholds and 10 s walking win at three tick rates')

{
  const t=fixture('N')
  t.visit('mains')
  const entry=t.save.areas.mall.lowerEntry
  // Old slots record the first basement room after earlier floors.
  delete t.save.areas.mall.lowerEntry
  t.save.visited.push('M1.store','M−1.escalator','M−1.market','M−1.receiving')
  const old=fixture('N',1/30,JSON.stringify(t.save))
  assert.equal(old.save.areas.mall.lowerEntry,entry)
  old.game.leave()
  assert.equal(old.save.areas.mall.lowerEntry,undefined)
  // A real crossing wins over stale checkpoint data and visit history.
  old.save.areas.mall.lowerEntry=entry
  const [x,z]=d.anchors.market
  Object.assign(old.p,{x,z})
  old.game.entered('M')
  old.visit('feed')
  old.perform('feed')
  assert.deepEqual(at(old.s.hunter),[-29.18,.1])
  old.game.leave()
}

for(const via of Object.keys(starts))for(const annex of [false,true]){
  const t=fixture(via,via==='M'?1/60:via==='dispatch'?.08:1/30)
  const {s,game,save,cues}=t
  assert(game.canSave()&&!game.locked())
  if(via==='dispatch')assert(t.notes[0].includes('背门'))
  if(annex&&via==='M')for(const q of [[-23.95,-7.55],[-27.6,-18.8],[-10.15,-18.8]])t.go(q)
  const a=annex?'feed':'mains',b=annex?'reel':'deck'
  t.visit(a)
  t.perform(a)
  assert(s.power&&!s.item&&s.annex===annex&&s.hunter.visible&&!game.canSave())
  t.visit(b,!annex&&via==='M'?2.05:4.3)
  t.perform(b)
  assert(s.item&&!s.latched&&!s.signal)
  t.use(/播送试音带/)
  assert(s.signal&&!s.latched&&!game.action(t.p))
  if(annex)for(const q of [[19.85,-18.78],[24.65,-18.78],[28.77,-6.65]])t.go(q)
  t.visit('hatch',!annex&&via==='M'?2.05:4.3)
  t.until(()=>s.latched,16,'missed copper plate')
  assert(cues.includes('gate')&&!save.flags.repair)
  t.perform('hatch')
  assert(s.phase==='won'&&game.canSave()&&!cues.includes('caught'))
  assert.equal(save.flags.repair,1)
  assert.deepEqual(save.areas.mall,{})
  t.use(/再看维修单/)
  console.log(via,annex?'feed → reel → rear → hatch':'mains → deck → hatch',t.walked().toFixed(2),'m',s.t.toFixed(2),'s')
  game.leave()
  t.retry()
  assert(s.latched&&!s.hunter.visible&&s.phase==='won'&&game.canSave())
  assert.equal(save.areas.mall.lowerEntry,undefined)
  stats.missions++
}
{
  const t=fixture('dispatch')
  t.visit('deck')
  t.use(/接线牌/)
  t.visit('hatch')
  t.use(/接线牌/)
  t.go([6.65,1.6])
  t.until(()=>t.frame.time>24,25,'spend time on plate')
  assert(!t.s.latched&&!t.s.holding&&!t.s.item)
  t.visit('mains')
  t.p.yaw+=Math.PI
  assert(!t.game.action(t.p))
  t.p.yaw-=Math.PI
  t.use(/接通广播/)
  t.tick()
  const start=t.s.work
  t.frame.active=false
  for(let i=0;i<90;i++)t.tick()
  assert.equal(t.s.work,start)
  t.frame.active=true
  t.go([-20.8,9])
  assert(!t.s.job&&!t.s.power&&t.game.canSave())
  t.visit('mains')
  t.perform('mains')
  t.until(()=>t.game.locked(),48,'hunter never reached the operator')
  assert(t.cues.includes('caught')&&!t.game.canSave())
  t.until(()=>!t.game.locked(),2,'recovery')
  assert.equal(t.s.phase,'idle')
  assert.deepEqual(t.p,t.origin)
  assert(!t.s.power&&!t.s.item&&!t.s.signal&&!t.s.hunter.visible&&t.game.canSave())
  assert(stats.shock>0)
  t.visit('feed')
  t.perform('feed')
  assert(t.s.annex)
  assert.deepEqual(at(t.s.hunter),[-20.8,11.25])
  console.log('Premature tape and receipt, manual pressure, pause, interrupt, capture, retry via opposite circuit')
}
{
  const t=fixture('M')
  t.visit('mains')
  t.perform('mains')
  t.visit('deck')
  t.perform('deck')
  t.use(/播送/)
  t.until(()=>t.s.holding,16,'hold')
  const held=t.s.holding
  assert(dist(at(t.s.hunter),[6.65,1.6])<.74)
  t.until(()=>t.s.latched,2,'latch')
  assert(t.s.t-held>=1.25&&t.s.t-held<1.31&&!t.save.flags.repair)
  t.until(()=>!t.s.signal,4,'release')
  assert(t.s.t-held>=4.85&&t.s.t-held<4.91&&t.s.latched&&!t.s.holding)
  t.until(()=>t.game.locked(),28,'interception after release')
  console.log('Physical hold 1.25 s, diversion 4.85 s, latch retained, pursuit resumes')
}
d.dispose()
console.log({...stats,walk:Number(stats.walk.toFixed(2))})
