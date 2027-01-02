// The six faces of a static enclosure share tGloss with the near probes.
// Reproject the world hit, so a shared mullion stays put as the camera
// crosses a pane boundary. The three filters have half-texel guard bands.
export const roomShell=/* glsl */`
vec3 panelLobe(vec2 cell,vec2 uv,vec2 inv,float width){
  vec2 st=cell+clamp(uv*width,vec2(.5),vec2(width-.5));
  vec3 enc=textureLod(tGloss,st*inv,0.).rgb;
  return enc*enc*4.;
}
vec3 farPanel(vec3 p,vec3 r,float rough){
  vec3 farEdge=mix(boxMin,boxMax,step(vec3(0.),r));
  vec3 t=abs(farEdge-clamp(p,boxMin+.001,boxMax-.001))/max(abs(r),vec3(.00001));
  float travel=min(t.x,min(t.y,t.z));
  vec3 uvw=(p+travel*r-boxMin)/(boxMax-boxMin);
  float face;
  vec2 uv;
  if(t.x<=t.y&&t.x<=t.z){face=3.*step(0.,r.x);uv=uvw.yz;}
  else if(t.y<=t.z){face=1.+3.*step(0.,r.y);uv=uvw.zx;}
  else{face=2.+3.*step(0.,r.z);uv=uvw.xy;}
  vec2 inv=1./vec2(textureSize(tGloss,0));
  float footprint=rough*rough*travel*6.4;
  vec2 row=vec2(0.,boxRow);
  vec3 middle=panelLobe(row+vec2(84.*face,336.),uv,inv,84.);
  if(footprint<1.86){
    vec2 slot=168.*vec2(mod(face,3.),step(3.,face));
    return mix(panelLobe(row+slot,uv,inv,168.),middle,smoothstep(.31,1.86,footprint));
  }
  vec3 wide=panelLobe(row+vec2(42.*face,420.),uv,inv,42.);
  return mix(middle,wide,smoothstep(1.86,4.45,footprint));
}
`
