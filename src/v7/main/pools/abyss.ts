import * as T from 'three'
import type { Kit, Surface } from '../../shared/kit'
import {prismRay,skylightPower,waters} from './data'
import { arch, coping, deck, dull, glass, lining, notice, orange, overhead,
  paint, paintText, pi, sides, sky, slab, solid, surface, tile, trim } from './construction'
import { lifering } from './rescue'
import { corner, edge } from './rim'
import { effigy } from './effigy'
import { tide } from './wear'
import { floats } from './marker-line'
import { gauge } from './staff'
import { waterDoor } from './return-door'

// Keep the survey origin of deepPool.js inside this one assembly. Only the
// surface, both interaction poses and the ladder endpoints use floor space.
const {level,bottom}=waters.abyss
const high:Surface={...tile,scale:2,density:6}
const teal:Surface={...trim,color:0x518583,scale:2,density:5}
const mullion:Surface={mat:'enamel',color:0x839893,rough:.46,density:3}
const liningDeep:Surface={...lining,color:0x76adae,scale:2,density:5}
const flood:Surface={mat:'lamp',color:0xade6dc,emit:1.88}

function lancets(b:Kit){
  solid(b,0,.68,-19.8,33,1.36,.46,high,'08-sill')
  let end=-16.5
  function pier(a:number,c:number){
    solid(b,(a+c)/2,6.355,-19.8,c-a,11.35-1.36,.46,high,'08-pier')
  }
  for(let i=-2;i<=2;i++){
    const x=i*6.36,r=i===0?3.36:2.74,h=i===0?4.57:3.59,spring=h+1.36
    pier(end,x-r)
    end=x+r
    b.group(x,0,-19.8,0,k=>{
      arch(k,2*r,spring,r,11.35,.46,high,'08-arch')
      k.block(0,1.36+h/2,0,r*2,h,.181,'08-pane')
      k.box(0,1.36+(h+r)/2,-.263,r*2,h+r,.058,{...sky,emit:2.53})
      // Glazing stops at the extrados. The metal lattice and sill remain
      // in front of the pane, tracing the exact semicircle with every bar.
      const q=new T.Shape()
      q.moveTo(-r,1.36);q.lineTo(-r,spring)
      q.absarc(0,spring,r,pi,0,true)
      q.lineTo(r,1.36);q.closePath()
      k.mesh(new T.ExtrudeGeometry(q,{depth:.015,steps:1,bevelEnabled:false,curveSegments:21}),0,0,.031,glass)
      for(let j=-4;j<=4;j++){
        const a=j*r/4,l=h+Math.sqrt(Math.max(0,r*r-a*a))
        k.box(a,l/2+1.36,.181,.091,l,.144,mullion)
      }
      for(let j=0;j<=5;j++){
        const y=j*(h+r)/6,w=Math.sqrt(r*r-Math.max(y-h,0)**2)
        k.box(0,1.36+y,.223,2*w,.084,.114,mullion)
      }
      k.mesh(new T.TorusGeometry(r+.024,.082,9,42,pi),0,spring,.229,mullion)
      for(const s of sides)k.box(s*(r+.031),h/2+1.36,.229,.151,h,.163,mullion)
      k.box(0,1.303,.249,2*r+.224,.138,.469,coping)
      k.light({x:0,y:1.36+h/2,z:-.141,w:r*2-.092,d:h,color:0xd7effc,power:5.87,normal:[0,0,1],circuit:8,id:'08 north'})
      k.light({x:0,y:spring+r*.413,z:-.141,w:r*1.51,d:r*.826,color:0xd7effc,power:2.45,normal:[0,0,1],circuit:8,id:'08 fanlight'})
    })
  }
  pier(end,16.5)
  b.box(0,9.916,-19.498,2.703,1.111,.144,{...coping,color:0xb7c8bf})
  paintText(b,0,9.918,-19.422,1.664,.975,'08',0)
}

function roof(b:Kit){
  // Seven transverse bowstring frames. Steel chords, end shoes and web
  // members span the tank; rooflight curbs stand between the frames.
  const iron:Surface={mat:'enamel',color:0xadbdb5,rough:.57,density:3}
  for(let i=-3;i<=3;i++){
    const z=i*6.32
    b.box(0,11.236,z,32.7,.188,.34,iron)
    const low=i===-3?10.811:10.401
    b.box(0,low,z,30.321,.173,.306,mullion)
    for(let j=0;j<20;j++){
      const x=(j-10)*1.512
      const a=j%2===0?low+.08:11.147,c=j%2===0?11.147:low+.08
      b.rod(x,a,z,x+1.512,c,z,.069,iron,7)
    }
    for(const s of sides){
      b.box(s*15.169,(9.26+low)/2,z,.335,low-9.26,.311,iron)
      b.box(s*15.169,9.31,z,.514,.106,.433,mullion)
    }
    if(i===3)continue
    const t=z+2.67
    for(const side of sides){
      const x=side*7
      b.box(x,11.218,t,2.91,.174,4.41,{...sky,emit:2.25})
      b.box(x,11.076,t,2.889,.018,4.31,glass)
      for(const a of sides){
        b.box(x+a*1.461,11.138,t,.108,.383,4.44,iron)
        b.box(x,11.138,t+a*2.21,2.814,.383,.113,iron)
      }
      for(let j=-1;j<=1;j++)b.box(x,11.011,t+j*1.104,2.91,.101,.104,mullion)
      b.light({x,y:11.112,z:t,w:2.79,d:4.24,power:3.8,circuit:8,color:0xd5e7ef,fixedSun:true,sun:prismRay,sunPower:skylightPower,id:'08 roof'})
    }
  }
}

function galleries(b:Kit){
  for(const s of sides){
    b.box(s*13.35,8.92,0,6.02,.68,39.21,{...overhead,density:5})
    b.box(s*10.48,8.487,0,.276,.186,39.11,teal)
    for(let i=0;i<=6;i++){
      const z=19.8-i*6.6
      const corner=i===0||i===6,u=corner?z*.971:z,d=corner?.824:1.1
      solid(b,s*15.61,4.29,u,1.20,8.58,d,high,'08-colonnade')
      b.box(s*15.61,.455,u,1.36,.91,d+.172,teal)
      b.box(s*15.61,5.548,u,1.334,.241,d+.178,high)
      tide(b,s*15.003,1.27,u,d,-s*pi/2,i%4)
      for(const side of sides)tide(b,s*15.61,1.27,u+side*(d/2+.006),1.196,side<0?pi:0,(i+2)%4)
      if(i===6)continue
      const v=z-3.3,door=s===1&&i===3
      b.group(s*15.348,0,v,-s*pi/2,f=>{
        arch(f,5.5,5.48,2.75,8.58,.66,high,'08-haunch')
        f.box(0,3.677,-.816,5.379,7.352,.372,teal)
        f.box(0,3.701,-.593,4.805,6.682,.097,{...teal,color:0x354e50})
        f.box(0,3.708,-.528,4.396,6.439,.044,{...teal,color:0x203d41})
        for(let j=-2;j<=2;j++){
          if(door&&Math.abs(j)<2)continue
          f.box(j*.864,3.714,-.468,.052,6.449,.081,teal)
        }
        // Transfer oxidised datum across every recess, behind the door.
        tide(f,0,1.27,-.502,4.389,0,(i+1)%4)
        f.box(0,4.257,-.41,4.534,.196,.191,dull)
        const working=i!==2&&i!==5
        f.box(0,4.257,-.304,4.41,.134,.049,working?flood:{...paint,color:0x6c8681})
        if(working)f.light({x:0,y:4.257,z:-.271,w:4.338,d:.132,power:.569,normal:[0,0,1],color:0xe0faf5,id:'08 recess'})
        f.block(0,3.552,-.612,4.915,7.104,.384,'08-recess')
      })
    }
  }
}

function drop(b:Kit){
  slab(b,-13,13,-16.3,16.3,bottom,bottom-.36,'08-bottom',liningDeep)
  for(const s of sides){
    const m=s*18.05,x=s*14.75
    slab(b,-16.5,16.5,m-1.75,m+1.75,0,-.578,'08-landing',deck)
    slab(b,x-1.75,x+1.75,-16.3,16.3,0,-.578,'08-landing',deck)
    edge(b,0,s*16.3,s<0?pi:0,26,{grip:s<0?-8.60:-2.49,rungs:18})
    for(const side of sides)corner(b,13*s,16.3*side,s,side)
    edge(b,13*s,0,s*pi/2,32.60,{joint:'both'})
    for(let i=-6;i<=6;i++)b.box(i*1.96,.017,s*16.406,.088,.003,.172,s<0?teal:orange)
    for(let j=-7;j<=7;j++)b.box(s*13.1,.017,j*2,.158,.003,.092,teal)
    const base=-.578,depth=base-bottom,h=(base+bottom)/2
    solid(b,s*13.13,h,0,.26,depth,32.60,liningDeep,'08-wall')
    solid(b,0,h,-s*16.43,26.52,depth,.26,liningDeep,'08-wall')
    for(let k=0;k<4;k++){
      const y=-.61-k*6
      b.box(s*12.98,y,0,.046,.092,32.47,coping)
      b.box(0,y,-s*16.28,26,.092,.046,coping)
      for(let j=-3;j<=3;j++){
        b.box(s*12.953,y,j*4.16,.013,.243,.116,teal)
        b.box(j*3.56,y,-s*16.253,.144,.243,.013,teal)
      }
      for(let i=-2;i<=2;i++){
        const z=i*6,x=i*5.5
        const key=s>0&&k===0&&i===1
        const on=key||((Math.abs(i)+k)%3===0&&(s>0||k!==1))
        const diffuser=on?{...flood,emit:1.655}:{...paint,color:0x709090}
        b.rod(s*13.01,y-1.78,z,s*12.854,y-1.78,z,.282,dull,13)
        b.rod(s*12.855,y-1.78,z,s*12.813,y-1.78,z,.231,diffuser,14)
        b.rod(x,y-1.78,-s*16.312,x,y-1.78,-s*16.141,.282,dull,13)
        b.rod(x,y-1.78,-s*16.142,x,y-1.78,-s*16.102,.231,diffuser,14)
        if(!on)continue
        b.light({x:s*12.801,y:y-1.78,z,w:.391,d:.391,normal:[-s,0,0],color:0xb2ede5,power:key?8.441:s>0?1.361:.453,id:'08 wet niche'})
        b.light({x,y:y-1.78,z:-s*16.09,w:.391,d:.391,normal:[0,0,s],color:0xb2ede5,power:s>0?.665:1.193,id:'08 wet niche'})
      }
    }
  }
  // Two surviving pairs of work lights angle down from the upper deck.
  // They catch the cheek and the folded fingers without filling the shaft.
  for(const side of sides){
    const x=side*6.5
    b.box(x,-1.062,16.229,1.444,.467,.163,dull)
    b.box(x,-1.062,16.125,1.269,.342,.06,flood)
    b.light({x,y:-1.062,z:16.075,w:1.236,d:.336,color:0xd9f8e8,power:side>0?5.435:.671,normal:[0,-.21,-1],id:'08 service light'})
  }
  lifering(b,4.475,1.565,19.699,pi)
  notice(b,-2.161,1.692,19.699,1.214,.391,pi,'24 m','DEEP WATER',true)
  paintText(b,-6.79,4.623,19.694,2.66,1.84,'08',pi)
}

export function deepHall(b:Kit){
  b.group(-20.9,0,-37.08,0,k=>{
    drop(k)
    lancets(k)
    roof(k)
    galleries(k)
    waterDoor(k,teal)
    gauge(k)
    effigy(k)
    floats(k)
  })
  surface(b,'abyss')
}
