import type { Group } from 'three'
import type { State } from '../gameplay/state'

type Surface = (x:number,z:number)=>number
const blend=(a:number,b:number,t:number)=>a+(b-a)*t
const ease=(t:number)=>t*t*t*(10+t*(6*t-15))

// shoe() has a 302 mm welt and a squared-off heel. Test the entire
// footprint and leave room for the nose of a riser light in front.
export function footing(height:Surface) {
  let x=0,z=0,c=1,u=0,rx=0,rz=0
  function level(d:number,lateral=0) {
    const a=x+(d+.058)*u+lateral*c,b=z+(d+.058)*c-lateral*u
    const h=height(a,b)
    if(height(a-rx,b-rz)===h&&height(a-rx,b+rz)===h&&
       height(a+rx,b-rz)===h&&height(a+rx,b+rz)===h)return h
  }
  // Search outward before narrowing the stance at the cross aisle.
  const shifts=[.038,.075,.11,.14,-.042,.18,.21,.24]
  const before={d:0,y:0,side:0},after={d:0,y:0,side:0}
  function land(p:typeof before,d:number,side:number) {
    p.side=0
    for(let i=0;i<=20;i++) {
      const at=d+(i%2?1:-1)*Math.ceil(i/2)*.022
      const h=level(at)
      if(h!==undefined){p.d=at;p.y=h;return}
    }
    // A quarter-turn at the cross-aisle can leave the shoe parallel to
    // the edge. A small sideways adjustment puts it on a single tread.
    for(let i=0;i<=14;i++)for(const offset of shifts) {
      const at=d+(i%2?1:-1)*Math.ceil(i/2)*.031
      const shift=Math.sign(side)*offset
      const h=level(at,shift)
      if(h!==undefined){p.d=at;p.y=h;p.side=shift;return}
    }
    p.d=d
    p.y=height(x+(d+.058)*u,z+(d+.058)*c)
  }
  return (foot:Group,h:State['hunter'],elevation:number,wave:number,activity:number,dt:number,previous:number,side:number)=>{
    c=Math.cos(h.yaw)
    u=Math.sin(h.yaw)
    x=h.x+side*c
    z=h.z-side*u
    // The luminaire hoods project 36 mm down the aisle (world -Z).
    rx=.201*Math.abs(u)+.081*Math.abs(c)
    rz=.158*Math.abs(c)+.078*Math.abs(u)+.042
    const last=foot.position.x,prior=foot.position.z,base=previous+foot.position.y
    // Shorten contact time on the rake while retaining the same 810 mm
    // footfall cadence and contralateral arm timing.
    const stance=.39
    const travel=(wave+.75+stance/2)%1
    foot.rotation.x=0
    land(before,(stance/2-travel)*1.62*activity,side)
    if(travel<=stance){
      foot.position.x=side+before.side
      foot.position.z=before.d
      foot.position.y=.08+before.y-elevation
    }else{
      // Project the last and next fixed contacts along the heading. Keep
      // the toe still until it has cleared the riser, then swing through.
      const t=(travel-stance)/(1-stance)
      land(after,(1+stance/2-travel)*1.62*activity,side)
      const lift=Math.sin(t*Math.PI)*activity,progress=ease(t)
      foot.position.x=side+blend(before.side,after.side,progress)
      foot.position.z=blend(before.d,after.d,progress)
      foot.position.y=.08+blend(before.y,after.y,t*t*(3-2*t))-elevation+lift*(.22+.19*(1-lift))
      foot.rotation.x=.224*Math.cos(t*Math.PI)*lift
    }
    // Steer can reverse in mid-swing. Bound retargeting in the shoe's
    // fore-aft and lateral axes, and in absolute elevation.
    if(Number.isFinite(previous)){
      const bound=dt*7
      foot.position.x=Math.max(last-dt*2.8,Math.min(last+dt*2.8,foot.position.x))
      foot.position.z=Math.max(prior-bound,Math.min(prior+bound,foot.position.z))
      foot.position.y=Math.max(base-dt*4-elevation,Math.min(base+dt*4-elevation,foot.position.y))
      // When turning in place the stride phase stops before its swing
      // weight fades. Settle onto the tread under the actual sole,
      // provided all four corners clear the projecting lamp hood.
      if(h.speed===0 && activity<.25){
        const pad=level(foot.position.z,foot.position.x-side)
        if(pad!==undefined){
          foot.rotation.x=0
          foot.position.y=Math.max(pad+.08,base-dt*4)-elevation
        }
      }
    }
    // A change of direction can put a corner of the swinging shoe over
    // a tread outside its predicted path. Constrain the sole once more.
    const d=foot.position.z+.058
    const a=x+d*u+(foot.position.x-side)*c,b=z+d*c-(foot.position.x-side)*u
    rx=.164*Math.abs(u)+.077*Math.abs(c)
    rz=.164*Math.abs(c)+.077*Math.abs(u)
    const top=Math.max(height(a-rx,b-rz),height(a+rx,b-rz),height(a-rx,b+rz),height(a+rx,b+rz))
    const angle=foot.rotation.x
    const drop=.08*Math.cos(angle)+(angle>0?.21:-.094)*Math.sin(angle)
    foot.position.y=Math.max(foot.position.y,top+drop-elevation)
  }
}
