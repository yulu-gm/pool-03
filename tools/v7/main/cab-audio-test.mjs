// Real keyboard, localStorage and WebAudio. Observe the landing chime's
// spatial feed, including its decay after the passenger changes floors.
// No QA page or debug input, no microphones or changes to system volume.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {launch,local,errors} from '../browser.mjs'
import {modules} from '../import.mjs'
const {car,slot}=await modules(`
  export {car} from './src/v7/main/lift'
  export {saveKey as slot} from './src/v7/shared/registry'`)
const args=process.argv.slice(2),low=args.includes('--low'),win=args.includes('--win')
const dir='checks/v7/'+(args.find(s=>s.startsWith('--out='))?.slice(6)||'cab-audio'+(win?'-win':'')+(low?'-low':''))
assert(/^checks\/v7\/[\w-]+$/.test(dir))
mkdirSync(dir,{recursive:true})
const url=local(args.find(s=>s.startsWith('--target='))?.slice(9)??'dist/POOL-03-V7.html')+(low?'?low':'')
function observe({save,slot,win}){
  if(win)Object.defineProperty(navigator,'platform',{get:()=> 'Win32'})
  if(!localStorage.getItem(slot))localStorage.setItem(slot,JSON.stringify(save))
  const links=new WeakMap(),connect=AudioNode.prototype.connect,start=AudioBufferSourceNode.prototype.start
  window.chimes=[]
  AudioNode.prototype.connect=function(node){
    if(!links.has(this))links.set(this,node)
    return connect.apply(this,arguments)
  }
  AudioBufferSourceNode.prototype.start=function(){
    const hit=links.get(this)
    if(hit?.type==='bandpass'&&Math.round(hit.frequency.value)===1448&&hit.Q.value===77){
      const feed=links.get(links.get(hit)),pan=links.get(links.get(feed))
      const e={gain:feed.gain.value,pan:pan?.pan?.value,at:this.context.currentTime}
      window.chimes.push(e)
      setTimeout(()=>{e.tail=feed.gain.value;e.after=this.context.currentTime-e.at},260)
    }
    return start.apply(this,arguments)
  }
}
const browser=await launch(),report=[]
try{
  for(const call of [false,true])for(const down of [true,false]){
    const name=(call?'call':'ride')+(down?'00':'05')
    if(args.some(s=>!s.startsWith('--'))&&!args.includes(name))continue
    const lowStop=down===call,origin=lowStop?'00':'H+2',target=down?'00':'H+2'
    const pose={x:car.x+.208,y:lowStop?car.bottom:car.top,z:call?
      lowStop?car.south+1.13:car.north-1.13:car.z,yaw:lowStop?0:Math.PI,pitch:0}
    const flags={l0C:1,power:1,tape:1,ledger:1,paper:1,mirror:1,liftDown:+!down}
    const save={version:7,floor:origin,pose,flags,visited:[],elapsed:81}
    const page=await browser.newPage({viewport:{width:768,height:576},offline:true})
    page.setDefaultTimeout(30000)
    const faults=errors(page),key=s=>page.keyboard.press(s)
    await page.addInitScript(observe,{save,slot,win})
    const hint=t=>page.waitForFunction(t=>{const h=document.querySelector('#hint');return !h.hidden&&h.textContent.includes(t)},t)
    const until=t=>page.waitForFunction(t=>document.querySelector('#tc').textContent.split(':').reduce((a,b)=>a*60+Number(b),0)>=t,t)
    const play=async()=>{
      await page.waitForSelector('body[data-ready="1"]')
      assert(!await page.evaluate(()=>window.poolQA))
      await page.locator('#play').click()
      await page.locator('#menu').waitFor({state:'hidden'})
    }
    const pause=async()=>{
      await key('p');await page.waitForSelector('#menu')
      return page.evaluate(k=>JSON.parse(localStorage.getItem(k)),slot)
    }
    await page.goto(url);await play()
    await hint(call?'呼叫':down?'下行':'上行')
    await key('e')
    if(call){
      await hint('靠站');await until(84)
      const mid=await pause()
      assert(mid.floor===origin&&mid.flags.liftCallAt&&mid.flags.liftDown===+!down)
      assert.equal(await page.evaluate(()=>chimes.length),0)
      await page.reload();await play();await hint('靠站')
    }
    await page.waitForFunction(()=>window.chimes[0]?.tail!=null)
    if(call){await until(93);await page.keyboard.down('w')}
    await hint(down?'上行':'下行')
    if(call)await page.keyboard.up('w')
    const last=await pause(),chimes=await page.evaluate(()=>window.chimes)
    assert(last.floor===target&&!last.flags.liftCallAt&&last.flags.liftDown===+down)
    assert(Math.abs(last.pose.y-(down?car.bottom:car.top))<.001)
    assert.equal(chimes.length,1)
    const e=chimes[0]
    console.log(name,e,'walked',Math.abs(last.pose.z-pose.z).toFixed(2))
    report.push({name,e,pose:last.pose,floor:last.floor})
    writeFileSync(dir+'/chime.json',JSON.stringify(report,null,2))
    assert(e.gain>.18&&Number.isFinite(e.pan)&&Math.abs(e.pan)>.03)
    if(!args.includes('--prior'))assert(e.tail>e.gain*.53,'Arrival chime muted at the floor change')
    if(call){
      assert(Math.abs(last.pose.z-pose.z)>1.61)
      await page.reload();await play();await hint(down?'上行':'下行');await until(last.elapsed+1)
      assert.equal(await page.evaluate(()=>chimes.length),0)
    }
    assert.deepEqual(faults,[])
    await page.close()
  }
  assert(report.length)
}finally{await browser.close()}
