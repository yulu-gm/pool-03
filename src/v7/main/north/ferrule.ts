import * as T from 'three'

// A cylindrical fitting with one machined end. The other end is buried
// in a ceiling clip or a wider socket. Preserve the radial normals on the
// sleeve and use a flat normal on the cap. Reuse profiles across rooms.
export function seatedCap(r:number,h:number,sides:number){
  const sleeve=new T.CylinderGeometry(r,r,h,sides,1,true)
  const {position:p,normal:n}=sleeve.attributes
  const vertices=Array.from(p.array),normals=Array.from(n.array),indices=Array.from(sleeve.index!.array)
  for(let i=0;i<sides;i++){
    vertices.push(p.getX(i),p.getY(i),p.getZ(i))
    normals.push(0,1,0)
    if(i>1)indices.push(p.count,p.count+i-1,p.count+i)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setIndex(indices)
  return g
}
