import {Vector3 as V,Color} from 'three'
import assert from 'node:assert/strict'

export function chartBuffer(s,atlas,{axes,emitterFrame,castsMesh}){
  const {rect,width,height,count}=atlas
  const curves=s.parts.filter(castsMesh)
  const num=curves.reduce((n,p)=>n+(p.geometry.index?.count??p.geometry.attributes.position.count)/3,0)
  // The fixed 112-byte Light records are shared with all readers. Attach
  // optional exterior massing after the triangles in source order.
  const canopies=s.lights.filter(l=>l.canopy).map(l=>l.canopy)
  const extra=canopies.reduce((n,b)=>n+4+24*b.length,0)
  const raw=Buffer.alloc(16+88*count+112*s.lights.length+4+44*num+extra)
  let ofs=0
  const put=(...ns)=>{for(const n of ns){if(!Number.isFinite(n))throw Error('Non-finite surface');raw.writeFloatLE(n,ofs);ofs+=4}}
  const emit=v=>put(...v.toArray())
  const ints=(...ns)=>{for(const n of ns){raw.writeInt32LE(n,ofs);ofs+=4}}
  ints(width,height,count,s.lights.length)
  let i=0
  for(const part of s.parts){
    const m=part.mat
    if(m.partition)assert(part.kind==='box'&&part.moving===-1&&m.shadow!==false,'A partition must be a fixed, opaque box')
    const hidden=['water','glass','lamp','led','sky','hole'].includes(m.mat)
    const p=new V().setFromMatrixPosition(part.matrix)
    const vec=t=>new V().setFromMatrixColumn(part.matrix,Math.abs(t)-1).multiplyScalar(Math.sign(t)*.5)
    const col=new Color(m.color)
    const albedo=new V(col.r,col.g,col.b).multiplyScalar(.90)
    if(m.mat==='steel'||m.mat==='mirror')albedo.multiplyScalar(.34)
    // Reserve 8/16 on the six receiving faces only. The transport
    // constructs one analytic blocker from these orthogonal directions.
    const analytic=!hidden&&part.moving===-1&&m.shadow!==false?
      part.kind==='cyl'?8:part.kind==='ball'?16:0 :0
    for(const [a,b,c] of axes){
      const n=vec(a),u=vec(b),v=vec(c)
      const w=u.length(),h=v.length()
      const shadow=!analytic&&!hidden&&part.moving===-1&&m.shadow!==false&&part.kind!=='print'&&w*h>.00015
        &&(part.kind!=='mesh'||m.shadow===true)
      const barrel=m.axialStep&&c===2
      if(barrel)assert.equal(analytic,8)
      // Reserve extra disc and sky samples only for faces explicitly
      // charted to resolve window bars. Contact charts are independent.
      const fine=m.faceDensity?.[i%6]>=32
      const diffuser=m.mat==='lamp'&&m.density>0
      const skip=(hidden&&m.mat!=='glass'&&!diffuser)||(part.kind==='print'&&a!==3)
      emit(p.clone().add(n));emit(u.normalize());emit(v.normalize());emit(n.normalize());emit(albedo)
      put(w,h)
      ints(rect[4*i],rect[4*i+1],rect[4*i+2],rect[4*i+3],(skip?2:0)+(shadow?1:0)+analytic+32*(atlas.reflect?.[i]??0)+(barrel?128:0)+(m.partition?256:0)+(fine?512:0))
      i++
    }
  }
  for(const l of s.lights){
    const {n,u,v}=emitterFrame(l)
    const color=new Color(l.color)
    put(l.x,l.y,l.z);emit(u.multiplyScalar(l.w*.5));emit(v.multiplyScalar(l.d*.5));emit(n)
    put(color.r,color.g,color.b);emit(new V(...(l.sun||[0,0,0])).normalize())
    const pleated=l.distribution==='pleated'
    put(l.w*l.d,l.power);ints((l.circuit??0)|(l.canopy?65536:0)|(l.sunBlock?32768:0)|(l.tintedSun?2048:0)|(l.transfer?8192:0)|(l.throughWater?.clear?16384:0)|(l.distribution==='batwing'?4096:pleated?512:l.distribution==='prism'?256:l.distribution==='strip'?1024:0))
    // Fixed wall lights share the last six floats with water apertures.
    if(pleated){
      const [r,t,h,y,b,a]=l.pleatSection
      assert(!l.circuit&&!l.sun&&!l.throughWater&&r>t&&t>b&&b>0&&a>b&&Math.abs(y)+a<h*.5)
      put(0,r,t,h,y,b,a)
      continue
    }
    if(l.sunBlock){
      const [x,y,z,r,h,b]=l.sunBlock
      // Use the same payload as an aperture. Min Y before max Y
      // keeps the underwater path inactive for a solid.
      put(l.sunPower??3.15,x,r,z,b,y,h)
      continue
    }
    const tank=l.throughWater
    put(l.sunPower??3.15,...(tank?[tank.l,tank.r,tank.t,tank.b,tank.level,tank.bottom]:[0,0,0,0,0,0]))
  }
  // Opaque curved geometry is still parametrized by the six oriented
  // charts. Visibility rays, however, hit the actual triangle silhouette.
  ints(num)
  const point=new V()
  for(const p of curves){
    const g=p.geometry,position=g.attributes.position,ix=g.index
    const n=ix?.count??position.count
    assert.equal(n%3,0)
    for(let i=0;i<n;i+=3){
      ints(p.chart,g.userData.lightFace??-1)
      for(let k=0;k<3;k++){
        point.fromBufferAttribute(position,ix?ix.getX(i+k):i+k).applyMatrix4(p.original)
        put(point.x,point.y,point.z)
      }
    }
  }
  for(const boxes of canopies){
    ints(boxes.length)
    for(const box of boxes)put(...box)
  }
  assert.equal(ofs,raw.length)
  return raw
}
