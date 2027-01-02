// Walk an existing night-shift save. Compare the real linear render
// across the two frames that straddle the crossing, without a menu cut.
import {launch,errors,local} from '../browser.mjs'
import {installMeter} from './linear.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const low=process.argv.includes('--low')
const browser=await launch()
const dir='checks/v7/night-step'+(low?'-low':'')
mkdirSync(dir,{recursive:true})
try{
 const p=await browser.newPage({offline:true,viewport:{width:960,height:720}})
 if(process.argv.includes('--win'))await p.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=>'Win32'}))
 const failures=errors(p)
 await p.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
 await p.waitForFunction(()=>window.poolQA,null,{timeout:54000})
 await p.evaluate(installMeter)
 for(const [mode,x] of [['walk',13.95],['crouch',13.835],['run',14.048]]){
  const result=await p.evaluate(async({mode,x})=>{
    const a=poolQA,check=(ok,why)=>{if(!ok)throw Error(why)}
    const crouch=mode==='crouch',sprint=mode==='run'
    let s=await a.place('L0',[x,1.58,-7.941,13.95,1.084,-9.03],{night:1,shadow:2})
    await a.wait()
    await a.step(33,{crouch})
    s=await a.step(21,{use:true,crouch})
    check(s.progress>.45&&!s.flags.l0Hatch&&!s.dispatchView,'premature release')
    await a.step(18,{crouch})
    s=await a.step(40,{use:true,crouch})
    check(s.floor==='L0'&&s.flags.l0Hatch&&!s.flags.l0Posted,'lock and passage must be separate')
    await a.step(43,{crouch})
    s=a.draw('clean')
    check(s.dispatchView&&s.active.includes('M−1')&&s.motion.dispatchSwing===1,'no receiving room')
    const open=a.save()
    const preview=a.submissions().filter(r=>r.name.startsWith('M−1:'))
    check(preview.length>0&&preview.every(r=>!r.eye),'no far eye')
    const dist=s.local.z
    await a.step(15,{forward:-1,crouch})
    s=await a.step(12,{crouch})
    check(s.floor==='L0'&&s.local.z>dist+.23,'retreat into office')
    await a.load(open)
    await a.wait()
    s=a.draw('clean')
    check(s.dispatchView&&s.motion.dispatchSwing===1,'open threshold lost on reload')
    const initial=s.local
    let before,after
    const capture=()=>{
      let samples=[]
      const {ev,peak,dark}=inspectLight({},false,(pix,w,h)=>{
        for(let y=4;y<h;y+=8)for(let x=4;x<w;x+=8){
          let i=4*(x+y*w)
          samples.push(.244*pix[i]+.672*pix[i+1]+.084*pix[i+2])
        }
      })
      return {samples,ev,peak,dark}
    }
    let n=0
    const max=sprint?.087:crouch?.023:.045
    let travel=0
    for(;n<155;n++){
      let from=s.local
      if(from.z+9.608<=max+.007){
        a.draw('clean');before=capture()
      }
      s=await a.step(1,{forward:1,crouch,sprint})
      check(s.ground&&!s.loading&&!s.lost,'unloaded or unsupported '+n)
      if(s.floor!=='L0'){
        const at=s.local
        check(!!before&&s.room==='sorting'&&s.floor==='M−1','arrival point')
        let step=Math.hypot(at.x+8.15-(from.x-13.95),at.z-9.8-(from.z+9.608))
        check(step>max*.80&&step<max+.001,'step length '+step)
        check(Math.abs(at.pitch-initial.pitch)<.001&&Math.abs(at.yaw-initial.yaw)<.001,'body rotated during transit')
        check((s.y<1.1)===crouch,'posture lost')
        s=a.draw('clean');after=capture()
        check(!s.dispatchView&&s.flags.l0Posted&&!s.motion.dispatch&&s.flags.night&&!s.flags.call,'back door remains')
        const diff=after.samples.map((v,i)=>Math.abs(v-before.samples[i])).sort((a,b)=>a-b)
        const mean=v=>v.reduce((s,f)=>s+f,0)/v.length
        const ratio=mean(after.samples)/mean(before.samples),delta=mean(diff)
        check(ratio>.75&&ratio<1.3&&delta<.135&&after.dark<.05,'jump in received frame '+[ratio,delta,after.dark])
        const save=a.save()
        await a.step(55,{forward:-1,crouch})
        check(a.state().floor==='M−1','reverse transit')
        await a.load(save);s=a.draw('clean')
        check(s.floor==='M−1'&&s.room==='sorting'&&s.flags.l0Posted&&!s.dispatchView,'restored one-way crossing')
        return {mode,steps:n+1,step,travel:travel+step,preview:preview.length,ratio,delta,p90:diff[Math.floor(.9*diff.length)],y:s.y}
      }
      travel+=Math.hypot(s.local.x-from.x,s.local.z-from.z)
    }
    throw Error('threshold blocked '+JSON.stringify(s.local))
  },{mode,x})
  console.log(result)
  writeFileSync(dir+'/'+mode+'.json',JSON.stringify(result))
 }
 // Check the floor next to the false wall, in linear incident light.
 // Reading from the same eye in both states catches a lit rectangle
 // baked into the floor even if all three lengths of trim are present.
 for(const mode of ['clean','clay']){
   const seam=await p.evaluate(async mode=>{
     const sample=async flags=>{
       const a=poolQA
       await a.place('L0',[14,1.58,-5.6,14,.92,-3.6],flags)
       await a.wait()
       const s=a.draw(mode)
       const {left,mid,right}=inspectLight({mid:[504,734,648,783],left:[31,734,100,783],right:[1052,734,1121,783]}).patch
       return {open:s.motion.ghosthall,mid:mid.mid,contrast:2*mid.mid/(left.mid+right.mid)}
     }
     return {closed:await sample({night:1,shadow:2}),open:await sample({shadow:1,l0Seen:1,l0Window:7})}
   },mode)
   console.log(mode,seam)
   assert.equal(seam.closed.open,0)
   assert.equal(seam.open.open,1)
   assert(seam.closed.contrast<1.55&&seam.closed.mid<.68*seam.open.mid,'lit threshold after sealing')
   assert(seam.open.contrast>1.75,'missing borrowed light')
 }
 assert.deepEqual(failures,[])
}finally{await browser.close()}
