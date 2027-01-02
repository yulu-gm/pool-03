import {graphic,fill,line} from '../../../print'
import {api,pi,rng,side,small,up} from '../craft/shop'
import type {Kit,Surface} from '../../shared/kit'

// A damp shoe-print would be misleading in this empty wing. Only keep
// material trapped at fittings, abrasions, and a few socket witness arcs.
const trace:Surface=small({mat:'trace',color:0xffffff,rough:.89})
const zinc=small({...api.steel,color:0xa4a89d,rough:.344,bevel:.0008})
const dark=small({...api.black,color:0x263331})
const slot=small({...api.iron,color:0x343732})
const mineral=Array.from({length:3},(_,k)=>graphic('pool:foot scale '+k,74,74,(g,w)=>{
  const r=rng(7193+k*237)
  for(let j=0;j<835;j++){
    const a=2*pi*r(),q=.384+.019*Math.sin(2*a+k*.71)+.083*r()**3
    const x=w*(.5+q*Math.cos(a)),y=w*(.5+q*Math.sin(a))
    if(r()<.23+.24*Math.sin(a+k))continue
    const c=r()<.48?'rgba(94,84,54,.56)':'rgba(206,201,176,.68)'
    fill(g,c,x,y,.3+1.4*r(),.3+1.6*r())
  }
  const s=.74*k+.33
  g.lineWidth=.72;g.strokeStyle='rgba(102,92,63,.46)'
  g.beginPath();g.arc(w*.5,w*.5,w*.448,s,s+1.37);g.stroke()
}))

export function collarScale(b:Kit,x:number,y:number,z:number){
  const i=Math.round(Math.abs(x*27+y*17+z*67))%3
  b.print(x,y+.00075,z,.141,.141,mineral[i],up,trace)
}

function fastener(b:Kit,x:number,y:number,z:number,angle:number){
  // A shallow ring below the slotted, flush screw. The highest point
  // remains below the top tread profile, including the screwdriver cut.
  b.cyl(x,y+.00016,z,.0083,.00036,slot,12)
  b.cyl(x,y+.00039,z,.00665,.00048,zinc,11)
  b.box(x,y+.00067,z,.0095,.00019,.0016,dark,angle)
}

const heel=graphic('pool:sill wear',427,48,(g,w,h)=>{
  const r=rng(9305)
  for(let j=0;j<107;j++){
    const x=r()*w,y=r()*h
    const c=j%3?'rgba(222,224,207,.28)':'rgba(92,69,44,.29)'
    line(g,c,.46+.7*r(),x,y,x+9*r()-4,y+r()**2*14)
  }
  for(let j=0;j<2154;j++){
    const x=w*r(),y=h*(1-r()**3)
    fill(g,r()<.44?'rgba(94,75,42,.42)':'rgba(172,182,137,.32)',x,y,.5+2*r(),.7+1.32*r())
  }
})

// Seven anti-slip ribs in each of three replaceable sections. Every
// transverse clamp spans all seven ribs. +Z always faces the standing
// water. The existing 74 mm stone kerb remains the only walk surface.
export function treadCover(b:Kit,x:number,y:number,z:number,yaw:number){
  const pitch=.674
  b.group(x,y,z,yaw,k=>{
    for(let i=-1;i<=1;i++){
      for(let j=-3;j<=3;j++){
        const changed=i===0&&j===1&&z< -16
        const color=changed?0xacb4af:j%3?0x808f89:0x778281
        k.box(i*pitch,.001,j*.028,pitch-.036,.003,.011,{...zinc,color,rough:changed?.317:.407})
      }
    }
    for(let i=0;i<4;i++){
      const u=(i-1.5)*pitch
      k.box(u,.00018,0,.035,.0004,.206,dark)
      k.box(u,.00084,0,.031,.0012,.202,zinc)
      for(const s of side)fastener(k,u,.00144,s*.072,2.46*i-.47*s)
    }
    // A perimeter gasket separates the three inserts from the mortar.
    for(const s of side){
      k.box(0,.00035,s*.106,2.068,.0009,.006,dark)
      k.box(0,.0007,s*.111,2.068,.0016,.004,zinc)
    }
    k.print(0,.00075,0,2.059,.201,heel,up,trace)
  })
}

const sumpRing=graphic('pool:drain witness',188,144,(g,w,h)=>{
  const r=rng(119357)
  for(let j=0;j<2946;j++){
    const x=w*(r()-.5),y=h*(r()-.5)
    const e=Math.max(Math.abs(x)-.322*w,Math.abs(y)-.28*h)
    if(e<0||r()>.95-e*.039-.16*Math.sin(x*.21+y*.15))continue
    fill(g,r()<.59?'rgba(93,76,44,.52)':'rgba(194,187,140,.48)',
      x+w/2,y+h/2,.45+2.41*r()**2,.57+1.75*r())
  }
  for(let j=0;j<8;j++){
    const v=h*.5+24*r()-11
    line(g,'rgba(72,56,39,.41)',.71,.166*w,v,.144*w,v+1.4,.082*w,v+2.1*r())
  }
})

export function outletLiner(b:Kit,x:number,z:number){
  for(const s of side){
    // Bearer strips can be seen through the pierced removable grate.
    b.box(x,.00531,z+s*.064,.403,.00057,.017,zinc)
    b.box(x,.00447,z+s*.137,.419,.00096,.005,dark)
    b.box(x+s*.21,.00447,z,.005,.00096,.279,dark)
  }
  b.print(x,.00081,z,.745,.583,sumpRing,up,trace)
}
