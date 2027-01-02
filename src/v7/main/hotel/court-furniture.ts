import type { Kit, Surface } from '../../shared/kit'
import { graphic, fill } from '../../../print'
import { api as a, paint, pi, rng, side, up, out, small, screw, turned } from '../craft/shop'
import { bronze } from './lamps'

const cast=paint('enamel',0x39413c,.47,.003)
const band=paint('brass',0x886740,.48)
const shoe=paint('steel',0x42483f,.43)
const seal=paint('rubber',0x252720,.82)
const collar=paint('enamel',0x3f4d48,.43)

const grit=graphic('188-plate-patina',104,104,(g,w,h)=>{
  const random=rng(814)
  for(let i=0;i<560;i++){
    const a=2*pi*random(),r=42+8.5*random()**3
    fill(g,'rgba(116,92,55,'+(.12+random()*.31)+')',
      w/2+r*Math.cos(a),h/2+r*Math.sin(a),.6+random()*1.73,.71+random())
  }
})
const flake=graphic('188-worn-varnish',169,31,(g,w,h)=>{
  const random=rng(4637)
  for(let i=0;i<89;i++){
    const x=(random()+random())*.458*w,y=h*(.24+.54*random()**2)
    fill(g,random()<.21?'rgba(61,34,21,.53)':'rgba(247,208,161,.48)',x,y,.61+11*random()**3,.86+1.6*random())
  }
})
const abrasion:Surface={mat:'trace',color:0xd9ad79,rough:.92}
const opal=graphic('188-opaline',63,122,(g,w,h)=>{
  const grad=g.createLinearGradient(0,0,0,h)
  grad.addColorStop(0,'#dfdcd2')
  grad.addColorStop(.4,'#fffdf5')
  grad.addColorStop(.59,'#fff8e0')
  grad.addColorStop(.87,'#eddabc')
  grad.addColorStop(1,'#b49e7f')
  g.fillStyle=grad;g.fillRect(0,0,w,h)
  const random=rng(17335)
  for(let i=0;i<178;i++)fill(g,'rgba(122,98,63,.086)',w*random(),h*random()**2,.91,1.35)
})
const glass:Surface={mat:'led',color:0xffebc7,emit:1.94,mark:opal}
const globe:[number,number][]=Array.from({length:15},(_,i)=>{
  const a=-1.111+(pi/2+1.111)*i/14
  return [.157*Math.cos(a),.157*Math.sin(a)]
})
export function lampPost(b:Kit,x:number,z:number){
  b.block(x,1.02,z,.299,2.046,.299,'court-post')
  b.group(x,0,z,x<0?pi/2:-pi/2,k=>{
    k.print(0,.00063,0,.389,.389,grit,up,{mat:'trace',color:0x653f27,rough:.91})
    // Machine screws sit outboard of the bell, through a cast plate and
    // isolating pad. The lower cover gives access to the terminal block.
    k.cyl(0,.006,0,.157,.012,seal,18)
    k.cyl(0,.024,0,.16,.024,shoe,20)
    turned(k,[0,0,0],[[.127,.036],[.119,.049],[.115,.105],[.106,.13],[.074,.148],
      [.052,.174],[.046,.216],[.041,.218]],collar,18)
    for(const s of side)for(const t of side)k.cyl(.101*s,.043,.101*t,.011,.014,small(a.steel),6)
    k.cyl(0,.972,0,.042,1.547,collar,14)
    k.cyl(0,.219,0,.047,.011,band,14)
    k.box(0,.418,.039,.044,.157,.009,seal)
    k.box(0,.418,.044,.041,.152,.004,collar)
    for(const s of side)screw(k,0,.418+.061*s,.046,.0039)
    // Spun socket, threaded gallery and two-part frosted opal globe.
    turned(k,[0,1.656,0],[[.043,0],[.048,.012],[.048,.035],[.078,.063],
      [.09,.079],[.089,.095],[.066,.098]],collar,18)
    k.cyl(0,1.742,0,.091,.009,band,18)
    turned(k,[0,1.889,0],globe,glass,24)
    k.cyl(0,1.889,0,.16,.012,small(band),24)
    for(const s of side)k.box(.159*s,1.889,0,.006,.019,.025,small(shoe))
    k.light({x:0,y:1.883,z:0,w:.224,d:.224,color:0xffdb93,power:.054})
  })
}

const teak=[0x92573e,0x884f39,0x774935,0x90583f,0x80513b]
const bolt=small(bronze)
export function bench(b:Kit,x:number,z:number,yaw:number){
  const random=rng(12437+(x>0?179:0)+(z>0?345:0))
  const slat=()=>paint('wood',teak[Math.floor(random()*teak.length)],.328+random()*.064,.004)
  b.group(x,0,z,yaw,k=>{
    k.block(0,.483,.019,2.846,.966,.681,'bench')
    // A pair of anchored cast pedestals carries two runners and the centre
    // saddle. The inclined back brackets bolt through the last seat rail.
    for(const s of side){
      const X=s*1.05
      k.box(X,.007,.014,.195,.014,.526,seal)
      k.box(X,.027,.014,.201,.028,.534,cast)
      for(const t of side){
        k.box(X,.202,.012+t*.139,.107,.328,.067,cast,[-t*.155,0,0])
        k.cyl(X,.047,.014+t*.227,.021,.012,small(shoe),9)
        k.cyl(X,.059,.014+t*.227,.013,.017,small(a.steel),6)
        k.box(X,.225,.012+t*.103,.069,.253,.019,shoe,[-t*.155,0,0])
      }
      k.box(X,.222,.012,.111,.073,.243,cast)
      k.box(X,.387,-.009,.167,.097,.518,cast)
      k.box(X,.68,.241,.075,.532,.048,cast,[.125,0,0])
      k.cyl(X,.406,.254,.016,.015,bolt,8,out)
    }
    for(const s of side)k.box(0,.35,.011+s*.131,2.102,.06,.049,cast)
    k.box(0,.406,-.012,.078,.058,.509,cast)
    for(let j=0;j<6;j++){
      const Z=(j-2.5)*.091-.025
      k.box(0,.463,Z,2.84,.056,.081,slat())
      for(const s of side)k.cyl(s*1.05,.491,Z,.008,.002,bolt,8)
    }
    // Worn varnish is confined to the leading edge and the turned ends.
    k.print(1.88*(random()-.5),.48,-.2936,.245,.017,flake,pi,abrasion)
    k.print((x>0?1:-1)*1.23,.4917,-.286,.28,.012,flake,up,abrasion)
    for(let j=0;j<4;j++){
      const Y=.58+.102*j,Z=.184+.0128*j
      k.box(0,Y,Z,2.84,.091,.042,slat(),[.125,0,0])
      for(const s of side)k.group(1.05*s,Y,Z,pi,q=>screw(q,0,0,.0216,.007,bronze))
    }
  })
}
