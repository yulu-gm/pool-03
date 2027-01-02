import type {Kit,Surface} from '../../shared/kit'
import {graphic,fill,circle,line,stain} from '../../../print'
import {side,paint,small,rng,api as a} from '../craft/shop'

type Brush=CanvasRenderingContext2D
// The same two engraved half-leaves on a staggered roller repeat. Use a
// small master plate so the cost of rendering all the paper drops is fixed.
function roller(){
  const plate=document.createElement('canvas')
  plate.width=512;plate.height=408
  const g=plate.getContext('2d')!
  g.scale(2,2)
  g.fillStyle='#f9f7f2';g.fillRect(0,0,256,204)
  g.lineCap='round';g.lineJoin='round'
  const relief=new Path2D('M 0 -49 C 4 -29 19 -36 17 -23 C 15 -15 8 -16 9 -23 C 10 -26 13 -25 13 -24 Q 10 -30 6 -23 Q 3 -14 16 -8 C 4 -9 4 0 0 2 M 4 7 C 13 8 11 -4 29 -8 Q 20 -4 22 2 C 29 -3 36 1 40 -14 C 43 -4 39 3 35 7 Q 43 4 48 -2 Q 43 16 25 13 C 15 11 13 16 14 21 C 19 10 25 24 36 16 C 32 27 21 19 19 30 Q 19 26 20 25 C 11 35 7 28 4 30 Q 4 23 12 21 Q 2 20 4 7')
  const vein=new Path2D('M 4 39 C 15 31 44 36 52 10 Q 62 -12 46 -24 C 28 -38 28 -12 36 -15 C 40 -17 40 -20 35 -20 M 3 12 C 22 -1 27 15 37 0 M 22 7 Q 22 10 19 11 M 22 28 Q 33 29 43 18 M 8 -37 Q 16 -38 22 -26 M 14 -42 Q 23 -37 29 -26')
  for(let j=0;j<=2;j++)for(let i=-1;i<3;i++){
    g.save();g.translate(i*128+64*(j%2),j*102)
    for(const s of side){
      g.save();g.scale(s,1)
      g.lineWidth=2.4
      g.strokeStyle='#e4e3dc';g.stroke(vein)
      g.fillStyle='#e5e3dc';g.fill(relief)
      g.strokeStyle='#fffdf6';g.lineWidth=1.15
      g.stroke(relief)
      for(let a=0;a<7;a++){
        const t=-1.3+.37*a
        circle(g,'#e7e4df',17+12*Math.cos(t),-17+13*Math.sin(t),1.5-.47*Math.abs(t))
      }
      g.restore()
    }
    for(const [y,r] of [[-17,2.1],[8,2.8],[17,1.8],[27,1.25],[36,2.25],[43,3.19],[49,1.73]])
      circle(g,'#e1e0db',0,y,r)
    g.restore()
  }
  return plate
}
// A continuous 530 mm drop, with two staggered flourishes per width.
// Door jambs and headers are separate solids under a single paper run.
export const damask:Surface={...paint('wallpaper',0xb7b3aa,.76),density:24}
export const wallpaper={roll:roller,width:.53,height:.422,contrast:1.48}

function rosette(g:Brush,x:number,y:number,size:number){
  g.save();g.translate(x,y);g.scale(size,size)
  for(let j=0;j<8;j++){
    g.rotate(Math.PI*.25)
    g.beginPath();g.moveTo(.5,1.5)
    g.quadraticCurveTo(2,4,0,5);g.quadraticCurveTo(-2,4,.5,1.5)
    g.fill()
  }
  circle(g,'#d29965',0,0,1.06)
  g.restore()
}
// A woven border returns around both ends. The fading lies along the
// travel line and follows the cart, not a texture repeated every metre.
const nap=graphic('H:guest-runner',1934,209,(g,w,h)=>{
  const r=rng(307)
  fill(g,'#6e3936',0,0,w,h)
  for(let j=-1;j<5;j++)for(let i=-1;i<58;i++){
    const x=i*35+17.5*(j%2),y=j*29+48
    g.fillStyle='#c3936728'
    rosette(g,x,y,1.15)
    line(g,'#c6937620',1.03,x-16.9,y,x,y-27,x+16.9,y,x,y+27,x-16.9,y)
  }
  function rim(length:number){
    for(const [s,d,c] of [[0,5,'#3a2823'],[5,1.5,'#b18a61'],[6.5,2,'#50322e'],
      [8.5,12,'#3e4440'],[20.5,1.5,'#d1a773'],[22,3,'#6c4134'],[25,1,'#ac825a']] as const)fill(g,c,0,s,length,d)
    for(let i=0;i<length;i+=27){
      g.fillStyle='#c79d6b';rosette(g,i+6,14.5,1.013)
      line(g,'#aa7355',1.1,i+11,14.5,i+15,11,i+20,18,i+23,11,i+27,14.5)
      for(const a of [15,23])circle(g,'#d8b281',i+a,14.5,1.46)
    }
  }
  for(const s of side){
    g.save();g.translate(s>0?0:w,s>0?0:h);g.scale(s,s);rim(w)
    g.beginPath();g.moveTo(0,0);g.lineTo(h/2,h/2);g.lineTo(0,h);g.closePath();g.clip()
    g.translate(0,h);g.rotate(-Math.PI*.5);rim(h);g.restore()
  }
  for(let x=0;x<w;x+=1){
    const drift=h*.5+13*Math.sin(x*.011)+Math.cos(x*.009)*7
    g.globalAlpha=.06+r()*.18
    fill(g,'#ae7458',x,drift-17*r(),1,26*r())
    g.globalAlpha=.062+r()*.068;fill(g,'#352020',x,0,1,r()*h)
  }
  for(let y=0;y<h;y++){
    g.globalAlpha=r()*.184;fill(g,'#d8b7a2',0,y,w,.664)
  }
  g.globalAlpha=1
  stain(g,w,h,.097)
})
export function carpet(b:Kit){
  b.box(0,.007,.816,18.25,.014,1.975,{mat:'carpet',color:0xf5eeee,rough:.941,mark:nap,density:12})
  for(const s of side){
    b.rod(-9.125,.009,.816+s*.986,9.125,.009,.816+s*.986,.0065,paint('fabric',0x694031),7)
    // Pinned edging strips at the two changes of flooring.
    const x=s*9.137
    b.box(x,.008,.816,.024,.016,1.987,paint('brass',0x956f49,.425))
    for(let k=-3;k<=3;k++)b.cyl(x,.0163,.816+k*.291,.0047,.001,small(a.iron),8)
  }
}
