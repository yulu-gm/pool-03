import * as T from 'three'
import type {Kit,Surface} from '../../shared/kit'
import {graphic,type,line,circle,stain} from '../../../print'
import {api as a,side,pi,small,paint,round,out,ring,screw,turned,rng} from '../craft/shop'
import {frame,black,iron,pin} from './fittings'
import {bench} from './clock-bench'
import {landing} from './clock-landing'
import {waitingLights} from './clock-fixtures'

const rim=paint('brass',0xad9563,.425)
const casework=paint('enamel',0x243238,.305)
const face=graphic('00:clock',592,592,(g,w,h)=>{
  const n=w/2,rand=rng(5279)
  const loc=(t:number,r:number)=>[n+Math.sin(t)*r,n-Math.cos(t)*r]
  const shade=g.createRadialGradient(n,n,n*.6,n,n,n)
  shade.addColorStop(0,'#f1ead5');shade.addColorStop(.74,'#e2dbc2')
  shade.addColorStop(.91,'#d3c6a5');shade.addColorStop(1,'#8d8269')
  g.beginPath();g.arc(n,n,n-.4,0,2*pi);g.clip()
  g.fillStyle=shade;g.fillRect(0,0,w,h)
  const arc=(r:number,col:string,th:number,t=0,span=2*pi)=>{
    g.strokeStyle=col;g.lineWidth=th
    g.beginPath();g.arc(n,n,n*r,t,t+span);g.stroke()
  }
  for(const t of [0,pi/2,pi,pi*1.5]){
    // A little dark debris gets into the crimp, chiefly at six o'clock.
    for(let j=0;j<(t===pi/2?421:83);j++){
      const s=t+rand()-.5,r=n*(.895+.092*rand()**.28)
      circle(g,'#56431e49',n+r*Math.cos(s),n+r*Math.sin(s),.45+rand()**4*1.8)
    }
  }
  arc(.942,'#5d604f',1.14)
  for(let i=0;i<60;i++){
    const t=i*pi/30
    line(g,'#222c2a',i%5?2.8:8.6,...loc(t,n*.921),...loc(t,n*(i%5?.872:.821)))
    if(i%5===0){
      const [x,y]=loc(t,n*.704)
      type(g,String(i/5||12),x,y,59,'#1b2725',76,'bold sans-serif')
    }
  }
  type(g,'M A R I N E',n,n*.504,18,'#283832',143,'bold serif')
  line(g,'#485340',1.5,n-51,n*.547,n+51,n*.547)
  type(g,'ELECTRIC',n-39,n*1.452,14,'#384338',86,'bold monospace','right')
  type(g,'60 Hz',n+14,n*1.452,14,'#384338',77,'bold monospace','left')
  arc(.089,'#857956',1.9)
  circle(g,'#5b553d',n,n,18)
  stain(g,w,h,.116)
})

// Stamped counterbalanced hands. Time is fixed even while the relay tries
// to advance the movement. The station is also the source of both clicks.
function movement(k:Kit){
  const second=32,minute=10+second/60,hour=11+minute/60
  function hand(turn:number,length:number,tail:number,width:number,end:number,z:number,finish:Surface){
    const t=2*pi*turn
    const shape=new T.Shape()
    shape.moveTo(-end,length);shape.lineTo(-width,.027)
    shape.lineTo(-width*.69,-tail);shape.lineTo(width*.69,-tail)
    shape.lineTo(width,.027);shape.lineTo(end,length);shape.closePath()
    const die=new T.ExtrudeGeometry(shape,{depth:.004,bevelSegments:1,bevelSize:.0011,bevelThickness:.001})
    die.userData.lightFace=4
    k.mesh(die,0,0,z,finish,[0,0,-t])
    return t
  }
  const ink=paint('enamel',0x151d20,.32),red=paint('enamel',0xb22d16,.36)
  k.cyl(0,0,-.0045,.041,.018,rim,32,out)
  hand(hour/12,.357,.087,.026,.018,.005,ink)
  hand(minute/60,.552,.108,.015,.010,.027,ink)
  const t=hand(second/60,.619,.153,.005,.0026,.049,red)
  k.cyl(-.133*Math.sin(t),-.133*Math.cos(t),.051,.025,.009,red,24,out)
  for(const [r,z] of [[.033,.018],[.025,.04]])k.cyl(0,0,z,r,.018,rim,24,out)
  k.cyl(0,0,.058,.023,.008,black,28,out)
  k.cyl(0,0,.065,.017,.008,rim,6,out)
  screw(k,0,0,.069,.009,pin)
}

function timepiece(b:Kit){
  b.group(-7.9,2.19,-3.8825,0,k=>{
    k.block(0,0,-.073,1.542,1.534,.418,'clock:drum')
    for(const s of side){
      const x=.322*s
      k.box(x,0,-.271,.102,1.067,.018,round(frame,.003))
      k.box(x,0,-.242,.066,.986,.04,black)
      for(const t of side)k.cyl(x,.507*t,-.251,.014,.022,pin,6,out)
    }
    // Flush junction lid, compression glands and two conduit saddles.
    k.cyl(0,1.024,-.249,.014,.772,iron,12)
    k.cyl(0,.645,-.238,.021,.034,frame,12,out)
    k.box(0,1.124,-.251,.121,.113,.058,round(frame,.004))
    k.box(0,1.124,-.218,.123,.114,.008,round(iron,.003))
    for(const s of side){
      k.cyl(0,1.124+s*.068,-.249,.022,.023,pin,8)
      screw(k,s*.047,1.124+s*.042,-.214)
      k.box(0,1.104+s*.24,-.255,.042,.018,.05,iron)
    }

    // The transport solver now traces the actual cylindrical shell. A
    // rolled return and a recessed dial nest behind the removable bezel.
    k.cyl(0,0,-.121,.751,.202,casework,80,out)
    ring(k,[0,0,-.204],.752,.007,iron,0,64)
    ring(k,[0,0,-.073],.751,.005,black,0,64)
    turned(k,[0,0,0],[
      [.748,-.052],[.761,-.052],[.768,-.044],[.768,.075],[.764,.098],
      [.752,.113],[.728,.122],[.699,.122],[.686,.106],[.68,.082],
      [.68,-.019],[.749,-.019],[.748,-.052]
    ],casework,80,out)
    ring(k,[0,0,-.045],.767,.004,pin,0,64)
    ring(k,[0,0,.107],.757,.004,rim,0,80)
    ring(k,[0,0,.09],.68,.009,a.black,0,68)
    ring(k,[0,0,.111],.688,.01,rim,0,80)
    // A circular transfer printed on the flat front. A panel receiver
    // samples the dial chart per fragment, including the hand shadows.
    // Set the transfer forward by 7 mm on the recessed mounting ring.
    // Even at the far wall it must not share depth with the rear drum.
    k.box(0,0,-.013,1.368,.00012,1.368,
      {mat:'paper',color:0xfffdf9,mark:face,rough:.71,shadow:false,density:4,contact:176},out)
    movement(k)
    // Bent safety glass, 6 mm through the field, spring retained at the rim.
    const glass:[number,number][]=[]
    for(const s of side)for(let i=0;i<=6;i++){
      const radius=s<0?i/6:1-i/6
      glass.push([.68*radius,.125-.036*radius*radius+.003*s])
    }
    turned(k,[0,0,0],glass,small(a.glass),72,out)
    for(let i=0;i<12;i++){
      const t=(i+.5)*pi/6
      const x=.717*Math.sin(t),y=.717*Math.cos(t)
      k.cyl(x,y,.123,.015,.003,small(a.rim),11,out)
      screw(k,x,y,.1245,.01,rim)
    }
  })
}

export function clock(b:Kit){
  timepiece(b)
  bench(b)
  landing(b)
  waitingLights(b)
}
