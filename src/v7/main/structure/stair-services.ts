import * as T from 'three'
import {circle,fill,graphic,line} from '../../../print'
import type {Kit} from '../../shared/kit'
import {ink,trim,pi,sides,nickel,reveal,putty,bronze,recess} from './finish'

const housing=ink('enamel',0x828377,.47)
const conduit=ink('enamel',0x8c8d7e,.59)
const zinc=trim('steel',0x8a887b,.58)
const rust=trim('rust',0x976547,.66)
const residue=trim('trace',0x896542,.92)
const stains=graphic('stairs:drip',89,142,(g,w,h)=>{
  let s=15593
  const rand=()=>(s=Math.imul(s,1664525)+1013904223>>>0)/4294967296
  for(let i=0;i<57;i++){
    const x=(.29+rand()*.42)*w,y=rand()**1.87*(h-15)
    const tint=g.createLinearGradient(x,0,x,y+3)
    tint.addColorStop(0,'#9b6b392a');tint.addColorStop(1,'#9b764400')
    g.fillStyle=tint
    g.fillRect(x,0,rand()*5+.5,y+3)
    if(i%9===0)line(g,'#99753c32',.93,x,0,x-.64,y)
    for(let k=0;k<3;k++)circle(g,'#c7a2783c',x+rand()*8,y*rand(),.71*rand()+.24)
  }
})
const tape=graphic('stairs:service',126,36,(g,w,h)=>{
  fill(g,'#c5b993',0,0,w,h)
  fill(g,'#817056',0,0,w,2)
  g.fillStyle='#403e37'
  g.textBaseline='middle'
  g.font='bold 24px monospace'
  g.fillText('STAIR LT',7,19,w-14)
  for(let i=0;i<20;i++)line(g,'#ae997e6e',.8,i*6,35,i*6+5,33-i%6)
})

function intake(b:Kit){
  // Pressed steel faceplate and canted slats. The recess is dark behind
  // the slats, allowing individual blades to catch the grazing light.
  b.box(0,0,.006,.566,.253,.012,housing)
  b.box(0,0,.013,.521,.211,.004,recess)
  for(const side of sides){
    b.box(.255*side,0,.02,.014,.219,.024,putty)
    b.box(0,.109*side,.019,.522,.013,.019,putty)
    for(const t of sides)b.rod(.272*side,.109*t,.012,.272*side,.109*t,.016,.005,zinc,6)
  }
  for(let i=0;i<8;i++)b.box(0,(i-3.5)*.025,.024,.498,.007,.026,
    i===0?zinc:putty,[.61,0,0])
  b.print(.262,-.216,.0016,.129,.212,stains,0,residue)
}

// Surface wiring between the ceiling roses on the long corridors. The
// adjacent room's feed terminates inside the lining, clear of the lettering.
export function serviceRun(b:Kit,id:string,length:number,bays:number,height:number,half:number,first:boolean,last:boolean){
  if(bays<2)return
  const step=length/bays,start=first?(half<1?.288:.176):step/2
  const end=last?length-(half<1?.288:.176):length-step/2
  const y=height-.017,z=.425
  b.rod(start,y,z,end,y,z,.012,conduit,8)
  for(let i=0;i<=bays;i++){
    const x0=Math.max(start,(i-.5)*step),x1=Math.min(end,(i+.5)*step)
    if(x1-x0<.32)continue
    const n=Math.ceil((x1-x0)/1.44)
    for(let j=0;j<n;j++){
      const x=x0+(x1-x0)*(j+.5)/n
      b.box(x,height-.004,z,.027,.008,.085,zinc)
      b.box(x,height-.018,z,.02,.029,.032,bronze)
    }
    if((i===0&&first)||(i===bays&&last)){
      const edge=i===0?start:end,s=i===0?1:-1
      b.rod(edge,y,z,edge+s*.042,y,z,.016,zinc,8)
    }
  }
  if((id==='A'&&first)||id==='B'||id==='D'){
    const side=id==='B'?-1:1
    b.group(step*.906,height-.63,side*half,side<0?0:pi,intake)
  }
}

const bend=new T.TorusGeometry(.092,.011,7,5,pi/2)
// A flush wall clip leaves the 37 mm fitting gap behind the handrail.
// At the landing the cable sweeps back into the live lamp suspension.
export function serviceDrop(b:Kit,floor:number,top:number){
  const y=top-.109,z=11.773,x=36
  b.cyl(x,(floor+y)/2,z,.011,y-floor,conduit,8)
  b.mesh(bend,x,y,z-.092,conduit,-pi/2)
  b.rod(x,top-.017,z-.092,x,top-.017,11.369,.011,conduit,8)
  for(const h of [.154,1.221,1.825,2.919,4.056,5.329]){
    const Y=floor+h
    b.box(x,Y,z+.013,.074,.022,.008,zinc)
    b.box(x,Y,z,.03,.021,.029,zinc)
  }
  for(const h of [.569,3.541]){
    b.cyl(x,floor+h,z,.014,.061,nickel,8)
    b.cyl(x,floor+h+.03,z,.0146,.007,rust,8)
  }
  b.group(x,floor+1.527,11.79,pi,k=>{
    k.box(0,0,.038,.163,.191,.076,housing)
    k.box(0,0,.078,.166,.193,.008,reveal)
    k.box(0,0,.085,.171,.199,.012,putty)
    k.print(.005,.024,.092,.115,.033,tape,[0,0,-.043])
    for(const side of sides){
      k.cyl(0,side*.101,.017,.016,.022,zinc,7)
      for(const t of sides)k.rod(.071*side,.084*t,.09,.071*side,.084*t,.094,.005,bronze,6)
    }
    k.print(.062,-.212,.0015,.096,.251,stains,0,residue)
  })
}

// A compressed joint under the two suspended returns. Stop at each
// crossbeam rather than drawing a bright open line between the slab
// bevel and the tower wall. Leave the bottom deck over J untouched.
export function sealLanding(b:Kit,y:number,z:number){
  const bead={...trim('rubber',0x5d5649,.931),bevel:0}
  for(const s of sides)b.box(36+s*1.9035,y-.0065,z,.013,.013,1.442,bead)
  const back=z>8?1:-1
  b.box(36,y-.0065,z+back*.8535,3.82,.013,.013,bead)
}

// Short cast-in brackets transfer the landing reactions into the tower
// wall. The full-height shaft stays clear of the banister on the return.
export function bracket(b:Kit,x:number,top:number,z:number,side:number){
  b.group(x,top,z,side>0?0:pi,k=>{
    k.box(.013,-.134,0,.026,.268,.238,housing)
    k.box(.138,-.011,0,.224,.022,.204,zinc)
    k.box(.117,-.112,0,.276,.023,.055,bronze,[0,0,pi/4])
    // A top pair of anchors restrains the overturning moment. Allow a
    // clear socket width either side of the diagonal and a washer seat.
    for(const s of sides)for(const h of [-.067,-.201]){
      k.rod(.026,h,s*.079,.029,h,s*.079,.016,bronze,8)
      k.rod(.029,h,s*.079,.041,h,s*.079,.011,nickel,6)
    }
    if(side<0)k.print(.00144,-.362,.081,.117,.229,stains,pi/2,residue)
  })
}
