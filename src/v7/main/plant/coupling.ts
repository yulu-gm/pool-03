import * as T from 'three'
import type {Kit,Surface} from '../../shared/kit'
import {along,api,paint,pi,rng,side,small} from '../craft/shop'
import {charcoal,zinc} from './fixtures'

// Outside radius, distance from the gasket, tilt of the surface normal,
// and fraction of the original paint still reflecting light. In mm.
// The final turn runs inside the 24-sided pipe, even at the middle of
// its flats. The two bolts never stand in the taper of the neck.
const collar=[
  [237,6,-90,.29],[317,6,-86,.65],[322,11,-18,.91],
  [322,71,13,.98],[317,76,78,.99],[289,76,90,.94],
  [260,76,89,.72],[255,81,44,.58],[249,94,24,.78],
  [244,99,50,.66],[237,101,82,.35]
]
function casting(sign:number,seed:number,leak:boolean){
  const p:number[]=[],n:number[]=[],c:number[]=[],uv:number[]=[],ix:number[]=[]
  const r=rng(seed),segments=40
  const ages=Array.from({length:segments},()=>r())
  for(const [j,[radius,d,tilt,weight]] of collar.entries()){
    for(let i=0;i<segments;i++){
      const angle=2*pi*i/segments,y=Math.cos(angle),z=Math.sin(angle)
      const a=tilt*pi/180
      p.push(sign*d*.001,radius*.001*y,radius*.001*z)
      n.push(sign*Math.sin(a),Math.cos(a)*y,Math.cos(a)*z)
      uv.push(d/101,i/segments)
      const seat=j===5&&!(i%4)
      const edge=j===3||j===4||j===8
      const bloom=(leak?.49:.12)*Math.max(0,.65-y*.5)*ages[i]**2*(j>=4?1:.35)
      const fade=weight*(.904+r()*.096)*(seat?.28:1)
      const worn=edge&&ages[i]>.69?.31:0
      c.push(Math.min(1,fade+worn),fade*(1-.53*bloom),fade*(1-.85*bloom))
      if(!j)continue
      const k=(j-1)*segments+i,l=(j-1)*segments+(i+1)%segments
      if(sign>0)ix.push(k,l,k+segments,l,l+segments,k+segments)
      else ix.push(k,k+segments,l,l,k+segments,l+segments)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
  g.setAttribute('color',new T.Float32BufferAttribute(c,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(ix)
  return g
}
// Two bearing faces, six planar flats and a machined chamfer. The stud
// protrudes through the unpainted annulus in the nut.
function nutShape(){
  const p:number[]=[],uv:number[]=[]
  const rim=[[.022,0],[.022,.0185],[.0182,.022],[.012,.022]]
  const add=(i:number,j:number)=>{
    const [r,x]=rim[j],t=pi*i/3
    p.push(x,r*Math.cos(t),r*Math.sin(t));uv.push(i/6,j/3)
  }
  for(let i=0;i<6;i++)for(let j=0;j<3;j++){
    add(i,j);add(i+1,j);add(i,j+1)
    add(i+1,j);add(i+1,j+1);add(i,j+1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.computeVertexNormals()
  return g
}
const nut=nutShape(),black=small(api.rim),steel=small(api.iron)
const dull=small(paint('steel',0x84765d,.59)),old=small(paint('rust',0x7f4930,.81))
export function flange(b:Kit,x:number,y:number,z:number,body:Surface,leak:boolean){
  const seed=Math.round(x*12399+y*7634+z*6111),rand=rng(seed)
  b.cyl(x,y,z,.269,.0124,charcoal,32,along)
  for(const s of side)b.mesh(casting(s,seed+s*3131,leak),x,y,z,{...body,density:11})
  for(let i=0;i<10;i++){
    const t=i*pi*.2,Y=y+.289*Math.cos(t),Z=z+.289*Math.sin(t)
    const dark=leak&&rand()>.28
    b.cyl(x,Y,Z,.0125,.217+rand()*.004,dark?dull:zinc,10,along)
    for(const s of side){
      b.cyl(x+s*.078,Y,Z,.026,.004,dark?black:steel,12,along)
      b.mesh(nut,x+s*.080,Y,Z,dark?old:rand()>.33?steel:dull,[rand()*pi/3,s<0?pi:0,0])
    }
  }
}
