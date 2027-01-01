import * as T from 'three'
import { random } from '../../../galleria/kit'
import { byId } from '../plan'

export function motes(uniforms: Record<string,T.IUniform>) {
  const points = new T.BufferGeometry()
  const seed = random(474006)
  const xyz = []
  for (const id of ['foam','east','phone','prom','northWalk','books']) {
    const r = byId[id]
    for (let i=0; i<r.w*r.d*.41; ++i) {
      const x = r.x+(seed()-.5)*(r.w-.77), z = r.z+(seed()-.5)*(r.d-.74)
      xyz.push(x,.48+seed()*(id==='foam' ? 7.6 : 3.84),z)
    }
  }
  points.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  const dust = new T.Points(points,new T.ShaderMaterial({
    uniforms,
    transparent:true,
    depthWrite:false,
    toneMapped:false,
    blending:T.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform float time,mirroring,loss,clay;
      varying float alpha;
      void main(){
        float t=time*.38+position.z*.561;
        vec3 p=position+vec3(.172*sin(t)+.073*sin(t*1.75),.32*sin(.48*t+position.y),.241*cos(.72*t));
        vec4 view=modelViewMatrix*vec4(p,1.);
        float range=-view.z;
        float fringe=smoothstep(.28,1.9,range)*(1.-smoothstep(3.41,9.85,range));
        float pulse=.39+.57*max(.0,sin(.32*t+position.x));
        alpha=fringe*pulse*(1.-.77*loss)*(1.-mirroring)*(1.-clay);
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp(6.3/max(.12,range),1.2,4.);
      }
    `,
    fragmentShader: /* glsl */ `
      varying float alpha;
      void main(){
        float a=alpha*(1.-smoothstep(.06,.51,length(gl_PointCoord-.5)));
        gl_FragColor=vec4(.314,.343,.363,.53*a);
      }
    `,
  }))
  dust.name='M1 · return air'
  return dust
}
