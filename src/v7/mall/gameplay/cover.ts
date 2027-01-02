import type { Action, Frame, Pose } from '../../shared/contract.ts'
import { WALKER, type XZ } from '../../shared/space.ts'
import { hides, type Hide } from '../plan.ts'
import { angleDelta, at, dist, faces, mix, smooth, type Context } from './state.ts'

type Visit = {
  site:Hide; origin:XZ; entrance:XZ; exit:XZ; yaw:number; pitch:number
  stage:'in'|'stay'|'out'; t:number
}

// V7H fronts are measured upright feet positions. Align with the front
// before opening either leaf or lowering the lens below the table apron.
export function shelter({ctx,map,state}:Context,sites:Hide[]=hides) {
  let visit:Visit | undefined
  // A rotating door can catch a runner between two simulation frames.
  // Reserve both leaves' full swing, including the handles, in cabinet
  // space. The glove and toe reach .646 m beyond the actor's axis.
  function gap(h:Hide) {
    const who=state.hunter
    if(ctx.save.pose.floor!=='M2' || h.kind!=='locker' || !who.visible)return Infinity
    const dx=who.x-h.x,dz=who.z-h.z,c=Math.cos(h.a),s=Math.sin(h.a)
    const side=Math.abs(dx*c-dz*s),out=dx*s+dz*c
    return Math.hypot(Math.max(0,side-.70),Math.max(0,.39-out,out-.97))-.66
  }
  function clearance() {
    // Once latched, the pursuer can approach and inspect the cabinet.
    return visit && visit.stage!=='stay'?Math.max(0,gap(visit.site)):Infinity
  }
  function blocked(h:Hide) {
    if(gap(h)>=0)return false
    ctx.message('柜门被挡住了。',1.2)
    return true
  }
  function reset() {
    visit=undefined
    state.cover=state.cabinet=''
    state.hidden=state.witnessed=false
    state.angle=0
  }
  function action(p:Pose):Action | undefined {
    const v=visit
    if (v) {
      if(v.stage!=='stay')return
      const locker=v.site.kind==='locker'
      const back=!locker && faces(p,...v.entrance,.1)
      return {label:locker?'出柜':back?'原路退回':'从另一侧钻出', run(){
        if(visit!==v || v.stage!=='stay' || blocked(v.site))return
        if(back)v.exit=v.entrance
        v.t=0
        v.stage='out'
        ctx.emit({sound:locker?'locker':'cloth',at:[p.x,locker?1.1:.4,p.z]})
      }}
    }
    if(Math.abs(p.y)>.01)return
    for(const site of sites) {
      if(Math.hypot(p.x-site.x,p.z-site.z)>2.37 || !faces(p,site.x,site.z))continue
      for(const [i,entrance] of site.fronts.entries()) {
        if(dist(at(p),entrance)>.87)continue
        // The operator can approach right up to the lip (.31 m).
        // A pursuer's navigation radius is larger, so sweep the real body.
        let clear=true
        for(let j=0;j<=24;j++) {
          if(map.ground.hit(mix(p.x,entrance[0],j/24),mix(p.z,entrance[1],j/24))) {
            clear=false
            break
          }
        }
        if(!clear)continue
        const locker=site.kind==='locker'
        return {label:(locker?'躲进':'钻进')+site.name+(locker?'':'下'),run(){
          if(visit || dist(at(p),entrance)>.87 || blocked(site))return
          visit={site,entrance,exit:site.fronts[site.fronts.length-1-i],origin:at(p),
            yaw:p.yaw,pitch:p.pitch,t:0,stage:'in'}
          state.cover=site.id
          state.cabinet=locker?site.id:''
          ctx.emit({sound:locker?'locker':'cloth',at:[site.x,locker?1.1:.4,site.z]})
        }}
      }
    }
  }
  function update(f:Frame) {
    const v=visit
    if(!v)return
    const p=f.pose,h=v.site,locker=h.kind==='locker'
    const entering=v.stage==='in', leaving=v.stage==='out'
    const align=dist(v.origin,v.entrance)/2.4
    const duration=locker?1.63:1.07
    // Reverse the same curve to leave. Stop at the centre until E.
    v.t+=f.dt
    const t=entering?v.t-align:leaving?duration-v.t:duration
    const a=leaving?v.exit:v.entrance
    const u=smooth(locker?.44:.32,locker?1.18:duration,t)
    const j=align>0?smooth(0,align,v.t):1
    const peep=locker?.2*smooth(.92,1.36,t):0
    p.x=mix(entering?mix(v.origin[0],a[0],j):a[0],h.x,u)+peep*Math.cos(h.a)
    p.z=mix(entering?mix(v.origin[1],a[1],j):a[1],h.z,u)-peep*Math.sin(h.a)
    // Inside a locker the operator stands on the plinth, turns around,
    // and sees out between the third and fourth upper louvres.
    if(locker) {
      state.angle=smooth(0,.42,t)*(1-smooth(1.19,1.63,t))
      p.y=.15*smooth(.12,.63,u)
      f.eye=mix(WALKER.eye,1.531,smooth(.1,.92,u))
      if(entering) {
        const turn=smooth(.67,1.52,t)
        p.yaw=v.yaw+angleDelta(v.yaw,h.a+Math.PI+.12)*turn
        p.pitch=mix(v.pitch,0,turn)
      }
      state.hidden=u>.72
    } else {
      // The crawl envelope is 0.8 m. Stand only once the whole cylinder
      // is off the bench footprint, including the lower side gussets.
      f.eye=mix(WALKER.eye,.612,smooth(0,.33,t))
      // Raise the operator's gaze from the desk label to the far opening.
      // Once stopped they retain full look control and may turn back.
      if(entering)p.pitch=mix(v.pitch,.046,smooth(.21,.92,t))
      state.hidden=u>.58
    }
    if(entering && t>=duration) {
      v.stage='stay'
      if(locker)ctx.emit({sound:'locker',at:[h.x,1.1,h.z],gain:.54})
    }
    if(leaving && t<=0)reset()
  }
  return { action, update, reset, clearance, entrance:()=>visit?.entrance }
}
