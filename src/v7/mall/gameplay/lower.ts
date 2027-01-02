import type { Action, Frame, Pose, Services } from '../../shared/contract.ts'
import type { Passage, Rift } from '../../shared/world.ts'
import { WALKER, type XYZ, type XZ } from '../../shared/space.ts'
import basement from '../basement.json' with { type:'json' }
import type { Room } from '../plan.ts'
import { at, dist, faces, smooth, type Site } from './state.ts'
import { facing, steer } from './steer.ts'

// The two V7H M−1 trials share a hatch. Selecting a supply here commits
// its own tape circuit for this attempt. Neither powers the main building.
type Station = 'mains'|'deck'|'feed'|'reel'|'hatch'
type Unit = {label:string; secs:number; source:XYZ; face:XZ}
const units:Record<Station,Unit> = {
  mains:{label:'接通广播电源',secs:1.45,source:[-21.46,1.35,12.01],face:[-21.46,11.905]},
  deck:{label:'接入试音带',secs:1.65,source:[-7.14,1.12,10.13],face:[-7.4,10.13]},
  feed:{label:'接临时电源',secs:1.45,source:[-6.43,1.25,-11.886],face:[-6.43,-11.825]},
  reel:{label:'倒回试音带',secs:1.85,source:[18.55,1.26,-12.05],face:[18.55,-12.28]},
  hatch:{label:'抽出维修单',secs:1.54,source:[16.01,1.12,13.19],face:[16.01,13.06]},
}
const stations=Object.keys(units) as Station[]
const entrance={M:1,N:2,dispatch:3}
const bell:XZ=[6.65,1.6]
const receipt='1994 年拆线。二楼试映第三铃，西门接回线。'
const hint='寄存窗连着广播。卸货口和电器维修铺各有一路电源。'
type Phase='idle'|'warning'|'hunt'|'search'|'lured'|'caught'|'won'
const folded=()=>({x:0,z:0,yaw:0,distance:0,speed:0,visible:false})

export function lower(ctx:Services,map:Pick<Site,'ground'|'nav'>) {
  const {flags,areas:{mall}}=ctx.save,hunter=folded()
  const driver=steer(hunter,map,basement.rooms as Room[])
  const initial=()=>({
    hunter,t:0,phase:(flags.repair?'won':'idle') as Phase,pressure:0,blackout:0,
    step:flags.repair?3:0,job:null as Station|null,work:0,
    power:false,item:false,annex:false,latched:!!flags.repair,signal:false,holding:0,
  })
  const s=initial()
  let resume:Pose,next=0,wake=0,stride=0,caught=0,lastSeen=0,lastStep=0
  let goal:XZ=[0,0]
  const steps:{point:XZ;t:number}[]=[]
  function reset(){
    Object.assign(hunter,folded())
    Object.assign(s,initial())
    driver.reset()
    steps.length=0
    next=wake=stride=caught=lastSeen=lastStep=0
  }
  function entered(via?:Passage|Rift){
    reset()
    resume={...ctx.save.pose}
    if(flags.repair){delete mall.lowerEntry;return}
    if(via==='M'||via==='N'||via==='dispatch')mall.lowerEntry=entrance[via]
    else if(!Object.values(entrance).includes(mall.lowerEntry??0)){
      // Before the receipt neither exit opens. The first basement visit
      // in an old save identifies its entrance even after a long walk.
      const room=ctx.save.visited.find(k=>k.startsWith('M−1.'))?.slice('M−1.'.length)??
        basement.rooms.find(r=>resume.x>=r.l&&resume.x<=r.right&&resume.z>=r.t&&resume.z<=r.b)?.id
      mall.lowerEntry=room==='sorting'?entrance.dispatch:room==='escalator'||room==='serviceLab'?entrance.N:entrance.M
    }
    ctx.message((via==='dispatch'?'背门不见了。':'')+hint,5)
  }
  function inReach(p:Pose,id:Station){
    const {source:[x,,z],face}=units[id]
    // Read only from the controls side of the panel. The sight ray ends
    // just clear of its collision block, including the top of the sill.
    return Math.hypot(p.x-x,p.z-z)<1.72 && (p.x-x)*(face[0]-x)+(p.z-z)*(face[1]-z)>0 &&
      faces(p,x,z) && map.ground.sight(at(p),face,WALKER.eye,true)
  }
  function broadcast(){
    if(!s.item || s.latched || s.signal || s.phase==='caught')return
    s.signal=true
    next=0
    driver.reset()
    ctx.emit({sound:'record',at:[bell[0],2.68,bell[1]]})
    ctx.message('南扶梯的广播响了。等它把铜板压稳。',3.4)
  }
  function action(p:Pose):Action|undefined {
    if(p.floor!=='M−1'||Math.abs(p.y)>.03||s.phase==='caught'||s.job)return
    if(s.item&&!s.signal&&!s.latched)return {label:'播送试音带',run:broadcast}
    const id=stations.find(k=>inReach(p,k))
    if(!id)return
    const unit=units[id]
    const note=(label:string,text:string):Action=>({label,run(){ctx.message(text,4)}})
    if(flags.repair)return id==='hatch'?note('再看维修单',receipt):undefined
    const live=!s.power?id==='mains'||id==='feed':!s.item?id===(s.annex?'reel':'deck'):id==='hatch'&&s.latched
    if(!live){
      if(s.latched)return
      if(s.signal)return id==='hatch'?note('查看窗锁','铜板还没压稳。'):undefined
      return note('查看接线牌',!s.power?hint:s.annex?'试音带在拆机库。':'试音带在分拣台。')
    }
    return {label:unit.label,run(){
      if(s.job||s.phase==='caught'||flags.repair||!inReach(ctx.save.pose,id))return
      s.job=id
      s.work=0
      ctx.emit({sound:id==='hatch'?'cloth':id==='reel'?'record':'switch',at:unit.source})
      ctx.message(unit.label+'……',unit.secs)
    }}
  }
  function finish(id:Station,p:XZ){
    s.job=null
    s.work=0
    goal=p
    next=0
    lastSeen=s.t
    if(id==='mains'||id==='feed'){
      s.power=true
      s.step=1
      s.annex=id==='feed'
      // Delay the whitebox wake timer until power. The first-person
      // player must first locate the switch, without an overhead map.
      const far=mall.lowerEntry===entrance.N
      const start:XZ=s.annex?(far||mall.lowerEntry===entrance.dispatch?[-20.8,11.25]:[-29.18,.1]):[21.8,.1]
      wake=s.t+(s.annex?2:far?9.1:4.75)
      hunter.x=start[0]
      hunter.z=start[1]
      hunter.yaw=facing(start,goal)
      hunter.visible=true
      s.phase='warning'
      ctx.emit({sound:'wheels',at:[hunter.x,.11,hunter.z]})
      ctx.message(s.annex?'听筒里传来拆机库的倒带声。':'广播通了。去分拣台装试音带。',3.8)
    }else if(id==='deck'||id==='reel'){
      s.item=true
      s.step=2
      ctx.emit({sound:'pickup',at:units[id].source})
      ctx.message(s.annex?'播音后，沿拆件后场绕去寄存窗。':'试音带就位。播音，把它引上南扶梯前的铜板。',4)
    }else{
      flags.repair=1
      delete mall.lowerEntry
      s.step=3
      s.phase='won'
      s.pressure=0
      s.signal=false
      s.holding=0
      hunter.speed=0
      ctx.emit({sound:'cloth',at:units.hatch.source})
      ctx.message(receipt,5.5)
    }
  }
  function treadle(){
    if(dist(at(hunter),bell)>=.74){s.holding=0;return}
    if(!s.holding){
      s.holding=s.t
      ctx.emit({sound:'switch',at:[bell[0],.08,bell[1]]})
      ctx.message('铜板压下去了。',1.2)
    }
    if(!s.latched&&s.t-s.holding>=1.25){
      s.latched=true
      ctx.emit({sound:'gate',at:units.hatch.source})
      ctx.message('窗锁卡住了。去寄存窗取维修单。',3.4)
    }
    if(s.t-s.holding>=4.85){
      s.signal=false
      s.holding=next=0
      driver.reset()
    }
  }
  function chase(f:Frame,p:XZ){
    const q=at(hunter),clear=map.nav.visible(q,p)
    const contact=()=>dist(at(hunter),p)<.8 && Math.abs(f.pose.y)<.14 &&
      map.ground.sight(at(hunter),p,.52,true) && map.ground.sight(at(hunter),p,1.35,true)
    if(f.speed>.6 && (s.t-lastStep)*f.speed>.74){
      steps.push({point:p,t:s.t})
      lastStep=s.t
    }
    while(steps.length&&s.t-steps[0].t>=1.25){
      const foot=steps.shift()!
      if(foot.t>lastSeen)goal=foot.point
    }
    if(clear){goal=p;lastSeen=s.t}
    s.pressure=Math.max(0,1-dist(p,q)/20)*(clear?1:.65)
    // Roundoff in the pre-power clock must not add a frame after reload.
    if(wake-s.t>1e-9)return
    s.phase=s.signal?'lured':clear?'hunt':'search'
    const target=s.signal?bell:goal
    if(s.t>=next){
      driver.plan(target,false)
      next=s.t+(s.signal?1:clear?.24:.62)
    }
    const touched=contact()
    if(!touched&&driver.move(f.dt,s.signal?3.86:clear?3.08:2.48)&&dist(at(hunter),target)>.45)next=s.t
    if(hunter.distance>stride+1.16){
      stride=hunter.distance
      ctx.emit({sound:'wheels',at:[hunter.x,.11,hunter.z],gain:.65})
    }
    if(touched||contact()){
      caught=s.t
      s.phase='caught'
      s.job=null
      hunter.speed=0
      ctx.emit({sound:'caught',at:[hunter.x,1.45,hunter.z]})
    }else if(s.signal)treadle()
  }
  function update(f:Frame){
    if(!f.active||f.dt<=0||f.pose.floor!=='M−1')return
    s.t+=f.dt
    if(s.phase==='won'){
      // Drop the motionless pawn only once the window cuts the view.
      if(hunter.visible&&!map.nav.visible(at(f.pose),at(hunter)))hunter.visible=false
      return
    }
    if(s.phase==='caught'){
      const t=s.t-caught
      s.blackout=smooth(.08,.35,t)*(1-smooth(.81,1.56,t))
      if(t>=.4&&hunter.visible){
        hunter.visible=false
        Object.assign(f.pose,resume)
        f.eye=WALKER.eye
        ctx.message('磁带又转了回来。换条路，别和它迎面碰上。',3.8)
      }
      if(t>=1.56)reset()
      return
    }
    const p=at(f.pose)
    if(s.job){
      if(!inReach(f.pose,s.job)){
        s.job=null
        s.work=0
        ctx.message('松开了。',1.1)
      }else if((s.work+=f.dt)>=units[s.job].secs)finish(s.job,p)
    }
    if(s.power&&!flags.repair)chase(f,p)
  }
  return {action,update,entered,state:s,
    leave(){reset();delete mall.lowerEntry},
    canSave:()=>!s.job&&(s.phase==='idle'||s.phase==='won'),
    locked:()=>s.phase==='caught'}
}
