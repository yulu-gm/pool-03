import type { Area, Services, Pose, Mix } from '../../shared/contract'
import { crossing } from '../../shared/seams'
import { byId, roomAt, rooms } from './plan'
import { buildUpper } from './model'
import { upperGame } from './game'
import { seesLanding, sightlines } from './visibility'

export async function create(ctx:Services):Promise<Area>{
  const {root,map,set,light,animation,spools,cinema,restore,dispose}=await buildUpper(ctx)
  const game=upperGame(ctx,map,set)
  const {state,gate}=game
  const visibility=sightlines(root,ctx.camera)
  let below=false
  const room=(p:Pose)=>roomAt(p.x,p.z)?.id??'M2'
  const publicExits=byId.film.doors.filter(d=>d.o==='lightTrap'||d.o==='filmExit')
  const titles=Object.fromEntries(rooms.map(r=>[r.id,r.title]))
  const ambient=(p:Pose):Mix=>{
    const id=room(p)
    const soft=/^(bride|diner|lightTrap|film)$/.test(id)
    const open=/^(promenade|food|boxOffice)$/.test(id)
    return {room:id,hum:id==='film'?.213:id==='kitchen'?.93:soft?.29:.61,
      reverb:id==='film'?.35:soft?.153:open?.485:.316,
      surface:soft?'carpet':id==='filmStore'?'concrete':'tile',outside:0,height:byId[id]?.h}
  }
  root.userData.game=game
  return {floor:'M2',root,blocks:map.blocks,supports:map.supports,dynamic:map.dynamic,ground:map.ground,nav:map.nav,
    titles,room,ambient,effects:state,boundary:crossing,recoverPosition:map.recoverPosition,
    prepareFrame(f){
      const open=ctx.visible('M1')
      if(below!==open){light.invalidate();below=open}
      visibility.prepareFrame(f)
      cinema.locate(f,gate,visibility.sees('film'))
    },
    // One can see the bridge through three doors from as far back as
    // the diner. A cold load at the first visible sliver is too late.
    // Keep it staged around the public loop, not in the seating bowl.
    preload(_id,p,distance){
      if(distance<11.8)return true
      const id=room(p)
      // Both aisles allow a full-speed exit. Start before the turn at
      // the east baffle too, without showing M1 through the solid wall.
      if(id==='film')return publicExits.some(d=>Math.hypot(p.x-d.x,p.z-d.z)<(d.o==='lightTrap'?6.2:4.5))
      return id!=='filmStore'
    },
    sightline:(id,p)=>seesLanding(id,p.x,p.z),
    action:game.action, locked:game.locked, canSave:game.canSave, entered:game.entered,
    update(f){
      game.update(f)
      animation.update(state,f.time,f.dt)
      for(const spool of spools)
        spool.disk.rotation.x=gate.turn[spool.bank]*(spool.feed?2.19:3.14)
    },
    leave(){game.leave();animation.update(state,0,0)},
    render(f){
      const {hunter}=state
      const y=hunter.visible?map.height(hunter.x,hunter.z):0
      light.update(ctx.camera,{time:f.time,drip:-1,loss:state.loss,clay:f.clay,flash:f.flash,
        active:f.pose.floor==='M2',circuit:state.circuit,abandoned:false,show:gate,
        threat:hunter.visible?[hunter.x,y,hunter.z]:undefined,hunterYaw:hunter.yaw,
        soles:hunter.visible?animation.soles:undefined})
      cinema.update(f,gate)
    },
    restore,dispose,
  }
}
