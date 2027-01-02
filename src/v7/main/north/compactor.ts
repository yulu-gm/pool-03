import * as T from 'three'
import type {Kit} from '../../shared/kit'
import {graphic, type, fill, border, line, stain, circle} from '../../../print'
import {api as a, label, side, out, pi, screw, small, paint, turned, along, up, rng} from '../craft/shop'
import {mint, graphite, pale} from './ceiling'
import {oxide, rub} from './wear'
import {carton, firstPost, pitch, shelf, tray, lip} from './claim-carton'
import {drawer,flushMount} from './claim-cards'

// The three tracks are common to all three carriages in a quadrant.
// Every bearing shares one datum with the rail it runs on. The returns on
// the vinyl edge strips keep the exposed crown just 7 mm above the floor.
const lines=[-1.839,0,1.839]
const crown=.007,radius=.035
const burnished=paint('steel',0x999988,.298)
export function guides(b:Kit,s:number,t:number){
  const x=3.746*s
  for(const dz of lines){
    const z=4.03*t+dz
    b.box(x,.0015,z,4.826,.003,.139,a.iron)
    b.box(x,.0045,z,4.714,.003,.082,a.rim)
    b.box(x,crown-.0005,z,4.711,.001,.051,burnished)
    for(const u of side){
      b.box(x,.0039,z+.057*u,4.714,.0018,.019,a.steel)
      b.box(x+2.386*u,.023,z,.052,.04,.095,graphite)
      b.box(x+2.347*u,.024,z,.026,.034,.081,a.ink)
    }
    for(let j=-2;j<=2;j++)b.group(x+1.021*j,.0058,z+(j%2?.057:-.057),j*.81+dz,q=>
      q.print(0,0,0,.016,.016,flushMount,up,{mat:'steel',color:0xbbbab1,rough:.48}))
  }
  for(const j of side){
    const x=3.746*s+j*2.386
    b.box(x,.067,4.03*t,.046,.048,.115,graphite)
    b.cyl(x,.066,4.03*t,.013,.071,a.steel,6,along)
  }
}

const nameplate=graphic('N-carriage',174,79,(g,w,h)=>{
  fill(g,'#cab987',0,0,w,h)
  border(g,'#504732',4,4,w-8,h-8,1.5)
  type(g,'MOBILE FILES',w/2,19,17,'#3e392c',w-22,'bold serif')
  line(g,'#352f25',1.5,13,32,w-13,32)
  type(g,'KEEP AISLES CLEAR',w/2,45,12,'#783527',w-27,'bold monospace')
  type(g,'SERIES  3A',w/2,61,10,'#473e30',w-34,'monospace')
  stain(g,w,h,.163)
})

function carriage(k:Kit,index:number){
  const y=crown+radius
  for(const z of lines){
    k.box(0,.0895,z,.744,.023,.119,graphite)
    for(const s of side){
      const x=.321*s
      k.cyl(x,y,z,radius,.04,burnished,8,out)
      for(const u of side)k.box(x,.063,z+u*.031,.074,.066,.014,a.iron)
      k.cyl(x,y,z,.009,.083,a.rim,6,out)
    }
  }
  k.box(0,.1445,0,.84,.087,4.28,{...a.iron,density:4})
  k.box(0,.121,0,.846,.026,4.29,{...a.ink,density:4})
  k.box(0,.166,2.151,.782,.051,.022,graphite)
  k.box(.207,.16,2.166,.193,.049,.008,burnished)
  k.cyl(.235,.161,2.177,.016,.015,a.rim,10,out)
  k.cyl(.235,.161,2.186,.012,.006,a.red,10,out)
  k.print(-.184,.171,2.163,.189,.038,label('LOCK  RAIL','','#bca272','#332c21',115,35))
  if(index===2||index===4||index===9)oxide(k,-.143,.145,2.1639,.275,.04,index)
}

export const drive={x:.114,y:1.194,z:2.122,r:.132}
const ring=new T.TorusGeometry(drive.r,.012,6,42)
const film=graphic('N-drive-oil',107,117,(g,w,h)=>{
  const r=rng(3483)
  const x=w/2,y=51
  for(let i=0;i<120;i++){
    const t=r()*Math.PI*2,d=39+r()**4*7
    g.beginPath();g.arc(x,y,d,t,t+r()*1.63)
    g.lineWidth=.5+r()*.81;g.strokeStyle='#4c3a2452';g.stroke()
  }
  for(let i=0;i<56;i++){
    const u=x+26*r()-15,v=91+r()*r()*19
    circle(g,'#523a2471',u,v,1.23*r())
    line(g,'#57432825',.37,u,92,u-.44,v)
  }
})
const iron=paint('steel',0x73736b,.41)
function handwheel(k:Kit,index:number){
  // The roller-chain case occupies the service chase behind the card
  // drawers from the central drive to the front running gear. The wheel
  // is recessed to keep the crank inside the 4.366 m collision envelope.
  const {x,y,z,r}=drive
  k.box(x,.741,1.7,.188,1.106,.054,{...graphite,density:4})
  k.box(0,y,1.891,.748,.376,.314,{...a.sage,density:12})
  k.box(x,y,2.056,.217,.239,.016,iron)
  k.box(-.179,y,2.051,.224,.118,.006,a.iron)
  k.print(-.179,y,2.055,.193,.087,nameplate)
  for(const s of side){
    k.cyl(-.179+s*.1,y,2.055,.004,.003,a.nickel,7,out)
    for(const t of side)k.cyl(x+s*.089,y+t*.096,2.067,.008,.007,a.steel,6,out)
  }
  if(index%3!==1)k.print(x,y-.011,2.0652,.162,.178,film,0,{mat:'trace',color:0x89785e,rough:.242})
  k.cyl(x,y,2.077,.062,.026,{...a.rim,density:36},21,out)
  k.cyl(x,y,2.096,.045,.012,{...burnished,density:36},17,out)
  k.cyl(x,y,2.111,.026,.018,{...a.rim,density:42},14,out)
  k.cyl(x,y,2.126,.019,.012,a.steel,6,out)
  k.box(x,y,2.132,.016,.003,.0016,a.ink,[0,0,index*.67])
  k.mesh(ring,x,y,z,index%4===3?iron:a.rim)
  for(let i=0;i<3;i++){
    const angle=pi*2*i/3+index*1.997,u=Math.sin(angle),v=Math.cos(angle)
    const tx=x+r*u,ty=y+r*v
    k.rod(x+.018*u,y+.018*v,z-.011,tx,ty,z,.009,a.steel,8)
    if(!i){
      k.cyl(tx,ty,z+.018,.009,.022,burnished,8,out)
      turned(k,[tx,ty,z+.022],[[.008,0],[.015,.003],[.017,.012],[.015,.044],
        [.019,.053],[.017,.058],[.007,.059]],small(a.blacktop),10,out)
      k.cyl(tx,ty,z+.081,.007,.003,a.nickel,8,out)
    }
  }
}

// The middle two trays sit at desk height. Only the exposed folded
// returns need a dense receiving chart. The concealed steel core can share
// a light, inexpensive closed shell across identical carriages.
const length=5*pitch,mid=firstPost+length/2
const shelfCore=new T.BoxGeometry(.68,tray,length+.032)
function access(k:Kit,index:number){
  // On the drive side, an inspection cover unbolts independently of the
  // fixed end frame and the drawer runners. Gasket first, then the lip.
  k.group(.406,0,1.9,pi/2,b=>{
    b.box(0,.784,.0016,.327,1.03,.0032,a.iron)
    b.box(0,.784,.0053,.32,1.022,.0042,index===8?mint:pale)
    for(const s of side)for(const t of side)
      b.cyl(s*.132,.784+t*.483,.0085,.009,.004,a.iron,6,out)
    b.print(.016,1.124,.0085,.175,.076,label('DRIVE','INSPECTION ONLY','#33514a','#dbd4b7',107,46))
    if(index===3||index===9)oxide(b,.012,.274,.0084,.277,.042,index)
  })
}
export function bank(k:Kit,index:number){
  const col=index%4===0?mint:pale
  k.block(0,1.148,.023,.852,2.296,4.366,'rolling-file')
  carriage(k,index)
  // End frames, punched dividers, central spine and one folded tray per
  // level. The shelf top is the bottom of the boxes, even at grazing angles.
  k.box(0,1.193,-2.089,.808,2.01,.096,{...col,density:6})
  k.box(0,1.193,mid,.038,2.01,length,{...graphite,density:4})
  for(let i=0;i<=5;i++)k.box(0,1.193,firstPost+i*pitch,.8,2.01,.032,{...col,density:5})
  for(let j=0;j<=4;j++){
    const finish={...col,bevel:.0027,density:5}
    if(j===1||j===2){
      k.mesh(shelfCore,0,shelf(j),mid,{...col,shadow:true,density:4})
      for(const s of side)k.box((.34+lip)*s/2,shelf(j),mid,lip-.34,tray,length+.032,finish)
    }else k.box(0,shelf(j),mid,2*lip,tray,length+.032,finish)
    if(j===4)continue
    for(let i=0;i<5;i++)for(const s of side)carton(k,index,j,i,s)
  }
  // Short side cheeks trap the four drawer guides, leaving room for
  // the return chain and the two independent shelf faces behind them.
  for(const s of side)k.box(.39*s,1.193,1.9,.032,2.01,.458,{...col,density:8})
  k.box(0,1.193,1.729,.748,2.01,.004,{...a.rim,density:4})
  k.box(0,2.247,0,.844,.098,4.295,{...col,density:5})
  // The drive recess has its own folded sill and soffit. Each one takes
  // a light gradient along the exposed 81 mm return, independent of the
  // deep shadow inside the drawers. Leave 2 mm clear at each drawer.
  for(const s of side){
    k.box(0,drive.y+s*.19,2.076,.748,.004,.106,{...a.sage,bevel:.0011,density:23})
    k.box(0,drive.y+s*.5805,2.087,.748,.009,.11,{...col,density:11})
  }
  k.box(0,.205,1.935,.748,.034,.4,{...col,density:5})
  k.box(0,2.182,1.935,.748,.032,.4,{...col,density:5})
  access(k,index)
  handwheel(k,index)
  for(let j=0;j<4;j++)drawer(k,index,j,col)
}

// Numbered service runner along the trolley route. Bolts and the brown
// rubbed strip meet the metal jamb; nothing narrows the clear opening.
export function impact(b:Kit){
  for(const s of side)for(const t of side){
    const x=s*6.455,z=t*4.421
    b.group(x,0,z,-pi*s/2,k=>{
      k.box(0,.871,.034,6.438,.178,.068,mint)
      k.box(0,.869,.07,6.438,.114,.023,a.walnut)
      k.box(0,.833,.083,6.438,.019,.01,a.oak)
      for(const u of side){
        k.box(3.191*u,.874,.051,.062,.183,.091,a.iron)
        screw(k,3.191*u,.865,.097,.007)
      }
      rub(k,2.55*s*t,.887,.082,.79,.061)
      if(s===1&&t===1){
        k.box(-2.441,1.627,.015,.611,.324,.029,a.walnut)
        k.print(-2.441,1.627,.031,.58,.282,label('FIRST AID','HAND DELIVER','#76342a','#e1cf9c',184,84))
      }
    })
  }
}
