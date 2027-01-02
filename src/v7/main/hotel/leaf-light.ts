import {BufferGeometry,Float32BufferAttribute} from 'three'
import type {Kit,Surface} from '../../shared/kit'

// A dry leaf has one shadow silhouette, two cuticles and no light of its
// own. Approximate diffuse transmission through the lower epidermis by
// sampling the existing skylit face of the leaf's oriented light charts.
// The veins keep their own albedo, while zenith exposure falls on folded
// edges. Keep the reflected lobe on the true normal, even on the reverse.
export function foliage(b:Kit,g:BufferGeometry,top:Surface,angle=0){
  g.computeVertexNormals()
  b.mesh(g,0,0,0,top,angle)
  const back=g.clone(),ix=back.index!.array
  for(let j=0;j<ix.length;j+=3)[ix[j],ix[j+2]]=[ix[j+2],ix[j]]
  const {normal,color,uv}=back.attributes
  const tint=new Float32Array(normal.count*3)
  for(let j=0;j<normal.count;j++){
    const tilt=Math.max(0,normal.getY(j)),t=uv.getY(j)
    const cuticle=(.241+.293*tilt)*(.75+.25*t)
    tint[3*j]=color.getX(j)*cuticle*1.09
    tint[3*j+1]=color.getY(j)*cuticle
    tint[3*j+2]=color.getZ(j)*cuticle*.56
  }
  back.setAttribute('color',new Float32BufferAttribute(tint,3))
  back.computeVertexNormals()
  // BufferGeometry.clone shares userData. Do not redirect the top.
  back.userData={...g.userData,lightFace:2}
  b.mesh(back,0,0,0,{...top,rough:.76,shadow:false},angle)
}
