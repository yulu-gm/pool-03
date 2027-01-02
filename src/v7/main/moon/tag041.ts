import * as T from 'three'
import type {Kit,XYZ} from '../../shared/kit'
import {graphic,type,line,circle} from '../../../print'
import {api as a,pi,paint,small,screw,ring,tube,skin,rng,side} from '../craft/shop'
import {gilded,pin,aged} from './fittings'

const crimson=small(paint('fabric',0xa33223,.62))
const faded=small(paint('fabric',0xc54d3a,.54))
const wet=small(paint('fabric',0x83211c,.57))
const oxide=small(paint('rust',0x363323,.6))
const glaze=small(paint('glass',0x8aa9a4,.1))
const clamp=small(paint('steel',0x827b60,.58))
const yaw=pi-.083,tilt=-.184

// The hand-stamped face uses the same dies and registry as the returned
// brass tag in 05. The cut's polished edge catches light above the recess.
const badgeArt=graphic('00:badge-041',324,329,(g,w,h)=>{
  g.scale(w/235,h/239)
  function dies(dx:number,dy:number,tint:string){
    g.save();g.translate(dx,dy)
    type(g,'POOL   03',117.5,48,24,tint,203,'bold serif')
    line(g,tint,2,29,72,206,72)
    type(g,'041',117.5,132,99,tint,199,'bold serif')
    line(g,tint,2,29,186,206,186)
    type(g,'STAFF',117.5,207,18,tint,112,'bold serif')
    g.restore()
  }
  const r=rng(170041)
  // Oxide stays in the corners and in the two impressions. The broad
  // raised area has been rubbed by a thumb and still shows mill lines.
  for(let i=0;i<194;i++){
    const y=r()*239,x=r()*223
    const worn=Math.hypot((x-60)/91,(y-167)/54)<1
    const tint=worn?'#cca264':i%3?'#846039':'#73562e'
    line(g,tint,.15+r()*.4,x,y,x+3+r()*(worn?29:16),y+.2)
  }
  for(const [mx,my,d] of [[4,39,17],[9,82,14],[113,6,19],[219,226,21],[2,221,12]]){
    for(let i=0;i<91;i++){
      const x=mx+(r()-.5)*d*1.8,y=my+d*(r()*r()-.18)
      circle(g,i%8===0?'#658375':i%3?'#57482a':'#6d6748',x,y,.34+r()**3*1.43)
    }
  }
  dies(1.99,1.67,'#e1bf80');dies(-.98,-.66,'#25180d');dies(0,0,'#422b17')
  for(let i=0;i<154;i++){
    const x=r()>.45?r()*15:219+r()*16,y=r()*239
    line(g,i%4?'#887345':'#5b5440',.62+r()*1.62,x,y,x+1.13+r()*3,y+r()*4)
  }
})

// The weight hangs slightly canted against the swaged eye. A machined
// rollover leaves a real bevel visible in silhouette, even in clay mode.
function plate(k:Kit){
  const ct=Math.cos(tilt),st=Math.sin(tilt)
  const p=(x:number,y:number,z:number):XYZ=>[x,y*ct-z*st,y*st+z*ct]
  const face:XYZ=[tilt,0,0],out:XYZ=[pi/2+tilt,0,0]
  skin(k,[0,0,0],[[.16,.191,.012,-.01],[.166,.197,.014,-.007],
    [.166,.197,.014,.007],[.16,.191,.012,.01]],gilded,face,5)
  skin(k,[0,0,0],[[.153,.181,.008,.009],[.153,.181,.008,.0118],
    [.15,.178,.006,.0135]],a.brass,face,4,'last')
  k.print(...p(0,-.001,.0145),.143,.151,badgeArt,face)
  ring(k,p(0,.119,.005),.027,.004,gilded,face,26)
  k.box(...p(0,.104,.007),.017,.044,.009,gilded,face)
  k.cyl(...p(0,.093,.011),.008,.006,clamp,10,out)
  for(const [x,y] of [[-.073,.051],[-.069,.023]]){
    k.cyl(...p(x,y,.0142),.007,.0028,oxide,8,out)
    k.rod(...p(x-.006,y-.003,.016),...p(x+.002,y-.005,.016),.0018,pin,6)
    for(const s of side)k.rod(...p(x-.004*s,y+.005,.015),...p(x-.002*s,y+.008,.015),.0006,aged,5)
  }
  k.rod(...p(-.049,-.047,.0155),...p(.072,-.025,.0155),.0023,aged,7)
  k.rod(...p(-.05,-.05,.0162),...p(.071,-.028,.0162),.0008,pin,6)
  for(const [x,y,r] of [[-.05,.076,.0035],[.062,-.054,.0022],[.032,.077,.0029],
    [.043,.081,.0017],[.065,-.079,.0031],[-.061,-.086,.0034]]){
    k.ball(...p(x,y,.0138),r,glaze,8)
  }
}

// A single length of woven line. Give the twist a shallow change in
// section as well as the three shades of the braid. The top turns pass
// over the 84 mm rail; the smaller turn passes under the eye's top link.
function braid(k:Kit,p:XYZ[],n:number){
  const curve=new T.CatmullRomCurve3(p.slice(0,-1).map(q=>new T.Vector3(...q)),true)
  const g=new T.TubeGeometry(curve,n,.0116,12,true),{position,normal}=g.attributes
  const colour:number[]=[],length=curve.getLength()
  const r=rng(173129)
  for(let i=0;i<position.count;i++){
    const row=Math.floor(i/13),s=row*length/n,v=i%13
    const phase=v*pi*.5-s*(Math.round(length*138/(2*pi))*2*pi/length)
    const wave=Math.pow(.5+.5*Math.sin(phase),3)
    const wear=.78+.22*Math.sin(row*.12)
    const dye=(.91-.39*wave-.075*r())*wear
    const shape=.00049-.00125*wave
    position.setXYZ(i,position.getX(i)+shape*normal.getX(i),position.getY(i)+shape*normal.getY(i),
      position.getZ(i)+shape*normal.getZ(i))
    colour.push(dye,.57*dye,.44*dye)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colour,3))
  g.computeVertexNormals()
  k.mesh(g,0,0,0,small(paint('fabric',0xca432e,.56)))
}

function strand(s:number){
  const line:XYZ[]=[
    [7.56+.008*s,.632,13.875+s*.012],
    [7.56+.014*s,.691,13.882+s*.009],
    [7.56+.047*s,.849,13.917+s*.005],
    [7.56+.069*s,.963,13.939+s*.002]
  ]
  for(let j=0;j<=9;j++){
    const q=pi*j/9
    line.push([7.56+s*(.079+.006*Math.sin(q)),1.02+.05445*Math.sin(q),14-.05445*Math.cos(q)])
  }
  line.push([7.56+.062*s,.945,14.047],[7.56+.029*s,.901,14.028],[7.56,.892,14.021])
  return line
}
function tie(k:Kit){
  const bend:XYZ[]=[
    [7.555,.604,13.8635],[7.557,.591,13.870],[7.559,.587,13.881],
    [7.563,.592,13.894],[7.566,.604,13.900]
  ]
  braid(k,[...strand(-1).reverse(),...bend,...strand(1)],190)
  // A two-piece crimp gathers the ends and prevents the bight from
  // dropping onto the plate. The rivets pass through both shells.
  k.group(7.56,.644,13.877,pi-.09,b=>{
    for(const s of side)b.box(0,0,s*.029,.0565,.034,.008,clamp)
    for(const s of side)b.box(s*.02576,0,0,.005,.034,.05,clamp)
    for(const s of side)screw(b,.016*s,0,.033,.0048)
    for(let j=0;j<3;j++)b.box(0,.008*(j-1),.033,.013,.002,.003,pin)
  })
  // A frayed hitch has caught at the left turn. The bunched fibres end
  // at the wrapped strand rather than passing through the handrail.
  tube(k,[[7.476,.982,13.942],[7.469,.974,13.933],[7.479,.963,13.922],
    [7.501,.959,13.927],[7.508,.975,13.945],[7.495,.982,13.957],
    [7.474,.966,13.953],[7.471,.942,13.931],[7.493,.937,13.917],
    [7.501,.904,13.916],[7.509,.878,13.909]],.0075,wet,28,7)
  for(let j=0;j<8;j++)k.rod(7.509,.88,13.909,7.516-j*.002,.851+.009*Math.sin(3*j),13.901+j*.002,
    .0013,j%2?faded:crimson,5)
  for(const s of side){
    k.rod(7.56,.892,14.021,7.56+s*.016,.896,14.025,.013,wet,10)
    k.rod(7.56+s*.012,.893,14.024,7.56+s*.02,.895,14.026,.014,crimson,9)
    k.ball(7.56+s*.008,.88,14.024,.003,glaze,7)
  }
}

export function tiedBadge(b:Kit){
  // Pivot around the *centre* of the tube. Sliding the cord by translation
  // would force the part on the far side to pass through the solid guard.
  b.motion({key:'badge',pivot:[7.56,1.02,14],turn:[.89,0,0],hide:true},k=>{
    tie(k)
    k.group(7.56,.46,13.861,yaw,plate)
  })
  // Two strikes on the lower rail are visible once 041 is off the hook.
  for(const [x,h] of [[7.631,.484],[7.624,.46]]){
    const z=14-Math.sqrt(.026**2-(h-.48)**2)
    b.rod(x-.006,h,z,x+.006,h,z,.0017,aged,6)
    b.rod(x-.006,h,z-.001,x+.003,h,z-.001,.0007,pin,6)
  }
}
