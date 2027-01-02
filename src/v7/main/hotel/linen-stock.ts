import * as T from 'three'
import type { Kit } from '../../shared/kit'
import { graphic, fill, line, type, stain } from '../../../print'
import { api as a, pi, side, up, paint, round, small, label, rng, tube } from '../craft/shop'
import { trestle } from '../craft/office'
import { pencil } from '../craft/paper'
import { folded } from '../craft/linen-folds'
import { wear } from './linen-marks'

// Pressed keyholes along a 65 mm pitch. Empty slots show the dark return
// of the channel, with each shelf resting on two adjacent button studs.
const keyholes=graphic('linen-slots',14,408,(g,w)=>{
  for(let i=0;i<31;i++){
    const y=10+i*12.75
    const beam=i%9===1
    fill(g,'#a6aa9e',3,y-2,8,5)
    fill(g,'#282921',3,y-3,8,4)
    fill(g,'#1e211e',4,y-1,6,4)
    if(beam){
      fill(g,'#20221c',1,y-3,12,6)
      fill(g,'#747871',1,y-4,12,5)
      fill(g,'#b8b8aa',2,y-4,10,1)
    }
  }
})

export function linenRack(b:Kit,s:number,t:number,seed:number){
  const x=s*4.308,z=t*5.93
  b.block(x,1.04,z,4.716,2.08,1.158,'folded-linen')
  b.group(x,0,z,t>0?pi:0,k=>{
    for(const u of side)for(const v of side){
      const X=2.31*u,Z=.516*v
      k.box(X,1.04,Z,.069,2.08,.071,a.iron)
      k.box(X,.034,Z,.107,.068,.106,a.rim)
      k.print(X,1.04,Z+.0363*v,.029,2.08,keyholes,v<0?pi:0)
      // Break the long span at two clear gaps, outside the shelf pan.
      k.box(1.259*u,1.04,.558*v,.037,2.08,.034,a.iron)
      k.print(1.259*u,1.04,.576*v,.029,2.08,keyholes,v<0?pi:0)
    }
    for(const u of side){
      const theta=Math.atan2(1.755,1.051)
      k.box(u*1.7845,1.0865,-.553,Math.hypot(1.755,1.051),.036,.012,a.iron,[0,0,theta*u])
    }
    const rand=rng(seed)
    for(let j=0;j<4;j++){
      const y=.209+j*.585
      k.box(0,y,0,4.556,.079,1.082,round(a.sage,.0022))
      k.box(0,y-.032,.54,4.556,.012,.008,a.rim)
      if(j===3)break
      for(let i=0;i<5;i++){
        const h=.24+((j+(t>0?4-i:i))%3)*.057
        const dx=(rand()-.5)*.027,dz=(rand()-.5)*.073
        folded(k,(i-2)*.839+dx,y+.0395,dz,.736,h,.947,seed+5*j+i,'shelf')
      }
    }
    k.box(0,1.966,.544,.451,.077,.006,a.iron)
    k.print(0,1.966,.548,.422,.062,label(t>0?'BATH SHEETS':'FLAT SHEETS','','#555949','#dfcfaa',159,36))
    wear(k,(rand()-.5)*1.76,1.408,.542,.217)
  })
}

const countSlip=graphic('linen-count',149,184,(g,w,h)=>{
  const ink='#425459',pen='#344761'
  fill(g,'#eadfbe',0,0,w,h)
  type(g,'PORT  ALDER',w/2,20,13.6,ink,w-12,'bold serif')
  type(g,'HOUSE LINEN   /   DAILY COUNT',w/2,33,7.9,ink,w-12,'bold monospace')
  for(let i=0;i<8;i++)line(g,ink,i<2||i===7?1.1:.62,7,43+17*i,w-7,43+17*i)
  for(const x of [7,77,110,w-7])line(g,ink,.74,x,43,x,162)
  for(const [i,c] of ['ITEM','FLATS','FITTED','CASES','BATH','HAND','MATS'].entries()){
    type(g,c,37,51+17*i,9.3,ink,64,'bold monospace')
    if(i>0&&i<6){
      type(g,['','39','21','74','30','19'][i],94,50+17*i,12.5,pen,25,'pen:2')
      if(i<4)type(g,['','36','18','69'][i],126,50+17*i,12.4,pen,26,'pen:2')
    }
  }
  type(g,'IN',94,51,8,ink)
  type(g,'OUT',126,51,8,ink)
  type(g,'ATTENDANT',36,173,7,ink)
  line(g,ink,.74,67,177,w-7,177)
  stain(g,w,h,.071)
})

function counting(k:Kit){
  k.group(.081,.95,-.258,pi-.113,b=>{
    b.box(0,.003,0,.249,.006,.323,round(a.trim,.003))
    b.box(.001,.007,0,.222,.002,.288,a.paper)
    b.print(.001,.0086,0,.219,.285,countSlip,up)
    b.box(0,.013,-.146,.112,.009,.033,a.iron)
    b.box(0,.017,-.134,.122,.006,.014,round(a.steel,.002))
    b.box(0,.011,-.126,.117,.005,.006,a.rim)
    b.rod(-.061,.018,-.146,.061,.018,-.146,.0039,small(a.steel),10)
    tube(b,[[-.034,.017,-.146],[-.035,.026,-.15],[-.023,.031,-.157],
      [.023,.031,-.157],[.035,.026,-.15],[.034,.017,-.146]],.0018,small(a.steel),13,6)
  })
  pencil(k,-.114,.95,-.262,.253,paint('paint',0xb68a38))
}

// The attendant has opened one face cloth over the near edge. Follow the
// rounded table nosing before letting the two lower corners hang unevenly.
function opened(k:Kit){
  const points=[
    [.198,.955],[.113,.957],[-.038,.956],[-.231,.956],[-.411,.956],[-.569,.956],
    [-.611,.955],[-.617,.951],[-.62,.943],[-.621,.916],[-.628,.863],[-.638,.768]
  ]
  const cols=15,cloth=new T.PlaneGeometry(1,1,cols,points.length-1)
  const {position:p,uv}=cloth.attributes
  for(let i=0;i<p.count;i++){
    const u=uv.getX(i)*2-1,j=points.length-1-Math.floor(i/(cols+1))
    const [z,y]=points[j],t=Math.max(0,(j-6)/5)
    const roll=.0049*Math.sin(10.7*u+4*z)+.0013*Math.cos(23.12*u+7.55*z)
    const height=y+.0015+roll*(1-t)+t*(.027*u-.019*u*u+.007*Math.sin(u*5.5))
    const depth=z-t*(.022*u*u+roll*2)
    p.setXYZ(i,-.074+u*.213+z*.1+.008*Math.cos(3*z+u),
      j<7?Math.max(.9522,height):height,j<7?depth:Math.min(-.616,depth))
  }
  cloth.computeVertexNormals()
  const mark=graphic('linen-opened',99,154,(g,w,h)=>{
    fill(g,'#fffcf7',0,0,w,h)
    for(const y of [4,19,h-18,h-5])fill(g,'#baa994',0,y,w,1)
    for(const y of [10,h-13])fill(g,'#79998c',0,y,w,4)
    for(const x of [2,w-3])fill(g,'#cdc6b6',x,0,1,h)
    stain(g,w,h,.032)
  })
  const {normal:n}=cloth.attributes
  const pos=[...p.array],tex=[...uv.array]
  const ix=[...cloth.index!.array],count=p.count
  for(let i=0;i<count;i++){
    pos.push(p.getX(i)-.0022*n.getX(i),p.getY(i)-.0022*n.getY(i),p.getZ(i)-.0022*n.getZ(i))
    tex.push(uv.getX(i),uv.getY(i))
  }
  const edge=(a:number,b:number)=>ix.push(a,a+count,b,b,a+count,b+count)
  for(let i=ix.length-3;i>=0;i-=3)ix.push(count+ix[i+2],count+ix[i+1],count+ix[i])
  for(let i=0;i<cols;i++){
    edge(i+1,i)
    edge(count-i-2,count-i-1)
  }
  for(let i=0;i<count-cols-1;i+=cols+1){
    edge(i,i+cols+1)
    edge(i+cols*2+1,i+cols)
  }
  const face=new T.BufferGeometry()
  face.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  face.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  face.setIndex(ix)
  face.computeVertexNormals()
  k.mesh(face,0,0,0,{...paint('fabric',0xe6dfc7,.94),mark,density:20})
}

export function linenTable(b:Kit,i:number){
  b.group(4.42*i,0,3.29,0,q=>{
    trestle(q,3.392,1.227,.95,a.ash)
    const rand=rng(3848+329*i)
    for(const s of side){
      const z=(rand()-.5)*.126
      q.group(.977*s,0,z,(rand()-.5)*.087,k=>folded(k,0,.95,0,1.04,.287,.828,501+5*i+s,'table'))
      q.box(0,.908,s*.614,3.382,.009,.003,a.stone)
    }
    if(i===0)counting(q)
    if(i===-1)opened(q)
  })
}
