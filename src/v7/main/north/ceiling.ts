import type { Kit, Surface } from '../../shared/kit'
import { rooms, floors, type MainRoom } from '../../shared/world'
import { api as a, side, pi, paint, small, rng } from '../craft/shop'
import { lens, diffuser, blind, beads, entry } from './fixtures'
import { plate } from '../structure/finish'

export const mint=paint('enamel',0x8b9c93,.42)
export const pale=paint('enamel',0xc4c4b2,.47)
export const putty=paint('paint',0xb1ac94,.65)
export const pine=paint('enamel',0x456254,.44)
export const blue=paint('enamel',0x4e6370,.48)
export const graphite=paint('enamel',0x424e4a,.36)
export const slate=paint('paint',0x737e76,.65)
export const porcelain=paint('ceramic',0xdacfb8,.28)
const sky:Surface={mat:'sky',color:0xdde9ed,emit:2.86,circuit:8}
const tee=small(paint('enamel',0xb8bcac,.57))
const module=.6096
const H=3.3

// Self-contained suspended ceilings. A diffuser occupies two modules and
// the long battens in the wiring room sit clear of both tray routes.
function light(b:Kit,x:number,z:number,flux:number,color:number){
  const w=.527,d=1.125
  b.box(x,H-.021,z,.596,.042,1.19,pale)
  b.box(x,H-.045,z,.555,.012,1.156,a.rim)
  b.box(x,H-.054,z,w,.012,d,flux>0?{mat:'lamp',color,emit:1.42+2.46*flux}:a.stone)
  for(const s of side){
    b.box(x+s*.27,H-.056,z,.018,.026,1.157,pale)
    b.box(x,H-.056,z+s*.571,.538,.022,.016,pale)
    b.box(x+.272,H-.073,z+s*.361,.029,.008,.063,a.steel)
  }
  if(flux>0)b.light({x,y:H-.064,z,w,d,power:flux,color})
}
function vent(k:Kit,x:number,z:number){
  k.box(x,H-.01,z,.578,.022,.578,a.abs)
  k.box(x,H-.023,z,.533,.005,.533,a.iron)
  for(let i=0;i<4;i++){
    const s=.51-.115*i
    k.box(x,H-.031-.012*i,z,s,.011,s,pale)
    if(i<3)k.box(x,H-.038-.012*i,z,s-.044,.006,s-.044,a.rim)
  }
  k.cyl(x,H-.079,z,.016,.009,a.steel,11)
}
function upper(b:Kit,id:MainRoom){
  const r=rooms[id],w=r.w-.314,d=r.d-.314
  for(let i=-Math.ceil(w/module/2);i<w/module/2;i++){
    const x=(i+.5)*module
    if(Math.abs(x)>=w/2-.02)continue
    if(id==='back'&&i%6===0){
      for(const s of side)b.box(x,H-.004,s*(d+module)/4,.023,.008,(d-module)*.5,tee)
    }else b.box(x,H-.004,0,.023,.008,d,tee)
  }
  for(let i=-Math.ceil(d/(module*4));i<d/(module*4);i++){
    const z=(i+.5)*module*2
    if(Math.abs(z)<d/2-.048)b.box(0,H-.004,z,w,.009,.02,tee)
  }
  for(const s of side){
    b.box(s*(w/2-.005),H-.037,0,.104,.074,d+.084,mint)
    b.box(0,H-.038,s*(d/2-.004),w-.114,.076,.108,mint)
  }
  const rand=rng((Math.round(r.x*534)>>>0)+1998)
  function grid(xs:number[],zs:number[],base:number,color:number){
    for(const u of xs)for(const v of zs){
      const t=rand(),p=t<.089?0:t<.188?.56:t<.5?.88:1
      light(b,u*module,2*v*module,base*p,t<.188?0xffebbe:color)
      if(id==='north'||id==='med'||id==='post')lens(b,u*module,2*v*module)
    }
  }
  if(id==='pbx'){
    // Only the aisle remains on the full circuit. Two rear bays have
    // maintenance strips, leaving the paper console as the warm focal point.
    for(const x of [-6,0,6])light(b,x*module,0,x===0?.167:.47,x===-6?0xf8e4bc:0xe0ebdf)
    for(const x of [-6,0,6])for(const z of [-6,6]){
      light(b,x*module,z*module,x===0?.274:x*z<0?.138:0,0xc5dbdb)
    }
    vent(b,0,2.5*module)
    vent(b,0,-2.5*module)
  }else if(id==='back'){
    // Span two bays across the passage. The interrupted tee above is
    // picked up by the two trimmed crossbars at the edges of the lens.
    for(let i=-3;i<=3;i++)b.group((i*6+.5)*module,0,0,pi/2,q=>{
      for(const s of side)q.box(s*module*.5,H-.005,0,.021,.01,2*module,tee)
      light(q,0,0,i===1?0:i%2?.321:.586,i%2?0xffe4b8:0xdaece1)
      lens(q,0,0)
    })
    // Spare bank S-04 is the only accessible one. The electrician needs
    // the flux on its starter face, clear of the feed duct over the top.
    for(const i of [-16,-5,10,17])light(b,i*module,4*module,.195,0xc0ddd1)
    for(const s of side)b.box(3*module,H-.006,(3+s)*module,module,.012,.02,tee)
    light(b,3*module,3*module,.472,0xe1e3c7)
    lens(b,3*module,3*module)
    for(const i of [-16,-3,10,17]){
      light(b,i*module,-6*module,.291,0xcbdedf)
      lens(b,i*module,-6*module)
    }
  }else if(id==='south'){
    grid([-5,0,5],[-3,0,3],.364,0xe8efe5)
    vent(b,-3*module,.5*module)
    vent(b,3*module,-.5*module)
  }else if(id==='north'){
    grid([-6,0,6],[-3,0,3],.512,0xe3eddc)
    for(const s of side){
      vent(b,3*module*s,-2.5*module)
      diffuser(b,3*module*s,-2.5*module,pale)
    }
  }else {
    const medical=id==='med',flux=medical?.77:id==='post'?.594:.433
    grid(medical?[-5,0,5]:[-6,0,6],[-4,-1,2,5],flux,medical?0xd9f0ef:0xe3e8cd)
    for(const s of side)for(const t of side){
      vent(b,3*module*s,4.5*module*t)
      if(medical||id==='post')diffuser(b,3*module*s,4.5*module*t,pale)
    }
  }
}
const signs:Record<string,[string,string,string]>={
  post:['MAIL ROOM','INTERNAL MAIL','01'],claim:['CLAIMS','RISK MANAGEMENT','02'],
  med:['FIRST AID','TREATMENT ROOM','03'],north:['TRAINING','STAFF ONLY','04'],
  pbx:['TELEPHONE EXCHANGE','COMMUNICATIONS','06'],back:['SERVICE CORRIDOR','','D'],
  south:['SOUTH STAIR','HOTEL','F'],gate:['MAINTENANCE','','D'],stair:['OFFICES','','E'],guest:['HOTEL','','F']
}
function signsFor(b:Kit,id:MainRoom){
  const r=rooms[id]
  for(const d of r.doors){
    const yaw=d.s==='N'?0:d.s==='W'?pi/2:d.s==='S'?pi:-pi/2
    const external=rooms[d.o as MainRoom].f!==r.f
    b.group(d.x,0,d.z,yaw,q=>{
      const side=external?.15:.1
      // Stop spill at F behind the plaster returns of the stair module.
      // Placing an opaque plug between the jambs cuts the light off
      // halfway across the thickness of the wall, including the lintel.
      if(external)q.box(0,1.225,id==='south'?-.256:0,d.width,2.45,.081,{...slate,bakeOnly:true})
      if(id==='med'||id==='north')entry(q,id==='med')
      const towardHotel=id==='pbx'&&d.o==='back'
      if(towardHotel)plate(q,0,2.668,side,1.618,.291,'SERVICE CORRIDOR','HOTEL    /    STAIR F    ↑','D',false,274)
      else plate(q,0,d.tag?2.765:2.66,side,1.302,.228,...signs[d.o],d.o==='med',271)
      for(const s of [-1,1]){
        if(id==='south'){
          const head=d.tag?2.4:2.29
          q.box(s*1.12,head/2,.165,.151,head-.004,.006,graphite)
          q.box(s*1.12,(head+.28)/2,.17,.116,head-.293,.006,mint)
          continue
        }
        q.box(s*1.118,.143,.164,.144,.286,.013,a.steel)
        q.box(s*1.118,1.23,.165,.057,1.876,.013,graphite)
      }
    })
  }
}
// Add these with the rest of the landing rather than between other room
// builders. Their component indices seed the timber and laminate cuts.
export function southFittings(b:Kit){
  for(const u of [-5,0,5])for(const v of [-3,0,3])lens(b,u*module,2*v*module)
  for(const s of side)diffuser(b,3*s*module,-.5*s*module,pale)
}
export function northCoffer(b:Kit){
  for(const key of floors['N+1'].rooms){
    const id=key as MainRoom,r=rooms[id]
    b.group(r.x,0,r.z,0,k=>upper(k,id))
    signsFor(b,id)
  }
}

function glazing(k:Kit,w:number,sill:number,count:number,louvers:boolean,inside=false,fitted=inside){
  const high=3.067,h=high-sill,y=(high+sill)/2
  k.box(0,sill/2,0,w,sill,.3,putty)
  k.box(0,(high+H)/2,0,w,H-high,.3,putty)
  k.block(0,H/2,0,w,H,.361,'window-line')
  k.box(0,sill,.112,w,.068,.273,pale)
  k.box(0,.068,.154,w,.136,.022,graphite)
  const span=(w-.379)/count
  for(const s of side)k.box(s*(w/2-.093),y,0,.186,h,.3,putty)
  for(let i=0;i<=count;i++){
    const x=span*(i-count/2)
    // The back of the mullion overlaps the sky return by 26 mm.
    // A 38 mm open reveal used to show the distant stairs at a grazing angle.
    k.box(x,y,.01,.096,h,.251,a.iron)
    k.box(x,y,.146,.054,h,.037,pale)
    if(i===count)continue
    const u=x+span*.5
    k.box(u,y,-.106,span-.084,h,.033,sky)
    k.box(u,y,.033,span-.078,h-.013,.008,a.glass)
    k.box(u,y,.103,.044,h,.106,pale)
    for(const s of side)k.box(u,y+(h*.5-.025)*s,.026,span-.095,.05,.146,pale)
    if(h>1)k.box(u,y+.442,.083,span-.087,.05,.104,pale)
    if(fitted)beads(k,u,span,y,h,pale)
    if(!louvers)continue
    if(fitted){
      blind(k,span,u,i,h,pale)
      continue
    }
    const n=Math.floor(Math.min(h-.127,h*(.41+.12*(i%4)))/.066)
    k.box(u,high-.057,.19,span-.051,.105,.103,pale)
    for(let j=0;j<n;j++)k.box(u,high-.133-j*.066,.192,span-.064,.016,.081,i%3===0?a.abs:pale,[.644,0,0])
    const end=high-.151-n*.066
    k.box(u,end,.196,span-.071,.031,.063,a.sage)
    for(const s of side)k.box(u+s*span*.294,(high+end)/2,.228,.006,high-end,.006,a.manila)
    k.rod(u+span*.37,high-.064,.223,u+span*.37,end-.089,.223,.004,a.abs,6)
    k.cyl(u+span*.37,end-.094,.223,.009,.049,a.stone,8)
  }
  if(!inside)k.light({x:0,y,z:-.062,w:w-.436,d:h-.056,normal:[0,0,1],color:0xceedff,
    power:(w-.5)*h*.401,circuit:8,fixedSun:true,sun:[-.21,.486,-1]})
}
export function clerestory(b:Kit){
  for(const id of ['post','claim','med'] as const){
    const r=rooms[id],sill=id==='post'?2.351:id==='claim'?1.123:1.434
    b.group(r.x,0,r.t,0,k=>glazing(k,r.w,sill,id==='claim'?5:4,true,false,id==='med'||id==='post'))
  }
  const r=rooms.north
  b.group(r.l,0,r.z,pi/2,k=>glazing(k,r.d,2.35,4,false,true))
  b.light({x:r.l-.059,y:2.72,z:r.z,w:r.d-.47,d:.632,normal:[1,0,0],color:0xd7e1f1,
    power:2.26,circuit:8})
}
