import type { Area, Factory, Pose, Services } from '../shared/contract'
import { Ground } from '../shared/body'
import { crossing } from '../shared/seams'
import { rifts } from '../shared/world'
import { navigation } from '../shared/navigation'
import { buildDeck } from './adjacent'
import { stationBlocks } from './stations'
import { service } from './service'
import { directory } from './directory'
import { warmDraws } from '../shared/warm'
import { nextFrame } from '../shared/optics'
import { Mesh, MeshBasicMaterial, type Object3D } from 'three'

export const basement:Factory=async(ctx:Services):Promise<Area>=>{
  const floor='M−1'
  const study=buildDeck(floor)
  const {root,blocks,supports,rooms,bounds,anchors}=study
  blocks.push(...stationBlocks())
  const ground=new Ground(study),nav=navigation(ground,bounds)
  const titles=Object.fromEntries(rooms.map(r=>[r.id,r.title+' · 白模']))
  const room=(p:Pose)=>rooms.find(r=>p.x>=r.l&&p.x<=r.right&&p.z>=r.t&&p.z<=r.b)?.id??floor
  await nextFrame()
  const game=await service(ctx,root,{ground,nav})
  const removeSigns=directory(study)
  root.userData.game=game
  const samples=new Map<string,Object3D>()
  root.traverse(node=>{
    if(!(node instanceof Mesh))return
    const m=node.material
    const key=m instanceof MeshBasicMaterial ? m.map?'print':m.vertexColors?'pawn':'machine':'study'
    if(!samples.has(key))samples.set(key,node)
  })
  const restore=()=>warmDraws(ctx,Array.from(samples.values()))
  await restore()
  function dispose(){removeSigns();game?.dispose();study.dispose()}
  return {floor,root,blocks,supports,room,titles,nav,ground,effects:game?.state,boundary:crossing,
    resumeRoom:ctx.save.flags.repair?undefined:rifts.dispatch.to,
    arrive:(id:string)=>{
      const [x,z]=anchors[id]
      return {floor,x,z,y:0,yaw:Math.PI/2,pitch:-.07}
    },
    ambient(p){
      const id=room(p), wide=id==='market'
      return {room:id,height:rooms.find(r=>r.id===id)?.h,hum:.67,reverb:wide?.54:.31,outside:0,
        surface:'concrete'}
    },
    action:p=>game?.action(p),
    locked:game?.locked,canSave:game?.canSave,
    entered(via){
      game?.entered(via)
    },
    update(f){game?.update(f)},
    leave(){game?.leave()},
    restore,dispose}
}
