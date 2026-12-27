// Packed six-lobe volume. The same room lighting reaches dry fittings and dust.
export const bounce = /* glsl */ `
uniform sampler2D tProbes;
vec3 bandAt(vec2 p,float band,vec3 n){
 vec2 u=p+vec2(0.,band/11.);
 vec3 k=mix(vec3(1.,3.,5.),vec3(0.,2.,4.),step(vec3(0.),n))*(1./6.);
 vec3 x=texture2D(tProbes,u+vec2(k.x,.0)).rgb;
 vec3 y=texture2D(tProbes,u+vec2(k.y,.0)).rgb;
 vec3 z=texture2D(tProbes,u+vec2(k.z,.0)).rgb;
 vec3 w=n*n;
 return ((exp2(x*8.)-1.)*w.x+(exp2(y*8.)-1.)*w.y+(exp2(z*8.)-1.)*w.z)/30.;
}
vec3 diffuseAt(vec3 pos,vec3 normal){
 vec2 c=clamp((pos.xz+vec2(10.33,56.))*1.5,vec2(.0),vec2(110.,151.));
 vec2 uv=(c+.5)/vec2(666.,1672.);
 float h=pos.y;
 float band=clamp((h-.18)/.85,0.,1.)+clamp((h-1.03)/.84,0.,1.)+clamp((h-1.87)/.81,0.,1.)+clamp((h-2.68)/1.18,0.,1.)+clamp((h-3.86)/.66,0.,1.)+clamp((h-4.52)/1.41,0.,1.)+clamp((h-5.93)/1.22,0.,1.)+clamp((h-7.15)/1.43,0.,1.)+clamp((h-8.58)/1.34,0.,1.)+clamp((h-9.92)/1.12,0.,1.);
 vec3 a=bandAt(uv,floor(band),normal);
 vec3 b=bandAt(uv,min(10.,floor(band)+1.),normal);
 return mix(a,b,fract(band));
}
`
