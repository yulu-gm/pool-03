import {graphic,border,fill,line,stain,type} from '../../../print'
import type {Kit,Surface} from '../../shared/kit'
import {rng,screw,small,turned} from '../craft/shop'
import {black,brass,dull,glass,ink,lining,paintText,pi,pipe,sides,steel,trim} from './construction'
import {tide} from './wear'
import {waters} from './data'

const {level}=waters.abyss
const socket:Surface={...dull,rough:.36,density:18,bevel:.0015}
const band=small({...brass,color:0x8b7750,rough:.47})
const rubber=small({...black,color:0x242620})
const screwHead=small({...steel,rough:.33})
const face:Surface={...lining,color:0xc3d6c8,rough:.29,density:7}
const dataCard=graphic('pool:08 service record',518,286,(c,w,h)=>{
  const r=rng(83351)
  const green='#24453f',red='#96442e'
  fill(c,'#d6d0af',0,0,w,h)
  fill(c,'#acb296',15,13,350,36)
  border(c,green,14,12,w-28,h-24,1.45)
  line(c,green,2,14,50,w-14,50)
  type(c,'08    DIVING HALL',34,32,24,green,312,'bold Arial','left')
  type(c,'17 JUL 98',432,33,18,green,118,'bold monospace')
  type(c,'DAILY INSPECTION  /  PUMP RETURN',26,70,17,green,428,'bold monospace','left')
  for(let i=0;i<4;i++)line(c,green,1,14,87+36*i,w-14,87+36*i)
  for(const x of [203,354])line(c,green,1.15,x,87,x,195)
  for(const [i,row] of [['DEPTH','24.00 m'],['WATER LEVEL','−0.19 m'],['OLD DATUM','+1.27 m']].entries()){
    const color=i===2?red:green
    type(c,row[0],26,105+i*36,22,color,164,'bold monospace','left')
    type(c,row[1],277,105+i*36,22,color,125,'bold monospace')
  }
  type(c,'INSPECTOR',375,109,15,green,102,'bold monospace','left')
  // A wet pen washed out most of the signature.
  line(c,'rgba(62,73,91,.72)',2,378,152,402,135,397,149,423,141,430,142,426,146,468,136)
  line(c,'rgba(63,69,87,.38)',1.5,396,156,474,145)
  type(c,'Broken stone below.',30,218,23,'#413f30',289,'italic serif','left')
  type(c,'Keep clear.',47,247,22,'#413f30',189,'italic serif','left')
  c.save()
  c.translate(409,222)
  c.rotate(-.093)
  border(c,red,-66,-25,132,50,3)
  border(c,red,-60,-19,120,38,1.35)
  type(c,'H O L D',0,0,24,red,118,'bold Arial')
  for(let i=0;i<237;i++)fill(c,'rgba(227,213,181,.47)',r()*136-68,r()*51-25,r()*2.2+.45,r()*1.2+.54)
  c.restore()
  // Paper darkens where water once came round the perimeter gasket.
  for(const b of [0,1]){
    let y=0
    for(let i=0;i<w;i++){
      y=y*.907+(r()-.48)*2
      const m=(b?16:7)+y+1.93*Math.sin(i*.05+1.027)+2*r()+7.51*Math.cos(i*.018+b)
      fill(c,'rgba(135,86,31,.143)',i,b?h:0,1,m*(b?-1:1))
      if(r()<.659)fill(c,'rgba(91,59,21,.174)',i,b?h-m:m,1,.8+2.7*r())
    }
  }
  stain(c,w,h,.133)
})

// The two saddle clamps bear on the rails. A gasket keeps the cover
// clear of the paper, with the screw heads proud of the front surface.
function inspection(b:Kit){
  b.block(0,0,.009,.854,.494,.052,'08-record')
  b.box(0,0,-.002,.794,.49,.029,socket)
  for(const s of sides){
    for(const t of sides){
      const y=t*.165
      b.cyl(.435*s,y,.035,.042,.048,socket,14)
      b.box(.394*s,y,-.007,.042,.041,.014,socket)
      b.box(.413*s,y,.009,.017,.041,.036,socket)
      b.box(.427*s,y,.078,.042,.027,.008,socket)
      screw(b,.427*s,y,.082,.0068,screwHead)
    }
  }
  b.box(0,0,.017,.783,.474,.009,{...brass,density:15,bevel:.002})
  b.box(0,0,.023,.767,.447,.003,black)
  b.box(0,0,.0255,.752,.417,.002,small({mat:'paper',color:0xafa484}))
  b.print(0,0,.027,.749,.414,dataCard)
  b.box(0,0,.0315,.764,.443,.005,glass)
  for(const s of sides){
    // A folded drip edge, compliant cord and side stop at each return.
    b.box(0,.229*s,.026,.776,.012,.009,socket)
    b.box(.386*s,0,.027,.006,.444,.012,socket)
    b.box(0,.221*s,.0337,.77,.003,.003,rubber)
    for(const t of sides){
      b.rod(s*.365,t*.194,.034,s*.365,t*.194,.0357,.012,rubber,17)
      b.rod(s*.365,t*.194,.0357,s*.365,t*.194,.037,.011,screwHead,17)
      screw(b,s*.365,t*.194,.037,.0086,band)
    }
  }
}
function anchor(b:Kit){
  b.cyl(0,.0025,0,.071,.005,rubber,22)
  turned(b,[0,0,0],[[.07,.005],[.07,.012],[.066,.017],[.049,.018],[.046,.026],[.046,.059],[.042,.064],[.036,.064]],socket,24)
  b.cyl(0,.063,0,.038,.004,rubber,21)
  for(const a of [0,2*pi/3,4*pi/3]){
    const u=.057*Math.cos(a),v=.057*Math.sin(a)
    b.cyl(u,.0185,v,.008,.0032,screwHead,12)
    b.cyl(u,.023,v,.006,.006,band,6)
  }
}

// 24 m exactly from the current water to the bottom slab. Numerals
// identify the adjacent full-width graduation, never a minor tick.
export function gauge(b:Kit){
  const x=12.65,z=-2.28
  b.box(x,-11.124,z,.106,26.132,1.062,ink)
  // A single solid edge binds both scales. Keep the ends flush with
  // the backing, with no duplicate inner faces beneath the through rods.
  for(const s of sides)b.box(x,-11.124,z+s*.557,.136,26.132,.053,ink)
  b.block(x,-11.12,z,.154,26.12,1.17,'08-staff')
  for(const a of sides)b.group(x,0,z,a*pi/2,f=>{
    f.box(0,-11.124,.071,1.06,26.132,.036,face)
    // End caps terminate both glazed scales. A pair of through rods
    // every three metres keeps the backing on the eight brackets.
    for(const s of sides){
      f.box(s*.551,1.76,.077,.031,.315,.017,socket)
      for(const h of [1.635,1.887])screw(f,s*.551,h,.0855,.0081,screwHead)
    }
    for(let i=-1;i<=24;i++){
      const y=level-i
      // Surface and bottom: water-side edge of the major bar sits
      // exactly on its datum. Minor bars have a 200 mm centre pitch.
      f.box(0,y+.026,.095,1.063,.052,.012,i===0?trim:ink)
      if(i>=0&&i%3===0){
        const label=String(i).padStart(2,'0')
        paintText(f,-.113,y+(i===24?.34:-.293),.092,.534,.36,label,0)
        for(const s of sides)f.rod(s*.555,y+.118,.068,s*.555,y+.118,.082,.021,socket,9)
      }
      if(i===24)continue
      for(let j=1;j<5;j++){
        const l=j%2?.17:.328
        f.box(.518-l/2,y-j*.2,.095,l,.038,.012,ink)
      }
    }
    tide(f,0,1.27,.0914,1.052,0,a+2)
  })
  b.box(x,1.953,z,.193,.022,1.179,socket)
  for(let i=1;i<=8;i++){
    const y=level-i*3+.119
    b.box(12.899,y,z,.32,.092,.25,dull)
    b.box(12.986,y,z,.028,.211,.407,socket)
    for(const s of sides)b.box(12.798,y,z+s*.531,.165,.083,.086,dull)
    b.box(12.805,y,z,.112,.16,1.005,socket)
  }
  for(const side of sides){
    const t=z+.435*side
    pipe(b,[[x+.089,1.649,t],[13.558,1.649,t],[13.558,.017,t]],.036,{...steel,density:17},.126,16,4)
    b.rod(x+.089,1.649,t,x+.108,1.649,t,.073,socket,18)
    b.rod(x+.108,1.649,t,x+.139,1.649,t,.043,band,18)
    for(const s of sides)b.rod(x+.107,1.649+s*.057,t,x+.116,1.649+s*.057,t,.008,screwHead,8)
    b.group(13.558,0,t,0,anchor)
    b.block(13.558,.827,t,.094,1.653,.094,'08-staff-rail')
  }
  // A knee-height crossbar below the record prevents a crouching
  // camera from entering the space between the card and the staff.
  b.rod(13.558,.546,z-.435,13.558,.546,z+.435,.023,steel,12)
  b.block(13.558,.546,z,.046,.046,.87,'08-record-tie')
  for(const s of sides){
    b.cyl(13.558,.546,z+.435*s,.041,.086,dull,14)
    b.rod(13.558,.546,z+.386*s,13.558,.546,z+.405*s,.029,socket,14)
  }
  b.group(13.523,1.281,z,pi/2,inspection)
}
