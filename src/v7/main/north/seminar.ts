import * as T from 'three'
import type { Kit } from '../../shared/kit'
import { graphic, fill, type, line, border, circle, stain } from '../../../print'
import { api as a, pi, side, out, up, small, round, barrel, paint, screw, nicks, label, turned, rng } from '../craft/shop'
import { trestle } from '../craft/office'
import { clipboard, penCup, pencil, pile } from '../craft/paper'
import { board } from './board'
import { classSeat, carpetRun } from './seating'
import { pulled } from './seat-plan'
import { graphite, pale, mint } from './ceiling'
import { practice } from './post'
import { rub, oxide } from './wear'

const edge=paint('vinyl',0x6f563c,.52)
const sheet=paint('enamel',0xb5b49b,.51)
const ink='#293f45',stamp='#853d30',blue='#273d62'

// Forms deliberately echo the existing lesson. Blank clocks and pool lines
// are the exercise, never a second story event or a working telephone.
function drill(kind:number){
  const key=['pupil','notes','instructor'][kind]
  return graphic('N-switchboard-'+key,256,332,(g,w,h)=>{
    const tutor=kind===2,notes=kind===1
    fill(g,tutor?'#e8d1a3':notes?'#cdcdb4':'#ded9c0',0,0,w,h)
    type(g,'PORT ALDER BATHS',w/2,21,17,ink,201,'bold serif')
    type(g,'EMERGENCY CALLS',w/2,47,23,ink,203,'bold sans-serif')
    type(g,tutor?'INSTRUCTOR COPY':'OPERATOR PRACTICE',w/2,70,14,stamp,189,'bold monospace')
    line(g,ink,1.6,23,83,w-17,83)
    for(const [j,title] of ['IDENTIFY THE POOL','HOLD THE LINE','RECORD THE TIME'].entries()){
      const y=103+j*44
      border(g,ink,25,y-6,11,11,1)
      type(g,title,45,y,12,ink,183,'bold monospace','left')
      line(g,'#707761',.8,46,y+23,231,y+23)
      if(kind>0&&(j===1||tutor)){
        line(g,blue,1.7,26,y-1,31,y+5)
        line(g,blue,1.8,31,y+5,40,y-13)
      }
    }
    if(notes)type(g,'Stay on the line',128,159,18,blue,143,'pen:dan')
    if(tutor){
      type(g,'ask twice',99,118,18,blue,94,'pen:dan')
      type(g,'No transfer',118,161,19,blue,108,'pen:dan')
      type(g,'operator 06',112,204,19,blue,115,'pen:dan')
    }
    border(g,'#57716b',24,234,208,45,1.1)
    type(g,'POOL',32,245,11,ink,65,'bold monospace','left')
    type(g,'TIME',136,245,11,ink,65,'bold monospace','left')
    line(g,'#57716b',1,126,234,126,278)
    for(const y of [48,166,281])circle(g,'#8f8469',10,y,3.6)
    type(g,'DO NOT TRANSFER 00',w/2,300,14,stamp,w-38,'bold monospace')
    type(g,'TRAINING ROOM   /   04',w/2,318,9,ink,w-28,'monospace')
    stain(g,w,h,.112)
  })
}
const forms=[0,1,2].map(drill)
const profile=paint('enamel',0x71867c,.5)
// The two inside corners originally left a diagonal of 600.75 mm to
// the first row. Clip only the front 216 mm of the demonstrator's desk.
// The union of two strips and two diamonds matches the cut
// outline, including the 45-degree sections on which the traveller slides.
function lectern(k:Kit){
  const w=1.21,d=.385,c=.216
  const xy=[[w,-d],[w,d-c],[w-c,d],[c-w,d],[-w,d-c],[-w,-d]]
  const top=new T.Shape(xy.map(([x,y])=>new T.Vector2(x,y)))
  const slab=new T.ExtrudeGeometry(top,{depth:.05,bevelEnabled:false})
  k.mesh(slab,0,.71,0,{...a.ash,density:93},up)
  k.block(0,.38,0,2*(w-c),.76,2*d,'worktable')
  k.block(0,.38,c*.5,2*w,.76,2*d-c,'lectern-apron')
  for(const s of side){
    k.block(s*(w-c),.38,c-d,c*Math.SQRT2,.76,c*Math.SQRT2,'lectern-return',pi/4)
    const x=1.009*s
    k.box(0,.67,.308*s,2.058,.079,.029,a.sage)
    k.box(x,.238,0,.033,.037,.608,a.rim)
    for(const t of side){
      const z=.302*t
      k.box(x,.3655,z,.042,.697,.042,a.steel)
      k.box(x,.023,z,.049,.046,.049,a.ink)
      k.box(x,.066,z,.044,.022,.044,a.steel)
      k.cyl(x,.669,t*.325,.006,.008,small(a.iron),8,out)
    }
  }
  for(const [j,[x,y]] of xy.entries()){
    const [u,v]=xy[(j+1)%xy.length]
    const yaw=Math.atan2(v-y,u-x)
    k.box((x+u)*.5,.733,-(y+v)*.5,Math.hypot(u-x,v-y),.04,.004,round(edge,.0015),yaw)
  }
}

function table(k:Kit){
  const w=3.78,d=.717
  trestle(k,w,d,.76,a.ash)
  for(const s of side){
    // A bonded impact strip below the laminate and the folded, capped
    // edges of the long steel apron. The mounting bolts seat in that rail.
    k.box(0,.733,s*(d/2+.001),w+.003,.04,.004,round(edge,.0015))
    k.box(s*(w/2+.001),.733,0,.004,.04,d,round(edge,.0015))
    k.box(0,.64,s*(d/2-.096),w-.212,.02,.025,graphite)
    for(const t of side){
      const x=s*(w/2-.104)
      k.box(x,.066,t*(d/2-.083),.044,.022,.044,a.steel)
      k.cyl(x,.669,t*(d/2-.06),.006,.008,small(a.iron),8,out)
    }
  }
  // Clearance to both legs and the horizontal stretcher. The return at
  // the top bears against the rail, independent of the table's laminate.
  k.box(0,.47,.252,3.483,.47,.021,round(mint,.002))
  for(const s of side){
    k.box(1.739*s,.47,.248,.016,.469,.036,profile)
    k.box(0,.47+s*.229,.251,3.477,.014,.032,profile)
    for(const x of [.681,1.664]){
      k.box(s*x,.672,.264,.063,.05,.008,profile)
      k.cyl(s*x,.672,.271,.011,.013,small(a.iron),10,out)
      screw(k,s*x,.672,.278,.006)
    }
  }
}

const baseRing=graphic('N-cup-bottom',84,84,(g,w,h)=>{
  const r=rng(881)
  for(let i=0;i<106;i++){
    const t=.53+r()*5.36,radius=25.6+1.4*r()
    g.beginPath()
    g.arc(w/2,h/2,radius,t,t+.04+.68*r())
    g.strokeStyle=i%3?'#6841204c':'#4b301e35'
    g.lineWidth=.56+r()*1.4
    g.stroke()
    if(i%7===0)circle(g,'#623d2276',w/2+Math.cos(t)*35,h/2+Math.sin(t)*34,2*r()**3)
  }
})
// Rolled paper rim, pinched base, two fading brown stock bands. The cup
// has been lifted and set down again, clear of its earlier water ring.
function cup(k:Kit){
  const paper=paint('paper',0xe4dcc6,.68),kraft=paint('paper',0xa78055,.61)
  turned(k,[0,0,0],[[.027,0],[.03,.002],[.0325,.019],[.039,.072],[.041,.096],[.0428,.098],
    [.0428,.1],[.041,.101],[.039,.1],[.0389,.096],[.028,.014],[.026,.006]],paper,20)
  turned(k,[0,0,0],[[.0331,.021],[.0337,.026]],kraft,20)
  turned(k,[0,0,0],[[.03397,.028],[.0341,.029]],kraft,20)
  turned(k,[0,0,0],[[.0296,.028],[.0304,.034]],paint('paper',0x895639),20)
  // Rolled joint on the wall and a meniscus at the last tide line.
  k.rod(.0304,.004,0,.0413,.096,0,.00064,small(a.paper),5)
  k.cyl(0,.018,0,.0293,.013,paint('plastic',0x433021,.176),20)
  turned(k,[0,0,0],[[.0294,.0255],[.027,.0244]],small(paint('plastic',0x614121,.195)),20)
}

function writingPencil(k:Kit){
  const h=.004
  k.cyl(0,h,0,.004,.148,a.ink,6,out)
  k.cyl(0,h,.078,.004,.011,small(a.steel),10,out)
  for(const z of [.076,.081])k.cyl(0,h,z,.0041,.0006,small(a.rim),10,out)
  k.cyl(0,h,.086,.0036,.005,small(a.red),8,out)
  turned(k,[0,h,-.074],[[.004,0],[.0011,.013]],small(a.manila),6,up)
  turned(k,[0,h,-.087],[[.0011,0],[.00034,.0037]],small(a.blacktop),6,up)
}

function openCase(k:Kit){
  k.box(-.139,.00061,0,.547,.00122,.335,a.lake)
  k.box(-.14,.0013,0,.004,.0015,.332,small(a.iron))
  k.box(-.279,.00191,.002,.214,.0014,.279,a.manila,.004)
  // Two crimped fasteners bite the punched edge inside the folder.
  for(const s of side){
    k.box(-.184,.0035,s*.058,.014,.0015,.064,small(a.steel))
    k.cyl(-.184,.005,s*.082,.004,.002,small(a.brass),8)
  }
}

// Pushed away from the forearm, reassembled in a spare place or laid
// out left-handed. Two copies per desk still face the pupils, never the
// chalkboard. The same exercise and checkboxes are used at all eight.
const worksheets=[
  [-1.12,-.009,.01],[1.183,-.072,-.183],
  [-.187,.108,-.072],[1.224,.059,.093],
  [-1.29,.023,.061],[.655,.032,.174],
  [-1.285,-.045,-.237],[.981,.089,-.13]
]
function desk(k:Kit,s:number,t:number,run:typeof pulled[]){
  table(k)
  const row=(s>0?1:0)+(t>0?2:0)
  for(let i=-1;i<=1;i++){
    const n=3*row+i+1
    const seat=n===9?pulled:{
      x:i*1.2,z:-.683-.104*Math.sin(i+t+s)**2,yaw:pi+.117*Math.sin(i*3+t+s)
    }
    classSeat(k,n,seat)
    run.push({x:3.38*s+seat.x,z:2.7*t+seat.z,yaw:seat.yaw})
    if(!i)continue
    const [x,z,angle]=worksheets[2*row+(i>0?1:0)]
    k.group(x,.76,z,pi+angle,q=>{
      const form=forms[n===2||n===9?1:0]
      if(n===9||n===5)clipboard(q,0,0,0,0,form)
      else{
        const h=[.009,0,.006,.019,0,0,.016,0,.029,.012,0,.011][n]
        if(n===8)openCase(q)
        const base=n===8?.00122:0
        pile(q,0,base,0,n,h,form)
        q.group(0,base+.003+h,0,.083*Math.sin(n*5.7)+.027*Math.cos(n),f=>{
          f.rod(-.089,.0008,-.134,-.078,.0008,-.134,.00061,small(a.steel),5)
        })
      }
      if(n!==3&&n!==6){
        const dx=n===2||n===11?-.207:.208
        const rotation=n===9?.593:n===2?-.744:n===8?1.172:.24+.389*Math.sin(n*2.75)
        if(n===9)q.group(dx,0,-.026,rotation,writingPencil)
        else pencil(q,n===8?.263:dx,0,.086*Math.cos(3*n),rotation,n===8||n===11?a.red:a.ink)
      }
      if(n===2||n===8)rub(q,.057,.0006,.228,.26,.082,true)
      if(n===9){
        q.print(-.211,.00065,-.091,.092,.092,baseRing,up,{mat:'trace',rough:.868,color:0xffffff})
        for(let i=0;i<3;i++)q.box(.002,.01+i*.0016,.148,.2196,.0005,.0007,small(a.abs))
        q.group(-.274,0,-.149,0,cup)
      }
    })
  }
  if(row===1||row===2)nicks(k,1.492*s,.739,.361,.162,6842+row,small(a.ash))
}

const notice=graphic('N-vacated-pinboard',160,228,(g,w,h)=>{
  // Sunbleached paint stops at the outline of a removed wall notice.
  fill(g,'#82765b2b',11,10,w-22,h-20)
  fill(g,'#66583c4a',10,10,w-20,2)
  for(const x of [16,w-16])for(const y of [18,h-17]){
    fill(g,'#ad986d74',x-7,y-11,13,22)
    circle(g,'#52402dba',x,y,1.66)
    circle(g,'#efe5cba8',x+1,y-1,.61)
  }
  for(const i of [0,1,2]){
    line(g,'#624b3733',.9,12,29+5*i,11,55+13*i)
    line(g,'#8d714c41',1.2,127+3*i,h-12,129+3*i,h-4)
  }
})
function decommissioned(k:Kit){
  // The V7H west leaf is unfinished and sealed. No jamb cut or doorway.
  k.box(0,1.115,-.051,1.612,2.23,.035,graphite)
  k.box(0,1.117,0,1.524,2.197,.092,a.ash)
  k.box(0,.088,.056,1.478,.144,.021,a.iron)
  for(const s of side){
    k.box(.79*s,1.132,.013,.079,2.264,.118,pale)
    for(const y of [.032,.145])screw(k,s*.716,y,.067,.004)
    k.box(.79*s,.144,.071,.081,.288,.011,a.steel)
  }
  for(const h of [.347,1.146,1.976])barrel(k,-.752,h,.065,.113,.008)
  k.box(0,2.251,.012,1.643,.076,.118,pale)
  k.box(.647,.998,.049,.094,.237,.008,sheet)
  for(const h of [.902,1.094])screw(k,.647,h,.053,.004)
  k.box(0,1.6,.051,.616,.174,.011,round(a.trim,.003))
  k.print(0,1.6,.0586,.592,.158,label('OUT OF SERVICE','','#834735','#d3cca9',208,53))
  for(const s of side)screw(k,s*.287,1.6,.0584,.004,a.brass)
  oxide(k,-.418,.023,.067,.358,.037,3)
  k.print(1.356,1.531,-.066,.437,.619,notice,0,{mat:'trace',color:0xffffff,rough:.92})
}

export function training(b:Kit){
  board(b)
  const front:typeof pulled[]=[],rear:typeof pulled[]=[]
  for(const s of side)for(const t of side)b.group(3.38*s,0,2.7*t,0,k=>desk(k,s,t,t>0?front:rear))
  carpetRun(b,front)
  carpetRun(b,rear)
  b.group(0,0,3.975,0,q=>{
    lectern(q)
    practice(q)
    pile(q,-.163,.76,-.016,1,.041,forms[2])
    penCup(q,.766,.76,.071)
    rub(q,.618,.7607,.237,.227,.082,true)
  })
  b.group(-5.482,0,0,pi/2,decommissioned)
}
