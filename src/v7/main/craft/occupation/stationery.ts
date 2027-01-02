import { graphic, fill, line, type, stain, border, barcode, circle } from '../../../../print'
import type { Kit } from '../../../shared/kit'
import { api as a, small, paint, pi, side, out, up, screw, label, round, turned, rng } from '../shop'
import { drape, stockForm, pencil } from '../paper'
import { glaze, moved, tape, rub, touch, split } from './wear'

const dial=graphic('pa-quartz-dial',219,219,(g,w,h)=>{
  const mid=w*.5
  g.beginPath();g.arc(mid,mid,mid,0,2*pi);g.clip()
  const grad=g.createRadialGradient(mid,mid*1.12,mid*.53,mid,mid*1.05,mid*1.02)
  grad.addColorStop(0,'#e5dcbf');grad.addColorStop(.7,'#ded4b8');grad.addColorStop(1,'#968869')
  g.fillStyle=grad;g.fillRect(0,0,w,h)
  for(let i=0;i<60;i++){
    const a=i*pi/30,dx=Math.sin(a),dy=-Math.cos(a),n=i%5===0
    const r=n?88:95
    line(g,'#352f2b',n?3.4:1.35,mid+dx*101,mid+dy*101,mid+dx*r,mid+dy*r)
    if(n)type(g,String(i/5||12),mid+dx*73,mid+dy*73,24,'#282623',30)
  }
  type(g,'QUARTZ',mid,141,8.3,'#514d3f',42,'bold monospace')
  stain(g,w,h,.064)
})

// A snap-in crystal over a raised dial. The three shafts nest from the
// broad hour hand to the red seconds hand. The stopped hands carry the
// same 11:10:32 reading as the clock at the other end of the building.
export function clock(b:Kit){
  const dark=paint('plastic',0x393a34,.35),edge=small(paint('steel',0x837b64,.37))
  b.cyl(0,0,.008,.162,.016,a.rim,32,out)
  b.cyl(0,0,.0325,.202,.035,dark,56,out)
  b.print(0,0,.0503,.386,.386,dial)
  turned(b,[0,0,0],[[.199,.011],[.207,.013],[.211,.018],[.212,.023],[.212,.065],
    [.211,.072],[.208,.076],[.205,.078],[.196,.078],[.192,.077],
    [.19,.073],[.19,.069],[.191,.065],[.191,.047]],dark,64,out)
  turned(b,[0,0,0],[[.195,.078],[.194,.0783],[.192,.0773],[.191,.076]],edge,64,out)
  turned(b,[0,0,0],[[.212,.027],[.2126,.028],[.2126,.03],[.212,.031]],small(a.ink),56,out)
  for(const t of [-1,1]){
    b.cyl(t*.108,-.146,.0075,.011,.015,small(a.ink),10,out)
    b.box(t*.202,-.042,.035,.009,.021,.033,small(a.blacktop),[0,0,-t*.205])
  }
  b.cyl(0,0,.056,.012,.011,small(a.iron),14,out)
  const second=32,minute=10+second/60,hour=11+minute/60
  for(const [i,t] of [hour/12,minute/60,second/60].entries()){
    const angle=t*2*pi,x=Math.sin(angle),y=Math.cos(angle),plane=.055+i*.004
    const arm=[.091,.129,.176][i],tail=i===2?.051:.013,w=[.014,.0095,.0026][i]
    b.box(x*(arm-tail)/2,y*(arm-tail)/2,plane,w,arm+tail,.0017,
      small(i===2?a.red:a.blacktop),[0,0,-angle])
    if(i===2)b.cyl(-x*.049,-y*.049,plane,.0068,.002,small(a.red),14,out)
  }
  b.cyl(0,0,.062,.007,.008,small(a.brass),18,out)
  b.cyl(0,0,.0668,.0045,.002,small(a.red),16,out)
  turned(b,[0,0,0],[[0,.076],[.093,.075],[.157,.072],[.1908,.068],
    [.191,.07],[.157,.074],[.093,.077],[0,.078]],small(paint('glass',0xc2c3a9,.122)),48,out)
}

export function boxFile(b:Kit,x:number,y:number,z:number,turn:number,id:number){
  const stock=paint('paper',id%2?0xb49b71:0xc2b494)
  const record=graphic('v7-stores-'+id,125,63,(g,w,h)=>{
    fill(g,'#dbd5b8',0,0,w,h)
    border(g,'#474d3b',3,3,w-6,h-6,1)
    type(g,['ADMISSIONS','ARCHIVE','STAFF'][id],62,15,14,'#4d4838',105,'bold serif')
    type(g,['Jul. 97','1992–94','1995'][id],60,30,14,'#2e4a61',94,'pen:gate')
    barcode(g,17,40,91,14,133+id)
    stain(g,w,h,.2)
  })
  b.group(x,y,z,turn,k=>{
    k.box(0,.136,0,.417,.272,.335,round(stock,.003))
    k.box(.001,.27,0,.432,.064,.351,round(a.manila,.003),-.008)
    k.box(.004,.303,0,.047,.002,.345,small(a.stone))
    k.box(.004,.274,.176,.047,.055,.002,small(a.stone))
    k.box(.004,.17,.168,.047,.134,.002,small(a.stone))
    k.print(-.099,.114,.169,.147,.074,record,[0,0,.061])
    for(const s of side)k.group(s*.2085,0,0,s*pi/2,q=>{
      q.box(0,.171,.001,.106,.027,.002,small(a.trim))
      q.box(0,.187,.004,.105,.006,.009,small(a.manila))
    })
    k.print(.071,.033,.168,.243,.042,rub[id%2],0,glaze)
  })
}

function stapler(b:Kit){
  b.box(0,.007,0,.041,.014,.146,round(a.blacktop,.004))
  b.box(0,.016,.051,.031,.004,.029,small(a.steel))
  b.box(0,.022,-.048,.035,.026,.033,a.iron)
  b.cyl(0,.029,-.048,.005,.041,small(a.nickel),9,[0,0,pi/2])
  b.box(0,.035,.008,.029,.013,.139,a.steel,[-.13,0,0])
  b.box(0,.044,.007,.039,.017,.144,round(a.red,.006),[-.13,0,0])
  b.print(0,.054,.013,.021,.052,label('12','','#7e3123','#dec697',32,35),[-pi/2-.13,0,0])
}

const bleed=graphic('v7-double-stamp',129,57,(g,w,h)=>{
  const r=rng(481)
  g.save();g.translate(63,27);g.rotate(.084)
  border(g,'#9e4926ad',-47,-12,94,24,2)
  type(g,'ADMITTED',0,0,15,'#9a3425ab',84,'bold serif')
  g.restore()
  g.globalCompositeOperation='destination-out'
  for(let i=0;i<180;i++)circle(g,'#ffffffba',r()*w,r()*h,r()*3)
  g.globalCompositeOperation='source-over'
  for(let i=0;i<23;i++)circle(g,'#862621bf',r()*w,r()*h,.25+r()*1.6)
})

// Brushed and dragged *along* the travel of the clipboard. Use steel
// highlights on the nickel, the ochre scuffs stay on the timber edges.
const abraded=graphic('reception-tray',116,60,(g,w,h)=>{
  const r=rng(117)
  for(let j=0;j<111;j++){
    const x=w*(.13+.74*r()),y=h*(.19+.38*r()),d=(r()**2*17+3)*(j%3?.82:1)
    const angle=(r()-.5)*.19
    line(g,j%3?'#453f3031':'#fcf3d43e',.22+r()*.77,x,y,x+d*angle,y+d)
  }
})
export function registry(b:Kit){
  b.group(-5.8,2.138,3.462,-pi/2,clock)
  b.group(-5.8,0,0,-pi/2,k=>{
    split(k,2.65,.571,0,.618)
    k.print(4.834,.881,.0012,.642,.129,rub[0],[0,0,-.034],glaze)
  })
  b.group(-9.126,0,5.9,pi,k=>{
    k.print(.156,1.612,.001,.825,.613,moved,0,glaze)
    split(k,.414,.734,0,.733)
    for(let i=0;i<4;i++)k.print(1.077-i*.76,.794+Math.sin(i)*.045,.001,.434,.092,rub[i%2],[0,0,.042*Math.cos(i*7)],glaze)
  })
  boxFile(b,-9.683,1.72,-3.02,.081,0)
  boxFile(b,-9.214,1.72,-3.047,-.051,2)
  for(let i=0;i<3;i++)b.print(-10.14+1.19*i,.286+.385*i,-2.663,.307,.146,touch,0,glaze)
  b.group(-15.01,1.1085,-.4,0,k=>{
    // Old rates sheet on the pane to the right of the active pass slot.
    k.print(1.222,.517,-.0377,.392,.444,tape,[0,0,.06],glaze)
    k.print(-.499,-.224,.557,.469,.074,rub[0],0,glaze)
    k.print(1.134,-.56,.557,.391,.097,rub[1],[0,0,-.14],glaze)
    k.print(.639,-.052,.5944,.419,.033,rub[1],0,glaze)
    // Scuffed where a visitor leans over the ledge. Darker at the
    // rolled edge and at the right end of the clerk's drawer pull.
    k.print(-.078,.00046,.529,.342,.086,touch,up,glaze)
    k.print(.142,.00039,.544,.171,.043,rub[0],up,glaze)
    k.print(-.417,.01345,.042,.28,.161,abraded,up,{...glaze,rough:.85})
    k.print(-.553,-.4405,-.8736,.138,.062,touch,pi,glaze)
    k.print(.337,-.3132,-.858,.379,.094,touch,up,glaze)
    k.print(1.332,.00043,.484,.211,.075,touch,up,glaze)
    k.print(.837,.00082,.504,.113,.051,bleed,up,glaze)
    k.group(-.687,0,-.392,-.27,stapler)
    pencil(k,-1.523,0,.276,.263,a.blacktop)
    // One carbon duplicate fell behind the tray. Its curl stays well below
    // the staff's only sight line through the pass slot.
    k.group(-.462,-.3135,-.719,pi-.19,q=>drape(q,[0,.001,0],.216,.279,stockForm(2),up,.006))
  })
  // The rolled steel returns at the short ends of the standing desks.
  for(const [x,z] of [[-9.27,-.42],[15.92,12.38]])for(const s of side){
    b.group(x+s*1.231,0,z,pi*s/2,k=>{
      k.box(0,.804,.002,1.131,.018,.004,small(a.iron))
      k.box(0,.784,.002,1.132,.022,.005,small(a.sage))
      for(const t of side)for(const y of [.242,.751])screw(k,.513*t,y,0,.006)
      k.print(.126,.283,.0012,.53,.104,rub[0],[0,0,.037],glaze)
      if(s===-1){
        k.print(-.294,.689,.0013,.212,.099,label('PORT ALDER','PROPERTY  /  27','#bba77c','#373525',125,61))
        k.print(.263,.601,.001,.335,.263,tape,[0,0,-.063],glaze)
      }
    })
  }
}
