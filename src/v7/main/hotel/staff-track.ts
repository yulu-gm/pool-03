import type {Kit,XYZ} from '../../shared/kit'
import {api as a,along,side,paint,small,turned} from '../craft/shop'
import {bronze} from './lamps'

const black=paint('enamel',0x3f3932,.47)
const finish=small(black),pin=small(bronze)
const lens=paint('glass',0xe1dab2,.19)

// Short two-wire track over the staff aisle. The key cabinet is nearly
// four metres behind the desk lamps. Its lettering needs separate light.
// All dimensions are referred to the pivot of each adjustable PAR can.
export function staffTrack(k:Kit){
  const x=5.031,z=-4.644
  k.box(x,3.678,z,5.3,.044,.056,black)
  k.box(x,3.652,z,5.252,.008,.018,small(a.ink))
  k.box(x+2.67,3.676,z,.072,.048,.076,black)
  for(const s of side)k.box(x+s*2.587,3.649,z,.059,.014,.063,pin)
  for(let j=-1;j<=1;j++){
    const X=x+2.064*j,power=j<0 ? .048 : j>0 ? .062 : .092
    const dz=-6.585-z,dy=(j===0?1.874:1.55)-3.412
    const L=Math.hypot(dy,dz)
    const front:XYZ=[0,dy/L,dz/L],rot:XYZ=[Math.atan2(dz,dy),0,0]
    k.group(X,3.412,z,0,b=>{
      // The feed adapter clips into the track and carries both sides
      // of the yoke. The head turns around the pair of shoulder bolts.
      b.box(0,.213,0,.138,.062,.051,finish)
      b.cyl(0,.158,0,.017,.049,pin,11)
      b.box(0,.13,0,.192,.012,.026,black)
      for(const s of side){
        b.box(s*.091,.058,0,.01,.132,.026,finish)
        b.cyl(s*.089,0,0,.012,.026,pin,9,along)
        b.cyl(s*.104,0,0,.009,.006,finish,6,along)
      }
      const at=(t:number):XYZ=>[0,front[1]*t,front[2]*t]
      turned(b,[0,0,0],[[0,-.114],[.044,-.114],[.045,-.088],[.082,-.043],
        [.082,.072],[.079,.079],[.069,.079],[.069,.054],[0,.054]],black,18,rot)
      b.cyl(...at(-.075),.055,.009,pin,18,rot)
      const color=j===0?0xffefd8:0xffdfb2
      b.cyl(...at(.058),.066,.008,{mat:'lamp',color,emit:2.89*power/.063,shadow:false},18,rot)
      b.cyl(...at(.064),.067,.004,lens,18,rot)
      // The .117 m square has the same area as the buried round lens.
      // Advance the exit to the retaining lip so the barrel cannot
      // self-shadow in the outer annulus of that square approximation.
      const [,y,z0]=at(.08)
      b.light({x:0,y,z:z0,w:.117,d:.117,normal:front,color,power,distribution:'prism',id:'key wash'})
    })
  }
}
