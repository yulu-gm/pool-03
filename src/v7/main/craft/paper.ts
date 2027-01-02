import * as T from 'three'
import type { Kit, XYZ, Rotation, Surface } from '../../shared/kit'
import { graphic, fill, border, line, type, stain, circle, type Mark } from '../../../print'
import { api as a, up, out, small, round, tube, rng, pi } from './shop'

const red='#953627', blue='#2c425b', green='#3e5b51', brown='#564434', stock='#e3d8bb', rule='#89866b'
const ink='bold monospace', pen='pen:dan'
const logRows=[
 ['036','W. Cole','13 JUL','14.50','15.00'], ['037','J. Hall','15 JUL','15.32','16.23'],
 ['039','A. Jones','16 JUL','07.16','07.41'], ['040','S. Tan','16 JUL','15.06','17.08'],
 ['041','D. Mercer','17 JUL','22.54','']
]
export const checkIn=graphic('office-visitor-log',368,468,(g,w,h)=>{
  fill(g,stock,0,0,w,h)
  type(g,'PORT ALDER',w/2,29,31,brown,w-40,'bold serif')
  type(g,'DEPARTMENT OF PARKS AND RECREATION',w/2,54,12,brown,w-50,ink)
  line(g,brown,3,17,71,w-17,71)
  type(g,'VISITOR REGISTER',w/2,96,28,green,w-38)
  type(g,'JUL   1998',w-76,126,18,red,126,ink)
  type(g,'POOLS   /   GATE 03',82,126,14,brown,131,ink)
  const cuts=[15,57,159,235,295,353],titles=['NO.','NAME','DATE','IN','OUT']
  for(const x of cuts)line(g,rule,1.35,x,146,x,398)
  for(let j=0;j<=9;j++)line(g,rule,j===1?2:1,15,146+28*j,353,146+28*j)
  for(let i=0;i<5;i++) {
    const x=(cuts[i]+cuts[i+1])/2, wid=cuts[i+1]-cuts[i]-7
    type(g,titles[i],x,160,14,green,wid,ink)
    for(const [j,row] of logRows.entries())type(g,row[i],x,188+28*j,23,j===4?blue:'#485864',wid,j<3?'pen:gate':pen)
  }
  type(g,'Return your brass check before leaving.',w/2,424,16,brown,w-40,'italic serif')
  type(g,'FORM  12 B       KEEP AT THE DESK',w/2,448,12,green,w-40,ink)
  stain(g,w,h,.13)
})

export const memo=graphic('office-camera-transfer',328,418,(g,w,h)=>{
  fill(g,'#d9d8bc',0,0,w,h)
  border(g,brown,12,12,w-24,h-24,1.5)
  type(g,'MUNICIPAL BATHS',w/2,44,28,green,w-60,'bold serif')
  type(g,'VIDEO TRANSFER   /   COPY 2',w/2,78,16,green,w-48,ink)
  line(g,green,2,23,99,w-23,99)
  type(g,'18 JUL 1998     06.40',w/2,122,20,red,258,ink)
  for(const [i,s] of ['Camera','Last operator','Original','Duplicate'].entries()){
    const y=162+i*43
    line(g,rule,1.1,26,y+18,w-26,y+18)
    type(g,s,28,y,14,brown,114,'bold serif','left')
    type(g,['04','D. Mercer','Still in camera','Locker 17'][i],221,y,22,blue,151,pen)
  }
  type(g,'Recover original tape.',166,352,25,blue,265,pen)
  type(g,'Return to the duty desk.',162,381,20,green,252,'italic serif')
  stain(g,w,h,.16)
})

// One pinned form, two alternative return stubs. The split falls on
// the perforation under RETURN TO. Keep the same 360 × 452 print density.
export const loanHeader=graphic('office-C-loan',360,270,(g,w,h)=>{
    fill(g,'#eadfc2',0,0,w,h)
    for(let i=0;i<2;i++)circle(g,'#635438',21+i*318,22,5)
    type(g,'FACILITIES',180,38,22,green,286,ink)
    type(g,'KEY SIGN-OUT',180,77,37,brown,312,'bold serif')
    line(g,green,2,17,108,343,108)
    type(g,'C   /   SERVICE STAIR',180,135,25,red,310,ink)
    for(let i=0;i<4;i++)line(g,rule,1.5,17,161+i*38,343,161+i*38)
    type(g,'17 JUL   •   NIGHT SHIFT',180,181,18,brown,295,ink)
    type(g,'BORROWED BY',87,218,15,brown,120,ink)
    type(g,'D Mercer',238,217,23,blue,171,pen)
    type(g,'RETURN TO',180,256,17,brown,293,ink)
    g.save();g.beginPath();g.rect(0,0,w,h);g.clip();stain(g,w,452,.14);g.restore()
    for(let x=5;x<355;x+=7)line(g,rule,1,x,h-.75,x+4,h-.75)
})
export function loan(wait:boolean){
  return graphic('office-C-loan-'+wait,360,182,(g,w,h)=>{
    fill(g,'#eadfc2',0,0,w,h)
    g.save();g.beginPath();g.rect(0,0,w,h);g.clip();g.translate(0,-270)
    if(wait){
      g.save();g.translate(183,344);g.rotate(-.072)
      fill(g,'#826e49',-125,-58,255,118);fill(g,'#dfa456',-128,-61,255,118)
      border(g,'#673827',-121,-54,241,102,2)
      type(g,'TICKETS',0,-29,37,brown,211,'bold serif')
      type(g,'WAITING ROOM',0,4,21,brown,214,ink)
      type(g,'No. 056',0,31,25,red,208,ink)
      g.restore()
    }else{
      // Dry toner transferred by three fingertips. The ridges are broken
      // where the slip folds down over the pilot-light bracket.
      const rand=rng(129)
      for(let j=0;j<3;j++){
        g.save();g.translate(71+90*j,331+(j%2)*23);g.rotate(.28-.16*j)
        for(let i=1;i<21;i++){
          g.beginPath();g.ellipse(0,0,i*1.89,i*2.92,0,rand()*.6,pi*2-rand())
          g.strokeStyle='rgba(23,31,37,'+(.085+rand()*.23)+')';g.lineWidth=1.8;g.stroke()
        }
        g.restore()
      }
      type(g,'REPRO',180,335,49,blue,290,ink)
      type(g,'COPIER TRAY',180,383,28,blue,300,pen)
    }
    type(g,'CHECK NO.   041',180,428,16,red,271,ink)
    stain(g,w,452,.14);g.restore()
  })
}
export const note=graphic('office-dispatch',300,379,(g,w,h)=>{
  fill(g,'#d8c694',0,0,w,h)
  type(g,'NIGHT DISPATCH',w/2,38,26,brown,w-32,'bold serif')
  line(g,brown,2,17,65,w-17,65)
  type(g,'19 JUL 1998',w/2,96,25,red,w-51,ink)
  for(const [j,s] of ['M-1   SORTING', 'Use the back door.', 'Return call   041', 'Cart into lift.', 'No need to turn.'].entries()){
    type(g,s,150,149+j*43,j===0?26:23,blue,250,j===0?ink:pen)
    line(g,rule,1,21,166+j*43,279,166+j*43)
  }
  stain(g,w,h,.18)
})

export function stockForm(i:number){
  const n=Math.abs(i)%4
  return graphic('office-stock-'+n,192,248,(g,w,h)=>{
    const colors=['#d8d4bb','#e3cf92','#aec1c0','#d6b8aa']
    fill(g,colors[n],0,0,w,h)
    type(g,'PORT ALDER',w*.5,18,16,brown,150,'bold serif')
    type(g,['CUSTODIAL LOG','RECEIPT','PURCHASING','WORK ORDER'][n],96,38,14,green,159,ink)
    const r=rng(5032+n)
    for(const x of [10,39,127,156,182])line(g,rule,1,x,54,x,216)
    for(let i=0;i<=12;i++){
      const y=54+i*13.5
      line(g,rule,1,10,y,182,y)
      if(i===12||r()<.22)continue
      for(const x of [13,44,131,160])for(let j=0;j<(x===44?14:4);j++){
        if(r()>.21) fill(g,'#44403a98',x+5*j,y+4,3,2+r()*5)
      }
    }
    type(g,'FOR DEPARTMENT USE ONLY',96,230,10,brown,w-36,ink)
    stain(g,w,h,.1)
  })
}

// The top two corners remain pinned to the board or typing platen. A fold
// travels down the page, the near edge lifts, and a blank verso remains visible.
export function drape(b:Kit, p:XYZ, w:number, h:number, art:Mark, r:Rotation, curl=.012, verso=false){
  const g=new T.PlaneGeometry(w,h,6,9)
  const {position:v,uv}=g.attributes
  for(let i=0;i<v.count;i++){
    const u=uv.getX(i),t=1-uv.getY(i)
    v.setZ(i,curl*(t*t*(.48+.28*Math.sin(u*6.4+.36))+.29*Math.pow(u*t,6)
      +.084*t*Math.sin(7*t+u)+.083*Math.exp(-Math.abs(t-.44)*32)))
  }
  g.computeVertexNormals()
  b.mesh(g,...p,{...a.paper,color:0xffffff,mark:art,density:0},r)
  if(!verso)return
  const back=g.clone(),ix=back.index!
  for(let i=0;i<ix.count;i+=3){
    const j=ix.getX(i)
    ix.setX(i,ix.getX(i+1)); ix.setX(i+1,j)
  }
  back.computeVertexNormals()
  b.mesh(back,...p,a.paper,r)
}

export function pile(b:Kit,x:number,y:number,z:number,i:number,height=.026,art?:Mark){
  b.group(x,y,z,.083*Math.sin(i*5.7),q=>{
    q.box(0,.001,0,.247,.002,.311,a.manila)
    q.box(.024,.001,-.161,.094,.002,.015,a.manila)
    q.box(-.002,.002+height/2,-.003,.217,height,.28,i%2?a.paper:a.carbon)
    for(let j=0;j<3;j++)q.box(-.002,.002+height*(.22+j*.294),.1378,.218,.0009,.0026,small(i%2?a.manila:a.paper))
    q.group(.002,height+.003,0,.027*Math.cos(i),u=>drape(u,[0,0,0],.216,.279,art||stockForm(i),up,.005))
  })
}
export function clipboard(b:Kit,x:number,y:number,z:number,angle:number,art:Mark){
  b.group(x,y,z,angle,q=>{
    q.box(0,.004,0,.256,.008,.343,round(a.walnut,.003))
    q.box(.002,.011,.008,.219,.006,.28,a.paper)
    drape(q,[.003,.0144,.008],.216,.279,art,up,.007)
    q.box(0,.015,-.142,.111,.01,.046,round(a.steel,.002))
    q.cyl(0,.024,-.143,.006,.106,small(a.nickel),11,[0,0,pi/2])
    q.box(0,.02,-.12,.098,.005,.026,small(a.iron),[.19,0,0])
    for(const s of [-1,1]) q.cyl(s*.039,.021,-.156,.0031,.002,small(a.iron),8)
  })
}

export function penCup(b:Kit,x:number,y:number,z:number){
  b.cyl(x,y+.002,z,.046,.004,a.iron,18)
  b.cyl(x,y+.045,z,.042,.083,a.lake,18)
  b.cyl(x,y+.087,z,.039,.001,a.black,18)
  const inks=[a.ash,a.red,a.blacktop,a.abs,a.stone]
  for(let j=0;j<5;j++){
    const u=x+Math.sin(4*j)*.04,v=z+Math.cos(4*j)*.04,t=y+.13+(j%3)*.014
    b.rod(x+(u-x)*.34,y+.077,z+(v-z)*.34,u,t,v,.0048,inks[j],7)
    b.cyl(u,t,v,.005,.008,small(j%2?a.iron:a.brass),8)
  }
}
export function tether(b:Kit,x:number,y:number,z:number){
  const c=a.blacktop
  b.group(x,y,z,.15,q=>{
    q.cyl(0,.003,0,.044,.006,c,18)
    q.cyl(0,.009,0,.04,.007,a.brass,18)
    q.rod(0,.012,0,-.01,.048,.018,.009,c,10)
    q.rod(-.01,.048,.018,-.039,.153,.068,.0058,c,10)
    q.rod(-.039,.153,.068,-.04,.157,.07,.0062,small(a.brass),10)
    tube(q,[[-.039,.151,.068],[-.077,.126,.097],[-.123,.015,.086],[-.126,.0028,.061],
      [-.119,.0028,.025],[-.084,.003,-.013],[-.026,.013,-.012]],.0016,small(a.brass),21,5)
  })
}

export function pencil(b:Kit,x:number,y:number,z:number,angle:number,s:Surface=a.red){
  b.group(x,y,z,angle,q=>{
    q.cyl(0,.004,0,.004,.158,s,6,out)
    q.cyl(0,.004,.076,.0043,.01,small(a.steel),8,out)
    q.cyl(0,.004,.084,.0037,.006,small(a.red),8,out)
    q.mesh(new T.ConeGeometry(.004,.014,6),0,.004,-.086,small(a.manila),[-pi/2,0,0])
  })
}
