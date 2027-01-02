// Optical and mechanical checks use the real player, gate clock, audio,
// projection renderer and map. Pose changes are camera marks only. Never
// write a story flag, actor transform or frame number from a test.
import assert from 'node:assert/strict'
import { mkdir,writeFile } from 'node:fs/promises'
import { k } from '../../../src/galleria/kit.ts'
import { openGame } from '../browser.mjs'
import { lens, upperViews } from '../../../src/v7/mall/upper/views.ts'
import { byId, film, hides } from '../../../src/v7/mall/upper/plan.ts'
import { track, gaze, screenAt } from './take.mjs'

const images=process.argv.includes('--images'),frames=[]
const out=process.env.OUT||'bake/tmp/v7-mall/upper'
if(images)await mkdir(out,{recursive:true})
const {page,browser,errors}=await openGame({width:Number(process.env.WIDTH)||(images?1280:864),
  query:'qa&entry=cinema'})
const mark=pose=>page.evaluate(p=>window.__v7.shot(p,'clean'),pose)
const report=()=>page.evaluate(()=>{
  const q=window.__v7,root=q.stage.active.root
  const {gate}=root.userData.game
  const spools=root.children.filter(n=>n.name.startsWith('projector:reel')).map(n=>n.rotation.x)
  return {...q.stats(),gate,spools,flags:q.save.flags,mall:q.save.areas.mall,
    reader:root.getObjectByName('M2/bride/reader').rotation.x,
    lens:root.getObjectByName('M2/projector/shutter').position.x,canSave:q.stage.active.canSave()}
})
async function press(label,key='KeyX'){
  assert.match((await report()).action??'',label)
  await page.evaluate(code=>{
    const q=window.__v7
    q.picture('clean')
    q.start()
    const stop=event=>{
      if(event.code!==code)return
      q.pause()
      removeEventListener('keyup',stop)
    }
    addEventListener('keyup',stop)
  },key)
  await page.keyboard.press(key)
  assert.equal((await report()).mode,'paused')
}

// Step at 60 Hz between the held exposures. Every cue is still issued by
// the programme, including the pending third bell on either side of pause.
async function run(seconds,{until=false,wake=false,seek=''}={}){
  return page.evaluate(async({seconds,until,wake,seek})=>{
    const q=window.__v7,{stage}=q, {root}=stage.active, {gate,state}=root.userData.game
    const actor=root.getObjectByName('floorwalker')
    const ground=stage.ground(), p=q.save.pose
    const relays=[],bells=[],steps=new Set()
    let dt=until?seconds-gate.time:seconds, sight=false, gap=Infinity, index=0
    q.picture('clean')
    q.start()
    while(dt>1e-7) {
      const sub=Math.min(dt,1/60), bell=gate.bells
      const old=[state.circuit.high,state.circuit.z,state.circuit.drop]
      q.step(sub,[0,wake&&!index?-.035:0])
      index++
      dt-=sub
      if(gate.bells>bell)bells.push([gate.bells,gate.time,!!q.save.flags.film])
      const {low,high,z,drop}=state.circuit
      if(drop===1 && (old[0]!==high||old[1]!==z||!old[2]))relays.push([low,high,z])
      if(!Number.isFinite(ground.floor(p.x,p.z,p.y))||
         ground.hit(p.x,p.z,p.y,q.frame.eye<.93?.80:1.75))throw Error('Operator collision '+JSON.stringify(p))
      if(state.hunter.visible){
        const {x,z}=state.hunter,y=actor.position.y
        if(!actor.visible||Math.abs(ground.floor(x,z,y)-y)>.0001||ground.hit(x,z,y,2.1,.316))
          throw Error('Invalid pursuer support '+[x,y,z])
        steps.add(y)
        gap=Math.hypot(p.x-x,p.z-z)
        sight=ground.sight([p.x,p.z],[x,z],p.y+q.frame.eye,false,y+1.586)
      }
      if(seek==='door' && sight && gap<9 && gap>5 && state.phase==='hunt')break
      if(seek==='close' && sight && gap<2.8 && state.phase==='hunt')break
      if(seek==='caught' && state.phase==='caught')break
      if(seek==='safe' && state.phase==='idle')break
    }
    q.pause()
    await new Promise(requestAnimationFrame)
    return {relays,bells,steps:[...steps],sight,gap,y:actor.position.y,phase:state.phase,
      pose:{...p},hunter:{...state.hunter},frames:index}
  },{seconds,until,wake,seek})
}

// Run the clock with the screen completely off to one side. Catch up
// directly to the live frame on the first glimpse through each doorway,
// even when the operator is several metres inside the film vault.
async function throughDoor(time,repeat,room,x,z){
  const away={...upperViews.cinema,yaw:upperViews.cinema.yaw+Math.PI/2}
  await mark(away)
  const before=await page.evaluate(()=>window.__v7.stage.active.root
    .getObjectByName('M2/film/screen').material.uniforms.number.value)
  const cues=await run(time,{until:true})
  const pose=lens(x,z,film.centre[0],film.centre[2],film.centre[1])
  const sampled=await page.evaluate(async pose=>{
    const q=window.__v7,root=q.stage.active.root,r=q.lens.renderer,render=r.render
    const plate=root.getObjectByName('M2/film/screen'),u=plate.material.uniforms
    const hidden=u.number.value
    let passes=0
    r.render=function(scene,camera){
      if(camera.name==='M2/print/camera')passes++
      return render.apply(this,arguments)
    }
    try{
      const s=await q.shot(pose,'clean')
      return {hidden,passes,number:u.number.value,frame:root.userData.game.gate.frame,room:s.room,
        visible:plate.visible,valid:!s.hit && s.supported && !s.lost && r.getContext().getError()===0}
    }finally{r.render=render}
  },pose)
  const n=Math.floor(time*24)
  assert.deepEqual(sampled,{hidden:before,passes:repeat?2:1,number:n,frame:n,room,visible:true,valid:true},
    'Film did not catch up in '+room+' '+JSON.stringify(sampled))
  console.log('Screen through',room,'frame',n,'passes',sampled.passes)
  return cues
}

async function expose(id,view,zoom=1){
  const start=await report()
  const pose=typeof view==='string'?upperViews[view]:view??start.pose
  const records=[]
  for(const mode of ['clean','tape','clay']){
    const sample=await page.evaluate(async({id,pose,mode,zoom,neon})=>{
      const q=window.__v7,s=await q.shot(pose,mode,zoom)
      if(Math.abs(q.lens.camera.projectionMatrix.elements[5]*.63707-zoom)>.0002)
        throw Error('Unexpected DV focal length')
      const {root}=q.stage.active,game=root.userData.game
      const plate=root.getObjectByName(game.gate.sample?'M2/bride/contact':'M2/film/screen')
      const u=plate.material.uniforms,gl=q.lens.renderer.getContext()
      const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight, data=new Uint8Array(w*h*4)
      // Read back the actual final pixels. Include the dark screen mask
      // and a separate audience/aisle sample below it.
      q.lens.cut()
      q.lens.draw(q.frame.time,1/60,q.stage.active.ambient(s.pose).outside)
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data)
      // Measure what the actual tread lamps add to the moving shoe. Hold
      // camera, exposure and clock fixed and restore before photographing.
      let riser
      if(mode==='clean' && (id==='side-step'||id==='centre-step')){
        const lamps=root.getObjectByName('runner:sole-1').children[0].material.uniforms
        const rgb=lamps.riserPower.value,power=rgb.clone(),off=new Uint8Array(data.length)
        const redraw=()=>{
          q.lens.cut()
          q.lens.draw(q.frame.time,1/60,q.stage.active.ambient(s.pose).outside)
        }
        try {
          rgb.setScalar(0)
          redraw()
          gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,off)
        }finally{
          rgb.copy(power)
          redraw()
        }
        let peak=0,area=0,outside=0
        for(let i=0;i<data.length;i+=4){
          const delta=data[i]-off[i]
          if(delta<4)continue
          const x=i/4%w/w,y=Math.floor(i/4/w)/h
          if(x<.28||x>.70||y<.21||y>.65)outside++
          area++
          peak=Math.max(peak,delta)
        }
        riser={sources:lamps.risers.value.filter(a=>a.w>0).length,area,peak,outside,pixels:w*h}
      }
      function meter(x0,x1,y0,y1,stride=3){
        let count=0,total=0,sq=0
        for(let y=Math.floor(y0*h);y<y1*h;y+=stride)for(let x=Math.floor(x0*w);x<x1*w;x+=stride){
          const i=(y*w+x)*4,v=(data[i]+2*data[i+1]+data[i+2])*.25
          count++;total+=v;sq+=v*v
        }
        return {avg:total/count,contrast:Math.sqrt(Math.max(0,sq/count-(total/count)**2))}
      }
      // These framed views use the same lens and sight marks on every
      // run. Coordinates start at bottom left. Average the *whole* small
      // patches so tape noise, single hot pixels and thin stripes cannot
      // stand in for a legible mask or a boot distinct from the steps.
      let light
      if(id==='on-the-rake'){
        const face=meter(.475,.505,.567,.631,1)
        light={face:face.avg,features:face.contrast,leader:meter(.572,.627,.668,.805,1).avg,
          boot:meter(.470,.486,.180,.207,1).avg,tread:meter(.53,.59,.180,.207,1).avg}
      }else if(id==='cross-aisle'){
        light={left:meter(.526,.542,.19,.23,1).avg,right:meter(.577,.589,.19,.23,1).avg,
          carpet:meter(.645,.686,.19,.23,1).avg}
      }else if(id==='west-aisle'||id==='east-aisle'){
        // The DV lens shifts the shoes and pools towards the bottom.
        // Compare the lifted heel with a patch beside it at the same
        // depth. Stay on the flat carpet, clear of bulbs and stair trim.
        const patch=(raw,dv)=>meter(...(mode==='tape'?dv:raw),1).avg
        light=id==='west-aisle'?{
          heel:patch([.497,.505,.376,.386],[.498,.506,.364,.375]),
          door:patch([.47,.49,.368,.386],[.47,.49,.355,.372]),
          floor:patch([.539,.557,.271,.286],[.546,.565,.254,.27]),
          shoulder:patch([.484,.489,.49,.504],[.482,.487,.491,.506]),
          wall:meter(.469,.476,.47,.506,1).avg,
          farSleeve:patch([.5285,.5325,.478,.497],[.532,.5365,.477,.497]),
          jamb:patch([.5345,.5375,.479,.497],[.5385,.542,.478,.497]),
          face:meter(.504,.514,.53,.548,1).avg
        }:{
          door:patch([.444,.472,.256,.282],[.442,.47,.238,.264]),
          far:patch([.465,.489,.317,.333],[.465,.489,.3,.315]),
          floor:patch([.413,.438,.188,.21],[.408,.432,.167,.188])
        }
        // Read the projecting EXIT from the approach, before turning.
        // Require illuminated red ink in all four parts of the stencil.
        // A bright jamb or the edge of the flush sign is insufficient.
        const west=id==='west-aisle', tape=mode==='tape'
        const [left,right,base,top]=west
          ? tape?[.478,.521,.64,.663]:[.48,.519,.628,.648]
          : tape?[.437,.492,.617,.645]:[.443,.493,.606,.631]
        function stencil(pixels){
          const quarters=[0,0,0,0]
          for(let y=Math.ceil(base*h);y<top*h;y++)for(let x=Math.ceil(left*w);x<right*w;x++){
            const p=(y*w+x)*4, red=pixels[p]
            if(red>100 && red-pixels[p+1]>28 && red-pixels[p+2]>42)
              quarters[Math.floor(4*(x/w-left)/(right-left))]++
          }
          return 400*Math.min(...quarters)/(w*h*(right-left)*(top-base))
        }
        light.exitCoverage=stencil(data)
        if(mode==='clean' && s.bake==='final'){
          // The escape sets the house dimmer to .57. Test complete loss
          // separately. A permanently emissive sign must fail this test.
          const faces=[]
          let loss
          root.traverse(node=>{
            if(!node.isMesh || !['film:wall','upper:shell:film'].includes(node.name))return
            const {paper,chart,position}=node.geometry.attributes
            if(!paper)return
            for(let i=0;i<position.count;i++){
              if(paper.getW(i)!==neon || Math.abs(position.getZ(i)+11.2)>1.1)continue
              loss??=node.material.uniforms.loss
              if(chart.getY(i)!==1 || loss!==node.material.uniforms.loss)throw Error('Broken EXIT feed')
              faces.push([chart,i])
            }
          })
          if(faces.length!==24)throw Error('Expected six EXIT faces')
          const saved=loss.value,control=new Uint8Array(data.length)
          function battery(on){
            for(const [chart,i] of faces)chart.setY(i,+on)
            for(const chart of new Set(faces.map(([chart])=>chart)))chart.needsUpdate=true
          }
          function read(reset){
            if(reset)q.lens.cut()
            q.lens.draw(q.frame.time,reset?1/60:0,q.stage.active.ambient(s.pose).outside)
            gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,control)
            return stencil(control)
          }
          try{
            loss.value=1
            light.backup=read(true)
            battery(false)
            light.disconnected=read(false)
          }finally{
            battery(true)
            loss.value=saved
            light.restored=read(true)
          }
        }
      }else if(id==='third-bell'||id==='second-show'){
        // The DV lens shifts the shoulders towards the bottom corners.
        // Use the vinyl just below each shoulder, above the date display.
        const [lo,hi]=mode==='tape'?[.209,.228]:[.222,.237]
        const shoulder=x=>meter(x,x+.1,lo,hi,1).avg-meter(x,x+.1,.135,.155,1).avg
        light={leftLift:shoulder(.125),rightLift:shoulder(.775)}
      }
      // Count separate illuminated nosings, not the total brightness
      // of the picture. A full blackout must still permit a descent.
      let treads=0,prev=false
      for(let y=0;y<.24*h;y++){
        let lit=false
        for(let x=Math.floor(w*.34);x<.66*w;x++){
          const i=(y*w+x)*4
          if(data[i]>120&&data[i+1]>60&&data[i]>data[i+2]*1.36){lit=true;break}
        }
        if(lit&&!prev)treads++
        prev=lit
      }
      const mask=Math.abs(meter(.312,.362,.47,.63).avg-meter(.632,.682,.47,.63).avg)
      let hash=0
      for(let i=0;i<data.length;i+=100)hash=Math.imul(hash^data[i+1],16777619)
      return {hash,treads,mask,light,riser,number:u.number.value,mirror:u.mirror.value,
        plate:!!u.picture.value?.renderTarget,ghost:!!u.reflection.value?.renderTarget,
        visible:plate.visible,centre:meter(.405,.595,.46,.64),seat:meter(.16,.84,.03,.245),
        whole:meter(.04,.96,.04,.96),error:gl.getError(),gate:game.gate,s,
        collision:q.stage.ground().hit(pose.x,pose.z,pose.y,s.eye<.93?.8:1.75)?.id}
    },{id,pose,mode,zoom,neon:k.neon})
    const {s,gate}=sample
    assert.deepEqual([s.pose,s.eye,s.game,gate],[pose,start.eye,start.game,start.gate],'Frame drift '+id)
    assert(!sample.collision&&s.supported&&!s.lost&&sample.error===0,'Collision / GL '+id+' '+sample.collision)
    if(process.env.FINAL)assert.equal(s.bake,'final')
    if(sample.riser){
      console.log('Tread light',id,sample.riser)
      const {sources,area,peak,outside,pixels}=sample.riser
      assert(sources>0 && sources<=4)
      if(s.bake==='final' && pixels>=400000){
        assert(area>pixels*.00006 && peak>=10,'Foot missed the tread light '+id)
        assert(outside===0,'Tread light affected the scene away from the boots '+id)
      }
    }
    if(gate.time>=0||gate.sample){
      if(mode!=='clay'){
        assert(sample.plate && sample.visible,'Missing exposure '+id)
        assert.equal(sample.number,gate.sample?111:gate.frame)
        assert.equal(sample.ghost,!!gate.sample||gate.take==='repeat')
        assert.equal(sample.mirror>0,sample.ghost)
      }else assert(!sample.visible)
    }
    if(mode!=='clay' && ['third-bell','second-show','last-pair'].includes(id)){
      assert(sample.treads>=5,'Descending route is dark '+id+' '+mode+' '+sample.treads)
      assert(sample.mask<16,'Projector scattered over the picture mask '+id+' '+mode+' '+sample.mask)
    }
    if(sample.light){
      const l=sample.light
      const note=id+' '+mode+' '+Object.entries(l).map(([k,v])=>k+'='+v.toFixed(1)).join(' ')
      console.log('Auditorium 8-bit luma',note)
      // Clay suppresses projection and changes albedo. Intermediate
      // lighting solves can lack a separate screen bounce altogether.
      if(mode!=='clay' && s.bake==='final'){
        if(id==='on-the-rake'){
          assert(l.leader>16 && l.face-l.leader>12 && l.features>14,'Lost mask against the leader '+note)
          assert(l.tread-l.boot>(mode==='tape'?2.5:8),'Boot merged with stair '+note)
        }else if(id==='cross-aisle'){
          assert(l.carpet-Math.max(l.left,l.right)>(mode==='tape'?8:12),'Lost both legs on the carpet '+note)
        }else if(id==='west-aisle'||id==='east-aisle'){
          assert(l.exitCoverage>2,'EXIT is unreadable along the flat aisle '+note)
          if(mode==='clean')assert(l.backup>2 && l.disconnected===0 && l.restored>2,'Check EXIT battery and lettering '+note)
          assert(l.floor>28 && l.floor<160 && l.door<160,'Lost aisle lamp gradation '+note)
          const background=id==='west-aisle'?l.heel:l.far
          assert(l.door-background>(mode==='tape'?4:8),'Flat route too dark to read '+note)
          if(id==='west-aisle'){
            assert(l.shoulder-l.wall>(mode==='tape'?7:15) && l.shoulder<l.face,'Lost shoulder or mask '+note)
            assert(l.jamb-l.farSleeve>(mode==='tape'?14:16),'Far sleeve merged with door '+note)
          }
        }else{
          const lift=Math.min(l.leftLift,l.rightLift)
          assert(lift>(mode==='tape'?3:8),'Front seat shoulders lost in blackout '+note)
          assert(Math.max(l.leftLift,l.rightLift)<(mode==='tape'?22:44),'Cloth washes out the screen '+note)
        }
      }
    }
    const file=id+'-'+mode+'.jpg'
    if(images){
      await page.locator('#finder').screenshot({path:out+'/'+file,quality:95,animations:'disabled'})
      frames.push({file,pose,zoom,eye:s.eye,room:s.room,phase:s.game.phase,cover:s.game.cover,
        hunter:s.game.hunter,circuit:s.game.circuit,gate,treads:sample.treads,mask:sample.mask,size:s.size,time:s.time,bake:s.bake})
    }
    records.push(sample)
  }
  const [clean]=records
  assert.equal(new Set(records.map(s=>s.hash)).size,3,id+' camera modes indistinguishable')
  console.log(id,clean.s.room,clean.s.game.phase,'frame',clean.number,'centre',clean.centre.avg.toFixed(2),
    'seat',clean.seat.avg.toFixed(2),'contrast',clean.whole.contrast.toFixed(2))
  return clean
}

try {
  for(const site of hides)for(const [i,front] of site.fronts.entries()){
    const {x,z,name,id}=site
    await mark(lens(...front,x,z,1.56))
    await press(new RegExp(name))
    await run(1.83)
    const inside=await report()
    assert(inside.game.hidden && inside.game.cover===id && !inside.canSave)
    assert(Math.abs(inside.eye-(site.kind==='locker'?1.531:.612))<.0001)
    if(i===0)await expose(id)
    await press(/出柜|从另一侧钻出/,'KeyE')
    await run(1.85)
    const outside=await report(),end=site.fronts[site.fronts.length-1-i]
    assert(Math.hypot(outside.pose.x-end[0],outside.pose.z-end[1])<.001)
    assert(!outside.game.cover&&!outside.hit&&outside.canSave)
  }
  await mark('samples')
  const flat=await report()
  assert(flat.canSave && !flat.flags.film && flat.reader< -1.55)
  await press(/翻看试拍样片/)
  await run(.85)
  const lifted=await report()
  assert(!lifted.canSave && lifted.mall.portrait && !lifted.flags.film && lifted.reader>-.3)
  await expose('proof-reader')
  await run(3)
  const lowered=await report()
  assert.equal(lowered.reader,flat.reader)
  assert(lowered.canSave && lowered.mall.portrait && !lowered.gate.sample)
  const start=await mark('cinema')
  assert.equal(start.action,'放映试片')
  const idle=await expose('house-ready')
  const first=await report()
  assert.equal(first.gate.time,-1)
  // Use the actual optical zoom from the cross aisle. This keeps the
  // two performances in register and the picture nearly rectangular.
  const middle=lens(0,-14.258,0,-23.8,3.45,.9)
  const portrait=id=>expose(id,middle,2.57)
  for(const repeat of [false,true]){
    await mark('cinema')
    const prior=await report()
    await press(repeat?/重放第三声铃/:/放映试片/)
    const seen=await report()
    assert.equal(seen.gate.take,repeat?'repeat':'first')
    assert(!seen.canSave&&seen.gate.time>=0&&seen.gate.time<.4)
    // Resting fingertips before the second bell, followed by the lift.
    const rested=await run(39.5/24,{until:true})
    if(!repeat)assert.equal((await portrait('employee')).number,39)
    const a=await run(1.89,{until:true})
    assert.deepEqual([...rested.bells,...a.bells].map(([b,,f])=>[b,f]),[[1,repeat],[2,repeat]])
    const prep=await report()
    assert(prep.gate.dim>.94&&prep.gate.shutter>.94)
    await throughDoor(54.5/24,repeat,'filmStore',13.52,-20.32)
    for(const n of [59,65]){
      await run((n+.5)/24,{until:true})
      assert.equal((await portrait((repeat?'again-':'first-')+n)).number,n)
    }
    await run(3.095,{until:true})
    const held=await report()
    assert.equal(held.gate.bells,2)
    assert.equal(!!held.flags.film,repeat)
    assert.deepEqual(held.spools.map((angle,i)=>angle!==prior.spools[i]).sort(),[false,false,true,true])
    const hand=await portrait(repeat?'other-hand':'reach')
    assert.equal(hand.number,74)
    assert(hand.centre.contrast>6)
    const stable=await report()
    assert.deepEqual(stable.gate,held.gate)
    assert.deepEqual(stable.spools,held.spools)
    const b=await throughDoor(75.5/24,repeat,'lightTrap',-9.972,-9.774)
    assert.equal(b.bells.length,1)
    assert.equal(b.bells[0][0],3)
    assert(b.bells[0][1]>=3.12&&b.bells[0][1]<3.14&&b.bells[0][2])
    const frame=await report()
    assert(frame.flags.film&&!frame.canSave && (!!frame.mall.projection===repeat))
    assert.equal(frame.lens,repeat?-first.gate.lens:first.gate.lens)
    const wide=await expose(repeat?'second-show':'third-bell','cinema')
    assert.equal(wide.number,75)
    assert(wide.seat.avg<idle.seat.avg*.78 && wide.centre.contrast>8,'No change in auditorium lighting')
    assert.equal((await portrait(repeat?'again-75':'first-75')).number,75)
    await run(87.5/24,{until:true})
    assert.equal((await portrait(repeat?'again-87':'first-87')).number,87)
    await throughDoor(4.58,repeat,'filmExit',9.382,-10.922)
    const answer=await portrait(repeat?'witness':'receiver')
    assert.equal(answer.number,109)
    assert(answer.centre.contrast>9&&answer.hash!==hand.hash)
    if(!repeat){
      await expose('screen-light','stalls')
      await expose('house-dark','orchestra')
      await expose('running-reel','projectionist')
    }else await expose('changeover','spools')
    await run(6.19,{until:true})
    await mark('cinema')
    const end=await report()
    assert(end.canSave && end.mall.projection && end.gate.frame===-1 && end.gate.bells===3)
    assert.equal(!!end.mall.replay,repeat)
    assert.equal(end.action,'重放第三声铃')
  }

  // First step after the completed print wakes the west approach. The
  // pursuer must pass the trap and climb the rake to this camera mark.
  const r=await run(.93,{wake:true})
  assert.equal(r.phase,'warning')
  await expose('house-relays')
  const u=await run(.69)
  assert.deepEqual([...r.relays,...u.relays].map(([,x,z])=>[x,z]),
    [-4.8,0,4.8].flatMap(x=>[[x,-12.4],[x,-19.6]]))
  await expose('last-pair')
  const shots=[]
  for(const key of ['door','close']){
    const h=await run(21,{seek:key})
    shots.push(h)
    console.log('Sight',key,h.phase,h.gap,h.steps,h.hunter)
    assert(h.hunter.visible&&h.sight&&h.phase==='hunt')
    const {pose:p,hunter:v}=h
    const aimed=lens(p.x,p.z,v.x,v.z,h.y+1.28,p.y)
    const chase=await expose(key==='door'?'trap-approach':'on-the-rake',aimed)
    assert(chase.gate.dowser===1 && Math.abs(chase.gate.dim-.57)<.001 && chase.gate.shutter<.01)
    if(key==='door'){
      await run(.102)
      await expose('side-step',lens(-6.04,-14.22,-7.25,-14.98,1.00,.9))
    }else{
      await expose('centre-step',lens(1.35,-14.28,-.23,-12.91,1.49,.9))
    }
    await mark(p)
  }
  const hit=await run(4,{seek:'caught'})
  assert.equal(hit.phase,'caught')
  assert(shots[0].gap>shots[1].gap&&shots[1].gap<=2.8)
  assert(new Set([...shots.flatMap(h=>h.steps),...hit.steps]).size>=8,'No ascent')
  const safe=await run(2,{seek:'safe'})
  assert.equal(safe.phase,'idle')
  assert(!safe.hunter.visible)
  const recovered=await report()
  assert(recovered.canSave&&recovered.flags.film&&recovered.mall.replay&&!recovered.hit)

  // The next encounter begins on the same landing where the first ends.
  // Walk there from the screen. A grace period on a cached but inactive
  // floor used to elapse only after walking past the entire trigger.
  await run(7.2)
  await mark(lens(0,-20,0,-23.8,3.45))
  const door=(id,to)=>{
    const d=byId[id].doors.find(d=>d.o===to)
    return [d.x,d.z]
  }
  const returnLog=await page.evaluate(async stops=>{
    const q=window.__v7,{stage}=q,p=q.save.pose,upper=stage.active,mall=q.save.areas.mall
    const dt=1/60
    function step(x,z){
      q.step(dt,[x,z])
      const g=stage.ground()
      if(g.hit(p.x,p.z,p.y)||!Number.isFinite(g.floor(p.x,p.z,p.y)))throw Error('L foot collision')
    }
    q.start()
    let strides=0
    for(const stop of stops){
      const path=upper.nav.route([p.x,p.z],stop)
      for(const [x,z] of path.slice(1))while(Math.hypot(x-p.x,z-p.z)>.0001){
        if(++strides>900)throw Error('Blocked on return to L')
        const k=Math.min(1,4.3*dt/Math.hypot(x-p.x,z-p.z))
        step(k*(x-p.x),k*(z-p.z))
      }
    }
    q.pause()
    await stage.prepare()
    q.start()
    step(0,-.055)
    if(p.floor!=='M1'||!mall['chase.upper.0'])throw Error('No escape from cinema')
    for(let i=0;i<25/dt;i++)step(0,0)
    const visits=[]
    for(const reload of [false,true]){
      if(reload){
        q.pause()
        stage.registry.unload('M2')
        await stage.prepare()
        q.start()
      }
      step(0,.065)
      if(p.floor!=='M2'||(stage.active===upper)===reload)throw Error('Unexpected M2 instance')
      visits.push(stage.active.root.userData.game.state.phase)
      step(0,-.065)
      if(p.floor!=='M1'||mall['chase.upper.1'])throw Error('L reversal spent the next encounter')
    }
    q.pause()
    return {strides,visits}
  },[door('film','filmExit'),door('filmExit','eastLink'),[19.25,-6.25],[19.25,-6.99]])
  assert.deepEqual(returnLog.visits,['warning','warning'])
  console.log('East landing after cinema, cached and reloaded',returnLog)

  // Repeat the escape from the start of the print with a fresh session.
  // Fixed substeps give a reproducible pose on the carpet. Do not set
  // the hunter transform, light circuit or gate clock by hand.
  await page.reload({waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.__v7,null,{timeout:100000})
  let from=screenAt
  for(const [to,view] of [[58.4,'west-aisle'],[60.5,'cross-aisle'],[63.8,'east-aisle']]){
    const pass=await page.evaluate(async({track,gaze,screenAt,from,to})=>{
      const q=window.__v7,p=q.save.pose
      let t=from
      function sample(list){
        const i=list.findIndex(a=>a[0]>t)
        const a=list[i-1],b=list[i],r=(t-a[0])/(b[0]-a[0]),k=list===gaze?r*r*(3-2*r):r
        return [a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]
      }
      if(t===screenAt){
        const [x,z]=sample(track)
        await q.shot({floor:'M2',x,z,y:0,yaw:0,pitch:.4},'tape')
      }
      q.start()
      if(t===screenAt)q.invoke('action')
      while(t<to-1e-6){
        const dt=Math.min(1/120,to-t)
        t+=dt
        const [u,v]=sample(track),[yaw,pitch]=sample(gaze)
        p.yaw=yaw*Math.PI/180
        p.pitch=pitch*Math.PI/180
        q.step(dt,[u-p.x,v-p.z])
        if(Math.hypot(u-p.x,v-p.z)>.002)throw Error('Cross aisle blocked at '+t)
      }
      q.pause()
      return q.stats()
    },{track,gaze,screenAt,from,to})
    assert.equal(pass.game.phase,'hunt')
    assert(pass.game.hunter.visible && pass.room==='film')
    await expose(view)
    from=to
  }
  if(images)await writeFile(out+'/upper.json',JSON.stringify(frames,null,2)+'\n')
  assert.deepEqual(errors,[])
  console.log('Both projector banks, print, relays, stepped pursuit and six shelter fronts OK')
}finally{await browser.close()}
