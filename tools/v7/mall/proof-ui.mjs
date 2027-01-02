// The bridal print reuses one of its two plates to photograph the hall.
// Check the actual render order and both surviving plates over a device reset.
import assert from 'node:assert/strict'
import {openGame} from '../browser.mjs'

for(const compat of [false,true]){
  const {page,browser,errors}=await openGame({query:'qa&entry=cinema'+(compat?'&compat=1':''),width:1024})
  try{
    const setup=await page.evaluate(async()=>{
      const q=window.__v7,r=q.lens.renderer,area=q.stage.active,{root}=area
      const print=root.getObjectByName('M2/bride/contact'),u=print.material.uniforms
      const solid=root.getObjectByName('booth2:base').material,player=solid.uniforms
      const shell=root.children.filter(n=>n.name==='upper:shell:boxOffice'&&n.material===solid)
      const draws=[],restored=[]
      function read(texture){
        const target=texture.renderTarget,{width,height}=target
        const pixels=new Uint8Array(4*width*height)
        r.readRenderTargetPixels(target,0,0,width,height,pixels)
        let sum=0,squares=0,covered=0
        for(let i=0;i<pixels.length;i+=4){
          const g=pixels[i+1]
          sum+=g
          squares+=g*g
          if(pixels[i+3])covered++
        }
        const green=sum/(width*height)
        return {width,covered,green,contrast:Math.sqrt(Math.max(0,squares/(width*height)-green*green))}
      }
      function observe(){
        // Optics replaces the renderer behind the proxy on restoration.
        const render=r.render
        r.render=function(scene,camera){
          const surface=r.getRenderTarget()
          if(camera.name.startsWith('M2/print/') && [352,512].includes(surface?.width)){
            const glass=player.tDetail.value
            if(glass===surface.texture)throw Error('Proof feedback loop')
            const rear=new Set()
            scene.traverseVisible(n=>{
              if(n.name==='upper:shell:boxOffice'&&n.material===solid)rear.add(n.geometry)
            })
            const draw={camera:camera.name,plate:surface.texture.uuid,glass:glass?.uuid??null,
              rear:!!shell.length&&shell.every(n=>rear.has(n.geometry)),
              mirroring:player.mirroring.value,glazing:player.glazing.value.y}
            const result=render.apply(this,arguments)
            // The next two draws consume and then overwrite this image.
            if(camera.name==='M2/print/glass')draw.image=read(surface.texture)
            draws.push(draw)
            return result
          }
          return render.apply(this,arguments)
        }
      }
      observe()
      r.getContext().canvas.addEventListener('webglcontextrestored',observe,{once:true})
      // The studio has no live mirror pass. The previous window and floor
      // textures stay cached, with both strengths switched off for this view.
      // Inspect this frame before a later lighting update can hide a leak.
      const renderArea=area.render
      area.render=function(frame){
        if(u.number.value>=0||area.room(frame.pose)!=='bride')return renderArea.call(this,frame)
        const n=draws.length,map=player.tDetail.value,floor=player.tReflection.value
        const vp=player.detailVP.value,saved=vp.clone(),plane=player.glazing.value.x
        const result=renderArea.call(this,frame)
        if(draws.length!==n)restored.push({
          windowWidth:map?.renderTarget.width??0,floorWidth:floor?.renderTarget.width??0,
          textures:player.tDetail.value===map&&player.tReflection.value===floor,
          projection:player.detailVP.value===vp&&vp.equals(saved)&&player.glazing.value.x===plane,
          strengths:[player.mirroring.value,player.glazing.value.y,player.polish.value]
        })
        return result
      }
      window.proofTest=()=>{
        const {gate}=root.userData.game
        const n=u.number.value
        const layers=n<0?[]:[read(u.picture.value),read(u.reflection.value)]
        return {n,layers,draws,restored,sample:gate.sample,canSave:area.canSave(),gl:r.getContext().getError()}
      }
      const initial=u.number.value
      // Aim directly at the flat print from the east stairs. All four
      // corners project onto the wall north of the studio doorway.
      const centre=root.worldToLocal(print.getWorldPosition(print.position.clone()))
      const east=q.views.eastLobby,dx=east.x-centre.x,dz=east.z-centre.z
      const wall=await q.shot({...east,yaw:Math.atan2(dx,dz),
        pitch:Math.atan2(centre.y-east.y-q.stats().eye,Math.hypot(dx,dz))},'clean')
      const ndc=print.getWorldPosition(print.position.clone()).project(q.lens.camera)
      const blocked=u.number.value
      await q.shot('studio','clean')
      const behind=u.number.value
      // Finish the stair's neighbour visibility grace period before seeding
      // the live mirror. Changing that neighbour invalidates the mirror cache.
      q.stage.stream(.21)
      await q.shot('tickets','clean')
      const windowStrength=player.glazing.value.y,hiddenDraws=draws.length
      const scene=await q.shot('samples','clean')
      return {initial,blocked,behind,hiddenDraws,windowStrength,action:scene.action,
        aimed:wall.room==='eastLink'&&wall.supported&&!wall.hit&&Math.hypot(ndc.x,ndc.y)<.01&&Math.abs(ndc.z)<1}
    })
    assert.equal(setup.initial,-1)
    assert(setup.aimed,'East stair camera must face the centre of the hidden print')
    assert.equal(setup.blocked,-1,'Proof exposed through the east stair wall')
    assert.equal(setup.behind,-1,'Unseen proof exposed behind the camera')
    assert.equal(setup.hiddenDraws,0,'Draws submitted for a hidden print')
    assert.equal(setup.windowStrength,compat?0:1,'Ticket window mirror setup')
    assert.match(setup.action,/翻看试拍样片/)
    const before=await page.evaluate(async()=>{
      const q=window.__v7
      q.start()
      q.invoke('action')
      for(let i=0;i<51;i++)q.step(1/60)
      q.pause()
      await new Promise(requestAnimationFrame)
      return window.proofTest()
    })
    const check=(s,repetitions)=>{
      assert.equal(s.gl,0)
      assert.equal(s.n,111)
      assert.equal(s.draws.length,3*repetitions,'Unexpected number of exposures')
      const [hall,booth,person]=s.draws.slice(-3)
      assert.equal(hall.camera,'M2/print/glass')
      assert.equal(booth.camera,'M2/print/camera')
      assert.equal(person.camera,booth.camera)
      assert.equal(hall.plate,person.plate)
      assert.notEqual(hall.plate,booth.plate)
      assert.deepEqual([hall.glass,booth.glass,person.glass],[null,hall.plate,null])
      assert.deepEqual([hall.mirroring,booth.mirroring,person.mirroring],[1,0,0])
      assert.deepEqual([hall.glazing,booth.glazing,person.glazing],[0,1,0])
      assert.deepEqual([hall.rear,booth.rear,person.rear],[true,true,false],'Keep the brass rail behind the reflected employee')
      assert(hall.image.green>2&&hall.image.contrast>2,'Blank reflected hall '+JSON.stringify(hall.image))
      assert.equal(s.restored.length,repetitions)
      assert.deepEqual(s.restored.at(-1),{
        windowWidth:repetitions===1&&!compat?384:0,floorWidth:repetitions===1?(compat?288:512):0,
        textures:true,projection:true,strengths:[0,0,0]
      },'Player mirror state after the proof exposure')
      const [a,b]=s.layers
      assert.equal(a.width,compat?352:512)
      assert.equal(b.width,a.width)
      assert(a.green>6&&a.green<180)
      assert(b.covered>.025*a.covered&&b.covered<.25*a.covered&&b.green>0)
    }
    check(before,1)
    assert(before.sample>2 && !before.canSave)
    await page.evaluate(()=>{
      const gl=window.__v7.lens.renderer.getContext(),ext=gl.getExtension('WEBGL_lose_context')
      gl.canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),250),{once:true})
      gl.canvas.addEventListener('webglcontextrestored',()=>window.proofRestored=true,{once:true})
      ext.loseContext()
    })
    await page.waitForFunction(()=>window.proofRestored&&!window.__v7.stats().lost&&
      document.body.dataset.mode==='paused',null,{timeout:30000})
    const after=await page.evaluate(async()=>{
      await window.__v7.shot('samples','clean')
      return window.proofTest()
    })
    check(after,2)
    assert.equal(before.sample,after.sample)
    assert.equal(after.canSave,false)
    after.layers.forEach((a,i)=>{
      const b=before.layers[i]
      assert.equal(a.covered,b.covered)
      assert(Math.abs(a.green-b.green)<.1,'Print changed after context restoration')
    })
    const back=await page.evaluate(async()=>{
      const q=window.__v7
      q.start()
      for(let i=0;i<180;i++)q.step(1/60)
      q.pause()
      await q.shot('cinema','clean')
      await q.shot('samples','tape')
      return window.proofTest()
    })
    check(back,2)
    assert(back.canSave && !back.sample)
    assert.deepEqual(back.layers,after.layers)
    assert.deepEqual(errors,[])
    console.log('M2 bridal proof',compat?'compat':'standard',{hall:before.draws[0].image,layers:before.layers},
      'hidden views, player mirrors, one exposure per device, interrupted lift and revisit OK')
  }finally{await browser.close()}
}
