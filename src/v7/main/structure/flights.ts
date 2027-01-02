import { frame, links } from '../../shared/world'
import type { Kit } from '../../shared/kit'
import { ink, trim, pi, sides, nickel, recess, bronze, reveal, plate } from './finish'
import {barWear,latchLight} from './stair-light'
import {nosing,strings} from './stair-finishes'
import {corners,outside,portalBend,railRun,type Cut,type Stair as Tag} from './stair-iron'
import { enclose, landingShell, shaft, portal, cabinLights } from './shaft'

const L0=frame('L0')
const concrete=ink('concrete',0x999387,.72)
const surface=ink('concrete',0xaaa59a,.62)
const socket=trim('steel',0x82776a,.64)
const stock=trim('enamel',0x6a706a,.45)
// Local X follows the run. A footplate seats on a tread, not the ideal
// pitched line through its nosings. The top rail is continuous over both.
function guard(
  b:Kit, tag:Tag, depth:number, x0:number,x1:number, y0:number,y1:number,
  steps=0, cut:Cut={},
){
  const length=x1-x0, rise=y1-y0
  if(length<.0001)return
  railRun(b,tag,depth,x0,x1,y0,y1,steps,cut)
  // D crosses C in plan. A single tall collider under a sloping handrail
  // would seal the lower route even though its actual posts are overhead.
  const sections=steps||1
  for(let i=0;i<sections;i++){
    const t=(i+.5)/sections
    b.block(x0+t*length,y0+t*rise+.495,depth,length/sections,1.12+Math.abs(rise)/sections,.071,'rail:'+tag)
  }
}

function landing(b:Kit,tag:Tag,s:number,turn:number){
  const edge=s-.068
  b.box(0,-.129,0,2*s,.258,2*s,surface)
  b.walk(0,0,0,2*s,2*s,tag)
  guard(b,tag,-turn*edge,-s,edge,0,0,0,{stop:outside})
  b.group(edge,0,0,-turn*pi/2,k=>guard(k,tag,0,-edge,s,0,0,0,{start:outside}))
  corners(b,tag,s,turn)
}

function run(b:Kit,tag:Tag,i:number,len:number,height:number,half:number,tail:boolean,before:number,after:number){
  const slot=half-.068
  const open=tag==='C'?-1:tag==='D'?1:0
  const count=height?tag==='B'?Math.ceil(Math.abs(height)/.176):Math.round(Math.abs(height)/.173):0
  if(count){
    const tread=len/count, rise=height/count
    for(let j=0;j<count;j++){
      const x=(j+.5)*tread, y=rise*(j+(height>0?1:0))
      // Set the riser back inside the cast-in edge profile. Consecutive
      // steps still meet under the tread, and the upper one meets the slab.
      const upper=height>0?j===count-1:!j,cut=upper?.004:0
      b.box(x+Math.sign(height)*(.004-cut/2),y-.132,0,tread-cut,.264,2*half,concrete)
      b.walk(x,y,0,tread,2*half,tag)
      const edge=x-Math.sign(height)*(.5*tread)
      nosing(b,tag,edge,y,Math.sign(height),half,j)
    }
    strings(b,tag,len,height,half,i)
  }else{
    b.box(len/2,-.129,0,len,.258,2*half,surface)
    b.walk(len/2,0,0,len,2*half,tag)
  }
  for(const s of sides){
    if(i===0&&s===open)continue
    // The landing is level. Stop the guard beyond the swept envelope of
    // the fire doors. E's mid-landing handrails butt into a fixed frame.
    if(tag==='E'&&i===3){
      guard(b,tag,s*slot,0,.112,0,0,0,{before})
      guard(b,tag,s*slot,.248,len,0,0,0,{after})
    }else{
      const x0=i===0&&open!==0?.969:0
      const cut:Cut={before,after}
      if(i===0){cut.finish=-1;if(!x0)cut.start=.317}
      if(tail){cut.stop=.317;cut.finish=1}
      if(tag==='D'&&i===0){cut.stop=.119;cut.after=0}
      if(tag==='D'&&i===1){cut.start=.062;cut.before=Math.atan2(height,len)}
      guard(b,tag,s*slot,x0,len,0,height,count,cut)
    }
  }
}

// Regenerate V7H's exact path, not a straight line between the thresholds.
// At each change of heading the square landing owns the entire corner. The
// caller has already placed this 'flights' zone in the L0 frame.
function route(b:Kit,tag:Tag){
  const path=links[tag].path.map(([x,y,z])=>L0.local(x,y,z))
  const half=tag==='B'?1.1:.86
  const dirs=path.slice(1).map(([x,,z],i)=>[Math.sign(x-path[i][0]),Math.sign(z-path[i][2])])
  const turn=(i:number)=>i<1||i>=dirs.length?0:dirs[i-1][0]*dirs[i][1]-dirs[i-1][1]*dirs[i][0]
  const grade=dirs.map((_,i)=>{
    const p=path[i],q=path[i+1]
    return Math.atan2(q[1]-p[1],Math.hypot(q[0]-p[0],q[2]-p[2]))
  })
  for(const [i,[dx,dz]] of dirs.entries()){
    const p=path[i],q=path[i+1],last=i===dirs.length-1
    const start=turn(i)?half:0,stop=turn(i+1)?half:0
    const L=Math.hypot(q[0]-p[0],q[2]-p[2])-start-stop
    const h=q[1]-p[1],yaw=Math.atan2(-dz,dx)
    if(L<.001)throw Error('Invalid stair span '+tag+'/'+i)
    b.group(p[0]+dx*start,p[1],p[2]+dz*start,yaw,k=>{
      run(k,tag,i,L,h,half,last,grade[i-1]??0,grade[i+1]??0)
      const feed=tag==='D'&&i>=6
      if(tag!=='C'&&tag!=='D'||feed){
        // At the top of D the first 1.90 m is still in the open tower.
        const lead=feed&&i===6?1.9:0
        k.group(lead,0,0,0,t=>enclose(t,tag,L-lead,h,half,i===0,last,turn(i+1)))
      }
      if(i===0)portal(k,half,links[tag].a.room,tag==='C'?-1:tag==='D'?1:0)
      if(last)k.group(L,h,0,pi,inside=>portal(inside,half,links[tag].b.room))
    })
    if(turn(i+1))b.group(...q,yaw,k=>{
      landing(k,tag,half,turn(i+1))
      if(tag!=='C'&&tag!=='D'||tag==='D'&&i===6)landingShell(k,tag,half,turn(i+1),i===0)
    })
  }
}

function backDoor(b:Kit){
  // Fold only at the middle landing. The stair itself reaches N+1 even
  // while the line is down. Restoring the switchboard removes the return.
  b.group(-6.42,2.15,17.04,pi/2,k=>{
    for(const s of sides){
      k.box(s*.792,1.349,0,.132,2.698,.136,stock)
      k.block(s*.792,1.349,0,.132,2.698,.136,'fold-return')
      for(const t of sides)k.box(s*.753,1.349,t*.073,.037,2.698,.01,nickel)
    }
    k.box(0,2.751,0,1.716,.106,.136,stock)
    latchLight(k)
    k.motion({key:'E',hide:true},m=>{
      barWear(m)
      m.box(0,1.35,0,1.44,2.676,.105,ink('enamel',0x777365))
      m.block(0,1.35,0,1.44,2.676,.105,'fold:E')
      // Rim device, rebated latch and through-bolted kick plate.
      for(const s of sides){
        m.box(.561*s,1.041,.108,.138,.181,.112,reveal)
        m.box(.561*s,1.041,.17,.125,.158,.014,stock)
        m.box(.561*s,1.041,.18,.106,.138,.008,nickel)
        for(const h of [.992,1.09])m.rod(.579*s,h,.184,.579*s,h,.187,.005,recess,6)
      }
      m.box(.659,1.041,.071,.118,.135,.038,reveal)
      m.box(.722,1.041,.021,.008,.082,.05,nickel)
      m.box(0,1.041,.099,.993,.121,.093,stock)
      m.box(0,1.041,.155,1.065,.107,.032,reveal)
      m.box(0,1.041,.178,1.016,.082,.031,nickel)
      m.box(0,1.041,.194,.849,.053,.003,bronze)
      for(const h of [.208,1.32,2.435]){
        m.box(-.69,h,.057,.06,.148,.009,nickel)
        m.cyl(-.722,h,.071,.014,.146,nickel,8)
        m.cyl(-.722,h,.071,.015,.048,reveal,8)
        for(const s of sides)m.rod(-.686,h+.049*s,.061,-.686,h+.049*s,.064,.005,recess,6)
      }
      m.box(0,.154,.057,1.392,.265,.009,socket)
      // Exchange side of the same leaf. Keep the closer, pull handle
      // and its backplate on the leaf as the anomaly clears.
      m.box(0,.151,-.056,1.37,.233,.007,socket)
      m.box(.578,1.074,-.058,.177,.482,.011,nickel)
      for(const s of sides){
        m.rod(.577,1.04+s*.14,-.065,.577,1.04+s*.14,-.142,.017,bronze,8)
        m.rod(.577,1.04+s*.14,-.063,.577,1.04+s*.14,-.078,.033,reveal,9)
      }
      m.cyl(.577,1.04,-.141,.019,.308,bronze,10)
      m.rod(.577,1.252,-.062,.577,1.252,-.087,.026,bronze,9)
      m.box(.577,1.252,-.088,.003,.021,.003,recess)
      m.box(-.47,2.571,-.088,.312,.107,.071,stock)
      m.box(-.492,2.724,-.082,.401,.035,.029,reveal)
      m.rod(-.421,2.621,-.099,-.258,2.711,-.123,.011,nickel,7)
      m.rod(-.259,2.711,-.123,-.606,2.712,-.091,.011,bronze,7)
      m.cyl(-.258,2.711,-.123,.017,.027,stock,8)
      for(const x of [-.667,-.222,.222,.667])for(const h of [.048,.259])m.rod(x,h,.061,x,h,.064,.004,bronze,6)
      plate(m,0,1.661,.053,.741,.203,'REAR STAIR','EXCHANGE ACCESS','E')
      m.group(0,1.613,-.0526,pi,g=>{
        plate(g,0,0,0,.752,.216,'LINE INTERLOCK','RELEASE AT EXCHANGE 06','E',true,496)
        for(const s of sides)for(const t of sides)
          g.rod(.364*s,.097*t,.019,.364*s,.097*t,.021,.0042,bronze,8)
      })
    })
  })
}

function crossLanding(b:Kit){
  b.box(31.85,-.129,-.35,1.90,.258,1.38,surface)
  b.walk(31.85,0,-.35,1.90,1.38,'C')
  b.group(32.728,0,-.35,-pi/2,k=>guard(k,'C',0,-.758,.758,0,0,0,{start:.012,stop:.072}))
  portalBend(b)
  // The second shutter is on the rise itself, so crossing the common
  // landing cannot bypass the video circuit. Eight telescoping sections
  // nest into the hood below the return flight instead of clipping it.
  b.group(32.77,0,-1.90,-pi/2,k=>{
    k.box(0,2.737,0,1.582,.467,.379,ink('enamel',0x585c53))
    plate(k,0,2.737,.190,.845,.174,'UPPER FLIGHT','B1 VIDEO RELAY','D')
    for(const s of sides){
      k.box(s*.744,1.252,0,.067,2.504,.183,stock)
      k.box(s*.762,1.25,.096,.022,2.5,.009,nickel)
      k.box(s*.74,2.5,0,.095,.132,.207,reveal)
      k.box(s*.738,2.74,0,.112,.401,.382,stock)
      k.box(s*.744,.061,0,.082,.122,.212,reveal)
      // The high rail is raked into a saddle outside the moving leaf.
      // The opposite horizontal return enters a socket on the west face.
      for(const h of [.506,1.026]){
        k.box(s*.774,h+.035,-.092,.109,.116,.033,nickel)
        if(s<0)k.box(s*.774,h,.092,.109,.116,.033,nickel)
        else k.box(.783,h,.045,.052,.112,.102,nickel)
      }
      for(const h of [.19,1.297,2.361,2.636,2.836])
        k.rod(s*.762,h,h>2.5?.19:.1,s*.762,h,h>2.5?.198:.104,.007,bronze,6)
    }
    k.box(0,2.526,.178,1.364,.021,.035,nickel)
    k.box(0,2.538,-.19,1.336,.058,.016,stock)
    for(let i=0;i<8;i++){
      const y=(i+.5)*.302
      k.motion({key:'D',move:[0,2.659-y,(i-3.5)*.041]},m=>{
        m.box(0,y,0,1.415,.301,.025,ink('enamel',0x868a7f,.44))
        m.block(0,y,0,1.488,.302,.045,'shutter:D')
        for(const s of sides)m.box(0,y+s*.061,.018,1.392,.021,.011,stock)
        if(i===0)m.box(0,.051,.022,1.401,.089,.014,bronze)
      })
    }
  })
}
export function flights(b:Kit){
  for(const tag of ['A','B','C','D','E','F'] as const)route(b,tag)
  crossLanding(b)
  shaft(b)
  cabinLights(b)
  backDoor(b)
}
