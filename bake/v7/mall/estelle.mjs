// Make the in-world showroom proofs from the actual fitted dress, silk,
// backdrop and two working softboxes. This is a development-only photo
// session. The game consumes one small sheet, never four live cameras.
import { writeFile,mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { openGame } from '../../../tools/v7/browser.mjs'
import { origin } from '../../../src/v7/shared/world.ts'

const preview=process.argv.includes('--preview')
const dir=preview?'bake/tmp/v7-mall/estelle':'assets/v7/mall/upper'
const {browser,page,errors}=await openGame({query:'qa&entry=cinema&view=clean',width:1536})
try{
  const {uri,quality,edge}=await page.evaluate(async([ox,oy,oz])=>{
    const q=window.__v7, {lens,frame,stage}=q, {camera,renderer}=lens
    const quality=(await q.shot('studio','clean')).bake
    const paper=document.createElement('canvas')
    paper.width=1024
    paper.height=304
    const ctx=paper.getContext('2d',{alpha:false})
    const canvas=renderer.domElement
    ctx.imageSmoothingQuality='high'
    const frames=[
      // Camera XYZ, subject XYZ, vertical angle of view.
      [22.75,1.31,3.03, 24.47,1.11,4.23, 51],
      [24.47,1.24,.83, 24.47,1.10,4.23, 38],
      [25.27,1.76,2.83, 24.46,1.616,4.18, 31],
      [24.81,.79,2.58, 24.49,.716,3.96, 47],
    ]
    for(const [i,[x,y,z,u,v,w,fov]] of frames.entries()){
      camera.position.set(x+ox,y+oy,z+oz)
      camera.lookAt(u+ox,v+oy,w+oz)
      camera.fov=fov
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      for(const area of stage.registry.all())if(area.root.visible)area.prepareFrame?.(frame)
      for(const area of stage.registry.all())if(area.root.visible)area.render?.(frame)
      lens.cut()
      lens.draw(frame.time,1/60,0)
      const sw=canvas.height*256/304
      ctx.drawImage(canvas,(canvas.width-sw)/2,0,sw,canvas.height,256*i,0,256,304)
    }
    const data=ctx.getImageData(0,0,paper.width,paper.height).data
    let edge=0
    for(let i=4;i<data.length;i+=4)edge+=Math.abs(data[i+1]-data[i-3])
    if(renderer.getContext().getError()!==0)throw Error('Plate exposure failed')
    return {uri:paper.toDataURL('image/webp',.958),quality,edge}
  },origin.M2)
  assert.deepEqual(errors,[])
  assert.match(uri,/^data:image\/webp;base64,/)
  assert(edge>300000,'Underexposed proof sheet')
  if(!preview)assert.equal(quality,'final','Expose the display prints after the final M2 light bake')
  const bytes=Buffer.from(uri.split(',')[1],'base64')
  await mkdir(dir,{recursive:true})
  await writeFile(dir+'/estelle.webp',bytes)
  console.log(quality,'Estelle 4 × 256 × 304',bytes.length,'bytes',dir)
} finally {await browser.close()}
