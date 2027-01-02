// Court 188. Check the real planting envelope against the stone, not just
// the original single collision prism. Measurements are in hotel metres.
import assert from 'node:assert/strict'
import {Box3,Vector3,Triangle} from 'three'
import {modules} from '../import.mjs'
import {walkTest} from './hotel-walk.mjs'
const {measure,planter,bench}=await modules(`
  export {measure} from './src/v7/shared/survey'
  export {planter} from './src/v7/main/hotel/garden'
  export {bench} from './src/v7/main/hotel/court-furniture'
`)
const unit=new Box3(new Vector3(-.5,-.5,-.5),new Vector3(.5,.5,.5))
const bounds=p=>unit.clone().applyMatrix4(p.matrix)
// Conservatively bound all the shaft segments, including flared scars.
// Rings have seven facets and a repeated eighth vertex for the UV seam.
// Half the 6 mm axial spacing is included in the test radius, so a thin
// leaf cannot slip undetected between consecutive samples.
function palmClearance(parts){
  const samples=[]
  const stems=parts.filter(p=>p.mat.mark?.key==='188-leaf-sheath')
  for(const stem of stems){
    const a=stem.geometry.attributes.position
    assert.equal(a.count%8,0)
    const at=i=>new Vector3().fromBufferAttribute(a,i).applyMatrix4(stem.original)
    let prev=null
    for(let i=0;i<a.count;i+=8){
      const centre=new Vector3()
      for(let j=0;j<7;j++)centre.add(at(i+j))
      centre.divideScalar(7)
      const radius=centre.distanceTo(at(i))
      if(prev){
        const count=Math.ceil(prev.centre.distanceTo(centre)/.006)
        const r=Math.max(prev.radius,radius)+.003
        for(let j=0;j<=count;j++)samples.push({p:prev.centre.clone().lerp(centre,j/count),r})
      }
      prev={centre,radius}
    }
  }
  return samples
}
const routes={},blocks=[]
let maxOverhang=0,leaves=0,lowest=Infinity
for(const q of [-1,1]){
  const x=1.75+6.06*q,z=-13.316
  const {parts,solids}=measure(k=>planter(k,x,z))
  assert.equal(solids.length,1)
  const rim=parts.filter(p=>p.mat.mat==='stone'&&p.matrix.elements[13]>.66).map(bounds)
  assert.equal(rim.length,8)
  const riser=new Box3(new Vector3(x+1.197*q-.028,.73,z-.312),new Vector3(x+1.197*q+.028,1.016,z-.256))
  const stems=palmClearance(parts)
  assert.equal(stems.length>0,q<0)
  const sides=parts.filter(p=>p.kind==='mesh'&&p.mat.shadow===false&&p.geometry.userData.lightFace===2)
  for(const back of sides){
    const leaf=parts[parts.indexOf(back)-1],g=leaf.geometry,ix=g.index.array
    assert(!leaf.mat.emit&&!back.mat.emit&&leaf.mat.shadow===undefined&&back.mat.shadow===false)
    assert.equal(g.userData.lightFace,undefined)
    assert.equal(g.attributes.position.count,back.geometry.attributes.position.count)
    const {position,normal}=g.attributes
    const far=back.geometry.attributes
    const points=[]
    for(let i=0;i<position.count;i++){
      const p=new Vector3().fromBufferAttribute(position,i)
      assert(p.distanceTo(new Vector3().fromBufferAttribute(far.position,i))<1e-6)
      const n=new Vector3().fromBufferAttribute(normal,i)
      assert(n.dot(new Vector3().fromBufferAttribute(far.normal,i))<-.999)
      points.push(p.applyMatrix4(leaf.original))
      if(!leaf.mat.mark)continue
      const dx=Math.abs(p.x-x),dz=Math.abs(p.z-z)
      maxOverhang=Math.max(maxOverhang,Math.hypot(Math.max(0,dx-solids[0].w/2),Math.max(0,dz-solids[0].d/2)))
      if(dx>1.315||dz>.388)lowest=Math.min(lowest,p.y)
    }
    const envelope=new Box3().setFromPoints(points).expandByScalar(.055)
    const test=stems.filter(o=>envelope.containsPoint(o.p)),closest=new Vector3()
    for(let i=0;i<ix.length;i+=3){
      const triangle=new Triangle(points[ix[i]],points[ix[i+1]],points[ix[i+2]])
      assert(triangle.getArea()>1e-9)
      assert(!rim.some(p=>p.intersectsTriangle(triangle))&&!riser.intersectsTriangle(triangle))
      for(const {p,r} of test)
        assert(triangle.closestPointToPoint(p,closest).distanceToSquared(p)>r*r,'leaf intersects a palm trunk')
    }
    leaves++
  }
  const left=x-1.84,right=x+1.84
  routes['trough '+q]=[[left,z+.851],[left,z-.898],[right,z-.898],[right,z+.851]]
  blocks.push(['coping '+q,[x,z-.898],[x,z]])
  for(const side of [-1,1]){
    const cx=1.75+q*6.25,cz=-7.35+side*3.509
    const aisle=cx-q*.71
    routes['bench '+q+' '+side]=[[aisle,cz-1.39],[aisle,cz+1.39]]
    for(const end of [-1,1]){
      const at=cz+end*1.241
      blocks.push(['arm '+q+' '+side+' '+end,[aisle,at],[cx,at]])
    }
  }
}
assert.equal(leaves,171)
assert(maxOverhang<.28&&lowest>.773)
const seat=measure(k=>bench(k,0,0,0))
const arms=seat.parts.filter(p=>p.kind==='mesh')
assert.equal(arms.length,2)
for(const arm of arms){
  const box=bounds(arm)
  assert(box.min.y>.499&&box.min.y<.511&&box.max.y>.702)
  assert(box.max.z<seat.solids[0].z+seat.solids[0].d/2)
  assert(Math.max(Math.abs(box.min.x),Math.abs(box.max.x))<seat.solids[0].w/2)
}
// At the height of the last slat, the inclined cast must pass behind
// the board. It cannot share the position of the flush seat bolts.
const rails=seat.parts.filter(p=>p.mat.mat==='enamel'&&p.matrix.elements[13]>.63&&p.matrix.elements[5]>.49&&p.kind==='box')
assert.equal(rails.length,2)
for(const rail of rails){
  const m=rail.matrix.elements
  const angle=Math.atan2(m[6],m[5])
  const front=m[14]+(.435-m[13])*Math.tan(angle)-.5*Math.hypot(m[9],m[10])/Math.cos(angle)
  assert(front>.243,'upright intersects rear slat')
}
console.log('188 foliage',leaves,'two-sided, max overhang',maxOverhang.toFixed(3),'lowest above rim',lowest.toFixed(3))
await walkTest('H+2','hotel',routes,{},blocks)
console.log(Object.keys(routes).length,'return routes,',blocks.length,'barriers')
