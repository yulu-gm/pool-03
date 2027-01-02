import * as T from 'three'

// Keep the existing world transforms for all moving parts and glass.
// Only a static opaque vertex range can join the zone's identity batch.
export type Cell={box:T.Box3;rest?:T.Box3;coarse?:T.Box3;show:(v:boolean)=>void}

// No WEBGL_multi_draw is needed to trim a conventional indexed mesh.
// Each pass visits these ranges in index order. Small holes are cheaper
// to draw than to split. Reuse a fixed pool of contiguous runs for the
// large holes, keeping the original VAO and painter order.
// Do not write indices or allocate geometry while switching cameras.
export function indexWindow(mesh:T.Mesh,cells:Cell[]){
  const g=mesh.geometry,index=g.index!.array,p=g.getAttribute('position').array
  const whole=g.boundingBox!,step=3*512
  if(index.length<=step*2)return false
  const point=new T.Vector3()
  const length=index.length,split=3*3584
  const groups=Array.from({length:Math.min(7,Math.ceil(length/split))},()=>({start:0,count:0,materialIndex:0}))
  mesh.material=[mesh.material as T.Material]
  let total=0,end=0
  for(let first=0;first<index.length;first+=step){
    const last=Math.min(first+step,index.length)
    const box=new T.Box3()
    for(let i=first;i<last;i++)box.expandByPoint(point.fromArray(p,3*index[i]))
    const top=g.userData.apparent
    const rest=box.max.y<top?box.clone().expandByScalar(.026):undefined
    if(rest)box.max.y=top
    box.expandByScalar(.026)
    cells.push({box,rest,coarse:whole,show(value){
      if(!first){end=total=0}
      if(value){
        if(!total||first-end>=split&&total<groups.length){
          groups[total].start=first
          total++
        }
        const run=groups[total-1]
        run.count=last-run.start
        end=last
      }
      if(last===length){
        mesh.visible=total>0
        g.groups.length=total
        for(let i=0;i<total;i++)g.groups[i]=groups[i]
      }
    }})
  }
  return true
}

export function staticMaterial(source:T.ShaderMaterial){
  const mat=new T.ShaderMaterial({uniforms:source.uniforms,vertexShader:source.vertexShader,
    fragmentShader:source.fragmentShader,toneMapped:false})
  mat.userData.staticBatch=true
  return mat
}

// Split long index runs without changing their painter order. All ranges
// of the original cell keep its sorting sphere. The smaller bounds affect
// visibility only. This also separates most of the submerged statue from
// the two fingertips that can cross the plane of a reflected camera.
function regions(g:T.BufferGeometry){
  const ix=g.index!.array,n=g.getAttribute('position').count
  if(ix.length<=3*3584)return [g]
  const step=3*(ix.length>90000?4096:2304),fragments=[]
  let total=0
  for(let first=0;first<ix.length;first+=step){
    const end=Math.min(ix.length,first+step)
    let low=n,high=0
    for(let j=first;j<end;j++){
      const k=ix[j]
      if(k<low)low=k
      if(k>high)high=k
    }
    total+=high-low+1
    fragments.push({first,end,low,high})
  }
  // Nonlocal indexing would make a section duplicate most of its siblings.
  if(total>n*1.16)return [g]
  return fragments.map(({first,end,low,high})=>{
    const cell=new T.BufferGeometry()
    for(const [key,attribute] of Object.entries(g.attributes)){
      const v=attribute as T.BufferAttribute,w=v.itemSize
      cell.setAttribute(key,new T.BufferAttribute(v.array.subarray(low*w,(high+1)*w),w,v.normalized))
    }
    const indices=ix.slice(first,end)
    for(let j=0;j<indices.length;j++)indices[j]-=low
    cell.setIndex(new T.BufferAttribute(indices,1))
    cell.computeBoundingBox()
    if(cell.boundingBox!.max.y<g.userData.apparent){
      cell.userData.rest=cell.boundingBox!.clone().expandByScalar(.026)
      cell.boundingBox!.max.y=g.userData.apparent
    }
    cell.boundingBox!.expandByScalar(.026)
    cell.boundingSphere=g.boundingSphere
    cell.userData.coarse=g.boundingBox
    return cell
  })
}

// The extension accepts one array of index offsets. Vertex attributes are
// uploaded once, including the original four light/probe IDs per vertex.
// The shader reads positions directly, so it needs no transform texture.
export function staticBatch(mat:T.ShaderMaterial){
  const ranges:T.BufferGeometry[]=[]
  let vertices=0,indices=0
  function add(g:T.BufferGeometry){
    for(const cell of regions(g)){
      ranges.push(cell);vertices+=cell.getAttribute('position').count;indices+=cell.index!.count
    }
  }
  async function attach(root:T.Group,meshes:Cell[],yieldFrame:()=>Promise<unknown>){
    if(!ranges.length)return
    const batch=new T.BatchedMesh(ranges.length,vertices,indices,mat)
    batch.name=root.name+':opaque'
    batch.perObjectFrustumCulled=false
    // Match WebGLRenderer's projected centre order, including oblique
    // mirror projection. Equal centres retain their original index order.
    const transform=new T.Matrix4(),centres=new Map<number,T.Vector3>()
    batch.setCustomSort(function(items,camera){
      const m=transform.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(this.matrixWorld).elements
      for(const item of items){
        const c=centres.get(item.start)!
        item.z=m[2]*c.x+m[6]*c.y+m[10]*c.z+m[14]
      }
      items.sort((a,b)=>a.z-b.z)
      // Coalesce adjacent visible ranges only. The opaque shader never
      // indexes a per-draw transform or material with gl_DrawID.
      let count=0
      for(const item of items){
        const prev=items[count-1]
        if(prev&&prev.start+prev.count===item.start)prev.count+=item.count
        else items[count++]=item
      }
      items.length=count
    })
    let start=0,visible=ranges.length,last=performance.now()
    for(const g of ranges){
      centres.set(start,g.boundingSphere!.center)
      start+=g.index!.count
      const id=batch.addInstance(batch.addGeometry(g))
      let shown=true
      meshes.push({box:g.boundingBox!,rest:g.userData.rest,coarse:g.userData.coarse,show:v=>{
        if(shown===v)return
        shown=v;batch.setVisibleAt(id,v)
        visible+=v?1:-1;batch.visible=visible>0
      }})
      g.dispose()
      if(performance.now()-last>7){await yieldFrame();last=performance.now()}
    }
    ranges.length=0
    batch.computeBoundingSphere()
    batch.computeBoundingBox()
    root.add(batch)
    return batch
  }
  return {add,attach}
}
