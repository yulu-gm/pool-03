// Three-dimensional mean radiance near the vents. Four bilinear XZ
// slices share one row, the first and last texel are half a cell inside.
// Stop at the actual boundary, even for a camera looking in from a flight.
export const suspendedLight=/* glsl */`
uniform vec4 airLo,airSpan;
uniform float extinction;
vec3 airAt(vec3 t){
  vec3 cell=clamp(t*vec3(128.,4.,airSpan.w),vec3(.5),vec3(127.5,3.5,airSpan.w-.5));
  float layer=cell.y-.5;
  float row=cell.z+airLo.w;
  vec2 first=vec2(cell.x+128.*floor(layer),row);
  vec2 last=vec2(cell.x+128.*ceil(layer),row);
  vec2 size=1./vec2(textureSize(tGloss,0));
  vec4 r=mix(textureLod(tGloss,first*size,.0),textureLod(tGloss,last*size,.0),fract(layer));
  vec4 light=r*vec4(2.,2.,2.,255./180.)-vec4(.0,.0,.0,1./180.);
  light*=light;
  return light.rgb*branch[0]+vec3(1.,.66,.39)*light.w*branch[7];
}
vec3 airPath(vec3 colour,vec3 p,vec3 d,float len){
  if(extinction<=.0||len<.25)return colour;
  vec3 a=(p-airLo.xyz)/airSpan.xyz;
  vec3 dir=d/airSpan.xyz;
  vec3 inv=1./mix(vec3(1e-7),dir,greaterThan(abs(dir),vec3(1e-7)));
  vec3 t0=-a*inv,t1=(1.-a)*inv;
  vec3 start=min(t0,t1),stop=max(t0,t1);
  float near=max(.0,max(start.x,max(start.y,start.z)));
  float far=min(1.,min(stop.x,min(stop.y,stop.z)));
  if(far<=near)return colour;
  const int steps=6;
  float width=(far-near)/float(steps);
  float travel=width*len;
  float tau=min(.18/float(steps),extinction*travel);
  float transparency=exp(-tau);
  // Extinction at the surface, isotropic single scattering towards the
  // camera. Correct slab summation for a spatially varying source term.
  vec3 point=a+dir*(near+.5*width);
  for(int i=0;i<steps;i++){
    vec3 source=airAt(point);
    colour=colour*transparency+source*(.914*(1.-transparency));
    point+=dir*width;
  }
  return colour;
}
`
