import * as T from 'three'
import { type Joinery, k, type V, TAU, unit, cross, sub } from '../../../galleria/kit.ts'
import type { Pose } from '../../shared/contract.ts'
import { smooth, type State } from '../gameplay/state.ts'
import { alloy,both,cable,ink } from './hardware.ts'
import { phone } from './phone.ts'

type Part = (name:string,draw:(g:Joinery)=>void)=>T.Group
const socket=new T.Vector3(-.164,1.485,.544)
const dark=0x202326

// Oval Bakelite moulding. The grip tucks behind the caps at each end.
// A fine raised seam runs down each flank where the mould halves met.
function grip(g:Joinery){
  const rings:V[][]=[]
  const m=20
  for(let i=-10;i<=10;i++) {
    const t=i/10,y=t*.172,q=t*t
    const width=.023+.008*q+.009*q*q, depth=.019+.012*q
    const z=.046-.057*q-.004*q*q
    rings.push(Array.from({length:m},(_,j)=>[width*Math.sin(j*TAU/m)+t*.004,y,z+depth*Math.cos(j*TAU/m)]))
  }
  const normals=rings.map((row,j)=>row.map((_,i)=>unit(cross(
    sub(row[(i+1)%m],row[(i+m-1)%m]),
    sub(rings[Math.min(20,j+1)][i],rings[Math.max(0,j-1)][i])
  ))))
  for(let j=1;j<=20;j++)for(let k0=0;k0<m;k0++) {
    const a=rings[j-1],b=rings[j],u=normals[j-1],v=normals[j],i=(k0+1)%m
    g.panel(a[k0],a[i],b[i],b[k0],0x252221,k.rubber,[u[k0],u[i],v[i],v[k0]])
  }
  for(const i of [5,15])cable(g,rings.map(row=>row[i]),.00135,0x433e32,k.rubber,6)
}

function handset(g:Joinery){
  grip(g)
  for(const u of both) {
    const y=u*.172
    g.rod([0,y,.013],[0,y,-.026],.038,ink,k.rubber,32,.058,true,true)
    g.rod([0,y,-.024],[0,y,-.049],.058,0x231f1a,k.rubber,32,.063,true,true)
    g.rod([0,y,-.046],[0,y,-.052],.064,0x433a30,k.enamel,32,.064,true,true)
    g.rod([0,y,-.052],[0,y,-.078],.064,dark,k.rubber,32,.057,true,true)
    g.rod([0,y,.011],[0,y,.021],.038,dark,k.rubber,24,.026,true,true)
    g.rod([0,y,.021],[0,y,.023],.023,0x393733,k.rubber,20,.019,true)
    for(let j=0;j<9;j++){
      const a=j*Math.PI*2/9
      g.front(Math.cos(a)*.012,y+.012*Math.sin(a),.0233,.0024,.0024,ink)
    }
  }
  // Junction, ferrule and strain relief below the mouthpiece.
  g.rod([0,-.21,-.022],[0,-.241,-.022],.015,dark,k.rubber,12,.013,true)
  g.rod([0,-.232,-.022],[0,-.246,-.022],.013,alloy,k.stainless,12,.009,true)
}

function slack(){
  const wire:V[]=[[-.164,1.239,.522]]
  function bend(b:V,c:V,d:V) {
    const a=wire[wire.length-1]
    for(let i=1;i<=10;i++) {
      const t=i/10, u=1-t
      wire.push(a.map((v,j)=>u*u*u*v+3*t*u*(u*b[j]+t*c[j])+t*t*t*d[j]) as V)
    }
  }
  bend([-.168,1.09,.551],[-.388,.926,.677],[-.393,.916,.775])
  bend([-.396,.908,.837],[-.391,.845,.844],[-.387,.722,.842])
  bend([-.383,.523,.839],[-.365,.426,.843],[-.292,.426,.845])
  bend([-.204,.426,.847],[-.195,.563,.834],[-.195,.73,.834])
  bend([-.195,.886,.838],[-.195,.921,.828],[-.192,.913,.776])
  bend([-.147,.944,.621],[-.083,1.08,.514],[-.082,1.113,.429])
  // Uniform arclength keeps the constraint solver equally stiff at the
  // lip and on the long free-hanging sides.
  return new T.CatmullRomCurve3(wire.map(p=>new T.Vector3(...p))).getSpacedPoints(48)
}

// The eyelets at both ends are pinned. Each link preserves its resting
// length, and the two hanging runs ride over the rounded lip of the desk.
// All simulation and tube data stay local to the booth.
const sides=8
function armouredLead(part:Part){
  const rest=slack()
  const count=rest.length-1
  const points=rest.map(v=>v.clone()),previous=rest.map(v=>v.clone())
  const lengths=rest.map((p,i)=>i?p.distanceTo(rest[i-1]):0)
  const holder=part('phone:armour',g=>cable(g,rest.map(p=>p.toArray()),.0076,0x887e6c,k.stainless,sides))
  holder.position.set(phone.x,0,phone.z)
  const v=new T.Vector3(),end=new T.Vector3()
  const up=new T.Vector3(),right=new T.Vector3(),normal=new T.Vector3(),tangent=new T.Vector3()
  const cs=Array.from({length:sides},(_,i)=>Math.cos(TAU*i/sides))
  const sn=Array.from({length:sides},(_,i)=>Math.sin(TAU*i/sides))
  const bounds=new T.Sphere(new T.Vector3(0,1,1),1.56)
  let settling=0
  function integrate(dt:number){
    const damp=Math.exp(-dt*4.2)
    for(let j=1;j<count;j++){
      const a=points[j]
      v.subVectors(a,previous[j]).multiplyScalar(damp)
      previous[j].copy(a)
      a.add(v)
      a.y-=9.81*dt*dt
      // The spring sheath returns to its old curl after use.
      a.lerp(rest[j],dt*dt*(settling>0?13:43))
    }
    for(let pass=0;pass<30;pass++){
      for(let k=1;k<=count;k++){
        const j=pass%2?k:count+1-k
        const a=points[j-1],b=points[j]
        v.subVectors(b,a)
        const scale=1-lengths[j]/Math.max(.00001,v.length())
        v.multiplyScalar(scale*(j>1&&j<count?.5:1))
        if(j>1)a.add(v)
        if(j<count)b.sub(v)
      }
      for(let j=1;j<count;j++){
        const a=points[j]
        // The cord cannot enter the shelf or catch in the coin return.
        if(a.y<.91 && a.z<.804) {
          if(.91-a.y<.804-a.z)a.y=.91
          else a.z=.804
        }
        a.z=Math.max(a.z,.444)
        if(a.z<.794&&a.y<.954)a.x=Math.min(a.x,.23)
        a.x=T.MathUtils.clamp(a.x,-.697,.697)
      }
    }
  }
  // Reuse the sweep emitted by cable(). A panel's four vertices are
  // (i,k) (i,k+1) (i+1,k+1) (i+1,k). Update positions and normals only.
  function writeTube(){
    const mesh=holder.children[0] as T.Mesh
    const geo=mesh.geometry
    geo.boundingSphere=bounds
    const pos=geo.getAttribute('position'),nrm=geo.getAttribute('normal')
    right.set(1,0,0)
    for(let i=0;i<=count;i++){
      tangent.subVectors(points[Math.min(i+1,count)],points[Math.max(0,i-1)]).normalize()
      up.crossVectors(tangent,right).normalize()
      right.crossVectors(up,tangent).normalize()
      for(let k=0;k<sides;k++){
        normal.copy(right).multiplyScalar(cs[k]).addScaledVector(up,sn[k])
        v.copy(points[i]).addScaledVector(normal,.0076)
        const r=i*sides, last=(k+sides-1)%sides
        if(i<count){
          pos.setXYZ(4*(r+k),v.x,v.y,v.z)
          nrm.setXYZ(4*(r+k),normal.x,normal.y,normal.z)
          pos.setXYZ(4*(r+last)+1,v.x,v.y,v.z)
          nrm.setXYZ(4*(r+last)+1,normal.x,normal.y,normal.z)
        }
        if(i){
          pos.setXYZ(4*(r-sides+k)+3,v.x,v.y,v.z)
          nrm.setXYZ(4*(r-sides+k)+3,normal.x,normal.y,normal.z)
          pos.setXYZ(4*(r-sides+last)+2,v.x,v.y,v.z)
          nrm.setXYZ(4*(r-sides+last)+2,normal.x,normal.y,normal.z)
        }
      }
    }
    pos.needsUpdate=nrm.needsUpdate=true
  }
  return (dt:number,receiver:T.Group,amount:number)=>{
    if((!dt && amount) || (!amount && !settling))return
    if(!dt){
      for(let j=0;j<=count;j++){
        points[j].copy(rest[j])
        previous[j].copy(rest[j])
      }
      settling=0
      writeTube()
      return
    }
    settling=amount?1.2:Math.max(0,settling-dt)
    end.set(0,-.246,-.022).applyQuaternion(receiver.quaternion).add(receiver.position)
    end.x-=phone.x
    end.z-=phone.z
    const steps=Math.ceil(dt*120)
    for(let i=steps;i>0;i--){
      points[0].lerp(end,1/i)
      integrate(dt/steps)
    }
    if(settling<.56){
      for(let j=1;j<count;j++){
        points[j].lerp(rest[j],1-smooth(0,.56,settling))
        previous[j].lerp(rest[j],1-smooth(0,.56,settling))
        if(points[j].y<.91 && points[j].z<.804)points[j].y=.91
      }
    }
    writeTube()
  }
}

// Use the same three 152 ms intervals as the recorded touch tones.
// The key legends and the keys are in one batch. They travel together.
function keypad(buffer:T.BufferGeometry){
  const vertices=buffer.getAttribute('position')
  const home=vertices.array.slice()
  const keyIds=[10,3,0]
  const onKey=keyIds.map(k=>{
    const indices:number[]=[]
    for(let i=0;i<vertices.count;i++){
      if(Math.abs(vertices.getX(i)-phone.x-.077-(k%3-1)*.052)<.024 &&
        Math.abs(vertices.getY(i)-1.45+Math.floor(k/3)*.052)<.024)indices.push(i)
    }
    return indices
  })
  let last=-1
  return (dial:number)=>{
    if(last===dial)return
    last=dial
    for(const [i,indices] of onKey.entries()){
      const t=dial-i*.152
      const travel=.009*smooth(0,.024,t)*(1-smooth(.084,.126,t))
      for(const j of indices)vertices.setZ(j,home[j*3+2]-travel)
    }
    vertices.needsUpdate=true
  }
}
export function telephone(part:Part,buttons:T.BufferGeometry){
  const instrument=part('phone:receiver',handset)
  const lever=part('phone:hook',g=>{
    g.box(0,0,.008,.013,.054,.016,alloy,k.stainless)
    g.rod([-.015,.018,.017],[.015,.018,.017],.007,0x4a4038,k.rubber,10,.007,true,true)
  })
  const wire=armouredLead(part)
  const press=keypad(buttons)
  function move(dt:number,p:Pose,state:State){
    const a=state.receiver, lift=smooth(0,.21,a),pull=smooth(.14,1,a)
    const extension=smooth(.105,.38,a)
    const tx=T.MathUtils.clamp(p.x-phone.x-.23*Math.cos(p.yaw)-.105*Math.sin(p.yaw),-.58,.57)
    const tz=T.MathUtils.clamp(p.z-phone.z+.23*Math.sin(p.yaw)-.105*Math.cos(p.yaw),.94,1.76)
    instrument.position.copy(socket)
    instrument.position.x+=phone.x+(tx-socket.x)*pull-.072*Math.sin(Math.PI*pull)+.0017*state.rattle
    instrument.position.z+=phone.z+.148*extension+(tz-socket.z-.148)*pull
    instrument.position.y+=.062*lift-.137*pull+.0011*Math.abs(state.rattle)
    instrument.rotation.set(.096*pull,(-1.51+Math.sin(p.yaw)*.53)*pull,-.37*pull+.006*state.rattle,'ZXY')
    lever.position.set(phone.x-.164,1.623,phone.z+.443+.032*extension)
    lever.rotation.x=.27*extension
    wire(dt,instrument,a)
    press(state.dial)
  }
  return move
}
