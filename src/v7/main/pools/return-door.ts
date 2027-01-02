import * as T from 'three'
import {graphic,border,fill,line,stain,type} from '../../../print'
import type {Kit,Surface} from '../../shared/kit'
import {along,out,rng,screw,small,turned} from '../craft/shop'
import {black,brass,dull,ink,pi,sides,steel} from './construction'
import {corrosion,tide} from './wear'
import {gap08 as g} from './return-light'

// A ceramic service leaf and rolled steel surround, in the old flood bay.
// Hand placement, Roman III, the two facility names and the witness band
// all retain their elevations relative to the inspection staff opposite.
const bronze:Surface={...brass,color:0xb39762,rough:.405,density:23,bevel:.0018}
const iron:Surface={...dull,color:0x81918a,density:9,bevel:.0022}
const key:Surface={...brass,color:0xd2ad6b,density:35,rough:.242}
const dullKey=small({...bronze,color:0x756444})
const inset=small({...black,color:0x1a211d})
const satin=small({...steel,color:0x949589,rough:.426})
const legend=graphic('pool:08 circuits',403,77,(c,w,h)=>{
  const r=rng(6809)
  fill(c,'#c8aa72',0,0,w,h)
  for(let i=0;i<158;i++){
    const y=r()*h
    line(c,'rgba(255,235,205,.13)',.32,r()*w,y,r()*w,y+r()*.45)
  }
  border(c,'#74623f',5,5,w-10,h-10,1.8)
  type(c,'PUMP DRAIN',w/2,24,29,'#343024',300,'bold Arial')
  type(c,'B1 VIDEO CIRCUIT',w/2,54,26,'#343024',340,'bold Arial')
  for(let i=0;i<90;i++){
    const x=r()*w,y=h-(r()**2)*h
    fill(c,'rgba(81,52,28,.31)',x,y,r()*2+.4,r()*1.5+.3)
  }
  stain(c,w,h,.16)
})
const numeral=graphic('pool:08 die',216,126,(c,w,h)=>{
  border(c,'#a8c1ad',7,7,w-14,h-14,1.8)
  for(const s of [-1,0,1]){
    const x=w/2+s*42
    fill(c,'#f1e7c8',x-8,30,16,h-60)
    for(const y of [24,h-31])fill(c,'#f1e7c8',x-15,y,30,7)
  }
})
function plaques(b:Kit){
  b.box(0,1.806,.139,.477,.284,.006,inset)
  b.box(0,1.806,.148,.482,.289,.014,{...ink,color:0x1f4348,bevel:.005,density:26})
  b.print(0,1.806,.1556,.48,.287,numeral,0,{...ink,color:0xffffff,density:22})
  for(const a of sides)for(const t of sides)screw(b,a*.211,1.806+t*.116,.1558,.0069,satin)
  b.box(-.054,1.557,.138,.67,.131,.006,inset)
  b.box(-.054,1.557,.145,.682,.139,.009,bronze)
  b.print(-.054,1.557,.1501,.669,.128,legend,0,{...bronze,mat:'enamel',color:0xffffff,density:23})
  for(const a of sides)screw(b,-.054+.306*a,1.557,.1502,.0073,bronze)
}

function hinge(b:Kit,y:number){
  const x=-.658
  // Alternating knuckles. The leaf and frame have separate leaves that
  // reach the same pin without ever continuing through the second plate.
  for(const side of sides){
    const z=side===1?.137:.149
    const mid=x+side*.044
    b.box(mid,y,z+.003,.064,.162,.006,bronze)
    b.box(x+side*.021,y,z+.010,.021,.151,.008,bronze)
    for(const yy of [-.058,0,.058])screw(b,mid+(yy?1:-1)*.013*side,y+yy,z+.006,.006,satin)
  }
  b.cyl(x,y,.169,.010,.183,dullKey,12)
  for(let j=-2;j<=2;j++){
    b.cyl(x,y+j*.032,.169,.017,.031,j%2?bronze:key,16)
    const t=j%2?-1:1
    b.box(x+t*.015,y+j*.032,.159,.012,.03,.02,bronze)
  }
  for(const s of sides)b.cyl(x,y+s*.085,.169,.018,.009,bronze,16)
}

function mortise(b:Kit){
  b.group(.417,1.035,.137,0,k=>{
    // Faceplate, escutcheon, ward and barrel. Feet of the turned collar
    // meet the actual plate instead of ending on the tiled background.
    k.box(0,.04,.0015,.116,.315,.003,inset)
    k.box(0,.04,.007,.113,.312,.008,{...bronze,bevel:.003})
    k.box(0,.04,.0113,.099,.293,.001,bronze)
    for(const s of sides)screw(k,0,.04+s*.132,.0119,.0063,dullKey)
    for(const s of sides)k.box(s*.044,.04,.0122,.0018,.279,.0011,dullKey)
    k.rod(0,.087,.0118,0,.087,.0158,.032,dullKey,23)
    k.rod(0,.087,.0158,0,.087,.02,.029,bronze,22)
    k.rod(0,.087,.02,0,.087,.0208,.0189,inset,17)
    k.rod(0,.087,.0208,0,.087,.022,.0175,key,20)
    k.box(-.002,.091,.0226,.005,.019,.0016,inset)
    k.box(.001,.082,.0226,.006,.009,.0016,inset)
    k.box(.003,.078,.0226,.007,.006,.0016,inset)
    turned(k,[0,0,0],[[.043,.0118],[.043,.017],[.042,.019],[.037,.022],[.036,.025],
      [.032,.027],[.029,.034],[.026,.035],[.022,.036],[.022,.046],[.019,.05],[.019,.071]],bronze,24,out)
    k.rod(0,0,.024,0,0,.028,.031,dullKey,24)
    k.rod(0,0,.034,0,0,.036,.025,inset,22)
    k.rod(0,0,.038,0,0,.042,.022,key,20)
    // Polished hand return. The squared stem and blind end cap catch
    // the daylight at different grazing angles when approached laterally.
    k.box(0,0,.079,.042,.043,.045,{...bronze,bevel:.006})
    const grip=[[.018,.019],[.021,.025],[.021,.036],[.017,.042],[.016,.055],
      [.018,.088],[.019,.134],[.018,.178],[.02,.197],[.021,.202],[.021,.213],[.019,.217]]
    const spindle=new T.LatheGeometry(grip.map(([r,l])=>new T.Vector2(r,l)),19)
    const p=spindle.attributes.position
    const rgb=new T.BufferAttribute(new Float32Array(3*p.count),3)
    for(let i=0;i<p.count;i++){
      // The thumb and palm polish the middle above and the far side.
      // The underside and both lathed recesses still retain dark patina.
      const a=p.getX(i)*49,b=p.getZ(i)*49,t=(p.getY(i)-.133)/.084
      const handling=Math.exp(-(t**4))*(.67+a*.25+b*.13)
      const recess=+([2,3,9].includes(i%grip.length))
      const v=.582+.422*handling-.139*recess+.046*Math.sin(8*a-7*b+i%grip.length)
      rgb.setXYZ(i,v,v+.036,v+.016)
    }
    spindle.setAttribute('color',rgb)
    k.mesh(spindle,0,0,.081,key,along)
    k.cyl(-.028,0,.081,.022,.003,dullKey,20,along)
    k.cyl(-.205,0,.081,.0217,.002,bronze,20,along)
    k.cyl(-.217,0,.081,.019,.004,bronze,19,along)
    k.cyl(-.22,0,.081,.0113,.003,dullKey,18,along)
  })
}

export function waterDoor(b:Kit,teal:Surface){
  b.group(g.x+20.9,0,g.z+37.08,-pi/2,f=>{
    f.block(0,1.233,-.036,1.536,2.466,.316,'waterdoor')
    // A deep, dark reveal continues into the existing recess. Neither
    // the backing nor the glowing strips stand proud of the tile.
    const h=g.top-g.foot,y=(g.top+g.foot)/2,w=2*g.edge
    f.box(0,1.234,-.031,1.534,2.468,.204,iron)
    f.box(0,g.head/2,.091,1.334,g.head,.04,{...inset,density:6})
    f.box(0,y,.118,w,h,.014,{...iron,density:9})
    f.box(0,y,.131,w-.016,h-.014,.012,{...teal,density:29,bevel:.002})
    for(const a of sides){
      f.box(a*.764,1.258,-.145,.046,2.516,.381,teal)
      f.box(a*(g.frame+.034),1.21,.11,.068,2.42,.078,iron)
      f.box(a*.722,1.19,.15,.01,2.374,.003,satin)
      f.box(a*.649,y,.132,.008,h,.014,dullKey)
      f.box(a*.617,1.359,.1386,.016,1.964,.0032,bronze)
      for(const h of [.333,1.347,2.211])screw(f,a*.709,h,.149,.0072,iron)
      for(const h of [.408,.99,1.786,2.316])screw(f,a*.617,h,.1403,.0039,satin)
    }
    f.box(0,2.487,-.146,1.576,.072,.387,teal)
    f.box(0,g.head+.029,.111,1.477,.058,.08,iron)
    f.box(0,.029+.066,.14,1.289,.132,.006,iron)
    for(const y of [.045,.137])for(const x of [-.62,-.22,.21,.62])screw(f,x,y,.143,.0052,satin)
    f.box(0,.033,.147,1.29,.008,.008,satin)
    tide(f,0,1.27,.138,w-.081,0,2)
    corrosion(f,.417,.952,.138,.135,.288,0,3)
    for(const y of [.32,1.06,1.93])hinge(f,y)
    mortise(f)
    plaques(f)
    f.motion({key:'waterdoor',show:true},m=>{
      const light:Surface={mat:'led',color:g.tint,emit:g.output,circuit:9}
      const z=g.reveal-.0015
      for(const a of sides)m.box(a*(g.edge+g.frame)/2,y,z,g.frame-g.edge,h,.003,light)
      m.box(0,(g.top+g.head)/2,z,2*g.frame,g.head-g.top,.003,light)
      m.box(0,(g.foot+.002)/2,z,2*g.frame,g.foot-.002,.003,light)
    })
  })
}
