import { graphic, type, line, fill, circle } from '../../../../print'
import type { Kit } from '../../../shared/kit'
import { api as a, pi, side, up, paint, small, turned, screw, rng, tube, ring, label } from '../shop'
import { drape, stockForm, pencil } from '../paper'
import { mug } from '../breakroom'
import { trace } from '../registry'
import { glaze, rub, tape } from './wear'

const slate=graphic('v7-wiped-slate',561,300,(g,w,h)=>{
  const r=rng(144),chalk='pen:gate'
  fill(g,'#38463b',0,0,w,h)
  g.save()
  g.scale(w/367,h/196)
  // July 1998 started on a Wednesday. A trace of yesterday’s rota remains
  // below several passes of the felt. The replacement shift is on the 18th.
  for(let i=0;i<6;i++)line(g,'#eee6c144',1.35,77,48+23*i,351,46+23*i)
  for(let i=0;i<7;i++)line(g,'#eee6c13a',1.7,116+34*i,39,117+34*i,171)
  for(let day=1;day<=31;day++){
    const idx=day+2,x=91+34*(idx%7),y=55+23*Math.floor(idx/7)
    if(day===18)continue
    if(r()<.82||day===17)type(g,''+day,x,y,10,'#efe7c78c',21,chalk)
    if(r()<.66)line(g,'#d9e0c34a',1,x-3,y+6,x+14+r()*7,y+5-r()*3)
  }
  for(let i=0;i<74;i++){
    const x=36+r()*233,y=19+r()*163
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+47,y-18*r(),x+109*r(),y+r()*24-13)
    g.strokeStyle=i%3?'#bcb6970d':'#203a2d4a';g.lineWidth=2+r()*19;g.stroke()
  }
  type(g,'JULY',42,27,21,'#e2d9aed8',57,chalk)
  line(g,'#cdcba49d',2,14,38,75,35)
  for(const [i,d]of [...'SMTWTFS'].entries())type(g,d,99+34*i,36,12,'#ddd9b097',20,chalk)
  g.beginPath();g.ellipse(303,103,13,9,-.2,0,pi*1.86)
  g.lineWidth=1.7;g.strokeStyle='#d7bc77b8';g.stroke()
  type(g,'18',304,102,14,'#f6e4b5',25,chalk)
  type(g,'04',34,112,15,'#e3dabfba',28,'pen:dan')
  type(g,'6.40',46,130,15,'#e3dabfba',59,'pen:dan')
  for(let i=0;i<94;i++)line(g,'#f7e3ab22',r()*2+1,r()*367,196-r()*6,r()*367,196-r()*5)
  g.restore()
  for(let i=0;i<1270;i++)circle(g,'#efebd132',r()*w,(1-r()**1.52)*h,.16+r()*.77)
})

function board(b:Kit){
  b.box(0,0,.025,2.139,1.174,.05,a.walnut)
  b.print(0,0,.051,2.073,1.113,slate)
  for(const s of side){
    b.box(s*1.056,0,.049,.039,1.184,.036,a.oak)
    b.box(0,s*.571,.051,2.071,.034,.032,a.oak)
    for(const t of side)screw(b,s*1.056,t*.502,.067,.007,a.brass)
  }
  b.box(0,-.563,.086,1.662,.019,.073,a.iron)
  b.box(0,-.549,.12,1.664,.013,.011,a.steel)
  b.box(.487,-.54,.093,.148,.027,.042,a.rim)
  b.box(.487,-.519,.093,.15,.016,.044,a.oak)
  b.box(.487,-.535,.115,.146,.006,.001,small(a.ink))
  const rand=rng(481)
  for(let i=0;i<11;i++){
    const r=.0007+.0019*rand()
    b.cyl(.1+rand()*.38,-.5535+r*.5,.108-rand()*.015,r,r,small(a.crock),5)
  }
  for(let i=0;i<3;i++)b.cyl(.196-i*.102,-.547,.092+i*.006,.006,.081-.012*i,small(a.crock),8,[0,.073*i,pi/2])
}

function carafe(b:Kit){
  const steel=paint('steel',0xaba99a,.31)
  turned(b,[0,0,0],[[0,0],[.083,0],[.087,.018],[.087,.253],[.083,.272],[.07,.282],[0,.282]],steel,25)
  for(const y of [.014,.248])b.cyl(0,y,0,.088,.027,a.blacktop,25)
  b.cyl(0,.29,0,.078,.068,a.blacktop,23)
  b.cyl(0,.332,0,.056,.021,a.iron,20)
  b.cyl(0,.345,0,.05,.015,a.blacktop,20)
  tube(b,[[0,.304,.059],[0,.307,.103],[0,.299,.126],[0,.262,.126]],.014,a.blacktop,9)
  b.cyl(0,.258,.126,.014,.013,a.steel,12)
  tube(b,[[.074,.266,0],[.119,.26,0],[.128,.214,0],[.115,.11,0],[.077,.094,0]],.012,a.blacktop)
  b.print(0,.193,.0878,.061,.029,label('COFFEE','','#773923','#dfd3ac',72,31))
}

function binder(b:Kit){
  for(const s of side){
    const x=.133*s
    b.box(x,.003,0,.261,.006,.318,a.lake)
    b.box(x,.018,0,.231,.024,.289,s<0?a.manila:a.paper)
    drape(b,[x,.0307,0],.214,.278,stockForm(s+1),up,.003)
  }
  b.box(0,.008,0,.021,.016,.32,small(a.rim))
  for(const z of [-.108,0,.108])ring(b,[0,.022,z],.021,.0018,small(a.steel),0,13)
  b.box(.255,.023,.089,.035,.001,.045,a.manila)
  b.box(.253,.015,.032,.034,.001,.042,a.carbon)
}

export function conference(b:Kit){
  b.group(-18.8,1.701,7.974,pi/2,board)
  b.group(-15.18,.828,8.386,0,k=>{
    k.group(.302,0,.058,-.39,carafe)
    k.group(.688,0,-.392,pi+.116,binder)
    k.group(-1.281,0,-.291,-.128,q=>drape(q,[0,.001,0],.216,.28,stockForm(3),up,.012))
    pencil(k,1.44,0,-.327,-.27,a.blacktop)
    pencil(k,-.968,0,.247,.776)
    mug(k,.112,0,.304,a.crock,false)
    trace(k,-.202,0,.419,true)
    trace(k,1.329,0,-.533,true)
    k.print(.627,.00076,-.021,.28,.057,rub[0],up,glaze)
    k.print(2.064,.0009,-.558,.319,.07,rub[1],up,glaze)
  })
}

export function pinboard(b:Kit){
  // The freestanding panel is seated on a riveted cove. Keep both ends
  // within the full width of the original plinth, clear of the rear route.
  b.group(-.12,0,9.067,0,k=>{
    k.box(0,.074,0,5.097,.148,.259,a.rim)
    k.box(0,.15,0,5.11,.007,.266,a.steel)
    for(const s of side){
      k.box(s*2.533,1.25,.118,.016,2.192,.008,small(a.iron))
      k.box(0,.801,s*.126,5.075,.069,.018,a.oak)
      for(const x of [-2.33,-.87,.87,2.33])k.group(x,0,s*.135,s>0?0:pi,q=>screw(q,0,.801,0,.006))
      k.box(s*1.837,1.533,.191,.017,.944,.01,a.iron)
      for(const y of [1.163,1.897])screw(k,s*1.837,y,.196,.006)
    }
    k.print(.963,.786,.136,.58,.029,rub[1],0,glaze)
    k.print(-1.33,.223,.118,.506,.117,rub[0],[0,0,.028],glaze)
  })
}

export function payments(b:Kit){
  b.group(-25.2,0,10.67,0,k=>{
    for(const s of side)k.group(0,0,0,s>0?0:pi,q=>{
      q.box(0,1.121,1.301,5.423,.044,.005,a.oak)
      for(const x of [-2.411,0,2.411]){
        q.box(x,.921,.727,.033,.288,.042,a.iron)
        q.box(x,1.052,.918,.034,.043,.394,a.iron)
        q.rod(x,.789,.746,x,1.034,1.075,.011,small(a.steel),6)
      }
      for(let i=0;i<4;i++){
        const x=(i-1.5)*1.223
        q.print(x,1.1867,1.012,.348,.21,rub[i%2],up,glaze)
        for(const t of side){
          q.box(x+t*.148,1.959,.868,.045,.016,.0016,small(a.manila),[0,0,-t*.31])
          q.cyl(x+.166*t,1.187,1.132,.004,.0018,small(a.iron),6)
        }
        if(i===1||i===3)q.print(x+(i===1?-.306:.291),1.574,.8655,.261,.362,tape,[0,0,-.054*i],glaze)
      }
      q.print(.59,1.119,1.3047,.557,.038,rub[0],0,glaze)
      q.print(1.856,.306,.706,.437,.092,rub[1],[0,0,-.026],glaze)
      if(s<0)pencil(q,.346,1.168,1.12,.226,a.walnut)
      else trace(q,1.543,1.168,1.046,true)
    })
  })
}
