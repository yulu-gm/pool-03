import * as T from 'three'
import {graphic,fill,line,circle,stain} from '../../../print'
import type {Kit} from '../../shared/kit'
import {dirt} from './stair-use'
import {spun,type Stair} from './stair-iron'
import {trim,ink,nickel,pi,sides,reveal,plate} from './finish'

function seed(k:number){
  return ()=>((k=Math.imul(1664525,k)+1013904223>>>0)/4294967296)
}

// Extruded abrasive inset. On heavily travelled stairs the two streams
// of feet polish the ribs before the grit at the closed returns wears off.
const inserts=Array.from({length:4},(_,i)=>graphic('flight:nose:'+i,520,27,(g,w,h)=>{
  const rand=seed(221057+i*13)
  fill(g,'#56534b',0,0,w,h)
  const abrasive=g.createLinearGradient(0,0,w,0)
  const pallor=.22+rand()*.2
  for(const [x,a] of [[0,0],[.16,.05],[.341,.81],[.507,.38],[.731,1],[.85,.36],[1,.07]]){
    abrasive.addColorStop(x,'rgba(167,159,137,'+(pallor*a)+')')
  }
  g.fillStyle=abrasive;g.fillRect(0,0,w,h)
  for(let j=0;j<1170;j++){
    const X=rand()*w,Y=rand()*h
    fill(g,rand()<.59?'#332f265c':'#efead335',X,Y,.72+.92*rand(),rand()+.3)
  }
  for(let j=0;j<5;j++){
    const y=2.65+j*5.01
    fill(g,'#292721',0,y,w,1.27)
    fill(g,'#e1cd9e70',0,y+1.27,w,.92)
    for(let k=0;k<8;k++){
      const X=(.15+rand()*.68)*w,L=2+rand()*43
      fill(g,'#9e97848a',X,y,L,2.55)
    }
  }
  for(let j=0;j<9;j++){
    const x=(.17+rand()*.63)*w,y=rand()*h
    line(g,'#322e2783',.61,x,y,x+2+rand()*8,y+3+rand()*6)
  }
  for(let j=0;j<=4;j++){
    const x=10+j*(w-20)/4,y=14.92
    circle(g,'#332c22',x,y,3.4);circle(g,'#b6b09f',x-.23,y-.25,2.5)
    const a=rand()*pi,dx=Math.sin(a)*1.91,dy=Math.cos(a)*1.91
    line(g,'#42392b',.87,x-dx,y-dy,x+dx,y+dy)
  }
  stain(g,w,h,.092)
}))
// Short grit streaks from a wet shoe starting to pivot. Leave the field
// of the tread alone and vary the load across successive turns.
const drag=graphic('stairs:drag',137,50,(g,w,h)=>{
  const rand=seed(89762)
  for(let j=0;j<23;j++){
    const x=rand()*67,y=4+rand()*22
    g.beginPath()
    g.moveTo(x,y)
    g.quadraticCurveTo(x+14,y+9,x+51*rand()+17,y+14*rand())
    g.strokeStyle=j%3?'#452d213b':'#211b134a'
    g.lineWidth=.31+rand()*1.26
    g.stroke()
  }
  for(let j=0;j<85;j++)circle(g,'#412e2095',rand()*w,rand()*h,rand()*.88)
})
const grime=trim('trace',0x6a5b47,.96)
const rub=trim('rubber',0xfaf9f4)
const rim={...nickel,bevel:.00134}
const cover=trim('steel',0x827f73,.43)
const width=.064
export function nosing(b:Kit,tag:Stair,edge:number,y:number,s:number,half:number,i:number){
  dirt(b,tag,edge,y,s,half,i)
  const span=2*half-.028
  // The front roll is flush with the walkable edge, with the abrasive
  // strip inset clear of the post fixings. The aluminium return sits
  // against the riser and stands 1 mm above the rubber at the rib.
  b.box(edge+s*.03775,y+.0016,0,.0645,.0032,span,cover)
  b.box(edge+s*.00275,y-.0099,0,.0055,.03,span,rim)
  const k=(tag.charCodeAt(0)*71+i*173+Math.round(43*Math.abs(y)))%inserts.length
  b.print(edge+s*.03775,y+.0041,0,span-.219,width-.002,inserts[k],[-pi/2,0,pi/2*s],rub)
  if(i===1&&(tag==='A'||tag==='C'&&k>1)){
    const side=(i===1?-1:1)*s
    b.print(edge+s*.17,y+.0014,(.14+k*.068)*side,.296+k*.034,.115,drag,[-pi/2,0,pi/2*side],grime)
  }
}

// Faint shutter marks across the cast underside. The plywood sheets
// stop at the cheek rebates. Embedded tie ends and small pockets sit
// beside the cold line, rather than running over the sloping skirting.
const forms=[0,1].map(i=>graphic('stairs:shutter:'+i,367,58,(g,w,h)=>{
  const rand=seed(8952+i*27)
  let a=0,b=h*.48
  for(let j=0;j<36;j++){
    const x=(j+1)*w/36,y=h*.488+.77*rand()
    line(g,'#40342b57',.53+rand()*.85,a,b,x,y)
    line(g,'#f0e5d23c',.89,a,b+1.25,x,y+1.25)
    a=x;b=y
  }
  for(let j=0;j<200;j++){
    const x=rand()*w,y=b+(rand()-.5)*(j<90?5:h)
    circle(g,j%3?'#5b49274f':'#e8e2cf3e',x,y,rand()**2*1.33+.2)
    if(j<22)line(g,'#715b3f29',rand()+.45,x,b,x+.38,b+rand()**2*24)
  }
  for(const x of [w*.178,w*.79]){
    const y=b+8+3*rand()
    circle(g,'#45382571',x,y,3.22)
    circle(g,'#c1b4978d',x+.31,y+.58,2.47)
    circle(g,'#47372d9b',x-.31,y+.38,1.14)
  }
}))

export const stairWall=ink('paint',0xaaa69a,.71)
// Exposed strings and sloping waist over the lower landings. The ends
// sit in the landing slabs. Only C and D have a visible underside.
export function strings(b:Kit,tag:Stair,length:number,rise:number,s:number,section:number){
  const r=Math.atan2(rise,length),c=Math.cos(r),d=Math.hypot(rise,length)
  // Locate a cap on the actual sloping plate. Translating it straight
  // up leaves its downhill end cantilevered past the exposed cheek.
  const offset=(h:number,thickness:number)=>{
    const a=thickness*.5*c
    return [length*.5-a*Math.sin(r),rise*.5+h+a*c]
  }
  const common=tag==='C'||tag==='D'
  if(common){
    b.box(length/2,rise/2-.175,0,d,.242*c,2*s-.034,{...ink('concrete',0xaba290,.73),scale:1.625},[0,0,r])
    // The bottom normal is (sin(r), -cos(r), 0). Work in the pitched
    // frame so no strip buries one end or floats under the other.
    const sin=Math.sin(r),below=.121*c+.0015
    for(let j=1;j*1.22<d-.26;j++){
      const t=j*1.22-d/2
      b.print(length/2+t*c+below*sin,rise/2-.175+t*sin-below*c,0,2*s-.168,.242,
        forms[j%2],[pi/2,r,Math.sign(r)*pi/2],grime)
    }
    for(const sign of sides){
      b.box(length/2,rise/2-.162,sign*(s-.037),d+.021,.302*c,.088,ink('concrete',0x867f73,.65),[0,0,r])
    }
  }
  if(tag==='C'){
    // Align the skim coat's sampling grid to the rail, carrying it past
    // the shadow of both mitres. Only the backlit elbow under the first
    // fitting needs to resolve the sharp return onto the level landing.
    const density=section===3?60:26
    const skim=new T.PlaneGeometry(d+1.04/c,1.218*c)
    skim.rotateY(pi)
    const {position:p,uv}=skim.attributes
    for(let i=0;i<p.count;i++){
      const y=p.getY(i),x=p.getX(i)+y*Math.tan(r)
      p.setX(i,x)
      // Use wall coordinates for edge wear. The chart ends inside the
      // same coat of paint, short of the two 1.72 m landings.
      uv.setXY(i,.5-(c*x-Math.sin(r)*y)/(length+4*s),.5+(c*y+Math.sin(r)*x)/(Math.abs(rise)+2.805))
    }
    skim.userData.lightFace=5
    skim.userData.flatReceiver=true
    b.mesh(skim,length*.5,rise*.5+.786,s-.0004,{...stairWall,density,shadow:false},[0,0,r])
  }
  // Painted skirting follows the nosing line, not the horizontal DATUM.
  // The folded return at the top of the incline closes the sawtooth void.
  for(const n of sides){
    const z=n*(s-.006)
    b.box(length*.5,rise*.5+.066,z,d-.064,.394*c,.013,ink('paint',0x787669,.54),[0,0,r])
    const [x,y]=offset(.066,.394)
    b.box(x,y,z,d-.064,.012,.022,rim,[0,0,r])
  }
}

// Wall-side lining supplies the correct illumination on the dark backs
// of the independent room headers. The structural opening and its front
// jamb plates remain in the destination layer.
const titles:Record<string,string>={
  west:'ADMINISTRATION',sun:'SWIMMING POOL',deck:'HIGH BOARD',wet:'ARCHIVES',
  pipe:'PLANT ROOM',gate:'OFFICES',back:'SERVICE CORRIDOR',pbx:'TELEPHONE EXCHANGE',
  stair:'OFFICES',south:'SOUTH STAIR',guest:'HOTEL'
}
export function closure(b:Kit,half:number,room:string){
  const top=room==='gate'?3.15:2.805
  const width=2*(half<1?half-.015:half-.001)
  const sill=half<1?.294:.179
  const face=ink('paint',0xb7b3a3,.67)
  const shoe=ink('enamel',0x898777,.46)
  b.box(.169+(sill-.169)/2,2.48,0,sill-.169,.16,width,shoe)
  b.box((sill+.151)/2,(2.56+top)*.5,0,sill-.151,top-2.56,width,face)
  b.box(sill+.004,2.439,0,.008,.056,width-.015,reveal)
  b.box(sill+.009,2.451,0,.005,.011,width-.026,nickel)
  b.group(sill,2.682,0,pi/2,k=>{
    plate(k,0,0,0,room==='pbx'?1.109:.838,.155,titles[room],'','',false,340)
    for(const s of sides)k.rod(s*(room==='pbx'?.536:.398),0,.019,s*(room==='pbx'?.536:.398),0,.022,.005,cover,6)
  })
  if(half>=1){
    for(const n of sides)b.box(.182,1.2,n*1.07,.033,2.4,.06,shoe)
  }
}

// A pressed acrylic cover with rounded lower arrises. The ribs, dust
// trapped along the gasket and the dark ends of the two lamps are inside
// the illuminated section, ahead of the DV camera's bloom.
// Interpolate the two tubes on the optical surface. The same two atlas
// entries modulate all 39 covers, including the single-tube fittings.
function lens(side:number){
  const p:number[]=[],c:number[]=[],uv:number[]=[],ix:number[]=[]
  // X across the fitting, Y above the bottom plane, transmitted light.
  const rim=[[-.087,.036,.021],[-.087,.018,.045],[-.079,.007,.102],
    [-.057,.002,.168],[-.04,.001,.938],[-.019,0,.126],[0,0,.06],
    [.019,0,.126],[.04,.001,.938],[.057,.002,.168],
    [.079,.007,.102],[.087,.018,.045],[.087,.036,.021]]
  const runs=[[-.5605,.047],[-.522,.302],[-.457,.96],[.459,.937],[.527,.283],[.5605,.059]]
  for(const [j,[z,t]] of runs.entries())for(const [i,[x,y,power]] of rim.entries()){
    p.push(x,y,z);uv.push(x/.174+.5,z/1.121+.5)
    const dead=side?Math.max(.036,Math.min(1,.183+side*x*22)):1
    const u=t*power*dead
    c.push(u,u*(.96+.04*t),u*(.83+.17*t))
    if(j&&i){
      const a=(j-1)*rim.length+i-1,b=a+rim.length
      ix.push(a,a+1,b,a+1,b+1,b)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(c,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(ix);g.computeVertexNormals()
  return g
}
const prism=[lens(-1),lens(0),lens(1)]
// Dirt and the stamped ribs modulate the light transmitted by the same
// cover. One physical sheet, no second surface or transparent draw.
const covers=Array.from({length:2},(_,index)=>graphic('stairs:lens:'+index,76,482,(g,w,h)=>{
  const rand=seed(498742+index*71)
  fill(g,'#ffffff',0,0,w,h)
  for(let y=2;y<h;y+=3.66)line(g,'#332c205c',.79,0,y,w,y)
  for(let x=5;x<w;x+=4.05)line(g,'#62574133',.61,x,0,x,h)
  for(const x of [2,35,40,73])line(g,'#463c2468',1.19,x,0,x,h)
  for(const y of [0,h]){
    const fade=g.createLinearGradient(0,y,0,y?y-51:51)
    fade.addColorStop(0,'#432f1c66');fade.addColorStop(.46,'#6245271c');fade.addColorStop(1,'#62452700')
    g.fillStyle=fade;g.fillRect(0,y?y-51:0,w,51)
  }
  for(let i=0;i<483;i++){
    const x=rand()*w,y=rand()**1.74*h
    circle(g,i%4?'#4934142d':'#3e2b1772',x,i%2?y:h-y,.85*rand()+.22)
  }
  for(let i=0;i<7;i++){
    const x=w*(.3+.34*rand()),y=h*rand()
    line(g,'#3726135c',1.08,x,y,x+.67*rand(),y+1.92)
    circle(g,'#37261348',x+.44,y+1.4,.92)
  }
}))
const coupling=spun([[.024,0,0,.55],[.023,.009,.38,.93],[.0089,.014,.96,.56]],8)
const anchorPlate=spun([[.0087,-.031,-.8,.45],[.037,-.022,-.93,.83],[.039,0,-.12,.39]],9)
// A bent spring clips the diffuser to the pan. Both open folds return
// into solid parts. Keep the shared strip instead of two solid blocks at
// each retainer. The four clips have no separate light charts.
function spring(){
  const shape=[[.102,.078],[.107,.071],[.107,.035],[.105,.026],
    [.097,.022],[.089,.026],[.09,.033]]
  const pos:number[]=[],shade:number[]=[],indices:number[]=[]
  for(const [i,[x,y]] of shape.entries()){
    for(const s of sides){
      pos.push(x,y,s*.016)
      const v=i===3||i===4?.984:i===1?.723:.539
      shade.push(v,v*.982,v*.956)
    }
    const a=i*2
    if(i)indices.push(a-2,a-1,a,a,a-1,a+1)
  }
  const clip=new T.BufferGeometry()
  clip.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  clip.setAttribute('color',new T.Float32BufferAttribute(shade,3))
  clip.setIndex(indices)
  clip.computeVertexNormals()
  return clip
}
const retainer=spring()
const hood=ink('enamel',0xb6b39f,.53)
const lock=trim('enamel',0x60604f,.58)
export function luminaire(b:Kit,x:number,y:number,z:number,color:number,anchor:number,angle:number,emit:number,side:number){
  const datum=y+.109
  b.box(x,y+.0725,z,.208,.073,1.19,hood)
  b.mesh(prism[1+side],x,y,z,{mat:'lamp',color,emit,density:0,shadow:false,circuit:9,mark:covers[side?1:0]})
  for(const d of sides){
    b.box(x,y+.026,z+.574*d,.192,.036,.027,lock)
    b.box(x,y+.024,z+.586*d,.168,.031,.011,nickel)
    b.box(x+.095*d,y+.041,z,.013,.02,1.128,lock)
    for(const t of sides)b.mesh(retainer,x,y,z+.386*t,nickel,d>0?0:pi)
    // Electrical conduit doubles as the suspension pendant. Face rings
    // sit perpendicular to the actual soffit, with a level ferrule below.
    const center=z+.425*d
    if(anchor>datum){
      b.mesh(coupling,x,datum,center,nickel)
      b.cyl(x,(anchor+datum)/2,center,.009,anchor-datum,reveal,7)
      b.mesh(anchorPlate,x,anchor,center,lock,[0,0,angle])
    }
  }
}
