import * as T from 'three'
import type { Kit,Surface } from '../../shared/kit'
import {pi,paint,side,small,turned} from '../craft/shop'
import {moonBasin} from './apertures'
import {wet} from './fittings'

const {bottom,level}=moonBasin
const brushed=paint('steel',0x94a39f,.288)
const grip:Surface={...brushed,density:18}
const satin:Surface={...brushed,axialStep:.236}
const upright:Surface={...satin,axialStep:.168}
const draw:Surface={...paint('steel',0x98a6a3,.296),axialStep:.263}
const bead=small(paint('steel',0xb5af9e,.355))
const pearl=small(paint('steel',0xc6c4b4,.371))
const neoprene=small(paint('rubber',0x343531))
const weld=small(paint('steel',0x9da299,.297))
const dome=small(paint('steel',0xc8c7b2,.269))

type Centre=[d:number,y:number]
// Angles parametrise the radius in the vertical plane. Both bend
// tangencies are exact, including the return into the last upright.
function elbow(b:Kit,x:number,z:number,s:number,[d,h]:Centre,bend:number,a:number,c:number){
  const p:number[]=[],n:number[]=[],uv:number[]=[],ix:number[]=[]
  const count=Math.ceil(Math.abs(a-c)/.107),segments=24,r=.034
  for(let i=0;i<=count;i++){
    const v=a+(c-a)*i/count,sn=Math.sin(v),cs=Math.cos(v)
    for(let j=0;j<segments;j++){
      const theta=j*2*pi/segments
      const nx=Math.cos(theta),ny=Math.sin(theta)*sn,nz=s*Math.sin(theta)*cs
      p.push(nx*r,bend*sn+ny*r,s*bend*cs+nz*r)
      n.push(nx,ny,nz);uv.push(j/segments,i/count)
      if(!i)continue
      const u=i*segments+j,w=i*segments+(j+1)%segments
      if((s>0)===(a>c))ix.push(u-segments,w-segments,u,w-segments,w,u)
      else ix.push(u-segments,u,w-segments,w-segments,u,w)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(ix)
  b.mesh(g,x,h,z+s*d,grip)
}

// Cut the mouth of the vertical tube against the curved underside of
// the long grip. A narrow, duller band follows the welded fishmouth.
function saddle(b:Kit,x:number,z:number){
  const p:number[]=[],uv:number[]=[],ix:number[]=[]
  const bands=[[.03,-.043],[.03,-.004],[.0308,-.002],[.0324,.0004]]
  for(const [i,[r,y]] of bands.entries()){
    for(let j=0;j<24;j++){
      const angle=j*pi/12,u=r*Math.cos(angle)
      const contact=-Math.sqrt(.034**2-u*u)
      p.push(u,y+(i?contact:0),r*Math.sin(angle))
      uv.push(j/24,i/3)
      if(i){
        const a=i*24+j,t=i*24+(j+1)%24
        ix.push(a-24,a,t-24,t-24,a,t)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(ix);g.computeVertexNormals()
  b.mesh(g,x,.26,z,{...weld,density:54})
}

// A line of chalk survives the last wash. Its broken upper boundary
// follows the last high-water mark just clear of the current 70 cm level.
function scale(b:Kit,x:number,z:number){
  const p:number[]=[],uv:number[]=[],ix:number[]=[],c:number[]=[]
  const phase=(x+3*z)*3.8
  for(let j=0;j<24;j++){
    const a=j*pi/12,tide=.004*Math.sin(a+phase)+.002*Math.cos(3*a-phase)
    const shade=.67+.16*Math.sin(4*a-phase)+.14*Math.cos(7*a+phase)
    const rise=.00055*Math.sin(3*a+phase)+.00037*Math.cos(6*a+2*phase)
    for(const [i,[h,r]] of [[-.006,.0291],[-.004,.03044+rise],[.0018,.03049+rise],[.003,.0293]].entries()){
      p.push(r*Math.sin(a),h+tide,r*Math.cos(a));uv.push(j/24,i/3)
      c.push(shade*1.02,shade,shade*.879)
      if(i){
        const u=j*4+i,w=(j+1)%24*4+i
        ix.push(u-1,w-1,u,w-1,w,u)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(c,3))
  g.setIndex(ix);g.computeVertexNormals()
  b.mesh(g,x,level+.017,z,pearl)
}

function foot(b:Kit,x:number,z:number,dry:boolean,s:number){
  const y=dry?.0345:bottom
  // Extend the raised two-rib coping under the entire deck flange.
  // The wet plates sit directly on the tile, beyond the last riser.
  if(dry){
    b.box(x,y*.5,z-s*.046,.182,y,.108,{...wet,bevel:.003,contact:97})
    b.box(x,.002,z-s*.101,.174,.004,.006,neoprene)
  }
  const n=dry?20:16
  b.cyl(x,y+.002,z,.074,.004,neoprene,n)
  turned(b,[x,y,z],[[.072,.0038],[.072,.012],[.07,.014],[.047,.014],
      [.041,.022],[.04,.041],[.038,.043],[.031,.043],[.03,.041]],grip,n)
  if(dry)b.cyl(x,y+.043,z,.035,.003,neoprene,n)
  for(const sign of side)for(const k of side){
    const u=x+.0415*sign,v=z+.0415*k
    if(dry){
      b.cyl(u,y+.015,v,.009,.002,bead,12)
      b.cyl(u,y+.0193,v,.0071,.0066,dome,6)
      b.cyl(u,y+.0234,v,.0038,.0016,weld,8)
    }else b.cyl(u,y+.0171,v,.008,.0066,dome,6)
  }
  return y
}

function sleeve(b:Kit,x:number,y:number,z:number,r:number){
  turned(b,[x,y,z],[[Math.min(.0295,r-.001),-.012],[r+.001,-.009],[r+.0014,-.004],
    [r+.002,0],[r+.0017,.006],[r-.0006,.009]],bead,20)
}

// Local d increases down each bathing stair. The southern low handrail
// and the six post pairs keep their original V7H horizontal axis. The
// northern return ends at its actual solid, with no post in the aisle.
export function stairRails(b:Kit,x:number,z:number,s:number,span:number,full:boolean){
  const flat=1.571,tail=full?8.64:flat,tip=.26
  const count=full?5:0
  for(const sign of side){
    const u=x+sign*span*.5
    const A:Centre=[-.132,.89],B:Centre=full?[flat-.037,tip+.154]:[flat-.129,.168]
    const a=.133,r=full?.154:.129
    const dx=B[0]-A[0],dy=A[1]-B[1]
    const theta=Math.atan2(dy,dx)+Math.asin((full?a+r:a-r)/Math.hypot(dx,dy))
    const sn=Math.sin(theta),cs=Math.cos(theta),k=full?-1:1
    elbow(b,u,z,s,A,a,pi,pi/2-theta)
    // Socket the two tangent ends by 1.6 mm inside the revolved bends.
    b.rod(u,A[1]+a*cs+.0016*sn,z+s*(A[0]+a*sn-.0016*cs),
      u,B[1]+k*r*cs-.0016*sn,z+s*(B[0]+k*r*sn+.0016*cs),.034,satin,24)
    elbow(b,u,z,s,B,r,k===1?pi/2-theta:-pi/2-theta,k===1?0:-pi/2)
    if(full){
      const radius=.112
      // Swaged socket where the rolled elbow meets the first drawn
      // length. Keep its raised lip on the bend side and end before
      // the cope of the upright, 37 mm beyond the tangent.
      turned(b,[u,tip,z+s*B[0]],[[.033,-.015],[.0358,-.013],[.0361,-.011],
        [.0357,-.002],[.0352,.002],[.033,.0033]],bead,24,[s*pi/2,0,0])
      // Two stock lengths. A narrow ferrule masks their butt joint
      // between uprights, each length seeing its own local reflection.
      const splice=5.106,metal={...satin,axialStep:.354}
      b.rod(u,tip,z+s*(B[0]-.0016),u,tip,z+s*(splice-.001),.034,metal,24)
      b.rod(u,tip,z+s*(splice+.001),u,tip,z+s*(tail-radius+.0016),.034,metal,24)
      for(const d of [splice,tail-radius-.002])turned(b,[u,tip,z+s*d],
        [[.033,-.013],[.0357,-.012],[.036,-.009],[.036,.009],[.0357,.012],[.033,.013]],bead,24,[pi/2,0,0])
      elbow(b,u,z,s,[tail-radius,tip-radius],radius,pi/2,0)
      b.rod(u,-.221,z+s*flat,u,-.221,z+s*tail,.025,draw,16)
    }
    b.rod(u,.497,z-s*.265,u,-.221,z+s*flat,.025,draw,16)
    for(let i=-1;i<=count;i++){
      const start=i<0,d=start?-.265:count?flat+(tail-flat)*i/count:flat
      const v=z+s*d,base=foot(b,u,v,start,s)
      const end=start?.89:i<count?.217:full?.148:.168
      const radius=start?.034:.03
      b.cyl(u,(end+base)/2,v,radius,end-base,start?satin:upright,24)
      if(start)sleeve(b,u,end,v,radius)
      else{
        if(i<count)saddle(b,u,v)
        else sleeve(b,u,end,v,.033)
        scale(b,u,v)
      }
      // The lower through tube enters a solid swaged collar. Its
      // diameter fits inside the existing stair and wet rail bodies.
      const h=start?.497:-.221
      turned(b,[u,h,v],[[.029,-.036],[.0365,-.032],[.0365,.032],[.029,.036]],bead,start?16:12)
    }
    b.block(u,.124,z+s*.647,.081,1.816,1.881,'moon:stair-rail')
    if(full)b.block(u,-.221,z+s*(flat+tail)/2,.074,1.045,tail-flat+.073,'moon:basin-rail')
  }
}
