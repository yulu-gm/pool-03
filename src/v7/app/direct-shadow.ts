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
  // At a low incidence the mirror point shifts several metres across
  // the pool. Integrate nine elevation slices of the same uniform disk
  // of slopes as reflectedSun(). Test the blocker at each displaced
  // point's actual depth. The flat-water test lets the operator cast a
  // shadow from behind the mirror point, especially near the sill.
  if(elevation<.19){
    if(abs(shadow.x-.5)>.5+2.*across||shadow.y<-.02-2.*sigma)return 0.;
    float cover=0.,integral=0.;
    for(int j=-4;j<=4;j++){
      float v=float(j)*(4./9.);
      float chord=sqrt(1.-v*v*.25);
      float down=elevation+v*.063;
      if(down<=.025)continue;
      float ratio=elevation/down;
      float dy=v*sigma*ratio;
      // Shadow camera spans 2.75 m across and 4.4 m front to back.
      float z=shadow.z+dy*(0.625/elevation);
      float slope=.5*(elevation+down);
      float weight=chord*(slope/down)*(.0204+.9796*pow(1.-slope,5.));
      float width=2.76*across*ratio*(1.155*chord)*slope/elevation;
      float lod=log2(max(1.,width*float(textureSize(tBanks,0).x)));
      cover+=weight*disc(shadow.xy+vec2(0.,dy),z,lod);
      integral+=weight;
    }
    return beam*cover/max(.001,integral);
  }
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
