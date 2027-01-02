import type {Kit,Motion,Surface} from '../shared/kit'
import {graphic,fill,line,type,stain,border} from '../../print'
import {api,side,out,paint,small,screw,skin,rng,turned} from './craft/shop'

export const brass=small(paint('brass',0xb4965d,.27))
export const bronze=small(paint('brass',0x865e39,.42))
export const nickel=small(paint('steel',0xb7aa94,.38))
export const gasket=small(paint('rubber',0x262521,.71))
const bezel=small(paint('brass',0x89663b,.278))
const plunger=small(paint('brass',0xba9257,.18))
const amber:Surface={mat:'led',color:0xff9a43,emit:2.75,circuit:9}
const dim=small(paint('plastic',0x6a301b,.23))
const lit:Surface={mat:'paper',color:0xfff0cf,emit:.25,circuit:9}
const face=1.2135,position=-.66,heights=[1.407,1.233]
export const cabSide=face
const plate=(k:Kit,f:(b:Kit)=>void)=>k.group(face,0,position,-Math.PI/2,f)
const sign=(k:Kit,s:number,f:(b:Kit)=>void)=>k.group(0,2.336,1.759*s,s>0?Math.PI:0,f)

function enamel(label:string,w:number,h:number){
  return graphic('H:inlay:'+label,w,h,(g,w,h)=>{
    fill(g,'#312720',0,0,w,h)
    type(g,label,w/2,h/2,h*.62,'#f1dbaf',w-12,'bold monospace')
    stain(g,w,h,.073)
  })
}
const nameplate=graphic('H:maker',258,82,(g,w,h)=>{
  fill(g,'#31251d',0,0,w,h)
  line(g,'#c89e65',2,10,9,w-10,9)
  line(g,'#c89e65',2,10,h-9,w-10,h-9)
  type(g,'H',40,39,56,'#edc383',52,'bold serif')
  line(g,'#c89e65',2,73,17,73,65)
  type(g,'THROUGH',160,28,22,'#ebd6ae',146,'bold serif')
  type(g,'SERVICE',160,55,21,'#ebd6ae',146,'bold serif')
  stain(g,w,h,.068)
})
const print=(label:string)=>graphic('H:cap:'+label,88,58,(g,w,h)=>{
  // Fill small engraved characters with brown enamel. On the landing
  // the single arrow indicates the departure direction, not the next stop.
  if(label==='up')line(g,'#372913',8,14,42,44,12,74,42)
  else type(g,label,44,29,48,'#2f210e',75,'bold serif')
  const r=rng(3741)
  for(let i=0;i<37;i++)g.clearRect(w*r(),h*r(),.45+r()*.92,.45+r()*.92)
})
const thumb=graphic('H:hand',178,176,(g,w,h)=>{
  const r=rng(1023)
  for(let i=0;i<160;i++){
    const a=.17+r()*2.6,rad=61+r()*27
    g.beginPath();g.ellipse(w/2,h*.479,rad,rad*(.91+r()*.096),0,a,a+.05+r()*.214)
    g.strokeStyle=i%3?'#4e3e2763':'#aa9b7856';g.lineWidth=.44+r()*.84;g.stroke()
  }
  // Residue collects against the bottom half of the stationary trim.
  for(let i=0;i<110;i++){
    const a=.39+2.29*r(),d=64+r()**3*8
    const x=w/2+d*Math.cos(a),y=.479*h+d*Math.sin(a)
    line(g,'#39221970',.47+r(),x,y,x+(r()-.5)*2.45,y+.42+r()**3*4.6)
  }
})
const arrow=graphic('H:arrow',62,58,(g)=>{
  for(let x=-3;x<=3;x++)for(let y=0;y<2;y++){
    g.fillStyle=y?'#ff953e':'#ffbe68'
    g.beginPath();g.arc(31+7*x,9+8*Math.abs(x)+9*y,3.2,0,Math.PI*2);g.fill()
  }
})

function socket(k:Kit,x:number,y:number,z:number,n:number){
  k.cyl(x,y,z+.0015,.053,.003,gasket,n,out)
  turned(k,[x,y,z+.003],[[.051,0],[.051,.003],[.046,.006],[.044,.011],[.041,.012],
    [.039,.012],[.037,.01],[.037,0]],bezel,n,out)
  turned(k,[x,y,z+.003],[[.0366,.009],[.0357,.009],[.0357,0]],small(api.ink),n,out)
  // Two opposed flats in the threaded collar accept a pin spanner.
  for(const s of side)k.cyl(x+s*.04,y,z+.01514,.00144,.00056,small(api.ink),9,out)
}
function button(k:Kit,x:number,y:number,z:number,label:string,n:number){
  // Inset 10 mm stroke. Keep the face above the felt bed, and the
  // engraved inlay on the button rather than floating over the ferrule.
  turned(k,[x,y,z+.026],[[.034,-.023],[.035,-.014],[.035,-.004],[.032,0],
    [.025,.001],[.024,0],[0,0]],plunger,n,out)
  k.print(x,y,z+.02642,.041,.025,print(label))
}
function pilot(k:Kit,x:number,y:number,z:number){
  k.cyl(x,y,z+.0015,.014,.003,bronze,20,out)
  k.cyl(x,y,z+.004,.011,.003,dim,20,out)
}
const glow=(k:Kit,x:number,y:number,z:number)=>k.cyl(x,y,z+.0056,.009,.001,amber,20,out)
function lens(k:Kit,x:number,y:number,z:number){
  turned(k,[x,y,z+.0055],[[.014,0],[.0136,.0013],[.0126,.0026],[.0104,.0026],
    [.0104,0]],bezel,20,out)
  turned(k,[x,y,z+.0064],[[.0104,0],[.0104,.002],[.0091,.0035],[.0058,.0046],
    [0,.0051]],small(paint('glass',0xffc283,.175)),20,out)
}

// Shallow pressed slots for the arrival gong, in a removable face
// between the maker's badge and the first station. The folded lip
// projects past the dark backing of each slot.
function sounder(t:Kit){
  t.group(0,1.501,.024,0,k=>{
    k.box(0,0,.001,.138,.044,.002,roundPlate)
    for(let i=-2;i<=2;i++){
      const w=.082-.006*i*i,y=i*.0068
      k.box(0,y,.00218,w,.0037,.00048,small(api.ink))
      k.box(0,y+.00191,.003,w+.002,.0012,.0024,brass,[-.23,0,0])
    }
    for(const s of side)screw(k,.059*s,0,.002,.0037,bronze)
  })
}
const roundPlate={...nickel,color:0x837d6d,bevel:.00086}

// A six-month maintenance slip in a captive sleeve. The two doors are
// tested independently. The operator's initials are ballpoint, not print.
const tests=graphic('H:maintenance',460,315,(g,w,h)=>{
  const ink='#243b37',green='#4d6157',pen='#274060',r=rng(3241)
  fill(g,'#c9c19c',0,0,w,h)
  const lip=g.createLinearGradient(0,0,0,h)
  lip.addColorStop(0,'#5e412878');lip.addColorStop(.11,'#ac875000')
  lip.addColorStop(.93,'#9e854600');lip.addColorStop(1,'#7e563863')
  g.fillStyle=lip;g.fillRect(0,0,w,h)
  border(g,green,11,11,w-22,h-22,2)
  fill(g,ink,20,22,91,53)
  type(g,'H',65,49,41,'#e3d7ac',70,'bold serif')
  type(g,'PORT  ALDER',266,34,28,ink,292,'bold serif')
  type(g,'SERVICE  ELEVATOR   /   DOOR  TESTS',276,64,14,ink,302,'bold monospace')
  const cols=[24,126,214,302,381,436]
  const names=['DATE','FRONT','REAR','BELL','BY']
  const dates=['1-15-98','2-13-98','3-18-98','4-17-98','5-15-98','6-16-98']
  for(const c of cols)line(g,green,1.25,c,88,c,263)
  for(let i=0;i<=7;i++)line(g,green,i<2?2:1,24,88+25*i,436,88+25*i)
  for(let i=0;i<5;i++)type(g,names[i],(cols[i]+cols[i+1])/2,101,15,ink,cols[i+1]-cols[i]-8,'bold monospace')
  dates.forEach((s,i)=>{
    const y=125+i*25,c=i===1||i===3?'#4d4941':pen
    type(g,s,74,y,16,c,94,'pen:gate')
    type(g,i===1||i===3?'DT':'AJ',409,y,19,c,42,'pen:dan')
    for(let j=0;j<3;j++){
      const x=164+j*86+r()*13
      const a=x-9+r()*5,b=y-1+r()*3,v=y+4+r()*4,t=x+11+r()*7
      line(g,c,1.43+r()*.63,a,b,x,v,t,y-6-r()*7)
      if(i===2||i===4)line(g,c,.89,a+1,b-.86,x+.26,v-2,t-2,y-4-r()*7)
    }
  })
  type(g,'ENGINEERING    /    JAN – JUN   1998',168,282,13,green,284,'bold monospace')
  g.save();g.translate(378,278);g.rotate(-.14)
  border(g,'#98452cba',-55,-13,110,26,2.15)
  type(g,'CHECKED',0,0,20,'#98452cbf',95,'bold serif')
  g.restore()
  stain(g,w,h,.148)
})
function inspection(q:Kit){
  q.group(face,1.502,.019,-Math.PI/2,k=>{
    k.box(0,0,.003,.384,.275,.006,gasket)
    k.box(0,0,.008,.38,.271,.008,bezel)
    k.box(0,0,.013,.344,.238,.002,small(api.manila))
    k.print(0,0,.0145,.343,.236,tests)
    // Recess the sleeve behind the lips of the two U channels.
    k.box(0,0,.016,.345,.239,.002,small(paint('glass',0xc8c4b8,.23)))
    for(const s of side){
      k.box(.179*s,0,.015,.015,.27,.012,brass)
      k.box(0,.122*s,.015,.343,.011,.009,bronze)
      for(const t of side)screw(k,.179*s,.112*t,.021,.005,nickel)
    }
  })
}

// All steel backs, the engraved legends and the carriers share one batch.
export function cabinPlate(k:Kit){
  inspection(k)
  plate(k,t=>{
    t.box(0,1.377,.011,.211,.6,.022,bronze)
    skin(t,[0,1.377,0],[[.238,.635,.021,-.0005],[.235,.633,.019,.006]],gasket,0)
    skin(t,[0,1.377,.006],[[.23,.627,.016,0],[.23,.627,.016,.007],[.221,.615,.015,.012],
      [.205,.597,.012,.012]],bezel,0,3,true,4)
    t.box(0,1.377,.021,.203,.595,.006,{...nickel,color:0x928d7b,rough:.285,density:94,bevel:.002})
    for(const s of side)for(const u of side)screw(t,.079*s,1.377+u*.277,.024,.0056,brass)
    t.box(0,1.578,.026,.18,.066,.004,bezel)
    t.print(0,1.578,.0285,.17,.056,nameplate)
    sounder(t)
    for(const [i,y] of heights.entries()){
      const x=-.023
      t.print(x,y-.004,.0244,.145,.148,thumb,[0,0,i?-.21:.23],{mat:'trace',color:0xb99872,rough:.46})
      socket(t,x,y,.0247,32)
      pilot(t,.066,y,.024);lens(t,.066,y,.024)
      t.box(x,y-.081,.0256,.142,.032,.0032,bronze)
      t.print(x,y-.081,.02756,.136,.026,enamel(i?'REAR   POOL':'FRONT  LOBBY',179,33))
    }
  })
  for(const s of side)sign(k,s,t=>{
    t.box(0,0,-.002,.782,.103,.012,gasket)
    t.box(0,0,.005,.759,.095,.006,brass)
    t.box(0,0,.01,.732,.083,.005,small(api.ink))
    t.print(0,0,.013,.538,.075,enamel(s>0?'00   /   POOL':'05   /   LOBBY',335,48),0,lit)
    for(const u of side){
      t.print(.319*u,0,.013,.055,.052,arrow,[0,0,u>0?Math.PI:0],{mat:'paper',color:0x803515})
      screw(t,.373*u,0,.008,.004,bronze)
    }
  })
}
export function cabinSwitches(q:Kit,carrier:Motion['carrier']){
  for(const [i,y] of heights.entries()){
    const label=i?'00':'05'
    plate(q,t=>t.motion({key:'cabPress'+label,move:[0,0,-.01],carrier},k=>button(k,-.023,y,.0247,label,32)))
    q.motion({key:'cabRun'+label,show:true,carrier},k=>{
      plate(k,t=>glow(t,.066,y,.024))
      for(const s of side)sign(k,s,t=>{
        t.print(i?.319:-.319,0,.0135,.055,.052,arrow,[0,0,i?Math.PI:0],
          {mat:'paper',color:0xffffff,emit:3.7,circuit:9})
      })
    })
  }
}

export function landingSignal(q:Kit,pool:boolean){
  // The pool landing module supplies the rim, 57 mm ferrules, screw heads
  // and gaskets. Seat the paired caps inside them, with a common linkage.
  if(pool){
    for(const s of side){
      const x=1.352*s
      q.box(x,1.132,.165,.166,.37,.046,{...nickel,bevel:.003,density:56,rough:.281})
      q.print(x,1.121,.1885,.149,.15,thumb,0,{mat:'trace',color:0xcfb69a,rough:.56})
      socket(q,x,1.125,.192,23)
      q.print(x,1.016,.189,.123,.028,enamel('05  LOBBY',143,30))
      pilot(q,x,1.235,.188);lens(q,x,1.235,.188)
    }
    // Only the contacted plunger moves. Both stations receive the lamp.
    for(const s of side)q.motion({key:s<0?'callLeft':'callRight',move:[0,0,-.01]},k=>{
      button(k,1.352*s,1.125,.192,'up',24)
    })
  }
  for(const s of side){
    const x=.666*s
    q.cyl(x,2.65,.151,.045,.012,bronze,24,out)
    q.cyl(x,2.65,.158,.037,.006,gasket,22,out)
    q.cyl(x,2.65,.162,.033,.005,dim,22,out)
    q.cyl(x,2.65,.166,.032,.005,small(paint('glass',0xf9c693,.19)),22,out)
  }
  q.motion({key:pool?'cabRun00':'cabRun05',show:true},k=>{
    for(const s of side){
      k.cyl(.666*s,2.65,.1648,.029,.001,amber,22,out)
      if(pool)glow(k,1.352*s,1.235,.188)
    }
  })
}
