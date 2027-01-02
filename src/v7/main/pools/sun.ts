import { graphic } from '../../../print'
import { rng } from '../craft/shop'
import { strainers03 } from './floor03'
import { lifering } from './rescue'
import { corner, depth, edge } from './rim'
import type { Kit } from '../../shared/kit'
import { waters,sill03 } from './data'
import { arch, black, deck, dull, lining, notice, overhead, paint,
  paintText, pi, sides, slab, solid, stairs, strip, surface, tile, trim, windowBay } from './construction'

// A pair of slow weeps has discoloured the first few courses below the
// drip. The ceramic joints still show through the thin film of salts.
function weep(b:Kit,x:number,h:number,key:number){
  const art=graphic('pool:weep:'+key,103,226,(g,w,v)=>{
    const r=rng(3422+key)
    for(let i=0;i<34;i++){
      const u=w*(.5+.55*(r()-.5)),d=8+(v-12)*r()**2
      const flow=g.createLinearGradient(u,0,u,d)
      flow.addColorStop(0,'rgba(115,103,64,.21)')
      flow.addColorStop(.48,'rgba(138,127,98,.12)')
      flow.addColorStop(1,'rgba(150,139,108,0)')
      g.fillStyle=flow;g.fillRect(u,0,2+7*r()**3,d)
      for(let j=0;j<d;j++)if(r()<.36){
        g.fillStyle=r()>.32?'rgba(204,190,163,.36)':'rgba(130,102,65,.39)'
        g.fillRect(u+2*Math.sin(j*.063)+4*r()**3,j,r()*2+.7,1.2)
      }
    }
  })
  b.print(x,sill03-h/2,17.128,.242,h,art,pi,{mat:'trace',color:0xf4f4ea,rough:.75})
}

function south(b:Kit){
  // One bay is solid for the ring. All sky rays pass the actual glazing.
  const x0=17.77,x1=34.15,w=x1-x0,n=3,m=.38,span=(w-(n-1)*m)/n
  const panes=3,sill=sill03,head=4.02
  for(const [l,r] of [[14.52,x0],[x1,37.4]])solid(b,(r+l)/2,2.15,17.28,r-l,4.3,.3,tile,'sun-return')
  solid(b,25.96,sill/2,17.28,w,sill,.3,tile,'sun-sill')
  solid(b,25.96,(4.3+head)/2,17.28,w,4.3-head,.3,tile,'sun-head')
  for(let i=0;i<n;i++){
    const u=x0+i*(span+m)
    if(i)solid(b,u-m/2,(head+sill)/2,17.28,m,head-sill,.3,tile,'sun-pier')
    windowBay(b,u+span/2,(head+sill)/2,17.28,span,head-sill,pi,panes,'03 / '+i,3.92,true,waters.sun)
  }
  const drain=(span/panes-.064)*.342
  weep(b,x0+span/2-drain,.291,0)
  weep(b,25.96+drain,.535,1)
  lifering(b,35.44,1.44,17.129,pi)
  notice(b,35.44,2.133,17.129,1.01,.194,pi,'LIFE RING','',true)
}

export function daylightHall(b:Kit){
  const {l,r,t,b:s,bottom}=waters.sun
  const paving={...deck,faceDensity:{3:1}}
  slab(b,l,r,t,s,bottom,bottom-.24,'03-pan',{...lining,faceDensity:{3:1}})
  slab(b,14.52,37.4,-2.88,t,0,bottom,'03-north',paving)
  slab(b,14.52,37.4,s,17.28,0,bottom,'03-south',paving)
  slab(b,14.52,l,t,s,0,bottom,'03-west',paving)
  slab(b,r,37.4,t,s,0,bottom,'03-east',paving)
  surface(b,'sun')
  stairs(b,18.4,2.78,pi/2,bottom,0,3.3,2.016,10,'03-steps')
  // Side lining is recessed below the scum band, separate from wet-deck tile.
  for(const a of sides){
    const x=a<0?l:r,z=a<0?t:s
    b.box(x-.006*a,(bottom-.197)/2,7.2,.012,-bottom-.197,s-t-.022,lining)
    b.box(25.96,(bottom-.197)/2,z-.006*a,r-l,-bottom-.197,.012,lining)
    edge(b,x,7.2,a*pi/2,s-t,a>0?{grip:0,lip:true,joint:'both'}:{joint:'both'})
    if(a<0){
      const u=(19.408+r)/2
      edge(b,u,z,pi,r-19.408,{grip:u-31.78})
      edge(b,(l+17.392)/2,z,pi,17.392-l,{closed:true})
    }else edge(b,25.96,z,0,r-l,{grip:28.86-25.96})
    for(const side of sides)corner(b,x,side<0?t:s,a,side)
  }
  // The ceramic safety inlays read the same datum as the wall plate.
  const deep=waters.sun.level-bottom
  depth(b,35.412,8.337,pi/2,deep)
  depth(b,30.783,-1.32,pi,deep)
  depth(b,27.618,15.619,0,deep)
  strainers03(b)
  notice(b,30.2,1.58,-2.729,1.29,.36,0,'1.45 m  •  CONSTANT DEPTH','NO DIVING',true)
  lifering(b,21.1,1.41,-2.729,0)
  south(b)
  // V7H's four side piers carry the true brick arches. Narrower end bays
  // die into the perimeter returns, leaving both dry side aisles connected.
  const pitch=.59*7.72
  for(const a of sides){
    const x=25.96+a*10.07,z0=7.2-1.5*pitch
    // The low south light reaches the inside of the west arcade.
    // Align its long piers with the horizontal lightmap axis to avoid
    // leaving hundreds of empty rows in the reflected sun band. Local
    // XYZ map to YZX in the hall. Keep the collision box axis-aligned.
    const haunch=a<0?{...tile,faceDensity:{5:48}}:tile
    function pier(z:number,d:number,id:string){
      if(a>0)return solid(b,x,2.15,z,.79,4.3,d,tile,id)
      b.box(x,2.15,z,4.3,d,.79,{...tile,faceDensity:{4:48,2:34}},[pi/2,pi/2,0])
      b.block(x,2.15,z,.79,4.3,d,id)
    }
    for(let i=0;i<4;i++){
      const z=z0+i*pitch
      pier(z,.76,'03-arcade')
      b.box(x,.062,z,.812,.124,.782,trim)
      if(i<3)b.group(x,0,z+pitch/2,-pi/2,k=>arch(k,pitch-.76,1.854,1.884,4.3,.79,haunch,'03-haunch'))
    }
    for(const end of sides){
      const wall=end<0?-2.73:17.13,down=.213
      const z1=wall-end*down,z2=7.2+end*(1.5*pitch+.38),w=Math.abs(z2-z1)
      // A bonded pilaster turns the last bay into the wall. Both dry
      // perimeter paths retain the same clear width as at the full piers.
      pier(wall-end*down/2,down,'03-respond')
      b.box(x,.062,wall-end*(down+.011)/2,.812,.124,down+.011,trim)
      b.group(x,0,(z1+z2)/2,-pi/2,k=>arch(k,w,1.854,w/2,4.3,.79,haunch,'03-haunch'))
    }
  }
  for(let i=0;i<4;i++){
    const z=7.2+(i-1.5)*pitch
    b.box(25.96,4.177,z,19.35,.246,.281,overhead)
    for(const x of [17.362,34.558])strip(b,x,4.054,z,pi/2,'03 soffit',i===1?.59:0,i===1?7:0)
  }
  // Inset louvres sit between two beams, away from the window heads.
  for(const x of [20.2,31.72]){
    b.box(x,4.278,7.2,.68,.044,1.78,paint)
    b.box(x,4.249,7.2,.618,.014,1.68,black)
    for(let j=0;j<8;j++)b.box(x-.266+j*.076,4.233,7.2,.031,.031,1.68,dull)
  }
  paintText(b,14.623,2.04,7.204,1.93,1.53,'03',pi/2)
  notice(b,21.1,2.069,-2.728,.995,.199,0,'LIFE RING','',true)
  notice(b,37.248,1.6,5.39,.755,.276,-pi/2,'STAIR A','OFFICES')
}
