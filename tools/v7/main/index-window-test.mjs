// Exercise the conventional, no-multi-draw path independently of a driver.
// No vertex upload, omitted live index or change in ordering is allowed.
import assert from 'node:assert/strict'
import {modules} from '../import.mjs'
const {T,indexWindow}=await modules(`
  export * as T from 'three'
  export {indexWindow} from './src/v7/app/batches'`)

let seed=391396,views=0,samples=0
const rnd=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
for(const n of [1,1024,1025,10887,64991,89947]){
  const g=new T.BufferGeometry(),a=new T.MeshBasicMaterial()
  const p=new Float32Array(n*3),Ix=n>65534?Uint32Array:Uint16Array,ix=new Ix(n*3)
  for(let i=0;i<n;i++){
    const j=i*3
    p[j]=rnd()*15;p[j+1]=-rnd()*8-.211;p[j+2]=rnd()*23
    ix[j]=i;ix[j+1]=(i+1)%n;ix[j+2]=(i+249)%n
  }
  g.setIndex(new T.BufferAttribute(ix,1));g.setAttribute('position',new T.BufferAttribute(p,3))
  g.computeBoundingBox()
  g.userData.apparent=-.055
  g.boundingBox.max.y=-.055
  const mesh=new T.Mesh(g,a),cells=[],point=new T.Vector3()
  if(!indexWindow(mesh,cells)){
    assert(n<=1024);assert.equal(mesh.material,a)
    assert(!cells.length);continue
  }
  const per=512*3
  assert(n>1024);assert.deepEqual(mesh.material,[a])
  for(const [i,c] of cells.entries()){
    assert.equal(c.coarse,g.boundingBox)
    assert(c.box.max.y>-.055&&c.rest.max.y<-.15)
    for(let j=i*per;j<Math.min(ix.length,(i+1)*per);j++){
      point.fromArray(p,3*ix[j])
      assert(c.rest.containsPoint(point)&&c.box.containsPoint(point));samples++
    }
  }
  const pool=new Set()
  for(let j=0;j<600;++j){
    const run=j%6
    const live=cells.map((_,i)=>run===0?true:run===1?false:run===2?i%13===0:run===3?i+1===cells.length:rnd()<.116)
    for(let k=0;k<cells.length;k++)cells[k].show(live[k])
    views++
    assert.equal(mesh.visible,live.some(Boolean))
    assert.equal(!!g.groups.length,mesh.visible)
    let start=0
    for(const group of g.groups){
      pool.add(group)
      assert(group.start>=start&&group.start%per===0&&group.count>0&&group.count%3===0)
      assert.equal(group.materialIndex,0)
      start=group.start+group.count
      assert(start<=ix.length&&(start===ix.length||start%per===0))
    }
    for(let i=0;i<live.length;i++)if(live[i]){
      const end=Math.min(ix.length,(i+1)*per)
      assert(g.groups.some(q=>q.start<=i*per&&q.start+q.count>=end))
    }
    if(!run){
      assert.equal(g.groups.length,1)
      assert.equal(g.groups[0].count,ix.length)
    }
    assert(pool.size<=7&&g.index.version===0&&g.attributes.position.version===0)
    assert(g.index.array===ix&&g.attributes.position.array===p)
  }
}
console.log(views,'alternating views,',samples,'bounded indexed points, no missed geometry or buffer uploads')
