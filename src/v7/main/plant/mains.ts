import type {Kit, Surface, XYZ} from '../../shared/kit'
import { graphic, type, fill, line, circle, stain, serviceLabel } from '../../../print'
import { api as a, side, pi, paint, small, round, out, along, tube, ring, screw, label, danger, bail, nicks } from '../craft/shop'
import { disconnect, indicator } from '../craft/controls'
import { plate, bulkhead, strip, zinc, charcoal, slabDrain, dot, seep } from './fixtures'
import {insulation,station} from './systems'
import {bonnet,needle,purge} from './instrument'
import {flange} from './coupling'
import {castValve} from './valve-casting'
import {serviceLamp} from './service-lamp'
import {pipeSides,pipeID,spindle,corrosion} from './valve'

const gauge=graphic('B1:psi',189,189,(g,w,h)=>{
  const n=w/2
  g.save();g.beginPath();g.arc(n,n,n,0,2*pi);g.clip()
  circle(g,'#ded8c8',n,n,n)
  const at=(i:number,r:number)=>[n+r*Math.sin((i-12)*.189),n-r*Math.cos((i-12)*.189)]
  for(let i=0;i<=24;i++){
    const c=i>19?'#b5462e':'#2c3026'
    line(g,c,i%4?1:3,...at(i,84),...at(i,i%4?76:72))
    if(i%4===0){
      const [x,y]=at(i,56)
      type(g,String(i*10),x,y,14,c,31,'bold serif')
    }
  }
  type(g,'MERCER',n,n-22,10,'#514739',44,'bold serif')
  type(g,'P.S.I.',n,n+29,12,'#262621',54)
  type(g,'05   /   84',n,n+61,11,'#574a3e',74,'bold monospace')
  // Traces left when the zero was reset, outside the calibrated scale.
  for(let i=0;i<61;i++){
    const t=pi*i/31
    line(g,i%4?'#6f4c1a73':'#1e20174c',.71,n+88*Math.cos(t),n+88*Math.sin(t),n+89*Math.cos(t+.038),n+89*Math.sin(t+.038))
  }
  const rim=g.createRadialGradient(n,n,68,n,n,94)
  rim.addColorStop(0,'#8f723400');rim.addColorStop(.87,'#5e482334');rim.addColorStop(1,'#301c13ac')
  g.fillStyle=rim;g.fillRect(0,0,w,h)
  stain(g,w,h,.153)
  g.restore()
})
const steel=paint('steel',0xa6aaa1,.47)
const cast=paint('enamel',0x525f5c,.56)
const support=paint('enamel',0x545f5c,.409,.005)
const fireMain=paint('enamel',0xa44932,.31)
const returnMain=paint('enamel',0x647a72,.348)
const lightBlue=paint('paint',0x596964,.42)
const hardware=small(a.iron)
const orange=small(paint('rubber',0xde5b1e,.48))
const old=small(paint('rust',0x834627))

function valve(k:Kit,x:number,y:number,z:number,yaw:number,index:number){
  k.group(x,y,z,yaw,b=>{
    b.cyl(0,0,0,.281,.322,cast,22,along)
    b.cyl(0,0,.219,.163,.191,cast,19,out)
    castValve(b,index)
    for(const s of side){
      b.box(s*.084,0,.473,.035,.054,.276,cast)
      b.box(s*.049,0,.601,.119,.058,.041,cast)
    }
    spindle(b,index)
    bonnet(b,index)
    if(index===4)purge(b)
    for(let i=0;i<5;i++){
      const t=(i+.12)*pi*.4
      const centre=index===1||index===4
      // End the spoke just inside the boss and rim. One sample at
      // either buried end would otherwise darken the entire length.
      const u=Math.sin(t),v=Math.cos(t)
      b.rod(.065*u,.065*v,.7024,.316*u,.316*v,.6845,.014,
        {...a.red,axialStep:.066,rough:.342},centre?16:8)
    }
    // Keep the entire protruding handwheel out of the player capsule.
    b.block(0,0,.533,.696,.697,.561,'pipe:valve')
    b.cyl(-.762,0,.305,.038,.232,a.brass,10,out)
    b.cyl(-.762,.128,.416,.028,.255,a.brass,12)
    b.cyl(-.762,.2,.416,.046,.078,a.brass,6)
    const rim=index===1||index===4?64:36
    b.cyl(-.762,.339,.423,.117,.091,cast,rim,out)
    b.cyl(-.762,.339,.473,.114,.019,zinc,rim,out)
    b.print(-.762,.339,.484,.204,.204,gauge)
    needle(b,index)
    b.cyl(-.762,.339,.494,.103,.004,small(a.glass),rim,out)
    b.block(-.762,.22,.373,.242,.465,.25,'pipe:gauge')
  })
}

export function gallery(b:Kit){
  for(const s of side){
    const z=.35+s*4.56,yaw=s<0?0:pi
    b.block(12.89,1.662,z,25.501,2.604,.713,'pipe:main')
    for(let line=0;line<3;line++){
      const y=.77+.96*line,body=line===1?fireMain:line?steel:returnMain
      // Each spool ends inside a bolted gasket. Let the four specular
      // sources and the baked room reflection follow the actual run,
      // instead of reflecting the middle luminaire at either end.
      const welds=[.113,2.84,9.063,15.286,21.509,25.647]
      for(let j=1;j<welds.length;j++){
        const a=welds[j-1]+(j>1?.0059:0),c=welds[j]-(j<5?.0059:0)
        b.cyl(.5*(a+c),y,z,.24,c-a,{...body,axialStep:.109},pipeSides,along)
      }
      for(const x of [.132,25.63])b.cyl(x,y,z,.315,.092,a.rim,20,along)
      for(let i=0;i<4;i++){
        const xx=welds[i+1],aged=(i*3+line+(s<0?2:0))%5===0
        flange(b,xx,y,z,body,aged)
        if(aged||line===1)corrosion(b,xx,y,z,s,aged,i)
      }
      for(const x of [6.36,16.18,22.63])pipeID(b,x,y,z,yaw,line)
    }
    for(let i=0;i<6;i++){
      const x=1.9+i*4.28,post=.35+s*4.2
      b.box(x,1.7,post,.108,3.399,.101,support)
      b.block(x,1.7,post,.143,3.4,.161,'pipe:frame')
      for(const h of [.019,3.382]){
        b.box(x,h,post,.338,.036,.243,support)
        for(const t of side)b.cyl(x+.118*t,h<1?.051:3.352,post,.022,.034,zinc,6)
      }
      for(const y of [.77,1.73,2.69]){
        b.box(x,y-.276,z+s*.004,.092,.064,.835,support)
        b.rod(x,y-.47,post,x,y-.318,z,.022,hardware,6)
        b.cyl(x,y,z,.254,.065,zinc,16,along)
        b.cyl(x,y-.043,post-s*.061,.017,.063,zinc,6,out)
      }
      if(i===(s<0?2:3)){
        serviceLamp(b,x,post,s)
        b.cyl(x,3.111,post-s*.066,.009,.524,zinc,6)
      }
    }
    for(const X of [4.479,12.564,21.024]){
      const x=X+(s<0?0:.613)
      valve(b,x,s<0?1.73:.77,z,yaw,(s>0?3:0)+(X<7?0:X<16?1:2))
      if(X===12.564){
        slabDrain(b,'pipe',s<0?0:1)
      }
    }
    // Overhead continuous rack and return feeds. Tees actually leave the
    // primary pipe, bend through a radius and terminate through a ceiling sleeve.
    for(const x of [5.21,19.664]){
      // A long-radius steel elbow, with tangent runs either side of the
      // 250 mm bend. Two circumferential beads catch the passing light.
      const path:XYZ[]=[[x,2.69,z-s*.201],[x,2.69,z-s*.655]]
      for(let k=0;k<=6;k++){
        const a=k*pi/12
        path.push([x,2.94-.25*Math.cos(a),z-s*(.753+.25*Math.sin(a))])
      }
      path.push([x,3.038,z-s*1.003],[x,3.396,z-s*1.003])
      tube(b,path,.09,paint('steel',0xa2a59d,.236),24,18)
      ring(b,[x,2.69,z-s*.719],.089,.005,a.iron,0,18)
      ring(b,[x,2.974,z-s*1.003],.089,.005,a.iron,out,18)
      // The socket is welded to the branch neck. A split cover traps
      // the packing against the concrete sleeve.
      b.cyl(x,2.69,z-s*.235,.103,.073,steel,18,out)
      b.cyl(x,2.69,z-s*.291,.129,.077,cast,18,out)
      b.cyl(x,2.69,z-s*.338,.103,.017,zinc,18,out)
      const end=z-s*1.003
      b.cyl(x,3.35,end,.137,.1,cast,18)
      b.cyl(x,3.293,end,.155,.014,zinc,18)
      b.cyl(x,3.281,end,.104,.01,charcoal,18)
      for(const d of side)b.cyl(x+.123*d,3.277,end,.014,.018,zinc,6)
    }
    const rack=.35+s*1.465
    for(let i=0;i<3;i++){
      const dz=(i-1)*.193
      b.cyl(12.889,3.052,rack+dz,i===1?.071:.052,25.487,{...(i===1?cast:steel),axialStep:.321},16,along)
    }
    for(let i=0;i<8;i++){
      const x=1.445+3.199*i
      b.box(x,2.956,rack,.065,.047,.722,support)
      for(const t of side){
        b.cyl(x,3.148,rack+t*.321,.01,.479,zinc,7)
        b.cyl(x,2.924,rack+t*.321,.018,.019,hardware,6)
        b.box(x,3.381,rack+t*.321,.092,.038,.074,cast)
      }
      b.box(x,2.992,rack,.061,.025,.522,hardware)
      if(i===1||i===6){
        // Keep the centre of the aisle clear. The four reserve fittings
        // on the two outer valve stations throw across the pipes.
        const y=2.783
        b.box(x,2.818,rack,.152,.231,.021,cast)
        b.box(x,2.924,rack,.152,.019,.151,cast)
        for(const t of side)b.cyl(x,2.907,rack+t*.056,.012,.019,zinc,6)
        b.cyl(x+.105,3.107,rack-s*.105,.009,.579,zinc,8)
        b.box(x+.105,3.388,rack-s*.105,.098,.024,.053,cast)
        b.rod(x+.105,2.827,rack-s*.105,x+.105,2.827,rack+s*.041,.009,zinc,8)
        // A pressed return lip keeps direct tungsten off the soffit.
        // The higher output pair service the two outer isolation valves.
        const power=i===6?.759:.512
        b.box(x,y+.0991,rack+s*.135,.407,.0024,.248,paint('enamel',0xbab4a2,.371))
        b.box(x,y+.093,rack+s*.259,.408,.015,.0025,a.iron)
        bulkhead(b,x,y,rack+s*.0105,s<0?pi:0,power,4.2*power/.413)
      }
    }
    // The splash board sits on the curb. Its back terminates on the
    // same blockwork at ±5.5 m as the upper lining.
    b.box(12.875,.106,z+s*.8125,25.55,.212,.255,paint('concrete',0x837e70))
  }
  station(b)
  for(let i=0;i<5;i++){
    // One opal batten beyond the south rack washes the far valve and
    // the parking door reveal. The centre diffuser keeps the drip line.
    const power=[1.103,.361,1.109,.212,.952][i]
    const z=i===0?2.918:i===1?-.434:.35
    strip(b,i===1?6.935:2.549+5.12*i,z,false,power,i%2?0xffdfab:0xaedbea,2.848,3.4,
      {diffuse:true,sideGlass:i%2===0})
  }
  plate(b,25.648,2.871,.35,-pi/2,1.929,.41,'SERVICE STAIR','OFFICES  •  UPPER LEVELS','C',false,true)
  for(const z of [-1.583,2.286])bulkhead(b,25.649,2.036,z,-pi/2,.359)
  for(const x of [1.633,6.739,11.854,16.96,22.066])b.box(x,.0016,.35,.014,.0031,10.815,charcoal)
  for(const z of [-2.493,3.193])b.box(12.906,.00087,z,25.46,.0017,.052,small(lightBlue))
}

const oneLine=graphic('B1:riser',283,342,(g,w,h)=>{
  const ink='#34382e',hues=['#b2492b','#637360','#3a6d75','#3e4242']
  fill(g,'#ceccac',0,0,w,h)
  type(g,'FEEDER SCHEDULE',w/2,24,27,ink,w-24)
  type(g,'PANEL   B1-2    •    1984',w/2,49,15,ink,w-24,'bold monospace')
  line(g,ink,2,21,63,w-21,63)
  line(g,ink,3,36,80,36,278)
  for(let i=0;i<4;i++){
    const y=86+i*62
    line(g,hues[i],3,36,y,64,y,81,y-14)
    line(g,hues[i],3,87,y,112,y)
    circle(g,ink,63,y,3)
    circle(g,ink,87,y,3)
    type(g,['01   RECORDER','02   STAIR D','03   SHUTTER','08   POOL'][i],188,y,18,ink,137,'bold monospace')
    if(i===3)type(g,'→ HOTEL  /  LIFT',183,y+24,18,hues[0],141,'bold monospace')
  }
  stain(g,w,h,.246)
})

// A temporary mains lead passes the end of the screening wall, goes through
// the 1040 mm interval between the two file banks and plugs into the riser.
export function cable(b:Kit){
  const points:XYZ[]=[
    [-2.567,.735,2.691],[-2.846,.644,2.711],[-2.865,.177,2.88],[-2.942,.04,3.256],
    [-3.229,.032,3.366],[-4.898,.032,3.396],[-5.192,.032,3.142],[-5.246,.032,.815],
    [-5.363,.032,.56],[-5.814,.032,.477],[-10.283,.032,.449],[-12.42,.032,.334],
    [-12.875,.032,.011],[-12.955,.032,-.452],[-12.963,.032,-4.854],[-12.881,.032,-5.601],
    [-12.486,.032,-5.982],[-10.801,.032,-6.172],[-10.398,.032,-6.387],[-10.319,.032,-6.821],
    [-10.297,.032,-8.594],[-10.127,.032,-9.032],[-9.372,.032,-9.273],[-8.985,.032,-9.588],
    [-8.901,.032,-11.33],[-8.911,.062,-11.613],[-8.913,.25,-11.72],[-8.913,.501,-11.812],
    [-8.913,.563,-11.954]
  ]
  // The flat portions share one ordinate. The ends are separate splines
  // to prevent a tangent from pushing the lead through the slab.
  for(const [from,to] of [[0,4],[4,24],[24,28]]){
    tube(b,points.slice(from,to+1),.031,orange,(to-from)*9,9)
  }
  for(const [x,z,spin] of [[-3.939,3.396,0],[-5.245,2,pi/2],[-8.232,.476,0],[-12.965,-3.152,pi/2],[-10.303,-7.736,pi/2],[-8.905,-10.721,pi/2]]){
    b.group(x,0,z,spin,k=>{
      k.box(0,.035,0,.079,.07,.091,charcoal)
      k.box(0,.005,0,.079,.009,.208,charcoal)
    })
  }
  b.box(-2.611,.766,2.691,.108,.273,.206,a.iron)
  b.cyl(-2.723,.735,2.691,.059,.165,a.rim,13,along)
}

export function riser(b:Kit){
  b.group(-7.90,0,-12.38,0,k=>{
    insulation(k)
    k.box(0,1.236,0,2.74,2.472,.617,cast)
    k.block(0,1.24,.023,2.74,2.48,.666,'panel:frame')
    k.box(0,.109,.011,2.788,.203,.68,a.rim)
    k.box(0,2.421,.012,2.776,.113,.693,a.sage)
    k.box(0,1.298,.348,1.047,2.097,.086,round(lightBlue,.007))
    k.box(0,1.696,.388,.61,.728,.078,round(a.rim,.009))
    k.block(0,1.696,.446,.62,.734,.272,'panel:shield')
    k.group(0,1.693,.477,0,t=>disconnect(t,'power'))
    // This cover surrounds the spindle without intruding into the swing.
    k.print(0,2.194,.395,.816,.138,label('B1    /    MAIN RECORDING','','#d0b163','#283230',344,53))
    k.print(0,.859,.395,.456,.243,danger('LIVE PARTS'))
    k.print(-.238,.482,.396,.345,.115,serviceLabel('V - 12','MERCER','1998'))
    k.cyl(-1.013,.563,.452,.084,.196,hardware,12,out)
    k.cyl(-1.013,.563,.544,.061,.051,orange,14,out)
    for(const s of side){
      const x=s*.935
      k.box(x,1.304,.329,.785,2.096,.043,round(a.sage,.004))
      k.box(x,2.093,.366,.626,.124,.026,a.rim)
      k.print(x,2.093,.381,.589,.109,label(s>0?'REMOTE FEEDS':'MAIN SUPPLY','','#1c3534','#e8d8b8',260,49))
      for(const h of [.431,1.365,2.195])k.cyl(s*1.333,h,.354,.017,.131,zinc,8)
      bail(k,s*.625,1.062,.355,.19,true)
      for(const px of side)for(const h of [.298,2.299])screw(k,x+px*.322,h,.353,.008)
      for(const h of [.31,2.278])screw(k,s*.412,h,.393,.008)
      k.box(s*.504,1.399,.392,.008,1.72,.006,hardware)
      k.cyl(s*.455,1.12,.402,.019,.022,zinc,15,out)
      k.box(s*.455,1.12,.416,.004,.018,.005,charcoal)
      for(let j=0;j<9;j++){
        k.box(x,.751+.024*j,.359,.545,.012,.018,a.rim)
        k.box(x,.762+.024*j,.369,.553,.007,.031,a.sage,[.35,0,0])
      }
      k.box(x,2.934,-.021,.338,.933,.198,cast)
      for(const h of [2.522,3.302])k.box(x,h,-.021,.396,.081,.235,zinc)
    }
    for(let i=0;i<4;i++){
      k.cyl(-1.013,.563,.444+i*.023,.089,.009,small(a.iron),15,out)
      k.cyl(-1.013,.563,.552+i*.01,.063,.004,old,16,out)
    }
    k.box(-.929,1.545,.363,.498,.579,.021,hardware)
    k.print(-.929,1.545,.376,.463,.553,oneLine)
    for(const x of [-1.138,-.72])screw(k,x,1.788,.377,.007)
    for(let i=0;i<4;i++){
      const y=1.819-i*.183
      k.print(.827,y,.354,.376,.087,label(['RECORDER','OFFICE   D','LOADING','08  /  HOTEL'][i],'','#e1dac7','#313a34',158,39))
      indicator(k,1.082,y,.356,'power',false)
      indicator(k,1.173,y,.356,'power',true)
    }
    nicks(k,-.623,.377,.354,.217,245)
    bulkhead(k,0,2.421,.36,0,.466)
    for(const s of side){
      k.box(s*.343,2.925,.021,.078,.958,.064,a.iron)
      k.rod(s*.341,2.811,.033,s*.341,2.81,.813,.018,zinc)
      k.rod(s*.34,3.022,.03,s*.34,2.81,.653,.012,zinc)
    }
    k.box(0,2.751,.78,.856,.09,.171,lightBlue)
    k.box(0,2.686,.784,.814,.044,.136,dot(0xffefce,3,7))
    k.light({x:0,y:2.651,z:.781,w:.811,d:.14,power:.18,color:0xffddb2,circuit:7})
  })
  seep(b,-9.479,3.368,-16.298,0,.835,2.189,2)
}
