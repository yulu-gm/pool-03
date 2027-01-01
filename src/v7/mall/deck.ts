import type { Area, Factory, Pose, Services } from '../shared/contract'
import { Ground } from '../shared/body'
import { crossing } from '../shared/seams'
import { navigation } from '../shared/navigation'
import { buildDeck } from './adjacent'
import { screening } from './projection'
import { stationBlocks } from './stations'
import { service } from './service'
import { directory } from './directory'
import { warmDraws } from '../shared/warm'
import { nextFrame } from '../shared/optics'
import { Mesh, MeshBasicMaterial, type Object3D } from 'three'

async function create(ctx:Services,floor:'M2'|'M−1'):Promise<Area> {
  const study=buildDeck(floor)
  const {root,blocks,supports,rooms,bounds,anchors}=study
  if(floor==='M−1')blocks.push(...stationBlocks())
  const ground=new Ground(study),nav=navigation(ground,bounds)
  const titles=Object.fromEntries(rooms.map(r=>[r.id,r.title+' · 白模']))
  const room=(p:Pose)=>rooms.find(r=>p.x>=r.l&&p.x<=r.right&&p.z>=r.t&&p.z<=r.b)?.id??floor
  const cinema=floor==='M2'?screening(ctx,study):undefined
  await nextFrame()
  const game=floor==='M−1'?await service(ctx,root,{ground,nav}):undefined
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
  function dispose(){removeSigns();cinema?.dispose();game?.dispose();study.dispose()}
  return {floor,root,blocks,supports,room,titles,nav,ground,effects:game?.state,boundary:crossing,
    // The food court, pass and dining room doors line up with K.
    sightline:(id,p)=>id==='K' && p.z< -11 && p.x> -19 && p.x< -10,
    arrive:(id:string)=>{
      const [x,z]=anchors[id]
      return {floor,x,z,y:0,yaw:Math.PI/2,pitch:-.07}
    },
    ambient(p){
      const id=room(p), soft=id==='film'||id==='bride',wide=id==='promenade'||id==='market'
      return {room:id,height:rooms.find(r=>r.id===id)?.h,hum:soft?.29:.67,reverb:soft?.17:wide?.54:.31,outside:0,
        surface:soft?'carpet':floor==='M2'?'tile':'concrete'}
    },
    action:p=>cinema?.action(p)??game?.action(p),
    locked:game?.locked,canSave:game?.canSave,
    entered(via){
      if(via==='K')ctx.save.flags.view=1
      game?.entered(via)
    },
    update(f){cinema?.update(f);game?.update(f)},
    leave(){cinema?.leave();game?.leave()},
    restore,dispose}
}
export const upper:Factory=async ctx=>create(ctx,'M2')
export const basement:Factory=async ctx=>create(ctx,'M−1')
