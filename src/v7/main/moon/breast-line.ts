import * as T from 'three'
import type {Kit,XYZ} from '../../shared/kit'
import {graphic,fill,line,circle} from '../../../print'
import {pi,rng,side,small,paint,tube} from '../craft/shop'
import {oceanHeight} from './apertures'

// Cylinders start and end on the seaward side. The gangway sees
// the middle of the print. Heights of the discoloured fibres are in
// metres from the same bolts and cap line as the actual timber.
export const treatedPiles=side.map(s=>graphic('00:tide-check-'+s,136,333,(g,w,h)=>{
  const r=rng(7331+s*423)
  const low=oceanHeight-.19,top=.497+s*.043
  const Y=(y:number)=>h*(top-y)/(top-low)
  const grad=g.createLinearGradient(0,0,0,h)
  grad.addColorStop(0,'#7e7467')
  grad.addColorStop(.05,'#eadfcd')
  grad.addColorStop(.19,'#c7b9ad')
  grad.addColorStop(.37,'#b6afa3')
  grad.addColorStop(.7,'#777a73')
  grad.addColorStop(.8,'#525f54')
  grad.addColorStop(.92,'#273f41')
  grad.addColorStop(1,'#19212a')
  g.fillStyle=grad;g.fillRect(0,0,w,h)
  for(let i=0;i<183;i++){
    const x=r()*w,y=r()*(h*.78),d=.27+2.71*r()**2
    g.globalAlpha=.28*r()
    fill(g,i%3?'#594a3b':'#e5d6c4',x,y,d,r()**2*165+6)
  }
  // Water enters old nail holes and follows split grain vertically.
  for(let i=0;i<29;i++){
    const x=1.7+r()*(w-3),y=.13+r()*192
    const len=4+r()**3*137
    g.globalAlpha=.26+.46*r()
    const dx=1.09*(r()-.5)
    line(g,'#372e24',.49+.73*r(),x,y,x+dx,y+.37*len,x-.24,y+len)
    g.globalAlpha=.43
    line(g,'#efd7bb',.57,x+.88,y+.1*len,x+dx+.88,y+.37*len)
  }
  for(const y of [.239,.031,-.259,-.476]){
    // The plate prevents the sun bleaching its strip of wood.
    g.globalAlpha=.45
    fill(g,'#443728',0,Y(y)-3,w,7)
    const hits=y>0?3:5
    for(let j=0;j<hits;j++){
      const x=w*.5+(r()-.5)*(y>0?11:17)
      g.globalAlpha=.77
      circle(g,'#4a301d',x,Y(y)+4,1+r()*2)
      const n=7+Math.floor(33*r())
      for(let i=0;i<n;i++){
        g.globalAlpha=.57*(1-i/n)
        fill(g,r()>.5?'#6f3321':'#432619',x-1+r(),Y(y)+4+i,.75+2*r(),1.3)
      }
    }
  }
  for(let j=0;j<17;j++){
    const x=w*(j+.15)/17,y=Y(top-.06),p=3+r()**2*14
    g.globalAlpha=.56
    line(g,'#4d3521',1.4,x,y,x-.14,y+p)
  }
  g.globalAlpha=1
}))

const manila=small(paint('fabric',0xcabd93,.828)),dark=small(paint('fabric',0x725840,.821))
const pitch=.066,radius=.021
// A single breast line wraps two posts. The helix has clearance for one
// full line below the cap and above the stop bands. Both ends droop to the
// side of the crosshead rather than disappearing through its upper face.
export function breastLine(k:Kit,p:number,index:number){
  const path:XYZ[]=[]
  function wrap(x:number,start:number,stop:number,h:number,drop:number){
    const n=Math.ceil((stop-start)*9)
    for(let i=0;i<=n;i++){
      const t=i/n,a=pi*(start+(stop-start)*t)
      path.push([x+.174*Math.cos(a),h+t*drop,.174*Math.sin(a)])
    }
  }
  path.push([-p-.193,.147,-.047],[-p-.141,.132,-.131],[-p-.077,.109,-.159])
  wrap(-p,-.5,1.5,.095,.047)
  path.push([-p*.56,.124-index*.009,-.183],[p*.367,.237-index*.015,-.18])
  wrap(p,1.5,4,.351,-.061)
  const end:XYZ=[p+.154,-.575-index*.192,-.353]
  path.push([p+.196,.227,-.139],[p+.179,-.014,-.221],[p+.157,-.184,-.334],
    [p+.153,-.307,-.359],end)
  const curve=new T.CatmullRomCurve3(path.map(q=>new T.Vector3(...q)))
  const length=curve.getLength(),count=Math.ceil(length*53),sides=9
  const g=new T.TubeGeometry(curve,count,radius,sides,false)
  const {position,normal}=g.attributes
  const shade=new T.BufferAttribute(new Float32Array(3*position.count),3)
  const r=rng(5197+19*index)
  for(let i=0;i<=count;i++){
    const wet=Math.max(0,(i/count-.788)*4.24)
    const angle=2*pi*i/count*length/pitch
    for(let j=0;j<=sides;j++){
      const v=i*(sides+1)+j
      const ply=.5+.5*Math.sin(6*pi*j/sides+angle)
      const shift=(ply-.5)*.0042
      for(let axis=0;axis<3;axis++){
        position.setComponent(v,axis,position.getComponent(v,axis)+shift*normal.getComponent(v,axis))
      }
      const value=(.471+.432*ply+.097*r())*(1-.621*wet)
      shade.setXYZ(v,value,value*.912,value*.78)
    }
  }
  g.setAttribute('color',shade)
  k.mesh(g,0,0,0,manila)
  // A short whipping above the parted end. The rope remains load bearing
  // around the cleat, so only the loose tail has separated fibres.
  const [x,y,z]=end
  for(let i=0;i<3;i++)k.cyl(x,y+.015+i*.01,z,.0235,.011,dark,8)
  for(let i=0;i<7;i++){
    const a=.022*(r()-.5),b=.021*(r()-.5),height=.046+.149*r()
    tube(k,[[x+a,y+.012,z+b],[x+.56*a,y-.026,z+b],[x+2*a,y-height*.75,z+2*b],
      [x+3*a,y-height,z+3*b]],.004,i%3?dark:manila,5,5)
  }
}

// Spliced coils on the deck and on the launch locker. A turn can only
// rest on the previous turn, so the vertical pitch is one rope diameter.
export function coil(k:Kit,x:number,y:number,z:number,r:number){
  const points:XYZ[]=[]
  const n=57
  for(let j=0;j<=n;j++){
    const a=2*pi*j/19
    points.push([x+(r+.007*Math.cos(2*a))*Math.cos(a),y+.016+.033*j/19,z+r*Math.sin(a)])
  }
  tube(k,points,.0175,paint('fabric',0x948067,.732),72,7)
}
