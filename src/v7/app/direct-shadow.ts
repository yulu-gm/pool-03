export const directShadow=/* glsl */`
// Daylit floors reserve the auxiliary channel for *direct* solar
// irradiance. Attenuate it with PCF over the photographer's silhouette.
// Sky illumination, wall bounce, fluorescent and emergency lamps survive.
float maskSample(vec2 st,float z){
  vec4 tap=textureLod(tBanks,st,0.);
  return tap.a*smoothstep(.0012,.0033,z-tap.r/max(.001,tap.a));
}
float eclipse(float beam,vec3 receiver){
  if(abs(solar)!=1.||beam*solar<.01)return 0.;
  vec3 shadow=(sunPV*vec4(receiver,1.)).xyz*.5+.5;
  if(any(greaterThan(abs(shadow.xy-.5),vec2(.496)))||shadow.z<.196)return 0.;
  float spread=.0013+.00465*1.6*max(.0,shadow.z-.5);
  vec2 u=vec2(spread*.9239,spread*.38268),v=vec2(-u.y,u.x);
  float sum=maskSample(shadow.xy,shadow.z)*2.;
  sum+=maskSample(shadow.xy+u,shadow.z)+maskSample(shadow.xy-u,shadow.z);
  sum+=maskSample(shadow.xy+v,shadow.z)+maskSample(shadow.xy-v,shadow.z);
  return abs(beam)*sum/6.;
}
`

// Half-width in metres of the sun's orthographic camera.
export const halfShadow=1.375
export const reflectedShadow=/* glsl */`
float disc(vec2 st,float z,float lod){
  if(any(greaterThan(abs(st-.5),vec2(.5))))return .0;
  // The R channel stores depth times coverage. Divide only after
  // averaging the lit solid angle. Transparent gaps stay transparent.
  vec4 tap=textureLod(tBanks,st,lod);
  return tap.a*smoothstep(.0012,.0033,z-tap.r/max(.001,tap.a));
}
float waveEclipse(float beam,vec3 hit,float distance,float elevation){
  if(solar!=1.)return 0.;
  vec3 shadow=(sunPV*vec4(hit,1.)).xyz*.5+.5;
  // The return solve samples normals with .0315 rad RMS on each axis.
  // Reflection doubles the angle. In the shadow camera the transverse
  // component is foreshortened by the sine of the solar elevation.
  float sigma=.063*distance/${(halfShadow*2).toFixed(3)};
  float across=max(.002,sigma*elevation);
  vec2 dv=vec2(.0,.64*sigma);
  if(abs(shadow.x-.5)>.5+across||abs(shadow.y-.5)>.51+2.*sigma||shadow.z<.196)return 0.;
  float lod=log2(max(1.,2.76*across*float(textureSize(tBanks,0).x)));
  float cover=.25*disc(shadow.xy,shadow.z,lod);
  for(int k=-3;k<=3;k++){
    if(k==0)continue;
    float weight=abs(k)==1?.209:abs(k)==2?.114:.052;
    cover+=weight*disc(shadow.xy+float(k)*dv,shadow.z,lod);
  }
  return beam*cover;
}
`
