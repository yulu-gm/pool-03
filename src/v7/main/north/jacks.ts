import * as T from 'three'
import { graphic, type, fill, border, circle, stain } from '../../../print'
import type { Kit, Surface } from '../../shared/kit'
import { api as a, paint, rng, side } from '../craft/shop'
import { screw } from './fastener'

// One pitch table for the paper directory, the punched face and the
// patch cord ends. All dimensions are in the frame's own axes, +Z out.
const W=.622,H=.171
export const shelfY=(i:number)=>.421+i*.303
export const portX=(column:number)=>(column-5.5)*W*24/304
export const portY=(upper:number)=>upper*H*10/78

// Rows count up from the plinth. A pair of tips is one patch cord.
type End=readonly [row:number,column:number,upper:-1|1]
export const patches:readonly (readonly [End,End])[]=[
  [[0,0,1],[2,11,-1]],
  [[3,3,1],[4,9,1]],
  [[3,2,-1],[5,0,1]]
]
export const end=([row,j,t]:End):[number,number]=>[portX(j),shelfY(row)+portY(t)]
const used=patches.flat()

// The general banks carry an inexpensive image of the insert. A separate
// set of numbered strips covers the three service bays on frame 01.
// Their holes and shadows come entirely from the mounted parts.
export function directory(i:number,service=false){
  const f=service?1.88:1
  return graphic((service?'N-patch-directory-':'N-rack-blade-')+i,Math.round(304*f),Math.round(78*f),(g,w,h)=>{
    const r=rng(i+691)
    fill(g,'#46524c',0,0,w,h)
    border(g,'#242722',2*f,2*f,w-4*f,h-4*f,2*f)
    g.save()
    g.scale(w/304,h/78)
    for(let j=0;j<12;j++){
      const x=152+304*portX(j)/W
      fill(g,j%4===1?'#c2c0a8':'#b3ad94',x-11,6,22,66)
      fill(g,'#28332f',x-9,19,18,41)
      type(g,String(1+j),x,12,10,'#25241e',18,'bold monospace')
      for(const t of side){
        const y=39-78*portY(t)/H
        if(service){
          circle(g,'#1e211f',x,y,8.7)
        }else{
          // A rolled rim catches a narrow reflection on its upper edge.
          circle(g,'#151b18',x,y+1.3,8.4)
          circle(g,'#655537',x,y,7.8)
          circle(g,'#b9a16c',x,y-.66,7.18)
          circle(g,'#403623',x,y+.42,5.86)
          circle(g,'#151712',x,y-.24,5.24)
        }
      }
      const spare=r()>.76
      fill(g,spare?'#9e5332':'#424737',x-8,62,16,8)
      if(service){
        const circuit=String(54+i*12+j).padStart(3,'0')
        type(g,circuit,x,66,6.1,'#d5cdb1',14,'bold monospace')
      }
    }
    g.restore()
    stain(g,w,h,.123)
  })
}

// Preserve circular bend radii at both strain-relief ends. Sampling a
// single spline at equal intervals left only one segment on the elbows
// of the long red jumper. Allocate vertices by bend angle instead.
const relief=new T.LatheGeometry([[.0104,.569],[.0113,.571],[.0113,.574],[.0082,.58],[.0076,.582],[.0055,.582]]
  .map(([r,z])=>new T.Vector2(r,z)),10)
export function jumper(k:Kit,x:number,y:number,u:number,v:number,col:Surface){
  for(const [X,Y] of [[x,y],[u,v]])k.mesh(relief,X,Y,0,{...a.ink,shadow:false},[Math.PI/2,0,0])
  const p:number[]=[],n:number[]=[],ix:number[]=[]
  const count=7,dz=.581,bend=.0375,r=.0058
  function ring(X:number,Y:number,Z:number,normal:T.Vector3,bitangent:T.Vector3){
    const first=p.length/3
    for(let i=0;i<count;i++){
      const t=i*2*Math.PI/count
      const m=normal.clone().multiplyScalar(Math.cos(t)).addScaledVector(bitangent,Math.sin(t))
      p.push(X+r*m.x,Y+r*m.y,Z+r*m.z);n.push(m.x,m.y,m.z)
      const a=first+i,b=first+(i+1)%count
      if(first)ix.push(a-count,b-count,b,a-count,b,a)
    }
  }
  function elbow(a:number,b:number,order:number){
    for(let j=0;j<=6;j++){
      const angle=Math.PI*(order>0?j:6-j)/12,c=Math.cos(angle),s=Math.sin(angle)
      ring(a,b-bend*(1-c),dz+bend*s,new T.Vector3(order,0,0),new T.Vector3(0,c,s))
    }
  }
  elbow(x,y,1)
  const half=(u-x)*.5,rise=Math.sqrt(Math.abs(half)*.062)
  const Y=Math.min(y,v)-.074
  for(let i=0;i<=16;i++){
    const a=Math.PI*i/16,c=Math.cos(a),s=Math.sin(a)
    ring(x+half*(1-c),Y-rise*s,dz+bend,new T.Vector3(rise*c,half*s,0).normalize(),new T.Vector3(0,0,1))
  }
  elbow(u,v,-1)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
  g.setIndex(ix);g.userData.patchLead=true
  k.mesh(g,0,0,0,{...col,density:18})
}
const sides=12
const unit=Array.from({length:sides},(_,i)=>{
  const t=2*Math.PI*i/sides
  return new T.Vector2(Math.cos(t),Math.sin(t))
})
const punch=.0138
function punched(){
  const face=[new T.Vector2(-W/2,-H/2),new T.Vector2(W/2,-H/2),new T.Vector2(W/2,H/2),new T.Vector2(-W/2,H/2)]
  const openings:T.Vector2[][]=[]
  for(let j=0;j<12;j++)for(const s of side)
    openings.push(unit.map(p=>new T.Vector2(portX(j)+p.x*punch,portY(s)+p.y*punch)).reverse())
  const tris=T.ShapeUtils.triangulateShape(face,openings)
  const points=[...face,...openings.flat()]
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points.flatMap(p=>[p.x,p.y,0]),3))
  g.setAttribute('uv',new T.Float32BufferAttribute(points.flatMap(p=>[p.x/W+.5,p.y/H+.5]),2))
  g.setIndex(tris.flat());g.computeVertexNormals()
  g.userData.lightFace=4;g.userData.flatReceiver=true
  return g
}

// Locking hex held by the flats, with a circular rolled lip. Return
// the blackened inner wall into the ebonite block 18 mm behind the face.
// Keep the interior shaded, even when the lamp comes into the polished lip.
function sleeve(){
  const p:number[]=[],n:number[]=[],color:number[]=[],indices:number[]=[]
  function ring(radius:number,z:number,radial:number,wear:number,hex=false){
    const first=p.length/3
    for(const [i,{x,y}]of unit.entries()){
      const r=radius*(hex&&i%2?.86602540378:1)
      p.push(r*x,r*y,z)
      n.push(radial*x,radial*y,Math.sqrt(1-radial**2))
      color.push(wear,.96*wear,.84*wear)
      const a=first+i,b=first+(i+1)%sides
      if(first)indices.push(a-sides,b-sides,b,a-sides,b,a)
    }
  }
  ring(.0174,-.0006,.985,.34,true)
  ring(.0169,.0068,.42,.87,true)
  ring(.0106,.0064,-.48,.63)
  ring(.0101,-.0185,-1,.046)
  const g=new T.BufferGeometry()
  for(const [name,values]of [['position',p],['normal',n],['color',color]] as const)
    g.setAttribute(name,new T.Float32BufferAttribute(values,3))
  g.setIndex(indices)
  return g
}
const panel=punched(),lip=sleeve()
const lining=paint('rubber',0x141510,.87)
const collar=paint('brass',0xaf985f,.368)
const plate=paint('brass',0xa9a496,.327)
export function jackBank(k:Kit,row:number,enamel:Surface){
  const y=shelfY(row)
  // Folded metal frame around the insulating block. No solid face or
  // opaque label remains in the path of the through holes.
  k.box(0,y,.4465,.643,.244,.035,lining)
  for(const s of side){
    k.box(0,y+s*.10375,.473,.643,.0365,.018,enamel)
    k.box(s*.31625,y,.473,.0105,H,.018,enamel)
    for(const t of side)screw(k,s*.301,y+t*.101,.482,.0051,a.iron)
  }
  k.mesh(panel,0,y,.482,{mat:'paper',color:0xffffff,mark:directory(row,true),density:84})
  for(let j=0;j<12;j++)for(const s of side){
    if(used.some(([i,c,t])=>i===row&&c===j&&s===t))continue
    const finish=row===4&&j===5?plate:collar
    k.mesh(lip,portX(j),y+portY(s),.482,finish)
  }
}
