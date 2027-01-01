import { Ground } from './body'
import type { Area, Pose, Services } from './contract'
import { Registry } from './registry'
import { crossing, seams, transfer } from './seams'
import { localStep, passages, riftTo, walkTo, type Floor, type Passage, type Rift } from './world'

export class Journey {
  private grounds = new WeakMap<Area,Ground>()
  private changing = false
  private neighbours = new Map<Floor,number>()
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
  private swap(area:Area,p:Pose,via?:Passage|Rift) {
    const old=this.active
    if (old!==area) old?.leave?.()
    this.active=area
    Object.assign(this.ctx.save.pose,p)
    if (old!==area) area.entered?.(via)
    if (old && old!==area) {
      if (!via || via==='dispatch'||via==='redial') this.clearOthers()
      else this.neighbours.set(old.floor,this.time)
    }
    this.neighbours.delete(area.floor)
    area.root.visible=true
  }
  private clearOthers() {
    for (const f of this.neighbours.keys()) if(f!==this.active.floor)this.registry.unload(f)
    for (const a of this.registry.all()) if(a!==this.active)this.registry.unload(a.floor)
    this.neighbours.clear()
  }
  async place(p:Pose, check=true) {
    const a=await this.registry.load(p.floor)
    if (!a) throw Error('无法载入 '+p.floor)
    if (check && !this.fits(a,p)) {
      // A corrupt slot can name an isolated, normally invisible floor.
      // Do not retain it when recovering to another wing.
      if (this.active!==a && !this.neighbours.has(p.floor)) this.registry.unload(p.floor)
      return false
    }
    this.swap(a,p)
    return true
  }
  async rift(id:Rift) {
    if(this.changing)return
    const save=this.ctx.save, p=save.pose
    const link=riftTo(id,p.floor,this.active.room(p),save.flags)
    if(!link)return
    this.changing=true
    try {
      await this.cut(true)
      const a=await this.registry.load(link.target)
      const landing=a?.arrive?.(link.to)
      if(!a||!landing||!this.fits(a,landing)) throw Error('无效的异门落点 '+id)
      this.swap(a,landing,id)
      await this.cut(false)
    } catch(e) { this.failure(e) }
    finally { this.changing=false }
  }
  prefetch(floor:Floor) {
    if (this.active?.floor===floor || !this.registry.has(floor)) return
    const loading=this.neighbours.has(floor)
    this.neighbours.set(floor,this.time)
    if (!loading) void this.registry.load(floor).catch(this.failure)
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
    if(this.changing)return
    this.time+=dt
    const p=this.ctx.save.pose
    const q=transfer(p,'M1')
    for(const s of seams) {
      const pair=passages[s.id]
      if (!pair.includes(p.floor)) continue
      const other=pair[pair[0]===p.floor?1:0]
      const dist=Math.hypot(q.x-s.x,q.z-s.z,(q.y-s.y)*2)
      const near=dist < (p.floor==='M1'?(s.id==='J'?29:18):24)
      if(near||this.active.sightline?.(s.id,p))this.prefetch(other)
    }
    for(const [floor,seen] of this.neighbours) {
      const a=this.registry.get(floor)
      if(a)a.root.visible=this.time-seen<.15 && seams.some(s=>{
        const pair=passages[s.id]
        return pair.includes(p.floor)&&pair.includes(floor)
      })
      if(this.time-seen>6){
        this.registry.unload(floor)
        this.neighbours.delete(floor)
      }
    }
  }
  move(dx:number,dz:number) {
    if(this.changing||this.active.locked?.())return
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
      if(!other){this.prefetch(dest);return}
      const after=transfer({...p,x,z},dest)
      if(!this.fits(other,after))return
      this.swap(other,after,link)
    }
  }
}
