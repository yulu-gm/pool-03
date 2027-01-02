// Cross sections through manufactured handrails in the offline player.
// Projection uses the actual camera matrix for every dry rail,
// avoiding fixed pixel coordinates that change when the camera moves.
import assert from 'node:assert/strict'
import {launch,errors,local} from '../browser.mjs'
import {modules} from '../import.mjs'
import {groups} from '../cameras.mjs'
import {installMeter} from './linear.mjs'
const {frame,build,measure,charts}=await modules(`
  export {frame} from './src/v7/shared/world'
  export {build} from './src/v7/main/pools'
  export {measure} from './src/v7/shared/survey'
  export {charts} from './src/v7/shared/charts'
`)
const f=frame('P−1'),g=groups['P−1'],arg=k=>process.argv.includes('--'+k)
const survey=measure(build),atlas=charts(survey)
const mark=key=>survey.parts.filter(p=>p.mat.mark?.key.startsWith('pool:'+key))
const sills=survey.walks.filter(w=>w.id==='column-saddle')
assert.equal(sills.length,3)
assert.equal(mark('sill wear').length,3)
assert.equal(mark('foot scale').length,20)
assert.equal(mark('drain witness').length,3)
for(const s of sills){
  const near=mark('sill wear').filter(p=>{
    const e=p.matrix.elements
    return Math.hypot(e[12]-s.x,e[14]-s.z)<.001&&e[13]>s.y&&e[13]-s.y<.001
  })
  assert.equal(near.length,1)
  assert.equal(s.y,.074)
}
if(!arg('play')&&!arg('meter')&&!arg('cull')){
  console.log('P−1 · 3 kerbs · 20 stair ends · 3 drain repairs ·',atlas.checksum)
  process.exit()
}
const sections=[
  ['shade03',g.northRail03,[31.472,.09,-.303],[31.472,.59,-.303],.023],
  ['nose03',[29.45,.945,15.946,28.58,.112,15.069],[29.168,.118,15.31],[29.168,.55,15.31],.023],
  ['platform01',[.286,.962,-13.039,1.719,.326,-13.692],[1.399375,.274,-14.292],[1.399375,.903,-14.292],.024],
  ['wheel02',[12.914,1.58,1.694,11.711,.806,.012],[11.99715,.56,1.347],[11.99715,.799,1.347],.024],
  ['deep08',[-22.872,1.58,-19.255,-23.47,.417,-20.712],[-23.082,.103,-20.39],[-23.082,.531,-20.39],.023]
]
const section=sections.map(([key,q,lo,hi,r])=>({key,q,a:f.world(...lo),b:f.world(...hi),r}))
const browser=await launch()
try{
  const page=await browser.newPage({offline:true,viewport:{width:1152,height:864}})
  const failed=errors(page)
  if(arg('win'))await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=> 'Win32'}))
  await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(arg('low')?'&low':''))
  await page.waitForFunction(()=>window.poolQA,null,{timeout:39000})
  await page.evaluate(installMeter)
  const out=await page.evaluate(async({section,move})=>{
    const api=poolQA
    function median(array,t=.5){
      return +array.slice().sort((a,b)=>a-b)[Math.floor((array.length-1)*t)].toFixed(6)
    }
    function readRail(a,b,r){
      const {projection:m}=api.sensorInput()
      const values=[],peaks=[],centres=[]
      const focal=432*Math.hypot(m[1],m[5],m[9])
      function project([x,y,z]){
        const mul=i=>m[i]*x+m[i+4]*y+m[i+8]*z+m[i+12]
        const d=mul(3)
        return [576*(1+mul(0)/d),432*(1-mul(1)/d),focal*r/d]
      }
      const start=project(a),end=project(b)
      const dir=[start[1]-end[1],end[0]-start[0]],span=Math.hypot(...dir)
      const dx=dir[0]/span,dy=dir[1]/span
      inspectLight({},false,(data,w,h)=>{
        const k=w/1152
        const sample=(x,y)=>{
          const i=4*((h-1-Math.floor(y*k))*w+Math.floor(x*k))
          return data[i]*.244+data[i+1]*.672+data[i+2]*.084
        }
        for(let i=0;i<21;i++){
          const point=a.map((v,j)=>v+(b[j]-v)*i/20)
          const [x,y,width]=project(point)
          if(x<width||y<width||x>1152-width||y>864-width)continue
          const line=[]
          for(let j=-9;j<=9;j++){
            const d=j*width*.093
            line.push(sample(x+d*dx,y+d*dy))
          }
          // Use the weighted centre of the streak. The brightest
          // individual texel can swap sides as the image moves.
          const min=Math.min(...line),max=Math.max(...line)
          const mass=line.reduce((a,v)=>a+v-min,0)
          const centre=line.reduce((a,v,j)=>a+(v-min)*(j-9),0)/Math.max(.0001,mass)
          peaks.push(max);centres.push(centre)
          values.push(...line)
        }
      })
      if(values.length<90)throw Error('Short section '+JSON.stringify([start,end]))
      return {median:median(values),q05:median(values,.05),q95:median(values,.95),peak:median(peaks),centre:median(centres)}
    }
    const profiles={}
    for(const item of section){
      const {key,q,a,b,r}=item
      await api.place('P−1',q,{},5,q[1]);await api.wait()
      api.draw('clean')
      profiles[key]=readRail(a,b,r)
    }
    const wall=[16.722,1.58,13.094,15.741,1.364,14.274]
    await api.place('P−1',wall,{},5,1.58);await api.wait();api.draw('clean')
    const {patch}=inspectLight({joint:[631,199,636,228],tile:[652,199,684,228],sun:[613,86,784,614],soft:[347,298,584,652]})
    const walk=[],roll=[]
    if(move){
      // Strafe beside the north rail. Keep the tested vertical below
      // the bend clear of the nearer upright for the entire traverse.
      // Track a cylinder in 3D as it crosses the sensor. False flashes
      // appear as large frame-to-frame spikes in the profile median.
      const {a,b,r}=section[0]
      await api.place('P−1',[31.611,1.58,-1.454,31.611,.929,-.52],{},5,1.58)
      await api.wait()
      for(let i=0;i<27;i++){
        const s=await api.step(1,{right:.715},true)
        if(s.lost||s.recoveries||s.room!=='sun')throw Error('Lost strafe')
        const {centre,peak,median}=readRail(a,b,r)
        roll.push({x:+s.local.x.toFixed(4),centre,peak,median})
      }

      // Approach from the water, climb all ten steps, then go back in.
      // Repeat on the shallow-hall saddle to the 08 diving hall.
      for(const [x,y,z,goal,far]of [[18.4,-1.555,3.397,-1.317,'sun'],[-20,0,-15.27,-19.408,'abyss']]){
        await api.place('P−1',[x,y+1.58,z,x,y+1.58,goal],{},5,1.58)
        await api.wait()
        let s=api.draw('dv'),step=0,high=y,frames=0
        const room=s.room
        for(const sign of [1,-1]){
          const target=sign>0?goal:z
          for(let i=0;i<480&&(s.local.z-target)*sign>.02;i++){
            const before=s.local.y
            s=await api.step(1,{forward:sign},true)
            const h=s.local.y
            step=Math.max(step,Math.abs(h-before));high=Math.max(high,h);frames++
            if(s.lost||s.recoveries||Math.abs(s.local.x-x)>.017||step>.177)
              throw Error('Invalid step '+JSON.stringify({p:s.local,step}))
          }
          if(s.room!==(sign>0?far:room)||Math.abs(target-s.local.z)>.041||Math.abs(s.local.y-(sign>0?0:y))>.009)
            throw Error('Landing blocked '+JSON.stringify({p:s.local,room:s.room,target,frames}))
        }
        walk.push({room,far,frames,step:+step.toFixed(4),high:+high.toFixed(4)})
      }
    }
    const state=api.state()
    return {profiles,patch,walk,roll,hdr:state.hdr,checksum:state.stats.find(s=>s.id==='P−1').checksum}
  },{section,move:arg('play')})
  assert.equal(atlas.checksum,out.checksum,'Stale offline package')
  if(arg('json'))console.log(JSON.stringify(out))
  else{
    console.log('P−1 ·',out.profiles,out.walk)
    console.log('03 · low grout / tile',out.patch.joint.lo,out.patch.tile.mid)
  }
  if(arg('cull')){
    // Through both transfer openings with either position of the gate.
    // The oblique clip reverses when the operator ducks below the water.
    const pairs=await page.evaluate(async cases=>{
      const a=poolQA,c=document.querySelector('#screen'),gl=c.getContext('webgl2'),n=c.width*c.height
      const pixels=on=>{
        a.culling(on)
        const frame=a.draw('clean'),rgba=new Uint8Array(n*4)
        gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
        return {rgba,tri:frame.gpu.triangles,samples:frame.samples,plane:frame.lastPlane}
      }
      const changes=[]
      for(const [key,q,h=0] of cases)for(const drain of [0,1]){
        await a.place('P−1',q,{drain},5,q[1]-h);await a.wait()
        const before=pixels(false),after=pixels(true)
        let changed=0,max=0,mass=0
        for(let i=0;i<n*4;i+=4){
          let d=0
          for(let j=0;j<3;j++)d=Math.max(d,Math.abs(before.rgba[i+j]-after.rgba[i+j]))
          if(d>1)changed++
          mass+=d;max=Math.max(max,d)
        }
        changes.push({key,drain,n,changed,max,mass,samples:after.samples,plane:after.plane,full:before.tri,visible:after.tri})
      }
      return changes
    },[['sunlight',g.sunlight],['lip03',g.lip03],['gate',[35.82,.954,5.117,-5.72,-.343,.03]],
      ['rise',[33.995,.025,7.23,18.72,.76,7.12],-1.555],
      ['under',[33.881,-.514,7.165,18.72,.915,6.74],-1.555]])
    for(const pair of pairs){
      if(!arg('json'))console.log('03 · cull',pair.key,pair.drain,pair.full,pair.visible,pair.changed,pair.max)
      const {n,changed,max,mass,samples}=pair
      assert(pair.visible<=pair.full)
      assert(max<=1||samples>1&&changed<=.0001*n&&max<=48&&mass<=.00035*n,JSON.stringify(pair))
    }
  }
  assert.equal(failed.length,0)
  const {profiles:{shade03,nose03,wheel02,deep08},patch:{joint,tile},roll}=out
  for(const [name,p] of Object.entries(out.profiles)){
    assert(p.median>.011&&p.q95<.55,name+' vanished or overexposed')
    assert(p.q95>1.32*p.q05,name+' flat tube')
  }
  assert(shade03.q95>.036&&shade03.q05<.038,'03 rear pickup')
  assert(nose03.q95>.07&&wheel02.peak>.041&&deep08.peak>.029,'Missing bright edge')
  if(out.hdr)assert(joint.lo<.385*tile.mid&&tile.mid>1.7,'Sunlit grout or shaft missing')
  else assert(joint.lo<.841*tile.mid,'Grout clips in RGBA8')
  if(arg('play')){
    assert.equal(roll.length,27)
    assert(Math.abs(roll.at(-1).x-roll[0].x)>.4)
    const locations=roll.map(s=>s.centre)
    assert(Math.max(...locations)-Math.min(...locations)>.47,'Static highlight')
    for(let i=1;i<roll.length;i++)assert(Math.abs(roll[i].median-roll[i-1].median)<.006,'Rail strobe')
    assert.equal(out.walk[1].high,.074)
  }
}finally{await browser.close()}
