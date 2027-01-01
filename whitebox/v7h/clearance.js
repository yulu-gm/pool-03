const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]]
const norm=([x,z])=>Math.hypot(x,z)
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0]
const turn=(a,b,c)=>cross(sub(b,a),sub(c,a))
const eps=1e-8
function hull(points){
  points.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
  function half(list){
    const stack=[]
    for(const p of list){
      while(stack.length>1&&turn(stack.at(-2),stack.at(-1),p)<=eps)stack.pop()
      stack.push(p)
    }
    stack.pop()
    return stack
  }
  return [...half(points),...half(points.reverse())]
}
// Boxes, cylinders and balls are convex. Clip the actual edge segments to
// the body height before projection, so a tilted rail casts no phantom wall.
function footprints(f,api,crawl=false){
  const obstacles=[]
  f.group.traverseVisible(obj=>{
    if(!obj.isInstancedMesh)return
    let owner=obj
    while(owner.parent!==f.group)owner=owner.parent
    const geom=obj.geometry, verts=geom.attributes.position, indices=geom.index.array
    const matrix=new api.Matrix4(), point=new api.Vector3()
    for(let i=0;i<obj.count;i++){
      obj.getMatrixAt(i,matrix);matrix.premultiply(obj.matrixWorld)
      const pts=[]
      for(let j=0;j<verts.count;j++){
        point.fromBufferAttribute(verts,j).applyMatrix4(matrix)
        pts.push([point.x,point.z,point.y])
      }
      const low=Math.min(...pts.map(p=>p[2])),high=Math.max(...pts.map(p=>p[2]))
      if(high<=(crawl ? .15 : .19)||low>=2.1)continue
      function cut(a,b){
        if(high<a||low>b)return null
        const plane=pts.filter(p=>p[2]>=a&&p[2]<=b).map(([x,z])=>[x,z])
        if(low<a||high>b)for(let j=0;j<indices.length;j++){
          const p=pts[indices[j]],q=pts[indices[j%3===2?j-2:j+1]]
          for(const y of [a,b])if((p[2]-y)*(q[2]-y)<0)plane.push(mix(p,q,(y-p[2])/(q[2]-p[2])))
        }
        const poly=hull(plane)
        return poly.length>2?poly:null
      }
      const obstacle={name:owner.name||'wall',id:i,at:[matrix.elements[12],matrix.elements[14]],
        player:cut(.19,1.75),enemy:cut(.19,2.10),eye:cut(1.57,1.59)}
      if(crawl){
        obstacle.crawl=cut(.15,.8)
        // Standing on a 15 cm plinth, allowing 2 cm above the head.
        obstacle.locker=cut(.17,1.92)
      }
      obstacles.push(obstacle)
    }
  })
  return obstacles
}
// Sweep a segment against convex half-planes, including both endpoints.
function enters(a,b,polygon){
  let start=0,end=1,prev=polygon.at(-1)
  for(const v of polygon){
    const A=turn(prev,v,a),B=turn(prev,v,b)
    if(A<0&&B<0)return null
    if(A<0)start=Math.max(start,A/(A-B))
    if(B<0)end=Math.min(end,A/(A-B))
    if(start>end)return null
    prev=v
  }
  return start
}
function project(a,b,p){
  const v=sub(b,a)
  return mix(a,b,Math.max(0,Math.min(1,dot(sub(p,a),v)/(dot(v,v)||1))))
}
function nearest(a,b,polygon){
  const t=enters(a,b,polygon)
  if(t!==null)return {d:0,p:mix(a,b,t)}
  let d=Infinity,p,prev=polygon.at(-1)
  function pair(q,r){
    const m=norm(sub(q,r))
    if(m<d){d=m;p=q}
  }
  for(const v of polygon){
    pair(project(a,b,v),v)
    pair(a,project(prev,v,a))
    pair(b,project(prev,v,b))
    prev=v
  }
  return {d,p}
}

export {mix,sub,norm,dot,turn,eps,footprints,enters,nearest,project}
