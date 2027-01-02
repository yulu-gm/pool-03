import {DataUtils,Vector3} from 'three'

// Decals do not have a box bevel. Reuse those four 16-bit words for
// dU/dP and dV/dP in tangent coordinates, both in atlas UV per metre.
// Compute these *after* floor mirroring, print packing and UV rounding.
// The frame follows the tangent plane on turned sleeves and on flat stock.
export function decalFrame(x:Float32Array,n:Int8Array,uv:Uint16Array,ix:Uint16Array|Uint32Array,
  target:Uint16Array,first:number,last:number,begin:number,end:number){
  const field=new Float32Array((last-first)*6)
  const weights=new Float32Array(last-first)
  const a=new Vector3(),b=new Vector3(),c=new Vector3(),normal=new Vector3()
  const du=new Vector3(),dv=new Vector3()
  for(let j=begin;j<end;j+=3){
    const i=ix[j],k=ix[j+1],l=ix[j+2]
    a.fromArray(x,3*i)
    b.fromArray(x,3*k).sub(a)
    c.fromArray(x,3*l).sub(a)
    normal.crossVectors(b,c)
    const area=normal.length()
    if(area<1e-12)continue
    // Area weighting cancels the reciprocal area in the inverse metric.
    for(let k=j;k<j+3;k++)weights[ix[k]-first]+=area
    normal.multiplyScalar(1/(area*65535))
    du.crossVectors(c,normal)
    dv.crossVectors(normal,b)
    for(let axis=0;axis<2;axis++){
      const s=uv[2*k+axis]-uv[2*i+axis],t=uv[2*l+axis]-uv[2*i+axis]
      a.copy(du).multiplyScalar(s).addScaledVector(dv,t)
      for(let corner=j;corner<j+3;corner++){
        const h=(ix[corner]-first)*6+3*axis
        field[h]+=a.x;field[h+1]+=a.y;field[h+2]+=a.z
      }
    }
  }
  const half=DataUtils.toHalfFloat
  for(let i=first;i<last;i++){
    const k=i-first,w=1/Math.max(1e-12,weights[k])
    normal.fromArray(n,3*i).normalize()
    du.fromArray(field,k*6).multiplyScalar(w).projectOnPlane(normal)
    dv.fromArray(field,k*6+3).multiplyScalar(w).projectOnPlane(normal)
    // Reconstruct this frame from the very same packed normal in the
    // vertex program. A draped sheet can shear its two UV axes.
    if(Math.abs(n[3*i+1])<100)a.set(0,1,0)
    else a.set(1,0,0)
    b.crossVectors(a,normal).normalize()
    c.crossVectors(normal,b)
    const q=4*i
    target[q]=half(du.dot(b));target[q+1]=half(du.dot(c))
    target[q+2]=half(dv.dot(b));target[q+3]=half(dv.dot(c))
  }
}
