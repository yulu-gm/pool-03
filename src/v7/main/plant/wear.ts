// Deposits and wear are translucent receivers. They borrow the wall / slab
// beneath them and cast no permanent silhouette in either power state.
import type {Kit} from '../../shared/kit'
import {perforated} from './sump-floor'
import {graphic,fill,line,circle} from '../../../print'
import {pi,rng,paint,up} from '../craft/shop'

type Brush=CanvasRenderingContext2D
type Seed=()=>number
export const dust=paint('trace',0xffffff,.96)
const moist=paint('trace',0xffffff,.27)

// A capillary front has a comparatively sharp drying rim. Smaller lobes
// merge with the original deposit, giving wicking across porous concrete.
function pool(g:Brush,r:Seed,x:number,y:number,w:number,h:number,col:string,a:number){
  const phase=r()*pi
  g.save();g.translate(x,y)
  g.beginPath()
  for(let i=0;i<96;i++){
    const t=i*pi/48
    const d=.79+.095*Math.cos(t*3+phase)+.073*Math.sin(t*7+phase*3)+.114*r()+.035*Math.sin(t*15)
    g.lineTo(d*w*Math.cos(t),d*h*Math.sin(t))
  }
  g.closePath()
  const ink=g.createRadialGradient(0,0,0,0,0,Math.max(w,h))
  ink.addColorStop(0,col);ink.addColorStop(.71,col+'d3');ink.addColorStop(1,col+'61')
  g.fillStyle=ink;g.globalAlpha=a;g.fill()
  g.strokeStyle=col;g.lineWidth=.9;g.globalAlpha=a*.68;g.stroke()
  g.restore()
}

// Use strokes rather than block noise at grazing angles. Localise the
// pinholes, aggregate and streaks inside the area that was already painted.
export function scour(g:Brush,w:number,h:number,r:Seed,n:number,amount=.75){
  g.save();g.globalCompositeOperation='destination-out'
  for(let i=0;i<n;i++){
    const x=r()*w,y=r()*h,q=r()**4
    g.globalAlpha=amount*(.22+r()*.76)
    line(g,'black',.42+q*2.7,x,y,x+1+q*r()*8,y+(r()-.5)*2.78)
  }
  g.restore()
}
const rust=(seed:number)=>graphic('B1:seep:'+seed,168,208,(g,w,h)=>{
  const r=rng(147+281*seed)
  const grad=g.createLinearGradient(0,0,0,h)
  grad.addColorStop(0,'#381f12cd');grad.addColorStop(.27,'#5c3928a4')
  grad.addColorStop(.7,'#77452d55');grad.addColorStop(1,'#a9997600')
  g.lineCap='round';g.strokeStyle=grad
  for(let i=0;i<80;i++){
    const q=r()-.5,x=(.5+q*.86)*w,y=(.48+.49*r())*(1.13-Math.abs(q)*1.68)*h
    g.globalAlpha=i<24?.18:.67
    g.lineWidth=i<24?5.3+r()*11:.4+(r()**3)*2.6
    g.beginPath();g.moveTo(x,-4);g.lineTo(x+1.6*r(),y*.212)
    g.lineTo(x-2+r()*4,y*.29);g.lineTo(x-1+r()*4,y*.78)
    g.lineTo(x+r()*3,Math.min(y,.955*h));g.stroke()
  }
  for(let i=0;i<110;i++){
    const y=h*r()**1.8,x=w*(.5+.77*(r()-.5)*(1-y/h))
    g.globalAlpha=.12+.28*r()
    line(g,i%3?'#ceac7a':'#e2ded2',.41+r(),x,y,x+r(),Math.min(h-1,y+r()**3*35))
  }
  scour(g,w,h,r,817)
})
export function seep(b:Kit,x:number,y:number,z:number,yaw:number,w=.95,h=1.7,seed=1){
  b.print(x,y-h*.5,z,w,h,rust(seed),yaw,dust)
}

const deposit=(variant:number)=>graphic('B1:oil:'+variant,216,144,(g,w,h)=>{
  const water=variant===3,r=rng(variant*813+384)
  const cx=w*.46,cy=h*.51
  const pigment=water?'#544632':'#2b251d'
  pool(g,r,cx,cy,w*.38,h*.43,pigment,.28)
  for(let i=0;i<14;i++){
    const q=r()**1.8,x=cx+(r()-.5)*w*.52,y=cy+(r()-.5)*h*.53
    pool(g,r,x,y,4+27*q,4+22*q,pigment,.14+.42*r())
  }
  if(water){
    // Pale minerals and orange tide lines follow the lip of an iron grate.
    for(const k of [0,1,2])pool(g,r,cx+11,cy-5,77-k*8,51-k*6,k===1?'#d0bc8f':'#77502f',.28)
  }else{
    for(let i=0;i<3;i++)pool(g,r,cx+i*21,cy+12*(i-1),14+12*r(),9+9*r(),'#161818',.67)
  }
  for(let i=0;i<149;i++){
    const t=r()*2*pi,j=.11+r()*.33
    g.globalAlpha=r()*.8
    circle(g,i%5?pigment:'#988b6e',w*(.5+j*Math.cos(t)),h*(.5+j*Math.sin(t)),.41+r()**5*3.2)
  }
  scour(g,w,h,r,652,.53)
})
export function stainAt(b:Kit,x:number,z:number,w:number,h:number,s:number){
  b.print(x,.0023,z,w,h,deposit(s%3),[-pi/2,0,s*.81],moist)
}
// The iron seat leaves a rectangular tide mark. A dark oxide lip
// follows the steel. The outer pale margin is left by an earlier flood.
// The uncut mark is still used on the J side of the connector.
const bleed=(service:boolean)=>graphic('B1:runoff:'+service,197,117,(g,w,h)=>{
  const r=rng(service?571:809)
  const seed=r()*pi
  g.translate(.5*w,.5*h)
  for(const [width,rgba,gain] of [[22,'#ac9b7c',.126],[19,'#786449',.221],
    [11,'#7a5337',.238],[6,'#503c2f',.337],[4,'#3f392c',.402]] as const){
    g.beginPath()
    for(let j=0;j<166;j++){
      const t=j*pi/83,c=Math.cos(t),s=Math.sin(t)
      const fade=.762+.207*c-.146*Math.sin(t*3.1+seed)+.167*Math.cos(t*7+seed)+.294*r()
      const film=width*fade
      g.lineTo(Math.sign(c)*Math.pow(Math.abs(c),.526)*(42+film*1.218),
        Math.sign(s)*Math.pow(Math.abs(s),.447)*(15+film))
    }
    g.closePath()
    g.fillStyle=rgba;g.globalAlpha=gain;g.fill()
    g.strokeStyle=width===19?'#c6b38e':'#5a3822';g.lineWidth=r()*.971+.318;g.globalAlpha=gain*.831;g.stroke()
  }
  for(let i=0;i<1821;i++){
    const x=(r()-.5)*w*.926,y=(r()-.5)*h*.851
    const proximity=Math.hypot(Math.max(0,Math.abs(x)-41),Math.max(0,Math.abs(y)-15))
    const coverage=1-Math.min(1,proximity/39)
    g.globalAlpha=coverage**1.48*(.156+.453*r())
    circle(g,i%4===1?'#a68d67':i%3===1?'#844628':'#332e26',x,y,.12+r()**5*.841)
  }
  g.translate(-.5*w,-.5*h)
  scour(g,w,h,r,1137,.714)
})
const edgeBleed=graphic('B1:grate edge',182,87,(g,w,h)=>{
  const r=rng(1447)
  // Rust leaches out under the riveted corners and around a subset
  // of the ribs. Clean channels remain between those early failures.
  for(let n=-11;n<=11;n++){
    const amount=n===1||n===-8||n===9?14:2+r()*5.8
    for(let j=0;j<26;j++){
      const side=r()>.52?1:-1,x=w*.5+n*5.54+(r()-.5)*7
      const y=h*.5+side*19,d=2+amount*r(),t=(r()-.5)*3
      g.globalAlpha=.052+r()*.317
      line(g,j%5?'#6d351c':'#472f1d',.37+r()**3*2.31,x,y,x+t,y+side*d)
    }
  }
  scour(g,w,h,r,347,.53)
})
export function tide(b:Kit,x:number,z:number,yaw:number,cut=false){
  b.group(x,0,z,yaw,k=>{
    if(cut){
      k.mesh(perforated(1.89,1.106,[[0,0]]),0,.00185,0,{...moist,mark:bleed(x>0&&z<6)})
      k.mesh(perforated(1.086,.612,[[0,0]]),0,.00245,0,{...dust,mark:edgeBleed})
      return
    }
    k.print(0,.00185,0,1.89,1.106,deposit(3),up,moist)
    k.print(-.047,.00245,.066,1.047,.521,deposit(1),up,dust)
  })
}

// Worn rubber on paint. Keep opposing scratches in the height band where a
// bumper, trolley sill or hose actually rubbed the surface.
export const rub=graphic('B1:rub',208,77,(g,w,h)=>{
  const r=rng(619)
  for(let i=0;i<93;i++){
    const l=r()**3*w*.7,x=(w-l)*r(),y=h*.43+r()**3*17+(r()-.5)*19
    g.globalAlpha=.18+r()*.68
    line(g,i%7===0?'#b7ad93':i%3?'#292822':'#554238',.28+r()**4*5.8,x,y,x+l*.43,y-1.5,x+l,y+l*.044)
  }
  scour(g,w,h,r,474)
})

// Abrasion on the wall just above the curb or around a through-bolt.
// A detached flake shows the pale cut edge above the dark aggregate.
export const spall=graphic('B1:spall',226,124,(g,w,h)=>{
  const r=rng(1771)
  for(let i=0;i<37;i++){
    const x=29+r()*(w-58),y=h*(.55+.49*(r()-.5)),rad=2+r()**3*24
    pool(g,r,x,y+1,rad,rad*.66,'#d2c6a3',.66)
    pool(g,r,x,y,rad,rad*.66,'#584e42',.91)
  }
  for(let i=0;i<368;i++){
    const x=r()*w,y=h*(.53+(r()-.5)*.79)
    g.globalAlpha=.09+r()*.55
    circle(g,i%3?'#524a42':'#e5e0c7',x,y,.54+r()**5*2)
  }
  scour(g,w,h,r,786)
})

// Salt and road spray reach the foot of a guard but rarely its top.
// Crop the flecks against the metal plate and avoid repeating a drip line.
export const spray=(i:number)=>graphic('B1:road salt'+i,147,111,(g,w,h)=>{
  const r=rng(812+i*281),patina=g.createLinearGradient(0,h,0,h*.2)
  patina.addColorStop(0,'#201815aa');patina.addColorStop(.344,'#4f362a4d')
  patina.addColorStop(1,'#68483200')
  g.fillStyle=patina;g.fillRect(0,0,w,h)
  for(let n=0;n<920;n++){
    const x=r()*w,y=h*(.99-.915*r()**2.35)
    g.globalAlpha=.14+.52*r()
    line(g,n%5?'#413020':'#c5b796',.47+r()*1.39,x,y,x+.62*r(),y+r()**3*6)
  }
  scour(g,w,h,r,321,.73)
})
