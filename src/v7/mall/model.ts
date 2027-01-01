import * as T from 'three'
import { Joinery,k,type Batch } from '../../galleria/kit.ts'
import { materialWarmup } from '../../materialWarmup'
import { nextFrame } from '../shared/optics'
import { warmDraws } from '../shared/warm'
import type { Services } from '../shared/contract'
import { geometry, chartLayout } from './geometry.ts'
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

type Surface = 'glass' | 'solid' | 'foliage'
type Element = { buffer: T.BufferGeometry; material: Surface; parent: T.Group; name: string }

export async function buildMall(ctx: Services) {
  const { renderer, camera, scene, target, field, hdr, mobile, progress } = ctx
  const root = new T.Group()
  root.name='M1'
  const staticData=staticSurvey()
  const meshes:Element[]=[]
  let layout=0
  let parent = root
  function collect(q:Batch,glass:boolean) {
    const buffer=new T.BufferGeometry()
    for(const [name,data,stride] of [
      ['position',q.pos,3],['normal',q.normals,3],['uv',q.uv,2],['paper',q.material,4],['chart',q.light,2]
    ] as const)buffer.setAttribute(name,new T.Float32BufferAttribute(data,stride))
    buffer.setIndex(new T.Uint16BufferAttribute(q.ix,1))
    buffer.computeBoundingBox()
    buffer.computeBoundingSphere()
    const material = glass?'glass':q.tag.startsWith('cloth:')||
      q.material.some((v,i)=>i%4===3 && v===k.leaf)?'foliage':'solid'
    meshes.push({buffer,material,parent,name:q.tag})
  }
  const kit=new Joinery((batch,glass)=>{
    if(!kit.dynamic && !glass)layout=chartLayout(layout,batch)
    collect(batch,glass)
  })
  let last=performance.now()
  progress('装配商场')
  for (const _ of geometry(kit,staticData.survey)) {
    if(performance.now()-last>9){await nextFrame();last=performance.now()}
  }
  await nextFrame()
  const map = site(staticData)
  // Dynamic groups can share the sign atlas but never allocate light charts.
  kit.dynamic=true
  function part(tag:string, draw:(g:Joinery)=>void) {
    parent = new T.Group()
    parent.name=tag
    kit.group(tag)
    draw(kit)
    kit.group('end')
    const result=parent
    parent=root
    root.add(result)
    return result
  }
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
  await nextFrame()
  const shops=stationMotion(part)
  const phone=telephone(part,meshes.find(m=>m.name==='phone:keypad')!.buffer)
  const bead=part('foam:drip',droplet)
  bead.position.set(pond.x,.39,pond.z)
  bead.visible=false
  const animate=await figures(root,part,nextFrame)
  await nextFrame()
  progress('冲印招牌和单据')
  const print = await printAtlas(kit,mobile)
  progress('校准天窗与灯具')
  const options={print,field,mobile,hdr,chartHeight:kit.map.height,lamps:kit.lampData,layout}
  const light = await lighting(renderer,scene,options)
  for (const {buffer,material,name,parent} of meshes) {
    const mesh=new T.Mesh(buffer,light[material])
    mesh.name=name
    mesh.matrixAutoUpdate=false
    parent.add(mesh)
  }
  root.add(light.dust)
  const warm=materialWarmup(renderer,scene,camera,target,[light.solid,light.glass,light.foliage],mobile)
  async function prepare(){
    // Upload the sign sheet on its own frame, including after restoration.
    // Avoid tasking the first visible draw with both shaders and mipmaps.
    if(renderer.getContext().isContextLost())return
    renderer.initTexture(print)
    await nextFrame()
    const fine=warmDraws(ctx,[light.dust])
    while(!renderer.getContext().isContextLost() && !warm.prepare()){
      progress('校准镜头   '+warm.progress())
      await nextFrame()
    }
    await fine
  }
  async function restore(){
    warm.invalidate()
    await light.restore()
    await prepare()
  }
  await prepare()
  root.updateMatrixWorld()
  root.userData.bake=light.baked
  root.userData.labels=kit.plates.size
  root.userData.triangles=meshes.reduce((count,m)=>count+m.buffer.index!.count/3,0)
  function dispose(){
    for(const {buffer} of meshes)buffer.dispose()
    meshes.length=0
    print.dispose()
    print.image.width=print.image.height=1
    light.dispose()
    root.clear()
  }
  return {root,map,poseDoors,light,dispose,restore,animate,phone,shops,bead}
}
