import * as T from 'three'
import type { Uniforms } from './workshop'
import { VALVE } from './annex'
import { seeded } from './workshop'

export function mistJet(u: Uniforms) {
  const geometry = new T.BufferGeometry(),
    rand = seeded(17385)
  const points: number[] = [],
    seed: number[] = []
  for (let i = 0; i < 241; i++) {
    points.push(VALVE[0] + 0.068, VALVE[1] + 0.07, VALVE[2] + 0.357)
    seed.push(rand(), rand(), rand(), i >= 160 ? 1 + rand() : rand())
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('seed', new T.Float32BufferAttribute(seed, 4))
  const mat = new T.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      attribute vec4 seed;
      uniform float time, steam, mirror, flash;
      uniform vec2 size;
      varying vec3 fog;
      void main(){
        bool jet=seed.w>=1.;
        float t=fract(time*(jet?1.446:(.335+.108*seed.x))+seed.z)*(jet?.057:1.);
        vec3 p=position;
        float reach=1.-exp(-3.2*t);
        p.x+=reach*(2.36+1.11*fract(seed.w));
        p.y+=2.13*t*t+(.012+1.127*t)*(seed.y-.5);
        p.z+=(.019+1.97*t)*(seed.x-.5)+sin(seed.z+6.3*t)*(.21*reach);
        vec4 v=modelViewMatrix*vec4(p,1.);
        float pixels=(.069+1.93*t)*size.y*projectionMatrix[1][1]/max(.28,-2.*v.z);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(pixels,1.,418.);
        float f=jet?.53*(1.-smoothstep(.006,.057,t)):smoothstep(.0,.013,t)*(1.-smoothstep(.34,.94,t));
        fog=vec3(seed.w,t,f*steam*smoothstep(.133,.721,-v.z)*(.072+.077*flash));
      }
   `,
    fragmentShader: /* glsl */ `
      varying vec3 fog;
      uniform sampler2D tField;
      void main(){
         vec2 c=gl_PointCoord-.5;
         float body=1.-smoothstep(.0,.49,length(c));
         float cloud=texture2D(tField,c*.262+fog.x+fog.y*.11).r;
         gl_FragColor=vec4(.413,.327,.216,body*fog.z*cloud);
      }
   `,
  })
  const steam = new T.Points(geometry, mat)
  steam.frustumCulled = false
  return steam
}
