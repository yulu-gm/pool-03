// Run against the V7 dev server or set POOL03_V7_URL to the offline HTML.
// All coordinates refer to feet in floor-local metres. The operator stays
// still, with the DV transfer disabled, during each pixel comparison.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { openGame } from '../browser.mjs'
import { seams } from '../../../src/v7/shared/seams.ts'
import { origin,passages } from '../../../src/v7/shared/world.ts'

const out=process.env.OUT || 'bake/tmp/v7-mall/stream-test'
// Count high-contrast pixels only. At 1280 x 960, a few edge pixels can
// differ with draw order. The smallest missing vista measured 983 pixels.
const limits={luma:20,pixels:64,metres:.0001}
await mkdir(out,{recursive:true})
const {browser,page,errors}=await openGame({width:1280,query:'qa&view=clean'})
const results={limits,views:{},travels:{},errors}
const look=(floor,x,z,tx,tz,y=0,ty=y+1.586)=>({
  floor,x,y,z,yaw:Math.atan2(x-tx,z-tz),pitch:Math.atan2(ty-y-1.586,Math.hypot(tx-x,tz-z))
})
async function view(name,pose,adjacent){
  const data=await page.evaluate(async({pose,adjacent,limits})=>{
    const qa=window.__v7,{stage,lens,frame}=qa
    await qa.warp(pose)
    // Move past the 150 ms grace period even on high-refresh displays.
    stage.stream(.21)
    const {pose:actual,visible,resident,room,supported,hit,lost,view}=await qa.shot(pose,'clean')
    const ground=stage.ground().floor(actual.x,actual.z,actual.y)
    const r={pose:actual,adjacent,visible,resident,room,supported,ground,hit,lost,view}
    const gl=lens.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
    // Compare the actual frame with an otherwise identical one including
    // the retired neighbour. Do not affect the game's streaming policy.
    if(adjacent&&!visible.includes(adjacent)){
      const cached=!!stage.registry.get(adjacent)
      const other=await stage.registry.load(adjacent)
      const snapshot=()=>{
        for(const a of stage.registry.all())if(a.root.visible)a.render?.(frame)
        lens.cut()
        lens.draw(frame.time,1/60,stage.active.ambient(pose).outside)
        const image=new Uint8Array(w*h*4)
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,image)
        return image
      }
      try{
        const a=snapshot()
        other.root.visible=true
        const b=snapshot()
        let brighter=0,darker=0,x0=w,x1=-1,y0=h,y1=-1,peak=0
        for(let i=0;i<a.length;i+=4){
          const delta=(b[i]+b[i+1]*2+b[i+2]-a[i]-a[i+1]*2-a[i+2])/4
          if(Math.abs(delta)<limits.luma)continue
          if(delta>0)brighter++;else darker++
          const x=i/4%w,y=h-1-Math.floor(i/4/w)
          x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1)
          peak=Math.max(peak,Math.abs(delta))
        }
        r.compare={brighter,darker,peak,box:peak?[x0,y0,x1,y1]:null}
        if(peak)r.reference=gl.canvas.toDataURL('image/jpeg',.95)
      }finally{
        other.root.visible=false
        if(!cached)stage.registry.unload(adjacent)
        snapshot()
      }
    }
    r.glError=gl.getError()
    return r
  },{pose,adjacent,limits})
  if(data.reference){
    await writeFile(out+'/'+name+'-loaded.jpg',Buffer.from(data.reference.split(',')[1],'base64'))
    delete data.reference
  }
  await page.locator('#finder').screenshot({path:out+'/'+name+'-clean.jpg',quality:95})
  results.views[name]=data
  const c=data.compare
  console.log(name,data.visible.join(' + '),c ? 'changed pixels: '+(c.brighter+c.darker):'')
  assert.deepEqual(data.pose,pose,'Unexpected camera pose at '+name)
}
async function travel(s,offset=0){
  const {id,nx,nz}=s,other=passages[id].find(f=>f!=='M1')
  const x=s.x+offset*nz,z=s.z-offset*nx
  const pose=look('M1',x-nx*.44,z-nz*.44,x+nx,z+nz,s.y)
  const route=await page.evaluate(async({pose,other,nx,nz,origin,limits})=>{
    const {stage,shot,save,stats,picture}=window.__v7
    await shot(pose,'clean')
    const result={other,swaps:[],steps:0,worst:0,failures:[]}
    const point=()=>{
      const {floor,x,y,z}=save.pose
      return [x+origin[floor][0],y+origin[floor][1],z+origin[floor][2]]
    }
    for(const sign of [1,-1]){
      save.pose.yaw=Math.atan2(-sign*nx,-sign*nz)
      for(let i=0;i<22;i++){
        const old=save.pose.floor,before=point(),dx=.04*sign*nx,dz=.04*sign*nz
        stage.move(dx,dz)
        stage.stream(1/30)
        const {pose,room,hit,supported,visible,lost}=stats(),after=point()
        const ground=stage.ground().floor(pose.x,pose.z,pose.y)
        result.steps++
        const error=Math.hypot(after[0]-before[0]-dx,after[1]-before[1],after[2]-before[2]-dz)
        result.worst=Math.max(result.worst,error)
        if(pose.floor!==old)result.swaps.push({floor:pose.floor,room,step:result.steps,visible})
        if(lost||hit||!supported||!(Math.abs(ground-pose.y)<limits.metres)||
           !visible.includes('M1')||!visible.includes(other)||
           (pose.floor===other&&visible.some(f=>f!==other&&f!=='M1'))||!(error<limits.metres))
          result.failures.push({pose,hit,supported,visible,lost,error,ground})
        if(i===10||i===11||i===21){
          picture('clean')
          await new Promise(requestAnimationFrame)
        }
      }
    }
    return result
  },{pose,other,nx,nz,origin,limits})
  const tag=id+(offset?String(offset):'')
  results.travels[tag]=route
  console.log(tag,'round trip',route.swaps.map(s=>s.floor).join(' → '),'invalid steps',route.failures.length)
}

// Check after collecting all evidence so one bad seam does not prevent
// inspecting the other four in the same run.
function verify(){
  const changes=[]
  for(const [name,v] of Object.entries(results.views)){
    const {pose,ground,visible,adjacent,compare}=v
    assert.equal(v.view,'clean',name)
    assert(!v.lost&&!v.hit&&v.supported&&Math.abs(ground-pose.y)<limits.metres,
      'Invalid viewpoint '+name+' '+JSON.stringify(v))
    assert.equal(v.glError,0,'WebGL error at '+name)
    assert(visible.includes(pose.floor)&&visible.every(f=>v.resident.includes(f)),'Unloaded floor at '+name)
    assert(visible.every(f=>f===pose.floor||Object.values(passages).some(p=>p.includes(f)&&p.includes(pose.floor))),
      'Unrelated floor at '+name+' '+visible)
    if(visible.includes(adjacent))continue
    assert(compare,'Missing occlusion comparison at '+name)
    const count=compare.brighter+compare.darker
    if(count>limits.pixels)changes.push({name,adjacent,count,box:compare.box})
  }
  const routes=Object.entries(results.travels)
  assert.equal(routes.length,6,'J, K, L, M and both N belts')
  for(const [tag,route] of routes){
    assert.equal(route.steps,44,tag)
    assert.deepEqual(route.swaps.map(s=>s.floor),[route.other,'M1'],'Wrong floor crossing at '+tag)
    if(tag!=='J')assert.equal(route.swaps[1].room,tag[0],'Wrong landing ambience at '+tag)
    assert.deepEqual(route.failures,[],'Discontinuity at '+tag+' '+JSON.stringify(route.failures[0]))
    assert(route.worst<limits.metres,tag)
  }
  const crossings=routes.reduce((n,[,r])=>n+r.swaps.length,0)
  assert.equal(crossings,12)
  assert.deepEqual(results.errors,[])
  assert.equal(results.glError,0)
  assert.deepEqual(changes,[],'Visible gaps when streaming '+JSON.stringify(changes))
  console.log(Object.keys(results.views).length,'views,',crossings,'crossings, 264 grounded steps, zero errors')
}
try{
  await page.evaluate(()=>{window.__v7.save.flags.repair=1})
  await view('farJ',look('M1',-26.7,5.95,-56.2,5.95),'B−2')
  await view('nearJ',look('M1',-27.98,5.95,-56.2,5.95),'B−2')
  await view('farK',look('M1',3.5,-6.1,-14.55,-8.05,5.8),'M2')
  await view('southK',look('M1',-19.52,9.4,-14.55,-8.05,5.8),'M2')
  await view('lowK',look('M1',-13.8,11.4,-14.55,-8.05,0,7.2),'M2')
  await view('farL',look('M1',31.85,-6.96,31.85,-10.55),'M2')
  await view('farM',look('M1',-39.2,1.3,-34.45,1.3,0,-.73),'M−1')
  await view('farN',look('M1',15.05,-12.25,15.686,-1.7,0,-1.1),'M−1')
  await view('backFarJ',look('B−2',1.7,11.2,25.8,11.2),'M1')
  await view('backNearJ',look('B−2',1.9,11.2,25.8,11.2),'M1')
  await view('backNearK',look('M2',-19.25,5.25,-19.25,7),'M1')
  await view('backFarK',look('M2',-15,-18.25,-19.25,7),'M1')
  await view('backDinerK',look('M2',-14.25,-22,-19.25,7),'M1')
  await view('backFarL',look('M2',-1.75,-18.75,19.25,-7),'M1')
  await view('backNearL',look('M2',19.25,-6.1,19.25,-7),'M1')
  await view('backNearM',look('M−1',-29.45,0,-30.45,0),'M1')
  await view('backFarM',look('M−1',-16,-19.25,-30.45,0),'M1')
  await view('backFarN',look('M−1',29.75,-7.25,6.65,-.53),'M1')
  await view('backSortingN',look('M−1',-11.5,15.25,6.65,-.53),'M1')
  await view('backNearN',look('M−1',7.286,.28,7.286,-4.25,0,3.45),'M1')
  for(const s of seams)for(const o of s.id==='N'?[-.636,.636]:[0])await travel(s,o)
  results.glError=await page.evaluate(()=>window.__v7.lens.renderer.getContext().getError())
  verify()
}finally{
  await browser.close()
  await writeFile(out+'/report.json',JSON.stringify(results,null,2))
}
