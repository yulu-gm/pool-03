import * as T from 'three'
import type { Uniforms } from './workshop'
import { seeded } from './workshop'

export function mistJet(u: Uniforms) {
  const geometry = new T.BufferGeometry(),
    rand = seeded(17385)
  const points: number[] = [],
    seed: number[] = []
  for (let i = 0; i < 160; i++) {
    points.push(40.02, 1.33, 17.74)
    seed.push(rand(), rand(), rand(), rand())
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
        float t=fract(time*(.335+.108*seed.x)+seed.z);
        vec3 p=position;
        float reach=1.-exp(-3.2*t);
        p.x+=reach*(2.36+1.11*seed.w);
        p.y+=2.13*t*t+(.027+.921*t)*(seed.y-.5);
        p.z+=(.074+1.97*t)*(seed.x-.5)+sin(seed.z+6.3*t)*.21;
        vec4 v=modelViewMatrix*vec4(p,1.);
        float pixels=(.134+1.7*t)*size.y*projectionMatrix[1][1]/max(.28,-2.*v.z);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(pixels,1.,418.);
        float f=smoothstep(.0,.041,t)*(1.-smoothstep(.34,.94,t));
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
