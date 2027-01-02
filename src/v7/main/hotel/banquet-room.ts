import * as T from 'three'
import type {Kit} from '../../shared/kit'
import {graphic, fill, line, circle, stain} from '../../../print'
import {api as a, side, pi, up, out, small, paint, screw, rng, ring, label} from '../craft/shop'
import {bronze,gold,walnut,cherry,dark,brocade,sconce} from './lamps'

const darkOak=paint('wood',0x524035,.37)
const olive=paint('enamel',0x706650,.46)
const bronzeCap=small(bronze)
const lacquer=paint('wood',0x70533f,.34)
const halftone=graphic('H:lobby-speaker',169,211,(g,w,h)=>{
  fill(g,'#514b3f',0,0,w,h)
  for(const [y,r]of [[142,57],[42,26]]){
    circle(g,'#25271c',85,y,r);circle(g,'#312e20',85,y,r*.82);circle(g,'#292317',85,y,r*.64)
  }
  for(let i=0;i<w;i+=2)line(g,'#d0b4796e',.9,i,0,i,h)
  for(let i=0;i<h;i+=3)line(g,'#a79c7ab0',1.05,0,i,w,i)
  stain(g,w,h,.24)
})
function speaker(b:Kit){
  b.box(0,0,.043,.266,.39,.086,olive)
  b.box(0,0,.165,.446,.572,.239,darkOak,[.195,0,0])
  b.box(0,-.022,.283,.408,.539,.047,walnut,[.195,0,0])
  b.print(0,-.0269,.3078,.398,.527,halftone,[.195,0,0])
  b.box(0,-.245,.268,.074,.024,.009,bronze,[.195,0,0])
  b.cyl(0,-.246,.275,.007,.012,small(a.iron),7,out)
}
const abrasion=graphic('H:chair-clips',280,54,(g,w,h)=>{
  const r=rng(51877)
  for(let i=0;i<57;i++){
    const x=w*.5+(r()-.5)*219,y=13+31*r(),t=51*r()
    line(g,i%4?'#b28555b8':'#301c0b73',.87+2*r(),x-t*.5,y,x+t*.5,y+.99*(r()-.5))
  }
})
function panelling(b:Kit,w:number){
  const count=Math.max(1,Math.round(w/1.354))
  // Preserve the original 118 mm shell cove as the panel datum.
  b.box(0,.483,.011,w,.718,.022,walnut)
  b.box(0,.144,.024,w,.042,.039,dark)
  b.box(0,.835,.029,w,.086,.057,darkOak)
  b.box(0,.891,.027,w,.025,.053,lacquer)
  b.box(0,.833,.059,w,.011,.008,bronzeCap)
  for(let j=0;j<count;j++){
    const d=w/count,x=(j+.5)*d-.5*w
    b.box(x,.473,.028,d-.089,.534,.021,dark)
    b.box(x,.473,.038,d-.116,.512,.017,lacquer)
    b.box(x,.473,.048,d-.181,.448,.009,walnut)
    if(j%3===1&&w>6)b.print(x-.116,.831,.064,.436,.058,abrasion,0,{mat:'trace',color:0xffffff,rough:.91})
  }
}
function switchbank(b:Kit){
  b.box(0,0,.012,.228,.19,.024,bronze)
  b.box(0,0,.022,.219,.184,.009,a.shell)
  for(const s of side)for(const t of side)screw(b,s*.098,t*.08,.0265,.004)
  for(const [i,text]of ['WALL','AISLE','DAIS'].entries()){
    const x=.067*(i-1)
    b.box(x,0,.029,.017,.067,.009,a.rim)
    b.box(x,.007,.042,.013,.034,.023,a.abs,[-.31,0,0])
    b.print(x,-.056,.0274,.051,.016,label(text,'','#d4c4a4','#2b2021',56,19))
  }
}
function doorway(b:Kit){
  b.group(0,0,6.2,pi,k=>{
    for(const s of side){
      k.box(s*1.254,1.207,.032,.106,2.414,.064,cherry)
      k.box(s*1.297,1.252,.063,.021,2.293,.02,walnut)
      k.box(s*1.247,.135,.069,.119,.27,.023,darkOak)
      k.box(s*1.216,1.211,.066,.012,2.389,.026,bronzeCap)
      k.group(s*5.279,0,0,0,q=>panelling(q,7.896))
    }
    k.box(0,2.474,.036,2.644,.126,.072,lacquer)
    k.box(0,2.548,.039,2.713,.038,.087,dark)
    k.box(0,2.57,.045,2.773,.028,.107,walnut)
    k.group(1.58,1.183,0,0,switchbank)
    k.box(0,2.952,.052,.389,.192,.105,olive)
    k.box(0,2.952,.101,.365,.175,.024,a.rim)
    k.print(0,2.952,.114,.352,.16,label('E X I T','','#3c1f13','#ed5740',154,66),0,
      {mat:'plastic',color:0xffe3c9,emit:1.67,circuit:9,density:0})
    for(const s of side)k.box(.204*s,2.95,.039,.026,.102,.037,a.abs)
  })
}
const grille=graphic('H:air-return',201,107,(g,w,h)=>{
  fill(g,'#514737',0,0,w,h)
  for(let i=1;i<h;i+=4){
    line(g,'#958873',.9,0,i,w,i)
    line(g,'#30261f',1,0,i+2,w,i+2)
  }
  for(let i=24;i<w;i+=39)line(g,'#282219',2,i,0,i,h)
  stain(g,w,h,.093)
})
function vent(b:Kit,x:number,z:number){
  b.box(x,3.683,z,1.193,.034,.646,a.shell)
  b.box(x,3.665,z,1.157,.013,.611,a.stone)
  b.print(x,3.657,z,1.129,.58,grille,out)
  for(const s of side)b.box(x+s*.583,3.662,z,.026,.015,.627,a.abs)
}

// Pressed opal pendant bowl. The metal lip shadows the top of each rib;
// use the same emitting aperture as the charted light, never a point bulb.
const opal=(()=>{
  const rows=[[0,-.213],[.06,-.21],[.127,-.19],[.203,-.142],[.224,-.103],[.225,-.085],[.107,-.025]]
  const g=new T.LatheGeometry(rows.map(([x,y])=>new T.Vector2(x,y)),46)
  const p=g.attributes.position,c=[]
  for(let i=0;i<p.count;i++){
    const j=i%rows.length,k=(i-j)/rows.length,r=k%2&&j>0?1.018:1
    p.setXYZ(i,p.getX(i)*r,p.getY(i),p.getZ(i)*r)
    const t=[.16,.768,1,.81,.441,.13,.061][j]*(k%2?.81:1)
    c.push(t,t,t*.92)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(c,3))
  g.computeVertexNormals()
  return g
})()
function pendant(b:Kit,x:number,z:number,stem:number,power:number,prismatic=false){
  const y=3.70-stem
  const tint=power>.55?0xffedcb:0xffd19d
  b.cyl(x,3.679,z,.118,.042,bronze,20)
  b.cyl(x,3.656,z,.085,.029,gold,18)
  b.cyl(x,3.695-stem*.5,z,.015,stem,bronze,11)
  b.cyl(x,y+.011,z,.117,.079,bronze,18)
  b.mesh(opal,x,y,z,{mat:'lamp',color:tint,emit:2.71*power,shadow:false,density:0})
  b.cyl(x,y-.095,z,.235,.026,bronze,31)
  ring(b,[x,y-.111,z],.228,.0044,gold,up,25)
  b.cyl(x,y-.214,z,.04,.015,bronze,14)
  b.ball(x,y-.225,z,.019,gold,10)
  b.light({x,y:y-.177,z,w:.418,d:.418,color:tint,power,distribution:prismatic?'prism':undefined})
}
const selvedge=graphic('H:runner',63,296,(g,w,h)=>{
  for(const x of [3,9,14,w-4,w-10,w-15])line(g,x%2?'#c68f5567':'#351b175a',1.9,x,0,x,h)
  for(let i=0;i<8;i++){
    const x=w/2,y=(i+.5)*37
    line(g,'#371d1c6c',2,x-15,y,x,y-16,x+15,y,x,y+16,x-15,y)
    line(g,'#cfab5c5c',2,x-12,y,x,y-12,x+12,y,x,y+12,x-12,y)
    circle(g,'#b0844a73',x,y,4)
  }
  const r=rng(7823)
  for(let i=0;i<620;i++)fill(g,'#4627162e',w*r(),h*r(),r()*6,r()*2)
})
function runner(b:Kit){
  // A low-pile strip laid between the door casings. Keep both ends
  // inside the room and clear of the first riser.
  const rug={...paint('carpet',0x794f40,.93),shadow:false}
  b.box(0,.0017,1.307,2.171,.0034,9.644,rug)
  for(const s of side){
    for(let i=0;i<11;i++)
      b.print(.975*s,.00386,1.307+(i-5)*.875,.166,.875,selvedge,up,{mat:'trace',color:0xffedce,rough:.909})
    b.box(1.081*s,.0023,1.307,.012,.0044,9.644,{...rug,color:0x583931})
    b.box(0,.0024,1.307+s*4.816,2.169,.0048,.019,{...rug,color:0x57342a})
  }
}
export function banquetRoom(b:Kit){
  runner(b)
  for(const s of side){
    const x=s>0?9.35:-9.3
    b.group(x,0,.025,-s*pi/2,k=>panelling(k,12.212))
    b.group(6.77*s,0,-6.15,0,k=>panelling(k,4.947))
    for(const [z,power] of [[-3.8,.862],[.44,.655],[4.38,.413]])sconce(b,x,1.824,z,-s*pi/2,power)
    b.group(5.694*s,2.38,-6.15,0,speaker)
    // Narrow beams above the covers and broader opal pendants above
    // the rostrum. The central bowl is running on the night circuit.
    pendant(b,s*4.8,-2.12,.605,s<0 ? .762 : .298,true)
    pendant(b,s*4.8,2.588,.605,s<0 ? .249 : .611,true)
    pendant(b,s*1.868,-4.58,.518,.465)
    for(const z of [-1.61,2.139])vent(b,s*7.963,z)
    b.box(0,3.609,s*3.298,18.608,.187,.272,brocade)
    b.box(0,3.658,s*3.298,18.606,.095,.35,dark)
    b.box(0,3.511,s*3.298,18.589,.021,.284,darkOak)
  }
  pendant(b,0,.622,.412,.071)
  doorway(b)
}
