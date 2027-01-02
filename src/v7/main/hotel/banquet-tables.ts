import * as T from 'three'
import type { Kit, Surface, XYZ } from '../../shared/kit'
import { graphic, fill, type, line, stain, border, circle } from '../../../print'
import { api as a, pi, up, out, side, paint, skin, turned, small, rng } from '../craft/shop'
import { bronze, gold, dark, cherry, pearl, walnut } from './lamps'

// Service for six. The table, chair feet, and edge of the aisle are the
// V7H dimensions. Changes to crockery are local to each place setting.
const clothY=.829
const white=paint('fabric',0xdcd5bf,.9)
const piping=paint('fabric',0xb39a68,.75)
const trace:Surface={mat:'trace',color:0xffffff,rough:.94,density:0,shadow:false}
const silver=small({...a.nickel,rough:.219})
const weave=graphic('H:velvet-piped',128,106,(g,w,h)=>{
  fill(g,'#e3ded1',0,0,w,h)
  for(let j=-1;j<5;j++)for(let i=-1;i<4;i++){
    const x=i*37+(j%2)*18.5+6,y=j*28+6
    line(g,'#9d8b72',.8,x,y-14,x-18.5,y,x,y+14,x+18.5,y,x,y-14)
    line(g,'#f7e6c4',.7,x-16,y,x,y+12,x+16,y)
    for(const s of side){
      g.beginPath();g.moveTo(x,y-8);g.quadraticCurveTo(x+s*15,y+6,x,y+6)
      g.strokeStyle='#babc93';g.stroke()
      line(g,'#d6cc8d',1,x,y+7,x-s*3,y-1)
    }
    circle(g,'#8c8068',x,y,1.7)
  }
  stain(g,w,h,.08)
})
const upholstery:Surface={...paint('fabric',0x72877a,.81),mark:weave}
const seat=paint('fabric',0x697668,.79)
const chairs=[upholstery,{...upholstery,color:0x727e73},{...upholstery,color:0x738272}]

// Single bent tube, 29 mm OD, in the plane of the sloping back.
// Tight radii at the grip get extra rings, straight uprights need only two.
const hoop=(()=>{
  const path=[[-.181,.405],[-.181,.837],[-.177,.853],[-.168,.865],[-.153,.874],[-.107,.893],[-.052,.906]]
  path.push([0,.91],...path.slice().reverse().map(([x,y])=>[-x,y]))
  const g=new T.CylinderGeometry(1,1,1,7,path.length-1,true)
  const p=g.attributes.position,n=g.attributes.normal,c=[]
  const sin=Math.sin(.15),cos=Math.cos(.15)
  for(let j=0;j<path.length;j++){
    const [x,y]=path[j],[u,v]=path[Math.max(0,j-1)],[w,h]=path[Math.min(j+1,path.length-1)]
    const L=Math.hypot((h-v)/cos,w-u),sx=-(h-v)/(L*cos),sy=(w-u)/L
    for(let k=0;k<=7;k++){
      const t=2*pi*k/7,a=Math.sin(t),b=Math.cos(t),i=8*j+k
      const X=sx*a,Y=sy*a*cos-b*sin,Z=sy*a*sin+b*cos
      p.setXYZ(i,x+.0145*X,y+.0145*Y,1.511+(y-.405)*sin/cos+.0145*Z)
      n.setXYZ(i,X,Y,Z)
      const wear=(.873+.097*Math.sin(5*t+x*17))*(y>.87?1:.8)
      c.push(wear,wear,wear)
    }
  }
  g.setAttribute('color',new T.Float32BufferAttribute(c,3))
  return g
})()
const chairFeet=new T.CylinderGeometry(.0175,.0162,.029,7)
// The underside is flush with the carpet. Keep the upper cap and sides.
chairFeet.setIndex(Array.from(chairFeet.index!.array.slice(0,7*9)))
const shoe=new T.CylinderGeometry(.0148,.0148,1,7,1,true)
function leg(s:number,t:number){
  const g=shoe.clone(),p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const u=p.getY(i)+.5
    p.setXYZ(i,s*(.206-u*.024)+p.getX(i),.021+.391*u,1.31+t*(.192-.028*u)+p.getZ(i))
  }
  g.computeVertexNormals()
  return g
}
const legs=side.map(s=>side.map(t=>leg(s,t)))
function chair(b:Kit,i:number){
  b.block(0,.463,1.31,.516,.926,.527,'banquet-chair')
  b.box(0,.398,1.31,.423,.049,.418,dark)
  b.mesh(hoop,0,0,0,{...gold,density:14})
  for(const [j,s] of side.entries()){
    for(const [k,t] of side.entries()){
      b.mesh(legs[j][k],0,0,0,bronze)
      b.mesh(chairFeet,.206*s,.0145,1.31+t*.192,a.ink)
    }
    b.rod(.194*s,.24,1.136,.194*s,.24,1.486,.008,bronze,6)
    b.box(.151*s,.704,1.545,.069,.025,.008,small(bronze),[-.15,0,0])
    b.cyl(.137*s,.704,1.549,.0068,.003,small(gold),7,out)
  }
  const color=chairs[(i*7+Math.floor(i/3))%3]
  skin(b,[0,.417,1.31],[[.442,.418,.072,0],[.482,.45,.079,.014],[.484,.448,.079,.049],[.463,.427,.079,.069]],seat,up,3)
  skin(b,[0,.452,1.31],[[.487,.451,.081,0],[.488,.452,.081,.005]],piping,up,3,false)
  skin(b,[0,.683,1.495],[[.377,.242,.089,-.046],[.408,.28,.102,-.03],
    [.414,.282,.11,.018],[.401,.266,.107,.036],[.373,.238,.106,.042]],color,[-.15,0,0],4)
  skin(b,[0,.683,1.495],[[.418,.286,.108,.012],[.418,.286,.108,.019]],piping,[-.15,0,0],4,false)
}

// A cylindrical drop cut on the bias. The seat compresses the cloth skirt,
// whereas the fabric between seats can expand into a deeper scallop.
const hem=graphic('H:banquet-hem',234,128,(g,w,h)=>{
  fill(g,'#fff9f0',0,0,w,h)
  for(const [y,dy,c] of [[108,3,'#c5b38c'],[114,1,'#875442'],[119,1,'#875442'],[124,2,'#ac946c']] as const)
    fill(g,c,0,y,w,dy)
  g.setLineDash([2.5,1.8]);line(g,'#835f47',.7,0,h-2,w,h-2)
  stain(g,w,h,.043)
})
const fold=graphic('H:banquet-press',384,384,(g,w,h)=>{
  fill(g,'#fffdf8',0,0,w,h)
  for(let i=0;i<4;i++){
    const axis=w*(i+.5)*.25
    for(const s of [0,1]){
      for(let x=-4;x<4;x++) {
        const c=x<0?'#87664908':'#87664914'
        if(s)line(g,c,1,axis+x,0,axis+x+.5,h)
        else line(g,c,1,0,axis+x,w,axis+x-.5)
      }
    }
  }
  for(const r of [168,169,175,181,183]){
    g.strokeStyle=r===175?'#7b572e73':'#9c764e54'
    g.lineWidth=r===175?1.88:.76
    g.beginPath();g.arc(w*.5,h*.5,r,0,pi*2);g.stroke()
  }
  for(let i=0;i<48;i++){
    g.save();g.translate(w*.5,h*.5);g.rotate(i*pi/24)
    line(g,'#91693952',1,0,171,-5,175,0,179,5,175,0,171)
    g.restore()
  }
  const block=g.createRadialGradient(192,192,20,192,192,31)
  block.addColorStop(0,'#46321981');block.addColorStop(.34,'#3d27184f');block.addColorStop(1,'#54391f00')
  g.fillStyle=block;g.fillRect(155,155,74,74)
  stain(g,w,h,.085)
})
// The packer samples curves at the vertices. Narrower sampling intervals
// under the dinnerware stop a contact shadow stretching to the centre.
const serviceTop=(()=>{
  const rows=[[0,1],[.14,13],[.238,20],[.392,32],[.508,40],[.599,48],[.674,56],[.761,64],[.846,72],[.922,80],[1,90]]
  const xyz:number[]=[],uv:number[]=[],ix:number[]=[]
  let last=0,m=0
  for(const [r,n] of rows){
    const start=xyz.length/3
    for(let i=0;i<n;i++){
      const a=2*pi*i/n,x=r*Math.sin(a),z=r*Math.cos(a)
      xyz.push(x,0,z);uv.push(.5+.5*x,.5-.5*z)
    }
    // Join rings in angle order, reusing the single central vertex.
    if(m)for(let i=m===1?1:0,j=0;i<m||j<n;){
      const a=last+i%m,b=start+j%n
      if((j+1)*m<=(i+1)*n)ix.push(a,b,start+(++j)%n)
      else ix.push(a,b,last+(++i)%m)
    }
    last=start;m=n
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(ix);g.computeVertexNormals()
  g.userData.lightFace=2
  return g
})()
function tablecloth(b:Kit,index:number){
  const n=90,phase=index*.873,drop=new T.CylinderGeometry(1,1,1,n,5,true)
  const pos=drop.attributes.position,tint=[]
  for(let i=0;i<pos.count;i++){
    const j=i%(n+1),t=2*pi*j/n,k=(i-j)/(n+1)
    const free=(1-Math.cos(t*6))*.5
    const q=[0,.022,.27,.58,.942,1][k]
    const f=Math.sin(t*17+.63*Math.sin(t*3+phase)+.84*q+phase)+.5*Math.cos(t*9-q*.76+phase)
    const z=Math.sin(t*28+.775*phase-.36*q)
    const radius=1+(k?.015:0)+q*(.005+.047*free+.043*f+.023*z)
    const r=Math.min(radius,1.043+.104*free)
    const y=clothY-.461*q+q*(.021*f+.014*z+.016*Math.cos(t*2+phase))+.038*q*(1-free)
    pos.setXYZ(i,r*Math.sin(t),y,r*Math.cos(t))
    const shade=(1-.531*Math.sqrt(q))*(.938-.25*q+.166*f*q+.105*z*q)
    tint.push(shade,shade,shade)
  }
  drop.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  drop.userData.lightFace=2
  drop.computeVertexNormals()
  b.mesh(drop,0,0,0,{...white,mark:hem,density:10})
  b.mesh(serviceTop,0,clothY,0,{...white,mark:fold,density:24})
}

const card=graphic('H:place-188',306,174,(g,w,h)=>{
  fill(g,'#d5c29c',0,0,w,h)
  border(g,'#957554',5,6,w-10,h-11,.9)
  type(g,'188   GARDEN COURT',w/2,39,27,'#3d4435',w-20,'bold serif')
  line(g,'#806041',1.4,15,61,w-15,61)
  type(g,'Cross the bridge.',w/2,89,27,'#1a324a',w-33,'pen:dan')
  type(g,'Look for desk 05.',w/2,130,32,'#1a324a',w-26,'pen:dan')
  stain(g,w,h,.155)
})
const monogram=graphic('H:place-crest',192,102,(g,w,h)=>{
  fill(g,'#d5c29c',0,0,w,h)
  border(g,'#906737',4,4,w-8,h-8,1)
  type(g,'PORT   ALDER',w/2,23,12,'#774528',w-24,'bold serif')
  type(g,'188',w/2,60,51,'#263e37',w-17,'serif')
  stain(g,w,h,.08)
})
function placeCard(b:Kit){
  const a=.525,h=.129,w=.224
  for(const s of side){
    const face=s===1?card:monogram
    b.group(0,0,0,s>0?0:pi,k=>{
      const y=Math.cos(a)*h*.5,z=Math.sin(a)*h*.5
      k.box(0,y,z,w,h,.0016,paint('paper',0xcdb996),[-a,0,0])
      k.print(0,y+Math.sin(a)*.00124,z+Math.cos(a)*.00124,w-.003,h-.002,face,[-a,0,0])
    })
  }
}

const compression=graphic('H:crush',192,158,(g,w,h)=>{
  const v=g.createRadialGradient(w/2,h/2,35,w/2,h/2,60)
  v.addColorStop(0,'#21170ccb');v.addColorStop(.42,'#361c1165');v.addColorStop(.74,'#51341c3c');v.addColorStop(1,'#5c3b1f00')
  g.fillStyle=v;g.fillRect(0,0,w,h)
  for(const s of side){
    const x=w/2+s*65
    line(g,'#21170956',9,x,38,x,119);line(g,'#2513096c',4,x,38,x,119)
  }
})
const spill=graphic('H:claret',156,177,(g,w,h)=>{
  const r=rng(992)
  for(let i=0;i<150;i++){
    const a=r()*5.61
    circle(g,'#761e1f23',63+Math.cos(a)*39,82+Math.sin(a)*37,1+r()*3)
    if(i%6===1)circle(g,'#641c162e',98+r()*44,40+r()*88,r()*4)
  }
  for(let i=0;i<55;i++)circle(g,'#7c281418',91+(r()-.5)*37,112+r()*19,3+r()*14)
})
const cupBase=graphic('H:glass-foot',69,69,(g,w,h)=>{
  const v=g.createRadialGradient(35,35,0,35,35,34)
  v.addColorStop(0,'#412e1981');v.addColorStop(.26,'#6445202c');v.addColorStop(.66,'#71472b17')
  v.addColorStop(.7,'#8753216d');v.addColorStop(1,'#6e451200')
  g.fillStyle=v;g.fillRect(0,0,w,h)
  g.strokeStyle='#e5e0a6cb';g.lineWidth=2;g.beginPath();g.arc(36,35,21,.7,3.2);g.stroke()
})
const cups=paint('glass',0xbed0ca,.10)
const goblet=new T.LatheGeometry([[0,.0001],[.033,.0001],[.035,.0027],[.006,.006],[.004,.066],
  [.032,.084],[.041,.127],[.038,.159],[.035,.159],[.037,.121],[.03,.09],[0,.078]].map(([r,h])=>new T.Vector2(r,h)),12)
const rim=new T.CylinderGeometry(.038,.038,.0019,12,1,true)
function stem(b:Kit,tipped=false){
  // One glass has rolled onto the linen. The slope puts both the lip of
  // its foot and the widest part of the bowl on the top of the table.
  const y=tipped?.03487:0,angle=tipped?-pi/2+.04835:0,rotation:XYZ=[angle,0,0]
  if(!tipped)b.print(0,.00036,0,.094,.094,cupBase,up,trace)
  b.mesh(goblet,0,y,0,cups,rotation)
  b.mesh(rim,0,y+.1583*Math.cos(angle),.1583*Math.sin(angle),small({...a.nickel,rough:.153}),rotation)
}
const porcelain=paint('ceramic',0xe2dac6,.25)
const dish=(()=>{
  const outline=[[.07,.002],[.126,.022],[.126,.026],[.118,.025],[.114,.025],[.077,.011],[0,.011]]
  const form=new T.LatheGeometry(outline.map(([r,y])=>new T.Vector2(r,y)),22)
  const tones=[]
  for(let i=0;i<form.attributes.position.count;i++){
    const j=i%outline.length
    tones.push(...(j===3?[.12,.195,.164]:j===2?[.614,.38,.127]:j===5?[.84,.88,.9]:[1,1,1]))
  }
  form.setAttribute('color',new T.Float32BufferAttribute(tones,3))
  form.userData.lightFace=2
  return form
})()
const napkin=graphic('H:napkin-188',142,82,(g,w,h)=>{
  fill(g,'#ece4ce',0,0,w,h)
  for(const x of [7,12,w-8,w-13])fill(g,'#5a6b58',x,0,1,h)
  type(g,'PA',w/2,h/2,22,'#bd994c',64,'bold serif')
  stain(g,w,h,.081)
})
// Pressed profiles in millimetres. The taper at the butt and
// the rounded shoulders catch the pendant reflected along each handle.
function pressed(rows:number[][]){
  const pos:number[]=[],ix:number[]=[]
  for(const [z,y,L,R,t] of rows){
    const i=pos.length/3
    for(const [s,h] of [[.13,-.5],[.87,-.5],[1,0],[.79,.5],[.21,.5],[0,0]])
      pos.push((L+s*(R-L))*.001,(y+h*t)*.001,z*.001)
    if(i)for(let j=0;j<6;j++){
      const a=i+j,b=i+(j+1)%6
      ix.push(a-6,b-6,a,b-6,b,a)
    }
  }
  const k=pos.length/3-6
  for(let j=1;j<5;j++)ix.push(0,j+1,j,k,k+j,k+j+1)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setIndex(ix);g.computeVertexNormals()
  return g
}
const handle=pressed([[-26,3.6,-5,5,5],[-11,3,-5.7,5.7,5],[77,3.3,-8.8,8.8,6.1],
  [93,3.6,-9.1,9.1,6],[99,3.6,-4.6,4.6,4.6],[100,3.6,-2,2,3.6]])
const blade=pressed([[-110,4.1,-6,-3,1.6],[-105,4.5,-6,5,2],[-93,5,-6,11,2.3],
  [-39,4.7,-6,9,3.2],[-21,3.9,-5.5,5.5,4.7]])
const napery=(()=>{
  // Turn a hem back under the top layer and let the opposite fold relax.
  const contour=[[-56,3],[-51,.1],[49,.1],[53,3],[50,6],[-38,6],[-43,8],
    [50,7],[54,9],[51,13],[12,15],[-40,17],[-53,14],[-57,10]]
  const shape=new T.Shape(contour.map(([x,y])=>new T.Vector2(x*.001,y*.001)))
  const g=new T.ExtrudeGeometry(shape,{depth:.068,bevelEnabled:false})
  const p=g.attributes.position,uv=g.attributes.uv,c=[]
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const u=(x+.057)/.111,v=z/.068
    uv.setXY(i,u,1-v)
    p.setXYZ(i,x+.003*v,y*(.954+.076*v),z-.034+.002*Math.sin(x*64+y*20))
    const t=.525+.425*Math.min(1,y/.014)
    c.push(t,t,t)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(c,3))
  g.computeVertexNormals();g.userData.lightFace=2
  return g
})()
function silverware(b:Kit){
  b.print(0,.0004,0,.46,.382,compression,up,trace)
  // H+2 reflects local X. Fork on the guest's left, blade towards the plate.
  b.mesh(dish,0,-.0018,0,porcelain)
  for(const s of side){
    const x=s*.156
    b.mesh(handle,x,0,0,silver)
    if(s>0){
      b.box(x,.0044,-.035,.011,.005,.036,silver)
      b.box(x,.0058,-.054,.024,.0025,.017,silver)
      for(let i=0;i<4;i++)b.box(x-.009+.006*i,.007,-.077,.0033,.002,.041,silver,[-.071,0,0])
    }else b.mesh(blade,x,0,0,silver)
  }
}
function setting(b:Kit,index:number,j:number){
  const id=index*6+j,r=rng(32+id*7003)
  const set=(dx:number,dz:number)=>r()*(dz-dx)+dx
  const disturbed=id===9||id===24
  const angle=disturbed?.185:set(-.065,.065)
  b.group(set(-.024,.024),clothY,.764+set(-.019,.013),angle,q=>{
    silverware(q)
    if((id*5+1)%7>1&&!disturbed){
      q.mesh(napery,0,.0092,0,{...white,mark:napkin},set(-.212,.214))
    }
    if(id===9)q.group(.235,0,-.13,.31,k=>stem(k,true))
    else if(id%11!==5)q.group(-.187,0,-.158,0,stem)
    if(disturbed)q.print(.187,.0006,-.191,.213,.246,spill,up,trace)
  })
}
export function banquetTable(b:Kit,index:number){
  b.cyl(0,.03,0,.336,.06,a.iron,22)
  b.cyl(0,.393,0,.192,.686,walnut,17)
  b.cyl(0,.77,0,.976,.092,{...cherry,shadow:false},42)
  b.cyl(0,.82,0,.987,.012,{...white,shadow:false},44)
  tablecloth(b,index)
  for(let j=0;j<6;j++){
    b.block(0,.416,0,.546,.832,1.957,'banquet-table',pi*j/6)
    b.group(0,0,0,pi*j/3,q=>{chair(q,index*6+j);setting(q,index,j)})
  }
  const inward=index<4?1:-1
  if(index===1||index===5||index===0||index===4)
    b.group(.778*inward,clothY,.018,inward*pi*.5+(index%2?-.214:.089)*inward,placeCard)
  turned(b,[0,clothY,0],[[.107,0],[.126,.004],[.128,.012],[.126,.025],[.119,.03],[.1,.034],[.081,.049],[.043,.126],
    [.045,.207],[.066,.224],[.064,.24],[.035,.236],[.031,.116]],{...pearl,density:24},22)
  const top=.313+(index%4)*.019
  turned(b,[0,clothY,0],[[.027,.194],[.027,top],[.022,top+.002],[.016,top-.003],[.01,top-.01],[0,top-.011]],white,15)
  b.rod(0,clothY+top-.012,0,.005,clothY+top+.008,.002,.002,a.ink,6)
  b.cyl(0,clothY+.014,0,.1285,.004,small(bronze),22)
}
