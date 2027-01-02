// Support, travel and clearance of the L0 office fittings.
// All distances come from the runtime geometry, in V7H floor-local metres.
import assert from 'node:assert/strict'
import {Box3,Vector3,Matrix4,CylinderGeometry} from 'three'
import {modules} from '../import.mjs'

const {rollingFile,booth,conference,measure,jointMatrix}=await modules(`
  export {rollingFile} from './src/v7/main/craft/rolling-file'
  export {booth} from './src/v7/main/craft/payments'
  export {conference} from './src/v7/main/craft/support'
  export {measure,jointMatrix} from './src/v7/shared/survey'
`)
const cube=new Box3(new Vector3(-.5,-.5,-.5),new Vector3(.5,.5,.5))
const near=(a,b)=>Math.abs(a-b)<1e-6
const eq=(a,b)=>assert(near(a,b),a+' ≠ '+b)
const rings=new Map()
// Use the same indexed cylinder as app/pack.ts. Bounds of a transformed
// unit cube would pass even if no vertex actually touched the rail.
function cylinderBounds(p,m){
  if(!rings.has(p.seg)){
    const g=new CylinderGeometry(.5,.5,1,p.seg),points=[]
    for(let i=0;i<g.attributes.position.count;i++)points.push(new Vector3().fromBufferAttribute(g.attributes.position,i))
    g.dispose()
    rings.set(p.seg,points)
  }
  const b=new Box3(),q=new Vector3()
  for(const v of rings.get(p.seg))b.expandByPoint(q.copy(v).applyMatrix4(m))
  return b
}
function bounds(scene,t=0){
  return scene.parts.map(p=>{
    const j=scene.joints[p.moving],m=p.matrix.clone()
    if(j)m.premultiply(jointMatrix(j,t,new Matrix4()))
    const b=p.kind==='cyl'?cylinderBounds(p,m):cube.clone().applyMatrix4(m)
    const {x,y,z}=b.getCenter(new Vector3())
    const {x:w,y:h,z:d}=b.getSize(new Vector3())
    return {...b,x,y,z,w,h,d,kind:p.kind,name:p.mat.mark?.key,action:j?.key,mat:p.mat.mat}
  })
}
const file=measure(rollingFile),fixed=bounds(file).filter(p=>!p.action)
const tracks=fixed.filter(p=>near(p.w,4.18)&&near(p.h,.004)&&near(p.d,.019))
const stops=fixed.filter(p=>near(p.w,.022)&&near(p.h,.042)&&near(p.d,.048))
assert.equal(tracks.length,4)
assert.equal(stops.length,8)
let samples=0,gaps=0,bumpers=0
for(let i=0;i<=120;i++){
  const t=i/120
  const moving=bounds(file,t).filter(p=>p.action==='copywet')
  const wheels=moving.filter(p=>p.kind==='cyl'&&near(p.w,.05)&&near(p.h,.05))
  assert.equal(wheels.length,8)
  const sill=moving.find(p=>near(p.h,.018)&&near(p.d,4.708))
  for(const track of tracks){
    const set=wheels.filter(w=>near(w.z,track.z))
    assert.equal(set.length,2)
    for(const wheel of set){
      samples++
      assert(wheel.min.x>=track.min.x&&wheel.max.x<=track.max.x)
      eq(wheel.min.y,track.max.y)
      eq(wheel.max.y,sill.min.y)
      const collars=stops.filter(p=>near(p.z,track.z))
      assert.equal(collars.length,2)
      for(const stop of collars){
        const gap=Math.abs(wheel.x-stop.x)-(wheel.w+stop.w)/2
        assert(gap>=-1e-7)
        assert(stop.max.y<=sill.min.y)
        if(near(gap,0)){assert(i===0||i===120);bumpers++}
        gaps++
      }
    }
  }
}
assert.equal(bumpers,8)
const furniture=bounds(measure(conference))
const feet=furniture.filter(p=>p.kind==='cyl'&&near(p.min.y,.004)&&p.z>12.6)
assert.equal(feet.length,80)
for(const foot of feet)assert(furniture.some(p=>p.kind==='box'&&near(p.min.y,0)&&near(p.max.y,foot.min.y)&&
  p.min.x<foot.min.x&&p.max.x>foot.max.x&&p.min.z<foot.min.z&&p.max.z>foot.max.z))
const counter=measure(booth),room=bounds(counter)
const glass=room.filter(p=>p.mat==='glass')
assert.equal(glass.length,8)
let minGap=Infinity
for(const pane of glass){
  eq(pane.d,.011)
  const sill=room.find(p=>near(p.x,pane.x)&&near(p.z,pane.z)&&near(p.h,.033))
  const tray=room.find(p=>near(p.x,pane.x)&&Math.abs(p.z-pane.z)<.18&&near(p.h,.018))
  eq(sill.min.y-tray.max.y,.1265)
  const wheel=room.find(p=>near(p.x,pane.x)&&near(p.y,1.615)&&near(p.w,.138)&&Math.abs(p.z-pane.z)<.01)
  assert(wheel&&pane.min.y<wheel.min.y&&pane.max.y>wheel.max.y)
}
const tag=room.find(p=>p.name==='L0:ticket-056')
for(let i=0;i<=111;i++){
  const cassette=bounds(counter,i/111).filter(p=>p.action==='takeWait'||p.action==='waitPrize')
  for(const p of cassette)if(p.min.z<=tag.max.z&&p.max.z>=tag.min.z)minGap=Math.min(minGap,tag.min.y-p.max.y)
}
assert(minGap>.009&&minGap<.03)
console.log('PASS ·',samples,'roller supports ·',gaps,'stop clearances ·',bumpers,'end contacts ·',feet.length,'chair feet ·',
  glass.length,'security panes · ticket clearance',(minGap*1000).toFixed(1)+'mm')
