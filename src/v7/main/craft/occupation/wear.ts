import * as T from 'three'
import { graphic, line, fill, circle, type Mark } from '../../../../print'
import type { Kit, Surface } from '../../../shared/kit'
import { rng, pi } from '../shop'

// Contact marks on specific parts. The base finish and the broad damp /
// traffic field are left intact between the strokes, even at grazing angles.
export const glaze:Surface={mat:'trace',color:0xffffff,rough:.68,shadow:false}
export const rub:Mark[]=[0,1].map(i=>graphic('v7-contact-'+i,174,50,(g,w,h)=>{
  const r=rng(933+i*643)
  for(let j=0;j<62;j++){
    const x=7+r()*135,y=10+r()*25,v=5+r()*22
    line(g,i?'#38231525':'#4831221f',r()*4+.4,x,y,x+v,y+r()*2-1)
  }
  for(let j=0;j<28;j++){
    const x=7+r()*129,y=h*.5+(r()-.5)*19,v=r()*28,d=r()*5-2
    line(g,i?'#4b2e1d97':'#382d24a6',.68+1.8*r(),x,y,x+v,y+d)
    if(r()>.4)line(g,i?'#efcd85be':'#e0d5b7c9',r()+.3,x,y+1,x+v*.84,y+d+1)
  }
  for(let j=0;j<70;j++)circle(g,j%4?'#33251483':'#f1dfbcad',5+r()*164,h*.5+(r()-.5)*37,.25+r())
}))

export const touch=graphic('v7-pull-wear',132,84,(g,w,h)=>{
  const r=rng(276)
  for(let i=0;i<69;i++){
    const x=w*(.29+r()*.46),y=h*(.24+r()*.5)
    const gray=g.createRadialGradient(x,y,0,x,y,21)
    gray.addColorStop(0,'#3623090c');gray.addColorStop(1,'#36230900')
    g.fillStyle=gray;g.fillRect(x-21,y-21,42,42)
  }
  for(let i=0;i<61;i++){
    const x=25+r()*77,y=22+r()*39
    line(g,r()>.57?'#3b2d2549':'#dfd4b96c',r()*1.1+.5,x,y,x+r()*13,y-6*r())
  }
})

// The adhesive stays longer than the paper. Old pin positions are dark
// inside the pale, unworn part left behind by the previous sign.
export const [moved,tape]=[0,1].map(glass=>graphic('v7-reposted-'+glass,158,141,(g,w,h)=>{
  const r=rng(2305+glass*999)
  fill(g,glass?'#d9d2b40d':'#fff0bc17',15,17,w-30,h-36)
  for(const x of [26,w-26])for(const y of [19,h-20]){
    g.save();g.translate(x,y);g.rotate(r()*.65-.39)
    for(let j=0;j<190;j++)fill(g,j%4?'#8161371b':'#ffdf8f39',r()*35-17,r()*11-5,1+r()*3,.8+r()*1.8)
    if(!glass)for(let i=0;i<6;i++){
      const a=r()*17-8,b=r()*8-4
      circle(g,'#ffe4a8',a,b+.6,1.27)
      circle(g,'#352415',a,b,1.05)
    }
    g.restore()
  }
}))

// One edge of a 530 mm drop has come loose. The exposed sizing is a
// narrow translucent line, the lifted paper has a true curved profile.
const gum=graphic('v7-strip-glue',47,138,(g,w,h)=>{
  const r=rng(52)
  for(let i=0;i<87;i++){
    const y=r()*h,x=23+Math.sin(y*.29)+r()*4
    line(g,'#4b2e1c6a',.8+r()*4,x,y,x+r()*2,y+r()*13)
    circle(g,i%3?'#95693581':'#eddb9c85',x+r()*8-4,y,.25+r()*2)
  }
})
export function split(b:Kit,x:number,y:number,z:number,h:number){
  b.print(x,y,z+.0009,.085,h,gum,0,glaze)
  const g=new T.PlaneGeometry(.031,h,4,17),v=g.attributes.position,u=g.attributes.uv
  for(let i=0;i<v.count;i++){
    const a=u.getX(i),t=u.getY(i),q=Math.sin(pi*t)**2
    v.setX(i,-.032+.029*a-.006*a*q*(1+.51*Math.sin(t*16)))
    v.setZ(i,.0004+a*a*q*(.012+.004*Math.sin(t*19)))
  }
  g.computeVertexNormals()
  b.mesh(g,x,y,z,{mat:'wallpaper',color:0xccb37b,shadow:false})
}
