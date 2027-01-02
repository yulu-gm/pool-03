import * as T from 'three'
import type { Kit, Surface, XYZ } from '../../shared/kit'
import { api as a, side, out, along, pi, tube, paint, turned, ring, screw, small } from '../craft/shop'
import { mint, pale, blue, graphite } from './ceiling'
import { oxide, waterRing } from './wear'

// Each partition has a cored riser panel. The sleeves extend 20 mm
// beyond each face. Close the plenum between pipes all the way down to
// the slab. An open 514 mm chase would reveal the next locked service bay.
const axis=-5.135,start=-12.055,step=24.11/6
const levels=[.65,1.06,1.47]
const holes=new T.Shape()
holes.moveTo(-.244,0);holes.lineTo(-.244,1.762);holes.lineTo(.27,1.762)
holes.lineTo(.27,0);holes.closePath()
for(const y of levels)holes.holes.push(new T.Path().absarc(0,y,.162,0,2*pi,false))
const panel=new T.ExtrudeGeometry(holes,{depth:.136,bevelEnabled:false,curveSegments:10})
const sleeve=paint('steel',0x464743)
export function chase(k:Kit,x:number,open:number){
  k.mesh(panel,x-.068,0,axis,open?{...pale,density:18}:pale,pi/2)
  if(open){
    // Separate the removable cover from the plaster with a turned edge.
    k.group(x+open*.068,0,axis,open*pi*.5,b=>{
      b.box(0,1.762,.005,.511,.029,.011,graphite)
      b.box(-open*.245,.877,.006,.028,1.747,.013,graphite)
      b.box(-open*.225,.957,.005,.014,1.576,.009,zinc)
      for(const y of [.286,.884,1.611])screw(b,-open*.244,y,.013,.006)
      for(const s of side)screw(b,.164*s,1.76,.011,.006)
    })
  }
  for(const y of levels){
    k.cyl(x,y,axis,.163,.174,graphite,24,along)
    for(const s of side){
      k.cyl(x+s*.087,y,axis,.169,.015,sleeve,24,along)
      k.cyl(x+s*.097,y,axis,.134,.009,a.ink,24,along)
    }
  }
}

// Hold all three runs off a single channel, with masonry anchors above
// and below. The paired lugs are cut short of the neighbouring insulation.
const zinc=paint('steel',0x8e9188,.46)
const red=paint('enamel',0x854534,.42)
function hanger(k:Kit,x:number,visible:boolean){
  k.box(x,1.06,axis-.208,.096,1.485,.066,graphite)
  if(visible)for(const t of side){
    const y=1.06+.67*t
    k.box(x,y,axis-.171,.093,.061,.009,zinc)
    k.cyl(x,y,axis-.162,.021,.018,a.iron,6,out)
    k.cyl(x,y,axis-.152,.011,.011,zinc,8,out)
  }
  for(const [i,y]of levels.entries()){
    k.box(x,y,axis-.151,.071,.061,.069,a.iron)
    k.cyl(x,y,axis,.13,.098,a.ink,24,along)
    k.cyl(x,y,axis,.137,.088,zinc,24,along)
    if(!visible)continue
    for(const t of side){
      k.cyl(x+.038*t,y,axis,.14,.008,graphite,24,along)
      k.box(x,y+t*.15,axis,.087,.057,.028,zinc)
      k.cyl(x,y+.159*t,axis+.014,.012,.024,a.iron,6,out)
      k.cyl(x,y+.159*t,axis+.032,.007,.014,a.steel,8,out)
    }
    // Close a narrow split in the lagging with two folded seams. The
    // identification band stops at a join, with no coplanar surfaces.
    const band={...(i===0?red:blue),axialStep:.22}
    k.cyl(x+.207,y,axis,.123,.085,band,24,along)
    k.cyl(x+.272,y,axis,.123,.014,band,24,along)
    if(i===0)oxide(k,x,y+.122,axis+.015,.044,.027,1)
  }
}

// A small drain cock taps the bottom main at the inspection bay. Its
// spindle, packing and union enter a boss on the curved wall. A clipped
// handwheel and the outlet stay well inside the service recess.
const brass=paint('brass',0x967339,.51)
const gun=paint('steel',0x62645b,.39)
const wheel=new T.TorusGeometry(.083,.0094,10,48)
const tint=[]
for(let i=0;i<wheel.attributes.position.count;i++){
  const v=wheel.attributes.position
  const t=Math.atan2(v.getY(i),v.getX(i))
  // Gloved hands polish the exposed front of the ring. The protected
  // inner ridge around the five spokes retains its dark enamel.
  const contact=Math.max(0,v.getZ(i)/.0094)*(.5+.5*Math.cos(5*t-.22))
  tint.push(.71+.29*contact,.63+.37*contact,.61+.39*contact)
}
wheel.setAttribute('color',new T.Float32BufferAttribute(tint,3))
function drawOff(k:Kit,x:number){
  const y=levels[0]
  k.block(x,y-.076,axis+.222,.221,.351,.241,'service-drain')
  k.group(x,y,axis,0,b=>{
    b.cyl(0,0,.116,.069,.035,gun,28,out)
    b.cyl(0,0,.136,.065,.005,a.iron,28,out)
    b.cyl(0,0,.139,.061,.004,brass,28,out)
    for(let i=0;i<4;i++){
      const t=pi*.25+i*pi*.5,x=.052*Math.cos(t),y=.052*Math.sin(t)
      b.cyl(x,y,.142,.008,.004,a.iron,12,out)
      b.cyl(x,y,.146,.006,.006,brass,6,out)
    }
    ring(b,[0,0,.144],.037,.0036,a.oxide,0,22)
    b.cyl(0,0,.167,.035,.068,brass,14,out)
    b.cyl(0,0,.164,.046,.027,a.iron,6,out)
    turned(b,[0,0,0],[[.035,.191],[.048,.194],[.052,.216],[.043,.234],
      [.031,.245],[.025,.26],[.024,.275]],brass,16,out)
    b.cyl(0,0,.264,.032,.024,a.iron,6,out)
    b.cyl(0,0,.29,.011,.03,brass,10,out)
    b.cyl(0,0,.307,.022,.029,red,10,out)
    b.cyl(0,0,.326,.011,.012,a.iron,6,out)
    b.mesh(wheel,0,0,.309,small(red))
    b.cyl(0,0,.32,.017,.004,a.steel,16,out)
    for(let j=0;j<5;j++){
      const t=j*2*pi/5+.37
      b.rod(0,0,.308,.083*Math.sin(t),.083*Math.cos(t),.309,.006,red,7)
    }
    b.cyl(0,-.092,.21,.023,.119,brass,13)
    b.cyl(0,-.121,.21,.032,.041,gun,6)
    for(let i=0;i<4;i++)b.cyl(0,-.149-i*.008,.21,.026,.004,brass,12)
    b.cyl(0,-.163,.21,.021,.031,gun,12)
    b.cyl(0,-.179,.21,.015,.002,a.ink,12)
  })
  waterRing(k,x,.0012,axis+.218,.312,2)
}

function returnBend(k:Kit,y:number,coat:Surface){
  // An actual 90° elbow fits inside the last partition. Its collar bears
  // on the north wall, leaving 83 mm between the bend and the D landing.
  const x=7.566,r=.19,path:XYZ[]=[]
  for(let i=0;i<=9;i++){
    const q=i*pi/18
    path.push([x+r*Math.sin(q),y,axis-r*(1-Math.cos(q))])
  }
  tube(k,path,.12,coat,11,24)
  k.cyl(x+r,y,axis-.211,.146,.067,gun,24,out)
  k.cyl(x+r,y,axis-.229,.17,.032,zinc,24,out)
  k.cyl(x-.026,y,axis,.153,.057,gun,24,along)
  for(const s of side)k.cyl(x-.026+.021*s,y,axis,.162,.017,zinc,24,along)
  for(let i=0;i<8;i++){
    const angle=i*pi/4
    k.cyl(x-.026,y+.143*Math.sin(angle),axis+.143*Math.cos(angle),.011,.087,gun,6,along)
  }
}

export function pipeRow(k:Kit){
  const end=7.885
  for(const [j,y]of levels.entries()){
    const coat=j===1?mint:pale
    k.block((start+end)/2,y,axis,end-start,.286,.286,'back-pipe')
    for(let i=0;i<5;i++){
      // Split at sleeves so a closed bay never chooses the open bay's
      // nearest luminaire. Only the two visible runs need axial sampling.
      const left=start+i*step,right=i===4?7.566:left+step,seen=i===2||i===4
      k.cyl((left+right)/2,y,axis,.12,right-left,seen?{...coat,axialStep:.228}:coat,seen?24:16,along)
    }
    returnBend(k,y,coat)
  }
  for(const [i,x]of [-10.823,-6.33,-2.768,1.801,5.661].entries())hanger(k,x,i===2||i===4)
  drawOff(k,-1.663)
}
