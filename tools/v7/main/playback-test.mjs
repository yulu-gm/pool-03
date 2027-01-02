// Run after build:v7 from the repository root. The recorder can be exercised
// without visiting a remote page. --images keeps matching DV, clean and clay.
import {modules} from '../import.mjs'
import {launch,local,errors} from '../browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {posture,recorder,trolleyGauge}=await modules(`
  export {trolleyGauge} from './src/v7/main/continuity'
  export {posture} from './src/v7/main/plant/mercer'
  export {recorder} from './src/v7/main/plant/playback'`)
const image=process.argv.includes('--images')
const dir='checks/v7/playback'
mkdirSync(dir,{recursive:true})

const approx=(v,w)=>assert(Math.abs(v-w)<.00001,v+' vs '+w)
const distance=(a,b)=>Math.hypot(...a.map((k,i)=>k-b[i]))
assert.equal(trolleyGauge,.72)
let n=0
for(let i=0;i<=650;i++){
  const time=i/120,p=posture(time)
  const axle=.31,r=.072,step=2.15/12
  assert(Math.min(...p.body.map(q=>q.lift))<.00001)
  for(const b of p.body){
    approx(distance(b.hip,b.knee),.444)
    approx(distance(b.knee,b.ankle),.433)
    approx(distance(b.shoulder,b.elbow),.331)
    approx(distance(b.elbow,b.wrist),.354)
    for(const v of [b.ankle,b.elbow,b.hip,b.foot,b.knee,b.wrist]){
      assert(v[0]>-2.345&&v[2]>-.83&&v[2]<.83,'Hand, elbow or leg crossed the landing rail')
    }
    for(const x of [-.064,.186])for(const z of [-.052,.052]){
      const q=b.shoe(x,.001,z)
      assert(q[0]>-2.343&&q[2]>-.875&&q[1]>=0,'Boot clipped C landing')
    }
  }
  for(const x of [-1,1])for(const z of [-1,1]){
    const wheel=p.c.local(axle*x,r,trolleyGauge*.5*z)
    const h=wheel[2]>.95?step:0,margin=wheel[1]-r-h
    assert(margin>-.00001,'Wheel below surface')
    const clearance=Math.hypot(Math.max(0,.95-wheel[2]),Math.max(0,wheel[1]-step))
    assert(clearance>=r-.00001,'Wheel cut through D stair nosing')
    if(x<0||time<4.159||time>5.3)approx(margin,0)
    if(x>0&&time>5.3)approx(h,step)
    const tray=p.c.local(x*.404,.171,.417*z)
    assert(Math.max(.95-tray[2],tray[1]-step)>0&&tray[2]>-.79)
    assert(tray[2]<.83||Math.abs(tray[0]-1.55)<.699,'Trolley fouled a shutter jamb')
    assert(wheel[2]<.824||Math.abs(wheel[0]-1.55)<.652,'Caster touched the guard')
  }
  n++
}
const tape=recorder()
const capture=(time,copy=true)=>{tape.picture(time,copy);return tape.signal.slice()}
const t16=capture(.3),t17=capture(4.3),stop=capture(25),still=capture(4.3,false)
const equal=(a,b)=>a.every((v,i)=>b[i]===v)
assert(!equal(t16,t17)&&!equal(t17,stop)&&!equal(still,t17),'Transfer did not change shot')
assert(equal(capture(.958),t16),'The 16th is an empty, fixed shot')
assert(equal(capture(3.5,false),still),'Only the overwritten record is available without 17')
assert(!equal(capture(1.1),t16),'Original camera clock must tick')
assert.deepEqual(capture(4.3),t17)
assert.deepEqual(capture(59),stop)
assert.equal(tape.picture(90,true),false)
console.log('PASS · '+n+' poses · two planted heel intervals, 4 wheels, camera tray, shaft clearance and fixed limb lengths')

const browser=await launch()
try{
  for(const low of [false,true]){
    const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
    const failures=errors(page)
    await page.addInitScript(()=>{
      // Count only the recorder's uploads. Reflection and game render targets
      // can have lifecycle events independent of the sampled tape.
      window.uploads=0
      const proto=WebGL2RenderingContext.prototype
      const send=proto.texSubImage2D
      proto.texSubImage2D=function(...args){
        if(args[4]===384&&args[5]===308&&args[6]===this.RED)window.uploads++
        return send.apply(this,args)
      }
    })
    await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
    await page.waitForFunction(()=>window.poolQA,null,{timeout:45000})
    const spot=[18.18,1.58,-9.246,18.15,1.45,-10.952]
    const place=(q,flags={},time=5)=>page.evaluate(async a=>{
      await poolQA.place('B−2',...a);await poolQA.wait();await poolQA.step(2)
      return poolQA.draw('clean')
    },[q,flags,time,q[1]])
    const step=(n=1,use=false)=>page.evaluate(async a=>poolQA.step(a.n,{use:a.use}),{n,use})
    const draws=()=>page.evaluate(()=>window.uploads)
    const sample=async (id,all=false)=>{
      const views=all&&image?['clean','dv','clay']:['clean']
      let png
      for(const mode of views){
        const shot=await page.evaluate(v=>{poolQA.draw(v);return v==='dv'?null:poolQA.image().split(',')[1]},mode)
        if(mode==='clean')png=shot
        if(!image)continue
        const path=dir+'/'+(low?'low-':'')+id+'-'+mode+'.png'
        if(shot)writeFileSync(path,Buffer.from(shot,'base64'))
        else await page.screenshot({path})
      }
      assert.deepEqual(failures,[])
      return png
    }
    let s=await place(spot)
    const dead=await sample('dead')
    const noPower=await step(61,true)
    assert(!noPower.flags.record&&!noPower.flags.preview)
    await place(spot,{power:1});await step(4)
    s=await step(76,true)
    assert(s.flags.preview&&!s.flags.record)
    await step(141)
    const washed=await sample('residual',true)
    assert(dead!==washed,'Unpowered CRT showed the residual recording')
    await place(spot,{power:1,tape:1,preview:1})
    await step(4);s=await step(44,true)
    assert(s.flags.record&&!s.flags.preview)
    assert(Number.isFinite(s.flags.deckStart))
    let previous=await sample('empty16',true)
    assert(previous!==washed,'Residual and transfer show the same recording')
    const log=[]
    let saved,before
    for(const [name,t] of [['noise',.8],['cut',2.5],['approach',3.5],['tow',4.28],['passing',5.01],['turn',5.75],['lean',7.12],['hold17',8.33]]){
      const count=Math.round(60*(s.flags.deckStart+t-s.time))
      assert(count>0)
      s=await step(count)
      const png=await sample(name,['tow','turn','hold17'].includes(name))
      assert(png!==previous,'No change on the way to '+name)
      previous=png
      log.push({name,secs:s.time-s.flags.deckStart,uploads:await draws()})
      if(name==='tow'){
        saved=await page.evaluate(()=>poolQA.save())
        before=png
      }
    }
    const frozen=await draws()
    await page.evaluate(()=>poolQA.step(45,{},true))
    assert.equal(await draws(),frozen,'Frozen CRT keeps uploading')
    const replay=await step(39,true)
    assert(replay.flags.deckStart>s.flags.deckStart+8&&replay.flags.record&&!replay.flags.preview,
      'E after the freeze should rewind and replay the transfer')
    assert(replay.time-replay.flags.deckStart<.19)
    const first=await sample('rewind')
    assert(first!==previous,'Rewind left the head at the frozen frame')
    await page.evaluate(s=>poolQA.load(s),saved)
    const restored=await sample('restored')
    assert(restored===before,'Reload displaced the recorder head')
    await page.evaluate(()=>poolQA.point({yaw:Math.PI}))
    const hidden=await draws()
    await page.evaluate(()=>poolQA.step(23,{},true))
    assert.equal(await draws(),hidden,'Backward CRT continues uploading')
    await page.evaluate(()=>poolQA.point({yaw:.01}))
    const profiling=await page.evaluate(async()=>{
      const a=window.uploads,ms=[]
      for(let i=0;i<95;i++){
        const t=performance.now()
        await poolQA.step(1,{},true)
        ms.push(performance.now()-t)
      }
      ms.sort((a,b)=>a-b)
      return {ticks:ms.length,texSubImages:window.uploads-a,submitMedian:ms[47],submit95:ms[90]}
    })
    assert(profiling.texSubImages>=9&&profiling.texSubImages<=21,'Playback must run at the field interval')
    await place([16.81,1.58,-9.11,18.15,1.51,-10.58],saved.flags,saved.elapsed)
    await sample('oblique')
    await place(spot,saved.flags,saved.elapsed)
    if(image&&!low){
      for(const [name,position] of Object.entries({
        control:[16.285,1.55,-8.262,18.386,1.113,-10.702],
        receipt:[17.176,1.432,-10.118,17.167,.86,-10.8],
        chair:[18.161,1.075,-8.71,18.902,.556,-10.012],
        deck:[17.966,1.089,-9.75,18.022,1.007,-10.377]
      })){
        await place(position,saved.flags,saved.elapsed)
        await sample(name,true)
      }
      await place(spot,saved.flags,saved.elapsed)
    }
    const present=await sample('beforeloss')
    await page.evaluate(()=>{
      const canvas=document.querySelector('canvas')
      const ext=canvas.getContext('webgl2').getExtension('WEBGL_lose_context')
      canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),120),{once:true})
      ext.loseContext()
    })
    await page.waitForFunction(()=>poolQA.state().recoveries>=1&&!poolQA.state().lost,null,{timeout:27000})
    const after=await sample('recovered')
    assert(present===after,'Context restore changed the image')
    assert.deepEqual(failures,[])
    writeFileSync(dir+'/'+(low?'low':'high')+'.json',JSON.stringify({log,profiling},null,2))
    console.log('PASS · '+(low?'low':'high')+' · no power, erased head, date splice, trolley, pause, replay, reload, hidden, context restore',profiling)
    await page.close()
  }
}finally{await browser.close()}
