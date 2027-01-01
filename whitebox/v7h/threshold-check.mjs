// Headless regression test for both one-way doors. No WebGL context required.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {build} from 'esbuild'

const dir=import.meta.dirname
const js=await build({
  stdin:{resolveDir:dir,contents:`export {threshold} from './threshold.js'
    export {Box3,Frustum,Matrix4,Vector3} from 'three'`},
  nodePaths:[resolve(dir,'../../node_modules')],
  bundle:true,platform:'node',format:'esm',write:false
})
const T=await import('data:text/javascript;base64,'+Buffer.from(js.outputFiles[0].contents).toString('base64'))
// Only sign paint needs a canvas. Keep the sign meshes in the visibility test.
globalThis.document={createElement(tag){
  assert.equal(tag,'canvas')
  return {getContext:()=>({fillRect(){},strokeRect(){},fillText(){}})}
}}

for(const kind of ['night','tide'])for(const [width,height] of [[320,640],[1024,768],[1560,400]]){
  const {scene,camera,seek,dispose,duration}=T.threshold(kind)
  const door=scene.getObjectByName('passage'),wall=scene.getObjectByName('infill')
  const aspect=width/height,label=kind+' '+width+'×'+height
  assert(door&&wall,label+' missing door or wall')
  let closed=false,swapTime
  for(let i=0;i<=Math.ceil(duration*120);i++){
    const t=i/120,at=label+' t='+t.toFixed(3)
    assert.equal(seek(t,aspect),wall.visible,at+' incorrect crossing signal')
    assert.notEqual(door.visible,wall.visible,at+' opening and infill must be mutually exclusive')
    if(camera.position.z>=0)assert(door.visible,at+' closed before the crossing')
    if(t>=3||closed)assert(wall.visible,at+' door stayed open or reappeared')
    if(wall.visible&&!closed){
      camera.updateMatrixWorld()
      const vp=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
      const frustum=new T.Frustum().setFromProjectionMatrix(vp)
      assert(camera.getWorldDirection(new T.Vector3()).z<0,at+' forced a turn before sealing')
      for(const g of [door,wall]){
        const bounds=new T.Box3().setFromObject(g,true)
        assert(!bounds.isEmpty()&&!frustum.intersectsBox(bounds),at+' '+g.name+' intersects the view during swap')
      }
      closed=true;swapTime=t
    }
  }
  assert(closed,label+' never sealed')
  // Rewind and back through the door, keeping the opening in frame.
  assert.equal(seek(0,aspect),false,label+' replay must start open')
  for(let i=0;i<=84;i++){
    assert.equal(seek(i/30,aspect,true),false,label+' sealed while looking at the opening')
    assert(door.visible&&!wall.visible)
  }
  assert(camera.position.z<0,label+' did not reach the other side')
  // At the very same instant, look forward and then back again.
  assert.equal(seek(2.8,aspect),true,label+' failed to seal on first off-screen frame')
  assert.equal(seek(2.8,aspect,true),true,label+' reopened on looking back')
  assert(wall.visible&&!door.visible)
  dispose()
  console.log(label+' sealed out of view at '+swapTime.toFixed(3)+'s')
}
