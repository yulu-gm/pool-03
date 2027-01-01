import * as T from 'three'

// Axis-aligned survey boxes in building coordinates. The long edge of each
// crop lands on a riser or cuts straight across a landing. Keep the adjoining
// return run out of the section and avoid clipping through a corner post.
// Each pair follows the a -> b order of routes. No cuts in a closed assembly.
const cuts={
 A:[[-79.6,-73.8,.18,2.22],[-85.9,-80.3,-8.2,-6.2]],
 B:[[-57.3,-52.2,-34.45,-31.6],[-65.5,-63.1,-21.3,-15.5]],
 C:[[-12.2,-7.10,-1.15,6.49117647],[-9.3,-4.93,.35,6.49117647]],
 D:[[-12.2,-8.04166667,-2.9,-.94],[-26.25,-19.5,-.08,2.38]],
 E:[[-55.4,-51.45,13.2,18],[-46.258333,-41.95,15.45,18]],
 F:[[-13.75,-8.338462,4.1,8.72],[-13,-8.338462,8,10]],
 H:[[-43.65,-38.85,17.98,22.68],[-43.65,-38.85,17.98,22.68]],
 J:[[-9.3,-3.9,10.95,13.45],[.75,6.2,10.95,13.45]],
 L:[[77.6,82.75,-8,-1.7],[69.7,75.6,-20.6,-15.7]],
 M:[[8.55,16.5,6.30,8.8],[19.25,25.1,9,11.5]],
}
const V=T.Vector3
const half=new T.Box3(new V(-.5,-.5,-.5),new V(.5,.5,.5))
const Y=new V(0,1,0)
export function landingCut(spec,d,p,items){
 const range=cuts[spec.tag]?.[d===spec.a?0:1]
 if(!range)return []
 const [x,u,z,w]=range,shaft=spec.tag==='H'
 const bounds=new T.Box3(new V(x,p.y-(spec.tag==='M'&&d===spec.a ? 4.12 : shaft ? .90 : 2.1),z),new V(u,p.y+(shaft?2.8:2.7),w))
 const selected=[]
 for(const item of items){
   const {matrix:m,shape}=item
   // All deck and post boxes are cardinal. Shorten the actual solids, so
   // their exposed ends stay closed and their shadows end at the same cut.
   if(shape.type==='BoxGeometry'){
     const box=half.clone().applyMatrix4(m).intersect(bounds)
     const size=box.getSize(new V())
     if(Math.min(size.x,size.y,size.z)<.0001)continue
     const matrix=new T.Matrix4().makeScale(size.x,size.y,size.z).setPosition(box.getCenter(new V()))
     selected.push({...item,matrix})
   }else{
     // Clip each rod's spine in 3D, retaining its radius and end caps.
     const a=new V(0,-.5,0).applyMatrix4(m),v=new V().setFromMatrixColumn(m,1)
     let lo=0,hi=1
     for(const axis of ['x','y','z']){
       if(Math.abs(v[axis])<1e-7){
         if(a[axis]<bounds.min[axis]||a[axis]>bounds.max[axis]){hi=-1;break}
       }else{
         const start=(bounds.min[axis]-a[axis])/v[axis],end=(bounds.max[axis]-a[axis])/v[axis]
         lo=Math.max(lo,Math.min(start,end));hi=Math.min(hi,Math.max(start,end))
       }
     }
     const length=(hi-lo)*v.length()
     if(length<.0001)continue
     const center=a.addScaledVector(v,(lo+hi)/2),radius=new V().setFromMatrixColumn(m,0).length()
     const matrix=new T.Matrix4().compose(center,new T.Quaternion().setFromUnitVectors(Y,v.normalize()),new V(radius,length,radius))
     selected.push({...item,matrix})
   }
 }
 return selected
}
