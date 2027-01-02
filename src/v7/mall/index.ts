import { buildMall } from './model.ts'
import { byId, paths, phoneToBridge, roomAt, rooms, seesShaft, storeToBridge, warmShaft } from './plan.ts'
import type { Area, Pose, Services, Mix } from '../shared/contract.ts'
import { crossing, seams } from '../shared/seams.ts'
import type { Mesh } from 'three'
import { gameplay } from './gameplay/index.ts'
import { pond } from './concourse/basin.ts'
import { random } from '../../galleria/kit.ts'

// A landing can be visible well outside its streaming radius. Keep the
// adjoining geometry through a quick turn, including the view in the wax.
const [ramp,lobby]=paths.J
const court=byId.foam
const street=court.doors.find(d=>d.o==='prom')!
const inCourt=(x:number,z:number)=>x>=court.l && x<=court.right && z>court.t-.45 && z<court.b
const [lx,ly,lz]=paths.L.at(-1)!
const sightline:NonNullable<Area['sightline']>=(id,{x,y,z})=>{
  switch(id){
    case 'J': // Extend the cone through both jambs at the ends of J.
      return Math.abs(y)<2.94 && Math.abs(z-lobby[2])<2.16+Math.max(0,x-lobby[0])*2.4/(lobby[0]-ramp[0])
    case 'K': // On the ground, the north gallery slab hides the high door.
      return (inCourt(x,z) && (y>.12 || z>court.t+6.5)) ||
        (y>-.12 && (storeToBridge(x,z) || phoneToBridge(x,z)))
    case 'L': // The return of the upper flight blocks the first two runs.
      return y>ly-.3 && x<lx+4.05 && z<lz+.1
    case 'N':return seesShaft(x,y,z)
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
  // From M2, only K and L can see down to this slab. Below their
  // shared landing the two sightlines point away from the covered
  // streets in between. Keep the soffits and upper casings intact.
  const k=seams.find(s=>s.id==='K')!,l=seams.find(s=>s.id==='L')!
  const under=root.children.filter(node=>{
    const mesh=node as Mesh
    if(!mesh.isMesh||mesh.matrixAutoUpdate)return false
    const {min,max}=mesh.geometry.boundingBox!
    return max.y<k.y-.16 && max.z<=k.z+.015 && min.z>=l.z-.015
  })
  let upstairs=false
  let reflected=0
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
    // J has a straight sprint to the open court. Stage the upper floor
    // before that door, but let it go when waiting at the west telephone.
    preload(id,{x,y,z},metres){
      if(id==='K')return metres<18 || inCourt(x,z) || (y>-.12 && (
        storeToBridge(x,z,11) || phoneToBridge(x,z,13.6) || Math.hypot(x-street.x,z-street.z)<14))
      if(id==='L')return y>.04 && metres<18
      if(id==='N' && warmShaft(x,y,z))return true
    },
    action:game.action,entered:game.entered,leave(){game.leave();rest()},locked:game.locked,canSave:game.canSave,
    update(f){
      game.update(f)
      leak(f)
      shops(f.dt,game.state)
      phone(f.dt,f.pose,game.state)
      animate.update(game.state,f.time,f.dt)
      loss+=(Number(!!ctx.save.areas.mall.backup)-loss)*(1-Math.exp(-f.dt*3.9))
    },
    prepareFrame(f){
      // Even a stationary camera can gain a landing in its reflection
      // between two draws when a hidden neighbour becomes ready.
      const next=(ctx.visible('M2')?1:0) | (ctx.visible('M−1')?2:0) | (ctx.visible('B−2')?4:0)
      if(next!==reflected){light.invalidate();reflected=next}
      if(upstairs===(f.pose.floor==='M2'))return
      upstairs=!upstairs
      for(const node of under)node.visible=!upstairs
    },
    render(f){
      const {hunter,cart}=game.state
      const status={time:f.time,drip,loss:Math.max(loss,game.state.loss),clay:f.clay,flash:f.flash,active:f.pose.floor==='M1',
        circuit:game.state.circuit,abandoned:cart.visible && ctx.save.flags.roller!==2,
        soles:hunter.visible?animate.soles:undefined,hunterYaw:hunter.yaw}
      light.update(ctx.camera,{...status,
        threat:hunter.visible?[hunter.x,0,hunter.z]:undefined,actor:cart.visible?[cart.x,0,cart.z]:undefined})
    },
    restore,dispose
  }
}
