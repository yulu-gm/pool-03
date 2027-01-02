import * as T from 'three'
import type {Kit,Surface} from '../../shared/kit'
import {sides,pi,trim} from './finish'

export type Stair='A'|'B'|'C'|'D'|'E'|'F'
const tint={A:0x536c63,B:0x526862,C:0x734932,D:0x405e58,E:0x73583b,F:0x785140}
const postStock:Surface={mat:'enamel',color:0x717870,rough:.42,density:3.5}
const painted=(tag:Stair):Surface=>({mat:'enamel',color:tint[tag],rough:tag==='F'?.28:.333,density:5})
const brace={...postStock,color:0x686f66}
// Two samples across a flange keep the central post from shadowing
// the entire top chart, including both bolt heads.
const galvanised={...trim('steel',0x9c998a,.46),density:18}
const gasket=trim('rubber',0x4e4941,.71)
const {cos,sin,hypot}=Math

// Open welded ends are shared. Explicit rings avoid the pair of invisible
// cylinder end caps (and their unshared vertices) at each connection.
function surface(xyz:number[],normals:number[],shades:number[],ix:number[]){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setAttribute('color',new T.Float32BufferAttribute(shades,3))
  g.setIndex(ix)
  return g
}
function connect(ix:number[],start:number,count:number){
  for(let i=0;i<count;i++){
    const j=start+i,k=start+(i+1)%count
    ix.push(j,k,j+count,k,k+count,j+count)
  }
}

// Revolved fittings share their weld rings. Keep the open ends inside
// the concrete and the adjoining tube. The middle number is axial height.
type Section=[radius:number,height:number,normalY:number,light:number]
export function spun(rings:Section[],count:number,bolts=false){
  const pos:number[]=[],n:number[]=[],colors:number[]=[],ix:number[]=[]
  function turn(x:number,values:Section[],segments:number){
    let prev=-1
    for(const [r,y,up,light] of values){
      const prior=pos.length/3,normal=Math.sqrt(1-up*up)
      for(let j=0;j<segments;j++){
        const a=2*pi*j/segments,c=cos(a),s=sin(a)
        pos.push(x+r*c,y,r*s)
        n.push(normal*c,up,normal*s)
        colors.push(light,light*.99,light*.94)
      }
      if(prev>=0)for(let i=0;i<segments;i++){
        const a=prev+i,b=prev+(i+1)%segments
        ix.push(a,a+segments,b,a+segments,b+segments,b)
      }
      prev=prior
    }
    return prev
  }
  turn(0,rings,count)
  if(bolts)for(const d of sides){
    const k=turn(d*.039,[[.0072,.008,.1,.29],[.006,.018,.79,.91]],6)
    for(let j=1;j<5;j++)ix.push(k,k+j+1,k+j)
  }
  return surface(pos,n,colors,ix)
}

// Return the last 43 mm of the wall saddle to the back of the grip.
// The dished flange is flush with the lining. Both through bolts clamp
// the flat part of the plate clear of the throat on the centreline.
const tie=spun([[.048,0,.07,.34],[.048,.007,.22,.64],[.043,.009,.85,.89],
  [.019,.011,.95,.56],[.014,.018,.42,.77],[.014,.043,.02,.41]],10,true)
tie.name='stair-tie'
const joint=spun([[.028,-.007,-.36,.41],[.0334,0,.073,.82],[.028,.007,.41,.46]],10)
joint.name='stair-weld'

// The paired M8 fixings seat against the dished flange. A smaller
// internally threaded socket locates each post on the inner bend.
function socket(radius:number){
  return spun([[radius,0,0,.138],[radius,.004,.08,.366],[radius,.009,.55,.82],[.027,.013,.83,.54],
    [.0218,.034,.24,.84]],8,radius>.045)
}
const seat=socket(.052),heel=socket(.042)
seat.name=heel.name='stair-base'
const tubes=new Map<number,T.BufferGeometry>()
function spindle(b:Kit,x:number,y:number,z:number,top:number,corner=false){
  b.mesh(corner?heel:seat,x,y,z,galvanised)
  const H=Math.round((top-y-.007)*10000)/10000
  if(!tubes.has(H))tubes.set(H,spun([[.022,.029,0,.67],[.022,H,0,.94]],8))
  const tube=tubes.get(H)!
  tube.name='stair-post'
  b.mesh(tube,x,y,z,postStock)
}

// The two cuts at a change of grade share the same bisector ellipse. A
// square-ended tube on the inclined side would leave a wedge of daylight.
function railing(b:Kit,x:number,y:number,z:number,u:number,v:number,r:number,m:Surface,lo:number,hi:number){
  const pos:number[]=[],norm:number[]=[],shade:number[]=[],ix:number[]=[]
  const t=Math.atan2(v-y,u-x),c=cos(t),s=sin(t),length=hypot(u-x,v-y)
  const sides=r>.02?10:7
  // Sample a long handrail between lamps. A single pair of end rings
  // cannot receive the pools of light along the 16.52 m bridge.
  const spans=Math.max(1,Math.ceil(length/(r>.02?.578:1.25)))
  for(let k=0;k<=spans;k++){
    const f=k/spans,theta=k===0?(t+lo)/2:k===spans?(t+hi)/2:t
    const d=r/cos(t-theta),a=-sin(theta)*d,h=cos(theta)*d
    for(let j=0;j<sides;j++){
      const w=j*2*pi/sides,l=cos(w),q=sin(w)
      pos.push(f*(u-x)+l*a,f*(v-y)+l*h,q*r)
      norm.push(-s*l,c*l,q)
      // Wipe polishing on the grip, dirt on its sheltered underside.
      const atCut=k===0||k===spans
      const crown=Math.max(0,l)
      const fingerprint=(x+length*f)*2.137+y+.834*z
      const touch=r>.02&&!atCut?(.5+.5*Math.sin(fingerprint))*crown:0
      const rub=.719+.209*l+touch*.066
      const chip=(Math.sin(8*fingerprint+11*j)>.903?.17:.024)*touch
      shade.push(rub+chip,rub*(1-touch*.05)+chip*.34,(.973-touch*.11)*rub)
    }
    if(k)connect(ix,(k-1)*sides,sides)
  }
  b.mesh(weld(surface(pos,norm,shade,ix),sides),x,y,z,m)
}

// QA checks the two real open rings on each fabricated section.
function weld(g:T.BufferGeometry,count:number){
  g.name='stair-rail'
  g.userData.ring=count
  return g
}
function elbow(r:number,diameter:number,turn:number){
  const pos:number[]=[],n:number[]=[],colors:number[]=[],ix:number[]=[]
  const sides=diameter>.02?10:7,cut=5
  for(let j=0;j<=cut;j++){
    const theta=j*pi/(2*cut),u=sin(theta),v=cos(theta)
    for(let k=0;k<sides;k++){
      const a=k*2*pi/sides,l=cos(a),s=sin(a)
      const radius=r-turn*s*diameter
      pos.push(radius*u,l*diameter,-turn*radius*v)
      n.push(-turn*s*u,l,s*v)
      const rub=.745+.207*l
      const wear=Math.max(0,l)*u*v*(.22+.12*sin(17*j+k))
      colors.push(rub+wear,rub+wear*.24,rub*(.976-.41*wear))
    }
    if(j)connect(ix,(j-1)*sides,sides)
  }
  return weld(surface(pos,n,colors,ix),sides)
}
const bends=new Map<string,T.BufferGeometry>()
export const outside=.126
function bendPair(b:Kit,tag:Stair,x:number,z:number,bend:number,turn:number){
  for(const [y,d] of [[1.026,.031],[.506,.016]]){
    const key=bend+','+d+','+turn
    if(!bends.has(key))bends.set(key,elbow(bend,d,turn))
    b.mesh(bends.get(key)!,x,y,z,d>.02?painted(tag):brace)
  }
}
export function portalBend(b:Kit){
  b.group(32.8,0,.336,-pi/2,k=>bendPair(k,'C',0,0,.072,-1))
}
export function corners(b:Kit,tag:Stair,s:number,turn:number){
  const r=.068,outer=s-r-outside
  bendPair(b,tag,-s,turn*s,r,turn)
  bendPair(b,tag,outer,-turn*outer,outside,turn)
  // The outside return is bent off site. Leave two narrow dressed welds
  // where the landing runs meet its tangent ends.
  b.mesh(joint,outer,1.026,-turn*(s-r),painted(tag),[0,0,-pi/2])
  b.mesh(joint,s-r,1.026,-turn*outer,painted(tag),[pi/2,0,0])
  const inset=s-r*Math.SQRT1_2
  spindle(b,-inset,0,turn*inset,1.026,true)
}

// Limits are for the fabricated tube only. The measured V7H collision
// section remains at the original stops so a door never changes its swing.
export type Cut={start?:number;stop?:number;before?:number;after?:number;finish?:number}
export function railRun(b:Kit,tag:Stair,depth:number,x0:number,x1:number,y0:number,y1:number,
                        steps:number,cut:Cut){
  const length=x1-x0,rise=y1-y0,grade=rise/length
  const x=x0+(cut.start??0),u=x1-(cut.stop??0),L=u-x
  if(L<=0)return
  const low=y0+(x-x0)*grade,high=y1-(x1-u)*grade
  const before=cut.before??0,after=cut.after??0
  railing(b,x,low+1.026,depth,u,high+1.026,.031,painted(tag),before,after)
  railing(b,x,low+.506,depth,u,high+.506,.016,brace,before,after)
  if(steps){
    const pitch=length/steps
    const intervals=Math.ceil((steps-1)*pitch/1.38)
    for(let j=0;j<=intervals;j++){
      const k=Math.round(j*(steps-1)/intervals)
      const t=(k+.5)/steps,base=y0+rise*(k+(rise>0?1:0))/steps
      if(x0+t*length<x+.056)continue
      spindle(b,x0+t*length,base,depth,y0+t*rise+1.026)
    }
  }else if(L>.36||cut.finish){
    const count=Math.max(1,Math.ceil(L/1.287))
    // No flange straddles a threshold or the break to the lower tread.
    for(let i=0;i<count;i++){
      const t=(i+.5)/count
      spindle(b,x+L*t,y0,depth,y0+1.026)
    }
  }
  for(const d of sides)if((cut.finish??0)===d){
    const X=d===1?u:x,Y=d===1?high:low
    // C opens to the shared C/D landing. The free-standing first post
    // there has no side wall. The other 21 ends have a 68 mm offset.
    if(tag!=='C'||d>0){
      // On B's 123 mm starter the nearer wall finishes 13 mm past
      // the tube cap. Keep the whole 96 mm plate before the corner.
      const sign=Math.sign(depth),setback=Math.min(.076,L-.057)
      b.mesh(tie,X-setback*d,Y+1.026,depth+sign*.068,galvanised,[-sign*pi/2,0,0])
    }
    for(const [y,r] of [[.506,.016],[1.026,.031]]){
      b.rod(X-.003*d,Y+y,depth,X+.009*d,Y+y,depth,r+.0015,gasket,10)
    }
  }
}
