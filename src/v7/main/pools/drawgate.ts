// 02 / 25 m transfer. Coordinates are local to the centre of the arch.
// +Z faces the dry lanes. The lifting blade stays inside its original
// 94 mm clearance. Heavier fixed guides carry the two edge seals.
import {graphic,fill,line,type,stain} from '../../../print'
import type {Kit,Surface} from '../../shared/kit'
import {out,rng,screw,small} from '../craft/shop'
import {black,brass,dull,orange,paint,pi,sides,steel,up} from './construction'
import {waters,drawdown} from './data'

const seat=small({...black,color:0x344040})
const rail=small({...dull,color:0x88938c,rough:.43})
const bronze=small({...brass,color:0x977e4b,rough:.47})
const primer:Surface={...paint,color:0x6f8e8a,rough:.484,bevel:.003,density:9}
const frame={...primer,color:0x556f6d,bevel:.0017,density:7}
const bolt=small({...dull,color:0xb2ad99})
const {bottom,level}=waters.well
const sections=3
const staff=Array.from({length:sections},(_,i)=>graphic('pool:02 staff '+i,82,292,(g,w,part)=>{
  g.save();g.translate(0,-i*part)
  const h=sections*part
  const r=rng(2050),dark='#193f52'
  fill(g,'#e4dfc9',0,0,w,h)
  fill(g,dark,w-5,0,5,h)
  // Printed zero corresponds to the invert, not the raised gate.
  for(let i=1;i<=43;i++){
    const y=h-i*h/44
    const major=i%4===0,medium=i%2===0
    const col=i===40?'#953f25':dark
    fill(g,col,0,y-(major?2:1),major?36:medium?28:14,major?4:2)
    if(major)type(g,(i/20).toFixed(1),56,y,20,col,37,'bold Arial')
    for(let j=0;j<12;j++)fill(g,'rgba(99,74,45,.19)',r()*w,y+18*r(),1.3,1+r()*2)
  }
  type(g,'m',56,19,22,dark)
  stain(g,w,h,.089)
  g.restore()
}))

function gauge(b:Kit){
  // One guide, two bolted feet and a hollow float. The flag crosses
  // the face of the staff, with clearance above the lower foot at low water.
  b.group(2.263,0,-.36,pi,f=>{
    f.box(0,bottom+1.119,.008,.202,2.22,.016,frame)
    const unit=2.2/sections
    staff.forEach((tape,i)=>f.print(0,bottom+2.2-(i+.5)*unit,.0174,.168,unit,tape,0,{...paint,color:0xfdfbf2}))
    for(const s of sides)f.box(s*.092,bottom+1.119,.019,.013,2.22,.006,rail)
    const x=.174,z=.104
    const low=bottom+.02,high=.169
    f.cyl(x,(high+low)*.5,z,.011,high-low,dull,10)
    for(const y of [low,high]){
      f.box(x,y,.064,.058,.024,.128,rail)
      f.cyl(x,y+.001,z,.018,.036,bronze,8)
      for(const s of sides){
        f.box(x+s*.042,y,.006,.027,.036,.012,rail)
        screw(f,x+s*.042,y,.012,.008)
      }
    }
    f.motion({key:'drain',move:[0,-drawdown,0]},k=>{
      k.cyl(x,level,z,.067,.087,orange,18)
      for(const s of sides){
        k.cyl(x,level+s*.045,z,.066,.007,rail,15)
        k.cyl(x,level+s*.052,z,.019,.011,bronze,10)
      }
      k.box(.153,level,.052,.067,.025,.043,small(orange))
      k.box(.089,level,.033,.169,.024,.006,orange)
      k.box(.017,level,.029,.035,.005,.003,seat)
    })
    f.block(.042,-.92,.091,.391,2.18,.182,'02-depth-rod')
  })
}

const serial=graphic('pool:02 lift plate',232,84,(g,w,h)=>{
  fill(g,'#273c3b',0,0,w,h)
  const ink='#ccc7b0'
  type(g,'STOP GATE   /   02',w/2,17,21,ink)
  line(g,ink,1,7,32,w-7,32)
  type(g,'SEAL   SG-309   B',w/2,46,15,ink,w-23,'bold monospace')
  type(g,'TRAVEL   2.01 m',w/2,65,15,ink,w-23,'bold monospace')
  stain(g,w,h,.11)
})
const servicing=graphic('pool:02 lift service',154,58,(g,w,h)=>{
  fill(g,'#505557',0,0,w,h)
  fill(g,'#d3d1b8',4,3,w-8,h-6)
  type(g,'HOIST   /   02',w/2,18,15,'#282d27')
  line(g,'#464e48',1,11,29,w-12,29)
  type(g,'TEST   04 · 97',w/2,41,13,'#6c3824',122,'bold monospace')
  stain(g,w,h,.127)
})

const scuff=graphic('pool:02 stop wear',350,182,(g,w,h)=>{
  const r=rng(4501)
  // Paint lifts at rivets and in the tide band. Intermittent narrow
  // oxide trails feed out of much broader films of dissolved mineral.
  for(const px of [.427,1.187])for(const s of sides)
    for(const py of [-1.867,-1.403,-.939,-.475]){
      const x=w*(.5+s*px/2.584),y=h*(.5-(py+1.151)/1.672)
      for(let i=0;i<13;i++){
        const u=x+r()*11-5.5,v=y+2.5*r()
        const d=4+13*r()**2
        const t=g.createLinearGradient(u,v,u,v+d)
        t.addColorStop(0,'rgba(75,44,21,.37)');t.addColorStop(.32,'rgba(125,82,59,.21)')
        t.addColorStop(1,'rgba(174,135,88,0)')
        g.fillStyle=t;g.fillRect(u,v,.5+r()**2*3.1,d)
      }
    }
  for(let i=0;i<29;i++){
    const x=r()*w,y=8+(h-8)*r(),d=r()**2*13+3
    const t=g.createRadialGradient(x,y,1,x,y,d)
    t.addColorStop(0,i%2?'rgba(183,184,151,.27)':'rgba(45,56,41,.16)')
    t.addColorStop(1,'rgba(126,147,128,0)')
    g.fillStyle=t;g.fillRect(x-d,y-d,d*2,d*2)
  }
  for(let i=0;i<2240;i++){
    const x=r()*w
    const y=i%2?15+Math.sin(x*.164)+r()*11:h*(1-r()**3)
    if(r()>.24&&Math.min(x,w-x)>27&&y<h-20&&y>29)continue
    fill(g,r()<.45?'rgba(234,214,173,.38)':'rgba(83,52,34,.49)',x,y,.31+r()*2,.48+r()**3*3)
  }
})
const leach=graphic('pool:02 hoist anchor',106,135,(g,w,h)=>{
  const r=rng(8234)
  for(let i=0;i<89;i++){
    const x=(.51+.73*(r()-.5))*w
    const start=7+r()*15
    const len=(.68-r()*.35)*(h-start)*(1-Math.abs(x/w-.5))
    const t=g.createLinearGradient(0,start,0,start+len)
    t.addColorStop(0,'rgba(81,52,37,.51)')
    t.addColorStop(.33,'rgba(130,89,59,.35)')
    t.addColorStop(1,'rgba(157,126,77,0)')
    g.fillStyle=t;g.fillRect(x,start,1+3*r()**2,len)
    for(let j=0;j<13;j++){
      const u=x+1.9*(r()-.5),v=start+r()**2*len
      fill(g,j%3?'rgba(94,57,21,.34)':'rgba(103,86,59,.45)',u,v,r()*1.8,r()*3.1)
    }
  }
})
const trace:Surface={mat:'trace',color:0xfafaf5,rough:.9,density:6}
function gate(b:Kit){
  b.motion({key:'drain',move:[0,2.013,0]},f=>{
    // Do not use a single sheet straddling the water volume. Each skin
    // then stays on the correct side of the refractive boundary.
    const top=-.188,base=bottom+.023,h=top-base
    f.box(0,(base+top)/2,.007,2.832,h,.014,primer)
    f.box(0,(base+top)/2,-.007,2.832,h,.014,{...primer,color:0x698788})
    f.box(0,bottom+.0115,0,2.83,.023,.05,seat)
    for(const t of sides){
      f.box(0,base+.04,t*.02,2.79,.08,.012,rail)
      const a=t*.014
      for(let i=-5;i<=5;i++)f.rod(i*.257,base+.038,t*.026,i*.257,base+.038,t*.031,.011,bolt,7)
      for(const x of [-1.337,1.337])f.box(x,(base+top)/2,a+t*.013,.063,h,.026,frame)
      f.print(0,-1.151,t*.0153,2.584,1.672,scuff,t>0?0:pi,trace)
    }
    // Rolled horizontal channels take the thrust at low and high water.
    for(const y of [-1.867,-1.403,-.939,-.475]){
      f.box(0,y,.024,2.611,.097,.020,frame)
      f.box(0,y+.042,.04,2.611,.013,.012,rail)
      for(const s of sides)for(const x of [.427,1.187])
        f.cyl(x*s,y-.006,.038,.014,.008,bolt,7,out)
      f.box(0,y,-.028,2.611,.067,.028,frame)
    }
    f.box(.972,-1.155,.020,.395,.166,.012,rail)
    f.print(.972,-1.155,.027,.359,.132,serial,0,{mat:'enamel',color:0xe3e3db})
    for(const s of sides)screw(f,.972+s*.184,-1.155,.026,.007)
    f.block(0,-1.303,0,2.91,1.613,.094,'welllane')
    // Keep the existing body collider, but also interrupt sight through
    // the crescent above the former top rail all the way to the crown.
    f.block(0,-.34225,0,2.9,.3085,.094,'welllane')
  })
  for(const s of sides){
    b.box(s*1.438,-1.293,0,.034,1.624,.174,dull)
    for(const t of sides){
      b.box(s*1.408,-1.296,t*.064,.044,1.618,.046,frame)
      b.box(s*1.398,-1.296,t*.033,.028,1.618,.018,seat)
      for(let j=0;j<5;j++){
        const y=-.638-j*.33
        b.rod(s*1.411,y,t*.087,s*1.411,y,t*.093,.011,bolt,6)
      }
    }
  }
}

const slot=graphic('pool:02 remnant drain',410,92,(g,w,h)=>{
  const r=rng(2826)
  fill(g,'#8a9189',0,0,w,h)
  for(let i=0;i<29;i++){
    const x=14*i+9
    if(i===0||i===28){
      for(const y of [11,79]){
        g.fillStyle='#464f50';g.beginPath();g.arc(x,y,4.65,0,2*pi);g.fill()
        line(g,'#b6b7aa',1.21,x-3.5,y,x+3.5,y)
      }
    }else{
      fill(g,'#5c635f',x-4,8,7,h-15)
      fill(g,'#d1cda9',x+4,10,1,h-21)
      g.clearRect(x-3,9,5,h-19)
    }
  }
  for(let i=0;i<184;i++)fill(g,'rgba(77,51,32,.26)',w*r(),h*r(),r()*4,.84+r())
})

// Transparent film over the lip, following the actual wet level. This
// is not a raised glass step. It disappears behind the gate when closed.
const lip=graphic('pool:02 spill',289,24,(g,w,h)=>{
  const r=rng(247)
  const grad=g.createLinearGradient(0,0,0,h)
  grad.addColorStop(0,'rgba(174,221,213,.72)')
  grad.addColorStop(.42,'rgba(158,203,199,.39)')
  grad.addColorStop(1,'rgba(123,174,178,.14)')
  g.fillStyle=grad;g.fillRect(0,0,w,h)
  for(let i=0;i<197;i++){
    const x=r()*w,y=r()*h
    fill(g,'rgba(199,237,225,.53)',x,.3+r()*2,r()*5,.8)
    line(g,'rgba(215,234,222,.22)',.7,x,y,x+r()*1.7-1,y+1+r()*8)
  }
})

function sill(b:Kit){
  // Flush removable drain at the dry edge. The residual 109 mm of water
  // spills here after drawdown. No false step under a 1.855 m opening.
  b.box(0,bottom+.003,.145,2.748,.006,.182,seat)
  for(const z of [.057,.233])b.box(0,bottom+.006,z,2.748,.012,.009,rail)
  for(let i=-1;i<=1;i++)b.print(i*.916,bottom+.011,.145,.912,.162,slot,up,
    {mat:'steel',color:0xc1c2bc,density:18})
  b.box(0,bottom+.004,0,2.825,.008,.09,seat)
  b.box(0,bottom+.008,.023,2.79,.005,.04,rail)
  b.motion({key:'drain',move:[0,-drawdown,0]},f=>{
    const h=level-drawdown-bottom-.011
    const slope=.01
    f.print(0,level-h/2,slope/2+.001,2.754,Math.hypot(h,slope),lip,[-Math.atan2(slope,h),0,0],
      {...trace,rough:.243})
  })
}

function drive(b:Kit){
  // The access cover is only on the dry side. A pair of lift stems enter
  // its headstock in the tiled pocket. Glands and elbows stay clear of
  // the warning lip and the return wall.
  b.group(0,.531,.36,0,k=>{
    k.box(0,0,.006,2.778,1.224,.012,seat)
    for(let j=-1;j<=1;j++){
      const x=j*.922
      k.box(x,0,.029,.911,1.198,.04,{...paint,color:j===-1?0xa1a99e:0x91a296,bevel:.008})
      for(const s of sides)for(const t of sides)screw(k,x+.413*s,.549*t,.049,.011,steel)
      if(!j){
        k.box(x,-.224,.053,.424,.173,.008,rail)
        k.print(x,-.224,.058,.381,.142,servicing)
        for(let i=0;i<4;i++){
          k.box(x,.138+i*.066,.051,.535,.034,.004,seat)
          k.box(x,.155+i*.066,.062,.54,.019,.033,primer,[-.289,0,0])
        }
      }
      for(const s of sides){
        for(const y of [-.051,.051])k.cyl(x+.34*s,y,.069,.012,.041,rail,8,out)
        k.cyl(x+.34*s,0,.089,.012,.121,rail,8)
        for(const y of [-.42,.42]){
          k.box(x+.383*s,y,.053,.078,.039,.008,rail)
          k.cyl(x+.399*s,y,.061,.013,.067,rail,7)
        }
      }
    }
  })
  for(const s of sides){
    b.box(s*.89,1.4175,.442,.295,.030,.159,frame)
    b.box(s*.89,2.392,.401,.276,1.943,.082,primer)
    b.box(s*.89,2.392,.449,.207,1.843,.016,frame)
    b.box(s*.89,2.392,.457,.106,1.819,.021,rail)
    for(const y of [1.48,2.09,2.699,3.297]){
      b.box(s*.89,y,.47,.259,.035,.011,frame)
      for(const t of sides)screw(b,s*.89+.104*t,y,.4755,.0072)
    }
    b.box(s*.89,3.411,.44,.364,.168,.16,frame)
    b.cyl(s*.89,3.591,.43,.057,.191,rail,12)
    b.cyl(s*.89,3.715,.43,.092,.064,frame,12)
    b.cyl(s*.89,3.775,.43,.022,.058,bronze,9)
  }
  b.box(0,3.792,.428,2.135,.124,.136,primer)
  b.cyl(0,4.28,.414,.056,.04,frame,9)
  b.cyl(0,4.045,.414,.024,.488,rail,8)
  b.cyl(0,3.884,.414,.044,.059,frame,9)
}

function tracks(b:Kit){
  // A separate pair of channels accepts stop logs while the main gate
  // is being serviced. Hooks carry the flanges off the wet wall, clear
  // of both the cheek tiles and the traversing depth pointer.
  for(const s of sides){
    for(let j=0;j<6;j++){
      const y=-.118-j*.345
      if(j===0||j===2&&s<0||j===4&&s>0){
        b.print(s*1.857,y-.162,-.3617,.237,.35,leach,pi,trace)
      }
      b.box(s*1.84,y,-.369,.179,.105,.018,rail)
      b.box(s*1.84,y,-.427,.087,.048,.098,dull)
      b.cyl(s*1.84,y+.031,-.446,.022,.014,bronze,6)
      for(const t of sides)b.rod(s*1.84+.068*t,y,-.378,s*1.84+.068*t,y,-.387,.011,bolt,7)
    }
    for(const t of sides)b.box(s*1.821,-1.051,-.518+.037*t,.089,2.108,.01,rail)
    b.box(s*1.863,-1.051,-.518,.012,2.108,.065,dull)
    b.box(s*1.821,.008,-.518,.092,.01,.088,bronze)
    b.block(s*1.825,-1.046,-.461,.144,2.118,.202,'02-log-slot')
  }
}

export function drawgate(b:Kit){
  gauge(b)
  gate(b)
  tracks(b)
  sill(b)
  drive(b)
}
