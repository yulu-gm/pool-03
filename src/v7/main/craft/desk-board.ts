// The desk keeps smaller visitors' checks than the staff plate in 05.
// Each one sits on a real pin, with its weight on the inside of the eye.
// All sizes in m. The back of the 70 mm cabinet bears against the wall.
import type { Kit } from '../../shared/kit'
import { graphic, type, line, circle } from '../../../print'
import { api as a, side, paint, out, round, small, ring, screw, skin, rng, label } from './shop'
import { drape, checkIn } from './paper'

const oxidised=small(paint('brass',0x815735,.44))
const gilt=small(paint('brass',0xd5ae6c,.33))
const bronzeTip=small(a.brass)
const dark=small(paint('enamel',0x362e25,.36))
// Use the same ten punches for the rail and the hanging check. Engraving
// and brushing leave the specular brass visible between the impressions.
const digits=Array.from({length:10},(_,i)=>graphic('reception-digit-'+i,24,36,(g,w,h)=>{
  type(g,String(i),w/2+1,h/2+1,34,'#eac681',w-2,'bold serif')
  type(g,String(i),w/2,h/2,34,'#332313',w-2,'bold serif')
}))
const face=graphic('reception-check',112,124,(g,w,h)=>{
  for(const s of [1,-1]){
    const c=s===1?'#e1bf80':'#432e19',x=w*.5+s*.46
    type(g,'POOL   03',x,21+s*.48,15,c,w-13,'bold serif')
    type(g,'VISITOR',x,110+s*.48,13,c,w-29,'bold serif')
    for(const y of [34,95])line(g,c,1.6,12,y+s*.58,w-12,y+s*.58)
  }
})
const wear=graphic('reception-check-wear',71,55,(g,w,h)=>{
  const r=rng(7713)
  for(let i=0;i<48;i++){
    const x=r()**2*w,y=r()*h
    line(g,i%3?'#8563328c':'#dcbd8683',.35+r()*.82,x,y,x+1+r()*15,y+.32)
  }
  for(let i=0;i<137;i++){
    const x=11+r()**3*20,y=h*(.3+r()*.44)
    circle(g,i%5?'#77552ca8':'#455748ba',x,y,r()**2*1.29)
  }
})
function serial(b:Kit,x:number,y:number,z:number,n:number,w:number,h:number){
  for(const [i,d] of [0,Math.floor(n/10),n%10].entries())
    b.print(x+(i-1)*w,y,z,w,h,digits[d])
}

function visitor(b:Kit,n:number){
  const pressed=paint('brass',[0xb89350,0xb08948,0xb89558,0xc29859,0xb49250][n%5],.27+.044*(n%4))
  skin(b,[0,0,0],[[.102,.122,.007,-.0035],[.106,.126,.009,-.002],
    [.106,.126,.009,.002],[.102,.122,.007,.0035]],pressed,0,3)
  skin(b,[0,0,0],[[.098,.115,.006,.0034],[.096,.113,.005,.0048]],
    small(paint('brass',[0xb98748,0xce9d57,0xc5a163,0xbf9453,0xd1aa6c][n%5],.35+.035*(n%4))),0,2,'last')
  b.print(0,-.001,.0051,.091,.102,face)
  serial(b,0,-.003,.00537,n,.024,.038)
  const seed=rng(n*707),s=n%2?1:-1
  b.print(.022*s,seed()*.06-.03,.00568,.041+seed()*.009,.027+seed()*.01,wear,
    [0,0,(s>0?Math.PI:0)+(seed()-.5)*.4],{mat:'trace',color:0xffffff})
  // The rolled tongue goes *over* the ring. Leave half a millimetre
  // between the check's top edge and the bottom of its wire loop.
  ring(b,[0,.0841,.002],.018,.0026,a.brass,0,16)
  b.box(0,.062,.0058,.011,.015,.002,oxidised)
  b.box(0,.064,-.002,.011,.011,.002,oxidised)
  b.box(0,.0703,.0019,.011,.0016,.0098,oxidised)
  b.cyl(0,.059,.007,.004,.002,gilt,10,out)
}
export function issueBoard(b:Kit){
  b.box(0,0,0,1.876,1.116,.07,a.walnut)
  b.box(0,0,.03875,1.806,1.038,.0075,paint('fabric',0x38453d))
  for(const s of side){
    b.box(s*.922,0,.0575,.038,1.113,.045,round(a.oak,.002))
    b.box(0,s*.538,.0575,1.806,.038,.045,round(a.oak,.002))
    for(const t of side)screw(b,s*.922,t*.514,.08,.006,a.brass)
  }
  b.box(.008,.435,.045,.913,.112,.005,dark)
  b.print(.008,.435,.0478,.896,.096,label('VISITORS   /   BRASS CHECKS','','#1e312c','#ddc48a',432,52))
  for(const s of side)screw(b,.008+s*.438,.435,.0475,.004,a.brass)
  drape(b,[-.618,.006,.043],.307,.395,checkIn,[0,0,.053],.022,true)
  b.cyl(-.63,.18,.046,.002,.012,small(a.steel),8,out)
  b.cyl(-.63,.18,.044,.011,.002,a.red,11,out)
  b.cyl(-.63,.18,.052,.006,.015,a.red,10,out)
  b.cyl(-.63,.18,.06,.009,.003,a.red,10,out)
  b.print(-.608,-.302,.0429,.323,.119,label('RETURN TO 05','BEFORE LEAVING','#b6a482','#493725'))
  for(let j=0;j<3;j++){
    const y=.299-.262*j
    b.box(.205,y-.005,.0495,1.184,.068,.014,round(a.oak,.002))
    for(const s of side)screw(b,.205+s*.572,y-.005,.0565,.005,a.brass)
    for(let i=0;i<8;i++){
      const x=-.298+i*.144,n=31+j*8+i
      b.box(x,y,.058,.087,.034,.003,oxidised)
      b.box(x,y,.06,.082,.029,.001,gilt)
      serial(b,x,y,.0608,n,.015,.024)
      const peg=y-.027
      b.cyl(x,peg,.058,.0068,.004,oxidised,9,out)
      b.cyl(x,peg,.072,.0036,.031,a.brass,8,out)
      b.rod(x,peg,.086,x,peg+.008,.093,.0036,a.brass,8)
      b.ball(x,peg+.008,.093,.00355,bronzeTip,8)
      if([33,35,37,41,44,46,48,52].includes(n))continue
      b.group(x,peg-.0118-.0841,.07,.19*Math.cos(4*n),q=>visitor(q,n))
    }
  }
}
