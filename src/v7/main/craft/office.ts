import type { Kit } from '../../shared/kit'
import { rooms } from '../../shared/world'
import { api as a, side, up, along, paint, round, small, bail, screw, pi, label, nicks, turned, skin, tube } from './shop'
import { pile, penCup, pencil, stockForm } from './paper'
import { glazing, signIn, clerkShelf, cardRack } from './desk-counter'
import {benchEdge} from './bench'
import { terminal } from './machines'
import { visitorPhone } from './desk-line'
import { issueBoard } from './desk-board'
import { station, mail } from './typing'
import { files } from './storage'
import { proofTerminal } from './duplicating'
import { stamp, trace } from './registry'

export function seat(b:Kit,x:number,z:number,yaw=0,cover=a.teal,swivel=true){
  b.group(x,0,z,yaw,k=>{
    const frame=swivel?a.rim:a.steel
    k.block(0,.479,.004,.55,.958,.562,'chair')
    if(swivel){
      k.cyl(0,.202,0,.041,.25,frame,10)
      k.cyl(0,.317,0,.027,.149,a.nickel,11)
      k.box(0,.39,0,.238,.044,.186,frame)
      for(let j=0;j<5;j++){
        k.group(0,0,0,j*2*pi/5,q=>{
          q.box(0,.092,.138,.034,.044,.277,frame,[.131,0,0])
          q.cyl(0,.063,.252,.012,.052,a.steel,8)
          q.cyl(0,.034,.258,.034,.054,a.ink,10,along)
        })
      }
      tube(k,[[0,.39,.057],[0,.388,.176],[0,.398,.219],[0,.485,.244],[0,.737,.28]],.022,frame,12)
      skin(k,[0,.761,.261],[[.27,.153,.042,0],[.239,.113,.044,.034],[.174,.088,.042,.039]],
        frame,[.124,0,0])
      k.rod(-.046,.381,-.041,-.216,.36,-.072,.008,a.nickel,8)
      k.cyl(-.23,.36,-.072,.016,.07,a.ink,9,along)
      for(const s of side)screw(k,s*.08,.761,.302,.006)
    }else{
      for(const s of side){
        k.box(.227*s,.418,0,.022,.03,.422,frame)
        for(const t of side){
          k.rod(.224*s,.418,.182*t,.238*s,.016,.222*t,.013,frame,8)
          k.cyl(.238*s,.014,.222*t,.016,.028,a.ink,8)
        }
        k.rod(.207*s,.419,.207,.207*s,.87,.277,.015,frame,10)
        for(const y of [.65,.837])screw(k,.207*s,y,.256+(y-.65)*.156,.006)
      }
    }
    // The seat compresses toward the centre. A welt follows the stitched
    // edge where the front panel meets the boxing strip.
    const thread=cover===a.teal?paint('vinyl',0x344e45):paint('fabric',0x585842)
    skin(k,[0,.395,-.012],[[.386,.328,.066,0],[.476,.434,.081,.016],[.489,.455,.087,.033]],a.rim)
    skin(k,[0,.418,-.012],[[.468,.416,.079,0],[.508,.476,.084,.013],[.519,.49,.093,.044],
      [.514,.49,.094,.067],[.491,.467,.104,.083],[.423,.422,.123,.093],[.327,.289,.113,.089],
      [.188,.156,.072,.083]],cover)
    skin(k,[0,.418,-.012],[[.515,.491,.093,.053],[.52,.495,.092,.055],[.519,.492,.093,.058]],
      small(thread),up,3,false)
    skin(k,[0,.752,.215],[[.461,.331,.065,.025],[.457,.321,.068,.045],[.418,.299,.07,.051]],
      swivel?a.blacktop:thread,[.124,0,0])
    skin(k,[0,.752,.215],[[.472,.326,.067,-.031],[.511,.373,.077,-.018],[.515,.38,.078,0],
      [.499,.362,.071,.021],[.461,.331,.065,.026]],cover,[.124,0,0])
    skin(k,[0,.752,.215],[[.511,.372,.073,-.021],[.517,.377,.078,-.018],[.514,.376,.078,-.015]],
      small(thread),[.124,0,0],3,false)
    // Upholstery wraps over the returned lip and curves into the lumbar
    // support. +Z on this cheek points towards a seated visitor.
    skin(k,[0,.752,.215],[[.471,.325,.067,.03],[.422,.285,.091,.042],
      [.294,.189,.071,.051],[.161,.126,.05,.041]],cover,[.124,pi,0])
  })
}
export function trestle(k:Kit,w:number,d:number,h=.792,finish=a.formica){
  k.box(0,h-.025,0,w,.05,d,{...round(finish,.005),contact:w>4.6?116:w>2.4?98:undefined})
  k.block(0,h*.5,0,w,h,d,'worktable')
  for(const s of side){
    const x=s*(w/2-.104)
    for(const t of side){
      const z=t*(d/2-.083)
      k.box(x,(h-.063)/2+.017,z,.042,h-.063,.042,a.steel)
      k.box(x,.023,z,.049,.046,.049,a.ink)
    }
    k.box(x,.238,0,.033,.037,d-.162,a.rim)
    k.box(0,h-.09,s*(d/2-.077),w-.173,.079,.029,a.sage)
  }
}
export function workdesk(b:Kit,x:number,z:number,yaw=0,i=0,simple=false){
  b.group(x,0,z,yaw,k=>{
    trestle(k,1.82,.88)
    k.box(0,.51,-.393,1.553,.467,.031,a.sage)
    k.box(-.598,.438,0,.372,.608,.626,a.sage)
    for(let j=0;j<3;j++){
      k.box(-.598,.247+j*.194,.325,.346,.18,.03,a.shell)
      k.box(-.598,.282+j*.194,.349,.128,.023,.024,a.iron)
    }
    if(!simple){
      k.group(-.116,.792,-.012,.041*Math.cos(i),q=>terminal(q))
      k.block(-.116,1.02,-.01,.45,.453,.61,'monitor')
      pile(k,.557,.792,.1,i,.019)
      penCup(k,.606,.792,-.233)
    }else{
      k.group(-.19,.792,-.084,0,q=>proofTerminal(q,i))
      k.block(-.19,.992,-.084,.42,.4,.436,'monitor')
      pile(k,.504,.792,.022,i)
    }
    seat(k,.073,.917,Math.sin(i)*.192,a.moss,!simple)
  })
}

export function bell(q:Kit,action?:string){
  q.cyl(0,.006,0,.069,.012,a.blacktop,24)
  q.cyl(0,.014,0,.064,.006,a.brass,24)
  turned(q,[0,.017,0],[[.057,0],[.06,.007],[.058,.016],[.052,.028],[.046,.037],[.036,.044],
    [.022,.05],[.008,.052],[.004,.052]],a.nickel,24)
  const pin=(m:Kit)=>{
    m.cyl(0,.067,0,action?.0038:.004,.036,a.iron,9)
    m.cyl(0,.086,0,.013,.008,a.brass,16)
  }
  if(action)q.motion({key:action,move:[0,-.011,0]},pin)
  else pin(q)
}
export function reception(b:Kit){
  // The whitebox left return overlapped the top of the counter by 130 mm.
  // Join at the actual rear edge so both laminates retain a single top skin.
  const left=-15.01,z=-.4
  b.group(left,0,z,0,k=>{
    k.box(0,.056,-.021,3.369,.112,1.038,a.rim)
    k.box(0,.55,0,3.46,.89,1.08,a.walnut)
    k.box(0,1.012,0,3.516,.033,1.141,a.trim)
    k.box(0,1.068,0,3.55,.081,1.18,{...round(a.formica,.009),contact:156})
    k.block(0,.554,0,3.55,1.108,1.18,'reception-counter')
    for(let j=0;j<4;j++){
      const x=(j-1.5)*.846
      k.box(x,.552,.547,.797,.802,.018,a.oak)
      for(const s of side)k.box(x+s*.382,.552,.56,.01,.79,.009,a.walnut)
    }
    for(const [y,w,h] of [[.166,3.438,.033],[.947,3.448,.022]]){
      k.box(0,y,.557,w,h,.002,small(a.trim))
      k.box(0,y,.564,w,h,.012,round(a.brass,.0015))
      for(let i=0;i<9;i++)screw(k,(i-4)*.411,y,.57,.0045,a.brass)
    }
    k.box(0,1.056,.592,3.513,.036,.004,a.oak)
    nicks(k,-.303,1.067,.593,.521,21,small(a.ash))
    k.group(1.73,0,0,pi/2,q=>{
      q.box(0,.553,.006,.972,.804,.017,a.oak)
      for(const y of [.166,.947])q.box(0,y,.018,1.073,.03,.013,a.brass)
      q.box(0,1.056,.047,1.132,.036,.004,a.oak)
      nicks(q,-.16,.225,.0138,.255,151,small(a.trim))
    })
    k.box(-1.29,.53725,-1.2705,.72,1.0745,1.461,a.walnut)
    k.box(-1.29,1.0915,-1.307,.745,.034,1.426,round(a.formica,.004))
    k.box(-1.29,1.091,-.592,.737,.031,.004,a.rim)
    k.block(-1.29,.554,-1.307,.745,1.108,1.426,'reception-return')
    // Staff side. Keep a real clear lane from the north doorway.
    clerkShelf(k)
    seat(k,.699,-1.509,pi+.27,a.teal)
    glazing(k)
    signIn(k)
    stamp(k,.488,1.1085,.243,-.095)
    k.group(.971,1.1085,.315,-.124,visitorPhone)
    k.group(1.375,1.1085,.252,-.28,cardRack)
    trace(k,-.826,1.1085,.451,true)
    trace(k,.57,1.1085,.466)
    pile(k,-1.246,1.1085,.339,1,.038)
    penCup(k,-.891,1.1085,.268)
    pile(k,-1.288,1.1085,-1.182,0,.023)
    pile(k,-1.301,1.1085,-1.61,2,.068)
    pencil(k,.758,.795,-.783,.73)
  })
  b.group(-15.589,1.636,-3.465,0,issueBoard)
  files(b,-8.355,-3.00,4,1.72,0,{w:1.19,d:.67,paint:a.sage})
  for(let i=0;i<4;i++)seat(b,-10.2+i*.76,5,0,i===2?a.moss:a.teal,false)
}

export function hall(b:Kit){
  const r=rooms.hall, step=(r.w-.4)/6
  for(let i=0;i<6;i++)for(const s of side){
    if((s<0&&(i===2||i===4))||(s>0&&i===3))continue
    const x=r.l+.2+(i+.5)*step,z=r.z+s*(1.2+(r.d*.5-1.32)*.5)
    if(i%2===0)workdesk(b,x,z-.331,0,i+3*s)
    else {
      files(b,x,z,1,1.85,0,{w:1.16,d:.67,simple:s<0})
      if(s>0) {
        pile(b,x-.22,1.85,z+.08,i,.028)
        pile(b,x+.186,1.85,z-.044,i+1,.08)
      }
    }
  }
}

function typingBank(b:Kit,x:number,n:number){
  const width=n*1.754
  b.group(x,0,8.47,0,k=>{
    k.box(0,.795,0,width,.056,.994,{...round(a.formica,.006),color:0xc5b89f,rough:.526,contact:142})
    if(n===3)benchEdge(k,width)
    k.box(0,.792,.495,width-.01,.025,.012,a.walnut)
    k.box(0,.451,-.433,width-.047,.632,.043,a.stone)
    k.block(0,.411,0,width,.823,.994,'typing-bench')
    k.box(0,1.146,-.478,width-.024,.632,.066,paint('fabric',0x84745e))
    k.block(0,1.146,-.478,width-.024,.632,.066,'typing-board')
    k.box(0,1.49,-.478,width,.062,.123,a.oak)
    for(let j=0;j<=n;j++){
      const u=(j-n/2)*1.754
      k.box(u+(j===0?.018:j===n?-.018:0),1.146,-.472,.036,.638,.085,a.iron)
    }
    for(let i=0;i<n;i++){
      const X=(i-(n-1)/2)*1.754
      k.box(X-.68,.414,-.017,.317,.707,.797,a.sage)
      k.box(X-.68,.046,-.018,.267,.092,.729,a.rim)
      for(let j=0;j<3;j++){
        k.box(X-.68,.197+j*.221,.389,.294,.206,.028,a.shell)
        bail(k,X-.68,.245+j*.221,.403,.134)
      }
      k.group(X,.823,0,0,q=>station(q,i,n===1))
      k.block(X+.068,1.006,.044,.431,.373,.396,'machine')
      seat(k,X+.17,9.337-8.47,.15*Math.cos(i*4+n),i%2?a.teal:a.moss)
    }
    k.box(width/2-.042,.384,0,.062,.768,.91,a.iron)
  })
}
export function typing(b:Kit){
  files(b,12.92,12.38,3,2.06,0,{paint:a.sage,seed:137})
  files(b,8.34,12.38,2,1.83,0,{paint:a.stone,seed:349,pull:.092})
  typingBank(b,14.13,3)
  typingBank(b,8.34,1)
  mail(b)
  files(b,19.88,8.11,4,1.71,-pi/2,{w:.748,d:.91,n:4,paint:a.shell})
}
