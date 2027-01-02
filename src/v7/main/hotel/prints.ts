import type {Kit} from '../../shared/kit'
import {graphic,circle,fill,border,line,type as caption} from '../../../print'
import {paint,pi,side,small,rng} from '../craft/shop'
import {dark,bronze} from './lamps'

// Three lithographs from the same hotel series. The launch, cast iron
// ladders and arcaded promenade are recognisable from 00 at low tide.
const series=['THE LANDING','NIGHT CROSSING','BATHING PAVILION']
const impressions=series.map((title,i)=>graphic('H-quay-'+i,424,282,(g,w,h)=>{
  const r=rng(9921+i),ink='#27363a',pale='#e3d8b5',ochre='#a35538'
  fill(g,'#e2dabe',0,0,w,h)
  border(g,'#7b6551',20,18,w-40,h-56,1.1)
  g.save()
  g.beginPath();g.rect(23,21,378,220);g.clip()
  const sky=g.createLinearGradient(0,20,0,151)
  sky.addColorStop(0,i===1?'#374854':'#738389');sky.addColorStop(1,i===1?'#a98666':'#d6c692')
  g.fillStyle=sky;g.fillRect(20,20,384,136)
  const sun=[126,263,178][i]
  circle(g,i===1?'#f0dcad':'#d78355',sun,94,20)
  for(let j=0;j<78;j++)fill(g,'#f8f5de2b',r()*w,33+r()*88,76*r()+15,r()*3+.4)
  // Hills are cut in separate plates, with flecks of the unprinted
  // stock at the far shoreline and under the edge of the quay.
  for(let j=0;j<3;j++){
    const phase=r()*6
    g.fillStyle=['#777d73','#526664','#304144'][j]
    g.beginPath();g.moveTo(0,156)
    for(let x=0;x<w;x+=3){
      const a=x*.037+phase,b=.4+.6*Math.sin(x*.009+1.5*i)
      g.lineTo(x,129+9*j-b*(10+6*Math.sin(a)+5*Math.cos(2*a)+7*r())-3*Math.sin(.08*x))
    }
    g.lineTo(w,156);g.closePath();g.fill()
  }
  fill(g,'#39585d',0,153,w,90)
  for(let j=0;j<620;j++){
    const y=r()**1.5,x=j<84?sun+(r()-.5)*(21+56*y):r()*w
    fill(g,j<84?'#e7c9919e':r()<.5?'#1e313a91':'#cbcfb467',x,153+89*y,2+17*r(),.53+.95*r())
  }
  if(i===0){
    for(let j=0;j<5;j++){
      const x=209+j*30
      fill(g,ink,x,122,36,31);fill(g,'#a3a8a0',x,123,29,28)
      fill(g,'#676258',x,119,31,6)
      for(let k=0;k<3;k++)fill(g,'#36454a',x+4+8*k,129,4,12)
    }
    fill(g,ink,295,132,129,24)
    for(let j=0;j<3;j++){
      fill(g,ink,277+j*6,61,3,68)
      fill(g,'#c67b53',277+j*6,75,3,17)
    }
    for(const x of [189,367]){
      line(g,ink,3,x,151,x,93,x-76,63)
      line(g,ink,1,x-72,64,x-16,79,x-3,86,x-60,67,x-70,92,x-70,106)
      line(g,ink,4,x-16,151,x,99,x+14,149)
    }
    for(let j=0;j<10;j++){
      const x=90-j*9
      fill(g,ink,x,145+j*3,7,64)
      fill(g,pale,x,144+j*3,7,3)
    }
    line(g,'#775338',7,112,166,0,201)
    line(g,ink,2,112,169,0,204)
  }else if(i===1){
    const hull=new Path2D('M85 168 L310 166 L344 148 L329 181 Q315 194 126 188 Q101 187 85 168')
    g.fillStyle='#15272e';g.fill(hull)
    line(g,ochre,4,95,176,311,176,338,161)
    fill(g,pale,135,144,147,23)
    fill(g,'#d1bf96',195,119,72,25)
    fill(g,ink,190,115,80,6);fill(g,ink,128,141,158,5)
    for(let j=0;j<9;j++)fill(g,ink,143+j*15,149,10,13)
    for(let j=0;j<4;j++)fill(g,ink,200+j*17,124,11,13)
    line(g,ink,2,221,117,221,78,251,95,221,108)
    fill(g,ochre,222,81,16,10)
    line(g,pale,1.6,89,167,89,152,135,154)
    for(let j=0;j<82;j++)fill(g,'#1d2e34ab',112+196*r(),188+r()*41,24*r(),2*r())
  }else{
    g.fillStyle=ink
    g.beginPath();g.rect(0,0,w,256)
    for(let j=0;j<3;j++){
      const x=82+j*129
      g.moveTo(x-54,217);g.arc(x,119,54,pi,2*pi)
      g.lineTo(x+54,217);g.closePath()
    }
    g.fill('evenodd')
    for(let j=0;j<3;j++){
      const x=82+j*129
      g.beginPath();g.arc(x,119,58,pi,2*pi);g.lineWidth=4;g.strokeStyle='#8b8874';g.stroke()
      line(g,ochre,5,x-65,116,x-51,116)
    }
    for(let x=18;x<w;x+=19)fill(g,'#171f24',x,184,3,36)
    fill(g,ink,0,181,w,5);fill(g,'#a08f6d',0,217,w,7)
  }
  g.restore()
  caption(g,title,w*.5,257,8.8,'#534330',235,'serif')
  for(let j=0;j<580;j++)fill(g,r()<.5?'#eddbb120':'#3428201f',w*r(),h*r(),1+r(),.5+r())
}))

export function coastalPrint(b:Kit,room:number,x:number,z:number,yaw:number){
  const index=[502,503,506].indexOf(room)
  if(index<0)return
  // A hidden cleat and felt bumpers sit on the finished paper. There
  // is a 5 mm rebate in front of the mount, then 3 mm of crown glass.
  b.group(x,1.589,z,yaw,k=>{
    k.box(0,.182,.002,.343,.035,.004,small(dark))
    for(const s of side)k.box(s*.297,-.198,.002,.024,.024,.004,small(dark))
    k.box(0,0,.009,.795,.529,.01,dark)
    k.print(0,0,.0146,.782,.521,impressions[index],0)
    k.box(0,0,.0211,.788,.523,.003,paint('glass',0xb7c3b9,.137))
    for(const s of side){
      k.box(0,s*.284,.022,.877,.045,.036,dark)
      k.box(s*.4165,0,.022,.044,.523,.036,dark)
      k.box(0,s*.266,.042,.801,.011,.004,bronze)
      k.box(s*.395,0,.042,.011,.521,.004,bronze)
    }
  })
}
