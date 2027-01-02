// The step-in bath is only 62 mm deep. The ceramic cove has to close every
// side, including the narrow gap between the glazing wall and the water.
import type {Kit,Surface} from '../../shared/kit'
import {graphic,fill,line,type} from '../../../print'
import {out,ring,rng,screw,small,turned} from '../craft/shop'
import {black,brass,dull,ink,lining,paint,pi,sides,steel,tile,trim,up} from './construction'
import {waters} from './data'
import {outletLiner} from './landings'
import {weep} from './weep'

const soft:Surface={mat:'trace',color:0xffffff,density:5,rough:.94,shadow:false}
const pewter:Surface={...dull,color:0xa1aba3,rough:.41,density:8}
const patina:Surface={...brass,color:0x9d8962,rough:.419,density:14}
const steelEdge=small({...steel,rough:.31})
const seal=small({...black,color:0x3f473f})
const grout:Surface={mat:'grout',color:0x8a9187,density:3}
const bullnose:Surface={...ink,color:0x295558,bevel:.0038}
// World-projected joints use the same quantized 1/1024 scale on each
// face. 90.39 mm at the boot, 125.31 mm on the shaft. All 18 corner
// cuts stay at least 19 mm wide, even on the last pier.
const flood:Surface={...trim,color:0x477875,rough:.32,scale:911/1024,density:7}
const shaft:Surface={...tile,scale:1263/1024,density:10}
const {l,r,t,b:end}=waters.columns

// Residue from a slightly higher level of standing water. Individual
// droplets follow the meniscus, then break up into opaque calcite.
const scale=Array.from({length:7},(_,k)=>graphic('pool:rinse scale '+k,307,41,(g,w,h)=>{
  const rand=rng(2763+4831*k)
  for(let j=0;j<w;j++){
    const y=.717*h+1.39*Math.sin(j*.044+k)+1.3*rand()
    const u=(j-w/2)/w,edge=1-4*u*u
    const deposit=edge*(.617+.42*Math.sin(.09*j+2.37*k)+.29*Math.sin(.031*j)-.26*rand())
    for(let n=0;n<3;n++){
      if(rand()>deposit)continue
      const high=rand()>.41,u=rand()*1.6+.5
      fill(g,high?'#c4bfa2':'#928763',j,y+(high?-1:1)*rand()**2*9,u,.65+1.42*rand())
    }
    if(rand()<deposit*.33)fill(g,'#b3b69c',j,y-3,1.1+2*rand(),1.12)
    if(rand()<deposit*.286)fill(g,'#959779',j,y-1.5-rand()**3*19,.7+2.4*rand(),1.68)
  }
}))

// Tile returns on the dry side of the optical boundary. Side courses run
// between the end courses. Only the three original doors interrupt them.
export function cove(b:Kit){
  function shoe(x:number,z:number,w:number,d:number){
    b.box(x,.091,z,w,.182,d,flood)
    b.box(x,.1926,z,w,.0212,d,bullnose)
  }
  const x1=l+.003,x2=r-.003,z1=t+.003,z2=end-.003
  const x=(a:number,c:number,z:number,d:number)=>shoe((a+c)/2,z,c-a,d)
  const z=(a:number,c:number,x:number,w:number)=>shoe(x,(a+c)/2,w,c-a)
  z(-17.18,-5.86,(-37.25+x1)/2,x1+37.25)
  z(-17.18,-12.739,(-5.82+x2)/2,-5.82-x2)
  z(-10.301,-5.86,(-5.82+x2)/2,-5.82-x2)
  x(x1,-21.219,(z1-17.18)/2,z1+17.18)
  x(-18.781,x2,(z1-17.18)/2,z1+17.18)
  x(x1,-22.779,(z2-5.86)/2,-5.86-z2)
  x(-20.341,x2,(z2-5.86)/2,-5.86-z2)
  for(const side of sides){
    const n=side<0
    for(let k=0;k<8;k++){
      const u=-35.95+k*4.045
      if(Math.abs(u+(n?20:21.56))<2||k%3===(n?1:0))continue
      b.print(u,.134,n?z1+.0018:z2-.0018,1.645,.107,scale[(k+(n?3:5))%7],n?0:pi,soft)
    }
  }
}

function socket(b:Kit){
  // Old barrier ropes have been taken down. The two opposed pairs of
  // bronze swivel eyes, wall washers and clevis pins are still in place.
  turned(b,[0,0,0],[[.067,0],[.067,.005],[.06,.009],[.032,.011],[.029,.017],[.028,.025],[.014,.026]],
    patina,20,out)
  b.cyl(0,0,.029,.014,.034,seal,12,out)
  for(const s of sides){
    screw(b,s*.05,0,.01,.006,brass)
    b.box(0,s*.015,.043,.028,.007,.034,small(patina))
  }
  b.cyl(0,0,.052,.006,.048,steelEdge,9)
  ring(b,[0,0,.081],.029,.0058,patina,up,14)
  b.block(0,0,.058,.134,.134,.116,'rinse-clevis')
}

export function pier(b:Kit,i:number,sign:number){
  // c / c 3.25 m. The water shader uses the outside of the 919 mm boot.
  // Its height and both mating faces are distinct from the shaft.
  const x=-34.56+i*3.25,z=-11.52+sign*2.62
  b.group(x,0,z,0,f=>{
    f.box(0,.091,0,.919,.182,.919,flood)
    f.box(0,.1926,0,.906,.0212,.906,bullnose)
    f.block(0,.1016,0,.919,.2032,.919,'rinse-boot')
    const y=3.814
    f.box(0,(y+.2032)/2,0,.88,y-.2032,.88,shaft)
    f.block(0,(y+.2032)/2,0,.88,y-.2032,.88,'shallow-pier')
    // Three setbacks beneath a continuous square abacus. Dry mortar
    // bedding separates the ceramic face from the concrete edge.
    f.box(0,3.824,0,.904,.020,.904,grout)
    f.box(0,3.868,0,.989,.068,.989,{...lining,scale:1.205,density:5})
    f.box(0,3.944,0,1.164,.084,1.164,{...lining,density:5})
    f.box(0,4.048,0,1.35,.124,1.35,{mat:'stone',color:0xd5d6ce,rough:.45,density:6,bevel:.004})
    for(let j=0;j<4;j++){
      const n=i*4+j*3+(sign<0?5:1)
      if(n%7>2||j===2&&i%3===1)continue
      const theta=j*pi/2
      f.print(Math.sin(theta)*.461,.134,Math.cos(theta)*.461,.574+.09*(n%4),.107,scale[(n+i*5)%7],theta,soft)
    }
    if(i===3||i===7)f.group(0,1.079,-sign*.44,sign>0?pi:0,k=>{
      socket(k)
      weep(k,-.019,-.044,.0016,.165,i===3?.291:.396,0,(i===3?0:2)+(sign>0?1:0))
    })
  })
}

const outlet=graphic('pool:rinse outlet',209,134,(g,w,h)=>{
  const r=rng(17494)
  fill(g,'#adb7ad',0,0,w,h)
  for(let i=0;i<15;i++){
    const x=6+i*(w-12)/14
    line(g,'#cccdc3',7,x-.9,9,x-.9,h-9)
    line(g,'#4d5b5b',6,x,8,x,h-8)
    line(g,'#192828',4,x,9,x,h-9)
    g.clearRect(x-1.4,10,2.8,h-20)
  }
  for(let i=0;i<1519;i++)fill(g,i%3?'rgba(75,54,43,.14)':'rgba(179,141,101,.13)',
    r()*w,h*r(),r()**2*4+.4,r()**3*5+.1)
})

function plate(b:Kit,x:number,z:number){
  // The removable covers follow the optical mesh down to the pool floor.
  // The dark tray sits below the slots rather than overprinting the water.
  outletLiner(b,x,z)
  b.box(x,.002,z,.481,.004,.332,pewter)
  b.box(x,.0045,z,.412,.001,.267,seal)
  b.print(x,.006,z,.407,.265,outlet,up,{mat:'steel',color:0xf6f8ed,density:11,rough:.544})
  for(const s of sides)for(const t of sides){
    b.cyl(x+s*.222,.005,z+t*.148,.009,.002,steelEdge,8)
    b.box(x+s*.222,.0066,z+t*.148,.009,.001,.002,seal,.39*s-.54*t)
  }
}
const returnTag=graphic('pool:rinse stamp',162,48,(g,w,h)=>{
  fill(g,'#5d7467',0,0,w,h)
  type(g,'RINSE   RETURN',w*.5,h*.51,19,'#ebddbd',w-18,'bold monospace')
})
export function jets(b:Kit){
  // Paired bronze scuppers on the end wall and three cast floor drains.
  for(const side of sides){
    const z=-11.52+side*2.88
    b.group(-37.25,.482,z,pi/2,k=>{
      const brassFace:Surface={...patina,density:16,bevel:.003}
      k.box(0,0,.007,.512,.253,.014,brassFace)
      k.box(0,.014,.018,.447,.144,.008,seal)
      for(const s of sides)for(const t of sides)screw(k,s*.235,t*.104,.014,.008,brass)
      for(let i=-7;i<=7;i++)k.box(i*.029,.015,.026,.012,.139,.014,pewter)
      // A rolled lip below the cast mouth stops splashback onto the wall.
      k.box(0,-.072,.044,.449,.012,.062,brassFace)
      k.rod(-.226,-.069,.074,.226,-.069,.074,.006,steelEdge,9)
      k.box(0,.212,.005,.266,.087,.010,brassFace)
      k.print(0,.212,.011,.254,.075,returnTag)
      for(const s of sides){
        k.box(s*.222,-.027,.044,.012,.097,.058,brassFace)
        screw(k,s*.127,.212,.010,.0045)
        weep(k,s*.216,-.104,.0016,.123,.165+.017*side*s,0,(side<0?2:0)+(s>0?1:0))
      }
    })
  }
  for(const x of [-31.914,-21.915,-9.955])plate(b,x,-11.532)
}

export function louvre(b:Kit,x:number,y:number,z:number,yaw:number){
  b.group(x,y,z,yaw,k=>{
    k.box(0,0,.009,1.712,.423,.018,paint)
    k.box(0,0,.02,1.628,.349,.004,seal)
    for(let j=-3;j<=3;j++)k.box(0,j*.047,.046,1.618,.014,.059,small(paint),[-.468,0,0])
    for(const s of sides){
      k.box(s*.477,0,.072,.018,.349,.016,small(pewter))
      for(const t of sides)k.cyl(s*.836,t*.188,.02,.009,.005,steelEdge,7,out)
    }
  })
}
