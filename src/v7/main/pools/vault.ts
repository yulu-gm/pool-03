import * as T from 'three'
import { graphic } from '../../../print'
import { rng } from '../craft/shop'
import type { Kit, Surface } from '../../shared/kit'

// One longitudinal course of glazed tile, laid to the radius rather than
// triplanar wall coordinates. The two edges receive half a grout joint.
function course(rows:number,batch:number){
  const cell=56
  return graphic('pool:intrados:'+rows+'/'+batch,cell,rows*cell,(c,w,h)=>{
    const r=rng(69671+batch*248719+rows)
    c.fillStyle='#bdc0b4';c.fillRect(0,0,w,h)
    for(let i=0;i<rows;i++){
      const shade=240+Math.round(12*r())
      c.fillStyle='rgb('+shade+','+(shade+2)+','+(shade+1)+')'
      c.fillRect(1.04,i*cell+1.04,w-2.08,cell-2.08)
      for(let j=0;j<128;j++){
        c.fillStyle=j%7===0?'rgba(136,122,78,.096)':'rgba(145,137,124,.05)'
        c.fillRect(r()*w,(i+r())*cell,.3+r()*1.7,.6+1.2*r())
      }
    }
  })
}

// The six bounding faces of an extruded opening include two faces buried
// in the adjacent piers. Using those charts for a concave reveal gives a
// black stripe as soon as the normal crosses 45 degrees. Cap both cheeks
// separately, then lay the courses in their own tangent frames. The CPU
// trace sees the very same triangles as the player, without proxy boxes.
export function soffit(b:Kit,r:number,spring:number,rise:number,depth:number,mat:Surface){
  const pitch=(mat.scale??1)*.1016
  const rows=Math.max(1,Math.round(depth/pitch))
  const arch=new T.EllipseCurve(0,spring,r,rise,Math.PI,0,true)
  // Equal lengths, including the ellipse over the lowered water gate.
  // Use two short cut pieces at its very tight springings.
  const n=Math.max(20,2*Math.round(arch.getLength()/(2*pitch)))
  const cuts=Array.from({length:n},(_,i)=>(i+1)/n)
  if(rise<r*.45){cuts.unshift(.36/n);cuts.splice(-1,0,1-.36/n)}
  // Each glazed course is planar in its own tangent frame. Where a
  // window projects across the vault, read that plane per fragment.
  const detail=Math.max(mat.faceDensity?.[4]??0,mat.faceDensity?.[5]??0)
  const plane=(w:number)=>{
    const g=new T.PlaneGeometry(w,depth,1,depth>.60?2:1).rotateX(Math.PI/2)
    if(detail)g.userData={lightFace:3,flatReceiver:true}
    return g
  }
  const regular=r===rise?plane(2*r*Math.sin(Math.PI/(2*n))):undefined
  const finish:Surface[]=[0,1,2].map(i=>({mat:'ceramic',color:mat.color,mark:course(rows,i),rough:.36,density:8,
    faceDensity:detail?{3:Math.min(32,detail)}:undefined}))
  const batch=rng(Math.round(37054*r+16*depth))
  const path=new T.Shape()
  let x=-r,y=spring
  path.moveTo(x,y)
  for(const t of cuts){
    const {x:u,y:v}=arch.getPointAt(t)
    path.lineTo(u,v)
    const g=regular??plane(Math.hypot(u-x,v-y))
    b.mesh(g,(x+u)*.5,(y+v)*.5,0,finish[Math.floor(3*batch())],[0,0,Math.atan2(v-y,u-x)])
    x=u;y=v
  }
  const top=spring+rise+.012
  path.lineTo(r,top);path.lineTo(-r,top);path.closePath()
  const cheek=new T.ShapeGeometry(path)
  cheek.deleteAttribute('uv')
  // Both local shapes face +Z. A half-turn presents the second one
  // to -Z, so remap that elevation onto its own +Z receiving chart.
  // Sampling the long triangular spandrels at their corners alone
  // stretches a bright springing all the way up to the crown.
  if(detail)cheek.userData={lightFace:4,flatReceiver:true}
  const side=(i:4|5)=>detail?{...mat,faceDensity:{4:mat.faceDensity?.[i]}}:mat
  b.mesh(cheek,0,0,depth/2,side(4))
  b.mesh(cheek,0,0,-depth/2,side(5),Math.PI)
}
