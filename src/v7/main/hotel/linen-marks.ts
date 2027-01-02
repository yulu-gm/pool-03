import type { Kit } from '../../shared/kit'
import { graphic, fill, circle } from '../../../print'
import { pi, side, up, rng, paint } from '../craft/shop'

// A thin scuff on the folded lip where the laundry basket slides out.
const chips=graphic('linen-chips',94,9,(g,w,h)=>{
  const rand=rng(4212)
  for(let j=0;j<22;j++){
    const x=rand()*w,y=h*(.27+rand()*.51),d=1+rand()*8
    fill(g,'#c4c2b1',x,y,d,1.7)
    fill(g,j%3?'#514d3d':'#88694a',x,y-.69,d*.936,1.18)
  }
})
export function wear(k:Kit,x:number,y:number,z:number,w:number){
  k.print(x,y,z,w,.011,chips)
}

// The same gauge as the tiled lobby, but carpet takes an intermittent
// pressure print rather than a continuous rubber scuff. Moisture collects
// at the shoulders of the tyre and feathers into the nap on either side.
const tracks=graphic('linen-nap',31,284,(g,w,h)=>{
  const rand=rng(499)
  for(let i=0;i<h;i++){
    const x=w*.5+.94*Math.sin(i*.047)+.41*Math.sin(i*.22)
    const wet=.6+.2*Math.cos(i*.19)+.12*Math.sin(i*.63)
    g.globalAlpha=wet*Math.max(0,Math.min(1,i/23,(h-1-i)/16))
    fill(g,'rgba(255,255,255,.31)',x-5,i,10,1.1)
    for(const s of side){
      if(rand()>.1)fill(g,'rgba(247,244,226,.61)',x+s*4-1+rand()*.66,i,.9+rand()*.79,1+rand()*2)
      if(rand()>.51)circle(g,'rgba(255,248,212,.26)',x+s*(5+rand()*5),i,.36+rand()*.61)
    }
    if(i%4===1)fill(g,'rgba(217,215,198,.23)',x-4,i,4+rand()*4,1.2)
  }
})

// Preserve the original run lengths and spacing below the one-way landing.
// The stain is in the plaster. No stand-off bars or extra door geometry.
const oldWater=graphic('linen-tide',396,56,(g,w,h)=>{
  const rand=rng(2104594072),grain=rng(1832)
  const level=(x:number)=>12.28+.44*Math.cos(x*.11)+.52*Math.sin(x*.054)+.36*Math.sin(x*.431)
  for(let x=0;x<w;x++){
    const y=level(x)+(grain()-.5)*1.11
    const edge=Math.min(1,x/17,(w-1-x)/18)
    const stain=.74+.14*Math.cos(x*.072)+.12*Math.sin(x*.229)
    g.globalAlpha=edge*stain
    fill(g,'rgba(83,63,39,.23)',x,y-1,1,4+grain()*6)
    fill(g,'rgba(96,72,42,.19)',x,y+1,1,11+4*Math.sin(x*.067)+grain()*5)
    fill(g,'rgba(114,80,39,.41)',x,y+1,1,.9+grain()*2)
    fill(g,'rgba(84,55,26,.88)',x,y-.72,1,.58+grain()*1.35)
    fill(g,'rgba(246,228,190,.69)',x,y-1.63,1,.5+grain())
    for(let j=0;j<4;j++){
      circle(g,'rgba(98,60,20,.39)',x,y-3+grain()*9,.32+grain()*.68)
      circle(g,'rgba(255,233,208,.48)',x,y-.6+grain()*5,.24+grain()*.44)
    }
  }
  for(let i=0;i<39;i++){
    const length=(.019+rand()**3*.296)*h/.424
    const x=w*(.5-(rand()*3.07-1.53)/3.246)
    const spread=(.004+rand()*.048)*w/3.246
    for(let j=0;j<length;j++){
      const u=j/length,z=x+.58*Math.sin(j*.23)+.24*Math.cos(1.72*j)
      const y=level(x)+j+1,r=.43+spread*(.76-u*.62)
      g.globalAlpha=.83-.41*u+.08*Math.cos(j*.51)
      fill(g,'rgba(116,87,51,.28)',z-r*1.59,y,r*3.18,1.73)
      fill(g,'rgba(97,62,27,.61)',z-r*.49,y,r,1.65)
      if(grain()>.52)circle(g,'rgba(146,98,57,.57)',z+r*(grain()-.5),y,.33+grain()*.83)
    }
  }
})

export function linenMarks(b:Kit){
  for(const [x,z,a,length,gauge] of [[0,-1.686,0,2.124,.49],[6.526,.15,pi*.5,1.784,.246]]){
    b.group(x,0,z,a,k=>{
      for(const s of side)k.group(s*gauge,0,0,s>0?pi:0,q=>{
        q.print(0,.00076,0,.114,length,tracks,up,paint('trace',0x54402d,.52))
      })
    })
  }
  b.print(7.549,.336,0,3.246,.424,oldWater,-pi/2,paint('trace',0xffffff,.94))
}
