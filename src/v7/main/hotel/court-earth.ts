import {BufferGeometry,Float32BufferAttribute} from 'three'
import type {Kit} from '../../shared/kit'
import {paint,pi,rng,side} from '../craft/shop'

// Bake one irregular surface per bed instead of a box and six light
// charts per chip. Every edge dips into the coir, at y = 721.5 mm.
export function topDressing(k:Kit,q:number){
  const random=rng(q>0?996:731)
  const pos:number[]=[],index:number[]=[],color:number[]=[]
  function chip(x:number,z:number,angle:number,w:number,d:number,h:number,shade:number,n:number){
    const p=pos.length/3,co=Math.cos(angle),si=Math.sin(angle)
    pos.push(x,.7215+h,z)
    color.push(shade,.83*shade,.71*shade)
    for(let j=0;j<n;j++){
      const a=2*pi*(j+.29*random())/n
      const u=w*Math.cos(a)*(.75+.29*random()),v=d*Math.sin(a)*(.65+.38*random())
      pos.push(x+co*u+si*v,.7202-random()*.0013,z-si*u+co*v)
      const wet=shade*(.25+.53*random())
      color.push(wet*.91,wet*.89,wet)
      index.push(p,p+1+(j+1)%n,p+1+j)
    }
  }
  for(let i=0;i<137;i++){
    const x=2.533*(random()-.5),z=.68*(random()-.5)
    const r=.004+random()**1.53*.012
    const t=pi*random(),value=.26+.74*random()
    if(i%4===0)chip(x,z,t,r,r,.89*r,value,7)
    else chip(x,z,t,1.67*r,.77*r,.53*r,value,5)
  }
  // Coarser, exposed root collars on the older Kentias. Their tips
  // disappear into the soil well before the edge of the plastic liner.
  if(q<0)for(const s of side)for(let j=0;j<13;j++){
    const a=(j+random()*.46)*2*pi/13
    const radius=s>0?.041:.029
    chip(.199*s+radius*Math.cos(a),.046-radius*Math.sin(a),a,
      .043+.016*random(),.016,.021+.019*random(),.42+.38*random(),7)
  }
  // Two old pinnae left against the inner rim, folded along the central
  // vein with one broken tip above the soil. Offset them between beds.
  for(const s of side){
    const x=q*(s<0?-.532:.78),z=q<0?.269:.235
    const len=.137+.091*random()
    for(let j=0;j<=8;j++){
      const t=j/8,curve=Math.sin(pi*t),u=x+len*(t-.5)*s
      const r=.001+.019*curve**.66
      const mid=z+q*(.033*Math.sin(t*4)+.037*(t-.5))
      const h=.719+.005*curve+.009*t*t
      const start=pos.length/3
      for(let i=-1;i<=1;i++){
        const value=.21+.5*random()
        pos.push(u+i*.003*curve,h+(i===0?0:r*(.24+.63*random())),mid+i*s*r)
        color.push(value*1.45,value*.82,value*.43)
        if(j&&i<1){
          const a=start+i+1
          index.push(a-3,a-2,a,a,a-2,a+1)
        }
      }
    }
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(pos,3))
  g.setAttribute('color',new Float32BufferAttribute(color,3))
  g.setIndex(index)
  g.computeVertexNormals()
  g.userData.lightFace=2
  k.mesh(g,0,0,0,{...paint('rust',0x916847,.95),density:17})
}
