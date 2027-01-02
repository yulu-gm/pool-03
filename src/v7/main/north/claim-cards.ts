import * as T from 'three'
import type {Kit,Surface} from '../../shared/kit'
import {graphic, type, fill, border, line, stain, circle} from '../../../print'
import {api as a, label, side, along, screw, rng, paint} from '../craft/shop'
import {drape} from '../craft/paper'
import {quarters} from './claim-carton'
import {graphite} from './ceiling'
import {oxide} from './wear'

const ranges=quarters.map((v,j)=>graphic('N-claims-row-'+j,149,45,(g,w,h)=>{
  fill(g,['#ddcfb1','#ded9c2','#d5cea9','#d3dbcc'][j],0,0,w,h)
  border(g,'#624c39',3,3,w-6,h-6,1)
  type(g,'INCIDENTS',w/2,15,17,'#453b31',w-21)
  type(g,v,w/2,32,12,'#423329',w-22,'bold monospace')
  stain(g,w,h,.13)
}))

const note=graphic('N-compactor-ticket',178,251,(g,w,h)=>{
  fill(g,'#dac59a',0,0,w,h)
  border(g,'#604a38',6,5,w-12,h-11,1.2)
  g.save();g.translate(w*.5,47);g.rotate(-.027)
  border(g,'#884036',-68,-15,136,30,1.7)
  type(g,'REMOVED',0,0,21,'#8d3924',116,'bold serif')
  g.restore()
  line(g,'#704b32',2,13,73,w-13,73)
  for(const [i,s] of ['17 Jul 98','ID   041','D. Mercer','First Aid'].entries()){
    const y=92+i*40
    type(g,s,83,y,24,'#344e63',w-25,'pen:gate')
    line(g,'#947959',1,15,y+18,w-14,y+18)
  }
  const r=rng(41)
  for(let i=0;i<56;i++)circle(g,'#78634121',w-i*.78,h-14*r(),2+r()*9)
  line(g,'#a4805149',1.42,w-26,h-4,w-5,h-31)
  line(g,'#fff5ca7a',1.17,w-26,h-3,w-5,h-30)
  stain(g,w,h,.15)
})

// A tight return in the sheet metal forms a cup pull rolled under the
// fingers. Position the back flange against the drawer, not the label rail.
function cup(){
  const profile=[
    [-.029,0],[.024,0],[.027,.011],[.025,.029],[.018,.039],[.008,.042],
    [-.011,.042],[-.012,.036],[.004,.035],[.014,.029],[.015,.007],[-.029,.007]
  ]
  const p:number[]=[],ix:number[]=[]
  for(const [y,z]of profile)for(const s of side)p.push(s*.1,y,z)
  const n=p.length/3
  for(let i=0;i<n;i+=2){
    const j=(i+2)%n
    ix.push(i,j,i+1,j,j+1,i+1)
  }
  // Split the end caps from the rolling radius. Smoothing over the
  // corner would stretch a specular streak over the entire pull.
  p.push(...p)
  const ends=T.ShapeUtils.triangulateShape(profile.map(([y,z])=>new T.Vector2(y,z)),[])
  for(const [u,v,w]of ends)ix.push(n+2*u,n+2*w,n+2*v,n+2*u+1,n+2*v+1,n+2*w+1)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setIndex(ix);g.computeVertexNormals()
  return g
}
// The card slips behind the return of a single pressed holder. A
// continuous mitre also avoids the duplicate bright corners of four
// overlapping bars. Separate each mitre when computing its normals.
function escutcheon(){
  const profile=[
    [.236,.079,0],[.236,.079,.003],[.227,.073,.008],[.204,.061,.008],[.204,.061,.0018]
  ]
  const p:number[]=[],ix:number[]=[]
  for(let i=0;i<4;i++){
    for(const [j,[w,h,z]]of profile.entries()){
      const n=p.length/3
      for(const k of [i,(i+1)%4])p.push((k===0||k===3?-.5:.5)*w,k<2?-.5*h:.5*h,z)
      if(j)ix.push(n-2,n-1,n,n,n-1,n+1)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setIndex(ix);g.computeVertexNormals();g.userData.lightFace=4
  return g
}
const holder=escutcheon()
const pull=cup(),pan=new T.BoxGeometry(.718,.354,.384)
const pullPaint=paint('steel',0x8c8d83,.421)
const glow=paint('steel',0x989a8e,.347)
const cardSlot=paint('steel',0x806f54,.434)
export const flushMount=graphic('N-flush-head',39,39,(g,w,h)=>{
  const m=w/2
  circle(g,'#49483e',m,m,17)
  circle(g,'#979182',m,m,15)
  circle(g,'#f8f5e4',m+1,m-1,13.5)
  line(g,'#342f29',4.7,m-11,m+7,m+11,m-7)
  line(g,'#16120e',3.3,m-10,m+6,m+9,m-6)
  line(g,'#8f8776',1.3,m-9,m+9,m+12,m-4)
})
const scuff=graphic('N-drawer-wear',152,61,(g,w,h)=>{
  // Several slightly different grasps build up a soft patch and short
  // vertical nail marks. Let the base enamel show through the margins.
  const r=rng(3708)
  for(let i=0;i<5;i++){
    const x=w*(.23+.129*i)+r()*4,y=i===0?18:r()*8
    const wax=g.createRadialGradient(x,y,1,x,y,32)
    wax.addColorStop(0,'#60524075');wax.addColorStop(.72,'#7a6d5721');wax.addColorStop(1,'#67564100')
    g.fillStyle=wax;g.fillRect(x-33,0,66,h)
    for(let a=0;a<36;a++){
      const u=x+(r()-.5)*17,v=y+12*r()
      line(g,a%3?'#675b4729':'#b4a57936',.61+2*r(),u,v,u+4*r(),v+13*r())
    }
  }
  for(let i=0;i<47;i++){
    const x=w*(.21+r()*.554),y=8+r()**2*26
    line(g,i%4?'#463c2c68':'#ebd8ad72',.48+r()*.6,x,y,x+3*r()-1,y+8*r())
  }
})
export const fileRows=[.416,.811,1.577,1.972]
export const drawerHeight=.378, face=2.153

// Only the signed withdrawal ticket remains at the third drawer of 1998.
// One folded spring, one pivot and two rivets grip the top of the sheet.
function withdrawal(k:Kit){
  k.group(-.237,.038,0,0,q=>{
    drape(q,[0,0,.0012],.162,.228,note,[0,0,-.049],.011,true)
    q.box(.005,.132,.002,.079,.024,.004,a.iron)
    q.box(.005,.123,.009,.072,.013,.013,a.brass)
    q.cyl(.005,.121,.015,.006,.076,a.steel,11,along)
    q.box(.005,.112,.009,.067,.029,.003,a.brass,[.486,0,0])
    for(const s of side)screw(q,.005+s*.026,.136,.004,.0045)
  })
}

// Four shallow index drawers flank the stationary drive beam. Rear
// stops clear the continuous chain box behind them. The near faces are
// kept inside the original rolling-file collision body.
export function drawer(k:Kit,index:number,j:number,col:Surface){
  const delta=index===11&&j===2?.0065:.0013*Math.sin(13*index+7*j)
  const z=face+delta,y=fileRows[j]
  const colour=index===2&&j===0?a.shell:col
  k.mesh(pan,0,y,z-.217,{...graphite,shadow:true,density:4})
  k.box(0,y,z-.0125,.748,drawerHeight,.025,{...colour,bevel:.0038,density:19})
  k.group(0,y,z,0,b=>{
    const x=.013
    b.mesh(holder,x,.074,0,j===2?cardSlot:glow)
    b.print(x,.074,.0012,.209,.065,ranges[j])
    const frequent=(index+j)%3===1||index===11&&j===2
    b.box(x,-.037,.0018,.239,.059,.0036,pullPaint)
    b.mesh(pull,x,-.037,.0036,frequent?glow:pullPaint)
    for(const s of side)
      b.print(x+s*.109,-.037,.0048,.015,.015,flushMount,[0,0,index*.67+j*.29+s*.48],a.steel)
    if(frequent){
      const span=.121+.013*(index%4)
      b.print(x+.032*Math.sin(index),-.088,.0011,span,span*.4,scuff,[0,0,Math.sin(j+index)*.24],
        {mat:'trace',color:0xbeb5a4,rough:.463})
    }
    if(j===0&&(index===4||index===7||index===8))oxide(b,-.113,-.188,.0013,.431,.065,index)
    if(j===3){
      b.print(-.243,.121,.001,.185,.057,label(String(1987+index),'','#49473e','#eadfb2',85,32))
    }
    if(index===11&&j===2)withdrawal(b)
  })
}
