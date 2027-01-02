import {PlaneGeometry} from 'three'
import { graphic, type, fill, line, circle, border } from '../../../print'
import type { Kit, Surface } from '../../shared/kit'
import { api as a, pi, side, up, rng, round, paint, screw, small, tube, lock } from './shop'
import { files } from './storage'
import { stockForm, drape } from './paper'
import { glaze, tape, rub, touch } from './occupation/wear'
import { boxFile } from './occupation/stationery'

// Two drying fronts from the same leak. The wash is carried up the fabric
// backing of the painted wall, then rust collects around the steel plinths.
// Transparent outer ends let the marks stop at a repair or overlap a corner.
const tide=[0,1].map(index=>graphic('filing:tide'+index,244,66,(g,w,h)=>{
  const r=rng(7024+index*153)
  const edge=(x:number)=>h*(.39+.12*Math.sin(x*.063+index*2)+.09*Math.sin(.024*x)+.04*Math.cos(.19*x))
  for(let i=0;i<w;i++){
    const fade=Math.min(1,i/19,(w-i)/21)
    const y=edge(i)+(r()-.5)*5
    g.globalAlpha=fade*(.78+.22*r())
    const m=g.createLinearGradient(i,y,i,h)
    m.addColorStop(0,'#78634543');m.addColorStop(.06,'#63452d93')
    m.addColorStop(.13,'#7658353f');m.addColorStop(.47,'#6e674b3d')
    m.addColorStop(.78,'#4c432d71');m.addColorStop(1,'#412816b9')
    g.fillStyle=m;g.fillRect(i,y,1,h-y)
    if(r()>.55)fill(g,'#d1c59563',i,y-1,1,r()*1.3)
    if(r()>.3)fill(g,'#452a1877',i,h-10-r()*19,1,.5+r()*2.1)
  }
  for(let j=0;j<25;j++){
    const x=r()*(w-20)+10,y=h-(r()**2*35),dark=j%4
    const brown=g.createRadialGradient(x,y,.2,x,y,8)
    brown.addColorStop(0,dark?'#8c471cad':'#3b341cbc')
    brown.addColorStop(1,'#92561a00')
    g.fillStyle=brown;g.fillRect(x-8,y-8,16,16)
    for(let k=0;k<42;k++){
      const u=x+(r()-.5)*12,v=y+(r()-.5)*15
      circle(g,['#42392290','#603316a3','#a5824c91','#432a1789'][k%4],u,v,.21+r()**3*1.18)
    }
  }
}))
const chalk:Surface={...glaze,rough:.94}
const batches=[a.sage,paint('enamel',0x8b9489,.54),paint('enamel',0x9d9f8e,.45),
  paint('enamel',0x788575,.51),paint('enamel',0x8c9387,.51)]
function book(n:number){
  return graphic('filing:row'+n,107,39,(g,w,h)=>{
    const yellow=n===1||n===4
    fill(g,yellow?'#d1b87d':'#ddd8b9',0,0,w,h)
    border(g,'#454939',3,3,w-6,h-6,1)
    type(g,'ROW  '+String.fromCharCode(65+n),w/2,19.4,22,n===4?'#73361e':'#30392e',w-19,'bold monospace')
    const r=rng(n+87)
    for(let j=0;j<64;j++)fill(g,'#39281137',r()*w,h-r()**3*16,1+r(),r()*3)
  })
}
// Ink has bled into a submerged work order. Give each sheet a pair of
// raised corners. The heel of the page still rests on the vinyl at 1 mm.
const swollen=graphic('filing:soaked',125,145,(g,w,h)=>{
  const r=rng(453)
  const m=g.createLinearGradient(0,0,w,h)
  m.addColorStop(0,'#c2b897');m.addColorStop(.59,'#b3ac90');m.addColorStop(.82,'#94836d');m.addColorStop(1,'#81725b')
  g.fillStyle=m;g.fillRect(0,0,w,h)
  type(g,'PORT ALDER',w/2,15,14,'#424134',100,'bold serif')
  type(g,'WORK ORDER',w/2,28,10,'#484d3b',105,'bold monospace')
  for(let x of [9,28,83,112])line(g,'#4f564993',.98,x,35,x,h-11)
  for(let i=0;i<10;i++){
    const y=35+i*11
    line(g,'#454b428a',1,9,y,112,y)
    if(i===9||r()<.23)continue
    for(let k=0;k<15;k++)line(g,'#39475291',.8+r(),33+k*2.8,y+8,35+k*2.8,y+3+r()*5)
  }
  // A dirty torn hem settles below the water. Two punched holes on the
  // top edge remain clean, with toner smeared outward from the signed rows.
  for(let x=0;x<w;x++){
    const y=h-13+3*Math.cos(.123*x)+Math.sin(.54*x)+r()*3
    fill(g,'#53351d71',x,y,1,h-y)
    fill(g,'#e6cd9229',x,y-2,1,1+r())
  }
  for(let j=0;j<35;j++){
    const x=w*r(),y=h*r(),d=3+r()*19
    const wash=g.createRadialGradient(x,y,0,x,y,d)
    wash.addColorStop(0,j%4?'#c6af8232':'#41453d84');wash.addColorStop(1,'#80837500')
    g.fillStyle=wash;g.fillRect(x-d,y-d,d*2,d*2)
  }
  g.globalCompositeOperation='destination-out'
  for(const x of [24,101])circle(g,'#000',x,6,2)
  for(let x=0;x<w;x++)fill(g,'#000',x,h-r()**3*(1+x*.073),1,11)
  g.globalCompositeOperation='source-over'
})
function paper(b:Kit,x:number,z:number,yaw:number,index:number){
  const g=new PlaneGeometry(.216,.279,11,11),p=g.attributes.position,uv=g.attributes.uv
  for(let i=0;i<p.count;i++){
    const u=uv.getX(i),v=uv.getY(i),a=index%2?1-u:u
    const r=.0011+.0015*Math.sin(13*u+v*7+index)*Math.sin(pi*v)+.0024*Math.sin(23*v)*Math.sin(7*u)
    const curl=Math.pow(a,5)*(.006+.024*Math.pow(1-v,3))+.023*Math.pow(v,7)*Math.pow(1-a,2)
    p.setZ(i,Math.max(.0002,r)+curl*(index===1?.632:index===3?.807:1))
    p.setY(i,p.getY(i)+a**5*.0037*Math.sin(18*v))
    p.setX(i,p.getX(i)+.0022*Math.cos(17*v+index))
  }
  g.computeVertexNormals()
  b.group(x,.00084,z,yaw,k=>{
    k.mesh(g,0,0,0,{mat:'paper',color:index===2?0xb7b79f:0xf0e8d9,rough:.86,mark:swollen,shadow:false},up)
  })
}

// The index frame is clamped to the flush end skin facing the cross aisle.
function card(k:Kit,id:number){
  const edge=small(a.iron)
  k.box(0,1.543,.002,.36,.145,.004,round(a.rim,.003))
  k.print(0,1.543,.0047,.305,.11,book(id))
  for(const s of side){
    k.box(0,1.543+.063*s,.006,.331,.012,.005,edge)
    screw(k,.168*s,1.543,.004,.005)
  }
  if(!(id%2))k.print(.023,.891,.001,.257,.278,tape,[0,0,id*.026-.072],glaze)
  k.print(0,.226,.0016,.607,.235,tide[id%2],0,chalk)
  k.print((id%2?1:-1)*.125,.362,.0011,.327,.041,rub[id%2],[0,0,.053*id-.12],glaze)
  // Pair of pressed beads and the tie points for adjacent cabinets.
  for(const side of [-1,1]){
    k.box(side*.273,.997,.0025,.011,1.547,.005,small(batches[id]))
    for(const h of [.203,1.816])screw(k,.234*side,h,0,.0058,a.iron)
  }
}
function bank(b:Kit,x:number,z:number,s:number,id:number){
  // Keep the V7H filing footprint, 1.22 m drawer pitch, five drawers,
  // narrow covered plinth and the folded drawer hems from the office kit.
  files(b,x,z,3,1.88,pi/2,{w:1.22,d:.673,simple:true,soaked:true,paint:batches[id]})
  b.group(x,0,z,pi/2,k=>{
    const r=rng(819+id*12)
    k.group(1.8235*s,0,-.019,s*pi/2,n=>card(n,id))
    // The 14 mm flood covers the lower screws. Rust and fines settle in
    // the toe recess, leaving a tide mark and a short fan on the vinyl.
    k.box(0,.0465,-.019,3.606,.093,.61,small(paint('rust',0x5a4838)))
    for(let j=-1;j<=1;j++){
      const u=j*1.22
      const salt=tide[+(r()>.48)]
      k.print(u,.057,.2872,.984,.071,salt,0,chalk)
      const d=.226+r()*.18
      k.print(u,.0013,.288+d/2,.872+r()*.299,d,salt,[-pi/2,0,pi],chalk)
      k.print(u,.224,-.338,1.031,.225,tide[(j+id+1)%2],pi,chalk)
      lock(k,u+.476,1.833,.3375)
      for(let i=0;i<5;i++){
        const y=.116+(i+.5)*.34
        if(i>0&&i<4&&r()>.31)
          k.print(u+.012,y+.004,.3388,.316,.086,touch,0,glaze)
        if((i+j+id)%3===0)k.box(u,y+.067,.345,.158,.004,.004,small(a.steel))
      }
      // Scratches sit at the height of the drawer pull, on the projecting
      // edge of the adjacent return rather than across its paper card.
      if(r()>.31)k.print(u+(j%2?.374:-.312),.614+.091*r(),.3389,.211+.137*r(),.057,rub[(j+id+1)%2],[0,0,r()*.244-.122],glaze)
    }
  })
}

// The two-way rocker is shared with the copy room. Terminate the conduit
// at its wall plate. Leave the existing signed clearance and eye target.
function surfaceWire(b:Kit){
  b.group(-19,1.28,-6.88,-pi/2,k=>{
    const steel=small(paint('steel',0x818678,.52))
    k.print(0,-.024,.0012,.256,.262,touch,0,glaze)
    k.print(-.285,.103,.0012,.157,.214,tape,[0,0,-.076],glaze)
    const h=3.15-1.28-.024
    k.rod(.048,0,.016,.089,0,.016,.0156,steel,9)
    tube(k,[[.085,0,.016],[.193,0,.016],[.231,.012,.016],[.254,.038,.016],[.26,.071,.016],[.26,.154,.016]],.0106,steel,12,8)
    k.cyl(.26,(.154+h)/2,.016,.0106,h-.154,steel,8)
    for(const y of [.162,1.34,h-.021])k.cyl(.26,y,.016,.0143,.042,steel,9)
    for(const y of [.322,.987,1.637]){
      k.box(.26,y,.003,.073,.025,.006,steel)
      k.box(.26,y,.027,.025,.022,.004,steel)
      for(const s of side){
        k.box(.273+(s-1)*.013,y,.015,.004,.021,.023,steel)
        screw(k,.26+s*.027,y,.006,.0048,a.iron)
      }
    }
    k.print(.052,-.969,.0014,1.382,.373,tide[1],0,chalk)
  })
}
export function filing(b:Kit){
  let n=0
  for(let i=0;i<3;i++)for(const s of side){
    if(s<0&&i===2)continue
    bank(b,-28.18+3.19*i,-9.6+s*3.12,s,n++)
  }
  // Bundles already lifted clear of the floor by the records clerk.
  boxFile(b,-28.192,1.88,-12.044,pi/2+.017,0)
  boxFile(b,-28.19,1.88,-12.485,pi/2-.01,2)
  boxFile(b,-28.181,2.182,-12.099,pi/2-.047,2)
  boxFile(b,-21.768,1.88,-7.865,-.15,1)
  b.group(-21.8,0,-6.48,pi/2,k=>{
    k.print(-.448,1.291,.3386,.23,.309,tape,[0,0,.054],glaze)
    drape(k,[.83,1.512,.3395],.216,.279,stockForm(0),[0,0,-.034],.021,true)
    k.box(.837,1.639,.345,.092,.017,.009,small(a.iron))
  })
  // One return edge of each sheet comes up through the water. Keep the
  // whirl around the actual leak centre clear for the falling drop.
  paper(b,-24.391,-10.669,.381,0)
  paper(b,-24.026,-10.344,-.091,1)
  paper(b,-22.151,-8.56,2.816,2)
  paper(b,-20.938,-7.734,.364,3)
  paper(b,-28.994,-9.073,1.021,4)
  surfaceWire(b)
  // The outer west wall is 300 mm thick. Trim remains dry above the cove.
  for(const [i,z] of [-12.142,-10.091,-8.365,-5.629].entries()){
    const height=[.32,.627,.461,.215][i]
    b.print(-30.748,.124+height/2,z,[2.165,2.346,1.753,1.022][i],height,tide[i%2],pi/2,chalk)
  }
}
