import { buildMall } from './model.ts'
import { byId, paths, roomAt, rooms } from './plan.ts'
import type { Area, Pose, Services, Mix } from '../shared/contract.ts'
import { crossing } from '../shared/seams.ts'
import { gameplay } from './gameplay/index.ts'
import { pond } from './concourse/basin.ts'
import { random } from '../../galleria/kit.ts'

// A landing can be visible well outside its streaming radius. Keep the
// adjoining geometry through a quick turn, including the view in the wax.
const [ramp,lobby]=paths.J
const court=byId.foam, watch=byId.watch
const sightline:NonNullable<Area['sightline']>=(id,{x,y,z})=>{
  switch(id){
    case 'J': // Extend the cone through both jambs at the ends of J.
      return Math.abs(y)<2.94 && Math.abs(z-lobby[2])<2.16+Math.max(0,x-lobby[0])*2.4/(lobby[0]-ramp[0])
    case 'K': // Both the bridge and the floor below see the high doorway.
      return x>court.l-1.8 && x<court.right+1.8 && z>court.t-1.8 && z<court.b
    case 'N': // The stairwell is visible from across the arcade until the watch shop.
      return z>watch.t-1.8 && z<court.t+2 && x>watch.l-1.8 && x<watch.right+1.8
    default:return false
  }
}

export async function create(ctx:Services):Promise<Area> {
  const {root,map,poseDoors,light,dispose,restore,animate,phone,shops,bead}=await buildMall(ctx)
  const room=(p:Pose)=>{
    if (p.y>1.2)return p.x>0?'L':'K'
    if (p.y<-.12)return p.x<0?'M':'N'
    return roomAt(p.x,p.z)?.id ?? (p.x< -40?'ramp':'L')
  }
  function ambient(p:Pose):Mix {
    const id=room(p)
    const big=['foam','store','east','phone','K'].includes(id)
    const back=/Link|alley|stockRun|ramp/.test(id)
    return {room:id, height:id==='foam'||id==='K'||id==='east'?9.7:byId[id]?.h??p.y+3.78,
      reverb:big?.69:back?.33:.23,hum:big?.51:back?.88:.73,
      outside:id==='foam'||id==='east'?.88:.06,
      surface:/^[KMNL]$/.test(id)?'metal':back?'concrete':/books|arcade|disc/.test(id)?'carpet':'tile'}
  }
  const titles=Object.fromEntries(rooms.map(r=>[r.id,r.title]))
  const game=gameplay(ctx,map,poseDoors)
  root.userData.game=game
  const rng=random(3194)
  let drip=-1.14, nextDrip=5.78
  function leak(f:Parameters<Area['update']>[0]){
    if(!f.active || f.dt<=0)return
    const before=drip
    drip+=f.dt
    if(drip>=nextDrip){
      drip=-.4
      nextDrip=3.7+9.8*rng()
    }else if(before<0&&drip>=0&&Math.hypot(f.pose.x-pond.x,f.pose.z-pond.z)<19){
      ctx.emit({sound:'drip',at:[pond.x,pond.y,pond.z]})
    }
    const fall=Math.sqrt(2*(.39-pond.y)/9.81)
    bead.visible=drip>=-fall && drip<0
    if(bead.visible)bead.position.y=.39-4.905*(fall+drip)**2
  }
  // A streamed neighbour can be visible through J or an open well before
  // it owns the player. Also retire any actors still in view on departure.
  function rest(){
    bead.visible=false
    phone(0,ctx.save.pose,game.state)
    shops(0,game.state)
    animate.update(game.state,0,0)
  }
  rest()
  let loss=0
  return {
    floor:'M1',root,blocks:map.blocks,supports:map.supports,dynamic:map.dynamic,
    room,titles,ambient,boundary:crossing,sightline,nav:map.nav,ground:map.ground,effects:game.state,
    action:game.action,entered:game.entered,leave(){game.leave();rest()},locked:game.locked,canSave:game.canSave,
    update(f){
      game.update(f)
      leak(f)
      shops(f.dt,game.state)
      phone(f.dt,f.pose,game.state)
      animate.update(game.state,f.time,f.dt)
      loss+=(Number(!!ctx.save.areas.mall.backup)-loss)*(1-Math.exp(-f.dt*3.9))
    },
    render(f){
      const {hunter,cart}=game.state
      const status={time:f.time,drip,loss:Math.max(loss,game.state.loss),clay:f.clay,flash:f.flash,
        circuit:game.state.circuit,abandoned:cart.visible && ctx.save.flags.roller!==2,
        soles:hunter.visible?animate.soles:undefined,hunterYaw:hunter.yaw}
      light.update(ctx.camera,{...status,
        threat:hunter.visible?[hunter.x,0,hunter.z]:undefined,actor:cart.visible?[cart.x,0,cart.z]:undefined})
    },
    restore,dispose
  }
}
