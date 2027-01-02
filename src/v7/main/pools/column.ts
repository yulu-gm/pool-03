import {waters,sunDir,extinction03} from './data'

const {l,r,t,b}=waters.sun
const fixed=(x:number)=>x.toFixed(5)
// Both the ray crossing at the surface and the projected light on
// the floor use the same folded strip with independent gutters.
export const projectedPool=/* glsl */`
vec4 sample03(vec2 uv){
  vec2 q=uv*vec2(510.,320.);
  float band=min(3.,floor(q.y/80.));
  q+=vec2(512.,-80.)*band+1.;
  vec2 size=vec2(textureSize(tLight,0));
  return textureLod(tLight,vec2(.0,1.-returnBand)+q/size,0.);
}
`
export const poolBed=/* glsl */`
${projectedPool}
float ceramic03(vec2 metre){
  vec2 uv=(metre-vec2(${fixed(l)},${fixed(t)}))/vec2(${fixed(r-l)},${fixed(b-t)});
  return max(.0,(255.*sample03(clamp(uv,.0,1.)).a-1.)/254.);
}
`
// A static flat-water entry field sampled along the moving transmitted ray.
// The affine map includes the reflected X axis of P−1. The vertical part
// of the submerged solar direction comes from Snell, never the air angle.
export const poolRadiance=/* glsl */`
${projectedPool}
const vec3 sun03=normalize(vec3(${sunDir.map(fixed)})*vec3(-1.,1.,1.));
const vec3 sigma03=vec3(${extinction03});
vec2 aperture03(vec2 metre,vec2 surfacePoint,vec3 world){
  vec2 uv=(metre-vec2(${fixed(l)},${fixed(t)}))/vec2(${fixed(r-l)},${fixed(b-t)});
  if(min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y))<.0)return vec2(0.);
  vec2 rays=sample03(uv).gb;
  // The operator can intercept the path from pane to water. The
  // projected diffuse sky in blue is deliberately unaffected.
  vec2 offset=(metre-surfacePoint)*vec2(-1.,1.);
  rays.x-=eclipse(rays.x,world+vec3(offset.x,.0,offset.y));
  return vec2(max(.0,rays.x),rays.y*rays.y);
}
vec3 column03(vec3 base,vec3 T,float distance,vec2 here,vec3 world,vec2 window){
  vec3 S=-refract(-sun03,vec3(0.,1.,0.),.7502);
  float k=-T.y/S.y;
  vec2 march=(T.xz+S.xz*k)*vec2(-1.,1.)*distance;
  // Three equal optical intervals. Compute the air entry point for each
  // midpoint at its actual depth. A jamb shadows only the part it covers.
  float a=aperture03(here+march*(1./6.),here,world).x;
  float b=aperture03(here+march*.5,here,world).x;
  float c=aperture03(here+march*(5./6.),here,world).x;
  vec3 stepLoss=exp(-sigma03*(1.+k)*(distance/6.));
  vec3 step2=stepLoss*stepLoss;
  vec3 beam=stepLoss*(a+step2*(b+step2*c))*(distance/3.);
  // Independent spectral absorption and in-scattering. The light
  // integrates to zero where the eye ray touches a submerged edge.
  vec3 through=exp(-sigma03*distance);
  vec3 diffuse=(1.-through)/sigma03;
  vec3 fill=vec3(.0035,.034,.045)+vec3(.036,.195,.258)*window.y;
  vec3 scatter=vec3(.019,.089,.087)*beam+fill*diffuse;
  return base*through+scatter;
}
`
