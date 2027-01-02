import * as T from 'three'
import type {Kit} from '../../shared/kit'
import {graphic,line} from '../../../print'
import {api as a,pi,side,up,skin,paint,small,round,screw,rng} from '../craft/shop'
import {iron,black,pin} from './fittings'

const bronze=paint('brass',0x9b8865,.49)
const cast=paint('enamel',0x424f4d,.396,.003)
const timber=[0x74543a,0x79583b,0x755438,0x735337,0x6c4d33].map(c=>({...paint('wood',c,.419,.004),density:11}))
const polish={...paint('wood',0x7d5b3d,.324,.006),density:13}
const seatY=.485,front=.283
const trace=small(paint('trace',0xffffff,.92))

// Small rubbed areas along the exposed board edges. The broad faces
// keep the continuous sawn grain. Nothing is scattered in mid-air.
const buff=graphic('00:rub',252,22,(g,w,h)=>{
  const rnd=rng(987)
  for(let i=0;i<100;i++){
    const x=rnd()*w*.81,y=rnd()**2*h
    g.globalAlpha=(1-y/h)*.32
    line(g,i%9===0?'#3a2f25':'#ebc17f',.29+rnd(),x,y,x+rnd()*w*.19,y+rnd()-.5)
  }
  g.globalAlpha=1
})
const contact=graphic('00:shoe',64,128,(g,w,h)=>{
  const rnd=rng(211)
  for(let i=0;i<530;i++){
    const x=(.5+rnd()*.84-.42)*w,y=(.5+(rnd()-.5)*.941)*h
    g.globalAlpha=rnd()*.193
    line(g,i%5===0?'#905c36':'#38352c',1+rnd()**2*4,x,y,x+rnd(),y+2*rnd()-1)
  }
  g.globalAlpha=1
})

function pedestal(b:Kit,x:number){
  b.print(x,.0017,0,.217,.603,contact,up,trace)
  b.box(x,.002,0,.149,.004,.538,a.ink)
  skin(b,[x,.004,0],[[.157,.548,.027,0],[.157,.548,.027,.017],[.146,.537,.021,.023]],cast)
  for(const s of side){
    const z=s*.182
    b.box(x,.1745,z,.075,.295,.058,cast)
    b.box(x,.034,z,.102,.014,.081,black)
    b.box(x,.313,z,.096,.019,.081,cast)
    for(const t of side){
      b.cyl(x+t*.047,.03,s*.241,.016,.006,pin,14)
      b.cyl(x+t*.047,.039,s*.241,.011,.012,small(iron),6)
      b.cyl(x+t*.047,.046,s*.241,.006,.003,small(a.rim),9)
    }
  }
  b.box(x,.121,0,.056,.052,.307,cast)
  b.box(x,.117,.156,.057,.084,.018,cast)
  b.box(x,.117,-.156,.057,.084,.018,cast)
}

// A single swept stainless tube. In particular there are no coplanar
// cylinder end caps where the straight portions meet the elbow.
function crook(x:number){
  const points:number[]=[],normals:number[]=[],indices:number[]=[],count=14
  const radius=.018,elbow=.069,top=.717
  function course(y:number,z:number,angle:number){
    const start=points.length/3
    for(let i=0;i<count;i++){
      const phi=i*2*pi/count,nx=Math.cos(phi),ny=Math.sin(phi)*Math.sin(angle),nz=Math.sin(phi)*Math.cos(angle)
      points.push(x+radius*nx,y+radius*ny,z+radius*nz)
      normals.push(nx,ny,nz)
      if(start>0){
        const a=start+i,b=start+(i+1)%count
        indices.push(a-count,a,b-count,b-count,a,b)
      }
    }
  }
  course(.505,front,0)
  for(let i=0;i<=10;i++){
    const t=i*pi/20
    course(top-elbow+elbow*Math.sin(t),front-elbow+elbow*Math.cos(t),t)
  }
  for(const z of [.146,-.096,-.239])course(top,z,pi/2)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setIndex(indices)
  return g
}

function armrest(b:Kit,x:number){
  // Bent tube with one true quarter circle. At the seat it bolts through
  // the leading board. At the back a tilted escutcheon meets board three.
  const y=.717,z=-.268
  b.cyl(x,.49,front,.034,.01,iron,24)
  b.cyl(x,.5,front,.024,.012,bronze,18)
  for(const t of side)b.cyl(x+t*.028,.496,front,.004,.002,pin,8)
  b.mesh(crook(x),0,0,0,paint('steel',0x8a9290,.425))
  b.box(x,y,z+.025,.077,.065,.013,round(iron,.006),[-.09,0,0])
  for(const s of side)screw(b,x+s*.029,y,z+.031,.005,bronze)
  skin(b,[x,.723,.025],[
    [.07,.324,.028,0],[.078,.332,.032,.005],[.078,.332,.032,.029],
    [.073,.325,.029,.04],[.061,.315,.023,.045]
  ],polish,up,4)
  for(const s of side)b.cyl(x,.698,.025+s*.115,.005,.004,small(bronze),9)
  b.print(x,.7686,.041,.219,.021,buff,[-pi/2,0,pi/2],trace)
}

export function bench(b:Kit){
  b.group(-7.9,0,-3.2825,0,k=>{
    const span=4.25,stations=[-1.68,0,1.68]
    const tilt=-.09
    for(const s of side){
      pedestal(k,s*1.68)
      k.box(0,.367,s*.182,3.448,.089,.06,cast)
      armrest(k,s*1.68)
    }
    for(const x of stations){
      // A third cross-member stops the long slats sagging between feet.
      k.box(x,.422,0,.084,.021,.628,cast)
      k.box(x,.737,-.303,.072,.664,.032,cast,[tilt,0,0])
      k.box(x,.383,-.237,.063,.061,.071,cast)
      if(!x)for(const s of side)k.cyl(x,.314,s*.182,.009,.016,pin,6)
    }
    for(let i=0;i<7;i++){
      const z=front-(6-i)*.079
      k.box(0,seatY-.0265,z,span,.053,.073,i===6?polish:timber[[1,3,2,0,3,2][i]])
      for(const x of stations){
        if(x&&i===6)continue
        k.cyl(x,seatY+.0006,z,.008,.0012,small(a.trim),9)
        k.cyl(x,seatY+.0019,z,.0058,.0015,small(bronze),9)
        k.box(x,seatY+.0029,z,.0078,.0009,.0015,small(a.ink),i+x)
      }
    }
    for(let i=0;i<6;i++){
      const y=.539+i*.089,z=-.252-.008*i
      k.box(0,y,z,span,.083,.038,timber[[3,0,1,3,2,4][i]],[tilt,0,0])
      for(const x of stations)if(!x||i!==2)screw(k,x,y,z+.019,.006,bronze)
    }
    k.box(0,1.064,-.301,span+.008,.066,.061,polish,[tilt,0,0])
    for(const s of side){
      k.print(.916*s,.486,.312,.763,.013,buff,[-pi/2,0,pi],trace)
      k.print(1.075*s,.474,.3204,.492,.018,buff,0,trace)
    }
    k.block(0,.245,-.003,span,.491,.691,'clock:bench')
    k.block(0,.79,-.29,span,.619,.137,'clock:back')
    for(const s of side)k.block(s*1.68,.62,.03,.085,.314,.568,'clock:arm')
  })
}
