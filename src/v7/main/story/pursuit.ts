import { chaseBeat,firstStep,stance,stepLength,stamp,track } from '../porter/stride'
import type { Porter, StoryEvent, StoryInput, Visitor } from './index'
import type { Navigation, Point } from './navigation'
import { distance, heading } from './navigation'

export const clamp=(n:number) => Math.max(0,Math.min(1,n))
export const smooth=(n:number) => {const u=clamp(n); return u*u*(3-2*u)}
export const delta=(angle:number) => Math.atan2(Math.sin(angle),Math.cos(angle))
const copy=(p:Point):Point=>({x:p.x,z:p.z})
const sightLimit=42
const spawnSites: Point[]=[
  {x:-22,z:1.2}, {x:-24,z:8}, {x:-12.3,z:-8.22}, {x:22.12,z:12.1}, {x:25.9,z:1.2}
]
const searchSites: Point[]=[
  {x:-12.3,z:1.2}, {x:6.3,z:1.2}, {x:10.56,z:10.8}, {x:0,z:10.8}, {x:-12.3,z:10.8},
  {x:22.12,z:7.4}, {x:22.12,z:1.2}, {x:0,z:-9.6}, ...spawnSites
]

export function facing(p: Visitor, q: Point) {
  return ((p.x-q.x)*Math.sin(p.yaw)+(p.z-q.z)*Math.cos(p.yaw))/Math.max(.001,distance(p,q))
}

interface SoundTrace extends Point { heardAt:number, madeAt:number }
export type Sight = {
  concealed: boolean
  // Only supplied while approaching or occupying an actual hiding place.
  entrance: Point | null
  eye: number
  attraction: Point | null
}

// Sight and hearing have independent memories. A sighting wins over an older
// delayed footfall. The pursuer never reads the exit side of an occupied desk.
export class Pursuit {
  readonly body: Porter = {visible:false,x:0,y:0,z:0,yaw:0,bend:0,speed:0,stride:0}
  pressure=0
  witnessed=false
  private age=0
  private replan=0
  private target: Point = {x:0,z:0}
  private path: Point[]=[]
  private index=0
  private lastContact=-Infinity
  private nextTrace=0
  private sounds: SoundTrace[]=[]
  private searchTime=0
  private lure=false
  private nextStep=firstStep
  private patrolIndex=0
  private flank=0
  private unseen=0
  private lastPlayer:Point={x:0,z:0}
  constructor(private nav:Navigation, private emit:(e:StoryEvent)=>void) {}

  setNav(nav:Navigation) {
    this.nav=nav
    this.path=[]
    this.replan=0
  }
  spawn(player:Visitor) {
    // The first spawn is in the west lobby. On a reverse approach or a resumed
    // save use an occluded site instead of materialising in the viewfinder.
    const safe=spawnSites.filter(p=>this.nav.clear(p,p)&&distance(p,player)>16)
    const spawn=safe.find(p=>facing(player,p)<.37||!this.nav.visible(player,p,1.58,2.04))||safe[0]||spawnSites[0]
    Object.assign(this.body,{...spawn,visible:true,stride:0,speed:0,yaw:heading(spawn,player),bend:0})
    this.target=copy(player)
    this.lastPlayer=copy(player)
    this.age=this.replan=this.searchTime=this.nextTrace=this.pressure=this.unseen=this.patrolIndex=this.flank=0
    this.lure=this.witnessed=false
    this.path=[]; this.sounds=[]
    this.lastContact=-Infinity
    this.nextStep=firstStep
  }
  // A pause must preserve the same search. Retain only the unwalked suffix
  // and the delayed footfalls, and validate the path against today's solids.
  snapshot(){
    return {
      body:{...this.body}, pressure:this.pressure,witnessed:this.witnessed,
      age:this.age,replan:this.replan,target:copy(this.target),
      path:this.path.slice(this.index).map(copy),nextTrace:this.nextTrace,
      lastContact:Number.isFinite(this.lastContact)?this.lastContact:null,
      sounds:this.sounds.map(s=>({...s})),searchTime:this.searchTime,lure:this.lure,
      nextStep:this.nextStep,patrolIndex:this.patrolIndex,lastPlayer:copy(this.lastPlayer)
    }
  }
  restore(s:ReturnType<Pursuit['snapshot']>){
    const pt=(p:Point)=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.abs(p.x)<100&&Math.abs(p.z)<100
    if(!s||!pt(s.body)||!pt(s.target)||!pt(s.lastPlayer)||!this.nav.clear(s.body,s.body)||
      !Array.isArray(s.path)||s.path.length>512||!Array.isArray(s.sounds)||s.sounds.length>64)return false
    const {body:b,pressure,witnessed,age,replan,nextTrace,lastContact,searchTime,lure,nextStep,patrolIndex}=s
    if(![b.yaw,b.bend,b.speed,b.stride,pressure,age,replan,nextTrace,lastContact??0,searchTime,nextStep,patrolIndex].every(Number.isFinite)||
      age<0||b.speed<0||b.speed>4||b.stride<0||!Number.isInteger(patrolIndex)||patrolIndex<0||patrolIndex>=searchSites.length)return false
    if(s.path.some((p,i)=>!pt(p)||!this.nav.clear(i?s.path[i-1]:b,p))||
      s.sounds.some(q=>!pt(q)||!Number.isFinite(q.heardAt)||!Number.isFinite(q.madeAt)))return false
    Object.assign(this.body,{x:b.x,y:0,z:b.z,visible:true,yaw:b.yaw,bend:clamp(b.bend),speed:b.speed,stride:b.stride})
    this.age=age;this.lure=!!lure;this.witnessed=!!witnessed;this.pressure=clamp(pressure)
    this.replan=replan;this.nextTrace=nextTrace;this.searchTime=searchTime
    // Older saves stored a speed-dependent interval. Derive the first
    // unplayed contact from distance without changing the save format.
    this.nextStep=firstStep+(Math.floor(chaseBeat(b.stride)+1e-10)+1)*stepLength
    this.lastContact=lastContact??-Infinity;this.patrolIndex=patrolIndex
    this.path=s.path.map(copy);this.index=0;this.target=copy(s.target);this.lastPlayer=copy(s.lastPlayer)
    this.sounds=s.sounds.map(q=>({...q}))
    return true
  }
  sound(source:Point, gain=1) {
    // A loud drawer, breaker or test button can carry through a partition.
    if(!this.lure&&distance(source,this.body)<36*gain) {
      this.sounds.push({...copy(source),heardAt:this.age+.18,madeAt:this.age})
    }
  }
  private follow(to:Point, snap=true) {
    this.target=copy(to)
    const path=this.nav.route(this.body,this.target,snap)
    if(!path)return false
    this.path=path; this.index=1
    return true
  }
  private patrol() {
    // Continue from the last known position, varying the branch after each
    // sweep. Deliberately no access to the player's current coordinates.
    const n=searchSites.length
    for(let i=0;i<n;i++){
      this.patrolIndex=(this.patrolIndex+5)%n
      const p=searchSites[this.patrolIndex],d=distance(p,this.body)
      if(d>3.8&&d<27&&this.follow(p,false))return
    }
  }
  private move(dt:number, speed:number, muffled:boolean, near=0) {
    const b=this.body
    while(this.index<this.path.length && distance(b,this.path[this.index])<.00001)this.index++
    const next=this.path[this.index]
    const remain=next?distance(b,next):0
    let aim=next?heading(b,next):b.yaw
    const turn=this.path[this.index+1]
    if(next&&turn&&remain<.47)aim+=delta(heading(next,turn)-aim)*.41*(1-remain/.47)
    const error=delta(aim-b.yaw)
    b.yaw+=Math.max(-dt*5.6,Math.min(dt*5.6,error))
    const stop=next?clamp((1.88-Math.abs(error))/1.10):0
    const desired=speed*stop
    b.speed+=Math.max(-dt*10,Math.min(dt*6.8,desired-b.speed))
    if(!next||!speed||Math.abs(error)>1.77){b.speed=0;return}
    const step=Math.min(b.speed*dt,remain)
    b.x+=(next.x-b.x)*step/remain
    b.z+=(next.z-b.z)*step/remain
    b.stride+=step
    // A tall back must come down before its leading shoulder reaches a lintel.
    const tuck=this.nav.bend(b,b.yaw)
    b.bend=clamp(b.bend+dt*(tuck?6.1:-2.9))
    if(b.stride+1e-10>=this.nextStep){
      // Quantise the next *threshold*, never the measured end of this tick.
      // Otherwise even a constant speed drifts half a step down a long hall.
      const i=Math.round(chaseBeat(this.nextStep))
      const at=stamp(b.x,b.z,b.yaw,i%2?1:-1,stance*stepLength-(b.stride-this.nextStep),track)
      this.nextStep=firstStep+(i+1)*stepLength
      this.emit({cue:'foot',...at,y:.05,gain:(muffled?.59+.49*near:1.08)*(.65+.35*clamp(b.speed/3.48))})
    }
  }
  update(dt:number, p:Visitor, input:StoryInput, s:Sight) {
    const b=this.body, n=this.nav
    const d=distance(b,p), onFloor=Math.abs(p.y)<.24
    this.age+=dt
    const uncovered=!s.concealed && onFloor && d<sightLimit && n.visible(b,p,2.12-b.bend*.32,p.y+s.eye)
    const clear=uncovered && (d<2.8||facing({...b,pitch:0},p)>-.18)
    const heard=!!input.moving||distance(p,this.lastPlayer)>.003
    this.lastPlayer.x=p.x;this.lastPlayer.z=p.z
    if(!s.entrance){this.witnessed=false;this.searchTime=0}
    if(this.lure!==!!s.attraction){this.lure=!!s.attraction;this.replan=0;this.sounds=[]}
    if(!this.lure){
      if(clear){
        this.lastContact=this.age
        if(s.entrance&&d<17&&!this.witnessed){
          this.witnessed=true
          this.replan=0
        }
      }
      if(s.concealed)this.sounds=[]
      if(onFloor&&!s.entrance&&heard&&this.age>=this.nextTrace){
        this.nextTrace=this.age+.26
        const range=input.sprint?36:input.crouch?5:19
        if(d<range)this.sounds.push({...copy(p),heardAt:this.age+(input.sprint?.76:1.25),madeAt:this.age})
      }
    }
    if(this.age>=this.replan){
      let fresh: Point | null=null
      while(this.sounds.length&&this.sounds[0].heardAt<=this.age){
        const noise=this.sounds.shift()!
        if(noise.madeAt>this.lastContact){
          fresh=noise; this.lastContact=noise.madeAt
        }
      }
      if(s.attraction)this.follow(s.attraction)
      else if(this.witnessed&&s.entrance)this.follow(s.entrance)
      else if(clear)this.follow(p)
      else if(fresh)this.follow(fresh)
      else if(!this.path.length)this.follow(this.target)
      else if(this.index>=this.path.length)this.patrol()
      this.replan=this.age+(s.attraction?.86:clear?.24:.55)
    }
    // The mix already traces walls and doorways from each sole. Lift the
    // extra off-screen attenuation on approach so rounding a corner does
    // not suddenly double the acoustic weight of an otherwise steady step.
    const near=onFloor&&!s.concealed&&!s.attraction?smooth((18-d)/7):0
    if(this.age>1.4)this.move(dt,clear&&!s.attraction?3.48:2.95,!uncovered,near)
    const gap=distance(b,p)
    this.pressure=clamp(1-gap/20)*(uncovered?1:.65)
    // Reach cannot pass through a file, chair back, door or the desk top.
    if(!s.concealed&&onFloor&&gap<(s.entrance?.72:.80)&&n.visible(b,p,1.37,p.y+Math.min(1.37,s.eye)))return 'caught'
    if(this.witnessed&&s.concealed&&!this.lure&&s.entrance&&distance(b,s.entrance)<.55){
      this.searchTime+=dt
      if(this.searchTime>.38)return 'found'
    }else this.searchTime=0
    return ''
  }
  // Release is a physical retreat behind the nearest return wall. Looking back
  // never reveals a stationary mesh being switched off in the open corridor.
  withdraw(dt:number, player:Visitor) {
    const b=this.body
    if(!b.visible)return
    if(!this.flank||this.index>=this.path.length){
      this.flank++
      const p=this.flank%2?{x:22.12,z:12.1}:{x:-12.3,z:-8.22}
      if(!this.follow(p))this.patrol()
    }
    this.move(dt,2.68,true)
    this.pressure=clamp(this.pressure-dt)
    if(!this.nav.visible(b,player,1.85,1.58)||facing(player,b)<-.05)this.unseen+=dt
    else this.unseen=0
    if(this.unseen>.44)b.visible=false
  }
}
