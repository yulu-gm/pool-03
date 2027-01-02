import * as T from 'three'
import type { Kit } from '../../shared/kit'
import { graphic, type, line, fill, border, stain } from '../../../print'
import { api as a, side, pi, out, ring, paint, round, barrel, lock, small, rng, nicks,
  skin, turned, along } from '../craft/shop'
import { screw } from './fastener'
import { drape } from '../craft/paper'
import { graphite } from './ceiling'
import { rub } from './wear'

// Originals on the board, individual room slips in the four pockets.
// No room key, sequence, or new interaction on this side of the stairs.
const counts=[[2,2,2],[4,4,3],[2,2,1],[2,3,2]]
const ink='#4a4236',pen='#254361',rule='#8b7b5c',brick='#804930'
const list=graphic('N-hotel-duty',372,259,(g,w,h)=>{
  const r=rng(193)
  fill(g,'#e5dbb9',0,0,w,h)
  type(g,'PORT ALDER     /     HOTEL SERVICES',w/2,18,11,rule,w-67,'bold monospace')
  type(g,'HOUSEKEEPING',w/2,45,34,'#563d28',w-57,'bold serif')
  type(g,'LINEN  DELIVERY     JUL 98',w/2,74,17,brick,w-70,'bold monospace')
  fill(g,'#79654823',19,93,w-38,23)
  const x=[19,93,189,274,w-19]
  for(const u of x)line(g,rule,1.2,u,93,u,231)
  for(const [j,lbl]of ['ROOM','SHEETS','BATH','HAND'].entries()){
    type(g,lbl,(x[j]+x[j+1])/2,105,15,ink,x[j+1]-x[j]-6,'bold monospace')
  }
  for(const y of [93,116,145,174,203,231])line(g,rule,1,19,y,w-19,y)
  for(const [i,row]of counts.entries()){
    const y=131+29*i
    type(g,String(501+i),56,y,17,ink,51,'monospace')
    for(const [j,n]of row.entries()){
      const u=(x[j+1]+x[j+2])/2
      type(g,String(n),u+9*(r()-.5),y-1+5*(r()-.5),23,pen,51,'pen:gate')
    }
  }
  type(g,'WHITE   —   DESK',21,246,10,rule,137,'bold monospace','left')
  type(g,'H  /  16',w-18,246,10,rule,79,'bold monospace','right')
  line(g,'#8f7f593a',1,0,151,w,147)
  line(g,'#fbf3d1be',1,0,152,w,148)
  stain(g,w,h,.161)
})
function slip(j:number){
  return graphic('N-hotel-slip-'+j,93,61,(g,w,h)=>{
    fill(g,j%2?'#ddc8a3':'#ddd2b8',0,0,w,h)
    border(g,rule,3,3,w-6,h+5,.97)
    type(g,'ROOM COPY',w/2,13,9,brick,w-16,'bold monospace')
    type(g,String(501+j),w/2,33,26,ink,w-17,'bold serif')
    type(g,counts[j].join('   '),w/2,52,12,pen,w-21,'pen:gate')
    stain(g,w,h,.14)
  })
}
const varnish=paint('wood',0x75472a,.42)
const bronze=paint('brass',0x98774b,.48)
const brass=small(a.brass)
const metal=small(a.steel)
const cable=paint('steel',0x7a7b71,.49)
// Wall straps and threaded couplings sit on the same centre as the EMT.
function conduit(k:Kit,bottom:number,z:number,ys:number[]){
  const r=.0115,top=3.226
  k.cyl(0,(bottom+top)/2,z,r,top-bottom,cable,11)
  for(const y of ys){
    k.box(0,y,(z-.006)/2,.079,.024,z-.006,a.iron)
    k.cyl(0,y,z,.015,.024,metal,12)
    for(const s of side)screw(k,s*.029,y,z-.006,.0042)
  }
  for(const y of [bottom+.018,top-.024]){
    k.cyl(0,y,z,.017,.036,a.iron,9)
    for(const s of side)k.cyl(0,y+.012*s,z,.0183,.006,metal,8)
  }
  k.cyl(0,top-.002,z,.024,.016,a.rim,16)
}

// Opal diffuser with a single tube behind it. The ends dim at the
// sockets. Retain the full aperture, flux and spectral tint in the bake.
function opal(k:Kit){
  const g=new T.BoxGeometry(.81,.012,.097,18,1,8)
  const pos=g.attributes.position,rgb=[]
  for(let i=0;i<pos.count;i++){
    const u=Math.abs(pos.getX(i))/.405,v=Math.abs(pos.getZ(i))/.0485
    const socket=1-.706*u**12
    const light=socket*(.22+.78*Math.exp(-1.574*v*v))
    rgb.push(light,light*(1-.091*u),light*(.924-.094*v))
  }
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  k.mesh(g,0,2.181,.153,{mat:'lamp',color:0xffdd99,emit:2.67,shadow:false})
}

function shade(k:Kit){
  // The existing 805 x 90 mm area source fits inside the bottom aperture.
  // No support or casing crosses its downward hemisphere at the aperture.
  conduit(k,2.275,.026,[2.355,3.112])
  for(const s of side){
    const x=s*.342
    k.box(x,2.157,.011,.074,.164,.023,bronze)
    screw(k,x,2.138,.0225,.0053,a.brass)
    k.box(x,2.226,.055,.021,.029,.086,bronze)
    k.box(x,2.231,.079,.045,.038,.049,a.iron)
    k.box(x,2.157,.033,.008,.101,.037,bronze)
  }
  k.box(0,2.252,.122,.908,.048,.244,round(graphite,.006))
  k.box(0,2.212,.153,.873,.036,.139,a.iron)
  k.box(0,2.193,.153,.828,.021,.112,a.abs)
  opal(k)
  k.light({x:0,y:2.173,z:.153,w:.805,d:.09,power:.139,color:0xffd794})
  k.box(0,2.224,.234,.897,.052,.014,round(varnish,.003))
  k.box(0,2.202,.231,.895,.012,.029,bronze)
  for(const s of side){
    k.box(.441*s,2.219,.149,.02,.048,.174,bronze)
    screw(k,.423*s,2.219,.241,.0052,a.brass)
    // Two sprung steel keepers allow the lens to slide out for service.
    k.box(.287*s,2.183,.212,.014,.021,.004,metal)
    k.box(.287*s,2.1745,.201,.013,.0018,.023,metal)
    k.cyl(.287*s,2.194,.212,.0028,.021,metal,8,along)
    k.box(0,2.191,.153+s*.055,.842,.031,.01,bronze)
    k.box(.417*s,2.191,.153,.024,.034,.102,a.iron)
    for(const t of side)k.cyl(.417*s,2.173,.153+t*.031,.004,.003,metal,8)
  }
}

function ledger(k:Kit){
  const x=-.017,y=1.734,t=.019
  drape(k,[x,y,.073],.641,.446,list,[0,0,t],.009)
  for(const s of side){
    const u=x+s*.29*Math.cos(t)-.197*Math.sin(t)
    const v=y+.197*Math.cos(t)+.29*s*Math.sin(t)
    k.cyl(u,v,.073,.004,.011,brass,9,out)
    k.cyl(u,v,.08,.009,.005,a.red,12,out)
    k.cyl(u,v,.083,.003,.002,brass,9,out)
  }
  // The slips sit against the felt. Each folded divider separates two
  // pockets, with a shallow trough retaining the lower end of each slip.
  k.box(0,1.244,.087,.643,.016,.039,a.iron)
  k.box(0,1.291,.104,.645,.087,.007,bronze)
  k.box(0,1.331,.109,.649,.011,.007,a.brass)
  for(let j=0;j<5;j++){
    const u=.159*(j-2)
    k.box(u,1.297,.088,.005,.098,.036,a.iron)
    screw(k,u,1.263,.1075,.0038,a.brass)
    if(j===4)break
    k.group(u+.078,0,.073,.013*(j-1),q=>{
      const y=1.421+.008*Math.sin(j*5.2)
      q.box(0,(y+1.252)/2,.004,.138,y-1.252,.008,j===2?a.paper:a.manila)
      q.print(0,y-.044,.0089,.133,.087,slip(j))
    })
  }
  rub(k,.223,1.298,.1084,.131,.041)
}

function dutyBox(k:Kit){
  k.block(0,1.601,.068,.874,1.02,.136,'housekeeping-return')
  k.box(0,1.601,.029,.866,1.02,.058,varnish)
  k.box(0,1.601,.064,.775,.929,.014,paint('fabric',0x485043,.864))
  for(const s of side){
    // Rebate behind a glazed timber sash. Hinge leaves fasten to a
    // stile, not to the pane itself. Clamp beads cover the cut glass.
    k.box(.408*s,1.601,.078,.046,1.019,.059,a.oak)
    k.box(0,1.601+.49*s,.078,.77,.039,.059,a.oak)
    k.box(.423*s,1.601,.114,.019,1.017,.015,varnish)
    k.box(0,1.601+.497*s,.112,.824,.022,.018,varnish)
    k.box(.388*s,1.601,.115,.044,.969,.029,round(a.oak,.004))
    k.box(0,1.601+.46*s,.115,.732,.049,.029,round(a.oak,.004))
    k.box(.369*s,1.601,.125,.014,.864,.012,bronze)
    k.box(0,1.601+.434*s,.125,.724,.012,.012,bronze)
    const y=1.601+.319*s
    barrel(k,-.411,y,.128)
    for(const t of side){
      k.box(-.411+.011*t,y,.13,.017,.079,.003,bronze)
      for(const u of side)screw(k,-.411+.013*t,y+.026*u,.1315,.0034,a.brass)
    }
  }
  ledger(k)
  k.box(0,1.601,.12,.744,.877,.004,a.glass)
  k.box(.39,1.566,.13,.031,.072,.003,bronze)
  for(const s of side)screw(k,.39,1.566+.027*s,.1315,.0032,a.brass)
  ring(k,[.39,1.566,.133],.012,.0014,bronze,0,21)
  lock(k,.39,1.566,.127)
  rub(k,.387,1.481,.1302,.032,.081)
  shade(k)
}

const red=paint('enamel',0xa22e22,.35)
const white=paint('enamel',0xe4d9be,.39)
const face=graphic('N-fire-pull',167,63,(g,w,h)=>{
  fill(g,'#ad261b',0,0,w,h)
  border(g,'#f6eacd',3,3,w-6,h-6,2)
  type(g,'FIRE',w/2,h/2,48,'#f8edd4',w-24)
  stain(g,w,h,.064)
})
const pull=graphic('N-fire-lever',137,31,(g,w,h)=>{
  fill(g,'#e3dcc4',0,0,w,h)
  type(g,'PULL DOWN',w/2,h/2,22,'#751d15',w-9)
  stain(g,w,h,.074)
})

function station(k:Kit){
  k.block(0,1.335,.058,.19,.243,.117,'fire-alarm')
  skin(k,[0,1.335,0],[[.187,.243,.009,0],[.187,.243,.009,.042],
    [.18,.235,.009,.046]],a.iron,0)
  skin(k,[0,1.335,0],[[.176,.236,.009,.045],[.185,.238,.01,.049],[.182,.235,.012,.071],
    [.171,.227,.013,.078],[.162,.219,.01,.079]],red,0)
  for(const s of side){
    for(const t of side)screw(k,.075*s,1.335+.103*t,.079,.0047)
    k.box(s*.058,1.339,.085,.016,.084,.026,round(red,.003))
    k.rod(s*.049,1.369,.094,s*.049,1.322,.107,.006,a.steel,9)
    k.cyl(s*.066,1.369,.093,.0057,.007,a.steel,9,along)
  }
  k.print(0,1.407,.0803,.139,.053,face)
  k.box(0,1.32,.08,.1,.096,.005,a.rim)
  k.box(0,1.312,.084,.082,.053,.005,a.black)
  k.cyl(0,1.369,.093,.0083,.12,a.steel,11,along)
  // The two cast ears retain the break rod above the lever.
  for(const s of side)k.cyl(.056*s,1.349,.107,.005,.014,a.iron,11,along)
  k.cyl(0,1.349,.107,.0022,.106,a.glass,9,along)
  k.box(0,1.327,.105,.11,.028,.021,round(white,.005))
  k.print(0,1.327,.116,.107,.024,pull)
  for(const s of side)k.rod(s*.012,1.304,.0872,0,1.292,.0872,.0017,metal,6)
  lock(k,0,1.246,.079)
  nicks(k,-.04,1.229,.079,.043,16)
}

function bell(k:Kit){
  const y=2.563
  for(const s of side)k.cyl(0,y+s*.129,.025,.018,.036,metal,8)
  k.cyl(0,y,.024,.119,.049,graphite,26,out)
  k.cyl(0,y,.052,.134,.031,a.rim,36,out)
  k.cyl(0,y,.074,.052,.044,a.iron,16,out)
  k.cyl(0,y,.107,.021,.112,a.steel,14,out)
  // The cup is open at the back. A small striker on the steel bracket
  // stops short of its rolled lip; only the central boss meets the dome.
  k.box(-.133,y-.062,.055,.086,.047,.017,graphite)
  k.rod(-.118,y-.071,.064,-.153,y-.077,.107,.006,a.steel,9)
  k.ball(-.153,y-.077,.107,.016,a.iron,11)
  screw(k,-.159,y-.057,.0635,.0045)
  turned(k,[0,y,0],[[.011,.148],[.048,.145],[.096,.135],[.124,.111],
    [.138,.081],[.145,.076],[.148,.08],[.147,.099],[.141,.117],
    [.129,.131],[.093,.149],[.042,.157],[.012,.159]],red,48,out)
  ring(k,[0,y,.095],.146,.002,red,0,48)
  k.cyl(0,y,.16,.025,.006,a.iron,18,out)
  k.cyl(0,y,.167,.016,.012,a.steel,6,out)
  screw(k,0,y,.173,.0085,a.iron)
}
export function handover(b:Kit){
  b.group(4.695,0,-2.263,-pi/2,dutyBox)
  b.group(4.695,0,1.673,-pi/2,k=>{
    station(k)
    conduit(k,1.456,.025,[1.721,2.342,2.773,3.115])
    bell(k)
  })
}
