import * as T from 'three'
import { Joinery,k,type Batch } from '../../galleria/kit.ts'
import { chartLayout } from './geometry.ts'

type Surface='glass'|'solid'|'foliage'
type Element={buffer:T.BufferGeometry;material:Surface;parent:T.Group;name:string}
export type DrawPart=(tag:string,draw:(g:Joinery)=>void)=>T.Group

// Joinery also uses quads for triangular fan caps. Drop only triangles
// with coincident corners. Map by source index so adjacent faces still
// carry their own normals, UVs and light samples at the same position.
function pack({pos,ix}:Batch) {
  const map=new Uint16Array(pos.length/3), indices=new Uint16Array(ix.length)
  let count=0,used=0
  function same(a:number,b:number) {
    const i=a*3,j=b*3
    return pos[i]===pos[j] && pos[i+1]===pos[j+1] && pos[i+2]===pos[j+2]
  }
  for(let i=0;i<ix.length;i+=3) {
    const a=ix[i],b=ix[i+1],c=ix[i+2]
    if(same(a,b)||same(b,c)||same(c,a))continue
    for(let j=i;j<i+3;j++) {
      const v=ix[j]
      if(!map[v])map[v]=++count
      indices[used++]=map[v]-1
    }
  }
  function copy(data:number[],stride:2|3|4) {
    const dst=new Float32Array(count*stride)
    for(let i=0;i<map.length;i++) {
      if(!map[i])continue
      const a=i*stride,b=(map[i]-1)*stride
      dst[b]=data[a]
      dst[b+1]=data[a+1]
      if(stride>=3)dst[b+2]=data[a+2]
      if(stride===4)dst[b+3]=data[a+3]
    }
    return new T.BufferAttribute(dst,stride)
  }
  return {copy,index:new T.BufferAttribute(used===indices.length?indices:indices.slice(0,used),1)}
}

// Chart identity stops at the end of the static build. Moving props get
// the same material and sign sheet but use the room's light volume.
export function batches(root:T.Group) {
  const meshes:Element[]=[]
  let layout=0, parent=root
  function collect(q:Batch,glass:boolean) {
    if(!kit.dynamic && !glass)layout=chartLayout(layout,q)
    const buffer=new T.BufferGeometry()
    // Animated leads and dials rewrite vertices in the original order.
    const packed=kit.dynamic?undefined:pack(q)
    for(const [name,data,stride] of [
      ['position',q.pos,3],['normal',q.normals,3],['uv',q.uv,2],['paper',q.material,4],['chart',q.light,2]
    ] as const)buffer.setAttribute(name,packed?packed.copy(data,stride):new T.Float32BufferAttribute(data,stride))
    buffer.setIndex(packed?.index??new T.Uint16BufferAttribute(q.ix,1))
    buffer.computeBoundingBox()
    buffer.computeBoundingSphere()
    const material=glass?'glass':q.tag.startsWith('cloth:')||
      q.material.some((v,i)=>i%4===3 && v===k.leaf)?'foliage':'solid'
    meshes.push({buffer,material,parent,name:q.tag})
  }
  const kit=new Joinery(collect)
  const part:DrawPart=(tag,draw)=>{
    const result=new T.Group()
    parent=result
    parent.name=tag
    kit.group(tag)
    draw(kit)
    kit.group('end')
    parent=root
    root.add(result)
    return result
  }
  function finish(light:Record<Surface,T.ShaderMaterial>){
    for(const {buffer,material,name,parent} of meshes) {
      const mesh=new T.Mesh(buffer,light[material])
      mesh.name=name
      mesh.matrixAutoUpdate=false
      parent.add(mesh)
    }
    root.userData.labels=kit.plates.size
    root.userData.triangles=meshes.reduce((count,m)=>count+m.buffer.index!.count/3,0)
    // Only warm shaders represented by an actual draw. Off-tree unused
    // materials fall outside the renderer's device-loss traversal.
    return [...new Set(meshes.map(m=>light[m.material]))]
  }
  function dispose(){
    for(const {buffer} of meshes)buffer.dispose()
    meshes.length=0
  }
  return {kit,meshes,part,finish,dispose,get layout(){return layout}}
}
