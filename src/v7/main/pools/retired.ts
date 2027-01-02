import * as T from 'three'
import type { Kit, Surface, XYZ } from '../../shared/kit'
import { graphic, type, fill, line, stain } from '../../../print'
import { api, along, out, rng, screw, small, tube, turned } from '../craft/shop'
import {filedSheet,lanePrints} from './trail'
import { black, brass, coping, dull, ink, notice, pi, pipe, sides, trim, up } from './construction'
import { corrosion, tread } from './wear'
import {weep} from './weep'
import {trolleyGauge} from '../continuity'

const old=small({...dull,rough:.44}),wash=small({...coping,color:0xa0b7b2})
const trace:Surface={mat:'trace',color:0xf7f7ea,rough:.93}
const cap=small({...trim,scale:.9,density:6})
const plaque=small(api.iron)

// Stable tile washing and dragged streaks from a specific old fitting.
// They are broken along their length. No continuous superimposed dark line.
const bloom=graphic('pool:25 old water',483,146,(g,w,h)=>{
  const r=rng(2375)
  for(let i=0;i<43;i++){
    const x=r()*w,y=h*.28+r()*19,s=r()**2
    const streak=g.createLinearGradient(x,y,x,y+16+s*67)
    streak.addColorStop(0,'rgba(108,83,52,.26)');streak.addColorStop(.35,'rgba(119,96,61,.146)')
    streak.addColorStop(1,'rgba(123,111,69,0)')
    g.fillStyle=streak;g.fillRect(x,y,1+6*r()**2,16+s*67)
  }
  for(let i=0;i<w;i++){
    const y=.29*h+2.4*Math.sin(i*.045)+1.3*Math.sin(i*.021)+2*r()
    for(let j=-17;j<34;j++){
      const alpha=Math.pow(Math.max(0,1-Math.abs(j)/27),2)*Math.pow(Math.max(0,1-(2*i/w-1)**2),.56)
      if(r()<.39)fill(g,r()>.33?'rgba(93,84,59,'+.69*alpha+')':'rgba(206,194,162,'+.75*alpha+')',
        i,y+j,1+r(),.56+r())
    }
  }
})
const docket=graphic('pool:25 archive',279,345,(g,w,h)=>{
  const r=rng(3811)
  const edge=g.createLinearGradient(81,14,w,h)
  edge.addColorStop(0,'#c9bd92');edge.addColorStop(.56,'#adab8f');edge.addColorStop(.93,'#ad9870');edge.addColorStop(1,'#9b895b')
  g.fillStyle=edge;g.fillRect(0,0,w,h)
  type(g,'RECORDS',w*.5,38,41,'#354b44',w-52,'bold serif')
  type(g,'STAIR   B     /     ARCHIVE',w*.5,69,17,'#354b44',w-40,'bold monospace')
  fill(g,'#405047',13,86,w-26,3)
  for(let i=0;i<9;i++){
    const y=110+i*22
    line(g,'#727663',1.3,11,y+5,w-13,y+5)
    for(let j=0;j<5;j++)fill(g,'rgba(48,70,59,.56)',22+j*48,y-4,8+r()*31,1+r()*4)
  }
  g.save();g.translate(163,212);g.rotate(-.256)
  g.strokeStyle='#814734';g.lineWidth=4;g.strokeRect(-56,-23,112,46)
  type(g,'FILED',0,0,26,'#804837',92,'bold monospace')
  g.restore();stain(g,w,h,.197)
  for(let j=0;j<w;j++)g.clearRect(j,h-28*r()**2-21*Math.sin(j*.024)**4,1,60)
  for(let j=0;j<h;j++){
    g.clearRect(0,j,r()**2*6,1)
    g.clearRect(w-25*r()**9-11*Math.sin(j*.061)**8,j,44,1)
  }
})
const stainPrint=graphic('pool:25 silt',187,88,(g,w,h)=>{
  const r=rng(907)
  for(let i=0;i<759;i++){
    const a=r()*pi*2,rad=Math.sqrt(r())
    const x=w*(.5+Math.cos(a)*.461*rad),y=h*(.5+Math.sin(a)*.455*rad)
    fill(g,r()>.6?'rgba(107,108,62,.23)':'rgba(89,80,37,.37)',x,y,.4+r()*5,.6+r()*1.5)
  }
})

// The last of the silt leaves Pool 02 and runs out against the stair to
// the shallow hall. The wheelbase is measured normal to the turning path.
function returnTrail(b:Kit,y:number){
  const {prints,notes}=lanePrints()
  for(const {x,z,angle,length,seed}of prints)b.group(x,y,z,angle,k=>tread(k,length,seed))
  for(const {x,y:level,z,angle,scraps}of notes){
    b.group(x,level,z,angle,f=>{
      f.print(0,.0009,0,.384,.161,stainPrint,up,trace)
      f.print(0,.0019,0,.136,.162,docket,up)
      for(const strip of scraps)f.box(strip.x,.0014,strip.z,strip.w,.0028,strip.d,small({...api.manila,color:0xada17e}),strip.angle)
    })
  }
  b.print(-21.46,y+.001,1.116,.66,.234,stainPrint,up,trace)
  b.print(...filedSheet,.222,.278,docket,new T.Quaternion().setFromEuler(new T.Euler(-pi/2,-.36,0,'YXZ')))
}

function sumps(b:Kit,y:number){
  for(const x of [-29.23,-14.423])for(const z of [4.108,11.97]){
    b.box(x,y+.0015,z,.655,.003,.46,dull)
    b.box(x,y+.0035,z,.601,.001,.422,black)
    for(let j=-9;j<=9;j++)b.box(x+.031*j,y+.005,z,.015,.002,.411,old)
    for(const s of sides)for(const t of sides)b.cyl(x+.313*s,y+.004,z+.208*t,.008,.002,old,6)
    b.print(x+.376,y+.002,z,.325,.547,stainPrint,up,trace)
  }
}

const lanePlate=graphic('pool:25 no diving',311,74,(g,w,h)=>{
  fill(g,'#e1d8ba',0,0,w,h);fill(g,'#8e3a29',2,2,w-4,3)
  type(g,'NO   DIVING',w*.5,h*.53,39,'#893429',w-18)
  stain(g,w,h,.102)
})

export function dryBed(b:Kit,y:number){
  returnTrail(b,y)
  sumps(b,y)
  for(const s of sides){
    // The original overflow height remains visible beneath the return grates.
    const z=s>0?14.18:-3.29
    for(let k=0;k<8;k++){
      const x=-32.811+k*3.033
      if(s>0&&k%3===2||s<0&&Math.abs(x+21.56)<2.44)continue
      b.print(x,-.316,z,2.634+.173*(k%3),.59,bloom,s>0?pi:0,trace)
    }
    // The large returns require bolted covers and a flush grille.
    for(const x of [-32.1,-25.781,-16.578,-11.774]){
      const z=s>0?14.2:-3.31
      b.group(x,-1.659,z,s>0?pi:0,k=>{
        k.cyl(0,0,.007,.143,.014,old,20,out)
        k.cyl(0,0,.016,.105,.007,black,20,out)
        for(let j=-4;j<=4;j++){
          const w=2*Math.sqrt(.107**2-(j*.021)**2)
          k.box(0,j*.021,.021,w,.01,.005,old)
        }
        for(let i=0;i<5;i++)screw(k,.127*Math.cos(i*pi*.4),.127*Math.sin(i*pi*.4),.014,.006,dull)
        if(x< -20)corrosion(k,.006,-.135,.002,.187,.148,0,2)
      })
    }
  }
  for(const x of [-28.33,-16.281]){
    b.print(x,.005,15.066,.831,.198,lanePlate,up)
    for(const s of sides)b.box(x+s*.472,.002,15.066,.037,.004,.203,ink)
  }
  // The new line was installed over an older set of anchors. Pairs of
  // disused circular sockets flank the starting blocks on the west return.
  for(let i=0;i<6;i++){
    const z=1.49+i*2.62
    b.cyl(-35.012,.005,z,.062,.01,old,14)
    b.cyl(-35.012,.011,z,.047,.004,black,14)
    b.cyl(-35.012,.014,z,.031,.006,small(brass),13)
    b.box(-35.012,.018,z,.044,.002,.007,black,i*.27)
  }
  for(let i=0;i<5;i++){
    const z=2.8+i*2.62
    b.group(-35.06,0,z,pi/2,k=>{
      for(const s of sides){
        k.box(.374*s,.398,0,.007,.038,.644,ink)
        for(const t of sides){
          k.cyl(.424*s,.500,.425*t,.008,.033,old,6)
          k.cyl(.424*s,.518,.425*t,.009,.007,small(brass),6)
        }
      }
      k.box(0,.453,0,.789,.029,.745,dull)
      k.box(0,.047,0,.759,.085,.729,cap)
    })
  }
}

function closure(b:Kit,y:number){
  const finish=small({...api.steel,color:0x6c7573})
  // Two steel safety ropes on the decommissioned board. The sign actually
  // hangs on the upper cable. The lower one stays below its rolled lip.
  for(const rise of [.923,.553]){
    const h=(u:number)=>y+rise-.28*Math.sin(pi*u)
    const z=(u:number)=>-16.83+u*2.267
    const line:XYZ[]=[]
    for(let i=0;i<=14;i++)line.push([-3.6,h(i/14),z(i/14)])
    tube(b,line,.009,finish,22,7)
    for(const a of sides){
      const u=a===1?.968:.032,t=a===1?.906:.094
      b.rod(-3.6,h(u),z(u),-3.6,h(t),z(t),.018,old,8)
      b.cyl(-3.6,y+rise,z(a>0?1:0),.032,.065,old,9)
      b.cyl(-3.569,y+rise,z(a>0?1:0),.009,.02,small(brass),6,along)
    }
    if(rise>.6){
      for(const a of sides){
        const u=.5+.101*a,q=z(u)
        pipe(b,[[-3.563,y+.589,q],[-3.563,h(u)+.027,q],[-3.626,h(u)+.027,q],[-3.626,h(u)-.013,q]],.006,old,.023,7)
        b.box(-3.59,y+.601,q,.069,.033,.019,old)
      }
      notice(b,-3.592,y+.493,-15.696,.611,.217,pi/2,'CLOSED','NO DIVING',true)
    }
  }
  b.block(-3.6,y+.5,-15.696,.045,1,2.267,'01-chain')
}

// The original barrier stops at the foot of the 16 risers. A walker
// on the high board could still look over the gap beside the low rail.
// Four new posts use bolted base plates clear of the stair's handrail.
function edgeRail(b:Kit,y:number){
  const start=1.38,end=6.524,z=-14.563
  const sleeve=small({...dull,color:0x82897c})
  b.block((start+end)/2,y+.4925,z,end-start+.042,.985,.062,'01-additional-rail')
  for(const h of [.985,.48265]){
    const r=h>.5?.024:.016
    b.rod(start+.016,y+h,z,end,y+h,z,r,old,9)
    b.cyl(start+.062,y+h,z,r+.004,.086,sleeve,11,along)
    b.ball(end,y+h,z,r,old,7)
  }
  for(let i=1;i<=4;i++){
    const x=start+i*(end-start)/4
    b.box(x,y+.002,z,.16,.004,.113,black)
    b.box(x,y+.009,z,.156,.01,.109,{...dull,bevel:.002})
    for(const s of sides)for(const a of sides)b.cyl(x+s*.063,y+.019,z+a*.039,.007,.01,sleeve,6)
    b.cyl(x,y+.042,z,.033,.056,old,12)
    b.cyl(x,y+.519,z,.022,.898,old,11)
    b.cyl(x,y+.07,z,.034,.01,sleeve,12)
  }
}

// Give the pit a raised drip lip and a dark rubber gasket behind the
// shut leaf. The slot drive is set into a cast bezel, below a screw at
// either end of its removable strap.
function servicePanel(b:Kit){
  b.group(12.175,.962,-11.159,0,f=>{
    f.block(0,0,.024,1.102,1.483,.048,'01-return-panel')
    f.box(0,0,.006,1.102,1.483,.012,black)
    f.box(0,0,.018,1.045,1.417,.012,{mat:'enamel',color:0x768680,density:18,bevel:.0022,rough:.474})
    f.box(0,.747,.028,1.134,.009,.056,old)
    f.box(0,.741,.058,1.134,.021,.005,old)
    f.box(0,.721,.055,1.134,.019,.004,old,[-.35,0,0])
    for(const s of sides){
      f.box(.538*s,0,.019,.021,1.488,.03,old)
      f.box(0,.731*s,.019,1.095,.023,.03,old)
      for(let i=-1;i<=1;i++)screw(f,.538*s,.679*i,.034,.007)
    }
    f.box(.411,.059,.026,.083,.152,.004,black)
    f.box(.411,.059,.034,.078,.146,.012,{...api.iron,bevel:.003})
    for(const s of sides)screw(f,.411,.059+s*.055,.04,.0052)
    turned(f,[.411,.052,.04],[[.024,0],[.024,.006],[.02,.012],[.018,.012]],old,16,out)
    f.cyl(.411,.052,.05,.018,.007,black,16,out)
    f.cyl(.411,.052,.055,.016,.007,brass,16,out)
    f.box(.411,.052,.059,.021,.004,.002,black, [0,0,-.072])
    for(const h of [-.561,.016,.561]){
      f.box(-.491,h,.03,.084,.067,.009,old)
      f.cyl(-.517,h,.039,.013,.114,old,9)
      for(const s of sides){
        f.cyl(-.517,h+s*.023,.039,.014,.006,plaque,10)
        screw(f,-.467,h+s*.02,.0345,.0057)
      }
    }
    for(let i=0;i<5;i++){
      const h=-.568+.043*i
      f.box(0,h,.025,.57,.023,.003,black)
      f.box(0,h+.012,.038,.578,.013,.031,wash,[-.264,0,0])
    }
    notice(f,-.084,.317,.025,.456,.132,0,'01    /    RETURN')
    weep(f,.401,-.007,.025,.106,.221,0,6)
    weep(f,-.467,-.586,.025,.097,.128,0,4)
  })
  for(const x of [7.025,9.659,13.047]){
    const z=-10.927
    b.box(x,.002,z,.25,.004,.232,{...dull,bevel:.002})
    b.cyl(x,.0048,z,.099,.0016,plaque,20)
    b.cyl(x,.006,z,.092,.002,old,20)
    for(let i=-3;i<=3;i++){
      const v=i*.020,d=2*Math.sqrt(.077**2-v*v)
      b.box(x+v,.0074,z,.009,.0008,d,black)
    }
    for(const s of sides)for(const a of sides){
      b.cyl(x+.11*s,.0046,z+.101*a,.008,.0012,old,10)
      b.box(x+.11*s,.0056,z+.101*a,.009,.0008,.002,black,.16*x+a*s)
    }
    b.print(x,.319,-11.157,.81,.234,bloom,0,trace)
  }
  b.box(10.01,.093,-11.149,6.719,.186,.021,cap)
  b.box(10.01,.201,-11.153,6.719,.026,.013,ink)
}

// The narrow glazed foot courses turn onto the short side of the tower
// and stop at the arch reveals. The two raised pieces are above the
// landing and finish either side of B. Nothing crosses its threshold.
function dryFoot(b:Kit,landing:number){
  const tile:Surface={...trim,color:0x809c95,rough:.42,density:6}
  const edge:Surface={...ink,color:0x456669,rough:.53,density:5,bevel:.002}
  function shoe(x:number,z:number,w:number,d:number,y=0){
    b.box(x,y+.047,z,w,.094,d,tile)
    b.box(x,y+.0985,z,w,.009,d,edge)
  }
  const X=(a:number,c:number,z:number,y=0)=>shoe((a+c)/2,z,c-a,.025,y)
  const Z=(a:number,c:number,x:number)=>shoe(x,(a+c)/2,.025,c-a)
  X(-5.62,-4.4,-17.1675)
  Z(-17.155,-17.105,-4.4125)
  X(-4.4,6.65,-17.1175)
  X(13.37,14.37,-17.1175)
  X(-5.62,3.18,-5.8725)
  X(5.62,14.37,-5.8725)
  Z(-17.155,-12.74,-5.6075)
  Z(-10.3,-5.885,-5.6075)
  Z(-17.105,-5.885,14.3575)
  Z(-17.105,-11.16,13.3825)
  X(6.65,9.2,-17.1175,landing)
  X(11.6,13.37,-17.1175,landing)
}

const scuff=graphic('pool:01 cart residue',307,75,(g,w,h)=>{
  const r=rng(2281)
  for(let i=0;i<w;i++){
    const depth=Math.sin(pi*i/w)**2
    for(let j=-20;j<=20;j++){
      const distance=Math.abs(j),x=i-.431*distance
      if(x%14<2||r()>.76*depth||distance<5&&r()<.86)continue
      fill(g,distance<14?'rgba(89,78,50,.51)':'rgba(98,88,42,.29)',i,h/2+j,1+r(),1.52)
    }
  }
})

const shred=graphic('pool:01 torn edge',161,115,(g,w,h)=>{
  const r=rng(1381)
  fill(g,'#baa582',0,0,w,h)
  for(let i=0;i<4;i++)line(g,'#767659',1,0,10+i*22,w,10+i*22)
  g.save();g.translate(101,57);g.rotate(-.256)
  g.strokeStyle='#764033';g.lineWidth=4;g.strokeRect(-56,-23,112,46)
  type(g,'FILED',0,0,26,'#754031',92,'bold monospace')
  g.restore();stain(g,w,h,.131)
  for(let i=0;i<w;i++){
    g.clearRect(i,.397*h+.391*i+r()*11,1,h)
    g.clearRect(i,0,1,14*r()**2)
  }
  for(let j=0;j<h;j++){
    g.clearRect(0,j,23*r()**2+.37*j,1)
    g.clearRect(w-31*r()**2-15*Math.sin(j*.116)**4,j,49,1)
  }
})

// The last two faint patches are 720 mm apart like the pair in 02.
// Pulp sticks to the first tread and at the far side of the threshold.
// They are remnants only. The intact paper and clue stay in 25 m.
function fragments(b:Kit,y:number){
  for(const [x,z,yaw,run]of [[-3.598,-11.684,.272,.789],[-.137,-13.023,.219,.749],[.816,-13.137,0,.353]]){
    b.group(x,0,z,yaw,k=>{
      for(const s of sides)k.print(-.024*s,.002,s*trolleyGauge/2,run,.159,scuff,up,trace)
    })
  }
  b.print(.442,.003,-13.161,.786,1.066,stainPrint,up,trace)
  b.print(10.66,y+.002,-16.882,.676,.306,stainPrint,up,trace)
  b.group(1.458,y/16,-13.972,.292,k=>k.print(0,.0014,0,.122,.085,shred,up))
  b.group(10.928,y,-16.986,-.859,k=>k.print(0,.0012,0,.136,.106,shred,up))
}

export function retiredBoard(b:Kit,y:number){
  closure(b,y)
  edgeRail(b,y)
  servicePanel(b)
  dryFoot(b,y)
  for(const z of [-16.231,-15.205]){
    for(let i=0;i<7;i++)b.box(-3.313+i*1.245,y+.001,z,.467,.002,.019,cap)
  }
  // Rounded sleeves and painted warning bands at the first and last post.
  for(const side of sides)for(const i of [0,15]){
    const x=1.23+(i+.5)*5.42/16,h=(i+1)*y/16,z=-13.14+side*1.152
    b.cyl(x,h+.162,z,.026,.091,old,11)
    b.cyl(x,h+.152,z,.027,.054,small({...api.red,color:0xac6742}),11)
    b.print(x+.073,h+.004,z-side*.15,.151,.251,stainPrint,up,trace)
  }
  for(const i of [0,1,4,9,12]){
    const x=1.23+(i+.53)*5.42/16,h=(i+1)*y/16
    b.print(x,h+.004,-13.14-.51+.078*i,.214,.601,stainPrint,up,trace)
  }
  fragments(b,y)
  notice(b,-5.619,1.719,-9.618,.896,.272,pi/2,'08','DIVING HALL')
}
