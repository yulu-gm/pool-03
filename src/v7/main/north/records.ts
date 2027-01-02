import type { Kit } from '../../shared/kit'
import { graphic, line, type, stain, fill, border, circle } from '../../../print'
import { api as a, side, pi, up, label, rng, along, small, round, tube } from '../craft/shop'
import { seat, trestle } from '../craft/office'
import { files } from '../craft/storage'
import { pile, clipboard, pencil, penCup, stockForm, drape } from '../craft/paper'
import { stamp, trace } from '../craft/registry'
import { cart } from '../hotel/furnish'
import { mint } from './ceiling'
import { mailBank, dispatch } from './mail'
import { inTray, mailWall, pigeonholes } from './post'
import { guides, bank, impact } from './compactor'
import { rub, swivel, waterRing } from './wear'

const brown='#514131',ink='#31485b',red='#913a2f'
const letter=graphic('N-returned-letter',418,257,(g,w,h)=>{
  fill(g,'#dbceaa',0,0,w,h)
  type(g,'DEPARTMENT OF PARKS',23,26,15,brown,194,'bold serif','left')
  type(g,'CLAIMS OFFICE      16 JUL 98',23,44,12,brown,192,'monospace','left')
  border(g,'#966044',329,17,68,54,1.5)
  type(g,'32',362,38,24,'#884e39',45,'bold serif')
  type(g,'CENTS',364,59,11,'#794d34',52)
  g.save();g.translate(301,59);g.rotate(.17)
  g.beginPath();g.arc(0,0,35,0,pi*2);g.strokeStyle='#48423d';g.lineWidth=2;g.stroke()
  for(let i=0;i<4;i++)line(g,'#443731',1.7,28,-13+i*8,96,-13+i*8)
  type(g,'JUL 16',0,-8,13,'#38312b',57,'bold monospace')
  type(g,'1998',0,11,15,'#38312b',57,'monospace');g.restore()
  type(g,'Daniel Mercer',213,112,37,ink,279,'pen:gate')
  type(g,'041   /   Port Alder Baths',211,150,24,ink,309,'pen:dan')
  g.save();g.translate(142,211);g.rotate(-.132)
  border(g,red,-113,-21,226,42,2)
  type(g,'RETURN TO SENDER',0,0,22,red,213,'bold monospace')
  g.restore()
  const r=rng(2041)
  g.beginPath()
  g.moveTo(w,h-98);g.lineTo(w,h);g.lineTo(w-147,h)
  for(let i=0;i<32;i++){
    const t=i/31
    g.lineTo(w-147*(1-t),h-94*t-13*Math.sin(t*13)-9*r())
  }
  g.closePath()
  const tide=g.createLinearGradient(w-104,h-82,w-13,h-11)
  tide.addColorStop(0,'#8a67347d')
  tide.addColorStop(.13,'#ac885b60')
  tide.addColorStop(1,'#977451ac')
  g.fillStyle=tide;g.fill()
  g.strokeStyle='#68533399';g.lineWidth=2;g.stroke()
  // Ink blooms only at the soaked corner and along the repaired seam.
  g.save();g.clip()
  for(let i=0;i<36;i++){
    const x=w-84+46*r(),y=164+r()*24
    line(g,'#3647603d',.33+r(),x,y,x-4*r(),y+9*r())
  }
  g.restore()
  for(const y of [6,h-7])line(g,'#86724e66',1.1,4,y,w-4,y)
  for(let i=0;i<41;i++){
    const x=w-r()*109,y=h-7-r()*24
    line(g,'#dbcc9d66',r()+.57,x,y,x-4*r(),y+6*r())
  }
  for(let i=0;i<74;i++)circle(g,'#82714527',w-116*r(),h-r()*58,6+r()*21)
  stain(g,w,h,.204)
})
const spill=graphic('N-trolley-drips',117,137,(g,w,h)=>{
  const rand=rng(404)
  for(let i=0;i<9;i++){
    const x=w*(.172+rand()*.653),y=h*(.13+rand()*.72),r=1.5+rand()**4*15
    circle(g,'#726f5b',x,y,r)
    circle(g,'#85816e',x-.8,y-1,r*.78)
  }
})
export function drips(k:Kit,x:number,z:number,seed:number){
  const r=rng(seed)
  for(let i=0;i<4;i++){
    const s=.091+.137*r()
    const theta=r()*pi
    k.group(x+r()*.46-.23,.0016+i*.00032,z+r()*.211-.11,theta,g=>
      g.print(0,0,0,s,s*1.113,spill,up,{mat:'trace',color:0xb5b582,rough:.185}))
  }
}
function letterClip(g:Kit){
  // The spring and two closed ears sit on the hardwood back. The bent
  // nose clamps the top 5 mm of the envelope without obscuring the seal.
  g.box(0,.011,.067,.338,.022,.431,round(a.manila,.004))
  g.box(0,.029,.083,.302,.014,.357,round(a.walnut,.003))
  g.box(0,.039,.103,.277,.006,.275,a.paper)
  g.box(0,.0432,.109,.268,.0024,.1761,a.manila)
  drape(g,[0,.0446,.109],.269,.176,letter,up,.009,true)
  g.box(0,.038,-.064,.168,.004,.051,a.iron)
  g.cyl(0,.056,-.062,.006,.167,a.steel,13,along)
  for(const t of side){
    g.box(t*.077,.05,-.062,.008,.023,.021,a.steel)
    g.cyl(t*.083,.056,-.062,.0051,.008,a.nickel,9,along)
    g.cyl(t*.064,.041,-.079,.005,.002,a.nickel,8)
    for(let j=0;j<6;j++)g.cyl(t*(.034+j*.0048),.056,-.062,.0084,.0038,a.iron,9,along)
  }
  g.box(0,.055,-.019,.132,.004,.084,round(a.steel,.0018),[.139,0,0])
  for(const t of side)g.cyl(.052*t,.057,-.018,.003,.0025,a.iron,9)
  g.box(0,.0465,.023,.137,.005,.009,a.iron)
  tube(g,[[-.025,.06,-.061],[-.026,.074,-.093],[-.017,.079,-.106],
    [.017,.079,-.106],[.026,.074,-.093],[.025,.06,-.061]],.0021,small(a.nickel),19,6)
}

// Partial wet tyre transfers begin after the turn, fading before the next
// doorway. Use the two 41 mm tyres and the 484 mm track of the actual cart.
const tyre=graphic('N-wet-wheel',294,24,(g,w,h)=>{
  const r=rng(1773)
  for(let j=0;j<118;j++){
    const x=r()*w,y=h*.5+(r()-.5)*14
    line(g,r()>.3?'#4244394c':'#76746540',r()*2+.4,x,y,x+14*r(),y+1.4*r())
  }
  for(let j=0;j<13;j++)circle(g,'#5e614259',r()*w,r()*h,1.52*r())
})
function wetTrail(b:Kit){
  b.group(-2.15,0,-1.96,.46,k=>{
    // The near caster swivelled just as the cart stopped.
    swivel(k,.491,.242,.176,-.34)
    waterRing(k,.144,.0013,.432,.237,1)
    waterRing(k,.201,.0015,.573,.122,3)
  })
  for(const s of side)for(const i of [0,1,2]){
    if(i===1&&s<0)continue
    b.group(.041+1.238*i+.436*s,.0012,-.122+.242*s+.019*i,-.014,k=>{
      k.print(0,0,0,.683-.117*i,.041,tyre,up,{mat:'trace',color:0x858276,rough:.181})
    })
  }
  for(let i=0;i<8;i++){
    const x=-1.684+.983*i,z=-.091-1.107*Math.exp(-i)
    drips(b,x,z,51+i)
    if(i===1||i===4||i===6)continue
    b.group(x-.028,.00097,z+.042*Math.sin(7*i),.877*i,k=>{
      waterRing(k,0,0,0,.153+.033*Math.cos(i),i%3)
      waterRing(k,.095,.0003,.063,.072,i%2)
    })
  }
}

export function post(b:Kit){
  mailWall(b)
  for(const s of side){
    mailBank(b,s)
    for(const t of side){
      b.group(3.024*s,0,t*3.97,0,k=>{
        trestle(k,3.14,1.28,.76,a.ash)
        k.box(0,.983,0,3.08,.446,.056,{...mint,rough:.66,density:23})
        k.block(0,.98,0,3.08,.44,.07,'mail-divider')
        pigeonholes(k,s,t)
        for(const u of side){
          dispatch(k,s,t,u)
          seat(k,u*.78,.98,.077*Math.sin(s*7+t*13),u>0?a.moss:a.teal,false)
          const no=(s>0?2:0)+(u>0?1:0)
          k.print(.78*u,1.085,.029,.542,.135,label(['CLAIMS','ACCOUNTS','GUESTS','OFFICES'][no],'','#d9cfb6','#30443c',149,39))
          pile(k,.777*u,.76,.311,no,.021+no*.009)
        }
        penCup(k,.129,.76,.136)
        if(s===t)stamp(k,-.147,.76,.236,.081)
        else pencil(k,-.273,.76,.296,.592)
        trace(k,-.263,.76,.483,true)
      })
    }
    files(b,s*5.21,3.91,4,1.77,-s*pi/2,{simple:true,w:.925,d:.6})
  }
  cart(b,-2.15,-1.96,.46,false,false,true)
  b.group(-2.15,.875,-1.96,.46,k=>{
    inTray(k)
    k.group(.009,0,-.014,-.061,letterClip)
  })
  cart(b,-3.74,6.47,-.09)
  wetTrail(b)
}

// Carbon copies awaiting classification. A two-tier stamped tray lets
// loose receipts slide underneath without passing through a solid plinth.
function sorting(k:Kit,i:number){
  const trayX=i===3?.658:i===9?.479:.55
  k.group(trayX,.76,-.085,.012*Math.cos(i),q=>{
    for(const t of [0,.134]){
      q.box(0,t+.006,0,1.04,.012,.418,mint)
      q.box(0,t+.031,-.203,1.04,.038,.012,mint)
      for(const s of side)q.box(.514*s,t+.031,.006,.012,.038,.406,mint)
    }
    for(const s of side)for(const t of side)
      q.box(.468*s,.073,t*.157,.019,.122,.019,a.iron)
    for(const s of side){
      const n=(i+(s>0?1:0))%4
      const lower=n===2
      pile(q,.237*s,lower?.012:.146,.008,n,.019+.012*n)
    }
  })
  const x=-.512+.104*Math.sin(i*3.35)
  rub(k,x+.021,.7615,.184,.326,.143,true)
  clipboard(k,x,.76,.022,.216*Math.sin(.47*i),stockForm(i))
  if(i===3||i===9)penCup(k,-1.282,.76,-.234)
  if(i!==6)pencil(k,-.907,.76,.156,1.61+.38*Math.cos(i))
  if(i===9)trace(k,-1.219,.76,.133,true)
}
export function claim(b:Kit){
  let index=0
  impact(b)
  for(const s of side)for(const t of side){
    guides(b,s,t)
    for(let j=0;j<3;j++)b.group(s*(1.95+j*1.78),0,t*4.03,t>0?pi:0,k=>bank(k,index++))
    b.group(3.52*s,0,7.13*t,t>0?pi:0,k=>{
      trestle(k,3.81,.81,.76,a.ash)
      sorting(k,index)
    })
  }
  for(let i=0;i<14;i++)drips(b,-6.453+.959*i,-.095+.089*Math.sin(i*.74),942+i)
  // The mail trolley has turned here. Use the same axle spacing and
  // wheel offsets as the one on the adjacent side of the wet threshold.
  b.group(4.845,0,.362,-.285,k=>{
    for(const s of side)for(const t of side)swivel(k,.491*s,.242*t,.139,.721*s+t)
  })
}
export { training } from './seminar'
