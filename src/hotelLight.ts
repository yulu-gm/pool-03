// The hotel light map stores the indirect response. Evaluate the door
// reveals, roof trusses and shades in metres for both meshes and walls.
import { court } from './courtLayout'
import { roofGlass } from './roofGlass'
export const hotelLight =
  roofGlass +
  /* glsl */ `
bool inPassage(vec3 p) {
  return p.x>9.77&&p.x<50.11&&p.y>-.03&&p.y<3.165&&
    ((p.z>26.31&&p.z<29.95)||(p.z>40.69&&p.z<44.33));
}
float rectLight(vec2 p,vec2 r,float blur){
  vec2 d=r-abs(p);
  return smoothstep(-blur,blur,min(d.x,d.y));
}
float underBridge(vec3 p) {
  float h=max(.0,8.16-p.y);
  vec2 q=p.xz-vec2(.214,-.091)*h;
  float width=.086+.146*h;
  float middle=rectLight(q-vec2(15.445,35.505),vec2(5.075,1.335),width);
  float sides=rectLight(vec2(abs(q.x-15.445)-3.946,q.y-32.055),vec2(1.124,2.115),width);
  return smoothstep(.0,.071,h)*max(middle,sides);
}
// The truss and the milky wired glass are at different heights. Only
// the direct sun draws a hard shadow at the top of the shaft.
float clerestory(vec2 q,float blur) {
  vec2 bars=abs(fract(q/vec2(1.213,1.211)+.5)-.5)*vec2(1.213,1.211);
  float steel=1.-smoothstep(.062-blur,.068+blur,min(bars.x,bars.y));
  return rectLight(q,vec2(5.24,5.33),blur)*(1.-steel*(.91/(1.+blur*4.)));
}
vec3 wellSky(vec3 p,vec3 n){
  vec2 centred=p.xz-vec2(15.45,35.32);
  float h=26.36-p.y;
  vec2 direct=centred+h*toSun.xz/toSun.y;
  float hot=clerestory(direct,.021+.011*max(.0,h))*sat(dot(n,toSun));
  // Broad sky from the unobstructed bank of north lights. The crosswalk
  // blocks it on the paving and at the bottoms of the returns.
  vec2 slope=vec2(-.214,.091);
  vec2 q=centred+slope*h;
  float projected=clerestory(q,.033+.017*h);
  float skylight=rectLight(q-vec2(-2.29,.61),vec2(2.73,4.01),.091+.034*h);
  float beam=projected*(.21+.79*skylight);
  float overcast=.84-.41*smoothstep(1.,23.,h);
  float facing=sat(dot(n,normalize(vec3(slope.x,1.,slope.y))));
  float borrowed=.51*sat(n.y)+.14+.34*sat(-n.x+.47*n.z);
  float bounce=beam*overcast*(.92*facing+.36*borrowed);
  vec3 light=vec3(.936,1.102,1.248)*bounce;
  if(p.y<8.16)light*=1.-.92*underBridge(p);
  if(p.y<3.44) {
    vec2 delta=sign(centred)*vec2(${court.bollard},${court.lampZ})-centred;
    vec3 bulb=vec3(delta.x,${court.lampY}-p.y,delta.y);
    float r2=dot(bulb,bulb);
    float local=(1.-smoothstep(.06,2.72,r2))*sat(dot(n,bulb)/sqrt(.08+r2));
    light+=vec3(.247,.145,.059)*local/(.283+r2);
  }
  // The prism strip resolves into panes at the upper landing. The
  // silhouettes soften as they cross the lower floors.
  float band=roofBand(p);
  if(band>.0&&h>.0){
    vec2 proj=centred+redirect*h;
    float blur=.018+.0063*h;
    float bars=clerestory(proj,blur);
    float glass=.82+.24*noise2(proj*.427);
    float incidence=sat(dot(n,normalize(vec3(redirect.x,1.,redirect.y))));
    float source=band*bars*glass;
    float shadow=1.;
    // Reveal heads and intermediate ledges overhang the tiled returns.
    if(abs(n.y)<.27&&n.x+n.z<-.5){
      vec3 bay=windowAt(p);
      float course=mod(p.y,3.21);
      float head=mod(.114-course+3.21,3.21);
      float run=mod(.788-course+3.21,3.21);
      float offset=bay.x-run*(abs(n.z)>.5?.246:.271);
      bool present=abs(n.x)>.5||p.y>3.21;
      float sill=present?(1.-smoothstep(.862,1.033,abs(offset)))*(1.-smoothstep(.644,.943,run)):.0;
      float brow=1.-smoothstep(.452,.696,head);
      shadow=1.-.927*max(sill,brow);
    }
    if(p.y<.068){
      vec2 rel=vec2(abs(p.x-15.45)-${court.seat},p.z-35.38);
      shadow*=1.-.938*rectLight(rel-vec2(.115,.123),vec2(.347,1.142),.049);
    }
    light+=vec3(1.03,.942,.749)*source*(2.69*incidence*shadow+.074);
  }
  return light+hot*vec3(2.53,2.34,1.871);
}
// Source centres follow the four runs of sconces in buildAnnex.
// No spill from missing fixtures in the reception and mechanical bays.
vec3 passageLight(vec3 p,vec3 n) {
  bool north=p.z<35.;
  float s=north?1.:-1.;
  float depth=north?29.94-p.z:p.z-40.70;
  float dx=p.x-(north?15.38:19.06);
  vec3 light=vec3(.0);
  if(abs(dx)<5.){
    float t=max(.0,depth);
    float soft=.023+.128*t;
    vec2 ray=vec2(-.303*s,.602);
    vec2 a=vec2(dx,p.y-1.218)+ray*t;
    vec2 b=a-ray*min(t,.32);
    vec2 halfDoor=vec2(.862,1.207);
    float opening=min(rectLight(a,halfDoor,soft),rectLight(b,halfDoor,soft));
    float fall=1./(1.+.111*t*t);
    vec3 key=normalize(vec3(ray,s));
    float beam=opening*fall*max(.0,dot(n,key));
    vec3 delta=vec3(-dx,1.671-p.y,t*s);
    float area=1./(1.+.52*dx*dx+.186*t*t);
    float sky=area*(.14+.83*max(.0,dot(n,delta/max(.15,length(delta)))));
    sky*=1.-.68*smoothstep(2.29,3.16,p.y);
    light+=vec3(.61,.894,1.26)*(1.12*beam+.503*sky)*smoothstep(-.02,.19,depth);
  }
  float wall=north?(p.z<27.97?26.34:29.603):41.038;
  float signZ=wall<27.?1.:north?-1.:1.;
  float index=clamp(floor((p.x-11.7-signZ*1.13)/7.36+.5),.0,4.);
  float offset=p.x-(11.7+index*7.36+signZ*1.13);
  float dz=signZ*(p.z-wall);
  if(abs(offset)<1.78&&dz<1.49&&dz>-.036&&
    (north?(index!=2.&&(signZ<.0||index!=4.)):(index!=1.&&index!=2.))){
    vec3 d=vec3(-offset,2.001-p.y,signZ*(.251-dz));
    float radius2=dot(d,d);
    float axis=abs(d.y)*inversesqrt(radius2+.0001);
    float cone=smoothstep(.45,.86,axis);
    float fade=sat(1.-radius2/2.39);
    float shade=(.128+(d.y<.0?1.56:1.23)*cone);
    float incident=sat(dot(n,d)*inversesqrt(radius2+.018));
    float arm=exp(-sq(offset/(.036+.117*abs(d.y))))*smoothstep(.12,.484,d.y);
    light+=vec3(1.,.613,.293)*(.53*shade*(.23+.77*incident)/(radius2+.127))*
      fade*fade*(1.-.483*arm);
    // The shade is open at both ends. A diffuse patch on the ceiling
    // reaches out from the cove and a wider one grazes the runner.
    float side=smoothstep(-.036,.016,dz)*(1.-smoothstep(1.26,1.48,dz));
    vec2 patchAt=vec2(offset,dz-.337);
    float spread=dot(patchAt,patchAt);
    float overhead=max(.0,-n.y)*exp(-spread*1.864)*smoothstep(2.77,3.14,p.y);
    float foot=max(.0,n.y)*exp(-spread*1.22)*(1.-smoothstep(.16,.94,p.y));
    light+=vec3(1.,.611,.243)*side*(.291*overhead+.125*foot);
  }
  // A little green fluorescent spill from the mechanical room. Both
  // edges of its steel frame cut into the light on the carpet.
  if(north&&p.x>39.4&&p.x<45.91){
    float reach=p.z-26.32;
    float lateral=p.x-42.62;
    vec2 beam=vec2(lateral+.17*reach,p.y+.76*reach-1.217);
    float gate=rectLight(beam,vec2(1.064,1.185),.049+reach*.295);
    vec3 normalRay=normalize(vec3(-lateral,1.68-p.y,-reach-.34));
    light+=vec3(.217,.32,.334)*gate*sat(dot(normalRay,n))/(1.+.252*reach*reach);
  }
  return light;
}
// Two fixtures step back over the lobby. Use the same centres for
// the dirt above the glass, the pool on the floor and brass highlights.
vec3 nearestDome(float x, bool front) {
  float i=clamp(round((x-11.78)/4.54),0.,8.);
  if(x>22.275&&x<26.865)return vec3(23.69,front?27.72:42.92,1.);
  if(x>=26.865&&x<32.26)return vec3(30.04,front?27.72:42.92,1.);
  float power=i==5.||(i==2.&&front)?.31:1.;
  return vec3(11.78+i*4.54,front?28.:42.6,power);
}
// Reflected strips on the door furniture travel in the opposite
// direction to the shoulder camera. They do not emit diffuse light.
vec3 hardwareImage(vec3 p,vec3 ray,float gloss){
  bool front=p.z<35.;
  float travel=(2.946-p.y)/max(.016,ray.y);
  vec2 hit=p.xz+travel*ray.xz;
  vec3 dome=nearestDome(hit.x,front);
  float lamp=dome.z*(1.-smoothstep(.17,.34+(.19-.128*gloss)*abs(travel),
            length(hit-dome.xy)));
  if(travel<.0||ray.y<.016)lamp=.0;
  vec3 warm=vec3(1.29,.876,.427)*lamp/(1.+abs(travel)*.436);
  if(p.x<23.4){
    float t=abs((front?29.68:40.93)-p.z)/max(.01,abs(ray.z));
    vec2 wall=p.xy+t*ray.xy-vec2(front?15.38:19.06,1.218);
    float opening=rectLight(wall,vec2(.845,1.179),.132+.083*t);
    if((front?ray.z:-ray.z)>.035)warm+=opening*vec3(.292,.384,.461);
  }
  return warm;
}
vec3 hotelBounce(vec3 p,vec3 b){
  if(court(p)){
    float height=smoothstep(1.6,22.1,p.y);
    float foot=1.-.342*underBridge(p);
    return b*mix(vec3(.319,.347,.391),vec3(.834,.883,.931),height)*foot;
  }
  if(inPassage(p)){
    float row=p.z<35.?28.:42.6;
    vec3 dome=nearestDome(p.x,p.z<35.);
    vec2 d=p.xz-dome.xy;
    float pool=dome.z*exp(-.64*dot(d,d));
    float transition=smoothstep(.0,.59,abs(p.z-row)-1.19);
    float warm=mix(.453+.688*pool,.544,transition);
    warm=mix(warm,.647+.283*pool,smoothstep(20.61,21.78,p.x)*(1.-smoothstep(32.04,33.36,p.x)));
    return b*warm*vec3(.835,.933,1.043);
  }
  return b;
}
`
