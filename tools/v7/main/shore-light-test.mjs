// node tools/v7/main/shore-light-test.mjs [--play] [--low] [--win]
// Physical aperture checks and a moving radiance measurement on the tube.
import assert from 'node:assert/strict'
import {Box3,Ray,Vector3 as V,PerspectiveCamera} from 'three'
import {modules} from '../import.mjs'
import {launch,local,errors} from '../browser.mjs'
import {reel,prepareTake} from '../reel.mjs'
import {installMeter} from './linear.mjs'

const {build,frame,measure,stepLens,moonBasin:B,portGain,depression}=await modules(`
  export {build} from './src/v7/main/moon'
  export {frame} from './src/v7/shared/world'
  export {measure} from './src/v7/shared/survey'
  export {stepLens} from './src/v7/main/moon/markers'
  export {portGain,depression} from './src/v7/main/moon/illumination'
  export {moonBasin} from './src/v7/main/moon/apertures'
`)
const {parts,lights,solids,walks}=measure(build)
const markers=lights.filter(q=>q.id==='moon:marker')
const ports=lights.filter(q=>q.y===-.384&&q.circuit===9)
assert.deepEqual([markers.length,ports.length,solids.length,walks.length],[8,6,108,16])
for(const p of ports){
  assert.equal(p.power,portGain(Math.abs(p.z+4.2625)<.01))
  assert(Math.abs(p.normal[1]/Math.abs(p.normal[0])+depression)<.00001)
}
const used=[...markers,...ports].reduce((a,p)=>a+p.power,0)
assert(used<.051*(4+2*.802),'Increased the former six-port budget')
const boxes=parts.filter(p=>p.kind==='box'&&p.mat.shadow!==false)
  .map(p=>({p,inverse:p.matrix.clone().invert()}))
const unit=new Box3(new V(-.5,-.5,-.5),new V(.5,.5,.5))
const point=new V(),localRay=new Ray()
function first(light,offset,slope){
  const ray=new Ray(new V(light.x+offset,light.y,light.z),new V(0,slope,Math.sign(light.normal[2])).normalize())
  let range=Infinity,hit
  for(const {p,inverse} of boxes){
    if(!localRay.copy(ray).applyMatrix4(inverse).intersectBox(unit,point))continue
    point.applyMatrix4(p.matrix)
    const r=ray.origin.distanceTo(point)
    if(r<range){range=r;hit={part:p,y:point.y}}
  }
  assert(hit)
  return hit
}
for(const l of markers){
  const i=l.y>-.151?0:1
  assert.equal(l.power,stepLens.power[i])
  assert.equal(l.distribution,'batwing')
  assert(l.y+l.d/2<B.level-.018&&l.y-l.d/2>-.151*(i+1))
  assert(parts.some(p=>p.mat.mat==='lamp'&&Math.hypot(...p.matrix.elements.slice(12,15)
    .map((q,j)=>q-[l.x,l.y,l.z][j]))<.008))
  for(const off of [-.094,0,.094]){
    const down=first(l,off,-stepLens.tilt)
    assert(Math.abs(down.y+.151*(i+1))<.0004&&down.part.mat.mat==='poolTile','Dark tread')
    const up=first(l,off,2.34)
    assert(up.part.mat.mat==='steel'&&up.y<B.level,'Unshielded marker')
  }
}
console.log('00 • 8 screened lenses, 48 test rays, total relative flux',+used.toFixed(6))

const args=process.argv.slice(2)
if(!args.includes('--play'))process.exit()
const stations=Object.fromEntries(reel(true).map(t=>[t.name,t]))
const q=[7.141,1.58,5.769,7.32,.139,2.841]
stations.incline={floor:'00',name:'incline',q}
const regions={
  moon:{port:[48,631,185,677],water:[219,690,578,815],sky:[663,375,749,420]},
  incline:{top:[214,689,276,702],landing:[448,685,509,696],
    second:[265,636,320,653],other:[792,613,844,631],centre:[517,622,597,638]}
}
const floor=frame('00'),world=p=>new V(...floor.world(...p.toArray()))
const camera=new PerspectiveCamera(66,4/3,.032,126)
// Follow a real bend and the wet support with a sequence of radial
// sections. Project *inside* the 68 and 60 mm tubes, avoiding pixels of
// sky which move across the silhouette as the operator sidesteps.
function setCamera(optic){
  camera.position.set(...optic.centre);camera.rotation.set(optic.angles[1],optic.angles[0],optic.angles[2],'YXZ')
  camera.fov=optic.vfov;camera.updateProjectionMatrix();camera.updateMatrixWorld()
}
function sections(optic,which){
  setCamera(optic)
  const row=[]
  for(let i=0;i<9;i++){
    const a=1.71+i*.124,r=which==='bend'?.034:.03
    const centre=which==='bend'?new V(8.53,.89+.133*Math.sin(a),B.b+.132-.133*Math.cos(a)):
      new V(8.53,.024+i*.016,B.b-1.571)
    const axis=which==='bend'?new V(0,Math.cos(a),Math.sin(a)):new V(0,1,0)
    const eye=new V(...floor.local(...optic.centre)).sub(centre)
    const across=axis.clone().cross(eye).normalize(),toward=across.clone().cross(axis)
    for(let j=-12;j<=12;j++){
      const t=j/14
      const v=world(centre.clone().addScaledVector(across,t*r).addScaledVector(toward,r*Math.sqrt(1-t*t))).project(camera)
      assert(Math.max(Math.abs(v.x),Math.abs(v.y))<.99)
      row.push([.5+.5*v.x,.5+.5*v.y])
    }
  }
  return row
}
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
  const failed=errors(page)
  if(args.includes('--win'))await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=>'Win32'}))
  await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(args.includes('--low')?'&low':''))
  await page.waitForFunction(()=>window.poolQA)
  await page.evaluate(installMeter)
  for(const [id,box] of Object.entries(regions)){
    const pose=await page.evaluate(prepareTake,stations[id])
    for(const mode of ['clean','dv','clay']){
      const {view,light}=await page.evaluate(({mode,box})=>{
        const s=poolQA.draw(mode)
        return {view:[s.pose,s.time,s.optic],light:inspectLight(box)}
      },{mode,box})
      assert.deepEqual(view,[pose.pose,pose.at,pose.optic])
      assert(!light.hot&&light.ev>0)
      const {port,water,sky,top,landing,second,centre,other}=light.patch
      console.log(id,mode,...Object.values(light.patch).map(v=>v.mid))
      if(id==='moon'&&mode==='clean'){
        assert(port.mid>2*water.mid&&port.mid<4.6*water.mid&&port.mid<.46*sky.mid)
      }else if(id==='incline'){
        assert(top.mid>2*landing.mid&&second.mid>1.85*centre.mid&&other.mid>1.85*centre.mid)
      }
    }
  }
  for(const [which,name] of [['bend','crest'],['post','guard00']]){
    const take=name==='crest'?{floor:'00',name,q:[8.941,.929,4.755,8.531,.98,4.547],zoom:1.36,settle:96}:stations[name]
    const start=await page.evaluate(prepareTake,take)
    const samples=[]
    for(let j=0;j<18;j++){
      const shot=await page.evaluate(async zoom=>{
        const a=poolQA
        await a.step(1,{right:.115,crouch:true,zoom})
        const {optic,pose}=a.draw('clean')
        return {optic,pose}
      },take.zoom)
      const values=await page.evaluate(points=>{
        const l=[]
        inspectLight({},false,(pixels,w,h)=>{
          for(const [x,y] of points){
            const i=4*(Math.floor(y*h)*w+Math.floor(x*w))
            l.push(.244*pixels[i]+.672*pixels[i+1]+.084*pixels[i+2])
          }
        })
        l.sort((a,b)=>a-b)
        return [l[23],l[112],l[212]]
      },sections(shot.optic,which))
      samples.push(values)
      if(j===17)assert(Math.hypot(shot.pose.x-start.pose.x,shot.pose.z-start.pose.z)>.024)
    }
    const jump=Math.max(...samples.slice(1).map((v,i)=>Math.abs(v[2]-samples[i][2])))
    const contrast=Math.min(...samples.map(v=>v[2]/v[0]))
    console.log(which,'radiance',samples[0],'smallest contrast',contrast,'largest step',jump)
    assert(contrast>2&&jump<.009)
  }
  // The signal belongs to the breakwater, not to the sky cylinder.
  // Measure its centroid relative to the projected emitter as the
  // operator moves across the opening with the lens extended.
  const beacon=parts.find(p=>p.mat.mat==='led'&&p.mat.color===0xff4c28&&Math.abs(p.matrix.elements[13]-2.583)<.001)
  const centre=world(new V().setFromMatrixPosition(beacon.matrix))
  const look=stations.beacon00
  await page.evaluate(prepareTake,look)
  let travel=0,worst=0,startX
  for(let i=0;i<14;i++){
    const optic=await page.evaluate(async zoom=>{
      await poolQA.step(1,{right:.42,zoom})
      return poolQA.draw('clean').optic
    },look.zoom)
    setCamera(optic)
    const projected=centre.clone().project(camera)
    const sample=await page.evaluate(([u,v])=>{
      let x=0,y=0,mass=0,dx=0,dy=0
      inspectLight({},false,(rgb,w,h)=>{
        x=w*(u*.5+.5);y=h*(v*.5+.5)
        for(let j=Math.floor(y)-14;j<=Math.floor(y)+14;j++)for(let k=Math.floor(x)-14;k<=Math.floor(x)+14;k++){
          const a=4*(k+j*w),light=Math.max(0,rgb[a]-2.3*rgb[a+1]-.071)
          if(light>0){dx+=light*(k+.5-x);dy+=light*(j+.5-y);mass+=light}
        }
      })
      return {mass,x,error:Math.hypot(dx,dy)/mass}
    },projected.toArray())
    if(!i)startX=sample.x
    assert(sample.mass>6)
    travel=Math.abs(startX-sample.x)
    worst=Math.max(worst,sample.error)
  }
  console.log('Breakwater beacon, pixels of parallax / maximum drift',travel,worst)
  assert(travel>3&&worst<1.5)
  assert.deepEqual(failed,[])
}finally{await browser.close()}
