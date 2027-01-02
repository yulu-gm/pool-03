import type {Kit} from '../../shared/kit'
import {graphic,line,fill,type} from '../../../print'
import {glaze,rub} from './occupation/wear'
import {api as a,rng,pi,small,round,side,up,screw} from './shop'

// The stationary edge sits between a desk and the switch posts. There
// must be no raised objects in the swing of the hinged cover. A pad was
// removed here before the conduit was installed. Traces of the old
// gum, ruler cuts and the bottom of an ink bottle remain in the resin.
const oval=graphic('reservoir:marks',210,173,g=>{
  g.scale(210/448,173/368)
  const r=rng(72731)
  for(let k=0;k<6;k++){
    g.save();g.translate(202+(r()-.5)*3,142+(r()-.5)*3)
    for(let i=0;i<38;i++){
      const a=r()*pi*2-.04
      if(a>1.9&&a<3.7)continue
      g.strokeStyle=i%3?'#68452335':'#53361f42'
      g.lineWidth=.45+2.12*r()
      g.beginPath()
      g.ellipse(0,0,32.85+r(),33.53+r(),-.216,a,a+.048+r()*.245)
      g.stroke()
    }
    g.restore()
  }
  for(let i=0;i<22;i++){
    const x=176+r()*102,y=107+r()*64
    if(Math.hypot(x-202,y-142)<35)continue
    fill(g,'#1f2c3a72',x,y,1.75*r()+.4,2.03*r()+.29)
  }
  for(let i=0;i<85;i++){
    const x=70+r()*110,y=204+r()*62
    line(g,i%2?'#5a403437':'#5146341b',.3+1.6*r(),x,y,x+117*r(),y+r()*12)
  }
  g.save();g.translate(58,105);g.rotate(-.117)
  for(let i=0;i<91;i++){
    const x=r()*77,y=17*r()
    line(g,i%9?'#9773463d':'#7255314a',1.04,x,y,x+14*r(),y-.25+r())
  }
  g.restore()
  for(let i=0;i<33;i++){
    const x=47+r()*210,y=50+r()*222,u=x+r()**2*111,v=y+r()*48
    line(g,'#503e333c',.76,x,y,u,v)
    line(g,'#fffbe652',.68,x,y-1,u,v-1)
  }
})

const stamp=graphic('workbench:badge',173,62,g=>{
  const w=209,h=75
  g.scale(173/w,62/h)
  fill(g,'#c8ba94',0,0,w,h)
  fill(g,'#35342e',4,4,w-8,h-8)
  type(g,'MUNICIPAL PROPERTY',w/2,21,12,'#d8cea9',159,'bold sans-serif')
  line(g,'#ac9c78',1.7,27,32,w-27,32)
  type(g,'T–0147',w/2,51,25,'#f4dfb4',163,'bold monospace')
  const r=rng(89)
  for(let j=0;j<76;j++){
    const x=r()*w,y=r()*h
    line(g,'#b59c756b',.84,x,y,x+.35+13*r(),y+r()*3)
  }
})

// Seal both cut ends. The visible phenolic core is only a narrow dark
// line above the extruded edge. The screws enter the substrate, clear of
// the writing surface and the steel return below the lip.
export function benchEdge(k:Kit,w:number){
  const strip=small(round({...a.walnut,rough:.42},.0018))
  for(const s of side)k.group(s*w*.5,.795,0,s*pi/2,f=>{
    f.box(0,-.001,.0016,.992,.047,.0032,strip)
    f.box(0,.02375,.0005,.992,.0025,.001,small(a.rim))
    for(const i of [-1,0,1])screw(f,i*.426,0,.0032,.0037,a.brass)
  })
  k.print(-w*.5+.296,.82342,.059,.443,.364,oval,up,glaze)
  k.group(-w*.5+.0385,.414,-.017,-pi/2,f=>{
    // The blind side of the three-drawer unit, behind the 38.5 mm overhang.
    for(const s of side){
      f.box(s*.388,.0,.002,.018,.688,.004,small(round(a.sage,.001)))
      for(const t of side)screw(f,s*.388,t*.307,.004,.0048,a.steel)
    }
    f.box(.211,.274,.001,.139,.05,.002,small(a.brass))
    f.print(.211,.274,.0021,.137,.049,stamp)
    for(const s of side)screw(f,.211+.061*s,.274,.0021,.0034,a.steel)
    f.print(-.21,-.276,.00052,.308,.101,rub[0],0,glaze)
  })
}
