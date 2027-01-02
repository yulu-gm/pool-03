import * as T from 'three'
import type {Kit,Surface} from '../../shared/kit'
import {graphic,fill,line,circle,type} from '../../../print'
import {api as a,pi,side,up,paint,rng,small} from '../craft/shop'
import {returned,pulled} from './seat-plan'

// Municipal side chairs from two upholstering runs. A couple of damaged
// backs were recovered in olive cloth. The geometry and hardware are
// shared within a run. The four black glides are pressed into steel tubes.
const covers=[
  paint('vinyl',0x47635b,.54),paint('vinyl',0x536e65,.49),
  paint('vinyl',0x7a805e,.51),paint('fabric',0x777657,.89)
]
const seats=[0,3,1,2,0,0,1,0,3,0,1,2]
const backs=[0,3,1,2,0,0,1,2,3,1,1,2]
const repair=graphic('N-chair-repair',242,168,(g,w,h)=>{
  const r=rng(398)
  fill(g,'#638188',0,0,w,h)
  g.save();g.scale(w/166,h/115)
  // A filled split under the two overlaps. The seat gets caught against
  // the belt when the inside corner is pulled into the gangway.
  line(g,'#544838',1.3,112,95,121,84,122,85,134,77,137,69)
  for(let n=0;n<2;n++){
    g.save();g.translate(126+n*2,83+n*4);g.rotate(-.624+n*.105)
    fill(g,'#272c2c8c',-15,-1,32,7)
    fill(g,'#b7b39e',-16,-2,32,7)
    for(let i=0;i<17;i++){
      const x=-16+32*r()
      line(g,i%2?'#dfdbc7a4':'#9c998b7d',.53,x,-2,x+r(),5)
    }
    g.restore()
  }
  for(let j=0;j<39;j++){
    const x=89+r()*42,y=10+3*r()
    line(g,'#ae9b7969',.56,x,y,x+4*r(),y+2*r())
  }
  fill(g,'#6d766c',36,85,29,11)
  fill(g,'#e2d7b5',36,85,28,10)
  type(g,'P.A. 04',50,90,6.4,'#3f4941',25,'bold monospace')
  g.restore()
})
type Profile=[number,number,number,number,number]
// One continuous wrap per pad. The compressed welt has its own contour
// and shadow line. The back curves in plan, the seat has a worn saddle.
function cushion(back:boolean,segments=3){
  const profile:Profile[]=back?[
    [.31,.204,.056,-.039,.88],[.47,.331,.064,-.032,1],
    [.51,.372,.074,-.014,.93],[.515,.376,.074,-.01,.38],
    [.515,.377,.074,-.006,.91],[.506,.371,.067,.013,.89],
    [.465,.33,.06,.024,.99],[.248,.19,.048,.027,.99],
  ]:[
    [.428,.38,.044,-.048,.46],[.487,.44,.064,-.039,.675],
    [.508,.472,.079,-.014,.87],[.515,.482,.084,-.006,.44],
    [.516,.48,.081,-.002,.86],[.505,.473,.082,.027,.955],
    [.454,.418,.099,.042,1],[.282,.239,.086,.041,.879],
  ]
  const points:number[]=[],color:number[]=[],uv:number[]=[],idx:number[]=[]
  const normals:number[]=[]
  const stride=segments+2,ring=4*stride
  for(const [j,[w,h,r,z,l]] of profile.entries()){
    for(let i=0;i<ring;i++){
      const corner=Math.floor(i/stride),segment=i%stride,mid=segment>segments
      const s=corner===0||corner===3?1:-1,t=corner<2?1:-1
      const a=pi*(corner+segment/segments)/2
      const ux=mid?t===s?0:s:Math.cos(a)
      const uy=mid?t===s?t:0:Math.sin(a)
      const x=mid?ux*w/2:s*(w/2-r)+r*ux
      const y=mid?uy*h/2:t*(h/2-r)+r*uy
      const bow=back?.034*(1-(x/.26)**2)-.005*(1-(y/.19)**2):
        j<5?0:-.009*(1-(x/.259)**2)*(1-(y/.244)**2)
      points.push(x,y,z+bow)
      color.push(l,l,l)
      // Average along the warp first, then around the welt. Otherwise
      // the corners borrow normals from the longest diagonal in the cap.
      const nz=[-.966,-.765,-.337,-.116,.136,.744,.963,.999][j]
      const m=Math.sqrt(1-nz*nz)
      const dx=back?-.068*x/.26**2:j>=5?.018*x/.259**2*(1-(y/.244)**2):0
      const dy=back?.01*y/.19**2:j>=5?.018*y/.244**2*(1-(x/.259)**2):0
      const n=new T.Vector3(ux*m-nz*dx,uy*m-nz*dy,nz).normalize()
      normals.push(n.x,n.y,n.z)
      if(back&&j>=5)uv.push(.5+x/.517,.5+y/.381)
      else uv.push(.5,.5)
      const now=points.length/3-1,next=now+(i===ring-1?1-ring:1)
      if(j)idx.push(now-ring,next-ring,now,next-ring,next,now)
    }
    if(back&&j===4){
      // Split the UV, not the surface, at the welt so the label and
      // taped split cannot wrap onto the front of the upholstered pad.
      for(const field of [points,normals,color]){
        field.push(...field.slice(-3*ring))
      }
      const count=points.length/3
      for(let i=count-ring;i<count;i++)uv.push(.5+points[3*i]/.517,.5+points[3*i+1]/.381)
    }
  }
  const last=points.length/3-ring
  for(const [offset,front] of [[0,0],[last,1]]){
    const p=points.length/3,l=front?(back?1:.823):.931
    points.push(0,0,back?front?.056:-.01:front?.029:-.048)
    uv.push(.5,.5);color.push(l,l,l);normals.push(0,0,front?1:-1)
    for(let i=0;i<ring;i++){
      const a=i+offset,b=(i+1)%ring+offset
      if(front)idx.push(a,b,p)
      else idx.push(a,p,b)
    }
  }
  const g=new T.BufferGeometry()
  for(const [key,arr] of [['position',points],['color',color],['uv',uv],['normal',normals]] as const)
    g.setAttribute(key,new T.Float32BufferAttribute(arr,key==='uv'?2:3))
  g.setIndex(idx)
  return g
}
// Rolled steel rivets grip the flat spring, with a recessed mandrel.
function rivetHead(sides:number){
  const v:number[]=[],idx:number[]=[],rgb:number[]=[]
  for(const [r,y,value] of [[.0075,0,.64],[.0054,.0021,.996]]){
    for(let i=0;i<sides;i++){
      const a=2*i*pi/sides
      v.push(Math.sin(a)*r,y,Math.cos(a)*r);rgb.push(value,value,value)
    }
  }
  v.push(0,.0016,0);rgb.push(.047,.05,.045)
  for(let i=0;i<sides;i++){
    const j=(i+1)%sides
    idx.push(i,j,i+sides,j,j+sides,i+sides,i+sides,j+sides,2*sides)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(v,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setIndex(idx);g.computeVertexNormals()
  g.userData.seatRivet=true
  return g
}
const rivet=rivetHead(6),repairedRivet=rivetHead(8)

// The spring must bend behind the cushion before it leans back into
// the shell. A straight member would pass through the seam of the seat.
function upright(){
  const profile=[[.419,.251],[.491,.251],[.504,.247],[.548,.204],[.556,.213-.063*Math.tan(.141)],[.847,.213+.228*Math.tan(.141)]]
  const positions:number[]=[],n:number[]=[],idx:number[]=[]
  const point=(y:number,z:number,i:number)=>{
    const slope=i+1===profile.length?.141:Math.atan2(profile[i+1][1]-z,profile[i+1][0]-y)
    const x=.015,d=.0085/Math.cos(.141)
    const face=[[x,z+d],[x,z-d],[-x,z-d],[-x,z+d]]
    const norm=[[1,0,0],[0,Math.sin(slope),-Math.cos(slope)],[-1,0,0],[0,-Math.sin(slope),Math.cos(slope)]]
    for(let a=0;a<4;a++)for(let j=0;j<=1;j++){
      const [u,v]=face[(a+j)%4]
      positions.push(u,y,v);n.push(...norm[a])
    }
  }
  for(let i=0;i<profile.length;i++){
    point(profile[i][0],profile[i][1],i)
    if(i)for(let a=8*i;a<8*i+8;a+=2)idx.push(a-8,a-7,a,a,a-7,a+1)
  }
  const end=positions.length/3,l=positions.length-24
  for(const i of [0,2,4,6]){
    positions.push(...positions.slice(l+3*i,l+3*i+3))
    n.push(0,1,0)
  }
  idx.push(end,end+1,end+2,end,end+2,end+3)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
  g.setIndex(idx)
  g.userData.seatSpring=true
  return g
}
const spring=upright()
const pad=cushion(false),back=cushion(true),wornPad=cushion(false,4),wornBack=cushion(true,4)
// Neither end of the tube is exposed. It is socketed into the top channel
// and buried in the rubber plug. Omit the two trapped discs on every leg.
const tube=new T.CylinderGeometry(.012,.012,Math.hypot(.031,.389,.042),8,1,true)
// The underside of the rubber glide sits flush against the carpet.
// A flat octagonal cap takes six triangles including the hidden socket.
function rubberFoot(){
  const g=new T.CylinderGeometry(.016,.016,.028,8,1,true)
  const p=g.attributes.position,n=g.attributes.normal
  const positions=Array.from(p.array),normals=Array.from(n.array),idx=Array.from(g.index!.array)
  for(let i=0;i<8;i++){
    positions.push(p.getX(i),p.getY(i),p.getZ(i));normals.push(0,1,0)
    if(i>1)idx.push(p.count,p.count+i-1,p.count+i)
  }
  const foot=new T.BufferGeometry()
  foot.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  foot.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  foot.setIndex(idx)
  foot.userData.rubberFoot=true
  return foot
}
const glide=rubberFoot()
const vertical=new T.Vector3(0,1,0)
const nap:Surface={mat:'trace',color:0xffffff,rough:.91,shadow:false}
const pressure=graphic('N-seat-imprint',36,36,(g,w,h)=>{
  const shade=g.createRadialGradient(w/2,h/2,3,w/2,h/2,17)
  shade.addColorStop(0,'#2a251edf')
  shade.addColorStop(.38,'#231f1656')
  shade.addColorStop(1,'#47362400')
  g.fillStyle=shade;g.fillRect(0,0,w,h)
})
const compressed=graphic('N-seat-pile',42,222,(g,w,h)=>{
  const random=rng(719)
  for(let i=0;i<174;i++){
    const y=9+random()*(h-13),u=11*(2*random()-1)
    const x=w/2+u
    line(g,u>6?'#b5a78246':'#4a433b34',.7+random(),x,y,x+random()-.5,Math.min(h-3,y+35*random()))
  }
  for(let i=0;i<94;i++){
    const x=12+19*random(),y=5+random()*(h-9)
    line(g,i%3?'#29221637':'#c9b9934d',.61,x,y,x+1.4,y+3*random())
  }
  circle(g,'#312d2456',w/2,h-8,7.42)
})
// Every glide follows the same rigid motion. Because the chair was also
// turned, a single translated set of scuffs would miss the feet.
function skid(k:Kit,x:number,z:number){
  const points:number[]=[],uv:number[]=[],idx:number[]=[]
  const divisions=12
  for(let j=0;j<=divisions;j++){
    const t=j/divisions,a=t*t*(3-2*t),angle=returned.yaw+a*(pulled.yaw-returned.yaw)
    const c=Math.cos(angle),s=Math.sin(angle)
    const X=returned.x+t*(pulled.x-returned.x)+c*x+s*z
    const Z=returned.z+t*(pulled.z-returned.z)+c*z-s*x
    const rot=6*t*(1-t)*(pulled.yaw-returned.yaw)
    const dx=pulled.x-returned.x+rot*(c*z-s*x),dz=pulled.z-returned.z-rot*(s*z+c*x)
    const scale=.031/Math.hypot(dx,dz)
    for(const sign of side){
      points.push(X+sign*dz*scale,0,Z-sign*dx*scale)
      uv.push(sign>0?1:0,t)
    }
    const l=2*j
    if(j)idx.push(l-2,l,l-1,l-1,l,l+1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals()
  k.mesh(g,0,.00092,0,{...nap,mark:compressed})
}

// Pack all the disconnected marks along one carpet run together.
// Separate decals under the east legs opened another transparent batch
// even from the far landing. Every quad keeps its own UV and tangent.
export function carpetRun(k:Kit,row:typeof pulled[]){
  const points:number[]=[],uv:number[]=[],idx:number[]=[]
  for(const seat of row){
    const c=Math.cos(seat.yaw),s=Math.sin(seat.yaw)
    for(const u of side)for(const v of side){
      const i=points.length/3
      for(const t of side)for(const h of side){
        const x=.238*u+.0465*h,z=.222*v+.0465*t
        points.push(seat.x+c*x+s*z,0,seat.z+c*z-s*x)
        uv.push(h>0?1:0,t>0?0:1)
      }
      idx.push(i,i+2,i+1,i+1,i+2,i+3)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals()
  k.mesh(g,0,.00114,0,{...nap,mark:pressure,density:12})
}

export function classSeat(k:Kit,n:number,seat:typeof pulled){
  if(n===9)for(const u of side)for(const v of side)skid(k,u*.238,v*.222)
  k.group(seat.x,0,seat.z,seat.yaw,b=>{
    b.block(0,.479,.004,.55,.958,.562,'chair')
    const trim=n===9?a.iron:a.steel
    for(const u of side){
      b.box(.207*u,.406,.031,.03,.027,.458,trim)
      b.mesh(spring,.207*u,0,0,trim)
      for(const v of side){
        const x=.238*u,z=.222*v
        const leg=new T.Vector3(.031*u,-.389,.042*v).normalize()
        b.mesh(tube,.2225*u,.2105,.201*v,trim,new T.Quaternion().setFromUnitVectors(vertical,leg))
        b.mesh(glide,x,.014,z,a.ink)
        const y=.739+v*.075
        b.mesh(n===9?repairedRivet:rivet,.207*u,y,.213+.0085/Math.cos(.141)+(y-.619)*Math.tan(.141),small(a.steel),[pi/2+.141,0,0])
      }
    }
    b.mesh(n===9?wornPad:pad,0,.463,-.012,covers[seats[n]],up)
    b.mesh(n===9?wornBack:back,0,.747,.195,n===9?{...covers[backs[n]],color:0xd7dabd,mark:repair}:covers[backs[n]],[.141,0,0])
  })
}
