import type { Kit, Surface } from '../../shared/kit'
import { api as a, pi, out, side, paint, round, skin, screw, label, tube, rng } from '../craft/shop'
import { walnut, cherry, bronze, gold } from './lamps'

import { towel } from './textiles'

export const porter=paint('leather',0x77533c,.44)
export const khaki=paint('fabric',0xbfb494,.91)
export const fern=paint('fabric',0x617c69,.76)
const enamel=paint('enamel',0xd6cfbe,.5)
export function caseBox(k:Kit,x:number,y:number,z:number,w:number,h:number,d:number,s:Surface=porter){
  k.box(x,y+h/2,z,w,h,d,round(s,.012))
  const trim=s===porter?a.trim:a.manila
  k.box(x,y+h*.81,z,w+.004,.018,d+.006,trim)
  for(const u of side){
    const dx=x+u*w*.343
    k.box(dx,y+h/2,z,.038,h+.003,d+.009,trim)
    k.box(dx,y+h*.769,z+d*.5+.006,.046,.053,.009,s===porter?gold:a.iron)
  }
  k.print(x,y+h*.45,z+d*.5+.001,.148,.052,label('DEPT.   03','','#cdb88b','#492a1f',108,38))
}
// Shared chassis geometry also carries the housekeeping load in H+2.
export function trolleyBody(k:Kit,linen:boolean){
  k.box(0,.157,0,1.219,.044,.702,a.iron)
  k.box(0,.185,0,1.244,.022,.733,a.ink)
  k.box(0,.839,0,1.272,.04,.735,round(a.steel,.008))
  k.box(0,.867,0,1.142,.016,.624,round(a.rim,.005))
  k.box(0,.504,-.317,1.162,.632,.023,linen?a.sage:a.iron)
  for(const t of side){
    k.box(t*.583,.508,0,.027,.621,.659,a.steel)
    for(const s of side)k.cyl(t*.592,.512,s*.331,.021,.623,a.iron,11)
  }
  if(linen){
    k.group(0,0,-.329,pi,q=>{
      q.box(0,.532,.011,1.003,.456,.022,a.iron)
      q.box(0,.532,.024,.987,.441,.012,a.sage)
      for(const s of side)for(const t of side)screw(q,.462*s,.532+.193*t,.03,.005)
      q.print(0,.536,.031,.348,.132,label('HOUSEKEEPING','CLEAN LINEN','#ded2b6','#403f32',249,91))
    })
    k.box(0,.431,0,1.165,.028,.655,a.sage)
    k.box(0,.675,0,1.166,.028,.655,a.sage)
  }
}

export function cart(b:Kit,x:number,z:number,yaw=0,cargo:boolean|((k:Kit)=>void)=false,straight=false,empty=false){
  const linen=cargo===true
  b.group(x,0,z,yaw,k=>{
    const h=empty?.875:1.182
    k.block(.037,h/2,0,1.338,h,.743,'trolley')
    if(empty)k.block(.63,.963,0,.079,.213,.642,'cart-handle')
    for(const s of side)for(const t of side){
      const X=s*.491,Z=t*.242
      k.group(X,0,Z,straight?pi/2:0,q=>{
        q.cyl(0,.056,0,.056,.041,a.ink,14,out)
        q.cyl(0,.056,0,.026,.057,a.steel,10,out)
        for(const j of side)q.box(.01,.083,.029*j,.033,.076,.007,a.iron)
        q.cyl(.01,.128,0,.041,.027,a.steel,12)
      })
    }
    trolleyBody(k,linen)
    if(linen){
      for(const s of side)for(let i=0;i<2;i++){
        towel(k,s*.275,.196+i*.111,.021,.514,.112,.603,i)
        towel(k,s*.275,.445+i*.109,.018,.52,.11,.611,3-i)
      }
      for(const s of side)towel(k,s*.271,.875,.019,.504,.148,.54,0)
      towel(k,-.271,1.023,.011,.46,.137,.503,2)
    }else{
      k.box(0,.502,.305,1.161,.611,.023,khaki)
      k.box(0,.545,.321,.363,.178,.015,a.walnut)
      k.print(0,.545,.329,.342,.161,label(empty?'INCOMING MAIL':'BAGGAGE','PORT ALDER','#54382c','#e5c396',201,87))
      if(typeof cargo==='function')cargo(k)
      else if(!empty){
        caseBox(k,-.281,.875,0,.448,.206,.522)
        caseBox(k,.247,.875,0,.414,.279,.428,a.teal)
      }
    }
    tube(k,[[.62,.175,-.279],[.657,.912,-.279],[.638,1.044,-.279],[.614,1.069,-.196],
      [.614,1.069,.196],[.638,1.044,.279],[.657,.912,.279],[.62,.175,.279]],.017,a.steel,29,9)
    k.cyl(.614,1.078,0,.023,.371,a.ink,12,out)
    for(const s of side)k.box(.598,.252,s*.28,.077,.043,.028,a.iron)
  })
}

export function bench(b:Kit,x:number,z:number,yaw=0,hotel=false){
  b.group(x,0,z,yaw,k=>{
    const frame=hotel?cherry:a.iron
    k.block(0,.483,.019,2.846,.966,.681,'bench')
    for(const s of side){
      const X=s*1.05
      k.box(X,.203,.017,.159,.36,.42,frame)
      k.box(X,.027,.017,.204,.054,.532,hotel?walnut:a.steel)
      k.box(X,.409,.003,.229,.073,.54,frame)
      k.box(X,.655,.27,.062,.509,.047,frame,[.137,0,0])
      for(const t of side)k.cyl(X,.055,.202*t,.017,.013,a.iron,9)
      if(hotel)k.cyl(X,.066,0,.008,.416,gold,9,out)
    }
    if(hotel){
      k.box(0,.449,0,2.836,.061,.583,walnut)
      k.box(0,.734,.238,2.828,.462,.053,walnut,[.124,0,0])
      for(let i=0;i<3;i++){
        const X=(i-1)*.935
        skin(k,[X,.479,-.04],[[.919,.478,.046,0],[.926,.508,.047,.029],
          [.903,.487,.039,.085],[.823,.397,.054,.097]],porter)
        skin(k,[X,.761,.217],[[.842,.348,.046,-.125],[.906,.396,.047,-.113],
          [.929,.416,.043,-.063],[.924,.408,.042,0]],porter,[.124,0,0])
        k.cyl(X,.755,.092,.014,.013,bronze,12,out)
      }
    }else{
      for(let j=0;j<6;j++)k.box(0,.468,(j-2.5)*.096,2.84,.058,.084,round(a.ash,.004))
      for(let j=0;j<4;j++){
        const Y=.58+.102*j,Z=.201+.013*j
        k.box(0,Y,Z,2.84,.091,.046,round(a.ash,.004),[.125,0,0])
        for(const s of side)screw(k,1.05*s,Y,Z-.024,.005)
      }
    }
  })
}
// Wall-hung pigeonholes. A sloped ledge below each bay catches envelopes
// before they can slide forward into the key slots.
export function mail(b:Kit,x:number,z:number,w:number){
  const wood=a.sage,edge=enamel,lip=a.iron
  const n=Math.ceil(w/.52),step=(w-.084)/n,rand=rng(461)
  b.group(x,0,z,0,k=>{
    k.block(0,1.123,.03,w+.064,2.246,.584,'pigeonholes')
    k.box(0,.315,-.016,w,.63,.47,wood)
    k.box(0,.079,.22,w,.138,.019,lip)
    k.box(0,1.391,-.217,w,1.534,.063,a.rim)
    k.box(0,2.209,0,w+.057,.083,.557,edge)
    for(let j=0;j<=5;j++){
      const y=.651+.298*j
      k.box(0,y,0,w-.024,.032,.523,edge)
      k.box(0,y,.267,w-.038,.038,.014,lip)
    }
    for(let i=0;i<=n;i++){
      const v=(i-n*.5)*step
      k.box(v,1.401,.02,.035,1.512,.474,wood)
      if(i===n)continue
      const X=v+.5*step
      for(let j=0;j<5;j++){
        const y=.651+.298*j
        if(rand()>.44){
          const p=rand(),h=.026+.118*p
          k.box(X,y+.016+h/2,.065,.3,h,.259,p>.4?a.manila:a.paper,(p-.5)*.168)
          k.box(X,y+.02+h,.076,.284,.006,.276,p>.65?a.paper:a.carbon,p*.107)
        }
      }
    }
    for(const s of side)k.box(s*(w/2-.012),1.39,0,.038,1.558,.536,edge)
  })
}
