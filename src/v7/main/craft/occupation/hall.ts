import { graphic, line, fill, type, stain, border } from '../../../../print'
import type { Kit } from '../../../shared/kit'
import { drape, stockForm } from '../paper'
import { api as a, pi, side, small, up, screw, label, tube } from '../shop'
import { glaze, moved, tape, rub, split } from './wear'

const hours=graphic('v7-pay-window',178,223,(g,w,h)=>{
  fill(g,'#d7ca9e',0,0,w,h)
  border(g,'#665944',8,8,w-16,h-16,1)
  type(g,'PORT ALDER',89,25,14,'#574432',130,'bold serif')
  type(g,'CASHIER',89,62,32,'#334e43',139)
  type(g,'OFFICE HOURS',89,89,13,'#334e43',136)
  line(g,'#665944',1,22,106,156,106)
  type(g,'MON – FRI',89,130,17,'#48362a',124,'bold monospace')
  type(g,'8.30 – 4.30',89,154,21,'#48362a',137,'bold monospace')
  type(g,'CLOSED FOR LUNCH',89,190,13,'#88392a',138)
  stain(g,w,h,.19)
})

// Folded-steel document pocket. The back is fastened to the partition,
// the bottom has a bearing ledge and the canted front returns to both sides.
function pocket(b:Kit){
  b.box(0,0,.003,.31,.329,.006,a.lake)
  b.box(0,-.159,.04,.303,.009,.071,a.lake)
  for(const s of side){
    screw(b,.113*s,.14,.006,.006)
    b.box(s*.15,-.063,.032,.007,.197,.056,a.lake)
    b.box(s*.15,-.061,.064,.007,.193,.035,a.lake,[.091,0,0])
  }
  b.box(0,-.066,.079,.294,.181,.006,a.lake,[.091,0,0])
  b.box(0,.025,.088,.305,.012,.012,a.steel)
  b.print(0,-.064,.084,.168,.035,label('D U P L I C A T E S','','#cab688','#43311f',138,29),[.091,0,0])
  b.print(-.029,.011,.091,.179,.016,rub[0],[.091,0,0],glaze)
  for(let i=0;i<3;i++){
    const h=.286-.007*i,tilt=.022*i,z=.017+i*.017
    const y=-.1545+h*.5+.111*Math.sin(tilt)
    b.box((i-1)*.012,y,z,.222,h,.011,i?a.paper:a.manila,[.035,0,tilt])
  }
  b.print(.015,.071,.0604,.203,.085,label('RECEIPT','COPY 2','#c7c9b5','#423120',117,44),[.035,0,.044])
}

export function payWindows(b:Kit){
  const span=26/6
  for(const i of [0,1,3,5]){
    const X=-5.5+span*(i+.5)+.55
    b.group(X,0,0,0,k=>{
      // Lift cord sits between the slats and the glazing, with two short
      // pulls hanging at different heights. Leave the sight line clear.
      const low=i===3?1.622:1.49+(i%2)*.092
      for(let n=0;n<2;n++){
        const x=.814-.03*n,y=low+.053*n
        k.rod(x,2.257,-.016,x,y,-.016,.0019,small(a.manila),5)
        k.cyl(x,y-.012,-.016,.007,.026,small(a.abs),7)
      }
      for(const s of side){
        const x=.742*s
        screw(k,x,1.158,.086,.0055,a.iron)
        screw(k,x,1.251,.086,.0055,a.iron)
        k.box(x,1.227,.144,.016,.154,.006,small(a.iron),[Math.atan2(.116,.102),0,0])
        k.rod(x,1.278,.219,x,1.275,.219,.005,small(a.steel),8)
        k.box(x,1.2748,.219,.007,.0006,.0013,small(a.ink))
        screw(k,s*.968,1.496,.086,.0045,a.brass)
        screw(k,s*.968,2.17,.086,.0045,a.brass)
      }
      // The active cashier has a worn wrist rest. Marks at the former
      // duplicate window are left by a much smaller document tray.
      if(i===0)k.print(.162,1.328,.208,.538,.054,rub[0],up,glaze)
      if(i===3)k.print(-.215,1.328,.193,.241,.018,rub[1],up,glaze)
      if(i===0||i===1)k.print(i?-.25:.18,1.306,.26,i?.116:.324,.025,rub[+!i],0,glaze)
      if(i===0){
        drape(k,[-.038,1.811,.0057],.312,.404,hours,[0,0,-.035],.017,true)
        for(const s of side)k.box(-.032+.118*s,2.006-.004*s,.007,.071,.022,.002,a.manila,[0,0,-.38*s])
      }
      if(i===1||i===3)k.print(i===1?.12:-.317,1.796,.0055,.421,.523,tape,0,glaze)
    })
  }
  b.group(-1.458,1.492,.08,0,pocket)
  b.print(8.374,1.291,.081,.412,.314,moved,0,glaze)
  split(b,-.53,1.743,.08,.775)
  split(b,4.24,1.212,.08,.493)

  // A trolley catches the lower bumper. The oak cap only wears on the
  // approach to the two open returns and the corner by registration.
  for(const s of side)for(let i=0;i<6;i++){
    if(s<0&&i===4)continue
    const turn=s<0?i===2:i===3
    const length=turn?span*.34:span,x=-5.5+i*span+length/2
    b.group(x,0,s<0?0:2.4,s>0?pi:0,k=>{
      for(const end of side){
        // The folded band picks up the existing end fixing on the
        // repaired post. The remaining screws still bite into the oak.
        if(!turn||end!==-s)screw(k,end*(length/2-.063),.881,.121,.005,a.brass)
      }
      // Most of the rail is untouched. Two metal cart corners grazed
      // the bumper on the linen and typing approaches; keep marks clear
      // of the ferrules, fasteners and end joints.
      if(turn){
        const w=s<0?.214:.139
        k.print(-s*(length*.5-.095-w*.5),s<0?.874:.887,.12168,w,.017,
          rub[s<0?1:0],[0,0,.016*s],glaze)
        k.print(-s*(length*.5-.213),s<0?.236:.19,.0809,s<0?.29:.221,.035,
          rub[s<0?0:1],[0,0,-.022*s],{...glaze,color:0x755a42,rough:.91})
        // Spall and rubber transfer are flush marks on the bent shoe.
        // Allow for different vinyl setbacks on the high and low runs.
        const y=s<0?.047:.059,edge=length*.5
        k.print(-s*(edge-.017),y,.09535,.028,.009,rub[1],[0,0,.042*s],glaze)
        k.print(-s*(edge-.066),y-.002,s<0?.09286:.09136,.058,.014,
          rub[0],[0,0,.012*s],{...glaze,color:0x967749,rough:.86})
      }else if(s<0&&i===0||s>0&&i===5){
        k.print(s*(length/2-.526),.251,.081,.373,.081,rub[0],[0,0,.027*s],glaze)
      }
      if(s<0)return
      if(i&&i!==4){
        // Fit the spring clip across the joint, with a leg on each side.
        const u=length/2
        for(const t of side)k.box(u,1.132,t*.0925,.037,.036,.002,small(a.iron))
        k.box(u,1.151,0,.037,.002,.187,small(a.iron))
        k.cyl(u,1.153,0,.005,.002,small(a.steel),7)
      }
      if(turn){
        k.print(-length/2+.422,1.15055,.066,.188,.028,rub[0],up,glaze)
      }else if(i===0||i===4){
        const v=length*.5-(i?.294:.687)
        k.print(v,1.151,.052,i?.295:.186,.056,rub[1],up,glaze)
        k.print(v-.1,1.129,.09243,.194,.023,rub[0],0,glaze)
      }
    })
  }
  // This cabinet backs directly onto the corridor worktop. Two tabs
  // still hold one of last month's collection notices on the west cheek.
  const z=4.14,x=1
  b.group(x-.574,1.488,z,-pi/2,k=>{
    k.print(.017,.068,.0014,.304,.337,moved,0,glaze)
    drape(k,[.018,.043,.0025],.213,.281,stockForm(0),[0,0,-.077],.009)
    for(const s of side)k.box(.026+.076*s,.169-.006*s,.0045,.036,.019,.004,a.manila,[0,0,.27*s])
  })
}

export function doorScuffs(b:Kit){
  // Scuffs on the stainless strike guards only. The upper jamb on each
  // side retains a clean reading of the directory above the opening.
  for(const [x,z,yaw,w] of [[-5.7,1.2,-pi/2,2.4],[10.56,6,pi,2.2],[20.7,12.84,-pi/2,2.28],[22.12,6,0,2.18]]){
    b.group(x,0,z,yaw,k=>{
      for(const s of side){
        const u=s*(w/2-.071)
        k.print(u,.14+.036*s,.185,.116,.068,rub[0],[0,0,-.127*s],glaze)
        for(const y of [.029,.262])screw(k,u,y,.184,.005)
        if(s===1)k.print(u,.935,.181,.111,.05,rub[1],0,glaze)
      }
    })
  }
}

const vents=graphic('v7-terminal-back',141,97,(g,w,h)=>{
  fill(g,'#b6ad98',0,0,w,h)
  for(let j=0;j<6;j++)for(let k=0;k<4;k++){
    const x=12+k*30,y=8+j*6
    fill(g,'#423f37',x,y,26,3);fill(g,'#eee6d1',x,y+3,26,1.2)
  }
  fill(g,'#dfd8be',38,52,73,37)
  type(g,'AC  120 V',74,61,10,'#35322f',62)
  type(g,'MADE IN JAPAN',74,75,8,'#413e36',63,'bold monospace')
  stain(g,w,h,.15)
})

// The corridor approaches these machines from the back. The slots
// follow the mould draft on the CRT cover. A punched rear apron takes
// the monitor lead and mains plug. The feed drops through a desk gland.
function rearPanel(k:Kit){
  const steel=small(a.steel),grille=small(a.iron)
  for(const s of side)for(let j=0;j<11;j++){
    const z=-.073+j*.012,dx=.003/.193
    k.box(s*(.1903+(z+.103)*dx),.367,z,.0015,.065,.005,grille,-s*Math.atan(dx))
  }
  k.box(0,.051,-.266,.405,.089,.01,steel)
  k.box(-.009,.051,-.272,.076,.072,.003,small(a.rim))
  for(let j=0;j<7;j++)k.box(-.009,.024+j*.009,-.274,.072,.004,.002,steel)
  k.box(.156,.033,-.276,.034,.022,.012,grille)
  k.box(-.088,.059,-.278,.032,.021,.016,small(a.ink))
  k.cyl(-.131,.002,-.356,.032,.004,grille,18)
  k.cyl(-.131,.004,-.356,.022,.003,small(a.ink),16)
  tube(k,[[-.088,.059,-.285],[-.088,.059,-.317],[-.102,.047,-.348],
    [-.119,.031,-.356],[-.131,.016,-.356],[-.131,.004,-.356]],.0046,a.ink,10,5)
}

// Rolled case hems, spot-welded rear stiffeners and the closure under
// the lid. The visible surface matches the two batches of lateral files.
function casework(b:Kit,x:number){
  const sheet={...a.sage,color:x<5?0x92998a:0xa7a184,bevel:.0025,density:6}
  b.group(x,0,3.805,pi,k=>{
    for(const s of side){
      k.box(.554*s,.966,.004,.039,1.712,.008,sheet)
      k.box(.575*s,.966,-.023,.003,1.712,.061,small(sheet))
      k.box(.273*s,.95,.0045,.046,1.558,.009,sheet)
      k.box(.534*s,.966,.002,.002,1.712,.004,small(a.iron))
    }
    k.box(0,1.795,.004,1.066,.054,.008,sheet)
  })
}

export function terminals(b:Kit){
  for(const i of [1,5])casework(b,-5.5+26/6*(i+.5))
  for(const i of [0,2,4]){
    const x=-5.5+26/6*(i+.5)
    b.group(x-.116,.792,3.797,.041*Math.cos(i+3),k=>{
      rearPanel(k)
      k.print(0,.298,-.293,.216,.172,vents,pi)
      k.box(.079,.239,-.297,.034,.023,.012,small(a.iron))
      tube(k,[[.079,.239,-.302],[.079,.238,-.324],[.08,.231,-.347],[.084,.209,-.365],
        [.091,.17,-.376],[.101,.085,-.381],[.112,.029,-.374],[.132,.007,-.352],
        [.149,.00625,-.33],[.156,.019,-.302],[.156,.032,-.291],[.156,.033,-.281]],.0047,a.ink,27,6)
    })
  }
}
