import * as T from 'three'
import type {Kit} from '../../shared/kit'
import {graphic,type,line,circle} from '../../../print'
import {api as a,side,pi,paint,small,round,out,screw,turned,ring,rng} from '../craft/shop'
import {iron,black} from './fittings'

const alloy=paint('enamel',0x404442,.37)
const grip=paint('rubber',0x262522,.6)
const matte=small(paint('rubber',0x191a1b,.68))
const anodized=small(paint('steel',0x575955,.36))
const ivory=small(paint('plastic',0xede4c7,.44))
const brass=small(paint('brass',0xa88545,.36))

// These markings are engraved on the ring, not on either glass surface.
// The centre is entirely transparent so the pupil can move in parallax.
const writing=graphic('00:zoom-rim',432,432,(g,w,h)=>{
  const r=rng(4621)
  g.translate(w/2,h/2)
  function arc(text:string,angle:number,gap:number){
    for(let i=0;i<text.length;i++){
      const phi=angle+(i-.5*(text.length-1))*gap
      g.save();g.rotate(phi)
      type(g,text[i],0,-174,17,'#efe6c9',15,'bold sans-serif')
      g.restore()
    }
  }
  arc('FIELD ZOOM',-.53,.079)
  arc('12×',.233,.082)
  arc('8 – 96 mm',.955,.078)
  arc('F 1.7',pi-.446,.081)
  arc('MACRO',pi+.529,.081)
  for(const s of side)circle(g,'#d7c8a0',s*173,0,3.3)
  for(let i=0;i<35;i++){
    const a=(r()-.5)*.99+3.17,radius=181+12*r(),x=radius*Math.cos(a),y=radius*Math.sin(a)
    line(g,i%3?'#757267':'#302f2c',r()*1.7+.26,x,y,x+r()*2,y+5*r())
  }
})

// Cool interference colour on the inner surface. Only radial absorption
// is printed here. The lamps move in the silvered pupil underneath.
const deposit=graphic('00:multicoat',186,186,(g,w,h)=>{
  const t=g.createRadialGradient(93,93,0,93,93,93)
  for(const [u,tint] of [[0,'#0b1c2ac9'],[.31,'#101d40bb'],[.41,'#1b313c9e'],
    [.46,'#1b4b7d93'],[.56,'#49347883'],[.66,'#3134617b'],[.79,'#3b767b82'],
    [.925,'#163e3299'],[.98,'#0f151ced'],[1,'#0c0f18ff']] as const)t.addColorStop(u,tint)
  g.fillStyle=t;g.fillRect(0,0,w,h)
})

// Rear iris and its overlapping blades. This is 76 mm behind the outer
// vertex, looking into a long, baffled well at all but the frontal angles.
const iris=graphic('00:diaphragm',172,172,(g,w,h)=>{
  g.translate(w/2,h/2)
  circle(g,'#1d2d35',0,0,86)
  for(let i=0;i<8;i++){
    g.rotate(pi/4)
    const a=g.createLinearGradient(39,-44,57,26)
    a.addColorStop(0,'#92c5e5');a.addColorStop(.57,'#405b72');a.addColorStop(1,'#36455a')
    g.fillStyle=a
    g.beginPath();g.moveTo(37,-15);g.lineTo(37,15);g.lineTo(65,48);g.lineTo(86,0)
    g.lineTo(71,-43);g.fill()
    line(g,'#ccb689',.6,37,-15,37,15,59,41)
  }
  circle(g,'#081315',0,0,36)
})
const scale=graphic('00:zoom-distance',896,62,(g,w,h)=>{
  const distances=['∞','50','30','20','15','10','8','7','6','5','4','3','2.5','2','1.5','1.2']
  for(let i=0;i<96;i++){
    const x=i*w/96
    line(g,'#e9daba',i%6?1.37:2.14,x,1,x,i%6?10:18)
    if(i%6===0){
      type(g,distances[i/6],x,31,19,'#e5d9bb',44,'bold monospace')
      const n=Number(distances[i/6])
      if(n)type(g,String(Math.round(n/.3048)),x,50,14,'#d39e56',36,'bold monospace')
    }
  }
})

function focus(k:Kit){
  // Thick rubber over a machined brass bearing. The scallops are in the
  // profile itself, so the silhouette and the glancing highlight agree.
  const n=144,sleeve=new T.CylinderGeometry(.17,.17,.084,n,1,true)
  const p=sleeve.attributes.position
  for(let j=0;j<p.count;j++){
    const size=j%(n+1)%3===0?.971:1
    p.setXYZ(j,p.getX(j)*size,p.getY(j),p.getZ(j)*size)
  }
  sleeve.computeVertexNormals()
  k.mesh(sleeve,0,0,.258,small(grip),out)
  for(const s of side){
    const lip=new T.RingGeometry(.146,.17,48)
    k.mesh(lip,0,0,.258+s*.042,matte,s<0?pi:0)
  }
  const band=new T.CylinderGeometry(.159,.159,.064,45,1,true)
  k.mesh(band,0,0,.181,{...matte,mark:scale,color:0xffffff},out)
  for(const d of [.148,.214])ring(k,[0,0,d],.159,.0027,anodized,0,34)
  k.box(-.162,.001,.139,.008,.014,.017,brass)
  k.box(-.167,.001,.139,.003,.003,.017,ivory)
}
function front(k:Kit){
  // A fixed alloy ferrule, a lip and a recessed retaining nut. Only the
  // opening in the middle is transparent. Steps fit around the convex glass.
  turned(k,[0,0,0],[
    [.169,.295],[.183,.301],[.188,.31],[.188,.319],[.185,.323],
    [.184,.335],[.192,.341],[.192,.38],[.188,.389],[.141,.389],
    [.137,.386],[.137,.357],[.131,.352],[.131,.339],[.125,.333],
    [.125,.32],[.121,.317],[.121,.291]
  ],alloy,40,out)
  // A folded half-round trim is sunk flush into the housing. The hidden
  // half of each profile would be completely inside the turned metal.
  for(const [z,r,t,face,s] of [
    [.322,.185,.0026,0,anodized],[.334,.185,.0023,0,brass],[.343,.191,.0024,0,matte],
    [.389,.178,.0012,1,matte],[.389,.143,.0017,1,matte],
    [.369,.137,.0024,2,anodized],[.351,.132,.0019,2,matte],[.338,.126,.0025,2,matte]
  ] as const){
    const rim:[number,number][]=face===0?[[r,z-t],[r+t,z],[r,z+t]]:
      face===1?[[r+t,z],[r,z+t],[r-t,z]]:[[r,z+t],[r-t,z],[r,z-t]]
    turned(k,[0,0,0],rim,s,40,out)
  }
  ring(k,[0,0,.386],.187,.0037,anodized,0,40)
  k.print(0,0,.38992,.395,.395,writing)
  for(const i of [5,7,9]){
    const angle=i*pi/6
    screw(k,.168*Math.cos(angle),.168*Math.sin(angle),.389,.0043,anodized)
  }
  // Outer glass and the smaller rear element use different curvatures.
  // Room probes supply the moving return; no reflection target is needed.
  // Two stepped shoulders seat the lens cell and close the back of
  // the baffle. Both retaining rings touch the steps at their inside radius.
  turned(k,[0,0,0],[[.121,.294],[.121,.29],[.112,.287],[.11,.286],
    [.105,.282],[.1,.28],[.1,.277]],matte,32,out)
  turned(k,[0,0,0],[[.055,.277],[.055,.282],[.053,.284],[.048,.284],
    [.045,.281],[.044,.279],[.044,.277]],matte,29,out)
  k.print(0,0,.278,.237,.237,iris)
  // The dark rear stop and two retaining rings polish at different
  // angles. A dedicated front chart avoids switching to the edge of
  // the lens well when a curved normal crosses 45 degrees.
  for(const [vertex,radius,edge,tint,rough,metal] of [
    [.297,.074,.046,0x14262f,.108,true],
    [.322,.197,.113,0x8066a2,.119,false],[.383,.173,.125,0x4b9d9b,.078,false]
  ] as const){
    const cap=new T.SphereGeometry(radius,36,7,0,2*pi,0,Math.asin(edge/radius))
    cap.userData.lightFace=2
    k.mesh(cap,0,0,vertex-radius,small(paint(metal?'steel':'glass',tint,rough)),out)
  }
  const coating=new T.SphereGeometry(.197,34,7,0,2*pi,0,Math.asin(.113/.197))
  const {position,uv}=coating.attributes
  for(let i=0;i<position.count;i++)
    uv.setXY(i,.5+position.getX(i)/.226,.5-position.getZ(i)/.226)
  coating.userData.lightFace=2
  k.mesh(coating,0,0,.1253,{mat:'trace',color:0xffffff,rough:.36,shadow:false,mark:deposit},out)
  for(const s of side){
    ring(k,[0,0,.284+.003*s],.105+s*.005,.0017,anodized,0,29)
    ring(k,[0,0,.284],.051+s*.002,.001,small(paint('enamel',s>0?0x2d655f:0x474259,.19)),0,29)
  }
}

export function objective(k:Kit){
  // Axis +X on 00, through the 2.4 m opening to the moon pool.
  k.group(.361,1.926,0,pi/2,b=>{
    b.box(0,0,.046,.396,.371,.105,round(alloy,.012))
    for(const s of side)for(const t of side)screw(b,s*.17,t*.157,.099,.007)
    b.cyl(0,0,.109,.18,.035,iron,27,out)
    b.cyl(0,0,.131,.165,.028,black,28,out)
    b.cyl(0,0,.205,.157,.129,matte,30,out)
    b.cyl(0,0,.273,.119,.008,matte,30,out)
    focus(b);front(b)
    // Folded aluminium sunshade with a hem, clamping tabs and a matte liner.
    b.box(0,.224,.185,.456,.021,.45,round(black,.005))
    b.box(0,.211,.181,.418,.005,.444,matte)
    b.box(0,.219,.412,.453,.027,.009,anodized)
    for(const t of side){
      b.box(t*.214,.151,.181,.015,.149,.419,alloy)
      b.box(t*.205,.149,.205,.004,.141,.376,matte)
      b.box(t*.206,.143,.052,.03,.14,.024,anodized)
      b.box(t*.219,.175,.066,.012,.075,.093,iron)
      b.group(t*.226,.17,.065,t*pi/2,c=>{
        for(const u of side)screw(c,.027*u,0,0,.006)
      })
    }
    b.block(0,.017,.198,.459,.438,.427,'camera:objective')
  })
}
