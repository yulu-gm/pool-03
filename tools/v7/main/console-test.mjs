import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {Matrix4,Box3} from 'three'
import {modules} from '../import.mjs'
import {launch,local,errors} from '../browser.mjs'

// Verify the physical parts, including the frames between the screenshots.
// Keep the desk, cassette tray and cord entirely inside the existing counter.
const {consoleDesk,consoleMotion,ledger,measure,jointVisible,jointMatrix}=await modules(`
  export {consoleDesk} from './src/v7/main/hotel/console'
  export {consoleMotion} from './src/v7/main/hotel/console-motion'
  export {ledger} from './src/v7/main/hotel/front'
  export {measure,jointVisible,jointMatrix} from './src/v7/shared/survey'
`)
const desk=measure(consoleDesk),book=measure(ledger)
assert.equal(desk.solids.length+book.solids.length,0)
const unit=new Box3().setFromArray([-.5,-.5,-.5,.5,.5,.5])
const tray=new Matrix4().makeRotationY(-.023).setPosition(.796,0,.063).invert()
function box(s,part,m,relative){
  const j=s.joints[part.moving],k=m[j.key]??0
  if(!jointVisible(j,k))return null
  const pose=jointMatrix(j,k,new Matrix4(),j.carrier?m[j.carrier.key]:0).multiply(part.matrix)
  if(relative)pose.premultiply(relative)
  return unit.clone().applyMatrix4(pose)
}
const group=(s,key)=>s.parts.filter(p=>s.joints[p.moving]?.key===key)
const needles=group(desk,'meter')
assert.equal(needles.length,2)
const tag=group(desk,'consign'),plug=group(desk,'pullCord').filter(p=>desk.joints[p.moving].move)
const tape=group(desk,'master').find(p=>p.kind==='box')
const leaf=group(book,'ledger')[0],back=group(book,'ledgerBack')[0]
assert(tag.length>4&&plug.length>3&&tape&&leaf&&back)
for(let i=0;i<=240;i++){
  const u=i/240,m={ledger:u,master:1}
  consoleMotion(m,u)
  assert.equal(m.syncTape,u)
  assert.equal(m.pullCord,0)
  assert.equal(m.meter,0)
  const b=box(book,leaf,m),c=box(book,back,m)
  for(const side of ['min','max'])assert(b[side].distanceTo(c[side])<.005,'turned leaf separates')
  for(const p of tag){
    const q=box(desk,p,m,tray)
    if(!q){assert(u<.17);continue}
    if(q.min.y>.034){
      assert(q.max.z<.386&&q.max.y<.2,'tag outside desk')
      continue
    }
    assert(q.min.x>-.119&&q.max.x<.119&&q.min.z>-.2295&&q.max.z<.2295,'tag hits tray')
    assert(q.min.y>.02045,'tag below felt')
  }
  assert(box(desk,tape,m).min.y>=.11149,'cassette below carrier')
  m.done=u;consoleMotion(m,0)
  for(const p of needles){
    const bounds=box(desk,p,m),[x,y]=desk.joints[p.moving].origin
    const center=bounds.getCenter(bounds.min.clone())
    assert(center.y>y+.014&&bounds.max.y<y+.063,'meter escapes scale')
    if(m.meter===0)assert(center.x>x+.012,'meter rests on high side')
    if(m.meter>.76)assert(center.x<x-.006,'meter swings away from red')
  }
  const tip=Math.min(...plug.map(p=>box(desk,p,m).min.y))
  if(u<=.548)assert(Math.abs(tip-.057)<.0001,'jack leaves early')
  if(u>=.905)assert(tip>.106,'jack not clear')
}
console.log('05 desk • 241 poses • bound leaf, felt tray, 04 sled, captive 00 plug')

const images=process.argv.includes('--images'),low=process.argv.includes('--low')
const folder='checks/v7/console'+(low?'-low':'')
if(images)mkdirSync(folder,{recursive:true})
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:1152,height:864}})
  const failures=errors(page)
  await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA,null,{timeout:30000})
  const step=(count,use=false)=>page.evaluate(([count,use])=>window.poolQA.step(count,{use}),[count,use])
  const draw=async(name,all=false)=>{
    for(const mode of all&&images?['clean','dv','clay']:['clean']){
      const png=await page.evaluate(({mode,images})=>{
        const a=window.poolQA
        a.draw(mode)
        return mode==='dv'||!images?null:a.image()
      },{mode,images})
      if(!images)continue
      const path=folder+'/'+name+'-'+mode+'.png'
      if(png)writeFileSync(path,Buffer.from(png.split(',')[1],'base64'))
      else await page.screenshot({path})
    }
  }
  const station=[8.28,1.58,6.437,8.19,1.276,5.628]
  async function face(flags={},q=station){
    await page.evaluate(({q,flags})=>window.poolQA.place('H+2',q,flags,6,q[1]),{q,flags})
    const s=await step(2)
    assert.equal(s.room,'front')
    return s
  }
  let state=await face({},[6.137,1.58,6.422,5.884,1.17,5.63])
  assert.match(state.prompt,/142/)
  assert.equal(state.motion.ledgerBack,1)
  await draw('registry',true)
  state=await step(42,true)
  assert.equal(state.flags.ledger,1)
  assert(state.motion.ledger>.25&&state.motion.ledger<.72)
  await draw('turn',true)
  state=await step(15)
  assert.equal(state.motion.ledgerBack,0)
  await draw('mercer',true)

  const ready={master:1,badge:1,ledger:1}
  for(const [f,reason] of [[{},/04/],[{master:1},/041/],[ready,/总机/]]){
    state=await face(f)
    assert.match(state.prompt,reason)
    if(!f.master)await draw('empty',true)
    state=await step(100,true)
    assert(!state.flags.done&&!state.motion.syncTape&&!state.motion.consign)
  }
  for(const clue of ['record','call','paper']){
    state=await face({...ready,[clue]:1})
    assert.match(state.prompt,/对齐/)
    state=await step(51,true)
    assert.equal(state.motion.seatTape,1)
    assert(state.motion.syncTape>.55&&state.motion.syncTape<.67)
    assert(state.motion.consign>.75&&state.motion.consign<1)
    assert(!state.motion.done&&!state.motion.pullCord)
    state=await step(2)
    for(const key of ['consign','syncTape','reel','seatTape','pullCord','meter'])
      assert.equal(state.motion[key],0,key+' after release')
  }
  await draw('ready',true)
  state=await step(23,true)
  assert(state.motion.seatTape>0&&state.motion.seatTape<1)
  await draw('seat')
  state=await step(17,true)
  await draw('handover',true)
  state=await step(45,true)
  assert(!state.flags.done)
  state=await step(1,true)
  assert.equal(state.flags.done,1)
  const saved=await page.evaluate(()=>window.poolQA.save())
  assert(saved.flags.done)
  state=await step(2)
  assert(state.motion.meter>.79)
  await draw('first-knock',true)
  state=await step(10)
  assert(state.motion.meter<.4)
  state=await step(7)
  assert(state.motion.meter>.71)
  await draw('second-knock')
  state=await step(31)
  assert(state.motion.meter>.28)
  assert.equal(state.motion.pullCord,0)
  await draw('scrape')
  state=await step(41)
  assert(state.motion.pullCord>.41&&state.motion.pullCord<.61)
  await draw('pull',true)
  state=await step(38)
  assert.equal(state.motion.pullCord,1)
  assert.equal(state.motion.meter,0)
  assert.equal(state.motion.reel,1)
  await draw('returned',true)
  const complete=await page.evaluate(()=>window.poolQA.state())
  const loaded=await page.evaluate(save=>window.poolQA.load(save),saved)
  for(const key of ['ledgerBack','syncTape','pullCord','meter','consign','seatTape','reel'])
    assert.equal(loaded.motion[key],complete.motion[key],key+' on reload')
  await draw('restored')
  assert.deepEqual(failures,[])
  console.log('05 desk • 3 guards, 3 verification paths, interrupted playback, both knocks, scrape, line release and mid-action save')
  console.log(complete.gpu.calls+' draws, '+complete.gpu.triangles+' triangles in returned view')
}finally{await browser.close()}
