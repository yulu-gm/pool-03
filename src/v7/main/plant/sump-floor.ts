import * as T from 'three'
import type {Kit,Surface} from '../../shared/kit'
import {rooms} from '../../shared/world'
import {paint,side,small,pi,rng} from '../craft/shop'

// The two pits sit in the topping of the same load-bearing slab. Its
// walk support still spans the removable covers. Cut the stains with
// exactly the same opening so they cannot bridge a slot when viewed low.
export const pits=[[12.564,-3.316],[13.177,4.016]]
export function perforated(w:number,d:number,holes:number[][]){
  const path=(x:number,z:number,a:number,b:number)=>[
    new T.Vector2(x-a,-z-b),new T.Vector2(x+a,-z-b),
    new T.Vector2(x+a,-z+b),new T.Vector2(x-a,-z+b)]
  const outline=new T.Shape(path(0,0,w/2,d/2))
  for(const [x,z] of holes)outline.holes.push(new T.Path(path(x,z,.382,.135).reverse()))
  const g=new T.ShapeGeometry(outline)
  const {position:p,uv}=g.attributes
  for(let i=0;i<p.count;i++)uv.setXY(i,.5+p.getX(i)/w,.5+p.getY(i)/d)
  g.rotateX(-pi*.5)
  g.userData.lightFace=2
  return g
}
const damp=paint('concrete',0x514b39,.636),black=paint('steel',0x383831,.676)
const edge=paint('steel',0x878473,.41,.001),top=paint('steel',0x6c695c,.375,.00074)
const oxide=small(paint('rust',0x763f23,.78)),seat=paint('steel',0x4b483b,.57,.0019)
export function gallerySlab(k:Kit,finish:Surface){
  const {x,z,w,d,id}=rooms.pipe
  const g=perforated(w,d,pits.map(([u,v])=>[u-x,v-z]))
  g.userData.flatReceiver=true
  k.mesh(g,x,0,z,{...finish,density:12})
  // Closing slab below the trapped sumps. No black backplane level with
  // the floor, and no z-fighting close to the rails or between the slots.
  k.box(x,-.197,z,w,.106,d,damp)
  k.walk(x,0,z,w,d,id)
}
export function trapped(k:Kit,wet:boolean){
  const random=rng(wet?433:1085)
  for(const s of side){
    k.box(0,-.072,s*.132,.764,.144,.006,damp)
    k.box(s*.379,-.072,0,.006,.144,.258,damp)
    k.box(0,-.026,s*.119,.752,.016,.02,seat)
    k.box(s*.371,-.026,0,.009,.016,.218,seat)
    // Shoulder cast into the slab, frames tightened down by four nuts.
    k.box(0,.003,s*.1345,.804,.008,.021,edge)
    k.box(s*.389,.003,0,.026,.008,.248,edge)
    for(const t of side){
      k.cyl(s*.388,.008,t*.111,.008,.003,black,14)
      k.cyl(s*.388,.011,t*.111,.0063,.004,seat,6)
      k.cyl(s*.388,.013,t*.111,.0038,.0026,edge,10)
    }
  }
  // A perforated strainer lies one hand below the removable top. The
  // bars have an underhung strap and polished crowns but no solid backing.
  k.cyl(0,-.139,0,.11,.008,black,33)
  k.cyl(0,-.134,0,.086,.004,small(paint('rubber',0x181b17)),32)
  for(let i=-3;i<=3;i++)k.box(i*.021,-.131,0,.008,.005,.17-.009*i*i,black)
  k.box(0,-.027,0,.748,.018,.017,seat)
  for(let i=-11;i<=11;i++){
    const x=i*.033
    // Rib length leaves the capping angle visible and bears on both seats.
    k.box(x,-.0044,0,.015,.0272,.247,random()<.36?top:edge)
    const affected=wet?Math.abs(i-2)<5||i< -7:i>6||i===-2
    if(affected&&i!==2){
      const s=wet&&i> -3?1:-1
      for(let j=0;j<4;j++){
        const r=.005+random()**2*.036
        k.box(x-.0058+j*.0038,.00948,s*(.122-.5*r),.0034,.00065,r,
          random()<.2?black:oxide,[0,.014*(random()-.5),0])
      }
    }
  }
}
