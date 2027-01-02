import type {Kit,Surface} from '../shared/kit'
import {graphic,line} from '../../print'
import {trolleyGauge} from './continuity'
import {out,up,paint,small,round,screw,side,tube,rng,turned} from './craft/shop'
import {brass,bronze,nickel,gasket,cabSide,cabinPlate} from './lift-panel'

const bay=.692
const walnut=paint('wood',0x563527,.41)
const backs=small(paint('enamel',0x382d27,.7))
const satin=paint('steel',0xb4a58e,.46)
const cream=paint('enamel',0xd6c7a8,.39)
const verd=paint('stone',0x434c41,.4)
const trace=small(paint('trace',0xd9cbb3,.89))
const mark=small(paint('trace',0xc3b8a1,.44))
const pinned=(s:Surface):Surface=>({mat:s.mat,color:s.color,density:2,bakeOnly:true})

// The two 720 mm gauge tracks have a common bend, with independent
// interruptions where the marble was mopped. Neither moves underfoot.
const tire=(s:number)=>graphic('H:rubber:'+s,40,592,(g,w,h)=>{
  const r=rng(1836+73*s)
  for(let i=0;i<530;i++){
    const z=r()*h,x=6+r()*26+2.48*Math.sin(z*.017)
    const density=.13+.567*(.43+.24*Math.sin(z*.021)+.33*Math.cos(z*.09+s))
    g.fillStyle=i%3?'#382b22':'#685a46'
    g.globalAlpha=density
    g.fillRect(x,z,.53+r()*1.37,.88+21*r()**3)
  }
  g.globalAlpha=1
})
// Only the narrow linen tracks are visible outside the mirror. The
// recording trolley reappears across the last 153 mm of the reveal.
const arrival=(s:number)=>graphic('H:approach:'+s,28,56,(g,w,h)=>{
  const r=rng(4053+331*s)
  for(let i=0;i<63;i++){
    const z=r()*h,x=2+r()*24+1.32*Math.sin(z*.025)
    g.globalAlpha=(.17+.54*r())*(z/h)**1.45
    g.fillStyle=i%5?'#4a3a33':'#826240'
    g.fillRect(x,z,.54+r()*.83,.48+r()**2*11)
  }
  g.globalAlpha=1
})
export function approach(q:Kit){
  for(const s of side)q.print(s*trolleyGauge*.5,.002,.077,.077,.153,arrival(s),[-Math.PI/2,0,Math.PI],trace)
}

// Wheel knocks have broken the lacquer along the metal buffers. Keep the
// dents near the door returns and the occasional fine line left by a case.
const strikes=graphic('H:rim',508,62,(g,w,h)=>{
  const r=rng(5781)
  for(let i=0;i<155;i++){
    const z=r()**2*w,y=16+r()**1.85*(h-21)
    line(g,i%4?'#402a1e93':'#e6d4ac65',.54+r()*1.6,z,y,z+r()*28,y+1.45-r()*5)
  }
})
const vent=graphic('H:vent',245,96,(g,w,h)=>{
  for(let j=0;j<7;j++)for(let i=0;i<17;i++){
    const x=6+14*i,y=9+j*13
    line(g,'#fff0ca95',2.1,x,y+2,x+8,y+2)
    line(g,'#201c16',4,x,y,x+8,y)
  }
})
const diffuser=graphic('H:prism',213,565,(g,w,h)=>{
  const r=rng(2938)
  for(let j=1;j<h;j+=4){
    line(g,'#866d4841',.59,0,j,w,j)
    line(g,'#f2eee54e',.4,0,j+1,w,j+1)
  }
  for(let i=0;i<638;i++){
    const u=r(),v=r()
    const y=i%3?v*h:(i%2?h-v**4*48:v**4*48)
    g.fillStyle=i%6?'#785e443b':'#3e302374'
    g.fillRect(u*w,y,.48+r()*.85,.47+r()**5*2.46)
  }
})
const filing=graphic('H:runner',527,50,(g,w,h)=>{
  const r=rng(5953)
  for(let i=0;i<342;i++){
    const x=r()*w,y=r()*h
    line(g,i%7?'#3b2a1f6d':'#efe2cea8',.29+r()*.92,x,y,x+1+r()**4*19,y+.15+r()**4*4.8)
  }
})

// The carrier's wheelbase is wider than the linen cart at the front desk.
// Place each mark on a terrace of the sill. Leave the recessed guides clean.
const loaded=graphic('H:track-way',388,42,(g,w,h)=>{
  const r=rng(1163),u=(.5+(.581-trolleyGauge*.5)/1.137)*w
  for(let i=0;i<236;i++){
    const x=r()*w,y=r()*h
    line(g,i%8?'#412e2766':'#fff2d79b',.48+r()*.67,x,y,x+1+r()**4*14,y+.21+r()**4*4.8)
  }
  for(let i=0;i<97;i++){
    const x=u+(r()-.5)*.065*w/1.137,y=r()*h
    line(g,i%7?'#4b382777':'#e7d6aa91',.54+r()*.84,x,y,x+.11+r()*.62,y+r()**2*h*.82)
  }
})

function rail(k:Kit){
  // Two swept returns and a pair of intermediate saddles fasten the tube
  // to a folded strip. The side frame normal points towards the passenger.
  const level=.887
  k.rod(-1.516,level,.0955,1.516,level,.0955,.025,brass,20)
  for(const s of side){
    tube(k,[[s*1.515,level,.0955],[s*1.535,level,.0955],[s*1.554,level,.09],
      [s*1.565,level,.077],[s*1.57,level,.046]],.025,brass,7,13)
    k.rod(s*1.49,level,.0955,s*1.525,level,.0955,.0266,bezel,17)
    for(const x of [s*1.57,s*.49]){
      k.cyl(x,level,.022,.043,.004,gasket,18,out)
      turned(k,[x,level,.024],[[.042,0],[.042,.004],[.038,.008],[.022,.011],
        [.02,.016],[.02,x*s>1?.026:.069]],bronze,16,out)
      for(const t of side)screw(k,x+.031*t,level,.03,.004,brass)
      if(x*s<1)k.rod(x-.019,level,.0955,x+.019,level,.0955,.027,bezel,16)
    }
  }
}
const bezel=small(paint('brass',0xa37a42,.36))

function sidewall(k:Kit,s:number){
  k.box(0,1.196,-.063,3.91,2.392,.084,backs)
  for(let i=-2;i<=2;i++){
    const x=i*bay
    const timber={...walnut,color:[0x5b3827,0x563526,0x563225,0x573529,0x583425][2+i*s],density:27,bevel:.0024}
    k.box(x,.515,-.011,.683,.698,.022,timber)
    k.box(x,1.568,-.011,.683,1.302,.022,timber)
    if(i!==2)k.box(x+bay/2,1.201,-.008,.004,2.03,.022,bronze)
  }
  for(const t of side)k.box(1.733*t,1.18,.001,.014,2.36,.016,bronze)
  k.box(0,.081,.003,3.452,.162,.023,{...satin,density:18,bevel:.002})
  k.box(0,.011,.016,3.447,.022,.005,gasket)
  k.box(0,.182,.003,3.45,.058,.028,bronze)
  k.box(0,.184,.019,3.446,.034,.018,round(nickel,.004))
  for(const t of side){
    k.print(1.274*t,.103,.015,.864,.095,strikes,[0,0,t<0?0:Math.PI],mark)
    k.print(.904*t,.186,.0285,1.53,.03,filing,[0,0,t<0?Math.PI:0],trace)
  }
  k.box(0,.887,.001,3.45,.111,.016,gasket)
  k.box(0,.887,.0125,3.448,.098,.015,round(nickel,.003))
  for(const t of side){
    k.box(0,.887+t*.044,.02,3.447,.004,.005,brass)
    k.box(0,2.232+t*.034,.019,3.448,.011,.013,bronze)
  }
  rail(k)
  k.box(0,2.232,.002,3.448,.066,.028,round(nickel,.003))
  k.box(0,2.318,.003,3.452,.086,.044,backs)
  k.box(0,2.296,.025,3.448,.043,.017,brass)
  k.box(0,2.36,.006,3.46,.062,.038,cream)
}

function floor(k:Kit){
  k.box(0,-.101,0,2.66,.166,3.91,satin)
  k.box(0,-.009,0,2.431,.018,3.47,{mat:'marble',color:0xb1a28a,density:25,rough:.33})
  for(const s of side){
    k.box(1.102*s,.00057,0,.081,.0012,3.338,verd)
    k.box(0,.00057,1.6285*s,2.124,.0012,.081,verd)
    for(const t of side){
      const z=1.6285+t*.044
      k.box(s*(1.102+t*.044),.00064,0,.006,.00135,2*z+.006,brass)
      k.box(0,.00064,z*s,2.198+t*.088,.00135,.006,brass)
    }
    k.print(s*trolleyGauge/2,.00197,0,.077,3.441,tire(s),up,trace)
  }
}

function ceiling(k:Kit){
  k.box(0,2.469,0,2.66,.155,3.94,{...cream,density:14})
  k.box(0,2.381,0,.692,.023,3.522,bronze)
  for(let i=-1;i<=1;i++){
    k.box(0,2.367,1.168*i,.676,.018,1.159,{...cream,density:16,bevel:.003})
    for(const s of side)for(const t of side){
      k.cyl(.314*s,2.3571,1.168*i+.551*t,.006,.0026,bronze,9)
    }
  }
  for(const s of side){
    const x=.66*s
    k.box(0,2.353,1.159*s,.467,.011,.201,round(backs,.003))
    k.box(0,2.347,1.159*s,.461,.009,.195,round(nickel,.003))
    k.print(0,2.342,1.159*s,.421,.166,vent,[Math.PI/2,0,0])
    k.box(1.101*s,2.37,0,.166,.045,3.49,cream)
    k.box(1.011*s,2.365,0,.014,.055,3.492,bronze)
    k.box(x,2.372,0,.616,.042,3.519,{...satin,density:12})
    k.box(x,2.349,0,.536,.037,2.91,round(gasket,.005))
    for(const t of side){
      const z=.707*t
      k.box(x,2.328,z,.478,.006,1.397,
        {mat:'lamp',color:t*s>0?0xffefcf:0xffedd1,emit:t*s>0?2.53:2.41,circuit:9})
      k.print(x,2.3245,z,.473,1.39,diffuser,[Math.PI/2,0,t*s<0?Math.PI:0],trace)
      k.box(x+.254*t,2.326,0,.03,.018,2.873,round(nickel,.003))
      k.box(x+.272*t,2.338,0,.006,.026,2.876,brass)
      k.box(x,2.325,1.419*t,.478,.016,.027,round(nickel,.002))
      k.box(x,2.321,1.403*t,.473,.008,.006,bronze)
      for(let i=-2;i<=2;i++)k.cyl(x+.254*t,2.3164,.678*i,.0057,.0024,brass,10)
    }
    for(let i=-1;i<=1;i++)k.box(x,2.321,.707*i,.478,.009,i?.009:.019,round(nickel,.002))
  }
}

// Replaceable guide shoes engage the slots 7 mm below the walking face.
// Both stay over the same channel for the entire stroke of each leaf.
export function guides(k:Kit,x:number,z:number){
  for(const s of side)k.box(x+.119*s,.0025,z,.036,.011,.012,gasket)
}

export function sill(k:Kit,tracks:number[],lo:number,hi:number,w:number){
  const middle=(lo+hi)/2
  k.box(0,-.011,middle,w,.010,hi-lo,backs)
  let start=lo
  for(const [i,v] of [...tracks,hi+.008].entries()){
    const broad=v-.008-start
    k.box(0,-.001,(start+v-.008)/2,w,.010,broad,round(nickel,.001))
    if(broad>.021)for(const s of side){
      const z=(start+v-.008)/2
      k.print(.581*s,.0045,z,1.137,broad-.001,loaded,[-Math.PI/2,0,s>0?Math.PI:0],trace)
      if(broad>.034)for(const x of [.172,.811,1.079])k.cyl(s*x,.00445,z,.005,.0013,bronze,8)
    }
    if(i<tracks.length)k.box(0,-.0053,v,w,.0014,.016,gasket)
    start=v+.008
  }
}

export function interior(k:Kit){
  floor(k)
  ceiling(k)
  for(const s of side){
    k.group(cabSide*s,0,0,-s*Math.PI/2,t=>sidewall(t,s))
    k.block(s*1.211,1.198,0,.217,2.395,3.93,'cab:wall')
    k.group(0,0,0,s>0?0:Math.PI,t=>sill(t,[1.847,1.907],1.735,1.954,2.409))
    k.box(0,2.338,1.86*s,2.425,.107,.15,gasket)
    k.group(0,2.338,1.935*s,s<0?Math.PI:0,p=>{
      p.box(0,0,.009,2.422,.106,.018,round(satin,.002))
      p.box(0,-.043,.019,2.417,.01,.006,bronze)
      for(const q of side)for(const x of [.375,1.175])screw(p,x*q,.022,.018,.006,bronze)
    })
    k.box(0,2.337,1.782*s,2.414,.108,.046,{...satin,density:15})
    k.box(0,2.292,1.759*s,2.416,.012,.011,bronze)
    for(const t of side){
      const x=t*.994
      k.box(x,1.144,1.782*s,.439,2.278,.064,{...satin,bevel:.003})
      k.box(x,1.166,1.745*s,.374,2.218,.018,{...walnut,density:17,bevel:.0025})
      for(const u of side)k.box(x+.191*u,1.166,1.739*s,.007,2.215,.011,bronze)
      k.box(x,.089,1.733*s,.391,.168,.013,round(nickel,.003))
      k.box(x,.182,1.733*s,.391,.014,.013,brass)
      k.box(t*.773,1.144,1.771*s,.023,2.278,.079,round(brass,.003))
      k.box(t*.786,1.145,1.8135*s,.034,2.28,.006,gasket)
      k.block(x,1.139,1.78*s,.444,2.288,.092,'cab:jamb')
      // Back of the door pocket seen from the landing. Folded steel
      // cladding keeps the black shaft out of the open threshold.
      k.box(t*.992,1.144,1.945*s,.438,2.278,.014,{...satin,density:12,bevel:.002})
      k.box(t*.773,1.144,1.945*s,.018,2.278,.015,bronze)
      k.group(t*.992,0,1.952*s,s>0?0:Math.PI,p=>{
        p.box(0,.113,.002,.398,.198,.004,round(nickel,.001))
        p.box(0,.217,.003,.394,.009,.006,bronze)
        p.print(0,.115,.00441,.389,.189,strikes,[0,0,s*t<0?Math.PI:0],mark)
        for(const u of side)for(const h of [.036,.194])screw(p,.177*u,h,.004,.0058,brass)
        for(const h of [1.016,1.05])p.box(0,h,.002,.405,.013,.004,brass)
      })
    }
  }
  cabinPlate(k)
}

// The solver excludes moving geometry from static visibility. Supply the
// load-bearing inside faces for bounce and occlusion in the car's rest frame.
// These never enter the mesh pack, the collision set or the saved world.
export function lightWell(q:Kit){
  q.box(0,-.032,0,2.518,.048,3.917,pinned(paint('stone',0xb2a58e)))
  q.box(0,2.416,0,2.518,.031,3.92,pinned(cream))
  for(const s of side){
    q.box(s*1.244,1.201,0,.045,2.411,3.905,pinned(walnut))
    q.box(0,1.149,1.905*s,2.42,2.307,.016,pinned(paint('steel',0xb7a787)))
    q.box(1.205*s,.124,0,.024,.24,3.448,pinned(satin))
    q.box(1.208*s,.887,0,.024,.095,3.448,pinned(satin))
    q.rod(s*1.118,.887,-1.539,s*1.118,.887,1.539,.019,pinned(satin),10)
    q.box(1.21*s,2.231,0,.033,.069,3.457,pinned(satin))
    for(const t of side)q.box(.995*t,1.146,1.777*s,.411,2.284,.052,pinned(walnut))
  }
  q.box(1.21,1.377,-.66,.029,.597,.207,pinned(satin))
  q.box(1.211,1.502,.019,.017,.271,.376,pinned(satin))
}
