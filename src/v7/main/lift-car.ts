import type {Kit,Surface} from '../shared/kit'
import {CylinderGeometry} from 'three'
import {graphic,line} from '../../print'
import {trolleyGauge} from './continuity'
import {out,up,paint,small,round,screw,side,tube,rng,turned} from './craft/shop'
import {brass,bronze,nickel,gasket,cabSide,cabinPlate} from './lift-panel'
import {cassettes,grille} from './lift-lamps'

const bay=.692
const walnut=paint('wood',0x402e24,.338)
const backs=small(paint('enamel',0x382d27,.7))
const satin=paint('steel',0xa5a499,.39)
const cream=paint('enamel',0xe5dece,.39)
const verd=paint('stone',0x26332f,.256)
const stone=paint('stone',0x857e70,.224)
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
const filing=graphic('H:runner',527,50,(g,w,h)=>{
  const r=rng(5953)
  for(let i=0;i<342;i++){
    const x=r()*w,y=r()*h
    line(g,i%7?'#3b2a1f6d':'#efe2cea8',.29+r()*.92,x,y,x+1+r()**4*19,y+.15+r()**4*4.8)
  }
})

// Short scrapes in the folded stainless kick plates. Contact is heaviest
// on the meeting leaves, where the trolley stands before the doors part.
const buffer=(first:boolean,t:number)=>graphic('H:toe:'+first+':'+t,201,93,(g,w,h)=>{
  const r=rng((first?1224:2657)+17*t)
  for(let i=0;i<(first?50:27);i++){
    const x=r()*w,y=h*(.84-.66*r()**2),dx=.47+14*r()**3,dy=(r()-.63)*dx*.53
    line(g,'#d1c0a78e',.39+.52*r(),x,y,x+dx,y+dy)
    if(i%3)line(g,'#f1e6d5ab',.49,x,y+.67,x+dx,y+dy+.67)
  }
})
export function kick(k:Kit,x:number,z:number,s:number,t:number,first:boolean){
  k.group(x,.117,z-.028*s,s>0?Math.PI:0,p=>{
    // Alpha-tested nicks share the opaque door draw. A separate sheet
    // of glazing here would add a transparent batch to every carrier.
    p.print(0,0,.00048,.364,.18,buffer(first,t),s<0?[0,0,Math.PI]:0,nickel)
    // Countersink the heads. A proud slotted screw would graze the
    // compressible pocket seal 2.5 mm beyond this sliding face.
    for(const u of side)for(const v of side)screw(p,u*.166,v*.072,-.00135,.0046,nickel)
  })
}

// Each stone is sawn separately. The lightly clouded veins terminate at
// the grout; a few trapped grains and heel turns follow the aisle instead.
const mineral=graphic('H:marfil',296,444,(g,w,h)=>{
  const r=rng(259110),span=w/4
  for(let j=0;j<6;j++)for(let i=0;i<4;i++){
    g.save()
    g.translate(i*span,j*span)
    g.beginPath();g.rect(0,0,span,span);g.clip()
    const turn=r()>.5?1:-1,tilt=(.19+r()*.88)*turn
    const veins=1+Math.floor(5*r()**1.5)
    const sheet=r()
    for(let k=0;k<veins;k++){
      let x=r()*span*1.92-.46*span
      const points:number[]=[]
      const bow=(r()-.5)*3.7,origin=1.18*r()
      for(let y=0;y<=span+2;y+=2){
        points.push(x+bow*Math.sin(.19*y+origin),y)
        x+=tilt*2+(r()-.5)*3.11
      }
      g.globalAlpha=.31+sheet*.64
      line(g,'#866c5510',3.54+r()*6.2,...points)
      line(g,k%2?'#7155431a':'#a29d901c',1.1+r()*.72,...points)
      line(g,k===2?'#66483724':'#e6dfd825',.34+r()*.52,...points)
    }
    g.globalAlpha=1
    for(let k=0;k<129;k++){
      g.fillStyle=k%3?'#79563e1b':'#3c362c49'
      g.fillRect(r()*span,r()*span,.26+r()**2*.8,.21+r()*.42)
    }
    g.restore()
  }
  for(let i=0;i<51;i++){
    const x=w*(.5+.53*(r()-.5)),y=h*(i%2?r()**3:1.-r()**3)
    const a=6.28*r(),arc=.49+r()*.84,rad=4+r()*17
    for(let j=0;j<3;j++){
      g.beginPath()
      g.arc(x,y,rad+r()*1.9,a+r()*.204,a+arc)
      g.lineWidth=.26+r()*.73;g.strokeStyle='#48392829';g.stroke()
    }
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
  // Curved receivers read the atlas at vertices. Divide this 3 m tube
  // along its length so the lamps do not interpolate between two dark ends.
  const pipe=new CylinderGeometry(.025,.025,3.032,24,18,true)
  k.mesh(pipe,0,level,.0955,{...brass,rough:.216,density:18},[0,0,Math.PI/2])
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
    const timber={...walnut,color:[0x463328,0x402e24,0x412b21,0x473128,0x412d21][2+i*s],density:41,bevel:.0024}
    k.box(x,.515,-.011,.683,.698,.022,timber)
    k.box(x,1.568,-.011,.683,1.302,.022,timber)
    if(i!==2)k.box(x+bay/2,1.201,-.008,.004,2.03,.022,bronze)
  }
  for(const t of side)k.box(1.733*t,1.18,.001,.014,2.36,.016,bronze)
  k.box(0,.081,.003,3.452,.162,.023,{...satin,density:18,bevel:.002})
  k.box(0,.01125,.016,3.447,.0215,.005,gasket)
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
  k.box(0,2.232,.002,3.446,.066,.028,round(nickel,.003))
  k.box(0,2.302,.003,3.452,.054,.044,backs)
  k.box(0,2.296,.025,3.448,.043,.017,brass)
  k.box(0,2.36,.006,3.46,.062,.038,cream)
}

function floor(k:Kit){
  k.box(0,-.101,0,2.66,.166,3.91,satin)
  // A four by six field cut to the fixed green border. The narrow
  // joints expose backing, never an additional world-space tile grid.
  const stepX=2.110/4,stepZ=3.163/6
  k.box(0,-.009,0,2.431,.018,3.47,{...stone,color:0x605c52,density:15})
  const slab=[0x7e796c,0x85806f,0x848075,0x797466,0x888272]
  const r=rng(2809)
  for(let i=0;i<4;i++)for(let j=0;j<6;j++){
    const flag={...stone,color:slab[Math.floor(r()*slab.length)],rough:.169+.079*r(),density:29,bevel:.0014}
    k.box((i-1.5)*stepX,-.004,(j-2.5)*stepZ,stepX-.0019,.0102,stepZ-.0019,flag)
  }
  k.print(0,.0015,0,2.11,3.163,mineral,up,{...trace,color:0xb9b7af})
  for(const s of side){
    k.box(1.102*s,.00057,0,.081,.0012,3.338,verd)
    k.box(0,.00057,1.6285*s,2.123,.0012,.081,verd)
    for(const t of side){
      const z=1.6285+t*.044
      k.box(s*(1.102+t*.044),.00064,0,.006,.00135,2*z+.006,brass)
      k.box(0,.00064,z*s,2.198+t*.088,.00135,.006,brass)
    }
    k.print(s*trolleyGauge/2,.0023,0,.077,3.441,tire(s),up,trace)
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
    grille(k,1.159*s)
    k.box(1.101*s,2.37,0,.166,.045,3.49,cream)
    k.box(1.011*s,2.365,0,.014,.055,3.492,bronze)
  }
  cassettes(k)
}

// Replaceable guide shoes engage the slots 7 mm below the walking face.
// Both stay over the same channel for the entire stroke of each leaf.
export function guides(k:Kit,x:number,z:number){
  for(const s of side)k.box(x+.119*s,.0025,z,.036,.011,.012,gasket)
}

export function sill(k:Kit,tracks:number[],lo:number,hi:number,w:number){
  const middle=(lo+hi)/2
  k.box(0,-.010,middle,w,.008,hi-lo,backs)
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
      k.box(x+.005*t,1.144,1.782*s,.429,2.278,.064,{...satin,bevel:.003})
      k.box(x,1.166,1.745*s,.374,2.218,.018,{...walnut,density:17,bevel:.0025})
      for(const u of side)k.box(x+.191*u,1.166,1.739*s,.007,2.215,.011,bronze)
      k.box(x,.089,1.733*s,.391,.168,.013,round(nickel,.003))
      k.box(x,.182,1.733*s,.391,.014,.013,brass)
      k.box(t*.773,1.144,1.771*s,.023,2.278,.079,round(brass,.003))
      k.box(t*.786,1.1455,1.8135*s,.034,2.279,.006,gasket)
      k.block(x,1.139,1.78*s,.444,2.288,.092,'cab:jamb')
      // Back of the door pocket seen from the landing. Folded steel
      // cladding keeps the black shaft out of the open threshold.
      k.box(t*.9965,1.144,1.945*s,.429,2.278,.014,{...satin,density:12,bevel:.002})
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
  q.box(0,-.032,0,2.518,.048,3.917,pinned(stone))
  q.box(0,2.416,0,2.518,.031,3.92,pinned(cream))
  for(const s of side){
    q.box(s*1.244,1.201,0,.045,2.411,3.905,pinned(walnut))
    q.box(0,1.149,1.905*s,2.42,2.307,.016,pinned(paint('steel',0xb7a787)))
    q.box(1.205*s,.124,0,.024,.24,3.448,pinned(satin))
    q.box(1.208*s,.887,0,.024,.095,3.448,pinned(satin))
    q.rod(s*1.118,.887,-1.539,s*1.118,.887,1.539,.022,pinned(brass),16)
    for(const t of side)for(const z of [.49,1.57])
      q.rod(s*1.189,.887,t*z,s*1.132,.887,t*z,.017,pinned(bronze),12)
    q.box(s*.66,2.353,0,.524,.043,2.89,pinned(satin))
    for(const t of side)q.box(s*.66+t*.253,2.327,0,.025,.016,2.868,pinned(satin))
    q.box(0,2.35,s*1.159,.461,.012,.195,pinned(gasket))
    q.box(1.21*s,2.231,0,.033,.069,3.457,pinned(satin))
    for(const t of side)q.box(.995*t,1.146,1.777*s,.411,2.284,.052,pinned(walnut))
  }
  q.box(1.21,1.377,-.66,.029,.597,.207,pinned(satin))
  q.box(1.211,1.502,.019,.017,.271,.376,pinned(satin))
  for(const y of [1.407,1.233])
    q.rod(1.189,y,-.683,1.172,y,-.683,.036,pinned(bronze),16)
  q.box(1.189,1.501,-.66,.0024,.042,.137,pinned(bronze))
}
