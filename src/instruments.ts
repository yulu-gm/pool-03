import * as T from 'three'
import type { V } from './plan'
import type { Uniforms } from './workshop'
import { indoorLight } from './reflections'

// A real cover in front of the hand. Keep it on the normal transparency
// pass, so a moving hand, the dial paper and the rim retain depth order.
export function crystal(u: Uniforms) {
  const disc = new T.CircleGeometry(1, 48)
  const mat = new T.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
     varying vec3 N,P;
     varying vec2 face;
     void main(){
        face=uv*2.-1.;
        // Shallow, slightly convex moulded glass.
        vec3 n=normalize(vec3(face*.084,1.));
        N=normalize(mat3(modelMatrix)*n);
        P=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
     }`,
    fragmentShader:
      indoorLight +
      /* glsl */ `
     uniform sampler2D tSteel;
     uniform float flash;
     uniform vec3 beamOrigin,beamDir;
     varying vec3 N,P;
     varying vec2 face;
     void main(){
        vec3 v=normalize(cameraPosition-P),n=normalize(N);
        vec3 r=reflect(-v,n);
        float smudge=texture2D(tSteel,face*.187+vec2(.064,.51)).g;
        float edge=pow(1.-max(.0,dot(v,n)),4.);
        vec3 room=localGlint(P,r,.521+smudge*.882);
        float f=.043+.377*edge+.046*smudge;
        vec3 bulb=beamOrigin-P;
        float point=max(.0,dot(normalize(bulb+vec3(.0,.061,.061)),r));
        float beam=flash*pow(max(.0,dot(-beamDir,v)),33.)/(.54+dot(bulb,bulb));
        vec3 lamp=vec3(1.,.922,.794)*beam*(pow(point,1807.)*2.87+smudge*pow(point,96.)*.52);
        vec3 tint=vec3(.067,.083,.079)*(.41+.882*smudge);
        gl_FragColor=vec4(room+tint+lamp,f);
     }`,
  })
  return (parent: T.Matrix4, p: V, r: number) => {
    const window = new T.Mesh(disc, mat)
    window.position.set(...p)
    window.scale.setScalar(r)
    window.applyMatrix4(parent)
    return window
  }
}
