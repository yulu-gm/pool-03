import * as T from 'three'
import { batches } from './batching'
import { warmFloor, buildSlices } from '../shared/warm'
import type { Services } from '../shared/contract'
import { geometry } from './geometry.ts'
import { staticSurvey, site } from './solids.ts'
import { lighting } from './lighting'
import { printAtlas } from './print.ts'
import { hides } from './plan.ts'
import { lockerLeaf, hinges } from './concourse/hides.ts'
import { gate, leaf, leafZ } from './concourse/cargo.ts'
import { both } from './concourse/hardware.ts'
import { figures } from './effigy'
import { stationMotion } from './shops/motion'
import { telephone } from './concourse/receiver'
import { droplet, pond } from './concourse/basin'

export async function buildMall(ctx: Services) {
  const { renderer, scene, field, hdr, mobile, progress } = ctx
  const prefetch=ctx.save.pose.floor!=='M1'
  const slice=buildSlices(ctx,prefetch)
  const root = new T.Group()
  root.name='M1'
  const staticData=staticSurvey()
  const batch=batches(root)
  const {part,meshes,kit}=batch
  // The same construction also runs under a live chase on the floor above.
  const budget=prefetch?5:9
  let last=performance.now()
  progress('装配商场')
  for (const _ of geometry(kit,staticData.survey)) {
    if(performance.now()-last>budget){await slice();last=performance.now()}
  }
  await slice()
  const map = site(staticData)
  // Dynamic groups can share the sign atlas but never allocate light charts.
  kit.dynamic=true
  const doors=both.map(side=>({side,node:part('cargo:'+side,g=>leaf(g,side))}))
  const lockers=hides.filter(h=>h.kind==='locker').flatMap(h=>both.map(side=>({
    h,side,node:part('door:'+h.id+side,g=>lockerLeaf(g,side,h.id))
  })))
  function poseDoors(slide:number, cabinet='', amount=0) {
    map.set(slide,cabinet,amount)
    for (const {node,side} of doors)node.position.set(gate.rail,0,leafZ(side,slide))
    for (const {node,side,h} of lockers) {
      const p=hinges(h,side,h.id===cabinet?amount:0)
      node.position.set(p.x,0,p.z)
      node.rotation.y=p.yaw
    }
  }
  poseDoors(0)
  await slice()
  const shops=stationMotion(part)
  const phone=telephone(part,meshes.find(m=>m.name==='phone:keypad')!.buffer)
  const bead=part('foam:drip',droplet)
  bead.position.set(pond.x,.39,pond.z)
  bead.visible=false
  const animate=await figures(root,part,slice)
  await slice()
  progress('冲印招牌和单据')
  const print = await printAtlas(kit,mobile,undefined,ctx.signal,slice)
  // The lettering sheet belongs to this floor, including a partial
  // upload before lighting has returned a lease to the caller.
  let light:Awaited<ReturnType<typeof lighting>>
  function dispose(){
    batch.dispose()
    print.dispose()
    print.image.width=print.image.height=1
    light?.dispose()
    root.clear()
  }
  try {
    progress('校准天窗与灯具')
    const options={signal:ctx.signal,prefetch,print,field,mobile,hdr,chartHeight:kit.map.height,lamps:kit.lampData,layout:batch.layout}
    light=await lighting(renderer,scene,options)
    const variants=batch.finish(light)
    root.add(light.dust)
    const prepare=()=>warmFloor(ctx,root,variants)
    async function restore(){
      await light.restore()
      await prepare()
    }
    progress('校准镜头')
    await prepare()
    root.updateMatrixWorld()
    root.userData.bake=light.baked
    return {root,map,poseDoors,light,dispose,restore,animate,phone,shops,bead}
  } catch(error) {
    dispose()
    throw error
  }
}
