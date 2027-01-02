import type {Kit,Surface} from '../../shared/kit'
import {graphic,fill,circle,line,stain} from '../../../print'
import {complete} from '../../shared/work'
import {pi,side,paint,small,rng,api as a} from '../craft/shop'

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
  // One 530 mm roll. Two full-height meanders separate narrow gilded
  // pickets. Alternate the small infill at half-pitch, keeping the border
  // register at both edges and on every successive revolution.
  for(let i=0;i<2;i++){
    const cx=64+128*i
    for(const side of [-1,1]){
      const x=cx+side*55
      fill(g,'#cac6b2',x-7,0,14,204)
      fill(g,'#ddd4bf',x-5.9,0,11.8,204)
      fill(g,'#fffaf0',x-4.2,0,8.4,204)
      fill(g,'#f4ecda',x-3.2,0,6.4,204)
      fill(g,'#f1e8cd',x-side*15-.6,0,1.2,204)
      fill(g,'#d5cfae',x-side*15-.1,0,.42,204)
      for(let j=0;j<=6;j++){
        const y=j*34
        g.save();g.translate(x,y)
        const stitch=new Path2D('M0 -9 Q.5 -4 3.9 0 Q.5 4 0 9 Q-.5 4 -3.9 0 Q-.5 -4 0 -9')
        g.fillStyle='#b39c88';g.fill(stitch)
        circle(g,'#f6f1de',0,0,1.43)
        circle(g,'#ded2b9',0,17,1.52)
        line(g,'#e6dcbf',.69,0,9,0,14)
        line(g,'#e6dcbf',.69,0,-9,0,-14)
        g.restore()
      }
    }
    for(let j=0;j<3;j++){
      g.save();g.translate(cx,j*102)
      const principal=((i+j)&1)===0
      g.scale(principal?.61:.314,principal?.84:.387)
      g.globalAlpha=principal?.96:.83
      for(const s of side){
        g.save();g.scale(s,1)
        g.lineWidth=2.4
        g.strokeStyle='#d7ceb8';g.stroke(vein)
        g.fillStyle='#ddd4bc';g.fill(relief)
        g.strokeStyle='#fffdf6';g.lineWidth=1.15
        g.stroke(relief)
        for(let a=0;a<7;a++){
          const t=-1.3+.37*a
          circle(g,'#d2c8bc',17+12*Math.cos(t),-17+13*Math.sin(t),1.5-.47*Math.abs(t))
        }
        g.restore()
      }
      for(const [y,r] of [[-17,2.1],[8,2.8],[17,1.8],[27,1.25],[36,2.25],[43,3.19],[49,1.73]])
        circle(g,'#e1e0db',0,y,r)
      g.restore()
      const smallY=j*102+(principal?60:42)
      if(smallY<204)for(const x of [-11,0,11]){
        const base=x===0?3.1:1.8
        circle(g,'#e8dfcf',cx+x,smallY,base)
        circle(g,'#fdf9f3',cx+x,smallY-.37,base*.52)
      }
    }
  }
  // Linen-backed stock. The pattern and warp share the filtered
  // height atlas. Broader wear and paste streaks use wall metres.
  const pick=rng(65011)
  for(let x=0;x<512;x++){
    g.globalAlpha=.006+.058*pick()
    fill(g,pick()<.46?'#685746':'#fbf7ed',x*.5,0,.52,204)
  }
  g.globalAlpha=1
  return plate
}
// A continuous 530 mm drop, with two staggered flourishes per width.
// Door jambs and headers are separate solids under a single paper run.
export const damask:Surface={...paint('wallpaper',0xb7b3aa,.76),density:24}
export const wallpaper={roll:roller,width:.53,height:.422,contrast:1.46}

function rosette(g:Brush,x:number,y:number,size:number,thread='#d29965'){
  g.save();g.translate(x,y);g.scale(size,size)
  for(let j=0;j<8;j++){
    g.rotate(Math.PI*.25)
    g.beginPath();g.moveTo(.5,1.5)
    g.quadraticCurveTo(2,4,0,5);g.quadraticCurveTo(-2,4,.5,1.5)
    g.fill()
  }
  circle(g,thread,0,0,1.06)
  g.restore()
}
// One ten-foot run sewn down the middle. Leave over 40 mm clear of the
// nearest point of the linen cart, including its yaw and lower bumper.
export const run={length:18.25,width:3.048,z:.816}
export const linenBay={x:-6.47,z:2.78,yaw:.04}
const edge=run.z+run.width/2

// A 484 mm axle leaves a pair of broken 41 mm strokes. Project the same
// path on both sides of the welt, starting at the two parked tyres.
// The upper face and the floor print both reverse U on the mirrored floor.
function tracks(g:Brush,w:number,h:number,x:number,z:number,width:number,depth:number){
  const {x:X,z:Z,yaw}=linenBay,r=rng(355)
  g.save()
  g.scale(w/width,h/depth)
  g.translate(x+width/2,-z+depth/2)
  const u=X+.491*Math.cos(yaw),v=Z-.491*Math.sin(yaw)
  const at=(t:number,d:number)=>{
    const x=u+t*5.32,z=v-.213*t-1.419*t*t*(3-2*t)
    const a=Math.atan2(.213+8.514*t*(1-t),5.32)
    return [-(x+d*Math.sin(a)),z+d*Math.cos(a)]
  }
  for(const s of side)for(let i=0;i<150;i++){
    const t=i/150
    const pressure=(1-t*t)*(.65+.15*Math.cos(49*t)+.16*r())
    for(let j=-2;j<=2;j++){
      const d=s*.242+j*.009
      const [x,y]=at(t,d),[a,b]=at(t+.0073,d)
      g.globalAlpha=pressure*(.08+.43*r())
      line(g,j===2?'#bc946b':'#1b1923',.005+.009*r(),x,y,a,b)
    }
  }
  g.restore()
}
const turn=graphic('501-wheel-turn',461,113,(g,w,h)=>tracks(g,w,h,-4.1,edge+.45,3.8,.9))

// Keep one seed and one brush for the whole carpet. The loader can pause
// after each group of rows, the first stems and the border. Synchronous
// callers drain the same drawing operations in the same order.
function* weave(g:Brush,w:number,h:number){
  const r=rng(307)
  fill(g,'#442137',0,0,w,h)
  // Jacquard diamonds in two interlocked colours. A secondary stem ties
  // four petals to each corner without a regular grid of bright dots.
  for(let j=-5;j<=5;j++)for(let i=-1;i<57;i++){
    const x=i*35+17.5*(j%2),y=h*.5+j*29
    const old=.89+.11*Math.cos(x*.032)
    g.save();g.translate(x,y)
    g.globalAlpha=old*(.82+r()*.18)
    g.fillStyle='#ac906137'
    rosette(g,0,0,1.42,'#b88765a4')
    for(const s of side){
      g.save();g.scale(s,s)
      line(g,'#b77b7938',1.17,-17.5,0,0,-29,17.5,0)
      line(g,'#42212770',1.35,-15.6,0,-.12,-26,15.6,0)
      line(g,'#ce825252',1.22,-6.1,-9,0,-17,6.1,-9)
      line(g,'#4e292c85',1.17,-4.2,-8,0,-13,4.2,-8)
      g.fillStyle='#cda17938'
      for(const k of side){
        g.save();g.scale(k,1)
        g.beginPath();g.moveTo(9.2,.1)
        g.bezierCurveTo(11.4,-6,6,-8,9.3,-10.1)
        g.quadraticCurveTo(13,-9.4,9.2,.1);g.fill()
        circle(g,'#d6a67936',3.4,-15.4,1.16)
        g.restore()
      }
      g.restore()
    }
    g.restore()
    if(i===56&&(j===-2||j===2))yield
  }
  // A centre repeat and two staggered half borders are woven
  // continuously with the red field. At a repair the pile reverses,
  // but the warp and the two selvages still line up.
  const stem=(x:number,y:number,s:number,phase:number)=>{
    g.save()
    g.translate(x,y);g.scale(s,s);g.rotate(phase)
    g.globalAlpha=.76+.12*r()
    for(let i=0;i<8;i++){
      g.rotate(pi*.25)
      g.fillStyle='#41202c'
      g.beginPath();g.moveTo(0,4)
      g.quadraticCurveTo(-6.3,9,-2.6,14.6)
      g.lineTo(0,22);g.lineTo(2.6,14.6)
      g.quadraticCurveTo(6.3,9,0,4);g.fill()
      line(g,'#b48a65',1.05,0,19,-3,12,0,6,3,12,0,19)
      line(g,'#567372',2.6,0,14.7,0,10.8,0,8.4)
      line(g,'#ce976e',.93,0,12.1,0,10.4)
      circle(g,'#d6a765',0,20,1.1)
      line(g,'#3b4849',1.42,2.2,17,5.3,22.5,10.6,24.4)
      line(g,'#91625b',1.07,3.2,17,6.2,21.6,10.6,23.3)
      circle(g,'#917050',6.36,15.21,1.36)
    }
    circle(g,'#b99972',0,0,8)
    circle(g,'#263439',0,0,6.8)
    g.fillStyle='#c28e5b'
    rosette(g,0,0,1.11,'#62323a')
    g.restore()
  }
  for(let i=0;i<17;i++){
    const x=w/2+(i-8)*(w-84)/17
    stem(x,h*.5,1,.0)
    for(const s of side){
      const y=h*.5+42*s
      stem(x+27,y,.53,.3927)
      stem(x-27,y,.53,.3927)
      stem(x,h*.5+89*s,.785,.3927)
      stem(x+54,h*.5+89*s,.393,0)
      g.save();g.translate(x,h*.5);g.scale(1,s)
      g.globalAlpha=.46
      for(const t of side){
        g.save();g.scale(t,1)
        g.beginPath()
        g.moveTo(0,44);g.bezierCurveTo(9,44,10,33,19,34)
        g.bezierCurveTo(28,35,29,24,44,21);g.bezierCurveTo(54,18,52,25,47,24)
        g.lineWidth=1.87;g.strokeStyle='#283336';g.stroke()
        g.translate(0,-1.86);g.lineWidth=.883;g.strokeStyle='#a78062';g.stroke()
        g.restore()
      }
      circle(g,'#a28058',0,45,1.47)
      g.restore()
    }
    if(i===6)yield
  }
  g.globalAlpha=1
  function rim(length:number){
    for(const [s,d,c] of [[0,5,'#3a2823'],[5,1.5,'#987456'],[6.5,2,'#50322e'],
      [8.5,12,'#13283a'],[20.5,1.5,'#aa8961'],[22,3,'#6c4134'],[25,1,'#ac825a']] as const)fill(g,c,0,s,length,d)
    for(let i=0;i<length;i+=27){
      g.fillStyle='#b0946d';rosette(g,i+6,14.5,1.013)
      line(g,'#aa7355',1.1,i+11,14.5,i+15,11,i+20,18,i+23,11,i+27,14.5)
      for(const a of [15,23])circle(g,'#d8b281',i+a,14.5,1.46)
    }
  }
  for(const s of side){
    g.save();g.translate(s>0?0:w,s>0?0:h);g.scale(s,s);rim(w)
    g.beginPath();g.moveTo(0,0);g.lineTo(h/2,h/2);g.lineTo(0,h);g.closePath();g.clip()
    g.translate(0,h);g.rotate(-Math.PI*.5);rim(h);g.restore()
  }
  yield
  for(let x=0;x<w;x+=1){
    const drift=h*.5+13*Math.sin(x*.011)+Math.cos(x*.009)*7
    g.globalAlpha=.039+r()*.103
    fill(g,'#ae7458',x,drift-17*r(),1,26*r())
    g.globalAlpha=.062+r()*.068;fill(g,'#352020',x,0,1,r()*h)
  }
  for(let y=0;y<h;y++){
    g.globalAlpha=r()*.184;fill(g,'#d8b7a2',0,y,w,.664)
  }
  // The two cut widths meet at a rolled seam. Pile leans away from
  // the join and obscures it in the less travelled stretches.
  for(let x=26;x<w-25;x+=3){
    const y=h*.5+.18*Math.sin(.041*x)+.1*r()
    g.globalAlpha=.155+.254*r()+.082*Math.sin(x*.016)
    line(g,'#160e1a',1.06,x,y,x+3,y)
    g.globalAlpha*=.63
    line(g,'#b2866b',.71,x,y+.92,x+3,y+.92)
  }
  g.globalAlpha=1
  tracks(g,w,h,0,run.z,run.length,run.width)
  // A few loose tufts and spliced edge yarn. The broad traffic marks
  // follow guest-cell thresholds in the occupancy texture.
  for(let i=0;i<128;i++){
    const x=r()*w,y=r()<.5?r()*3.9:h-r()*3.9
    g.globalAlpha=.35*r()
    line(g,'#e7bf96',.947,x,y,x+1.66*r(),y+.913)
  }
  g.globalAlpha=1
  stain(g,w,h,.146)
}
const nap={...graphic('H:guest-runner',1934,323,(g,w,h)=>complete(weave(g,w,h))),stages:weave}
export function carpet(b:Kit){
  const {length,width,z}=run
  b.box(0,.007,z,length,.014,width,{mat:'carpet',color:0xd7dbdd,rough:.971,mark:nap,density:5,contact:12})
  b.print(-4.1,.0015,edge+.45,3.8,.9,turn,[-pi/2,0,0],{mat:'trace',color:0xffffff,rough:.846})
  for(const s of side){
    b.rod(-length*.5,.009,z+s*(width/2-.0015),length*.5,.009,z+s*(width/2-.0015),.0065,paint('fabric',0x694031),7)
    // Pinned edging strips at the two changes of flooring.
    const x=s*(length/2+.012)
    b.box(x,.008,z,.024,.016,width+.012,paint('brass',0x956f49,.425))
    for(let k=-5;k<=5;k++)b.cyl(x,.0163,z+k*.291,.0047,.001,small(a.iron),8)
  }
}
