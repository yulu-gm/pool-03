// The maintenance history follows the VCT seams, the chair paths, and the
// former workbench on the east wall. All of it is clear of the door trim.
import type {Kit} from '../../shared/kit'
import {graphic,line} from '../../../print'
import {api as a,small,side,paint,pi,out,rng,screw} from '../craft/shop'
import {dust,rub,spray,spall,scour} from './wear'
import {zinc} from './fixtures'
import {card} from './storage'
import {vinyl} from './resilient'

const steel=small(a.iron),dark=small(a.rim)
const heel=graphic('B1:heel',109,96,(g,w,h)=>{
  const r=rng(234)
  const wax=g.createRadialGradient(w*.48,h*.5,2,w*.48,h*.5,44)
  wax.addColorStop(0,'#51412c4c');wax.addColorStop(.64,'#50463236');wax.addColorStop(1,'#51402900')
  g.fillStyle=wax;g.fillRect(0,0,w,h)
  for(let i=0;i<137;i++){
    const x=22+r()*62,y=18+r()*61
    g.globalAlpha=.05+.34*r()
    line(g,i%4?'#6b6250':'#e1dec1',.21+r()**4*1.3,x,y,x+r()**3*16,y+.4)
  }
  for(let j=0;j<5;j++){
    const x=21+r()*61,y=25+r()*42,d=8+r()*13,phase=r()*pi*2
    for(let i=0;i<9;i++){
      g.strokeStyle=i%4?'#322e24':'#ad9e7a';g.lineWidth=.25+r()*.6;g.globalAlpha=.07+.51*r()
      g.beginPath();g.arc(x,y,d+r()*2,phase+.31*r(),phase+.37+r()*.32);g.stroke()
    }
  }
  scour(g,w,h,r,388)
})

function vct(b:Kit,cx:number){
  const r=rng(cx>0?667:121),cell=vinyl.pitch
  // At the boundaries of old and new batches the wax takes differently.
  // Tops are 1.4 mm above the slab and leave a 1.6 mm dark joint.
  const tiles=cx>0?
    [[-39,-1],[-39,-2],[-38,-2],[-38,-1],[-16,2],[-16,3],[13,5],[14,5],[25,-4],[37,1],[37,2],[38,1],[38,2],[38,3]]:
    [[1,15],[2,15],[7,7],[8,7],[17,1],[18,1],[19,1],[30,7],[39,-1],[39,0]]
  for(const [i,j] of tiles){
    const patch=paint('vinyl',j%3?0x8b8c7a:0x969181,.34+r()*.26,.0004)
    b.box(cx+(i+.5)*cell,.0007,vinyl.z+(j+.5)*cell,cell-vinyl.joint,.0014,cell-vinyl.joint,small(patch))
  }
  const paths=cx>0?
    [[1.35,-10.9],[4.93,-10.53],[8.3,-10.77],[15.4,-10.26],[17.615,-9.273],[20.49,-9.847],[24.41,-11.221]]:
    [[-12.726,-6.109],[-10.281,-7.138],[-9.835,-9.738],[-7.378,-10.209],[-3.527,-10.644],[-1.15,-10.936]]
  for(const [x,z] of paths){
    // Do not let the first pass of the buffer cross the wall at the bay.
    const d=z> -6.3?1.02:1.51+r()*.48
    b.print(x,.0019,z,d,d*.83,heel,[-pi/2,0,r()*2*pi],paint('trace',0xdfcdb6,.43))
  }
  for(const s of side)for(let i=0;i<5;i++){
    const x=cx-10+4.56*i+2.54*r()
    if(r()<.22)continue
    b.print(x,.00178,-10.85+s*2.904,1.47+r()*.42,.868,heel,[-pi/2,0,r()*.76],dust)
  }
}

function media(k:Kit){
  // Two opposed folded brackets carry the steel shelves. Individual
  // 210 mm cases stand on their edges, behind the upturned lip.
  const r=rng(853)
  const cases=[0x31322d,0x343638,0x997f59,0x453529,0x4d5353]
  for(const s of side){
    k.box(s*.437,1.684,.008,.037,.712,.016,steel)
    for(const y of [1.354,1.906,2.015])screw(k,s*.437,y,.016,.006)
  }
  for(const [j,y] of [1.416,1.743].entries()){
    k.box(0,y-.007,.081,1.093,.014,.128,a.sage)
    k.box(0,y+.016,.147,1.093,.046,.004,steel)
    for(const s of side){
      k.box(s*.544,y+.069,.081,.005,.138,.128,steel)
      k.rod(s*.437,y-.014,.116,s*.437,y-.078,.014,.01,steel,6)
    }
    for(let i=0;i<32;i++){
      if(j?i>=11&&i<22:i>=19&&i<26)continue
      const x=(i-15.5)*.0336,z=.078+.006*r(),h=.204+r()*.008
      k.box(x,y+h*.5,z,.032,h,.118,paint('plastic',cases[(Math.floor(r()*3)+Math.floor(i/7))%5],.48))
      if((i+j)%4===3)k.box(x,y+.183,z+.0596,.031,.009,.001,(i%5===1)?small(a.red):steel)
      if(r()<.18)continue
      k.print(x,y+.105+r()*.017,z+.06,.082+r()*.014,.023,card((j*3+Math.floor(i/3))%8),[0,0,pi/2])
    }
    if(j===0)for(const p of [0,1]){
      const x=.211+.011*p
      k.box(x,y+.016+p*.032,.083,.203,.032,.115,small(paint('plastic',p?0x372f24:0x1c201c)))
      if(p===1)k.print(x,y+.048,.1415,.107,.02,card(5))
    }
  }
}

// A cold pass-through in a sealed cover, above the bumper at the dead end.
function junction(k:Kit){
  const sage=paint('enamel',0x848b80,.48)
  k.box(0,1.832,.054,.872,.488,.108,sage)
  k.box(0,1.832,.114,.885,.502,.012,steel)
  k.box(0,1.832,.123,.852,.469,.006,sage)
  for(const s of side){
    for(const t of side)screw(k,.39*s,1.832+.201*t,.126,.009)
    k.cyl(.273*s,2.738,.056,.029,1.324,steel,8)
    for(const y of [2.104,3.361])k.cyl(.273*s,y,.056,.039,.062,zinc,8)
    k.box(s*.273,2.721,.045,.125,.027,.09,steel)
  }
  // Unpunched conduit knockouts stay flush in the lower flange. The
  // actual supply arrives through the two compression glands above.
  for(const t of side){
    const x=.277+t*.047
    k.cyl(x,1.692,.1268,.033,.0016,steel,12,out)
    k.cyl(x,1.692,.1279,.03,.001,sage,12,out)
  }
  k.print(-.229,1.658,.127,.236,.061,rub,[0,0,.076],dust)
}

export function archiveWear(b:Kit){
  for(const s of side){
    vct(b,s*vinyl.x)
    b.group(25.65*s,0,-10.85,-s*pi/2,k=>{
      if(s<0)junction(k)
      else {
        k.group(1.26,0,0,0,media)
        k.box(2.134,2.876,.042,.101,.094,.084,steel)
        for(const y of [1.54,2.694])k.box(2.134,y,.035,.103,.029,.07,steel)
        // Four plugged anchors and two patches of abrasion under the
        // original outlet strip, left by the earlier bench.
        for(const t of side){
          k.print(t*1.387,.799,.002,.38,.133,spall,0,dust)
          for(const d of [.318,1.16]){
            k.cyl(t*1.387,.0012,d,.022,.0024,dark,9)
            k.cyl(t*1.387,.0027,d,.011,.001,zinc,7)
          }
        }
      }
      k.print(-1.352,.41,.002,1.242,.292,rub,0,dust)
      k.print(2.438,.287,.002,1.06,.311,spray(s>0?0:1),0,dust)
      if(s<0)k.print(2.57,2.124,.002,.216,.147,spall,0,dust)
    })
    // Protective channels either side of the clear door to the next room.
    for(const j of side)b.group(.1*s,0,-10.85+j*2.71,s*pi/2,k=>{
      k.box(0,.768,.019,2.731,.119,.038,steel)
      k.box(0,.769,.046,2.708,.091,.016,dark)
      for(const t of side)k.box(1.343*t,.768,.029,.044,.123,.058,steel)
      k.print(.406*j,.771,.055,.921,.075,rub,0,dust)
      if(s!==j)k.print(-.621,.537,.002,.726,.169,rub,0,dust)
    })
  }
}
