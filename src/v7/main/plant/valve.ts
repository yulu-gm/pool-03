import * as T from 'three'
import type {Kit,Surface} from '../../shared/kit'
import {graphic,type,fill,circle,line,stain,border} from '../../../print'
import {api as a,paint,pi,rng,out,side,small,ring,skin} from '../craft/shop'
import {dust,scour} from './wear'

// The carrier, bands and painted identification all use the same 24 flats
// as the main. Local X follows the pipe and +Z faces the service aisle.
export const pipeSides=24
const step=2*pi/pipeSides
function sleeve(b:Kit,x:number,w:number,r:number,m:Surface,low=-12,high=12){
  const pos:number[]=[],uv:number[]=[],normals:number[]=[],ix:number[]=[]
  for(let i=low;i<=high;i++){
    const t=i*step,y=Math.sin(t),z=Math.cos(t)
    for(const s of side){
      pos.push(s*w*.5,y*r,z*r);uv.push(.5+.5*s,(i-low)/(high-low));normals.push(0,y,z)
    }
    const j=(i-low)*2
    if(j)ix.push(j-2,j-1,j,j-1,j+1,j)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(ix)
  b.mesh(g,x,0,0,{...m,shadow:false})
}
const id=['RETURN','FIRE','FEED']
const bands=(lineNo:number)=>graphic('B1:flow'+lineNo,216,74,(g,w,h)=>{
  const ink='#342f25',background=lineNo===1?'#f0d498':'#decb91'
  fill(g,background,0,0,w,h)
  border(g,ink,3,3,w-6,h-6,1.5)
  const dir=lineNo?-1:1
  type(g,id[lineNo],108+30*dir,30,34,ink,125)
  type(g,['B1   /   RW-1','B1   /   FP-2','B1   /   WS-2'][lineNo],108+30*dir,55,12,ink,128,'bold monospace')
  const q=108-dir*67
  line(g,ink,4,q+.18*dir*w*.5,35,q-.195*dir*w*.5,35)
  line(g,ink,4,q-.054*dir*w*.5,19,q-.195*dir*w*.5,35,q-.054*dir*w*.5,51)
  stain(g,w,h,.136);scour(g,w,h,rng(163+lineNo),119,.97)
})
// Four small fields replace the repeated rectangular rain marks. The
// upper edge starts on sound paint. Iron salts creep out from the weld,
// then run around the underside of a horizontal pipe, in the -Y direction.
const seams=Array.from({length:4},(_,k)=>graphic('B1:oxide:'+k,51,119,(g,w,h)=>{
  const r=rng(62346+k*831),wet=k>=2
  const seeds=Array.from({length:wet?16:8},()=>({
    x:1.7+Math.pow(r(),2.44)*(wet?35:27),y:9+r()*(h-36),
    size:.36+Math.pow(r(),1.66)*(wet?4.2:2.62)
  }))
  // An irregular dark edge, interrupted where the fitting was brushed.
  for(let y=5;y<h-6;y++){
    const chase=.64+.19*Math.sin(k+y*.07)+.28*Math.sin(y*.331+k*4)
    const layer=Math.min(1,(y-4)/19,(h-y-4)/22)*chase
    g.globalAlpha=Math.max(0,layer)*.81
    fill(g,'#472b1d',0,y,2+layer*6*r(),1.4)
    g.globalAlpha=.46*layer
    fill(g,'#a46131',1.66+r()*2,y,.6+r()*2,1.7)
  }
  for(const {x,y,size:s} of seeds){
    const length=Math.min(h-y-4,(wet?8:3)+(8+r()*14)*s)
    const dir=r()>.5?1:-1
    for(let j=0;j<length;j++){
      const flow=x+dir*(.27*Math.sin(.058*j)+j*.012)
      const a=(1-j/length)**.74
      g.globalAlpha=a*(.14+.21*r())
      fill(g,'#5a3926',flow-s*.68,y+j,.78+1.56*a*s,1.21)
      g.globalAlpha=a*(.26+.32*r())
      fill(g,'#371d13',flow+.83*s,y+j,.47+r()*.57,1.3)
    }
    for(let j=0;j<13*s;j++){
      const u=x+(r()-.5)*s*2.51,v=y+(r()-.5)*s*1.82
      g.globalAlpha=.41+.57*r()
      circle(g,['#391f17','#784225','#4b3225','#8b4b2b','#34231a'][j%5],u,v,.25+r()**2*.93)
      if(j%4===0){
        g.globalAlpha=.43
        fill(g,'#b69871',u-.58,v+.48,.87,.49)
      }
    }
  }
  scour(g,w,h,r,84,.64)
}))
const mineral=graphic('B1:chalky seam',63,163,(g,w,h)=>{
  const r=rng(94)
  for(let i=0;i<87;i++){
    const x=w*(.5+(r()-.5)*.86),y=h*r()
    g.globalAlpha=.1+r()*.51
    line(g,i%4?'#d7c9a1':'#675035',r()*2+.28,x,y,x+1.2*r(),y+r()**3*34)
  }
  scour(g,w,h,r,362,.61)
})
export function pipeID(b:Kit,x:number,y:number,z:number,yaw:number,lineNo:number){
  b.group(x,y,z,yaw,k=>{
    for(const s of side){
      sleeve(k,s*.191,.018,.2415,paint('paint',0xcbb57d,.65))
      sleeve(k,s*.192,.037,.2432,{...dust,mark:mineral},-6,5)
    }
    sleeve(k,0,.351,.2414,{...paint('paint',0xffffff,.62),mark:bands(lineNo)},-1,1)
  })
}
export function corrosion(b:Kit,x:number,y:number,z:number,sign:number,wet:boolean,bay:number){
  const r=rng(Math.round(5211*x+13893*y+7724*z))
  const width=(wet?.103:.066)+r()*.053
  const pattern=(wet?2:0)+(bay+(sign<0?1:0))%2
  b.group(x,y,z,sign===1?pi:0,k=>{
    // Different angular reaches and widths per joint, still on the very
    // same pipe facets, including both ends under the collar.
    sleeve(k,.096+width/2,width,.2415,{...dust,mark:seams[pattern]},-6+Math.floor(r()*2),1+Math.floor(r()*4))
    if(wet)sleeve(k,-.143,.094,.2413,{...dust,mark:mineral},-6,Math.floor(r()*3))
  })
}

// Alkyd paint around the rim. Wrap the wear onto the same torus that
// throws the shadow. Two burnished grip areas intersect its mould line.
const handRub=(seed:number)=>graphic('B1:wheel grip:'+seed,681,51,(g,w,h)=>{
  const r=rng(2917+seed)
  fill(g,'#c6412c',0,0,w,h)
  g.lineCap='round'
  for(let i=0;i<1821;i++){
    const x=r()*w,y=r()*h
    g.globalAlpha=.037+r()*.301
    line(g,i%2?'#772309':'#c68859',.37+1.23*r(),x,y,x+1+r()**5*23,y+.63*r())
  }
  for(const centre of [.077,.409,.657,.932]){
    for(let i=0;i<92;i++){
      const d=(r()-.5)*.117*w
      const x=w*centre+d,y=h*(.442+(r()-.5)*.745)
      const l=.491+r()**3*14,m=.382+r()**4*4.83
      g.globalAlpha=.54+.46*r()
      line(g,'#4e291e',m+.89,x-.75,y+.67,x+l,y+.42)
      line(g,i%4?'#a49377':'#eee6cb',m,x,y,x+l,y-.39)
      if(i%3===0)line(g,'#564738',m*.49,x,y+.14,x+l-.42,y-.17)
    }
  }
  g.globalAlpha=.6
  line(g,'#884121',.92,0,h*.5,w,h*.5)
})

// One turned rim. The red enamel is rubbed through to grey iron where a
// maintenance worker can actually grip it. No second coincident surface.
function handwheel(b:Kit,seed:number){
  const central=seed===583||seed===586
  const g=new T.TorusGeometry(.331,.022,central?12:7,central?78:46)
  if(central){
    b.mesh(g,0,0,.684,{...paint('enamel',0xbfbfbc,.312),density:15,mark:handRub(seed)})
    return
  }
  const pos=g.attributes.position
  const rgb=new T.BufferAttribute(new Float32Array(pos.count*3),3)
  const red=new T.Color(0x95311e),metal=new T.Color(0x98947f),painted=red.clone()
  const r=rng(seed)
  for(let i=0;i<pos.count;i++){
    const angle=Math.atan2(pos.getY(i),pos.getX(i))
    const reach=Math.pow(Math.abs(Math.cos(angle-.49)),11)
    const amount=T.MathUtils.smoothstep(reach*.51+r()*.57,.79,1.08)
    painted.copy(red).lerp(metal,amount).multiplyScalar(.81+.25*r())
    rgb.setXYZ(i,painted.r,painted.g,painted.b)
  }
  g.setAttribute('color',rgb)
  b.mesh(g,0,0,.684,{...paint('enamel',0xffffff,.437),density:5,shadow:false})
}
const brass=small(a.brass),iron=small(a.iron),tin=small(a.steel)
const tag=(i:number)=>graphic('B1:valve ID'+i,121,85,(g,w,h)=>{
  const r=rng(163717+i*157)
  fill(g,'#b8a064',0,0,w,h)
  const ink='#372c1d',num='V-'+String(31+i)
  type(g,i<3?'FIRE':'RETURN',w*.5,16,17,ink,w-8,'bold monospace')
  line(g,ink,1.5,9,27,112,27)
  // Individual punches on the same sheared blank. The revised serials
  // match the inspection tags on the supply and return banks.
  for(let j=0;j<4;j++){
    const x=28+j*21+r(),y=46+r()*2
    type(g,num[j],x,y+1.72,34,'#edd3a2',24,'bold monospace')
    type(g,num[j],x,y,34,ink,24,'bold monospace')
  }
  type(g,(i<3?'FP-2':'RW-1')+'   /   B1',w*.5,74,11,ink,w-8,'bold monospace')
  for(let j=0;j<66;j++){
    const x=r()*w,y=r()*h
    line(g,j%2?'#59361b43':'#f0c88e96',.39+r()*.91,x,y,x+1+r()**4*16,y-r())
  }
  stain(g,w,h,.212)
})
export function spindle(b:Kit,index:number){
  handwheel(b,582+index)
  // Gauge bezel, lens seal, shut-off cock and threaded adaptors. The
  // shut-off lets the 0–240 psi instrument be removed for calibration.
  const x=-.762,n=index===1||index===4?64:36
  ring(b,[x,.339,.488],.109,.007,tin,0,n)
  ring(b,[x,.339,.49],.102,.003,iron,0,n)
  b.cyl(x,0,.25,.054,.048,iron,12,out)
  b.cyl(x,0,.296,.046,.046,brass,6,out)
  b.cyl(x,0,.414,.052,.073,brass,8)
  b.cyl(x,.072,.416,.039,.041,iron,6)
  b.cyl(x,.133,.416,.045,.077,brass,12)
  b.cyl(x,.133,.464,.014,.047,iron,7,out)
  b.box(x+.032,.133,.493,.103,.018,.016,small(a.red),[0,0,.08])
  for(const y of [.049,.105,.164,.228])b.cyl(x,y,.416,.036,.009,tin,11)
  // A brass identifier hangs behind the wheel from the lower flange stud.
  for(const p of [-.007,.007])b.rod(.109+p,-.109,.363,.132+p,-.354,.396,.00175,tin,5)
  ring(b,[.132,-.357,.396],.012,.0023,iron,0,10)
  b.group(.132,-.358,.396,0,k=>{
    skin(k,[0,-.053,0],[[.114,.11,.022,0],[.114,.11,.022,.004]],brass,0,3)
    k.cyl(0,-.012,.005,.008,.0035,iron,9,out)
    k.cyl(0,-.012,.007,.005,.002,brass,9,out)
    k.print(0,-.062,.005,.097,.069,tag(index))
  })
  b.cyl(0,0,.629,.055,.008,tin,14,out)
  b.cyl(0,0,.75325,.0505,.0075,small(a.nickel),24,out)
}
