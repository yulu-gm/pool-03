// Only the east mechanical lobby. All positions are inside the original
// returns, cupboards and V7H collision hulls. In a screen frame +Z looks
// into the common approach and -Z into one of the two turning aisles.
import { CircleGeometry, CylinderGeometry } from 'three'
import type { Kit } from '../../shared/kit'
import { graphic, fill, type, border, line, circle, stain } from '../../../print'
import { sides, pi, ink, trim, putty, nickel, bright, bronze, cove, bronzeRail, recess, reveal, plate } from './finish'
import { rng, out, up, screw, nicks, turned, ring } from '../craft/shop'

const oxide=trim('rust',0x865431,.71)
const edge=trim('steel',0x868578,.43)
const dust=trim('trace',0x97826a,.91)
const beige=trim('enamel',0xb3aa93,.51)
const amber=trim('wood',0xa27140,.44)
const draught=trim('rubber',0x504d43,.72)
const drawn=trim('steel',0x585951,.45)

// Carbon copy mounted opposite the switchboards. No clue or puzzle flag
// here. C is a mechanical key, the video interlock belongs to D alone.
const drawing=graphic('gate:E3:control',373,273,(g,w,h)=>{
  const blue='#2c4853',red='#8b3924',paper='#d0c6a5',mono='bold monospace'
  fill(g,paper,0,0,w,h)
  border(g,blue,7,8,w-14,h-16,1.8)
  line(g,blue,1.4,7,39,w-7,39)
  type(g,'EAST SERVICE  /  120 V CONTROLS',142,24,15,blue,250)
  line(g,blue,1.2,274,8,274,39)
  type(g,'E – 03',320,24,19,blue,76,mono)
  // Line / neutral rails, standby relay, auxiliary contacts and pilots.
  line(g,blue,2,40,57,40,200)
  line(g,blue,2,337,57,337,200)
  for(const [i,y] of [81,133,185].entries()){
    for(const x of [40,337])circle(g,blue,x,y,2.8)
    type(g,String(i+1),23,y,13,blue,16,mono)
    line(g,blue,1.6,40,y,94,y)
    line(g,blue,1.6,124,y,250,y)
    if(i===0){
      line(g,blue,1.7,94,y,121,y-12)
      for(const x of [94,124])border(g,blue,x-2,y-2,4,4,1)
      type(g,'B1 VIDEO',109,y-22,11,blue,91,mono)
    }else{
      for(const x of [102,116]){
        line(g,blue,1.8,x,y-8,x,y+8)
        line(g,blue,1.5,x,y,x===102?94:124,y)
      }
      type(g,i===1?'CR-1':'C LOCK',109,y-16,11,blue,70,mono)
    }
    line(g,blue,1.6,280,y,337,y)
    circle(g,blue,265,y,15)
    circle(g,paper,265,y,13.5)
    if(i===0)type(g,'CR-1',265,y,10,blue,23,mono)
    else for(const s of sides)line(g,blue,1.6,255,y+s*10,275,y-s*10)
    type(g,['D RELEASE','D PILOT','C PILOT'][i],260,y-23,11,blue,92,mono)
  }
  for(const y of [207,238])line(g,blue,1.2,7,y,w-7,y)
  type(g,'C  /  KEY ONLY',89,223,15,blue,142,mono)
  line(g,blue,1.2,165,207,165,265)
  type(g,'D  /  REMOTE RELEASE',265,223,15,red,184,mono)
  type(g,'FACILITIES   •   AS BUILT',87,251,10,blue,144)
  type(g,'REV   2     10-07-96     R H',264,251,11,blue,183,mono)
  g.save();g.translate(180,131);g.rotate(-.105)
  border(g,red,-43,-25,86,21,1.7)
  type(g,'REVISED',0,-14,15,red,80,mono)
  g.restore()
  fill(g,'#f6eace70',186,1,1.4,h);fill(g,'#4b301e32',188,1,2,h)
  stain(g,w,h,.15)
})
function framedDiagram(k:Kit){
  // Backboard, ambered paper, clear acrylic and four lengths of folded
  // aluminium. The two bottom corners carry the weight on a steel lip.
  k.box(0,0,.004,.683,.508,.008,ink('enamel',0x4e514b))
  k.print(0,0,.0092,.649,.473,drawing)
  k.box(0,0,.013,.648,.472,.004,trim('glass',0xc6d4c6,.27))
  for(const s of sides){
    k.box(0,s*.245,.014,.681,.016,.019,bronze)
    k.box(.333*s,0,.014,.016,.474,.019,bronze)
    k.box(0,s*.2355,.018,.649,.003,.004,bright)
    k.box(.3235*s,0,.018,.003,.469,.004,bright)
    screw(k,.293*s,-.245,.0235,.004)
  }
}

// Soft dust/mark of a rubber cart wheel. Local to the floor at the turns
// and to the kick plates, never emitted as a repeating finish.
const drag=graphic('gate:rub',155,61,(g,w,h)=>{
  const r=rng(209)
  g.lineCap='round'
  for(let i=0;i<430;i++){
    const k=r(),x=12+k*(w-32),y=11+k*k*33+(r()-.5)*(18-8*k)
    g.globalAlpha=(.032+.23*r()**2)*Math.sin(pi*k)
    line(g,i%6?'#211c17':'#c1ad88',.42+r()**3*3,x,y,x+3+r()*12,y+k*r()*6)
  }
})
export function wheelMark(b:Kit,x:number,z:number,w:number,angle:number){
  b.group(x,0,z,angle,k=>k.print(0,.0014,0,w,w*.39,drag,up,dust))
}

export function gateScreen(k:Kit,south:boolean){
  k.box(0,1.09,0,4.83,2.18,.196,ink('paint',south?0xa9a38c:0xadad9b,.72))
  k.block(0,1.11,0,4.89,2.22,.275,'stair:spandrel')
  k.box(0,2.2,0,4.91,.04,.235,{...putty,bevel:.006})
  for(const s of sides){
    k.box(2.414*s,1.09,0,.027,2.18,.209,edge)
    k.box(2.418*s,.093,0,.045,.186,.214,cove)
    k.box(2.435*s,.016,0,.018,.032,.242,draught)
    k.box(2.427*s,.83,0,.034,.122,.252,reveal)
    k.box(2.429*s,.83,0,.032,.089,.201,{...bronzeRail,bevel:.007})
    k.group(2.4275*s,0,0,s*pi/2,m=>{
      for(const h of [.233,1.042,2.101])for(const t of sides)screw(m,.073*t,h,0,.0056)
      for(const t of sides)m.box(t*.094,1.54,.0008,.003,1.24,.0018,nickel)
      if((s>0)===south)nicks(m,0,.83,.018,.17,103,amber)
    })
    // Joint strips on the 4 ft panel centres, mechanically fixed end
    // return over the lining, coved rubber toe and folded top cap.
    k.group(0,0,0,s===1?0:pi,m=>{
      for(const x of [-1.219,0,1.219]){
        m.box(x,1.181,.099,.007,1.98,.002,trim('enamel',0x837d69))
        m.box(x+.0038,1.181,.1,.002,1.98,.002,beige)
      }
      m.box(0,2.176,.108,4.849,.038,.012,beige)
      m.box(0,2.154,.1,4.835,.006,.004,reveal)
      m.box(0,.093,.105,4.817,.186,.014,cove)
      m.box(0,.183,.11,4.817,.009,.007,draught)
      m.box(0,.023,.114,4.865,.035,.009,cove,[-.42,0,0])
      m.box(0,.008,.126,4.865,.016,.019,draught)
      m.box(0,.83,.111,4.832,.122,.026,reveal)
      m.box(0,.83,.128,4.726,.087,.018,{...bronzeRail,bevel:.0035})
      m.box(0,.881,.125,4.766,.006,.006,bronze)
      m.box(0,.778,.124,4.766,.004,.005,recess)
      for(const t of sides){
        m.box(t*2.396,1.175,.102,.035,1.977,.008,nickel)
        m.box(t*2.381,1.175,.106,.005,1.977,.002,drawn)
        m.box(t*2.403,.83,.108,.079,.123,.052,{...drawn,bevel:.009})
        screw(m,t*2.404,.83,.134,.006)
        m.box(t*1.77,.828,.1377,.003,.082,.002,reveal)
      }
      if(s>0){
        nicks(m,-1.894,.834,.137,.117,231,amber)
        nicks(m,2.245,.796,.137,.19,612,beige)
      }
    })
  }
  if(!south){
    plate(k,0,1.57,.098,1.53,.329,'MECHANICAL ACCESS','MAINTENANCE STAFF ONLY','C')
    for(const t of sides)screw(k,.736*t,1.57,.117,.006)
  } else {
    k.group(.633,1.516,-.098,pi,framedDiagram)
    wheelMark(k,2.768,.418,.71,-.215)
    wheelMark(k,2.862,.316,.28,-.123)
  }
}

// Imprinted wire in the safety light. A single translucent receiver sits
// on the wired pane, rather than hundreds of overlapping metal cylinders.
const wired=graphic('gate:lites',153,243,(g,w,h)=>{
  const r=rng(611)
  for(let i=-h;i<=w+h;i+=12){
    line(g,'#241e1a95',.66,i,0,i+h,h)
    line(g,'#251f1b88',.7,i,0,i-h,h)
  }
  for(let i=0;i<136;i++){
    const x=r()*w,y=h*(1-r()**3*.12)
    line(g,'#85715459',.25+r()*1.15,x,y,x+4*r(),h)
  }
  border(g,'#66483474',0,0,w,h,6)
})
// Ribbed bullseye in front of the two miniature bulbs. The scallops refract
// locally, with the hot core and the outer ring in the same on/off circuit.
const lens=graphic('gate:pilot',86,86,(g,w,h)=>{
  const c=w/2
  const grad=g.createRadialGradient(c,c,0,c,c,c)
  for(const [r,col] of [[0,'#ffffff'],[.25,'#f6f5e7'],[.55,'#dfddce'],[.89,'#bdb7ae'],[1,'#7c7671']] as const)
    grad.addColorStop(r,col)
  g.fillStyle=grad;g.fillRect(0,0,w,h)
  for(let i=0;i<31;i++){
    const a=2*pi*i/31,u=Math.cos(a),v=Math.sin(a)
    line(g,'#34312f7b',1.75,c+20*u,c+20*v,c+37*u,c+37*v)
    line(g,'#f0efe6d0',1,c+21*u-v,c+21*v+u,c+35*u-v,c+35*v+u)
  }
  for(const r of [15,18,37,41]){
    g.beginPath();g.arc(c,c,r,0,2*pi)
    g.strokeStyle='#221f1b96';g.lineWidth=r===41?3:1.6;g.stroke()
  }
  g.beginPath();g.arc(c,c,10,pi+.4,pi*1.34)
  g.strokeStyle='#ffffffcd';g.lineWidth=3;g.stroke()
})
const eye=new CircleGeometry(.0299,27)
export function pilotLens(m:Kit,y:number,live:boolean){
  m.mesh(eye,0,y,.106,{mat:'led',color:live?0xadf836:0xfd4e12,mark:lens,
    emit:live?1.47:1.88,circuit:9,density:0,shadow:false})
}

// Scattered key and tag scratches, darkest on the lower quadrant where
// a dropped ring drags. Geometry for the bolt lies on the turning plug.
const keys=graphic('gate:wear',98,124,(g,w,h)=>{
  const r=rng(8171)
  for(let i=0;i<433;i++){
    const a=r()*pi*2,d=24+20*r()**3
    const x=w*.5+d*Math.cos(a),y=45+d*Math.sin(a)
    g.globalAlpha=.13+.6*r()
    line(g,i%4?'#4e3920':'#ecd295',r()+.22,x,y,x-(y-45)*.24*r(),y+r()*9)
  }
})
const handling=graphic('gate:polish',195,53,(g,w,h)=>{
  const r=rng(2125)
  const grad=g.createRadialGradient(83,26,2,83,26,69)
  grad.addColorStop(0,'#c9b49364');grad.addColorStop(.39,'#cfb58d35')
  grad.addColorStop(1,'#c4976a00')
  g.fillStyle=grad;g.fillRect(0,0,w,h)
  for(let i=0;i<143;i++){
    const x=w*(.5+(r()-.5)*(.47+.52*r())),y=4+r()*(h-8)
    g.globalAlpha=.02+.14*r()
    line(g,i%5?'#d4b784':'#63543e',.42+r()**2*1.1,x-2-r()*8,y,x+1+r()*6,y+r()-.5)
  }
})
const touch=trim('trace',0xdac9af,.76)
const face=trim('brass',0x917846,.41)
const blued=trim('enamel',0x615039,.48)
export function brassTrim(m:Kit,x:number,s:number,isC:boolean){
  m.box(x,1.038,.074,.622,.093,.042,{...face,bevel:.006})
  m.box(x,1.038,.099,.472,.049,.009,{...blued,bevel:.0025})
  const at=isC?(s>0?-.041:.049):(s>0?.103:-.098)
  if(isC||s<0)m.print(x+at,1.038,.1046,s>0?.293:.205,.045,handling,[0,0,s<0?pi:0],touch)
}

const plating=trim('brass',0xbda569,.41)
const escutcheon=trim('brass',0x9b824d,.37)
const emblem=graphic('gate:cylinder',60,36,(g,w,h)=>{
  fill(g,'#ad965e',0,0,w,h)
  type(g,'C',31,19,31,'#3f3729',31, 'bold serif')
  stain(g,w,h,.235)
})

// At 1.73 m. The returns close the gap between the rolled beads on the two
// faces of the 58 mm thick door and the 11 mm pane at its centre plane.
export function rebate(m:Kit,x:number,w:number,h:number){
  const y=1.73
  m.print(x,y,.0068,w-.039,h-.039,wired,0,trim('trace',0xd4c7af,.4))
  for(const s of sides){
    m.box(x+s*(w/2-.009),y,0,.018,h,.049,edge)
    m.box(x,y+s*(h/2-.009),0,w-.036,.018,.049,edge)
    m.box(x+s*(w/2-.02),y,0,.004,h-.036,.017,draught)
    m.box(x,y+s*(h/2-.02),0,w-.044,.004,.017,draught)
    m.box(x+s*(w/2+.014),y,.039,.004,h+.028,.004,bright)
    for(const t of [-1,0,1])screw(m,x+s*w/2,y+t*.243,.04,.0045)
  }
}
export function fireLeaf(m:Kit,x:number,side:number,isC:boolean){
  // Seal the thin direct sightline on the latch edge and undercut without
  // adding a static obstruction when both leaves are at their stops.
  if(side>0)m.box(.006,1.2,-.034,.034,2.359,.01,drawn)
  m.box(x,.013,.01,.813,.012,.025,draught)
  for(const t of sides){
    const a=x+.29*t
    m.box(a,1.038,.048,.103,.14,.03,{...drawn,bevel:.005})
    m.box(a+.044*t,1.038,.071,.031,.101,.039,{...edge,bevel:.004})
    m.box(a+.044*t,1.038,.0915,.016,.082,.003,bright)
    // A washer on either side of the brass push rail.
    for(const h of [.977,1.099])screw(m,a,h,.063,.0045)
    screw(m,x+.173*t,1.297,.048,.0036)
    m.box(x,.139+t*.113,.035,.754,.002,.0016,edge)
  }
  m.box(x,1.038,.04,.489,.081,.021,draught)
  m.box(x,1.061,.1035,.463,.004,.0021,plating)
  m.box(x,1.015,.1035,.463,.004,.0021,escutcheon)
  // The C leaf under the cylinder gets the most use. D opens under
  // remote release. Only its hinge-side plate has a shorter scuff.
  if(isC||side<0){
    const h=side>0?.153:isC?.076:.11
    const d=side>0?.411:isC?.209:.297
    m.print(x+(isC?.036:-.11)*side,h,.0363,d,d*.312,drag,
      [0,0,side>0?-.105:isC?pi-.409:.24],dust)
  }
  // Edge latch and strike, visible when approaching from the landing.
  m.group(.005*side,0,0,-side*pi/2,k=>{
    k.box(0,1.026,.001,.041,.246,.002,edge)
    k.box(0,1.038,.0021,.014,.044,.0013,recess)
    for(const t of sides)screw(k,0,1.026+t*.092,.002,.0027)
  })
  if(!isC||side<0)return
  const cx=.108
  ring(m,[cx,.916,.065],.0257,.0015,recess,0,19)
  ring(m,[cx,.916,.064],.04,.0024,bright,0,23)
  for(const t of sides)screw(m,cx+t*.033,.806,.0385,.004)
  m.print(cx,.841,.04,.057,.036,emblem)
  m.print(cx,.901,.0664,.083,.106,keys,0,trim('trace',0xf0e9ce,.82))
  for(const t of sides)screw(m,cx+t*.024,.841,.0405,.0026,plating)
}
export function pilotBox(k:Kit){
  for(const s of sides){
    k.box(s*.158,1.378,.071,.007,.578,.004,edge)
    for(const t of sides)screw(k,s*.142,1.378+t*.266,.07,.005)
    k.box(0,1.378+s*.28,.071,.311,.004,.003,bright)
  }
  for(const y of [1.21,1.48]){
    // The slight dome is retained by the nickel ring, and remains
    // independent of the colour detent inside the case.
    turned(k,[0,y,.104],[[.03,0],[.029,.004],[.024,.008],[.015,.01],[0,.011]],
      trim('glass',0xd3d2bf,.106),23,out)
    k.cyl(0,y,.083,.047,.019,drawn,20,out)
    k.cyl(0,y,.093,.045,.011,nickel,20,out)
    k.cyl(0,y,.099,.035,.008,draught,18,out)
    ring(k,[0,y,.103],.031,.0026,edge,0,21)
    for(const t of sides)screw(k,.122*t,y+.101,.09,.0037)
  }
  k.cyl(0,1.69,.023,.022,.023,edge,6)
  k.cyl(0,1.701,.023,.018,.014,bright,10)
  k.cyl(0,2.189,.023,.018,.052,edge,9)
  k.cyl(0,2.205,.023,.019,.012,bright,9)
  k.cyl(0,3.133,.023,.017,.034,edge,9)
  for(const y of [1.74,2.46,3.09]){
    k.box(0,y,.004,.108,.022,.008,nickel)
    for(const t of sides)screw(k,.042*t,y,.008,.0046)
  }
}

// The original east corridor header finished flush with the gate side.
// Mount the return wayfinding on that side only. Both stair runs keep
// their own C and D lettering on the opposite wall.
export function returnHeader(b:Kit){
  b.group(20.8,0,1.2,pi/2,k=>{
    plate(k,0,2.627,0,.996,.224,'EAST CORRIDOR','OFFICES','',false,407)
    for(const t of sides)screw(k,t*.471,2.627,.019,.0052)
    wheelMark(k,-.279,.442,.451,-1.31)
  })
}

// A non-interactive mechanical fire gong above the eastern return. Distinct
// from the decoy bell. Its EMT runs directly up into the suspended ceiling.
export function fireGong(b:Kit){
  b.group(30.75,2.198,4.176,-pi/2,k=>{
    const red=ink('enamel',0x8d3524,.42)
    k.cyl(0,.565,.026,.012,.775,nickel,10)
    k.cyl(0,.943,.026,.025,.017,edge,12)
    k.cyl(0,.18,.026,.018,.036,drawn,8)
    for(const y of [.281,.81]){
      k.box(0,y,.005,.091,.022,.01,nickel)
      k.box(0,y,.024,.036,.022,.037,edge)
      for(const t of sides)screw(k,t*.034,y,.01,.0044)
    }
    k.box(0,.021,.031,.218,.283,.062,drawn)
    k.box(0,.017,.065,.228,.273,.016,edge)
    k.cyl(0,0,.094,.096,.106,drawn,16,out)
    k.cyl(0,0,.091,.156,.01,oxide,20,out)
    turned(k,[0,0,.087],[[.157,0],[.16,.037],[.158,.049],[.146,.067],[.117,.079],[.032,.088],[0,.088]],red,24,out)
    k.cyl(0,0,.178,.029,.012,beige,14,out)
    k.cyl(0,0,.189,.013,.017,nickel,6,out)
    k.rod(.089,.092,.073,.173,.078,.12,.006,edge,7)
    k.ball(.174,.077,.12,.015,nickel,8)
    // Label on the small pressed cover under the bell, with screw heads.
    plate(k,0,-.211,0,.24,.073,'FIRE','','',true,485)
    for(const t of sides)screw(k,.094*t,-.211,.019,.0043)
  })
  wheelMark(b,30.36,4.176,.48,.514)
}

// Labels turn with the pipe. Text is duplicated on the opposite face so both
// turns around the screen can distinguish supply from return. The exact same
// 24-sided radius is used on the rolled label and on the painted pipe.
function marker(hot:boolean,down:boolean){
  return graphic('gate:loop:'+hot+':'+down,130,56,(g,w,h)=>{
    const fg=hot?'#3e261a':'#eee0b9',bg=hot?'#dbbd7d':'#842f22'
    fill(g,bg,0,0,w,h);border(g,fg,3,3,w-6,h-6,1.7)
    type(g,'H.W.',78,18,17,fg,68)
    type(g,hot?'SUPPLY':'RETURN',78,37,15,fg,76)
    const a=down?-1:1
    line(g,fg,6,23,28+a*14,23,28-a*11)
    line(g,fg,5,13,28-a*2,23,28-a*14,33,28-a*2)
    stain(g,w,h,.19)
  })
}
const corrosion=graphic('gate:seep',157,63,(g,w,h)=>{
  const r=rng(3294)
  for(let i=0;i<358;i++){
    const x=w*r(),d=.57*.5+.7*Math.cos((x-73)*.054)**8
    g.globalAlpha=(.4+.33*r())*d
    const l=r()**4*(h-9)*d
    line(g,i%5?'#7a4f2e':'#e6aa68',.57+r()**3*4,x,0,x+r()-.5,3+l)
  }
})
const patina=new CylinderGeometry(.1032,.1032,.218,24,1,true)
const wrap=new CylinderGeometry(.1048,.1048,.115,12,1,true,-pi/2,pi)
export function pipeTags(k:Kit,x:number,z:number,right:boolean,hot:boolean){
  if(right===hot)k.mesh(patina,x,1.751,z,{...dust,mark:corrosion},right?.785:1.57)
  else k.mesh(patina,x,.522,z,{...dust,mark:corrosion},[pi,right?.145:pi,0])
  for(const yaw of [0,pi]){
    k.mesh(wrap,x,1.412,z,{...trim('vinyl',0xffffff,.48),mark:marker(hot,right===hot)},yaw)
  }
  for(const t of sides){
    k.cyl(x,1.412+t*.077,z,.104,.006,beige,24)
    for(const u of sides){
      k.cyl(x+.112*t,.034,z+.112*u,.011,.011,drawn,6)
      k.cyl(x+.112*t,.041,z+.112*u,.006,.007,nickel,8)
    }
  }
  // Grouted floor ferrule and full perimeter clamp. A small rust bloom sits
  // only where the escutcheon has trapped moisture near the floor.
  k.cyl(x,.057,z,.138,.014,edge,24)
  k.cyl(x,.136,z,.126,.012,edge,24)
  k.cyl(x,.144,z,.114,.008,oxide,24)
  if(right&&!hot||!right&&hot){
    k.print(x,.0016,z,.599,.599,
      graphic('gate:weep',121,121,(g,w,h)=>{
        const r=rng(2231)
        for(let i=0;i<512;i++){
          const a=r()*pi*2,d=35+r()**3*18
          g.globalAlpha=(.066+.14*r())*(1-(d-35)/19)
          circle(g,i%4?'#65311b':'#97926a',w/2+Math.cos(a)*d,h/2+Math.sin(a)*d,r()**3*6+1)
        }
      }),up,dust)
  }
}
