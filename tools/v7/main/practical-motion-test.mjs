// Pair independently lit, identical 60 Hz instants. This catches a shadow
// popping in/out even if the view and the scene are moving together.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {launch,local,errors} from '../browser.mjs'
import {installMeter} from './linear.mjs'
const args=process.argv.slice(2)
const win=args.includes('--win'),low=args.includes('--low')
const folder='checks/v7/foot-movement'+(win?'-win':'')+(low?'-low':'')
mkdirSync(folder,{recursive:true})
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:640,height:480},offline:true})
  const failed=errors(page)
  if(win)await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=>'Win32'}))
  await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA,null,{timeout:40000})
  await page.evaluate(installMeter)
  const report=[]
  for(const [id,floor,q,flags,steps,action] of [
    ['east','L0',[3.5,1.56,1.21,4.45,.025,1.21],{"l0C":1,"l0Fuse":1,"l0Key":1,"l0Seen":1},164,'walk'],
    ['crouch','L0',[6.358,1.56,1.21,7.59,.19,1.21],{"l0C":1,"l0Fuse":1,"l0Key":1,"l0Seen":1},96,'crouch'],
    ['turn','L0',[6.358,1.56,1.21,7.59,.19,1.21],{"l0C":1,"l0Fuse":1,"l0Key":1,"l0Seen":1},130,'turn'],
    ['garage','B−2',[21.63,1.58,.354,22.67,.107,.355],{power:1,l0C:1},100,'walk'],
    ['hotel','H+2',[-24.31,1.58,7.09,-23.17,.064,7.09],{},100,'walk']
  ]){
    if(args.includes('--one')&&!args.includes(id))continue
    const rows=await page.evaluate(async({floor,q,flags,steps,action})=>{
      const a=window.poolQA
      await a.place(floor,q,flags,4,q[1])
      await a.wait()
      a.draw('clean');a.draw('clean')
      const initial=a.state()
      const shot=(v)=>{
        a.practical(v)
        const s=a.draw('clean')
        let pixels
        const {hot}=inspectLight({},false,p=>{pixels=p})
        return {pixels,hot,s}
      }
      let last=null
      const data=[]
      for(let f=0;f<steps;f++){
        if(action==='turn')a.point({yaw:initial.pose.yaw+Math.PI*2*f/(steps-1),pitch:initial.pose.pitch})
        await a.step(1,{forward:action==='walk'?1:0,crouch:action==='crouch'&&f>=12&&f<56})
        const a0=shot(false),a1=shot(true)
        const {s}=a1,old=a0.pixels,lit=a1.pixels
        let loss=0,diff=0,rise=0,total=0
        for(let i=1;i<old.length;i+=4){
          const delta=old[i]-lit[i]
          if(-delta>rise)rise=-delta
          loss+=delta;total+=old[i]
          if(last)diff+=Math.abs(delta-last[i])
          lit[i]=delta
        }
        last=lit
        data.push({f,eye:s.y,local:s.local,room:s.room,loss:loss/total,diff:diff/total,rise,hot:a1.hot,
          views:s.localCast?.views??0,draw:s.gpu.calls-a0.s.gpu.calls,poly:s.gpu.triangles-a0.s.gpu.triangles,programs:s.programs})
      }
      return data
    },{floor,q,flags,steps,action})
    const peak=(k)=>rows.reduce((p,c)=>p[k]>c[k]?p:c)
    const p=peak('diff'),start=rows[0],end=rows.at(-1)
    const summary={id,frames:rows.length,first:start.local.x,last:end.local.x,
      loss:peak('loss').loss,mean:rows.reduce((n,r)=>n+r.loss,0)/rows.length,
      jump:p.diff,at:p.f,draws:rows.filter(r=>r.draw).length,
      hot:peak('hot').hot,rise:peak('rise').rise,range:[Math.min(...rows.map(r=>r.eye)),peak('eye').eye]}
    console.log(summary)
    assert.equal(rows.length,steps)
    for(const r of rows){
      assert.equal(r.rise,0,id+' brightened a receiver')
      assert.equal(r.hot,0)
      assert(r.views>=0&&r.views<=(low?0:4))
      assert.equal(r.draw,+!!r.views)
      assert.equal(r.poly,r.views*1775)
      assert.equal(r.programs,start.programs)
      assert(r.loss>=0&&r.loss<.52)
    }
    if(action==='walk')assert(end.local.x-start.local.x>steps*.039,id+' did not traverse the lamp')
    if(action==='crouch')assert(summary.range[0]<.96&&start.eye>1.53&&end.eye>1.55)
    if(action==='turn')assert(Math.abs(start.loss-end.loss)<.003)
    if(low)assert.equal(summary.loss,0)
    else{
      assert(summary.loss>.022&&summary.mean>.004,id+' no local shadow')
      // Integrate |L_off - L_on| in consecutive frames, not exposure.
      // Larger than 4% in one tick indicates a view/slot switch.
      assert(summary.jump<.04,id+' jump at '+summary.at+' '+summary.jump)
    }
    report.push(summary)
    writeFileSync(folder+'/'+id+'.json',JSON.stringify(rows,null,2))
  }
  writeFileSync(folder+'/summary.json',JSON.stringify(report,null,2))
  assert.deepEqual(failed,[])
}finally{await browser.close()}
