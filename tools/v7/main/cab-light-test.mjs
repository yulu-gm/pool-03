// H. The luminous face, the diffuse source and the reflection source share
// one moving frame. Confirm the 00 side lights against the adjoining module.
// --play also compares sensor readings in the actual offline build.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {modules} from '../import.mjs'
import {launch,local,errors} from '../browser.mjs'
import {installMeter} from './linear.mjs'

const {build,moon,measure,frame,car,incidence,directional,charts,jointMatrix,jointVisible,T}=await modules(`
  export * as T from 'three'
  export {build,car} from './src/v7/main/lift'
  export {build as moon} from './src/v7/main/moon'
  export {measure,jointMatrix,jointVisible} from './src/v7/shared/survey'
  export {frame} from './src/v7/shared/world'
  export {incidence} from './src/v7/shared/incidence'
  export {directional} from './src/v7/main/coatings'
  export {charts} from './src/v7/shared/charts'`)
const scene=measure(build),m=JSON.parse(readFileSync('assets/v7/main/lift.json','utf8'))
const profile=incidence(scene),emitters=scene.lights.filter(l=>l.id==='H:diffuser')
const near=(a,b)=>Math.abs(a-b)<1e-5
assert(directional('lift'))
assert.equal(m.quality,22)
assert.equal(m.checksum,charts(scene).checksum)
assert.equal(m.probe.gradients.checksum,profile.checksum)
assert.equal(emitters.length,4)
let addressed=0
for(const [i,p] of scene.parts.entries()){
  const joint=scene.joints[p.moving]
  if(!joint)continue
  const charted=profile.rect.slice(i*24,i*24+24).some(Boolean)
  if(joint.key!=='liftTravel')assert(!charted,'Travel-independent slider acquired a stationary field')
  else if(charted)addressed++
}
assert(addressed>30)
const covers=scene.parts.filter(p=>p.mat.mat==='lamp'&&scene.joints[p.moving]?.key==='liftTravel')
assert.equal(covers.length,4)
for(const src of emitters){
  const matches=covers.filter(p=>{
    const a=p.matrix.elements
    return near(a[12],src.x)&&near(a[14],src.z)&&near(a[13]-src.y,.00188)
  })
  assert.equal(matches.length,1)
  const p=matches[0],a=p.matrix.elements
  assert(near(a[0],src.w)&&near(a[6],src.d)&&a[9]<0)
  assert(src.distribution==='strip'&&!src.transfer&&near(p.mat.emit/src.power,11.1))
  assert.equal(p.mat.color,src.color)
  assert.equal(p.mat.circuit,src.circuit)
  assert.deepEqual(scene.joints[p.moving].delta,[0,-car.drop,0])
}
const lobby=frame('00'),room=measure(moon),cross=scene.lights.filter(l=>l.normal&&Math.abs(l.normal[0])>.9)
assert.equal(cross.length,4)
for(const src of cross){
  const y=src.y-(src.transfer?car.drop:0)
  const matches=room.lights.filter(l=>{
    if(!l.normal)return false
    const p=lobby.world(l.x,l.y,l.z)
    const n=lobby.world(...l.normal).map((v,i)=>v-lobby.world(0,0,0)[i])
    return near(p[0],src.x)&&near(p[1],y)&&near(p[2],src.z)&&n.every((v,i)=>near(v,src.normal[i]))
  })
  assert.equal(matches.length,1,'Clock-hall side light off its aperture')
  const l=matches[0]
  for(const k of ['color','power','circuit','w','d'])assert.equal(l[k],src[k])
}
console.log('H',m.checksum,emitters.length,'diffusers,',cross.length,'cage projections,',addressed,'co-moving receivers')

// The old ceiling returns shared a 32 mm strip with the headliner.
// Audit same-facing, coplanar faces on the orthogonal panels at both
// service stops, including the pocket when the moving leaves are stacked.
const unit=new T.Box3().setFromCenterAndSize(new T.Vector3(),new T.Vector3(1,1,1))
for(const level of [0,1])for(const open of [0,.5,1]){
  const motion={liftTravel:level,liftTop:level?0:open,liftBottom:level?open:0}
  const planes=new Map()
  for(const [index,p] of scene.parts.entries()){
    if(p.kind!=='box'||p.mat.bakeOnly)continue
    const a=p.matrix.elements
    if([0,4,8].some(o=>a.slice(o,o+3).filter(v=>Math.abs(v)>1e-7).length>1))continue
    const b=unit.clone().applyMatrix4(p.matrix),j=scene.joints[p.moving]
    if(j){
      const value=motion[j.key]||0
      if(!jointVisible(j,value))continue
      b.applyMatrix4(jointMatrix(j,value,new T.Matrix4(),level))
    }
    const lo=b.min.toArray(),hi=b.max.toArray()
    for(let i=0;i<3;i++)for(const sign of [-1,1]){
      const d=sign>0?hi[i]:lo[i],key=[i,sign,Math.round(d*1e6)].join(',')
      const group=planes.get(key)??[],u=(i+1)%3,v=(i+2)%3
      for(const q of group){
        const overlap=k=>Math.min(hi[k],q.hi[k])-Math.max(lo[k],q.lo[k])
        assert(overlap(u)<1e-5||overlap(v)<1e-5,'Coplanar H panels '+q.index+' / '+index+' at '+key)
      }
      group.push({index,lo,hi})
      planes.set(key,group)
    }
  }
}

const args=process.argv.slice(2),low=args.includes('--low'),win=args.includes('--win')
if(!args.includes('--play'))process.exit(0)
const dir='checks/v7/cab-light'+(win?'-win':'')+(low?'-low':'')
mkdirSync(dir,{recursive:true})
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:896,height:672},offline:true})
  if(win)await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=> 'Win32'}))
  const failures=errors(page)
  await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA)
  await page.evaluate(installMeter)
  const rows=[]
  for(const up of [false,true]){
    await page.evaluate(async up=>{
      const a=poolQA
      await a.place(up?'00':'H+2',up?[-17.73,1.58,1.2375,-20.5,1.42,1.2375]:
        [1.75,1.58,17.63,1.75,1.42,21],{mirror:1,liftDown:+up},4,1.58)
      await a.wait()
      await a.step(2);await a.step(1,{use:true});await a.wait()
    },up)
    let last=0
    for(const tick of [32,114,300,511,574]){
      // Look straight through each half-open door. In the sealed cabin
      // the same wall sample must survive both directions of travel.
      const yaw=tick===32?(up?Math.PI:0):tick===574?(up?0:Math.PI):-1.328
      const row=await page.evaluate(async([n,yaw])=>{
        const a=poolQA
        a.point({yaw,pitch:-.196})
        await a.step(n)
        const capture=(mode,relief)=>{
          a.relief(relief)
          const s=a.draw(mode)
          let pixels
          const {hot,dark,ev,patch}=inspectLight({wood:[691,310,811,523]},false,p=>pixels=p)
          return {s,pixels,dark,hot,ev,wood:patch.wood.mid}
        }
        const compare=mode=>{
          const plain=capture(mode,0),lit=capture(mode,1)
          if(plain.s.gpu.calls!==lit.s.gpu.calls||plain.s.gpu.triangles!==lit.s.gpu.triangles)throw Error('Draw cost changed')
          let changed=0,gain=0,loss=0
          for(let i=1;i<plain.pixels.length;i+=4){
            const d=(lit.pixels[i]-plain.pixels[i])/Math.max(.01,plain.pixels[i])
            if(Math.abs(d)>.003)changed++
            if(d>.004)gain++
            if(d<-.004)loss++
          }
          const {s,hot,dark,ev,wood}=lit
          return {hot,dark,ev,wood,changed,gain,loss,travel:s.motion.liftTravel,y:s.pose.y,
            doors:[s.motion.liftTop,s.motion.liftBottom],ride:s.ride,tag:s.tag}
        }
        return {clay:compare('clay').changed,...compare('clean')}
      },[tick-last,yaw])
      last=tick
      rows.push({up,tick,yaw,...row})
      console.log(up?'up':'down',tick,row.travel.toFixed(4),row.wood,row.ev,row.changed,row.gain,row.loss,row.clay)
      assert(row.ride&&row.tag==='H'&&near(row.y,car.top-row.travel*car.drop))
      assert.equal(row.hot,0);assert(row.dark<.08)
      assert.equal(row.clay,0)
      if(low)assert.equal(row.changed,0)
      else assert(row.gain>100&&row.loss>100)
      if(tick===32||tick===574)assert(row.doors.some(v=>v>.4&&v<.6))
      else assert(row.doors.every(v=>v===0))
    }
    const sealed=rows.slice(-4,-1)
    for(const key of ['wood','ev']){
      const r=sealed.map(v=>v[key])
      assert(Math.min(...r)>.002&&Math.max(...r)<Math.min(...r)*1.04+.0005,key+' drift '+r)
    }
  }
  assert.deepEqual(failures,[])
  writeFileSync(dir+'/signals.json',JSON.stringify(rows,null,2))
}finally{await browser.close()}
