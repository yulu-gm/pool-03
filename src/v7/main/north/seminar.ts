import * as T from 'three'
import type { Kit } from '../../shared/kit'
import { graphic, fill, type, line, border, circle, stain } from '../../../print'
import { api as a, pi, side, out, up, small, round, barrel, paint, screw, nicks, label } from '../craft/shop'
import { trestle, seat } from '../craft/office'
import { penCup, pencil, pile } from '../craft/paper'
import { board } from './board'
import { graphite, pale, mint } from './ceiling'
import { practice } from './post'
import { rub, oxide, waterRing } from './wear'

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

function desk(k:Kit,s:number,t:number){
  table(k)
  const row=(s>0?1:0)+(t>0?2:0)
  for(let i=-1;i<=1;i++){
    const n=3*row+i+1
    seat(k,i*1.2,-.683-.104*Math.sin(i+t+s)**2,pi+.117*Math.sin(i*3+t+s),i===0?a.moss:a.teal,false)
    if(!i)continue
    // Students look towards +Z. Their reading edge is on the opposite
    // side of the desk from the demonstrator's copy.
    k.group(i*1.2,0,-.022,pi+.047*Math.sin(n*3.35),q=>{
      const h=.008+.004*(n%3)
      pile(q,0,.76,0,n,h,forms[n===2||n===9?1:0])
      q.group(0,.763+h,0,.083*Math.sin(n*5.7)+.027*Math.cos(n),f=>{
        f.rod(-.089,.0008,-.134,-.078,.0008,-.134,.00061,small(a.steel),5)
      })
      const left=n===3?-1:1
      pencil(q,left*(.198+.017*Math.sin(n)),.76,.05*Math.cos(3*n),.24+.389*Math.sin(n*2.75),n===3||n===11?a.red:a.ink)
      if(n===2||n===8)rub(q,.057,.7606,.228,.26,.082,true)
      if(n===9)waterRing(q,-.221,.76065,-.109,.155,0)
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
  for(const s of side)for(const t of side)b.group(3.38*s,0,2.7*t,0,k=>desk(k,s,t))
  b.group(0,0,3.975,0,q=>{
    lectern(q)
    practice(q)
    pile(q,-.163,.76,-.016,1,.041,forms[2])
    penCup(q,.766,.76,.071)
    rub(q,.618,.7607,.237,.227,.082,true)
  })
  b.group(-5.482,0,0,pi/2,decommissioned)
}
