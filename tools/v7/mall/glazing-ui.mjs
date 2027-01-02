// The two street reflections borrow the pool target. Exercise both
// directions of the clip, rapid cuts, hidden views and low-memory mode.
import assert from 'node:assert/strict'
import { openGame } from '../browser.mjs'

async function verify(compat){
  const {page,browser,errors}=await openGame({width:960,query:'qa&view=clean'+(compat?'&compat=1':'')})
  try{
    const result=await page.evaluate(async lowMemory=>{
      const q=window.__v7, {lens}=q, {renderer}=lens
      const gl=renderer.getContext(), w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
      const u=q.stage.active.root.getObjectByName('foam:basin').material.uniforms
      const passes=[]
      const render=renderer.render.bind(renderer)
      renderer.render=(scene,camera)=>{
        const target=renderer.getRenderTarget()
        if(u.mirroring.value && target?.width===384)passes.push(camera.position.toArray())
        render(scene,camera)
      }
      async function shot(pose,mode='clean'){
        passes.length=0
        const s=await q.shot(pose,mode)
        if(s.hit||!s.supported||s.lost)throw Error('Invalid check '+JSON.stringify(s.pose))
        return {pose:s.pose,bake:s.bake,glazing:u.glazing.value.toArray(),wet:u.wet.value,
          image:u.tDetail.value?.uuid??'',pass:passes.at(-1),count:passes.length,error:gl.getError()}
      }
      function sample(enabled){
        u.glazing.value.y=enabled
        lens.cut()
        lens.draw(q.frame.time,1/60,.06)
        const pixels=new Uint8Array(w*h*4)
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
        if(gl.getError()!==gl.NO_ERROR)throw Error('Failed to read street reflection')
        return pixels
      }
      const a=await shot('glass')
      const off=sample(0),on=sample(a.glazing[1])
      let peak=0,changes=0
      for(let i=1;i<on.length;i+=4){
        const d=Math.abs(on[i]-off[i])
        if(d>=4)changes++
        peak=Math.max(peak,d)
      }
      const pan=await shot({...a.pose,x:a.pose.x+.56,yaw:-1.073})
      const b=await shot('north')
      const away=await shot({...a.pose,yaw:Math.PI})
      const clay=await shot('glass','clay')
      const pool=await shot('drip')
      const inside=await shot({...a.pose,x:-15.65,z:-12.90,yaw:Math.PI*.73})
      const front=await shot('glazing')
      const office=await shot('phone')
      // In RGBA8 a one-code jump in contact lighting can turn into a
      // conspicuous dark pixel after exposure. Alternate both alleys and
      // compare successive sensor buffers with camera, clock and EV reset.
      let repeatPeak=0
      if(lowMemory)for(let i=0;i<16;i++){
        const s=await shot(i%2?'north':'glass')
        if(s.error||s.count||s.image||s.wet||s.glazing[1])throw Error('Unexpected mirror in repeat '+i)
        const first=sample(0),next=sample(0)
        for(let j=0;j<first.length;j++)
          repeatPeak=Math.max(repeatPeak,Math.abs(next[j]-first[j]))
      }
      return {a,pan,b,away,clay,pool,inside,front,office,peak,changes,repeatPeak,err:gl.getError()}
    },compat)
    const {a,pan,b,away,clay,pool,inside,front,office,peak,changes}=result
    if(process.env.FINAL)assert.equal(a.bake,'final')
    for(const s of [a,pan,b,away,clay,pool,inside,front,office]){
      assert.equal(s.error,0)
      if(compat){
        assert(!s.count&&!s.image&&!s.wet&&!s.glazing[1])
      }else{
        assert.equal(s.image,a.image)
        if(s===pool)assert(s.wet===1 && !s.glazing[1] && s.count)
        else if(s===away||s===clay||s===office)assert(!s.count&&!s.wet&&!s.glazing[1])
        else {
          assert(s.count && s.glazing[1]>.99 && !s.wet,JSON.stringify(s))
          // The reflected eye changes sides with the operator. Compare
          // its world Z against the surveyed pane, not a fixed snapshot.
          const level=s===b?-27.813:-11.813
          assert(Math.abs(s.glazing[0]-level)<1e-5)
          assert(Math.abs(s.pass[2]-(6.25+2*level-s.pose.z))<.01)
        }
      }
    }
    if(compat){
      assert.equal(changes,0)
      assert(result.repeatPeak<4,'Unstable 8-bit contact lighting: '+result.repeatPeak)
      console.log('16 repeated alley views, max RGB difference',result.repeatPeak)
    }
    else {
      assert(a.image && changes>1400 && peak>=14,JSON.stringify({peak,changes}))
      assert(Math.abs(pan.pass[0]-a.pass[0]-.56)<.01)
    }
    assert.equal(result.err,0)
    assert.deepEqual(errors,[])
    console.log(compat?'Compatibility':'Desktop',a.bake,'glazing',{changes,peak},'two streets, shop interior, pan, cut to water, hidden views OK')
  } finally {await browser.close()}
}
await verify(false)
await verify(true)
