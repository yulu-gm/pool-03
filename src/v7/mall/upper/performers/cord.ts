import { CatmullRomCurve3,DynamicDrawUsage,Mesh,Vector3,type BufferAttribute,type Group } from 'three'
import { type V,k,TAU } from '../../../../galleria/kit.ts'
import type { DrawPart } from '../../batching.ts'
import { phone } from '../plan.ts'

const samples=128, turns=32, perTurn=8, rings=turns*perTurn,sides=5
const unit=Array.from({length:sides},(_,i)=>[Math.cos(i*TAU/sides),Math.sin(i*TAU/sides)])
const coils=Array.from({length:rings+1},(_,i)=>{
  const angle=TAU*i/perTurn,r=.0055*Math.min(1,i/perTurn,(rings-i)/perTurn)
  return [Math.cos(angle)*r,Math.sin(angle)*r]
})

// A coiled lead between the socket on the base and the lower cup. Slide
// the slack along the stone as the receiver lifts. Never allocate another
// mesh or use a separate draw for each turn.
export function line(part:DrawPart,handset:Group) {
  const plug=new Vector3(phone[0]+.121,phone[1]+.046,phone[2]-.046)
  const arc=Array.from({length:8},()=>plug.clone())
  const route=new CatmullRomCurve3(arc)
  const knots=Array.from({length:samples+1},()=>new Vector3())
  const length=new Float32Array(samples+1)
  const spine=Array.from({length:rings+1},()=>new Vector3())
  const p=spine.map(()=>new Vector3())
  const tangent=new Vector3(),right=new Vector3(),up=new Vector3(),normal=new Vector3()
  const vertices=new Float32Array((rings+1)*sides*3)
  const normals=new Float32Array(vertices.length)
  function basis(path:Vector3[],i:number) {
    tangent.subVectors(path[Math.min(i+1,rings)],path[Math.max(i-1,0)]).normalize()
    if(!i)right.set(0,1,0)
    up.crossVectors(tangent,right).normalize()
    right.crossVectors(up,tangent)
  }
  function shape(lift:number){
    const end=arc[7].set(.136,-.038,0).applyQuaternion(handset.quaternion).add(handset.position)
    const out=arc[6].set(.031,0,0).applyQuaternion(handset.quaternion).add(end)
    // The return lies on the stone between the feet of the phone and
    // the brass sill. The standing part clears the dial when pulled up.
    arc[1].set(plug.x+.074,.986,-3.925)
    arc[2].set(-1.973-.061*lift,.973,-3.817)
    arc[3].set(-2.045-.12*lift,.973,-3.714)
    arc[4].set(-2.089-.303*lift,1.004+.118*lift,-3.736+.018*lift)
    arc[5].set(out.x+.026,Math.max(1.046,out.y-.042),Math.max(-3.951,out.z+.134))
    // A Catmull segment near the cup can be 1/15 of the long span.
    // Lay the helix out by arc length, using a reusable monotonic lookup.
    for(let i=0;i<=samples;i++){
      route.getPoint(i/samples,knots[i])
      if(i)length[i]=length[i-1]+knots[i].distanceTo(knots[i-1])
    }
    for(let i=0,j=1;i<=rings;i++){
      const d=length[samples]*i/rings
      while(j<samples && length[j]<d)j++
      spine[i].lerpVectors(knots[j-1],knots[j],(d-length[j-1])/(length[j]-length[j-1]))
      spine[i].y=Math.max(.973,spine[i].y)
    }
    for(let i=0;i<=rings;i++){
      basis(spine,i)
      p[i].copy(spine[i]).addScaledVector(right,coils[i][0]).addScaledVector(up,coils[i][1])
    }
    for(let i=0;i<=rings;i++){
      basis(p,i)
      for(let j=0;j<sides;j++){
        const idx=(i*sides+j)*3
        normal.copy(right).multiplyScalar(unit[j][0]).addScaledVector(up,unit[j][1])
        normal.toArray(normals,idx)
        normal.multiplyScalar(.0022).add(p[i]).toArray(vertices,idx)
      }
    }
  }
  const ids:number[]=[]
  shape(0)
  const node=part('cord',g=>{
    const read=(q:Float32Array,i:number):V=>[q[i],q[i+1],q[i+2]]
    for(let i=0;i<rings;i++)for(let j=0;j<sides;j++){
      const a=(i*sides+j)*3,b=(i*sides+(j+1)%sides)*3,c=b+sides*3,d=a+sides*3
      ids.push(a,b,c,d)
      g.panel(read(vertices,a),read(vertices,b),read(vertices,c),read(vertices,d),
        0x181513,k.rubber,[read(normals,a),read(normals,b),read(normals,c),read(normals,d)])
    }
  })
  let last=-1
  return (lift:number,proof:boolean)=>{
    node.visible=!proof
    if(proof)return
    const mesh=node.children[0] as Mesh|undefined
    if(!mesh || (!lift&&!last))return
    const {position,normal}=mesh.geometry.attributes as Record<string,BufferAttribute>
    if(last<0){
      mesh.frustumCulled=false
      position.setUsage(DynamicDrawUsage)
      normal.setUsage(DynamicDrawUsage)
    }
    shape(lift)
    for(let i=0;i<ids.length;i++){
      const a=ids[i]
      position.setXYZ(i,vertices[a],vertices[a+1],vertices[a+2])
      normal.setXYZ(i,normals[a],normals[a+1],normals[a+2])
    }
    position.needsUpdate=normal.needsUpdate=true
    last=lift
  }
}
