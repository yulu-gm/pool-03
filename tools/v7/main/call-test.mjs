// The bell in 05 is optional. It must never collect the adjacent
// register, award a sighting, interrupt evidence or work through the desk.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {modules} from '../import.mjs'
import {launch,local,errors} from '../browser.mjs'
import {groups} from '../cameras.mjs'

const {button,serviceCall,measure,build,interaction}=await modules(`
  export {button,serviceCall} from './src/v7/main/hotel/service-call'
  export {measure} from './src/v7/shared/survey'
  export {build} from './src/v7/main/hotel'
  export {interaction} from './src/v7/main/case'
`)
const rig=measure(build)
const moving=rig.parts.filter(p=>rig.joints[p.moving]?.key==='hotelBell')
assert.equal(moving.length,2)
const q=moving.at(-1).matrix.elements
assert(Math.hypot(q[12]-button[0],q[13]-button[1],q[14]-button[2])<.002)
assert.equal(rig.joints[moving[0].moving].delta[1],-.011)
// Every clamp and base is separate and entirely on a single slab/tread.
const supports=rig.parts.filter(p=>p.kind==='cyl'&&Math.abs(Math.hypot(...p.matrix.elements.slice(0,3))-.132)<1e-6&&
  Math.abs(p.matrix.elements[5]-.01)<1e-6&&p.matrix.elements[12]>11.2&&p.matrix.elements[14]<.7)
assert(supports.length>30)
const pads=[]
for(const p of supports){
  const [,x,y,z]=p.matrix.elements.slice(11)
  const pad=rig.walks.find(w=>Math.abs(w.y+.005-y)<1e-6&&Math.abs(w.x-x)+.066<w.w/2&&Math.abs(w.z-z)+.066<w.d/2)
  assert(pad,'unsupported '+[x,y,z])
  assert(pads.every(([u,v])=>Math.hypot(x-u,z-v)>.132))
  pads.push([x,z])
}
for(const rate of [30,60,120]){
  for(const [room,flags,reply] of [['front',{},1],['court',{ledger:1},1],['linen',{},0],['front',{mirror:1},0],
    ['front',{cartAt:8},0],['front',{done:1},0]]){
    const m={},calls=[],b=serviceCall(e=>calls.push(e.cue))
    const marks=JSON.stringify(flags)
    for(let i=0;i<=4*rate;i++){
      b.key(i>0&&i!==2&&i!==rate*2)
      b.tap(i/rate);b.run(i/rate,room,flags,m)
      if(i===1)assert.equal(m.hotelBell,1)
      if(i===rate)assert.equal(m.hotelBell,0)
      assert(m.hotelBell>=0&&m.hotelBell<=1)
    }
    assert.equal(marks,JSON.stringify(flags))
    assert.equal(calls.filter(s=>s==='ring').length,2)
    assert.equal(calls.filter(s=>s==='answerWheels').length,reply)
    b.reset();b.key(false);b.key(true);b.tap(5);b.reset();b.run(8,'front',{},m)
    assert.equal(calls.at(-1),'ring')
  }
}
const q1={x:5.024,y:0,z:6.54,yaw:0,pitch:-.234}
assert(!interaction('front',q1,1.58,{},()=>false))
assert.equal(interaction('front',q1,1.58,{},()=>true)?.id,'hotelBell')
assert.equal(interaction('front',{...q1,yaw:-.78},1.58,{},()=>true)?.id,'ledger')
console.log('PASS ·',pads.length,'individually supported bases · 11 mm stroke · 18 rate/route combinations')
const images=process.argv.includes('--images'),low=process.argv.includes('--low')
if(!images&&!process.argv.includes('--play'))process.exit(0)
const dir='checks/v7/call'+(low?'-low':'')
if(images)mkdirSync(dir,{recursive:true})
const browser=await launch()
try{
  const p=await browser.newPage({viewport:{width:1152,height:864},offline:true})
  const faults=errors(p)
  await p.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
  await p.waitForFunction(()=>window.poolQA)
  const q=groups['H+2'].nightBell
  async function at(loc=q,flags={}){
    await p.evaluate(async([loc,f])=>{await poolQA.place('H+2',loc,f);await poolQA.wait()},[loc,flags])
    return step(6)
  }
  const step=(n,k={})=>p.evaluate(([n,k])=>poolQA.step(n,k),[n,k])
  async function show(key){
    if(!images)return
    for(const mode of ['dv','clean','clay']){
      const url=await p.evaluate(m=>{poolQA.draw(m,m!=='dv');return m==='dv'?null:poolQA.image()},mode)
      const path=dir+'/'+key+'-'+mode+'.png'
      if(url)writeFileSync(path,Buffer.from(url.split(',')[1],'base64'))
      else await p.screenshot({path})
    }
  }
  const start=await at()
  assert.match(start.prompt,/服务铃/)
  await show('ready')
  let s=await step(50,{zoom:3.8})
  assert.match(s.prompt,/服务铃/);await show('rest')
  s=await step(2,{zoom:3.8,use:true})
  assert.equal(s.motion.hotelBell,1);await show('strike')
  const save=await p.evaluate(()=>poolQA.save())
  assert(save&&!save.flags.hotelBell)
  s=await step(100,{use:true})
  assert(!s.motion.hotelBell&&!s.flags.cartNote&&!s.flags.ledger&&!s.progress)
  assert.match(s.caption,/脚轮/);await show('echo')
  await p.evaluate(s=>poolQA.load(s),save)
  s=await step(160)
  assert(!s.motion.hotelBell&&!s.caption&&!s.flags.cartAt)
  await at(q,{mirror:1})
  s=await step(1,{use:true});assert.equal(s.motion.hotelBell,1)
  s=await step(108);assert(!s.caption)
  await at()
  // Keep E down while panning from an empty heading, then release it.
  const yaw=(await step(2)).pose.yaw
  await p.evaluate(yaw=>poolQA.point({yaw:yaw+1.73}),yaw)
  await step(5,{use:true})
  await p.evaluate(yaw=>poolQA.point({yaw}),yaw)
  s=await step(3,{use:true});assert(!s.motion.hotelBell)
  await step(2)
  s=await step(1,{use:true});assert.equal(s.motion.hotelBell,1)
  // A crouched viewer who cannot see over the marble must not be able
  // to ring the bell or take the register through the front panel.
  await at([5.01,1.58,6.67,5.01,1.82,5.61])
  s=await step(100,{crouch:true});assert(!s.prompt)
  s=await step(40,{crouch:true,use:true})
  assert(!s.motion.hotelBell&&!s.flags.ledger)
  // Read the ledger and ring before the record has left the caption.
  await at([5.25,1.58,6.504,6,1.18,5.631])
  s=await step(41,{use:true});assert(s.flags.ledger)
  const text=s.caption
  await step(1)
  await p.evaluate(()=>poolQA.point({yaw:-Math.atan2(.24,.894)}))
  s=await step(5);assert.match(s.prompt,/服务铃/)
  s=await step(1,{use:true});assert(s.motion.hotelBell)
  s=await step(88)
  assert.equal(s.caption,text)
  assert.deepEqual(faults,[])
  console.log('PASS · tap, holds, move-in, zoom, reload, open car, occlusion and uninterrupted register')
}finally{await browser.close()}
