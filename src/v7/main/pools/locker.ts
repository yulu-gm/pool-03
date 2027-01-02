import * as T from 'three'
import { graphic, stain, type } from '../../../print'
import type { Kit, Surface, XYZ } from '../../shared/kit'
import { seating, innerLatch, shelf, transfer } from './property'
import { lockerBack, wetDeck, wetWalls } from './wash04'
import { changingLights } from './lights04'
import { valve } from './sump'
import { door17 } from './data'
import { corrosion } from './wear'
import { nicks, screw, small } from '../craft/shop'
import { black, brass, dull, notice, paint, paintText, pi, pipe,
  sides, solid, steel } from './construction'

const casework:Surface={mat:'enamel',color:0xb9c1ae,rough:.341,density:6,bevel:.002}
const worn:Surface={...casework,color:0x728e87}
const gasket:Surface={...black,color:0x393f3b}
const brassRod:XYZ=[pi/2,0,0]
const openings=[.299,.363,.427,1.524,1.588,1.652]

// Only 17 has a visible back. Its pressed louvres cut all the way through
// the swinging door. A single chart on either face keeps the light gradient
// continuous across the two fields of slots.
function openPanel(b:Kit,face:Surface){
  const door=new T.Shape()
  door.moveTo(-.49,.1495).lineTo(.49,.1495).lineTo(.49,1.9485).lineTo(-.49,1.9485).closePath()
  for(const y of openings){
    const slot=new T.Path()
    slot.moveTo(-.271,y-.018).lineTo(-.271,y+.018).lineTo(.271,y+.018).lineTo(.271,y-.018).closePath()
    door.holes.push(slot)
  }
  const skin=new T.ExtrudeGeometry(door,{depth:.038,bevelThickness:.002,bevelSize:.002,bevelSegments:2})
  const colors:number[]=[],p=skin.attributes.position
  for(let j=0;j<p.count;j++){
    const inside=Math.abs(p.getX(j))<.276&&Math.abs(p.getZ(j)-.019)<.0191
    const a=inside?.271:1
    colors.push(a,a,a)
  }
  skin.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  b.mesh(skin,0,0,-.019,face)
  nicks(b,-.347,.924,.021,.104,114)
  corrosion(b,-.073,1.768,.0215,.042,.052,0,2)
  corrosion(b,.078,1.768,.0215,.043,.079,0,4)
  nicks(b,-.313,1.083,.021,.038,812)
  nicks(b,.376,.149,.021,.158,127)
}

// Each hood overhangs the opening, with the folded cheeks under its lip.
function vents(b:Kit,face:Surface,special:boolean){
  const metal=small(face)
  let fold:T.ExtrudeGeometry|undefined
  if(special){
    const cheek=new T.Shape()
    cheek.moveTo(-.021,.017).lineTo(-.049,.001).lineTo(-.049,-.003).lineTo(-.021,-.004).closePath()
    fold=new T.ExtrudeGeometry(cheek,{depth:.003,bevelEnabled:false})
  }
  for(const h of openings){
    if(!special)b.box(0,h,.022,.538,.032,.002,gasket)
    b.box(0,h+.01,.035,.558,.0028,.035,metal,[.54,0,0])
    b.box(0,h-.001,.049,.555,.005,.003,metal)
    if(fold){
      for(const s of sides)b.mesh(fold,.275*s-.0015,h,0,metal,pi/2)
      b.box(0,h+.02,-.023,.552,.006,.004,metal)
    }
  }
}

function panel(b:Kit,label:number){
  const special=label===17
  const face=special?{...casework,color:0xaa6943}:label===9||label===14?worn:{...casework,color:label%3===0?0x9ead9f:0xadbbad}
  if(special)openPanel(b,face)
  else b.box(0,1.049,0,.984,1.803,.042,face)
  b.block(0,1.049,0,door17.width,1.803,door17.depth,'locker-door-'+label)
  vents(b,face,special)
  for(const s of sides){
    b.box(.438*s,1.049,-.028,.046,1.766,.021,face)
    b.box(.474*s,1.049,.022,.012,1.78,.004,face)
  }
  b.box(-.386,1.056,.025,.131,.256,.012,dull)
  b.box(-.386,1.044,.032,.109,.181,.008,gasket)
  pipe(b,[[-.372,.973,.025],[-.372,.973,.071],[-.372,1.115,.071],[-.372,1.115,.025]],.011,steel,.018,7)
  b.cyl(-.387,1.159,.041,.022,.025,brass,12,brassRod)
  b.box(-.387,1.158,.054,.005,.023,.002,black)
  for(const h of [.946,1.165])for(const s of sides)screw(b,-.386+.052*s,h,.031,.0058)
  if(special){
    for(const y of [.355,1.121,1.722]){
      b.box(.468,y,.022,.053,.084,.008,small(dull))
      b.box(.488,y,.013,.016,.066,.019,small(dull))
      for(const s of sides)screw(b,.456,y+s*.024,.026,.0047)
      b.cyl(.495,y,0,.016,.069,small(steel),10)
    }
  }
  const number=graphic('pool:locker:'+label,93,60,(c,w,h)=>{
    c.fillStyle=special?'#f0d49d':'#dbd7ba';c.fillRect(0,0,w,h)
    c.fillStyle='#253434';c.font='bold 48px Arial';c.textAlign='center';c.fillText(String(label).padStart(2,'0'),w/2,47)
  })
  b.box(.003,1.824,.026,.175,.114,.018,brass)
  b.print(.003,1.824,.037,.157,.097,number)
  for(const q of sides)b.rod(.003+q*.079,1.824,.037,.003+q*.079,1.824,.039,.004,dull,6)
  if(special)innerLatch(b)
  if(label%4===0||special)corrosion(b,-.387,.932,.023,.087,.244-.004*label,0,label%5)
  if(label===8||label===14||special){
    nicks(b,-.062,.2959,.0506,.126,label)
    nicks(b,-.37,1.182,.032,.067,78+label)
  }
  if(label===14||label===11){
    b.mesh(new T.TorusGeometry(.037,.003,6,15),-.37,1.01,.074,brass)
    b.box(-.371,.931,.083,.059,.105,.012,{mat:'plastic',color:label===14?0xc79c50:0x4c7d7a},[.116,0,.174])
    b.cyl(-.373,.971,.088,.006,.015,brass,7,brassRod)
  }
}

const maker=graphic('pool:04 maker',214,97,(g,w,h)=>{
  g.fillStyle='#a78957';g.fillRect(0,0,w,h)
  g.strokeStyle='#4c402c';g.lineWidth=3;g.strokeRect(4,4,w-8,h-8)
  type(g,'MUNICIPAL   SUPPLY',w/2,27,20,'#433722',w-38,'bold serif')
  type(g,'STEEL  FITTINGS',w/2,51,17,'#433722',w-49)
  type(g,'LOT  04  /  1987',w/2,74,14,'#433722',w-44,'bold monospace')
  stain(g,w,h,.23)
})
function endCap(b:Kit,label:number){
  // The return flanges and removable end panel are only exposed at the
  // four ends of the two banks. The maker's plate faces the entrance.
  const s=label===7||label===13?1:-1
  b.group(s*.54,1.052,-.012,s*pi/2,k=>{
    k.box(0,0,.002,.845,1.797,.004,small({...casework,color:0x949e8f}))
    k.box(0,0,.005,.832,1.787,.005,casework)
    for(const edge of sides){
      k.box(.384*edge,0,.009,.015,1.732,.006,casework)
      for(const y of [-.826,.012,.826])screw(k,.383*edge,y,.012,.008)
    }
    if(label===18||label===7){
      k.box(0,-.611,.01,.221,.101,.006,small(brass))
      k.print(0,-.611,.014,.215,.097,maker)
      for(const a of sides)screw(k,a*.099,-.611,.014,.0051)
    }
    if(label===18||label===12)corrosion(k,-.383,-.834,.012,.098,.058,0,s+2)
  })
}

function locker(b:Kit,label:number){
  const special=label===17
  b.box(0,.062,0,1.045,.124,.852,dull)
  b.box(0,.023,0,1.048,.046,.861,gasket)
  // Full backs, folded sides and lintels are retained in the open bay.
  if(special){
    b.box(0,1.052,-.444,1.08,1.856,.032,casework)
    b.block(0,1.052,-.444,1.08,1.856,.032,'locker-back')
    for(const side of sides){
      solid(b,side*.521,1.052,.016,.038,1.856,.888,casework,'locker-side')
      b.box(side*.5,1.052,.45,.006,1.85,.019,black)
    }
    for(const h of [.135,1.027,1.379,1.969])b.box(0,h,.016,1.006,.023,.888,casework)
    // Block the actual shelves, including the upper one for interaction rays.
    // The locker is evidence storage, never a refuge or a valid save position.
    for(const h of [1.027,1.379])b.block(0,h,.016,1.006,.023,.888,'locker-shelf')
    for(const h of [1.027,1.379])b.box(0,h-.019,.451,1.002,.031,.015,dull)
    shelf(b)
    // Retaining rail in front of the folded towels. A crouching capsule
    // can slide below the two shelf edges without this lower cross-member.
    b.rod(-.5,.306,.443,.5,.306,.443,.016,steel,10)
    b.block(0,.306,.443,1,.032,.032,'locker-rail')
    for(const side of sides)b.rod(side*.462,.306,.443,side*.503,.306,.443,.025,dull,9)
    b.rod(-.50,1.819,-.115,.50,1.819,-.115,.014,steel)
    for(const s of sides){
      b.rod(s*.477,1.819,-.115,s*.501,1.819,-.115,.032,brass,10)
      b.box(s*.488,1.024,.013,.024,.048,.779,dull)
      b.box(s*.488,1.376,.013,.024,.048,.779,dull)
      for(const y of [1.026,1.377])b.rod(s*.448,y-.015,.42,s*.448,y-.015,.462,.007,brass,7)
    }
    // The hook still has a key tag but no key.
    pipe(b,[[-.198,1.812,-.089],[-.198,1.856,-.09],[-.198,1.856,-.146],[-.198,1.752,-.146]],.004,dull,.023,6)
    b.box(-.198,1.698,-.146,.076,.126,.008,{mat:'plastic',color:0xb38453})
    paintText(b,-.198,1.691,-.138,.055,.046,'17',0)
    corrosion(b,.376,1.021,.463,.159,.024,0,1)
    transfer(b)
  }else{
    solid(b,0,1.052,-.012,1.08,1.856,.896,casework,'locker-case')
    b.box(0,1.049,.444,1.015,1.831,.016,gasket)
  }
  lockerBack(b,label,casework)
  if([7,12,13,18].includes(label))endCap(b,label)
  for(const y of [.355,1.121,1.722]){
    b.cyl(.495,y,.479,.014,.117,steel,8)
    b.box(.506,y,.452,.045,.089,.034,dull)
  }
  // Number 17 alone was left ajar. The real hinge axis clears the adjacent
  // bank, the bench and the cassette through the whole sweep.
  if(special){
    const {pin,front,angle,arc}=door17
    b.motion({key:'locker17',pivot:[pin,0,front],turn:[0,arc,0]},f=>
      f.group(pin,0,front,angle,k=>k.group(-pin,0,0,0,p=>panel(p,label))))
  }
  else b.group(0,0,.479,0,f=>panel(f,label))
}

function services(b:Kit){
  wetWalls(b)
  // Conduit is surface-mounted on the concrete ribs. It enters the end of
  // each sealed fitting through a compression nut and branches from the
  // junctions above the high-level extract grilles.
  const tube=small({...dull,color:0x808982})
  for(let i=0;i<4;i++){
    const x=-3.773+i*4.925
    for(const [a,z] of [[5.853,6.425],[7.735,10.865],[12.175,15.305],[16.615,17.035]]){
      b.rod(x,3.966,a,x,3.966,z,.014,tube,8)
      for(const t of [a+.016,z-.016])b.rod(x,3.966,t-.018,x,3.966,t+.018,.023,small(dull),7)
      if(z-a<1)continue
      for(const t of [a+.788,z-.788])b.box(x,3.975,t,.047,.047,.027,small(paint))
    }
    b.box(x,3.939,17.053,.219,.117,.154,small(paint))
    b.box(x,3.939,16.971,.21,.106,.014,tube)
    if(i<3){
      b.rod(x,3.935,17.095,x+4.925,3.935,17.095,.017,tube,8)
      for(const u of [1.27,2.51,3.78])b.box(x+u,3.935,17.103,.033,.054,.059,small(paint))
    }else b.rod(x,3.935,17.095,14.43,3.935,17.095,.017,tube,8)
  }
}

export function changing(b:Kit){
  // Accent at j=4 on the south bank, matching rooms.js. Numbering the
  // opposite bank in reverse makes it read correctly in the mirrored wing.
  for(const side of sides)for(let i=0;i<6;i++){
    const number=side<0?12-i:13+i
    const x=number===17?door17.x:-2.2+1.18*i
    const z=number===17?door17.z:11.52+side*3.34
    b.group(x,0,z,side<0?0:pi,k=>locker(k,number))
  }
  seating(b)
  valve(b)
  services(b)
  paintText(b,8.896,2.129,5.864,1.942,1.431,'04',0)
  notice(b,14.417,1.632,13.428,.865,.289,-pi/2,'03','SWIMMING POOL')
  notice(b,-5.617,1.61,11.561,1.572,.421,pi/2,'RETURN KEYS','BEFORE LEAVING')
  changingLights(b)
  wetDeck(b)
  // Two high-level extract grilles draw air over the lockers.
  for(const x of [1.14,9.86]){
    b.box(x,3.504,17.101,1.382,.608,.058,paint)
    b.box(x,3.504,17.067,1.314,.546,.015,gasket)
    for(let j=0;j<8;j++)b.box(x,3.267+j*.066,17.039,1.304,.042,.054,dull,[.29,0,0])
  }
}
