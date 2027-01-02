// node tools/v7/main/stride-test.mjs
// Build the local game first for --play. Optional --win [--low] selects
// the Windows budgets on this host. --base uses a prior dist/base.html.
// --spot isolates the reach near both walls. --images saves selected
// clean/DV/clay views and --film writes a 60 Hz sequence for review.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {modules} from '../import.mjs'
import {launch,local,errors} from '../browser.mjs'
const flag=name=>process.argv.includes('--'+name)
const base=flag('base'),win=flag('win'),low=flag('low')
const out='checks/v7/stride'+(flag('spot')?'-spot':'')+(base?'-base':'')+(win?'-win':'')+(low?'-low':'')
mkdirSync(out,{recursive:true})
const report=(name,value)=>writeFileSync(out+'/'+name+'.json',JSON.stringify(value,null,2)+'\n')
const {eastRow,Vector3,Matrix4,pattern,gait,measure,build,jointShape,navigation,createStory,heading,distance,hides,circuits,rooms,Pursuit}=await modules(`
  export {eastRow} from './src/v7/main/story/blackout'
  export {Vector3,Matrix4} from 'three'
  export {pattern} from './src/v7/main/porter/pattern'
  export {gait} from './src/v7/main/porter/gait'
  export {measure,jointShape} from './src/v7/shared/survey'
  export {build} from './src/v7/main/office'
  export {navigation,heading,distance} from './src/v7/main/story/navigation'
  export {createStory} from './src/v7/main/story/controller'
  export {Pursuit} from './src/v7/main/story/pursuit'
  export {hides,circuits,rooms} from './src/v7/shared/world'
`)
const office=measure(build),solids=office.solids.map(o=>jointShape(o,office.joints,{})).filter(Boolean)
const nav=navigation(solids),chase={l0Chase:1,l0Fuse:1,shadow:3,tape:1,copy:1}
const hall=[5.26,1.58,1.2,19.5,1.4,1.2]
const visitor=(q=hall)=>({x:q[0],y:0,z:q[2],yaw:heading({x:q[0],z:q[2]},{x:q[3],z:q[5]}),pitch:0})
const round=n=>Math.round(n*1e5)/1e5
function seenPair(h){
  const [x,z]=h.fronts[0],front={x,z},q=[x,1.58,z,h.x,1.58,h.z]
  let seen,unseen
  for(const d of [5.2,6.5,8,10,12,16])for(let n=0;n<32;n++){
    const p={x:x+d*Math.sin(n*Math.PI/16),z:z+d*Math.cos(n*Math.PI/16)}
    if(!nav.clear(p,p))continue
    const path=nav.route(p,front)
    if(!path)continue
    const len=path.reduce((m,v,i)=>i?m+distance(v,path[i-1]):0,0)
    if(nav.visible(p,front,2.12,1.55)){if(len<9)seen??=p}
    else if(len>7&&len<16)unseen??=p
    if(seen&&unseen)return {q,seen,unseen}
  }
  assert.fail('No sightline pair for '+h.id)
}
// Sample the two ends of the actual tread using the boot matrix.
// The mesh bottom lies 1 mm above the floor. Rotating about a planted toe
// must not be counted as the whole shoe moving with the actor.
function meter(){
  const stats={poses:0,contacts:0,maxToe:0,maxFlat:0,maxYaw:0,maxOff:0,air:0}
  let last={},age=0
  function tick(v,matrices,dt,impact=false){
    if(!matrices){last={};age=0;return}
    const cy=Math.cos(v.yaw),sy=Math.sin(v.yaw)
    let grounded=false,low=Infinity
    stats.poses++
    for(const [s,id] of [[-1,6],[1,13]]){
      const m=matrices[id].elements
      function mark(z){
        const x=m[0]*s*.101+m[4]*.001+m[8]*z+m[12]
        const y=m[1]*s*.101+m[5]*.001+m[9]*z+m[13]
        const d=m[2]*s*.101+m[6]*.001+m[10]*z+m[14]
        return {x:v.x+x*cy+d*sy,y,z:v.z+d*cy-x*sy}
      }
      const toe=mark(-.205),heel=mark(.087),angle=heading(toe,heel),old=last[id]
      const flat=Math.max(toe.y,heel.y)<.0035
      assert(Number.isFinite(angle)&&Math.min(toe.y,heel.y)>-.00012,'invalid tread')
      if(Math.min(toe.y,heel.y)<.0035)grounded=true
      low=Math.min(low,toe.y,heel.y)
      const pin=toe.y<.00135?(old?.pin??toe):null
      const sole=flat?(old?.sole??{toe,heel}):null
      if(pin)stats.maxToe=Math.max(stats.maxToe,distance(pin,toe))
      if(sole)stats.maxFlat=Math.max(stats.maxFlat,distance(sole.toe,toe),distance(sole.heel,heel))
      if(old){
        const d=angle-old.angle
        stats.maxYaw=Math.max(stats.maxYaw,Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))/dt)
      }
      last[id]={angle,pin,sole}
    }
    if(impact){stats.contacts++;stats.maxOff=Math.max(stats.maxOff,low-.001)}
    age=grounded?0:age+dt
    stats.air=Math.max(stats.air,age)
  }
  return {stats,tick}
}
function circuitsAt(hz){
  const dt=1/hz,sensor=meter(),rig=gait()
  const record={hz,loops:0,blackouts:0,retries:0,steps:0,stampError:0,...sensor.stats}
  for(const speed of [3.48,2.95,2.68])for(const circuit of circuits)for(const reverse of [false,true]){
    const doors=circuit.map((id,i)=>rooms[id].doors.find(d=>d.o===circuit[(i+1)%circuit.length]))
    if(reverse)doors.reverse()
    const pulses=[],hunter=new Pursuit(nav,e=>pulses.push(e)),v=hunter.body
    hunter.spawn(visitor())
    Object.assign(v,{x:doors[0].x,z:doors[0].z,yaw:heading(doors[0],doors[1]),bend:1})
    rig.reset();sensor.tick(null,null)
    let t=0,total=0
    // Give move() the next corner before reaching a jamb so its normal
    // look-ahead steering can run at all six presentation rates.
    const chain=[doors[0]]
    for(const goal of [...doors.slice(1),doors[0]]){
      const path=nav.route(chain.at(-1),goal,false)
      assert(path)
      chain.push(...path.slice(1))
    }
    hunter.path=chain;hunter.index=1
    for(let n=0;n<hz*80&&hunter.index<hunter.path.length;n++){
      pulses.length=0
      for(let u=dt;u>1e-7;u-=1/60)hunter.move(Math.min(1/60,u),speed,false)
      rig.pose(v,t+=dt,0)
      const expected=Math.floor((v.stride-.48)/1.02+1e-10)+1
      assert.equal(pulses.length,expected-total,'foot clock missed a threshold')
      sensor.tick(v,rig.palette,dt,pulses.length>0)
      if(pulses.length){
        const id=total%2?13:6
        const boot=new Vector3(total%2?.101:-.101,.001,-.059).applyMatrix4(rig.palette[id])
        const toe=new Vector3(total%2?.101:-.101,.001,-.205).applyMatrix4(rig.palette[id])
        assert(toe.y<.00101,'sounding shoe above the carpet')
        const x=v.x+boot.x*Math.cos(v.yaw)+boot.z*Math.sin(v.yaw)
        const z=v.z+boot.z*Math.cos(v.yaw)-boot.x*Math.sin(v.yaw)
        record.stampError=Math.max(record.stampError,distance({x,z},pulses[0]))
      }
      total=expected
    }
    assert(distance(v,doors[0])<.00002,'route stalled')
    record.loops++;record.steps+=total
  }
  Object.assign(record,sensor.stats)
  assert(record.maxOff<.0001&&record.stampError<.22,'sound detached from tread')
  assert(record.maxYaw<11.81&&record.air<.18,'turn snap or prolonged flight')
  assert(record.maxFlat<.06&&record.maxToe<.165,'sustained skating')
  for(const east of [true,false])for(const z of [.41,1.2,2.0]){
    const player=visitor(),sounds=[]
    player.z=z;player.yaw=(east?-1:1)*Math.PI/2
    const game=createStory({player,flags:{copy:1,tape:1},solids,emit:e=>sounds.push(e)})
    let f=game.step(dt,{use:true}),elapsed=0,i=0,lit=0,quiet=0
    assert.equal(f.stage,'blackout')
    rig.reset()
    while(f.stage==='blackout'&&elapsed<13){
      const start=sounds.length
      f=game.step(dt);elapsed+=dt
      const v=f.porter
      if(v.visible){
        const args=[v,elapsed,f.changed,Math.abs(v.x-player.x),(v.z-z)*Math.sin(v.yaw),1.58]
        rig.pose(...args)
        if(!lit++){
          const stance=rig.palette.flatMap(m=>m.elements)
          rig.pose(...args)
          assert(stance.every((x,i)=>Math.abs(x-rig.palette[i>>4].elements[i%16])<1e-8),'same-frame redraw changed pose')
        }
      }
      for(const e of sounds.slice(start))if(e.cue==='foot'){
        i++
        if(!v.visible){quiet++;continue}
        const id=i%2?6:13
        const tip=new Vector3(i%2?-.101:.101,.001,-.205).applyMatrix4(rig.palette[id])
        assert(tip.y<=.00101,'audible step did not land')
        assert(distance({x:v.x+tip.z*Math.sin(v.yaw),z:v.z-tip.x*Math.sin(v.yaw)},e)<.147,'off-track stamp')
      }
    }
    assert.equal(sounds.filter(s=>s.cue==='trip').length,6)
    assert.equal(i,18);assert.equal(quiet,9)
    assert.equal(f.stage,'window');assert(lit>hz*3)
    record.blackouts++
  }
  const p=visitor(),flags={...chase}
  const game=createStory({player:p,flags,solids})
  // Cross the cut and start again with the same renderer still holding
  // the old support foot. No old ankle, bearing or bell may survive.
  for(let n=0;n<2;n++){
    let caught=false,pressure=0
    for(let i=0;i<14*hz;i++){
      const f=game.step(dt),v=f.porter
      rig.pose(v,40+n*16+i*dt,0)
      if(f.pressure>.35)pressure=Math.max(pressure,1-Math.min(...f.lamps))
      if(f.stage==='caught'){caught=true;break}
    }
    assert(caught&&pressure>.35,'missing hunt or local lamp response')
    game.step(.8)
    const f=game.step(dt,{use:true})
    assert.equal(f.stage,'chase');assert.equal(f.porter.stride,0);assert.equal(f.bell,0)
    assert.equal(flags.l0Key,0);assert.equal(flags.l0Fuse,0)
    record.retries++
  }
  for(const [k,v] of Object.entries(record))record[k]=round(v)
  return record
}
function continuity(){
  const hunter=new Pursuit(nav,()=>{})
  hunter.spawn(visitor())
  const fresh=hunter.snapshot()
  for(const i of [0,1,6,13,130]){
    const old=structuredClone(fresh)
    old.body.stride=.48+i*1.02
    old.nextStep=old.body.stride+.847
    assert(hunter.restore(old))
    assert(Math.abs(hunter.snapshot().nextStep-old.body.stride-1.02)<1e-8,'old save replayed a footfall')
  }
  const g=pattern(),{position,joints}=g.attributes
  const frame=gait(),eye=new Vector3(),elbow=new Vector3(),a=new Vector3(),b=new Vector3()
  const dart=new Vector3(),fold=new Vector3(),expected=new Vector3()
  let samples=0,depth=Infinity,hand=Infinity,radius=Infinity
  const candidates=[]
  for(let i=0;i<position.count;i++){
    if(joints.getX(i)>=14||joints.getY(i)>=14)candidates.push(i)
    assert(joints.getZ(i)>=0&&joints.getZ(i)<=1,'invalid blend')
  }
  for(const dir of [-1,1])for(const x of [eastRow[2]-.66,5.26,eastRow[2]+.66])for(const z of [.4,1.2,2.0]){
    const p=visitor();p.x=x;p.z=z;p.yaw=-dir*Math.PI/2
    const game=createStory({player:p,flags:{tape:1,copy:1},solids})
    game.step(1/60,{use:true});assert.equal(game.step(8.70).stage,'blackout')
    frame.reset()
    for(let n=0;n<46;n++){
      const f=game.step(1/60),v=f.porter,M=frame.palette
      const d=Math.abs(p.x-v.x),side=(v.z-p.z)*dir
      frame.pose(v,f.time+9,f.changed,d,side,1.58)
      eye.set(side,1.58,-d)
      for(const side of [-1,1]){
        const x=.265*side,upper=side<0?7:14,lower=upper+1
        elbow.set(x,1.484,0).applyMatrix4(M[upper])
        assert(elbow.distanceTo(a.set(x,1.484,0).applyMatrix4(M[lower]))<1e-6,'split elbow')
        assert(a.set(x,.877,0).applyMatrix4(M[lower]).distanceTo(b.set(x,.877,0).applyMatrix4(M[lower+1]))<1e-6,'split wrist')
        // The dart is a tailoring bone. Its centre follows the inside of
        // the bend, while the upper and lower arms share one joint.
        fold.set(0,1,0).transformDirection(M[upper]).sub(b.set(0,1,0).transformDirection(M[lower]))
        expected.copy(elbow).addScaledVector(fold,.008*fold.length())
        dart.set(x,1.484,0).applyMatrix4(M[side<0?18:19])
        assert(dart.distanceTo(expected)<1e-6&&dart.distanceTo(elbow)<=.032001,'floating sleeve dart')
      }
      for(const i of candidates){
        const lo=joints.getX(i),hi=joints.getY(i)
        a.fromBufferAttribute(position,i)
        b.copy(a).applyMatrix4(M[hi])
        a.applyMatrix4(M[lo]).lerp(b,joints.getZ(i))
        if(Math.abs(position.getY(i)-1.484)<.009&&(lo===19||hi===19))radius=Math.min(radius,dart.distanceTo(a))
        depth=Math.min(depth,d+a.z)
        hand=Math.min(hand,eye.distanceTo(a))
        const wz=v.z-dir*a.x
        assert(wz>.08&&wz<2.32,'sleeve left aisle')
      }
      samples++
    }
  }
  assert(depth>.12&&hand<.32&&radius>.059&&radius<.11,'aperture or sleeve radius '+[depth,hand,radius])
  g.dispose()
  return {samples,minDepth:round(depth),nearestHand:round(hand),elbowRadius:round(radius)}
}
if(!base&&!flag('spot')){
  const rates=[24,30,60,90,120,144].map(circuitsAt),near=continuity()
  console.table(rates)
  console.log('Elbow, wrist, lens',near)
  report('simulation',{rates,near})
}

// Work from the uploaded matrices and actual sound starts. A culled frame
// has no GPU evidence, so do not carry a contact across that gap.
function inspectClip(name,frames,events){
  const sensor=meter(),bones=Array.from({length:20},()=>new Matrix4())
  const timings=[],close=name==='east'||name==='west'
  const hits=new Map(events.map((e,i)=>[e.tick,i]))
  let reach=null,maxGap=0
  for(const r of frames){
    timings.push(r.cpu)
    if(!r.matrix){sensor.tick(null,null);continue}
    const m=r.matrix,v=r.v
    for(let j=0;j<m.length/16;j++)bones[j].fromArray(m,j*16)
    const cue=hits.get(r.i)
    sensor.tick(v,bones,1/60,cue!==undefined)
    if(cue!==undefined&&!flag('spot')){
      const side=(close?cue:Math.floor((v.stride-.48)/1.02+1e-10))%2?1:-1
      const toe=new Vector3(.101*side,.001,-.205).applyMatrix4(bones[side>0?13:6])
      maxGap=Math.max(maxGap,toe.y-.001)
    }
    if(close&&r.i===557){
      const joint=(id,y,z=0)=>new Vector3(.265,y,z).applyMatrix4(bones[id])
      const wrist=joint(16,.877),finger=joint(17,.57,-.017)
      const lens=new Vector3(Math.sin(v.yaw)*(v.z-r.local.z),r.eye,-Math.abs(v.x-r.local.x))
      reach={tip:round(lens.distanceTo(finger)),wrist:round(lens.distanceTo(wrist)),
        flex:round(wrist.clone().sub(joint(15,1.484)).angleTo(finger.sub(wrist))*180/Math.PI)}
    }
  }
  const stats=sensor.stats
  for(const k in stats)stats[k]=round(stats[k])
  timings.sort((a,b)=>a-b)
  const cpu95=round(timings[Math.floor(.95*timings.length)])
  return {...stats,maxGap:round(maxGap),reach,cpu95}
}

async function playback(){
  const browser=await launch()
  try{
    const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
    const issues=errors(page)
    await page.addInitScript(({win,low})=>{
      if(win){
        Object.defineProperty(navigator,'platform',{get:()=> 'Win32'})
        Object.defineProperty(navigator,'deviceMemory',{get:()=>low?4:8})
      }
      const gl=WebGL2RenderingContext.prototype
      const matrix=gl.uniformMatrix4fv,location=gl.getUniformLocation,palette=new WeakSet()
      gl.getUniformLocation=function(program,key){
        const loc=location.apply(this,arguments)
        if(loc&&(key==='bones[0]'||key==='bones'))palette.add(loc)
        return loc
      }
      window.trace={events:[],frame:0,pose:null,links:0,targets:0}
      gl.uniformMatrix4fv=function(loc,transpose,a){
        if(palette.has(loc)&&(a.length===18*16||a.length===20*16))trace.pose=Array.from(a)
        return matrix.apply(this,arguments)
      }
      for(const [fn,key] of [['linkProgram','links'],['createFramebuffer','targets']]){
        const old=gl[fn]
        gl[fn]=function(){trace[key]++;return old.apply(this,arguments)}
      }
      // Identify the actual 85 Hz transient in the live Web Audio graph.
      const edges=new WeakMap(),connect=AudioNode.prototype.connect,start=AudioBufferSourceNode.prototype.start
      const peaks=new WeakMap(),ramp=AudioParam.prototype.exponentialRampToValueAtTime
      AudioParam.prototype.exponentialRampToValueAtTime=function(value){
        peaks.set(this,Math.max(value,peaks.get(this)??0))
        return ramp.apply(this,arguments)
      }
      AudioNode.prototype.connect=function(to){
        edges.set(this,to)
        return connect.apply(this,arguments)
      }
      AudioBufferSourceNode.prototype.start=function(){
        const filter=edges.get(this)
        if(filter?.type==='bandpass'&&filter.frequency.value===85){
          const gate=edges.get(filter),level=edges.get(gate)
          trace.events.push({tick:trace.frame,gain:level.gain.value*peaks.get(gate.gain),pan:edges.get(edges.get(level)).pan.value})
        }
        return start.apply(this,arguments)
      }
    },{win,low})
    await page.goto(local(base?'dist/base.html':'dist/POOL-03-V7.html')+'?qa'+(low&&!win?'&low':''))
    await page.waitForFunction(()=>window.poolQA,null,{timeout:40000})
    const info=await page.evaluate(()=>{
      const a=poolQA,gl=document.getElementById('screen').getContext('webgl2')
      const ext=gl.getExtension('WEBGL_debug_renderer_info')
      const {samples,low,w,h,hdr}=a.state()
      a.play();a.pause()
      return {low,samples,w,h,hdr,gpu:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER)}
    })
    console.log('Chrome',browser.version(),info)
    assert.equal(info.low,low)
    const results={...info,version:browser.version(),clips:[]}
    const set=(q,f,spawn,torch=false)=>page.evaluate(async ([q,f,spawn,torch])=>{
      const a=poolQA
      if(a.state().torch!==torch)a.torch()
      await a.place('L0',q,f,9);await a.wait()
      const s=await a.step(2)
      if(spawn){
        const save=a.save(),hunter=save.scenes.L0.hunter
        Object.assign(hunter.body,spawn,{yaw:Math.atan2(spawn.x-q[0],spawn.z-q[2]),bend:0})
        hunter.path=[];save.elapsed+=3
        await a.load(save);await a.wait()
      }
      trace.events=[]
      return a.state().clip
    },[q,f,spawn,torch])
    const step=(n=1,keys={})=>page.evaluate(([n,keys])=>poolQA.step(n,keys),[n,keys])
    async function capture(name){
      for(const mode of ['clean','clay','dv']){
        const path=out+'/'+name+'-'+mode+'.png'
        const data=await page.evaluate(mode=>{
          poolQA.draw(mode)
          return mode==='dv'?null:poolQA.image().split(',')[1]
        },mode)
        if(data)writeFileSync(path,Buffer.from(data,'base64'))
        else await page.screenshot({path})
      }
      await page.evaluate(()=>poolQA.draw('clean'))
    }
    async function watch(name,start,end,{images=[],keys={},follow=false,film=false}={}){
      const frames=[]
      const folder=out+'/'+name
      film=flag('film')&&film
      if(film)mkdirSync(folder,{recursive:true})
      let first=start
      while(first<=end){
        const last=Math.min(end,first+14,...images.filter(i=>i>=first))
        const rows=await page.evaluate(async ({first,last,keys,follow,film})=>{
          const a=poolQA,c=document.getElementById('screen'),rows=[]
          const batch=performance.now()
          a.play()
          try{
            for(let i=first;i<=last;i++){
              trace.frame=i;trace.pose=null
              const {links,targets}=trace
              const s=await a.step(1,keys)
              const f=s.clip,b=f.porter
              if(follow)a.point({yaw:Math.atan2(s.local.x-b.x,s.local.z-b.z),pitch:-.09})
              const start=performance.now()
              a.renderFrame()
              const cpu=performance.now()-start,u=a.state()
              rows.push({i,cpu,t:f.time,time:s.time,state:f.stage,v:{...b},daze:f.daze,red:f.changed,
                lamps:f.lamps.slice(),hidden:f.hidden,eye:s.y,local:s.local,
                links:trace.links-links,targets:trace.targets-targets,
                calls:u.gpu.calls,triangles:u.gpu.triangles,matrix:trace.pose,
                jpg:film?c.toDataURL('image/jpeg',.91).split(',')[1]:undefined})
            }
          }finally{a.pause()}
          // Game time can advance much faster than the Web Audio clock
          // on the low preset. Allow old envelopes to retire during the
          // host's 87 ms post-pause fade instead of filling the 48 voices.
          const remaining=Math.min(78,(last-first+1)*5.2)-(performance.now()-batch)
          if(remaining>0)await new Promise(resolve=>setTimeout(resolve,remaining))
          return rows
        },{first,last,keys,follow,film})
        for(const r of rows){
          if(r.jpg){writeFileSync(folder+'/'+String(r.i).padStart(4,'0')+'.jpg',Buffer.from(r.jpg,'base64'));delete r.jpg}
          frames.push(r)
        }
        if(flag('images')&&images.includes(last))await capture(name+'-'+last)
        first=last+1
      }
      const audio=await page.evaluate(()=>trace.events.splice(0))
      const summary={name,start,end,drawn:frames.filter(r=>r.matrix).length,audio:audio.length,
        links:frames.reduce((s,v)=>s+v.links,0),targets:frames.reduce((s,v)=>s+v.targets,0),
        calls:Math.max(...frames.map(r=>r.calls)),triangles:Math.max(...frames.map(r=>r.triangles)),
        last:frames.at(-1).state,hidden:frames.at(-1).hidden}
      Object.assign(summary,inspectClip(name,frames,audio))
      console.log(name,summary.poses,'poses',summary.contacts,'sound starts on camera',
        summary.maxGap,'m toe gap',summary.maxFlat,'m drift',summary.cpu95,'ms p95 submission')
      results.clips.push(summary)
      report(name,{frames,audio})
      report('browser',results)
      assert.deepEqual(issues,[])
      assert(!summary.links&&!summary.targets,'cold GPU work during '+name)
      if(!base){
        assert(summary.maxGap<.0001,name+' audible strike was airborne')
        assert(summary.maxYaw<11.82&&summary.maxFlat<.052,name+' visible skating or snap')
      }
      return {frames,audio}
    }
    if(flag('spot')){
      for(const [key,z,dir] of [['centre',1.2,1],['wall',.4,1],['side',1.98,1],['west',1.2,-1]]){
        await set([5.26,1.58,z,5.26+dir*14,1.4,z],{tape:1,copy:1})
        await step(1,{use:true});await step(521)
        await watch(key,522,565,{images:[535,545,552,557]})
      }
      return
    }
    for(const east of [true,false]){
      const q=east?hall:[5.26,1.58,1.2,-9,1.4,1.2]
      await set(q,{tape:1,copy:1})
      assert.equal((await step(1,{use:true})).clip.stage,'blackout')
      const shot=await watch(east?'east':'west',1,645,{images:[368,402,479,532,545,557,574],film:east})
      assert.equal(shot.audio.length,18,'missing 85 Hz WebAudio impact')
      for(const [i,event] of shot.audio.entries()){
        const r=shot.frames[event.tick-1]
        assert.equal(!!r.matrix,i>=9,'reveal timing')
        if(i>0&&i<9)assert(event.gain>shot.audio[i-1].gain,'approach did not grow louder')
      }
      assert(shot.frames.filter(r=>r.matrix).length>190)
      assert(shot.frames.filter(r=>r.i<371||r.i>569).every(r=>!r.matrix))
      assert.equal(shot.frames.at(-1).state,'window')
      assert(shot.frames.some(f=>f.matrix))
    }
    await set([10.56,1.58,4.7,10.56,1.,1.2],{...chase,l0Fuse:0},null,true)
    await step(628)
    const turn=await watch('turn',631,715,{images:[647,667,684,698],follow:true,film:true})
    assert(Math.abs(turn.frames[69].v.yaw-turn.frames[6].v.yaw)>.85)
    await set(hall,chase)
    await page.evaluate(()=>poolQA.point({yaw:Math.PI/2,pitch:-.095}))
    await step(375)
    const run=await watch('run',378,599,{images:[404,485,524,542,558],film:true})
    assert.equal(run.frames.at(-1).state,'caught')
    await step(90)
    const restart=await watch('retry',1,10,{keys:{use:true}})
    assert.equal(restart.frames.at(-1).state,'chase')
    for(const kind of ['desk','locker']){
      const h=hides.find(h=>h.kind===kind),{q,seen,unseen}=seenPair(h)
      for(const known of [true,false]){
        await set(q,chase,known?seen:unseen)
        await step(2,{use:true})
        const shot=await watch(kind+(known?'-seen':'-blind'),3,564,{images:kind==='desk'?[158,239]:[]})
        assert.equal(shot.frames.at(-1).state,known?'caught':'chase')
        if(!known)assert(shot.frames.at(-1).hidden)
      }
    }
    const door=[29.48,1.58,1.2,30.71,.95,1.2]
    await set(door,{...chase,l0Key:1},{x:24,z:1.2})
    const opened=await step(78,{use:true})
    assert.equal(opened.clip.stage,'escaped')
    const ending=await watch('retreat',81,416,{images:[103,173,254],follow:true})
    const cut=ending.frames.findIndex(r=>!r.v.visible)
    assert(cut>=26&&ending.frames.slice(cut).every(r=>!r.v.visible))
    for(const r of ending.frames.slice(cut-25,cut)){
      assert(!nav.visible(r.v,r.local,1.85,1.58),'disappeared in direct view')
    }
  }finally{await browser.close()}
}
if(flag('play'))await playback()
