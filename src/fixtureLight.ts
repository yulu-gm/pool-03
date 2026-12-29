import { wallLamp } from './lampProfile'

// The lamp fabric is backlit. Use the same radii and the same offset of
// the light inside the shade as the offline pass. Filter the folds before
// the camera moves far enough down the hall for them to alias.
export const fixtureLight = /* glsl */ `
const float lowerRadius=${wallLamp.hem};
const float upperRadius=${wallLamp.hem * wallLamp.taper};
const float textileHeight=${wallLamp.height};
vec3 pleats(vec2 uv, vec3 tint, vec3 p, vec3 n, vec3 v){
  float h=uv.y;
  float r=mix(lowerRadius,upperRadius,h);
  float y=textileHeight*(h-.5)-${wallLamp.bulbOffset};
  float slope=(lowerRadius-upperRadius)/textileHeight;
  float inv=inversesqrt(r*r+y*y+.0019);
  float incident=(r+slope*y)*inv;
  float power=.136+.0153*incident*inv*inv;
  vec2 cloth=vec2(uv.x*.746,uv.y*textileHeight);
  vec3 yarn=texture2D(tField,cloth*vec2(13.2,39.7)).rgb;
  vec3 stains=texture2D(tField,p.xy*1.846+p.z*.8).rgb;
  float warp=texture2D(tField,cloth*vec2(23.9,1.394)).g;
  float phase=48.*uv.x;
  float pixel=fwidth(phase);
  float resolved=1.-smoothstep(.17,.91,pixel);
  float angle=6.283185*(phase+.028*(warp-.5));
  float density=cos(angle)+.224*sin(2.*angle);
  float side=step(1.,tint.r);
  float shadow=(1.-.679*side)*resolved;
  float rib=1.+shadow*(.283*density+.229*(warp-.5));
  float border=min(h,1.-h);
  float tape=1.-smoothstep(.044,.056,border);
  float piping=1.-smoothstep(.002,.005+.45*fwidth(h),abs(border-.047));
  float seam=1.-smoothstep(.002,.007+.27*fwidth(uv.x),abs(uv.x-.293));
  float web=1.-smoothstep(.003,.016,abs(fract(6.*uv.x+.25)-.5));
  float lining=1.-.51*tape-.322*piping-.23*seam-.091*web*resolved;
  float soil=smoothstep(.49,.783,.37*yarn.g+.49*stains.g+.229*warp+.137*tape);
  float gauze=1.+.279*(yarn.r-.5)+.166*(stains.b-.5);
  float oblique=.627+.373*sqrt(sat(dot(v,n)));
  return tint*power*(.744+.099*side)*oblique*lining*gauze*rib*
         (1.-soil*vec3(.16,.26,.41))+.132*torch(p,n);
}
// A sconce seen from its own mounting plate subtends most of the view.
// Resolve the broad image of the nearest lampshade in the metal rather
// than applying the distant point approximation to its own mounting.
vec3 bracket(vec3 p,vec3 n,vec3 v,vec2 uv,vec3 base,vec3 light,bool plate) {
  bool lobby=p.z>30.&&p.z<40.7;
  bool facing=p.z<27.97||p.z>40.7;
  float start=facing?12.83:10.57;
  vec3 centre=vec3(start+7.36*round((p.x-start)/7.36),2.001,p.z>40.7?41.289:facing?26.591:29.352);
  if(lobby)centre=vec3(32.356,2.131,p.z<35.?32.42:38.22);
  vec3 d=centre-p;
  vec2 mill=vec2(p.x+.649*p.z,p.y-.283*p.z);
  vec3 oxide=texture2D(tField,mill*vec2(4.38,6.41)).rgb;
  float buff=texture2D(tField,mill*vec2(5.6,56.44)).g;
  float turn=texture2D(tField,uv*vec2(.17,11.538)).r;
  float verdigris=smoothstep(.433,.759,.421*oxide.r+.372*oxide.b+.301*buff);
  float age=sat(.257+.817*verdigris+.134*(turn-.5)+.086*(buff-.5));
  n=normalize(n+(.038+.085*age)*(oxide-.5)+vec3(.0,.048*(buff-.5),.0));
  float rough=.259+.198*age+.076*float(plate);
  vec3 rv=reflect(-v,n);
  float reach=max(0.,dot(rv,d));
  vec3 q=rv*reach-d;
  float radius=mix(lowerRadius,upperRadius,sat(.5+q.y/textileHeight));
  float side=length(q.xz)-radius;
  float offset=abs(q.y)-.5*textileHeight;
  float blur=.006+rough*rough*(.12+2.2*reach);
  float aperture=1.-smoothstep(-blur,blur,max(side,offset));
  float centreLeak=smoothstep(.04,.126,reach);
  float cut=smoothstep(-.017,.024,dot(n,d));
  float scatter=1./(1.+96.*blur*blur);
  vec3 shade=vec3(.417,.283,.133)*aperture*cut*scatter*centreLeak;
  vec3 room=lobby?vec3(.044,.031,.027):elevation(p,rv,false,1.13+3.74*rough);
  vec3 incoming=mix(.117*min(light,vec3(.41)),room,.798*step(.5,elevationReady));
  if(!lobby){
    vec3 dome=nearestDome(p.x,p.z<35.);
    vec3 path=vec3(dome.x,2.927,dome.y)-p;
    incoming+=specLamp(path,n,v,rough,.275,vec3(.478,.387,.265))*dome.z;
  }
  vec3 f0=mix(vec3(.58,.392,.192),vec3(.184,.131,.093),age);
  vec3 f=mix(f0,vec3(.79),pow(1.-sat(dot(n,v)),5.));
  vec3 scuffed=base*(.064+.132*age)*light;
  return scuffed+f*(incoming+shade)*(.784+.506*buff+.135*(turn-.5));
}
`
