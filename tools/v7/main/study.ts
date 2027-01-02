import * as T from 'three'
import {stock} from '../../../src/v7/app/resources'
import {layer} from '../../../src/v7/app/layer'
import {graphics,optics,type View} from '../../../src/v7/app/camera'
import {build} from '../../../src/v7/main/office'
import {build as flights} from '../../../src/v7/main/flights'
const canvas=document.querySelector('canvas')!
const renderer=graphics(canvas,false),scene=new T.Scene()
async function start(){
  const materials=await stock()
  const camera=optics(renderer,false,materials.tNoise)
  const cam=camera.cam
  const ambience={bed:'office' as const,wet:.12,decay:.65,gain:.18}
  const layers=await Promise.all([
    layer({id:'L0',bake:'office',build,ambience},materials,false),
    layer({id:'flights',bake:'flights',build:flights,ambience},materials,false)
  ])
  for(const l of layers)scene.add(l.root)
  const point=new T.Vector3()
  function take([x,y,z,tx,ty,tz]:number[],view:View,off=0){
    cam.position.set(x-43,y,z);cam.lookAt(tx-43,ty,tz);cam.updateMatrixWorld(true)
    for(const l of layers){
      l.u.clay.value=+(view==='clay')
      l.u.localEye.value.set(x,y,z)
      l.u.failure.value=+(off>0)
      l.u.branch.value[0]=1
      for(let i=1;i<7;i++)l.u.branch.value[i]=i>6-off?.003:1
    }
    camera.cut()
    renderer.info.reset()
    renderer.setRenderTarget(camera.base)
    renderer.render(scene,cam)
    camera.draw(4,1/60,view)
    return {gpu:renderer.info.render,resources:renderer.info.memory}
  }
  await camera.warmup()
  console.log(JSON.stringify(layers.map(l=>l.stats)))
  Object.assign(window,{take})
}
start().catch(e=>console.error(e.message,e.stack))
