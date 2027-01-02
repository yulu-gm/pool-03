import assert from 'node:assert/strict'
import { openGame } from '../browser.mjs'

// Compare the same camera with every static draw restored. Exercise the
// live mirrors too, using a backwards clock to invalidate cached passes.
const {page,browser,errors}=await openGame({query:'qa&entry=balcony&view=clean',width:768})
try {
  const results=await page.evaluate(async()=>{
    const q=window.__v7, {lens,stage}=q, renderer=lens.renderer, gl=renderer.getContext()
    const names=Object.keys(q.views).filter(k=>q.views[k].floor==='M2')
    names.push('landingK','K','L','mezzanine','court')
    const rows=[],length=gl.drawingBufferWidth*gl.drawingBufferHeight*4
    const a=new Uint8Array(length), b=new Uint8Array(length)
    for(const name of names){
      if(!q.views[name])continue
      const s=await q.shot(name,'clean')
      if(s.hit||!s.supported||s.lost)throw Error('Unsafe view '+name)
      // Finish the previous camera's 150 ms visibility grace period
      // independent of the display refresh and the cost of the shot.
      stage.stream(.21)
      const layers=[...stage.registry.all()].filter(o=>o.root.visible)
      for(const layer of layers)layer.prepareFrame?.(q.frame)
      const omitted=layers.flatMap(o=>o.root.children.filter(m=>m.isMesh&&!m.matrixAutoUpdate&&!m.visible))
      const outside=stage.active.ambient(s.pose).outside
      // Use the same halves of the exposure and sensor ping-pong targets
      // for all four comparisons, including the repeated full-scene control.
      function view(data){
        for(let pass=0;pass<2;pass++){
          renderer.info.reset()
          lens.cut()
          lens.draw(q.frame.time,1/60,outside)
        }
        gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,data)
        if(gl.getError()!==0)throw Error('Readback failed')
        return {...renderer.info.render}
      }
      function draw(full,data){
        for(const m of omitted)m.visible=full
        for(const d of [1,0]){
          renderer.info.reset()
          for(const layer of layers)layer.render?.({...q.frame,time:q.frame.time+d})
        }
        const mirrors={...renderer.info.render}, main=view(data)
        return {calls:main.calls+mirrors.calls,triangles:main.triangles+mirrors.triangles}
      }
      // Let the neighbour's lighting uniforms settle after a floor
      // switch. Its cached mirror can outlive the previous camera.
      draw(true,b)
      const before=draw(true,a), control=difference()
      const after=draw(false,b)
      function difference(){
        let delta=0, peak=0
        for(let i=0;i<length;i+=4) {
          const diff=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))
          if(diff>1)delta++
          peak=Math.max(diff,peak)
        }
        return {delta,peak}
      }
      const reflection=difference()
      // Mips can sample beyond a skirting board if a mirror sees an
      // occluded room from below the floor. Restore only the main draws
      // while holding both reflection textures identical, then compare.
      for(const m of omitted)m.visible=true
      view(a)
      for(const m of omitted)m.visible=false
      rows.push({name,...difference(),control:control.delta,mirror:reflection.delta,peakMirror:reflection.peak,
        removed:omitted.length,tri:before.triangles,now:after.triangles,calls:before.calls,culled:after.calls})
    }
    return rows
  })
  console.table(results)
  const total=key=>results.reduce((v,r)=>v+r[key],0)
  console.log('Camera + reflections',total('tri'),'->',total('now'),'triangles,',
    total('calls'),'->',total('culled'),'calls,',total('delta'),'direct pixels,',total('mirror'),'reflection pixels >1/255')
  assert(results.length>=37)
  assert.equal(total('control'),0,'Identical scene redraw was unstable')
  assert.equal(total('delta'),0,'Missing geometry in the main camera')
  for(const r of results)assert(r.mirror<.002*768*576 && r.peakMirror<48,'Inspect mirror at '+r.name)
  assert(total('now')<total('tri')*.86,'No significant reduction in hidden draws')
  assert.deepEqual(errors,[])
}finally{await browser.close()}
