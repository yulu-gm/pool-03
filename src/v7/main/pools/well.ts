import { graphic } from '../../../print'
import type { Kit, Surface } from '../../shared/kit'
import { dryBed } from './retired'
import {wellPrints} from './trail'
import { waters,sill25,prismRay,skylightPower,drawArch } from './data'
import { arch, black, coping, dull, glass, guard, lining, notice, orange, overhead,
  paint, paintText, pi, sides, sky, slab, solid, stairs, steel, strip, surface, tile, trim, up, windowBay } from './construction'
import { lifering } from './rescue'
import { corner, depth, edge, copingHeight } from './rim'
import { dryFittings, laneReturn, wellFittings, wellReturn } from './dry-traces'
import { laneReel } from './lane-reel'
import { drawgate } from './drawgate'
import { dampPaper, tread } from './wear'

function courtLight(b:Kit){
  // P−1 has a 5.45 m storey. The light well finishes at 5.03, below the
  // slab over this room. Its lips and two upstands intercept the same sun.
  const l=-1.98,r=7.84,z=1.87,x=(l+r)/2,w=r-l
  for(const s of sides){
    b.box(4.4,4.40,s*(5.76+z)/2,20.24,.2,5.76-z,overhead)
    b.box(x,4.735,s*(z+.117),w,.47,.234,tile)
  }
  for(const [a,c] of [[-5.72,l],[r,14.52]])b.box((a+c)/2,4.635,0,c-a,.67,z*2,overhead)
  b.box(x,5,0,w,.06,z*2,sky)
  // Twelve individual lites. Each bar is flanged below the sealed
  // rebate and spans between curbs, clear of the central post.
  const pitch=w/6
  for(const s of sides){
    b.box(x,4.812,s*(z-.04),w,.145,.08,paint)
    b.box(x,4.611,s*(z-.03),w,.026,.06,dull)
    b.box(x,4.684,s*(z-.009),w,.121,.018,paint)
  }
  for(let i=0;i<=6;i++){
    const u=i===0?l+.049:i===6?r-.049:l+i*pitch
    b.box(u,4.77,0,.098,.224,z*2-.16,paint)
    b.box(u,4.648,0,i===0||i===6?.098:.143,.020,z*2-.038,dull)
    if(!i)continue
    const a=l+(i-1)*pitch+(i===1?.098:.049),c=u-.049
    const mid=(a+c)*.5,span=c-a
    b.box(mid,4.808,0,span,.152,.127,paint)
    for(const s of sides){
      const h=z-.1435,v=s*(.0635+h/2)
      b.box(mid,4.894,v,span-.001,.013,h-.001,glass)
      for(const t of sides){
        b.box(mid+t*(span/2-.009),4.874,v,.018,.026,h,black)
        b.box(mid,4.874,v+t*(h/2-.009),span-.036,.026,.018,black)
      }
    }
  }
  for(const side of sides)b.light({x:x+side*w*.25,y:4.93,z:0,w:w*.5,d:z*2,color:0xd5e8fd,
    circuit:8,fixedSun:true,sun:prismRay,sunPower:skylightPower,power:2.31,id:'02 rooflight'})
}

function waterGate(b:Kit){
  // At full drawdown the blade rises into the wall, revealing 1.855 m
  // at centre. The two pool floors continue through the throat.
  const y=waters.well.bottom
  b.group(-5.72,0,0,-pi/2,k=>{
    for(const s of sides){
      solid(k,s*(5.76+1.455)/2,(4.3+y)/2,0,5.76-1.455,4.3-y,.72,tile,'02-sill')
      for(const side of sides){
        k.box(s*1.568,.531,side*.409,.226,5.272,.098,lining)
        k.box(s*1.568,-.103,side*.461,.23,.106,.018,trim)
        k.box(s*1.568,1.332,side*.466,.23,.086,.011,orange)
      }
    }
    arch(k,2.91,drawArch.spring,drawArch.rise,4.3,.72,tile,'02-throat')
    // Lintel datum and the exposed tops of five safety stripes are still
    // visible when the passage is submerged.
    for(const side of sides){
      k.box(0,1.326,side*.441,3.08,.153,.162,coping)
      for(let j=-2;j<=2;j++)k.box(j*.62,1.326,side*.527,.292,.123,.011,orange)
    }
    drawgate(k)
  })
  paintText(b,-5.357,2.334,.021,1.64,1.20,'02',pi/2)
  notice(b,-5.356,.79,0,1.21,.30,pi/2,'DRAIN GATE','ISOLATE AT 04',true)
  notice(b,-6.082,1.76,0,1.12,.27,-pi/2,'KEEP CLEAR','AUTOMATIC GATE',true)
}

function spoor(b:Kit){
  const y=waters.well.bottom
  // Interrupted, wandering double marks. Their changing load and broken
  // asphalt-coloured shoulders follow the same wheelbase to the sill.
  for(const {x,z,angle,length,seed}of wellPrints)b.group(x,y,z,angle,k=>tread(k,length,seed))
  for(let j=0;j<12;j++)if(j!==10)b.box(-4.02+j*1.08,y+.002,0,.48,.004,.1,{...trim,color:0x6d9290})
  dampPaper(b,7.887,y,.852,.21,0)
  dampPaper(b,8.529,y+2.105*2/13,1.009,-.142,1)
  wellFittings(b)
}

export function well(b:Kit){
  const {l,r,t,b:s,bottom:y}=waters.well
  slab(b,l,r,t,s,y,y-.284,'02-pan',lining)
  slab(b,r,14.52,-5.76,5.76,0,y,'02-landing')
  for(const sign of sides){
    const z=sign*s
    slab(b,l,r,sign<0?-5.76:z,sign<0?z:5.76,0,y,'02-walk')
    b.box((l+r)/2,(y-.197)/2,z-sign*.007,r-l,-y-.197,.014,lining)
    b.box((l+r)/2,-.735,z-sign*.018,r-l,.047,.005,trim)
    const wall=l+.36
    edge(b,(wall+r)/2,z,sign<0?pi:0,r-wall)
    guard(b,l+.784,0,z+sign*.125,r-.427,z+sign*.125,{seat:copingHeight})
    corner(b,r,z,1,sign)
    depth(b,9.082,sign*4.561,sign<0?pi:0,waters.well.level-y)
  }
  for(const sign of sides)edge(b,r,sign*(s+1.425)/2,pi/2,s-1.425,{joint:sign>0?'left':'right'})
  stairs(b,8.06,0,0,y,0,r-8.06,2.85,13,'02-steps')
  waterGate(b)
  courtLight(b)
  wellReturn(b)
  spoor(b)
  surface(b,'well')
  lifering(b,7.43,1.42,-5.659,0)
  notice(b,2.54,1.64,-5.659,.82,.249,0,'01','HIGH BOARD')
  notice(b,14.419,1.65,3.51,.796,.251,-pi/2,'03','MAIN BATH')
  for(const x of [-2.62,4.388,10.854]){
    for(const s of sides)strip(b,x,4.3,s*4.629,pi/2,'02 perimeter',x===4.388?.129:x<0&&s>0?0:s<0&&x<6?.134:.398,s>0&&x===4.388?7:0)
  }
}

function blocks(b:Kit,z:number,n:number){
  b.group(-35.06,0,z,pi/2,f=>{
    solid(f,0,.238,0,.744,.476,.717,tile,'lane-block')
    f.box(0,.489,0,.873,.053,.882,steel)
    f.box(0,.524,0,.84,.02,.842,{mat:'rubber',color:0x6e8680,rough:.93})
    for(let i=-7;i<=7;i++)f.box(0,.535,.051*i,.78,.005,.029,{mat:'rubber',color:0x78938e})
    for(const s of sides){
      f.rod(s*.262,.278,.314,s*.262,.278,.525,.014,dull)
      f.rod(s*.262,.278,.525,s*.262,.022,.525,.014,steel)
      f.rod(s*.262,.032,.525,s*.262,.032,.349,.014,dull)
    }
    f.rod(-.277,.148,.525,.277,.148,.525,.019,steel)
    paintText(f,0,.244,-.362,.258,.252,String(n),pi)
    for(const s of sides)paintText(f,s*.375,.235,0,.241,.228,String(n),s*pi/2)
  })
}

function lanes(b:Kit,y:number){
  const navy:Surface={...trim,color:0x294454,rough:.4,density:8}
  // With the inset touch pads at either end the measured lane is 25 m.
  for(let i=0;i<5;i++){
    const z=2.8+i*2.62
    b.box(-21.8,y+.0016,z,23.44,.0032,.152,navy)
    for(const s of sides){
      const x=-21.8+s*11.79
      b.box(x,y+.0016,z,.14,.0032,1.31,navy)
      const stop=-21.8+s*12.55
      // The first eastern lanes open into the transfer bay. The wall pads
      // therefore only exist where there is a dry platform behind them.
      if(s===1&&z<6.58)continue
      b.box(stop,y/2,z,.1,-y,2.47,{...lining,color:i===2&&s<0?0xc0d6d1:0xb7d7d7})
      b.box(stop-.052*s,y/2,z,.005,-y,.144,navy)
      b.box(stop-.052*s,-.66,z-.355,.004,.158,.564,navy)
      b.box(stop-.052*s,-.66,z+.355,.004,.158,.564,navy)
      for(const q of sides)b.rod(stop-.054*s,-.278,z+q*.92,stop-.058*s,-.278,z+q*.92,.019,dull,7)
    }
    blocks(b,z,i+1)
  }
  laneReel(b)
  const art=graphic('pool:tile:depth',254,56,(c,w,h)=>{
    c.fillStyle='#ddd7c3';c.fillRect(0,0,w,h)
    c.fillStyle='#18373b';c.textAlign='center';c.textBaseline='middle'
    c.font='bold 47px Arial';c.fillText('2.10 m',w/2,h*.53)
  })
  for(const x of [-30.199,-13.627])b.print(x,.005,-4.175,.738,.16,art,up)
}

export function training(b:Kit){
  const y=-2.105
  slab(b,-34.4,-5.72,-3.31,14.2,y,y-.296,'25-pan',lining)
  slab(b,-37.4,-34.4,-3.31,14.2,0,y,'25-start')
  slab(b,-37.4,-5.72,14.2,17.28,0,y,'25-south')
  slab(b,-37.4,-5.72,-5.76,-3.31,0,y,'25-north')
  // Slab colliders leave the upper 224 mm free at a stair landing.
  // Continue the concrete to the underside of the bedding on the flat
  // part only. Otherwise the dry bed can see the shallow column pool
  // through this deck and unnecessarily draw a reflection each frame.
  // The first 371 mm stay clear for the capsule at the last riser.
  b.block(-21.56,-.1165,-4.7205,31.68,.215,2.079,'25-north-core')
  slab(b,-9.2,-5.72,5.58,14.2,0,y,'25-platform')
  stairs(b,-7.37,1.35,-pi/2,y,0,4.23,2.52,13,'25-bay')
  stairs(b,-21.56,.79,pi/2,y,0,4.10,2.36,13,'25-stairs')
  edge(b,-21.8,14.2,0,25.2)
  edge(b,-34.4,5.445,-pi/2,17.51,{joint:'both',blocks:Array.from({length:5},(_,i)=>2.8+i*2.62-5.445)})
  for(const sign of sides)corner(b,-34.4,sign<0?-3.31:14.2,-1,sign)
  corner(b,-9.2,14.2,1,1)
  edge(b,-9.2,9.89,pi/2,8.62,{joint:'left'})
  for(const [a,c] of [[-34.4,-22.857],[-20.263,-6.084]]){
    edge(b,(a+c)/2,-3.31,pi,c-a)
    guard(b,a+.284,0,-3.435,c-.284,-3.435,{seat:copingHeight})
  }
  for(let i=0;i<5;i++)b.box(-29.76+i*4.15,.002,-4.538,.081,.004,1.37,dull)
  lanes(b,y)
  dryBed(b,y)
  // A continuous southern clerestory rakes the empty pool. Broad concrete
  // ribs sit over matching piers, taking the load off the window heads.
  const n=6,p=31.68/n
  solid(b,-21.56,4.142,17.28,31.68,.316,.30,tile,'25-lintel')
  for(let i=0;i<=n;i++){
    const x=-37.4+p*i
    const u=x+(i===0?.151:i===n?-.151:0)
    solid(b,u,1.992,17.28,i===0||i===n?.302:.604,3.984,.3,tile,'25-pier')
    if(i<n){
      const v=x+p/2
      // The two lower borrowed lights are fixed. Leave a tiled transom
      // under the original continuous line of steel-framed clerestories.
      const lower=i===3||i===4,sill=lower?sill25:2.498
      solid(b,v,sill*.5,17.28,p-.604,sill,.30,tile,'25-sill')
      if(lower){
        solid(b,v,2.4445,17.28,p-.604,.107,.30,tile,'25-transom')
        windowBay(b,v,(2.391+sill)/2,17.28,p-.604,2.391-sill,pi,3,'25 borrowed light',1.197,true)
      }
      windowBay(b,v,3.241,17.28,p-.604,1.486,pi,3,'25 clerestory',1.747,true)
      for(const z of [-1.418,7.11,15.631]){
        const standby=i===1&&z<0
        const dark=z>10||i===4&&z>0||i===2&&z<0
        strip(b,v,4.3,z,pi/2,'25 ballast',dark?0:standby?.309:i===5?.72:.243,standby?7:0)
      }
    }
    if(i&&i<n)b.box(x,4.112,5.76,.44,.376,22.79,overhead)
  }
  paintText(b,-37.247,2.043,6.45,2.77,1.07,'25 M',pi/2)
  notice(b,-18.63,1.477,-5.659,1.043,.316,0,'SHALLOW HALL','POOL 08')
  lifering(b,-31.2,1.414,-5.659,0)
  dryFittings(b)
  laneReturn(b)
}
