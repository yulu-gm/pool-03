import * as T from 'three'
import { seatedCap } from './ferrule'
import type { Kit, Surface } from '../../shared/kit'
import { graphic, type, line, fill, border, circle, stain } from '../../../print'
import { api as a, up, out, pi, along, side, small, paint, round, skin, label, tube, screw, nicks, rng } from '../craft/shop'
import { pile, penCup, pencil } from '../craft/paper'
import { phone } from '../craft/machines'
import { trestle } from '../craft/office'
import { graphite, pale, mint, pine, blue } from './ceiling'
import { rear, endCover, lines, service, platen } from './exchange'

const dead=paint('rubber',0x212421,.78)
const amber:Surface={mat:'led',color:0xf89738,emit:1.711}
const green:Surface={mat:'led',color:0x82e48a,emit:1.296}
const red:Surface={mat:'led',color:0xdc4827,emit:1.126}
const frameColour=[graphite,mint,blue,pine]
function strip(i:number){
  return graphic('N-rack-blade-'+i,304,78,(g,w,h)=>{
    const r=rng(i+691)
    fill(g,'#4d5954',0,0,w,h)
    border(g,'#242722',2,2,w-4,h-4,2)
    for(let j=0;j<12;j++){
      const x=9+24*j
      fill(g,j%4===1?'#b2b4a1':'#a39f86',x,6,22,h-12)
      fill(g,'#34423d',x+2,19,18,41)
      type(g,String(1+j),x+11,12,10,'#25241e',18,'bold monospace')
      for(const y of [29,49]){
        circle(g,'#968955',x+11,y,7.7)
        circle(g,'#161815',x+11,y,5.6)
      }
      fill(g,r()>.78?'#b18754':'#46483b',x+4,63,13,6)
    }
    stain(g,w,h,.134)
  })
}
// The patch sockets bear against the front plate at 481 mm. Bury
// their backs 1 mm into that plate, and bury each cable boot in its
// ferrule. The tray and frame cover both ends of the top conduits.
const jack=seatedCap(.017,.049,10)
const plug=seatedCap(.015,.041,9)
const boot=seatedCap(.011,.018,8)
const conduit=new T.CylinderGeometry(.036,.036,.359,11,1,true)
function patch(k:Kit,x:number,y:number,u:number,v:number,col:Surface){
  for(const [X,Y] of [[x,y],[u,v]]){
    k.mesh(jack,X,Y,.5045,a.brass,out)
    k.mesh(plug,X,Y,.548,col,out)
    k.mesh(boot,X,Y,.568,small(a.ink),out)
  }
  const sag=Math.min(y,v)-.137
  tube(k,[[x,y,.565],[x,y-.021,.598],[x+.009,y-.063,.61],[(3*x+u)/4,sag+.051,.61],
    [(x+u)/2,sag,.619],[(x+3*u)/4,sag+.034,.618],[u,v-.063,.61],[u,v-.01,.593],[u,v,.564]],.0058,col,21,7)
}
function rack(b:Kit,index:number){
  const r=rng(index*313+93),colour=frameColour[index%4===3?1:0]
  b.block(0,1.22,.024,.87,2.44,1.024,'switching-frame')
  b.box(0,.066,0,.847,.132,.95,a.rim)
  b.box(0,1.245,-.018,.862,2.27,.879,colour)
  b.box(0,2.412,0,.874,.067,.983,mint)
  b.box(0,1.19,.431,.757,1.914,.017,dead)
  b.box(0,1.191,-.467,.729,1.884,.028,slateDoor)
  b.group(0,0,-.467,pi,k=>rear(k,index))
  if(index%5===0)endCover(b,index)
  for(const s of side){
    b.box(s*.397,1.256,.445,.043,2.23,.064,pale)
    b.box(s*.347,1.19,.456,.033,1.926,.056,a.iron)
  }
  b.box(0,2.262,.444,.756,.162,.052,mint)
  b.print(-.086,2.263,.471,.458,.091,label('FRAME  '+String(index+1).padStart(2,'0'),'','#d4cfb3','#252823',157,36))
  b.cyl(.225,2.262,.482,.022,.027,a.iron,12,out)
  b.cyl(.225,2.262,.498,.013,.007,index===6?red:index%4===2?amber:green,13,out)
  const phase=Math.floor(r()*7)
  for(let i=0;i<6;i++){
    const y=.421+i*.303
    b.box(0,y,.455,.643,.244,.052,slateDoor)
    b.print(0,y,.482,.622,.171,strip((phase+i)%7))
    b.box(0,y-.133,.467,.696,.029,.071,pale)
    for(const s of side){
      b.box(s*.348,y,.488,.031,.168,.022,a.steel)
      b.box(s*.346,y+.043,.505,.014,.041,.014,a.ink)
    }
    if(r()>.455){
      for(let j=0;j<4;j++)b.box(-.207+j*.046,y-.104,.483,.031,.009,.007,r()>.51?green:a.ink)
    }
  }
  for(let i=0;i<7;i++)b.box(.184,2.091-i*.013,-.484,.191,.005,.008,a.rim)
  if(index%3!==1){
    patch(b,-.268,.443,.268,.999,index%2?a.crock:a.red)
    patch(b,-.123,1.354,.169,1.658,index%2?a.ink:a.sage)
    if(index%3===0)patch(b,-.169,1.309,-.267,1.96,a.red)
  }
  for(const s of side){
    b.mesh(conduit,s*.113,2.621,-.008,a.rim)
    for(const y of [2.457,2.692,2.793])b.cyl(s*.113,y,-.008,.041,.021,a.steel,11)
  }
}
const slateDoor=paint('enamel',0x79887c,.48)
function trunks(b:Kit){
  let index=0
  for(const s of side){
    for(const t of side){
      const z=2.62*t
      for(let i=0;i<5;i++)b.group(s*(2.25+i*.88),0,z,t>0?pi:0,k=>rack(k,index++))
      b.box(4.01*s,2.826,z,4.62,.057,.45,graphite)
      for(const j of side)b.box(4.01*s,2.891,z+j*.212,4.62,.161,.026,a.steel)
      for(let j=-2;j<=2;j++)b.cyl(4.01*s,2.886,z+j*.063,.028,4.58,j===1?a.red:a.ink,10,along)
      for(const x of [1.962,3.247,4.943,6.124]){
        for(const j of side){
          b.cyl(x*s,3.088,z+.179*j,.009,.421,a.steel,8)
          b.cyl(x*s,3.275,z+.179*j,.038,.049,graphite,10)
        }
        b.box(x*s,2.779,z,.046,.039,.513,pale)
      }
    }
    b.box(5.99*s,2.822,0,.45,.055,4.792,graphite)
    for(const j of side)b.box(5.99*s+j*.212,2.884,0,.027,.159,4.791,a.steel)
    for(let j=-2;j<=2;j++)b.cyl(5.99*s+j*.063,2.885,0,.028,4.788,j===1?a.red:a.rim,10,out)
    for(let j=-1;j<=1;j++){
      b.box(5.99*s,2.774,j*1.671,.511,.041,.044,pale)
      for(const t of side)b.cyl(5.99*s+.179*t,3.05,j*1.671,.009,.494,a.steel,8)
    }
  }
}
const telex=graphic('N-pbx-audit-roll',395,1309,(g,w,h)=>{
  const ink='#333930',blue='#3e5155',red='#8f382c'
  fill(g,'#e1e0c8',0,0,w,h)
  for(let i=0;i<h/22;i++){
    const y=11+i*22
    if(i%2===0)fill(g,'#bdd8c452',18,y-11,w-36,22)
    for(const x of [9,w-9])circle(g,'#534e3d',x,y,4.3)
  }
  for(const x of [18,w-18])line(g,'#8c8c79',1,x,0,x,h)
  const print=(str:string,y:number,size=17,tone=ink)=>type(g,str,w/2,y,size,tone,w-55,'bold monospace')
  for(let m=0;m<3;m++){
    const y=m*436
    print('PORT ALDER    EXCHANGE 06',y+22,19,blue)
    print(['16 JUL 1998     LINE REPORT','16 JUL 1998     RELAY LOG','15 JUL 1998     RELAY LOG'][m],y+48,17,ink)
    line(g,blue,1,26,y+70,w-26,y+70)
    print('TIME       EXT   CONDITION',y+94,16,blue)
    if(m===0){
      print('23:09:14    03   CLEAR    ',y+125)
      print('23:09:56    05   ROUTE    ',y+151)
      print('23:10:32    00   INCOMING ',y+184,19,red)
      print('POOL 00  /  DISTRESS',y+216,23,red)
      print('LINE DISABLED  09/1994',y+249,17,red)
      print('NO OPERATOR ON DUTY',y+284)
      print('23:11:08    00   HOLD     ',y+318)
      print('23:11:45    00   HOLD     ',y+344)
      print('23:12:18    00   LOST     ',y+372)
      print('*** END OF TRAFFIC ***',y+411,17,blue)
    }else{
      const r=rng(85*m)
      for(let j=0;j<10;j++){
        const second=String(Math.floor(59*r())).padStart(2,'0')
        const channel=['03','05','02','06'][Math.floor(r()*4)]
        const state=['CLEAR    ','ROUTE    ','TEST     ','BUSY     '][Math.floor(r()*4)]
        print((m===1?'22':'21')+':'+(31+2*j)+':'+second+'    '+channel+'   '+state,y+126+j*28)
      }
      print('** TRAFFIC TOTAL    '+(51+m*16)+' **',y+411,17,blue)
    }
    for(let j=22;j<w-21;j+=7)fill(g,'#898475',j,y+433,4,1.2)
  }
  stain(g,w,h,.113)
})
// A real continuous-feed strip turns over the output roller, reaches the
// floor, then opens into a second fold. Endpoints clear the operator aisle.
const roll=(()=>{
  const c=new T.CatmullRomCurve3([[0,1.089,.382],[0,1.089,.449],[0,1.064,.479],[0,.946,.485],
    [0,.72,.484],[0,.49,.51],[0,.207,.537],[0,.042,.593],[0,.011,.691],[0,.014,.913],
    [0,.044,1.106],[0,.007,1.182],[0,.004,1.416]].map(v=>new T.Vector3(...v)))
  // The horizontal tail and the hanging leaf get separate projection
  // bounds for irradiance, retaining one continuous print registration.
  return [[0,.17],[.17,.509],[.509,.65],[.65,1]].map(([start,end])=>{
    const g=new T.PlaneGeometry(.389,1,8,Math.ceil(72*(end-start)))
    const p=g.attributes.position,uv=g.attributes.uv
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),t=start+(end-start)*(1-uv.getY(i)),v=c.getPointAt(t)
      const ripple=.005*Math.sin(18*t+x*19)*Math.sin(pi*t)
      p.setXYZ(i,x,v.y+ripple*.39,v.z+ripple)
      uv.setY(i,1-t)
    }
    g.computeVertexNormals()
    const mm=g.clone(),ix=mm.index!
    for(let j=0;j<ix.count;j+=3){
      const u=ix.getX(j);ix.setX(j,ix.getX(j+1));ix.setX(j+1,u)
    }
    mm.computeVertexNormals()
    return {g,mm}
  })
})()
function printer(k:Kit){
  k.block(0,.995,-.004,1.317,.474,.673,'line-printer')
  k.box(0,.811,0,1.267,.102,.614,graphite)
  skin(k,[0,.852,0],[[1.286,.644,.025,0],[1.306,.652,.036,.04],
    [1.29,.649,.034,.286],[1.233,.625,.031,.339]],pale)
  k.box(0,1.171,-.038,1.061,.141,.465,round(graphite,.023))
  k.cyl(0,1.221,-.028,.055,.864,a.ink,22,along)
  k.cyl(0,1.24,.033,.011,.804,a.steel,14,along)
  k.cyl(0,1.234,.119,.014,.806,a.steel,14,along)
  for(let i=-2;i<=2;i++)k.cyl(i*.141,1.234,.119,.021,.064,a.ink,13,along)
  platen(k)
  k.box(0,1.275,-.086,.384,.003,.069,a.paper,[-.087,0,0])
  for(let i=-1;i<=1;i++)k.box(0,1.277-.0012*i,-.083-.014*i,.347,.0012,.003,a.carbon)
  for(const s of side){
    k.cyl(.497*s,1.216,-.028,.022,.176,a.steel,11,along)
    k.box(.33*s,1.18,.187,.036,.055,.064,graphite)
    k.print(.33*s,1.209,.202,.029,.028,label(s>0?'R':'L','','#8a8573','#292b23',33,30),up)
    k.box(.412*s,1.217,.083,.047,.119,.148,a.abs)
    k.cyl(.412*s,1.239,.107,.029,.061,a.iron,11,along)
  }
  k.box(0,1.287,-.021,.846,.01,.464,paint('glass',0x728982,.24))
  for(const t of side)k.box(0,1.266,-.021+t*.233,.876,.056,.019,a.rim)
  for(const s of side)k.box(.428*s,1.26,-.021,.016,.066,.451,a.rim)
  k.box(0,1.068,.334,.555,.106,.046,graphite)
  k.box(0,1.061,.378,.467,.048,.096,a.iron)
  k.cyl(0,1.097,.381,.012,.436,a.ink,14,along)
  k.print(-.447,1.084,.326,.287,.104,label('06   /   PBX','LINE PRINTER  •  02','#243c35','#d6d8b8',286,94))
  for(const s of side){
    k.box(s*.234,1.105,.368,.046,.033,.087,graphite)
    k.cyl(s*.234,1.119,.368,.009,.038,a.red,11,out)
    k.box(s*.34,1.205,.222,.061,.023,.026,a.steel)
  }
  k.print(.495,.977,.327,.146,.032,label('LINE FEED','','#273534','#c5c2a2',132,35))
  k.print(-.41,.995,.326,.237,.031,label('PAIR   041   /   2306','','#d4ccad','#54422a',172,32))
  k.box(.446,1.074,.325,.254,.136,.015,a.rim)
  k.print(.436,1.11,.334,.204,.038,label('LINE    /   FAULT','','#d3c7a1','#39423b',174,32))
  for(const s of side)k.cyl(.446+s*.07,1.055,.336,.021,.018,a.steel,10,out)
  k.motion({key:'paper',hide:true},q=>{
    for(const sheet of roll){
      q.mesh(sheet.g,0,0,0,{mat:'paper',color:0xffffff,mark:telex,density:14})
      q.mesh(sheet.mm,0,0,0,a.paper)
    }
    q.cyl(.516,1.055,.35,.015,.012,red,11,out)
  })
  k.motion({key:'paper',show:true},q=>{
    q.box(0,1.089,.419,.389,.003,.108,a.paper)
    q.cyl(.376,1.055,.35,.015,.012,green,11,out)
  })
  k.box(.486,.935,.327,.141,.048,.021,a.blacktop)
  nicks(k,.465,.91,.324,.132,126)
  for(const s of side)for(const x of [-.608,.608])screw(k,x,1.019+.079*s,.326,.0054)
  for(let i=0;i<13;i++)k.box(-.554+i*.021,.929,.326,.008,.054,.006,a.rim)
  const graduations=graphic('N-feed-scale',342,49,(g,w,h)=>{
    fill(g,'#bcb997',0,0,w,h)
    for(let j=0;j<53;j++){
      const x=j*6+15
      line(g,'#494733',1,x,46,x,j%5===0?27:37)
      if(j%5===0)type(g,String(j),x,15,17,'#434535',22,'monospace')
    }
  })
  k.print(0,1.192,.27,.427,.067,graduations,up)
}
export function pbx(b:Kit){
  trunks(b)
  lines(b)
  b.group(-3.51,0,-4.675,0,k=>{
    trestle(k,3.12,.91,.76,a.walnut)
    service(k)
    printer(k)
    k.group(-1.095,.76,.023,.168,phone)
    pile(k,.995,.76,.143,1,.043)
    pencil(k,1.317,.76,.13,-.514)
    penCup(k,1.193,.76,-.208)
    k.box(.009,1.783,-.739,2.085,.981,.034,pale)
    k.box(.009,1.807,-.702,1.967,.818,.052,graphite)
    k.print(0,1.949,-.674,1.437,.221,label('06   TELEPHONE EXCHANGE','','#263c35','#e4d8bd',467,71))
    k.print(0,1.683,-.674,.932,.171,label('NIGHT TRAFFIC   /   00','','#d9ceac','#6d3427',317,53))
    k.box(.014,2.307,-.458,2.219,.091,.584,mint)
    k.box(.014,2.25,-.371,1.881,.026,.176,a.steel)
    k.box(.014,2.227,-.37,1.773,.021,.122,{mat:'lamp',color:0xffdfa9,emit:2.85})
    k.light({x:.014,y:2.213,z:-.37,w:1.776,d:.126,power:.232,color:0xffd9a2})
    // A second task strip faces the vertical paper from over the operator's
    // shoulder. Its brackets bear on the rear of the cable runway.
    for(const s of side){
      k.box(.573*s,2.822,1.549,.039,.047,.646,a.iron)
      k.box(.573*s,2.761,1.259,.039,.143,.049,a.steel)
      k.box(.573*s,2.773,1.755,.039,.086,.049,a.iron)
    }
    k.box(0,2.676,1.251,1.397,.067,.225,mint,[.401,0,0])
    k.box(0,2.639,1.235,1.325,.027,.182,{mat:'lamp',color:0xffecd3,emit:2.42},[.401,0,0])
    k.light({x:0,y:2.613,z:1.227,w:1.325,d:.184,normal:[0,-.919,-.394],power:.45,color:0xffe9be})
  })
}
