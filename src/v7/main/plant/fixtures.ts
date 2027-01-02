import type { Kit, Surface, XYZ } from '../../shared/kit'
import {trolleyGauge} from '../continuity'
import { graphic, fill, line, type, border, stain } from '../../../print'
import { api as a, side, pi, small, paint, round, rng, screw } from '../craft/shop'
import {whip} from './systems'
import {pits,trapped} from './sump-floor'
import {tide} from './wear'
export {stainAt,seep} from './wear'

export const charcoal = small(paint('rubber',0x242520))
export const zinc = small(paint('steel',0xbab9ad,.39))
export const undercoat = paint('paint',0x5a665e,.58)
export const chalk = small(paint('paint',0xd4ceb3,.67))
export const taxi = small(paint('paint',0xdda737,.55))
export const lamp = (circuit:number, color:number, emit:number):Surface =>
  ({mat:'lamp',color,emit,circuit,shadow:false,density:0})
export const dot = (color:number,emit:number,circuit=9):Surface =>
  ({mat:'led',color,emit,circuit,shadow:false,density:0})
const porcelain=small(a.abs), iron=small(a.iron)

// A vapour-tight, two-lamp strip light. Suspension drops end on either
// ceiling inserts or the underside of a crossing structural rib.
export function strip(b:Kit,x:number,z:number,alongWall=false,watts=1,color=0xe4fae0,y=2.848,ceiling=3.4,optics:{diffuse?:boolean;sideGlass?:boolean}={}){
  b.group(x,y,z,alongWall?pi/2:0,k=>{
    whip(k,ceiling-y)
    // A spent tube still sits between both porcelain caps. The
    // surviving one also moves the luminous aperture off centre.
    const split=watts<.318,working=x<0?1:-1
    const rod=ceiling-y-.114
    const edge=optics.sideGlass?.131*watts:0
    const main=watts-2*edge
    for(const s of side){
      k.box(s*.46,ceiling-y-.013,0,.105,.026,.102,iron)
      k.cyl(s*.46,.098+rod*.5,0,.009,rod,zinc,6)
      k.box(s*.46,.088,0,.058,.031,.067,zinc)
      k.box(s*.628,.041,0,.049,.115,.173,porcelain)
      k.box(s*.561,.032,0,.017,.108,.201,zinc)
      const intact=!split||s===working
      k.cyl(0,0,s*.042,.021,1.208,lamp(0,intact?color:0xa59d86,intact?main*(split?10.2:5.65):0),10,[0,0,pi/2])
    }
    k.box(0,.069,0,1.242,.058,.183,a.sage)
    k.box(0,.031,0,1.212,.016,.177,porcelain)
    k.box(0,.002,0,1.21,.074,.166,small(a.glass))
    // A clear channel diffuser ends on each side of these deeper opal
    // replacement covers. The two return faces share the tube flux with
    // the underside, including its colour and circuit. Leave the original
    // pressed-metal sides on the remaining luminaires.
    if(edge>0)for(const s of side){
      k.box(0,-.007,s*.0815,1.104,.052,.002,lamp(0,color,edge*10.2))
      k.light({x:0,y:-.007,z:s*.083,normal:[0,0,s],w:1.104,d:.052,power:edge,
        color,circuit:0,id:'opal-strip-side'})
    }
    k.light({x:0,y:-.042,z:split?working*.042:0,w:1.208,d:split?.063:.153,power:main,
      color,distribution:optics.diffuse?undefined:'strip',circuit:0,id:split?'single-tube':'twin-tube'})
  })
}

// A second branch supplies smaller caged tungsten bulkheads. These are
// physically separate luminaires, including during a recording circuit fault.
export function bulkhead(b:Kit,x:number,y:number,z:number,yaw:number,power=.33,output=4.2){
  b.group(x,y,z,yaw,k=>{
    k.box(0,0,.029,.379,.196,.058,round(a.iron,.015))
    k.box(0,0,.078,.31,.145,.054,lamp(7,0xffc67c,output))
    for(const s of side){
      k.box(0,s*.082,.092,.354,.015,.078,iron)
      k.box(s*.168,0,.092,.026,.16,.078,iron)
      screw(k,s*.167,0,.131,.006)
    }
    // The opal glass is inside the safety cage. Its shadow is
    // resolved by the same rays that intersect the exposed support.
    const cage={...iron,shadow:true}
    for(let i=-2;i<=2;i++)k.box(i*.061,0,.118,.006,.17,.006,cage)
    k.box(0,0,.124,.337,.007,.006,cage)
  })
  b.light({x:x+.106*Math.sin(yaw),y,z:z+.106*Math.cos(yaw),normal:[Math.sin(yaw),0,Math.cos(yaw)],w:.31,d:.145,color:0xffc67c,power:power*1.1,circuit:7,id:'opal'})
}

export function plate(b:Kit,x:number,y:number,z:number,yaw:number,w:number,h:number,
  title:string,caption='',prefix='',amber=false,reserve=false){
  const art=graphic(['B1',title,caption,prefix,+amber].join('/'),Math.min(464,Math.round(w*240)),Math.min(180,Math.round(h*245)),(g,w,h)=>{
    const ink=amber?'#292824':'#e5e1cc',bg=amber?'#ebbc47':'#243837'
    fill(g,bg,0,0,w,h)
    border(g,ink,4,4,w-8,h-8,1.4)
    const left=prefix?Math.min(w*.30,h*1.13):0
    if(prefix){
      line(g,ink,1.4,left,7,left,h-7)
      type(g,prefix,left/2+1,h*.5,h*.65,ink,left-16)
    }
    type(g,title,(w+left)*.5,h*(caption?.367:.5),h*(caption?.426:.559),ink,w-left-21)
    if(caption)type(g,caption,(w+left)*.5,h*.72,h*.191,ink,w-left-24,'bold monospace')
    stain(g,w,h,.123)
  })
  b.group(x,y,z,yaw,k=>{
    k.box(0,0,.016,w+.021,h+.021,.032,a.rim)
    k.print(0,0,.033,w,h,art,0,reserve?dot(0xffffff,.38,7):undefined)
    for(const s of side)screw(k,s*(w*.5-.016),0,.033,.007)
  })
}

const flake=(g:CanvasRenderingContext2D,w:number,h:number,count:number,seed:number)=>{
  const pick=rng(seed)
  g.save()
  g.globalCompositeOperation='destination-out'
  for(let i=0;i<count;i++){
    const x=pick()*w,z=pick()*h,d=pick()**4
    line(g,'black',.25+d*2.1,x,z,x+pick()*d*14,z+(pick()-.55)*8)
  }
  g.restore()
}
export const hazard = graphic('B1:chevrons',244,118,(g,w,h)=>{
  fill(g,'#292822',0,0,w,h)
  for(let j=-1;j<3;j++)line(g,'#d9a334',43,j*w*.5-h*.5,-1,j*w*.5+h*.5,h+1)
  stain(g,w,h,.18);flake(g,w,h,330,88)
})
export const stencilled=(s:string,px=132)=>graphic('B1:paint:'+s+px,px,108,(g,w,h)=>{
  type(g,s,w*.5,h*.5,h,'#e8e1c9',w-6)
  flake(g,w,h,218,px+s.length*99)
})

const tyre = graphic('B1:worn-trolley',66,384,(g,w,h)=>{
  const rand=rng(304)
  for(let i=0;i<34;i++){
    const x=i*1.77
    line(g,i%7<3?'#5d5850':'#443f3a',.6+rand()*2,x,0,x+2,120,x+1,271,x+2,h)
  }
  flake(g,w,h,1308,71)
})
// The tunnel is swept more often than the parking bays. A tyre has four
// narrow contact patches with missing rubber along each worn shoulder.
const swept=Array.from({length:4},(_,i)=>graphic('J:tyre:'+i,48,366,(g,w,h)=>{
  const r=rng(2129+i*793)
  g.save()
  for(let j=0;j<4;j++){
    const x=8+10.4*j
    for(let a=0;a<38;a++){
      const y=(h+60)*r()-45,u=x+(r()-.5)*7,v=10+r()*67
      g.globalAlpha=(.055+.127*r())*(j===1||j===2?1:.66)
      line(g,'#423423',.58+2.1*r(),u,y,u+.43,y+v*.44,u-.61,y+v)
    }
  }
  g.globalCompositeOperation='destination-out'
  for(let j=0;j<7;j++){
    const y=r()*h
    g.globalAlpha=r()*.58
    line(g,'#000',2+r()*16,-2,y,w+2,y+1.5)
  }
  g.restore()
  flake(g,w,h,418,912+i)
}))
// A short straight segment joins mitred neighbours. The printed width
// matches the trolley's worn 62 mm rubber tyres.
export function tracks(b:Kit,path:[number,number][],gauge=trolleyGauge,width=.074,cleaned=false){
  for(const s of side){
    const pts=path.map(([x,z],i)=>{
      const [ax,az]=path[Math.max(0,i-1)],[bx,bz]=path[Math.min(i+1,path.length-1)]
      const n=(dx:number,dz:number)=>dx/(Math.hypot(dx,dz)||1)
      const u=n(x-ax,z-az),v=n(z-az,x-ax),a=n(bx-x,bz-z),c=n(bz-z,bx-x)
      // Intersection of the two offset lines. A straight joint needs
      // half the offset sum, while a right angle keeps both components.
      const distance=s*gauge*.5/(1+u*a+v*c)
      if(!Number.isFinite(distance))throw Error('Trolley path doubles back')
      return [x-distance*(v+c),z+distance*(u+a)]
    })
    for(let i=1;i<pts.length;i++){
      const [x,z]=pts[i-1],[u,t]=pts[i]
      b.print((x+u)*.5,.004,(z+t)*.5,width,Math.hypot(u-x,t-z)-.003,
        cleaned?swept[(i*3+s+1)%4]:tyre,[-pi/2,0,Math.atan2(u-x,t-z)] as XYZ,
        cleaned?{mat:'trace',color:0xffffff,rough:.8}:undefined)
    }
  }
}
export function slabDrain(b:Kit,room:keyof typeof pits,index:number){
  const [x,z,yaw]=pits[room][index]
  drain(b,x,z,yaw,true,room!=='pipe')
}
export function drain(b:Kit,x:number,z:number,yaw=0,deep=false,wheels=false){
  tide(b,x,z,yaw,deep)
  if(deep){b.group(x,0,z,yaw,k=>trapped(k,z>0,wheels));return}
  b.group(x,0,z,yaw,k=>{
    k.box(0,.003,0,.79,.006,.284,charcoal)
    for(const s of side){
      k.box(0,.007,s*.134,.79,.006,.015,iron)
      k.box(s*.386,.007,0,.018,.006,.256,iron)
    }
    // Oxidation collects along the seat at one damp end, not evenly
    // on every third rib. The tread faces are polished by wheels.
    const corrosion=small(paint('rust',0x704734,.74))
    for(let i=-11;i<=11;i++){
      k.box(i*.033,.0067,0,.015,.005,.256,iron)
      if(i===-11||i===-9||i===-8||i===2||i===9){
        const reach=.021+.027*Math.abs(Math.sin(i*2.78)),s=i<0?-1:1
        k.box(i*.033,.0092,s*(.127-.5*reach),.014,.0011,reach,corrosion)
      }
    }
    k.box(0,.007,0,.767,.006,.013,iron)
    for(const x of [-.367,.367])for(const z of [-.112,.112])k.cyl(x,.008,z,.011,.005,zinc,6)
  })
}
