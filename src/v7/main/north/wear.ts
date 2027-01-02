import type { Kit,Surface } from '../../shared/kit'
import { graphic, circle, line } from '../../../print'
import { api as a, pi, up, rng } from '../craft/shop'

const ink:Surface={mat:'trace',color:0xffffff,rough:.76}
// The exposed rim oxidises fastest next to a screw or a low corner. Only
// the missing paint gets a metallic lip. Most of the enamel is left intact.
function wornEdge(seed:number){
  return graphic('N-wear-'+seed,317,67,(g,w,h)=>{
    const r=rng(seed*314+233)
    for(let j=0;j<5;j++){
      const x=j===0?11:j===1?w-9:r()*w
      for(let i=0;i<57;i++){
        const v=4+(i<7?1:.55)*29*r()**3, u=x+(.5-r())*v*4
        circle(g,'#84675164',u,h-v,r()*7+2)
        if(r()>.36){
          const red=r()>.37?'#945435':'#72442e'
          circle(g,red,u,h-v,v*.43)
          circle(g,r()>.54?'#523d32':'#a5664a',u+.73,h-v*.88,v*.28)
        }
        if(i%4===0)line(g,'#473630b0',.7,u,h-v,u+1.4,h-r()*v*.4)
      }
    }
    for(let i=0;i<54;i++){
      const x=r()*w,y=h-.5-r()*10
      line(g,r()>.62?'#bca897':'#3c372f',.82+r(),x,y,x+9*r(),y-2*r())
    }
  })
}
export function oxide(k:Kit,x:number,y:number,z:number,w:number,h:number,seed:number){
  k.print(x,y+h/2,z,w,h,wornEdge(seed%4),0,ink)
}
const wipe=graphic('N-dry-wipe',243,107,(g,w,h)=>{
  const r=rng(7543)
  for(let i=0;i<45;i++){
    const x=r()*w,y=r()*h,l=3+r()*46
    line(g,i%3?'#62564480':'#b9ab8e94',r()+.66,x,y,x+l,y+3+r()*5)
  }
  for(let i=0;i<6;i++){
    const u=r()*w,v=r()*h
    for(let j=0;j<67;j++)circle(g,'#6552456d',u+28*(r()-.5),v+18*(r()-.5),r()*2.3)
  }
})
export function rub(k:Kit,x:number,y:number,z:number,w:number,h:number,flat=false){
  k.print(x,y,z,w,h,wipe,flat?up:0,ink)
}

// A cart left standing over a wet patch picks up more water on one side.
// Each tyre leaves a partial ring, a faint skid and gaps in the deposit.
const halfMark=graphic('N-tyre-swivel',185,189,(g,w,h)=>{
  const r=rng(91)
  for(let i=0;i<120;i++){
    const t=.34+pi*1.17*r()
    g.beginPath()
    g.arc(w*.5,h*.5,59+r()**.49*13,t,t+.51*r())
    g.strokeStyle=i%3?'#3b392742':'#544b39ad'
    g.lineWidth=.62+1.44*r();g.stroke()
  }
  for(let i=0;i<47;i++)circle(g,'#392e2294',r()*w,r()*h,1.9*r())
})
export function swivel(k:Kit,x:number,z:number,size:number,rotation=0){
  k.group(x,.0011,z,rotation,b=>b.print(0,0,0,size,size,halfMark,up,ink))
}

// Shrinking water beads leave a scalloped concentration ring with two
// dry islands. Contact drips are derived from the source of each stain.
export function tide(seed:number,cloth=false){
  return graphic('N-transfer-'+seed+'-'+cloth,211,143,(g,w,h)=>{
    const r=rng(seed*4831+215)
    g.beginPath()
    for(let i=0;i<156;i++){
      const t=i*pi/78,q=.373+.031*Math.sin(t*4.2)+r()*.022
      g.lineTo((.5+Math.cos(t)*q)*w,(.5+Math.sin(t)*q)*h)
    }
    g.closePath()
    const tint=g.createRadialGradient(w/2,h/2,5,w/2,h/2,w*.398)
    tint.addColorStop(0,cloth?'#6655324a':'#37463445')
    tint.addColorStop(.81,cloth?'#86715796':'#5d5d458b')
    tint.addColorStop(1,cloth?'#664734ce':'#584c35af')
    g.fillStyle=tint;g.fill()
    g.lineWidth=1.32;g.strokeStyle=cloth?'#614832b6':'#5e553fd0';g.stroke()
    for(let i=0;i<34;i++){
      const x=6+r()*(w-12),y=9+r()*(h-18)
      circle(g,'#524c35a6',x,y,.64+5*r()**3)
      if(i%7===1)circle(g,'#d9d4b19b',x+1,y+1,1.13)
    }
  })
}
export function waterRing(k:Kit,x:number,y:number,z:number,w:number,seed=0){
  k.print(x,y,z,w,w*.676,tide(seed),up,{...ink,rough:.23})
}

// A duplex receptacle fits an ordinary metal junction box. The appliance
// lead is supplied by its owner, at local (0, -.023, .061).
export function socket(k:Kit,used=true){
  k.box(0,0,.006,.088,.139,.012,a.iron)
  k.box(0,0,.014,.079,.13,.007,a.key)
  for(const s of [-1,1]){
    k.box(0,s*.023,.019,.037,.036,.005,a.abs)
    if(used&&s<0){
      k.box(0,-.023,.037,.035,.032,.031,a.blacktop)
      k.cyl(0,-.023,.055,.009,.019,a.ink,9,[pi/2,0,0])
    }else{
      for(const j of [-1,1])k.box(j*.007,.006+s*.023,.022,.0024,.009,.002,a.ink)
      k.cyl(0,-.007+s*.023,.022,.003,.001,a.ink,7,[pi/2,0,0])
    }
  }
  k.cyl(0,0,.018,.0026,.0015,a.steel,7,[pi/2,0,0])
}
