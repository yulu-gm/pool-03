import { Ground } from './body'
import type { Area, Pose, Services } from './contract'
import { Registry } from './registry'
import { crossing, exitsFrom, transfer } from './seams'
import { localStep, riftTo, walkTo, type Floor, type Passage, type Rift } from './world'

export class Journey {
  private grounds = new WeakMap<Area,Ground>()
  private changing = false
  private neighbours = new Map<Floor,{used:number;visible:number}>()
  private time = 0
  private hint = -10
  active!: Area
  readonly registry: Registry
  constructor(private ctx:Services, private cut:(dark:boolean)=>Promise<void>, private failure:(e:unknown)=>void) {
    this.registry=new Registry(ctx)
  }
  ground(area=this.active) {
    if (area.ground) return area.ground
    if (!this.grounds.has(area)) this.grounds.set(area,new Ground(area))
    return this.grounds.get(area)!
  }
  get busy(){return this.changing}
  private fits(area:Area,p:Pose) {
    const g=this.ground(area), y=g.floor(p.x,p.z,p.y)
    if (!Number.isFinite(y) || g.hit(p.x,p.z,y)) return false
    p.y=y
    return true
  }
  private landing(area:Area,room:string) {
    // Snap a copy before checking the room. Shared anchors may be frozen.
    const anchor=area.arrive?.(room)
    if(!anchor || anchor.floor!==area.floor)return
    const p={...anchor}
    if([p.x,p.y,p.z,p.yaw,p.pitch].every(Number.isFinite) && Math.abs(p.pitch)<=Math.PI/2 &&
        this.fits(area,p) && area.room(p)===room)return p
  }
  private swap(area:Area,p:Pose,via?:Passage|Rift) {
    const old=this.active
    if (old!==area) old?.leave?.()
    this.active=area
    Object.assign(this.ctx.save.pose,p)
    if (old!==area) area.entered?.(via)
    if (old && old!==area) {
      if (!via || via==='dispatch'||via==='redial') this.clearOthers()
      else this.neighbours.set(old.floor,{used:this.time,visible:this.time})
    }
    this.neighbours.delete(area.floor)
    area.root.visible=true
  }
  private clearOthers() {
    for (const f of this.neighbours.keys()) if(f!==this.active.floor)this.registry.unload(f)
    for (const a of this.registry.all()) if(a!==this.active)this.registry.unload(a.floor)
    this.neighbours.clear()
  }
  async place(p:Pose, check:boolean|'resume'=true) {
    const a=await this.registry.load(p.floor)
    if (this.registry.disposed) return false
    if (!a) throw Error('无法载入 '+p.floor)
    try {
      const next=check==='resume'?a.recoverPosition?.(p)??p:p
      if (!check || (next.floor===a.floor && (next===p || a.room(next)===a.room(p)) && this.fits(a,next))) {
        this.swap(a,next)
        return true
      }
      if(check==='resume' && a.resumeRoom){
        const safe=this.landing(a,a.resumeRoom)
        if(!safe)throw Error('无效的续档落点 '+a.resumeRoom)
        this.swap(a,safe)
        return true
      }
      return false
    } finally {
      // A corrupt slot can name an isolated, normally invisible floor.
      // Do not retain it when recovering to another wing.
      if (this.active!==a && !this.neighbours.has(p.floor)) this.registry.unload(p.floor)
    }
  }
  async rift(id:Rift) {
    if(this.changing||this.registry.disposed)return
    const save=this.ctx.save, p=save.pose
    const link=riftTo(id,p.floor,this.active.room(p),save.flags)
    if(!link)return
    this.changing=true
    try {
      await this.cut(true)
      if(this.registry.disposed)return
      const a=await this.registry.load(link.target)
      if(this.registry.disposed)return
      const landing=a && this.landing(a,link.to)
      if(!a || !landing)throw Error('无效的异门落点 '+id)
      this.swap(a,landing,id)
      await this.cut(false)
    } catch(e) {
      if(this.registry.disposed)return
      // A throwing arrival adapter and an invalid anchor both leave the
      // source active. Drop the failed destination so a retry starts clean.
      if(this.active.floor!==link.target){
        this.neighbours.delete(link.target)
        this.registry.unload(link.target)
      }
      this.failure(e)
    } finally { this.changing=false }
  }
  prefetch(floor:Floor,visible=false) {
    if (this.active?.floor===floor || !this.registry.has(floor)) return
    let stamp=this.neighbours.get(floor)
    if (!stamp) {
      stamp={used:this.time,visible:-Infinity}
      this.neighbours.set(floor,stamp)
      void this.registry.load(floor).catch(e=>{if(!this.registry.disposed)this.failure(e)})
    }
    stamp.used=this.time
    // K and L share an owner. A second, hidden approach must never
    // cancel the view already requested by the first passage this tick.
    if(visible)stamp.visible=this.time
  }
  // A still frame cannot rely on another simulation tick to finish the
  // adjoining landing. Wait only for the same neighbours as real play.
  async prepare() {
    this.stream(0)
    await Promise.all(Array.from(this.neighbours.keys(),f=>this.registry.load(f)))
    this.stream(0)
  }
  // See through a seam before reaching it. Retire the neighbour only
  // after the player has moved well clear, even when they turn around.
  stream(dt:number) {
    // A rift can still be awaiting an earlier prefetch when its retirement
    // timer expires. The cut owns both ends until the new landing is ready.
    if(this.changing||this.registry.disposed)return
    this.time+=dt
    const p=this.ctx.save.pose
    const exits=exitsFrom(p.floor)
    for(const s of exits) {
      const dist=Math.hypot(p.x-s.x,p.z-s.z,(p.y-s.y)*2)
      const warm=this.active.preload?.(s.seam.id,p,dist)
      const near=dist < (warm===undefined?s.radius:1.75)
      if(near||this.active.sightline?.(s.seam.id,p))this.prefetch(s.other,true)
      else if(warm)this.prefetch(s.other)
    }
    for(const [floor,seen] of this.neighbours) {
      const a=this.registry.get(floor)
      if(a)a.root.visible=this.time-seen.visible<.15 && exits.some(s=>s.other===floor)
      if(this.time-seen.used>6){
        this.registry.unload(floor)
        this.neighbours.delete(floor)
      }
    }
  }
  move(dx:number,dz:number) {
    if(this.changing||this.registry.disposed||this.active.locked?.())return
    const p=this.ctx.save.pose
    const n=Math.ceil(Math.hypot(dx,dz)/.045)
    if(!n)return
    let basis=p.floor, [u,v]=localStep(p.floor,dx/n,dz/n)
    for(let i=0;i<n;i++) {
      if(basis!==p.floor){
        basis=p.floor
        ;[u,v]=localStep(basis,dx/n,dz/n)
      }
      const x=p.x+u, z=p.z+v
      const link=(this.active.boundary??crossing)(p,[x,p.y,z])
      if(!link) {
        this.ground().move(p,u,v)
        continue
      }
      const dest=walkTo(link,p.floor,this.ctx.save.flags)
      if(!dest) {
        if(this.time-this.hint>2.8){
          this.hint=this.time
          this.ctx.message(link==='J'?'卸货道还没送电。':'先去寄存窗取维修单。')
        }
        return
      }
      const other=this.registry.get(dest)
      if(!other){this.prefetch(dest,true);return}
      const after=transfer({...p,x,z},dest)
      if(!this.fits(other,after))return
      this.swap(other,after,link)
    }
  }
}
