import { tiedBadge } from './tag041'
import { field04 } from './field04'
import { objective } from './optics04'
import type {Kit} from '../../shared/kit'
import { graphic, line } from '../../../print'
import { api as a, side, pi, small, paint, round, along, up, label, rng } from '../craft/shop'
import { rail, lantern, plaque, globe, dado, pin, iron, black, faience, bloom } from './fittings'

const film=paint('plastic',0x292d2a,.37)
const rim=small(a.rim),zinc=small(iron),rubber=small(a.ink)
const stand=paint('enamel',0x434c49,.44)

// The tripod is splayed to the original 820 mm radius. Each pair of upper
// tubes telescopes inside a lug, with a separate spreader and rubber foot.
function tripod(b:Kit){
  b.cyl(0,1.32,0,.126,.153,stand,21)
  b.cyl(0,1.418,0,.14,.054,a.iron,23)
  b.cyl(0,1.459,0,.116,.03,a.steel,22)
  b.cyl(0,1.06,0,.034,.49,a.iron,12)
  for(let i=0;i<3;i++){
    b.group(0,0,0,i*2*pi/3,k=>{
      k.cyl(0,.009,.82,.062,.018,rubber,14)
      k.cyl(0,.042,.82,.064,.053,a.ink,14)
      k.cyl(0,.078,.82,.053,.009,rim,14)
      k.cyl(0,.081,.82,.046,.059,zinc,10)
      k.rod(0,.093,.82,0,.636,.501,.023,iron,12)
      for(const s of side){
        k.rod(s*.037,.533,.562,s*.037,1.314,.105,.018,stand,11)
        k.cyl(s*.064,1.302,.099,.016,.029,pin,7,along)
      }
      k.box(0,1.316,.099,.146,.093,.079,round(film,.011))
      k.box(0,.587,.536,.139,.142,.082,round(stand,.006),[-.531,0,0])
      k.cyl(0,.589,.531,.022,.157,a.iron,10,along)
      k.cyl(.084,.589,.531,.027,.027,a.brass,11,along)
      k.cyl(.099,.589,.531,.017,.004,rim,8,along)
      k.rod(.101,.591,.531,.101,.528,.57,.008,stand,8)
      k.box(0,.582,.585,.087,.063,.005,black,[-.531,0,0])
      k.print(0,.584,.589,.073,.028,label('LOCK','','#262c24','#e5ddc9',75,29),[-.531,0,0])
      k.rod(0,.239,.715,0,.818,0,.011,zinc,9)
      k.block(0,.255,.696,.138,.511,.352,'tripod:foot')
      k.block(0,.748,.457,.141,.504,.374,'tripod:legs')
      k.block(0,1.172,.205,.142,.45,.31,'tripod:pivot')
    })
  }
  b.cyl(0,.82,0,.054,.071,black,12)
  b.block(0,1.171,0,.267,.658,.276,'tripod:head')
  // The pan bar enters a side socket, not the air beside the fluid head.
  b.box(-.093,1.431,-.071,.115,.056,.088,stand)
  b.cyl(-.131,1.436,-.099,.042,.054,zinc,12,along)
  b.cyl(-.161,1.436,-.099,.022,.023,black,10,along)
  b.ball(-.147,1.451,-.105,.028,a.iron,12)
  b.rod(-.146,1.461,-.101,-.69,1.297,-.22,.012,pin,11)
  b.rod(-.549,1.342,-.189,-.723,1.279,-.229,.025,rubber,12)
  b.block(-.429,1.368,-.163,.621,.169,.17,'tripod:pan-handle')
}

// Camera 04. The chassis is weatherproofed in a faded field housing. It is
// the cassette slot, not the lens or the centre of the box, that is usable.
export function camera(b:Kit){
  b.group(-8.4,0,-9.7625,0,k=>{
    tripod(k)
    field04(k)
    objective(k)
  })
  rail(b,-12.4,-6.7625,-4.4,-6.7625)
  for(const s of side)b.ball(-8.4+4*s,1.02,-6.7625,.043,iron,12)
  dado(b,-8.402,-15.108,0,14.112)
  dado(b,-15.447,-9.773,pi/2,10.733)
  dado(b,-8.402,-4.365,pi,14.108)
  plaque(b,-8.4,1.737,-15.103,0,'CAMERA   04','KEEP LINE OF SIGHT CLEAR')
  globe(b,-7.501,-7.433,.701,0xe9f2e9)
  lantern(b,-15.451,-10.372,pi/2,.137)
  lantern(b,-1.3,-7.373,-pi/2,.144)
  bloom(b,-6.976,3.567,-15.107,0,.851,2.071,2)
}

const gouges=[0,1,2].map(n=>graphic('00:tripod-skid-'+n,463,151,(g,w,h)=>{
  const r=rng(440+n)
  // One 124 mm heel, slipping in two stages. Each contact leaves a
  // broken crescent. The longest scratches run between the three prints.
  const shift=[1.1,-.14,-.65][n],strength=[1,.62,.81][n]
  const centre=h*.5+shift*2,first=w*.5-140
  for(let j=0;j<3;j++){
    const x=first+j*140
    const load=strength*[.79,.41,.95][j]
    for(let i=0;i<110;i++){
      const theta=(r()-.5)*2.2+(r()>.79?pi:0),span=4+r()*28
      const radius=60+r()*2-11*r()**2
      const a=x-radius*Math.cos(theta),y=centre+radius*Math.sin(theta)
      g.globalAlpha=load*r()
      line(g,i%4?'#444a42':'#302f28',.45+r()*1.64,a,y,a+span,y+span*.025*shift)
    }
  }
  for(let i=0;i<144;i++){
    const t=(r()-.5)*1.86
    const x=first-59*Math.sqrt(1-t*t)+130*r()**2
    const end=w-28-158*r(),y=centre+59*t
    g.globalAlpha=strength*r()*.38
    line(g,i%3?'#495047':'#958774',.31+r()*1.36,x,y,end,y+shift*2*r())
    if(i%3===0)line(g,'#dbd4b1',.48,x+7,y+1,end-8,y+1+shift)
  }
}))
export function cord(b:Kit){
  rail(b,2.4,8.07,2.4,14,0,1.02,iron,true,false,'cord:rail')
  rail(b,12,8.07,12,14,0,1.02,iron,true,false,'cord:rail')
  rail(b,2.4,14,12,14,0,1.02,iron,true,true,'cord:rail')
  for(const x of [2.4,12])for(const z of [8.07,14])b.ball(x,1.02,z,.043,iron,15)
  for(let n=0;n<3;n++){
    const angle=n*2*pi/3
    b.print(7.7+Math.sin(angle)*.82,.0021,12.08+Math.cos(angle)*.82,.463,.151,gouges[n],up,
      {mat:'trace',color:0x9f998b,rough:.87})
  }
  tiedBadge(b)
  dado(b,.152,11,pi/2,8.248)
  dado(b,14.249,11,-pi/2,8.249)
  plaque(b,7.2,2.774,6.839,0,'MOON POOL','00   •   NORTH BANK')
  lantern(b,.151,11.432,pi/2,.139)
  lantern(b,14.25,11.432,-pi/2,.139)
  globe(b,7.55,13.162,.264,0xffddb3)
  // A ceramic depth plaque survives on the plinth, on the side facing
  // the approaching visitor. It remains independent of the copper tag.
  b.group(9.06,.446,14,pi,k=>{
    for(const s of side)k.box(.134*s,.008,0,.017,.134,.067,iron)
    k.box(0,0,.048,.382,.169,.035,faience)
    k.print(0,0,.067,.349,.131,label('0.70  m','NO DIVING','#21403d','#d8ddc9',197,76))
  })
}
