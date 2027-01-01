// The large processional mask and the smaller runner's mask share a mould.
// Work in mould coordinates so the wear follows the cast and its movements.
export const porcelain=/* glsl */ `
float crazing(vec2 p) {
  vec2 cell=floor(p), local=fract(p);
  float first=4.,second=4.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++) {
    vec2 neighbour=vec2(float(x),float(y));
    vec2 s=cell+neighbour;
    vec2 jitter=vec2(rand(s),rand(s+vec2(17.3,11.8)));
    vec2 d=neighbour+.095+.81*jitter-local;
    float dist=dot(d,d);
    second=min(second,max(first,dist));
    first=min(first,dist);
  }
  float gap=sqrt(second)-sqrt(first);
  return line(gap,.018)*(1.-smoothstep(.153,.37,length(fwidth(p))));
}
void glaze(inout vec3 albedo,inout vec3 n,inout float gloss,inout float rough) {
  vec3 p=moving;
  vec2 q=vec2(.418*atan(p.x,max(.059,p.z+.143)),p.y);
  vec3 marks=grit(q*.92), grain=grit(q*5.29+marks.xy*.068);
  vec2 hair=grit(q*vec2(23.7,6.2)+grain.rg*.15).rg;
  float fine=crazing(q*vec2(15.93,18.77)+marks.rg*.25+grain.rg*.092+hair*.024);
  float crazed=smoothstep(-.172,.197,.76*marks.r+.55*marks.g+.42*grain.g);
  // Old wax settles into the eye rims, below the nose and in the pale
  // channel round the mouth. The cheeks have been polished in handling.
  vec2 a=vec2(abs(p.x),p.y);
  float nearEye=length((a-vec2(.131,.041))/vec2(.106,.079));
  float underNose=length((a-vec2(.016,-.118))/vec2(.081,.03));
  float lowerLip=length((a-vec2(.051,-.196))/vec2(.104,.046));
  float dirt=.47*(1.-smoothstep(.71,1.46,nearEye))+
    .47*(1.-smoothstep(.56,1.42,underNose))+.37*(1.-smoothstep(.394,1.17,lowerLip));
  float side=smoothstep(.23,.341,a.x+.019*grain.r);
  float edge=smoothstep(.246,.329,-p.y-.075*marks.g);
  float knick=smoothstep(.196,.358,.67*grain.g+.287*hair.x+.41*marks.g);
  float scrape=smoothstep(.273,.452,hair.y+.28*grain.g+.44*marks.r);
  // One deep repaired fracture runs from the brow towards the jaw.
  float split=line(q.x-.183+.152*q.y+.013*marks.g+.007*grain.r+.002*hair.y,.0013);
  split*=smoothstep(-.244,-.112,q.y)*(1.-smoothstep(.196,.345,q.y));
  float amber=sat(.47*crazed+.78*side+.59*edge+.431*knick+.2*scrape);
  vec3 wash=mix(vec3(1.04,.992,.943),vec3(.88,.733,.556),amber);
  albedo*=wash*(1.+.169*marks.r+.128*grain.r+.143*hair.x);
  albedo*=1.-.52*dirt-.39*split-.39*fine*(.14+.86*crazed);
  float exposed=knick*sat(.84*edge+side+.464*split);
  albedo=mix(albedo,vec3(.264,.118,.046),exposed*.794);
  albedo+=vec3(.076,.062,.044)*scrape;
  float wear=sat(amber*.39+fine*.37+exposed+.147*scrape);
  n=normalize(n+.022*grain+.047*marks+.018*vec3(hair,split));
  gloss=.123-.081*wear;
  rough=.861+1.68*wear;
}
`
