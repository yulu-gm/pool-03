// Compare the submitted triangle stream to the unsimplified light baker.
// Include transparent ordering, split normals and the projected window masks.
import assert from 'node:assert/strict'
import {BufferGeometry,Float32BufferAttribute,Group} from 'three'
import {Joinery} from '../../../src/galleria/kit.ts'
import {batches} from '../../../src/v7/mall/batching.ts'
import {chartLayout,geometry} from '../../../src/v7/mall/geometry.ts'
import {upperGeometry} from '../../../src/v7/mall/upper/geometry.ts'

const attributes={position:'pos',normal:'normals',paper:'material',uv:'uv',chart:'light'}
for(const [floor,draw] of [['M1',geometry],['M2',upperGeometry]]){
  const batch=batches(new Group())
  let slices=0
  for(const _ of draw(batch.kit)){
    // Every construction pause must be outside the synchronous placement
    // callback, including the kettle, the dress and the folded curtains.
    assert.deepEqual(batch.kit.here(.23,.51,.89),[.23,.51,.89])
    assert.deepEqual(batch.kit.vector([1,2,3]),[1,2,3])
    assert.equal(batch.kit.density,10)
    slices++
  }
  let layout=0,count=0,removed=0,saved=0
  const reference=new Joinery((q,glass)=>{
    if(!glass)layout=chartLayout(layout,q)
    const {buffer,name,material}=batch.meshes[count++]
    assert.equal(name,q.tag)
    assert.equal(glass,material==='glass')
    if(floor==='M2')for(let i=1;i<q.uv.length;i+=2)
      assert(q.uv[i]>=-1.5,'Static surface misidentified as shoe: '+name)
    const raw=new BufferGeometry()
    raw.setAttribute('position',new Float32BufferAttribute(q.pos,3))
    raw.computeBoundingBox()
    raw.computeBoundingSphere()
    assert(raw.boundingBox.equals(buffer.boundingBox),name)
    assert(raw.boundingSphere.equals(buffer.boundingSphere),name)
    raw.dispose()

    const src=q.ix,dst=buffer.index.array
    const corner=i=>q.pos.slice(3*i,3*i+3)
    // Compare each retained vertex once. One distinct output index for
    // each source index is required even across a shared position.
    const remap=new Map()
    let n=0
    for(let i=0;i<src.length;i+=3){
      const a=corner(src[i]),b=corner(src[i+1]),c=corner(src[i+2])
      const equal=(p,r)=>p.every((v,j)=>v===r[j])
      if(equal(a,b)||equal(b,c)||equal(c,a)){removed++;continue}
      for(let j=i;j<i+3;j++){
        const from=src[j],to=dst[n++]
        if(remap.has(from)){
          assert.equal(remap.get(from),to)
          continue
        }
        remap.set(from,to)
        for(const [key,input] of Object.entries(attributes)){
          const {itemSize,array}=buffer.attributes[key]
          for(let k=0;k<itemSize;k++)if(!Object.is(array[to*itemSize+k],Math.fround(q[input][from*itemSize+k])))
            assert.fail(name+' lost '+key+' at '+from)
        }
      }
    }
    assert.equal(n,dst.length)
    assert.equal(remap.size,new Set(remap.values()).size)
    assert.equal(remap.size,buffer.attributes.position.count)
    saved+=(src.length-dst.length)*2
    for(const [key,input] of Object.entries(attributes))
      saved+=q[input].length*4-buffer.attributes[key].array.byteLength
  })
  for(const _ of draw(reference)){}
  assert.equal(layout,batch.layout)
  assert.equal(count,batch.meshes.length)
  assert(removed>0 && saved>0)
  console.log(floor,{count,layout,removed,saved,slices})
  batch.dispose()
}

// Animated tubes use four vertices per panel, even when initially folded.
const moving=batches(new Group())
moving.kit.dynamic=true
moving.part('fold',g=>g.panel([0,0,0],[1,0,0],[1,1,0],[1,1,0],0xffffff))
const {buffer}=moving.meshes[0]
assert.equal(buffer.attributes.position.count,4)
assert.deepEqual([...buffer.index.array],[0,1,2,2,3,0])
moving.dispose()
