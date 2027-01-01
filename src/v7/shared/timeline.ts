// An area owns its clock. Only advance it from an active update, so a
// cut, pause or prefetched neighbour cannot consume narrative time.
type Event = { due:number; run:()=>void; id:number }

export class Timeline {
  private events:Event[]=[]
  private time=0
  private serial=0
  get now(){return this.time}

  after(delay:number, run:()=>void) {
    if (!Number.isFinite(delay) || delay<0) throw RangeError('Invalid event delay')
    const event={due:this.time+delay,run,id:++this.serial}
    // A short list, ordered by due time and stable for simultaneous cues.
    let i=this.events.length
    while (i && this.events[i-1].due>event.due) i--
    this.events.splice(i,0,event)
    return ()=>{
      const at=this.events.indexOf(event)
      if(at!==-1)this.events.splice(at,1)
    }
  }
  advance(dt:number) {
    if(dt<=0)return
    this.time+=dt
    // A callback may cancel or reset another event. A newly registered
    // zero-delay event belongs to the next tick, never a recursive loop.
    const last=this.serial
    while(this.events.length && this.events[0].due<=this.time && this.events[0].id<=last)
      this.events.shift()!.run()
  }
  reset(){
    this.events.length=0
    this.time=0
  }
}
