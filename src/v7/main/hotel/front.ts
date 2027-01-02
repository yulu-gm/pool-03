import * as T from 'three'
import type { Kit } from '../../shared/kit'
import { graphic, fill, border, type, line, stain, circle } from '../../../print'
import { api as a, pi, side, up, paint, round, small, nicks, label, turned, rng } from '../craft/shop'
import { bell, seat, trestle } from '../craft/office'
import { consoleDesk } from './console'
import { penCup, pencil, pile, tether } from '../craft/paper'
import { trace } from '../craft/registry'
import {staffTrack} from './staff-track'
import { bronze, gold, walnut, cherry, dark, pearl, sconce, pendant, tableLamp } from './lamps'
import {liftPlate,mirrorGrip} from './lift-plate'
import {baggage} from './baggage'
import {lobby,workShelf} from './lobby'
import {nightMail} from './night-mail'
import { cart, bench, porter, khaki } from './furnish'
import { panel } from './guest'
import { laundryCart } from './linen-cart'

const green='#274033',brown='#48392c',red='#813026'
const entries:Record<number,string[][]>={
  140:[['12','J. Weber','19.25','509','20.13'],['12','Y. Chan','20.50','511','21.41'],
    ['12','M. Noble','22.21','518','22.54'],['13','S. Edwards','17.37','515','18.26']],
  141:[['13','E. Kent','17.39','508','19.56'],['14','M. Allen','19.32','503','20.35'],
    ['14','S. Witt','21.09','501','23.02'],['15','A. Jones','20.12','504','23.05'],
    ['15','J. Roth','23.15','507','23.47']],
  142:[['16','A. Singh','20.05','502','21.34'],['16','V. Reid','21.14','505','22.16'],
    ['17','D. Mercer','22.54','04','']],
}
function book(n:number){
  return graphic('H-desk-log-'+n,443,524,(g,w,h)=>{
    const left=n%2===0,r=rng(916+n)
    fill(g,'#c2b79d',0,0,w,h)
    const fold=g.createLinearGradient(left?w:0,0,left?w-63:63,0)
    fold.addColorStop(0,'#241c12b1');fold.addColorStop(.43,'#49392143');fold.addColorStop(1,'#63473701')
    g.fillStyle=fold;g.fillRect(0,0,w,h)
    border(g,'#806c4f',17,15,w-34,h-30,1.1)
    type(g,'PORT  ALDER',w/2,45,28,green,223,'bold serif')
    type(g,'NIGHT REGISTER     /     JULY 1998',w/2,75,16,brown,w-67,'bold monospace')
    line(g,brown,2,36,95,w-36,95)
    const cols=[31,69,220,278,328,w-31]
    for(let i=0;i<=11;i++)line(g,'#73684c',1.1,31,114+i*31,w-31,114+i*31)
    for(const x of cols)line(g,'#68634c',1.1,x,114,x,455)
    for(const [i,s] of ['DAY','NAME','IN','NO.','OUT'].entries()){
      type(g,s,(cols[i]+cols[i+1])/2,130,13,green,cols[i+1]-cols[i]-6,'bold monospace')
    }
    for(const [j,row] of (entries[n]??[]).entries()){
      const y=160+j*31
      for(const [i,s] of row.entries()){
        if(!s)continue
        type(g,s,(cols[i]+cols[i+1])/2+(r()-.5)*4,y+(r()-.5)*4,
          23+i%2*3,j%2?'#11251b':'#0a1532',cols[i+1]-cols[i]-6,j%2?'pen:gate':'pen:dan')
      }
    }
    if(n===142){
      // The clerk never closed Mercer's entry, even when the tag is returned.
      line(g,red,2.2,78,236,145,235,209,236)
      g.save();g.translate(231,356);g.rotate(-.044)
      fill(g,'#c6b893f7',-179,-68,344,134)
      for(const [i,s] of ['Mercer came alone.','Cam 04 on the cart.','Straight through the lift.','No need to turn around.'].entries())
        type(g,s,-9,i*29-45,28,'#081334',324,'pen:dan')
      g.restore()
    }else if(n===141){
      g.save();g.translate(316,379);g.rotate(-.159);g.globalAlpha=.73
      border(g,red,-82,-23,164,46,3)
      type(g,'NIGHT AUDIT',0,-8,17,red,151,'bold monospace')
      type(g,'JUL  15  1998',0,10,13,red,134,'bold monospace')
      for(let i=0;i<62;i++)fill(g,'#c2b79d',(r()-.5)*167,(r()-.5)*52,1+r()*3,1+r()*2)
      g.restore()
    }
    type(g,String(n),left?56:w-56,482,28,brown,58,'bold serif')
    type(g,'FRONT OFFICE    •    FORM  5-B',w/2,483,11,brown,252,'bold monospace')
    stain(g,w,h,.126)
  })
}
const blotter=graphic('H:register-blotter',694,411,(g,w,h)=>{
  const r=rng(194)
  border(g,'#c8a063',8,9,w-16,h-18,1.5)
  g.setLineDash([2,2.5])
  border(g,'#d1b081',5,5,w-10,h-10,1.1)
  g.setLineDash([])
  type(g,'PORT   ALDER    /    NIGHT   OFFICE',w*.5,h-25,13,'#cdb277',299,'bold serif')
  for(let i=0;i<137;i++){
    const x=r()*w,y=h*(r()>.45?.99:.03)-r()*8
    line(g,'#3321165e',.62+r(),x,y,x+r()*7,y-r()*3)
  }
})
const edge=graphic('H:page-edges',431,39,(g,w,h)=>{
  const r=rng(68733)
  fill(g,'#c7b58b',0,0,w,h)
  for(let i=0;i<37;i++){
    const y=r()*h,x=r()*w
    line(g,i%2?'#6b534c70':'#efe0c3a6',.47+r(),x-w*.44,y,x,y+r(),x+w*.45,y)
  }
})
function leaf(k:Kit,page:number){
  const side=page%2?-1:1
  const moving=page===141||page===142
  const width=moving?.306:.302,depth=.357
  const g=new T.PlaneGeometry(width,depth,21,5)
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const x=.5+p.getX(i)/width*side,v=p.getY(i)/depth
    const curl=.00067*Math.sin(2*pi*x)*Math.sin(v*7)
    p.setZ(i,moving?.00105*Math.sin(pi*x)+curl*.44:
      .00143+.00067*Math.cos(9*x)+curl*.24)
  }
  g.computeVertexNormals()
  k.mesh(g,side*(.308-width/2),moving?.03558:.0308,0,
    {mat:'paper',color:0xfffdf8,density:15,shadow:false,mark:book(page)},up)
}
export function ledger(k:Kit){
  // The ledger lies on a leather desk pad. Both sides of the turning leaf
  // are drawn from their fully open rest positions for independent light.
  k.box(0,.0028,0,.849,.0056,.508,round(paint('leather',0x30473c,.58),.004))
  k.print(0,.006,0,.835,.498,blotter,up,{mat:'trace',color:0xedcf96,rough:.85})
  k.box(0,.0107,0,.655,.0102,.387,round(paint('leather',0x593724,.41),.004))
  for(const s of side){
    k.box(.158*s,.0231,0,.301,.0146,.353,a.paper)
    k.print(.158*s,.023,.1774,.295,.014,edge)
    k.print(.3094*s,.023,0,.351,.014,edge,pi*.5*s)
    for(const z of side){
      k.box(.314*s,.0167,.183*z,.026,.002,.018,small(bronze))
      k.box(.326*s,.012,.172*z,.003,.012,.038,small(bronze))
    }
  }
  k.box(0,.024,0,.015,.017,.358,dark)
  k.rod(0,.032,-.176,0,.032,.176,.0028,small(a.trim))
  // Red cloth bookmark caught in the gathered signatures, out of the sweep.
  k.box(.272,.020,.204,.012,.001,.069,small(a.red),[.11,0,0])
  k.box(.272,.016,.238,.014,.003,.009,gold)
  leaf(k,140);leaf(k,143)
  const pivot:[number,number,number]=[0,.0352,0]
  k.motion({key:'ledger',pivot,turn:[0,0,-pi]},q=>leaf(q,141))
  k.motion({key:'ledgerBack',pivot,turn:[0,0,pi]},q=>leaf(q,142))
}
const track=graphic('H-service-track',87,478,(g,w,h)=>{
  const rand=rng(507)
  for(let i=0;i<74;i++){
    const y=i*6.44
    for(let j=0;j<4;j++){
      const offset=(rand()-.5)*3.1
      if(rand()>.21)line(g,j%2?'#8b7256':'#a58c6e',1.3+rand()*1.6,25+offset+j*9,y,24+j*9,y+rand()*12)
    }
    if(i%3===2)line(g,'#968269',1,20,y,59,y-2)
  }
  for(let i=0;i<98;i++)circle(g,'#a98f6c',rand()*w,rand()*h,rand()*1.8)
})
export function wheelTracks(b:Kit,x:number,z:number,yaw=0,length=1.11,spacing=.246){
  b.group(x,0,z,yaw,k=>{
    for(const s of side)k.print(spacing*s,.001,0,.104,length,track,up)
  })
}

function release(b:Kit){
  // The car is streamed independently, so close the photographic aperture
  // for indirect-light paths only. The actual doors belong to the car.
  b.box(0,1.88,7.391,3.143,3.76,.276,{...walnut,bakeOnly:true})
  // The 3.10 m centre is owned by the through car. Here the two lengths
  // of wall rail stop short of the narrow mirrored push plate.
  for(const s of side){
    b.group(2.76*s,0,7.2,pi,k=>{
      k.box(0,1.439,.022,2.4,2.862,.043,walnut)
      k.box(0,1.426,.046,2.313,2.656,.009,paint('mirror',0xb0b5a8,.16))
      for(const t of side){
        k.box(1.144*t,1.434,.056,.027,2.702,.025,gold)
        k.box(0,1.427+1.324*t,.055,2.325,.033,.026,bronze)
      }
      mirrorGrip(k,s>0)
    })
  }
  b.group(2.07,1.167,7.149,pi,liftPlate)
  wheelTracks(b,.019,6.081,0,2.19)
}
function counter(k:Kit){
  k.box(0,.059,0,6.44,.118,.78,dark)
  k.box(0,.591,0,6.52,.947,.824,walnut)
  k.box(0,1.101,0,6.67,.086,.899,{...round(pearl,.009),density:43,contact:128})
  k.block(0,.572,0,6.67,1.144,.905,'front-desk')
  k.box(0,.881,.423,6.45,.045,.047,cherry)
  for(const y of [.146,.869,.97,1.09])k.box(0,y,y>1?.451:y===.869?.446:.416,6.499,.014,.009,gold)
  for(let j=-3;j<=3;j++){
    const x=j*.917
    k.box(x,.505,.422,.841,.642,.028,dark)
    k.box(x,.505,.441,.818,.614,.019,cherry)
    k.box(x,.505,.454,.753,.541,.012,walnut)
    for(const s of side)k.box(x+s*.397,.502,.453,.009,.597,.009,bronze)
  }
  k.box(-2.845,.53,-1.584,.836,1.06,2.344,walnut)
  k.box(-2.845,1.101,-1.63425,.923,.086,2.3695,round(pearl,.006))
  k.block(-2.845,.572,-1.635,.923,1.144,2.368,'front-desk-return')
  k.group(-3.263,0,-1.593,-pi/2,q=>panel(q,2.256))
  k.box(0,.779,-.66,4.61,.099,.474,a.ash)
  k.block(0,.414,-.669,4.61,.828,.496,'front-writing-shelf')
  for(const s of side)k.box(2.218*s,.366,-.66,.047,.731,.412,walnut)
  workShelf(k)
  k.box(.114,.966,.455,1.988,.15,.024,bronze)
  k.print(.114,.966,.468,1.954,.135,label('05    /    N I G H T    D E S K','','#26372d','#d8b073',447,48))
  k.group(-.86,1.144,.021,.105,ledger)
  tether(k,-.294,1.144,.133)
  k.group(-1.85,1.144,0,0,q=>bell(q,'hotelBell'))
  k.print(-1.85,1.145,.162,.262,.061,label('PLEASE RING','','#3e281a','#dab178',127,31),up)
  k.group(0,1.144,0,0,consoleDesk)
  pile(k,.436,1.144,-.093,2,.017)
  pencil(k,.517,1.144,.246,-.88,a.blacktop)
  penCup(k,2.854,1.144,-.137)
  k.group(-2.85,1.144,-1.83,.067,q=>pile(q,0,0,0,3,.038))
  tableLamp(k,-2.903,1.144,-.201,1.04)
  tableLamp(k,2.481,1.144,-.079,1.21)
  trace(k,2.122,1.144,.236,true)
  trace(k,-1.525,1.144,.211)
  nicks(k,.617,1.081,.454,.5,147,small(a.ash))
  seat(k,.814,-1.414,pi-.176,porter)
}
export function front(b:Kit){
  staffTrack(b)
  b.group(5.11,0,-2.44,0,counter)
  lobby(b)
  nightMail(b)
  release(b)
  for(const s of side){
    bench(b,-5.68,5.73*s,s===1?0:pi,true)
    bench(b,-7.82,4.2*s,-pi/2,true)
    b.group(-5.68,0,4.221*s,0,q=>{
      trestle(q,2.17,.883,.465,walnut)
      pile(q,-.582,.465,.011,4,.034)
    })
    seat(b,-3.44,4.21*s,pi/2,khaki,false)
    b.group(-8.07,0,5.92*s,0,q=>{
      q.block(0,.693,0,.692,1.386,.692,'lobby-lamp')
      turned(q,[0,0,0],[[.32,0],[.32,.047],[.219,.072],[.19,.768],[.352,.805],[.352,.847],[0,.847]],cherry,23)
      tableLamp(q,0,.847,0,.98)
    })
    sconce(b,-5.506,1.781,s*(s>0?7.2:7.25),s>0?pi:0,1.12)
  }
  // In the mirror a second linen wagon rolls straight back towards the
  // viewer, following the actual marks on the floor. No collider in 05.
  b.motion({key:'backwards',move:[0,0,6.314],reflectionOnly:true},m=>{
    laundryCart(m,.019,-.215,pi*.5,'mirror')
  })
  cart(b,7,4.99,.231,baggage(0))
  cart(b,5.21,5.21,-.051,baggage(1))
  for(const [x,z,m] of [[-.04,-5.168,.137],[.054,-.05,.363],[.05,4.204,.111],[5.11,-2.44,.123],
    [3.008,-2.44,.214],[7.29,-2.44,.084],[-5.395,.019,.124],[6.315,1.27,.061]]){
    // A diffusing bowl at the guest entrance spreads light across the
    // lounge instead of a second bright band across the polished slab.
    pendant(b,x,z,3.7,.604,m,z===-2.44?0xfff0d1:0xffe7c8,x!==-5.395)
  }
  b.group(0,0,-7.25,0,k=>{
    k.box(0,2.63,.025,1.632,.257,.049,walnut)
    k.print(0,2.63,.051,1.573,.216,label('188   /   GARDEN COURT','','#28382e','#d4b981',413,68))
  })
}
