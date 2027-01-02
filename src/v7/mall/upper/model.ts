import * as T from 'three'
import { warmFloor, buildSlices, awaitAssets } from '../../shared/warm'
import type { Services } from '../../shared/contract'
import { batches } from '../batching'
import { staticSurvey } from '../solids'
import { lighting } from '../lighting'
import { printAtlas } from '../print'
import { hinges } from '../concourse/hides'
import { both } from '../concourse/hardware'
import { floorwalker } from '../effigy'
import { upperGeometry } from './geometry'
import { upperSite } from './solids'
import { screening, type Company } from './print-room'
import { cast } from './performers'
import { paintUpper } from './foyer/lettering'
import { receiver } from './foyer/box-office'
import { proofCarrier,lockerLeaf } from './foyer/shelters'
import { rollerMounts,drawRoller } from './auditorium'
import { hides,rooms,roomAt,phone,boothGlass } from './plan'
import { cells } from './probes'
import studio from '../../../../assets/v7/mall/upper/estelle.webp?url'
import baked from '../../../../assets/v7/mall/light/upper/m2.webp?url'
import environment from '../../../../assets/v7/mall/light/upper/environment.webp?url'
import projection from '../../../../assets/v7/mall/light/upper/projection.webp?url'
import manifest from '../../../../assets/v7/mall/light/upper/manifest.json'

export async function buildUpper(ctx:Services) {
  const {renderer,scene,field,mobile,hdr,progress}=ctx
  const prefetch=ctx.save.pose.floor!=='M2'
  const slice=buildSlices(ctx,prefetch)
  const budget=prefetch?5:8
  const root=new T.Group()
  root.name='M2'
  const batch=batches(root)
  const {part,kit}=batch
  const data=staticSurvey()
  progress('装配影院及二层商廊')
  let last=performance.now()
  for(const _ of upperGeometry(kit,data.survey)){
    if(performance.now()-last>budget){await slice();last=performance.now()}
  }
  await slice()
  const map=upperSite(data)
  kit.dynamic=true
  const doors=hides.filter(h=>h.kind==='locker').flatMap(h=>both.map(side=>({
    h,side,node:part('door:'+h.id+side,g=>lockerLeaf(g,side,h.id))
  })))
  function set(_slide:number,cabinet='',amount=0){
    map.set(0,cabinet,amount)
    for(const {h,side,node} of doors){
      const p=hinges(h,side,h.id===cabinet?amount:0)
      node.position.set(p.x,0,p.z)
      node.rotation.y=p.yaw
    }
  }
  set(0)
  const spools=rollerMounts.map((a,i)=>{
    const disk=part('projector:reel'+i,g=>drawRoller(g,a.feed))
    disk.position.set(a.x,a.y,a.z)
    return {...a,disk}
  })
  const carrier=part('M2/bride/reader',proofCarrier)
  const handset=part('booth2:handset',receiver)
  handset.position.set(phone[0],phone[1]+.175,phone[2]-.051)
  await slice()
  const animation=await floorwalker(root,part,slice,map.height)
  const prop=new T.Group()
  prop.position.copy(handset.position)
  const company:Company={actors:new T.Group(),ghosts:new T.Group(),phone:prop,...await cast(part,prop,slice)}
  await slice()
  for(const member of [...root.children]) {
    if(member.name.startsWith('players:'))company.actors.add(member)
    else if(member.name.startsWith('specimen:'))company.ghosts.add(member)
  }
  progress('冲印电影海报和票根')
  const contact=new Image()
  contact.src=studio
  try { await awaitAssets(contact.decode(),ctx.signal,'影楼样片') }
  catch(error){
    contact.removeAttribute('src')
    throw error
  }
  const print=await printAtlas(kit,mobile,(c,key,w,h)=>paintUpper(c,key,w,h,contact),ctx.signal,slice)
  // The registry cannot dispose an area until its factory resolves.
  // A failed upload may own just the sheet, a failed prime both plates.
  let light:Awaited<ReturnType<typeof lighting>>
  let cinema:ReturnType<typeof screening>
  function dispose(){
    cinema?.dispose()
    batch.dispose()
    print.dispose()
    print.image.width=print.image.height=1
    light?.dispose()
    root.clear()
  }
  try {
    progress('校准影厅照度')
    light=await lighting(renderer,scene,{
      signal:ctx.signal,prefetch,print,field,mobile,hdr,chartHeight:kit.map.height,lamps:kit.lampData,layout:batch.layout,
      upper:{baked,environment,manifest,projection,cells,rooms,roomAt,glass:boothGlass}
    })
    const variants=batch.finish(light)
    root.add(light.dust)
    cinema=screening(ctx,root,company,handset,carrier,light.solid,kit.lampData)
    const prepare=()=>warmFloor(ctx,root,variants,cinema.prepare)
    async function restore(){
      await light.restore()
      await prepare()
    }
    root.userData.bake=light.baked
    await prepare()
    root.updateMatrixWorld()
    return {root,map,set,light,animation,spools,cinema,restore,dispose}
  } catch(error) {
    dispose()
    throw error
  }
}
