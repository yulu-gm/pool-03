import * as T from 'three'
import { fixtureLight } from './fixtureLight'
import { clothFinish } from './linenFinish'
import { verandaSurface, verandaGloss } from './veranda'
import { inInn, saveParts } from './innCharts'
import { sheetMetal } from './sheetMetal'
import { bounce } from './bounce'
import { castIron, chaseGlints } from './foundry'
import { organic, translucence } from './organic'
import { crystal } from './instruments'
import { contactAtlas } from './occlusion'
import { type Mark, printShop } from './print'
import { type Section, mould, shadows, contactMaterial } from './forms'
import { bundle, rounded } from './meshpack'
import type { V, Plan } from './plan'
import { furnitureAge, ironAge } from './patina'
import { enamelAge } from './enamel'
import { equipmentCharts } from './equipmentLight'
import { apparentPosition } from './water'
import { lightCommon } from './surfaces'
import { indoorLight } from './reflections'
import { wingLight } from './night'

export type Coating = number | V
export const pi = Math.PI
export const black = 0x272624,
  steel = 0x999892,
  gold = 0xd9a865,
  ink = 0x141511,
  ivory = 0xeee4cc,
  wood = 0x683d2b,
  red = 0xb33626
export const X: V = [0, 0, 0],
  Y: V = [0, 1, 0]
export const up: V = [-pi * 0.5, 0, 0]
export const dirZ: V = [pi * 0.5, 0, 0]
export const dirX: V = [0, 0, pi * 0.5]
export const palette = {
  paint: 0,
  metal: 1,
  oak: 2,
  decal: 3,
  backlit: 4,
  bulb: 5,
  rubber: 6,
  rust: 7,
  cloth: 8,
  latex: 9,
  string: 10,
  red: 11,
  marble: 12,
  fire: 13,
  brass: 14,
  hide: 15,
  serge: 16,
  porcelain: 17,
  eye: 18,
  grill: 19,
  louvre: 20,
  curtain: 21,
  frosting: 22,
  wax: 23,
  chipped: 24,
  print: 25,
  enamel: 26,
  abs: 27,
  lens: 28,
  paper: 29,
  live: 30,
  off: 31,
  litPrint: 32,
  verticalOak: 33,
  foliage: 34,
  vent: 35,
  wired: 36,
  tape: 37,
  pages: 38,
  clear: 39,
}
export type Uniforms = Record<string, T.IUniform>
export function seeded(s = 1453) {
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}

const vtx =
  apparentPosition +
  /* glsl */ `
attribute vec2 inn;
centroid varying vec3 wing;
uniform sampler2D tInn;
attribute vec3 pigment;
attribute float coating;
attribute vec4 equipment;
centroid varying vec3 P,N,col;
// A narrow cable can cover an MSAA sample without covering its pixel
// centre. Interpolate both the lightmap and its directional weight on
// the same covered sample as the surface normal.
centroid varying vec4 patchUV;
varying float m;
varying vec2 tc;
uniform float time;
void main(){
 vec3 p=position;
 vec3 n=normal;
 #ifdef USE_INSTANCING
  p=(instanceMatrix*vec4(p,1.)).xyz;
  mat3 r=mat3(instanceMatrix);
  n=r*(n/vec3(dot(r[0],r[0]),dot(r[1],r[1]),dot(r[2],r[2])));
 #endif
 N=normalize((vec4(normalMatrix*n,0.)*viewMatrix).xyz);
 col=pigment;m=coating;tc=uv;patchUV=equipment;
 wing=vec3(inn-.5,inn.x>.5?-1.:-2.);
 if(inn.x<-.5)wing=(exp2(texelFetch(tInn,ivec2(abs(inn))-ivec2(1),0).rgb*9.)-1.)/32.;
 P=(modelMatrix*vec4(p,1.)).xyz;
 if(m>8.5&&m<10.5){
   float anchor=smoothstep(.99,2.162,P.y);
   P.xz+=vec2(.059*sin(time*.982+P.z*.28),.035*sin(time*1.43+P.x))*anchor;
 }
 if(m>12.5&&m<13.5){
   float lean=pow(max(.0,uv.y),2.);
   P.x+=lean*(.004*sin(time*15.+P.x*155.)+.002*cos(time*28.));
   P.y+=lean*.006*sin(time*16.+P.x*211.);
 }
 gl_Position=projectionMatrix*viewMatrix*vec4(throughSurface(P),1.);
}`

// The six directional irradiance values of each probe are packed horizontally.
// Z increases down the image. Vertical interpolation uses denser probes at eye level.
const frag =
  lightCommon +
  wingLight +
  indoorLight +
  fixtureLight +
  /* glsl */ `
centroid varying vec3 wing;
uniform sampler2D tGear,tSigns,tPaint,tPrint,tSteel,tWalnut;
uniform mat4 modelMatrix;
uniform float steam;
uniform vec2 transport;
uniform vec3 liftSignal;
uniform vec4 handShade;
// Project the moving rubber grip onto its own backplate. An area
// source has a wider penumbra the farther the grip swings from it.
float handleShadow(vec3 p,vec3 light,vec2 grip,vec2 span){
   if(p.z>=grip.y-.008||light.z<=grip.y+.018)return .0;
   float t=(grip.y-p.z)/(light.z-p.z);
   vec2 hit=mix(p.xy,light.xy,t)-vec2(.0,grip.x);
   vec2 edge=abs(hit)-vec2(.176,.032);
   vec2 softness=.004+t*span;
   vec2 mask=vec2(1.)-smoothstep(-softness,softness,edge);
   return mask.x*mask.y*.034/(.034+.57*softness.y);
}
float segment(vec2 p,vec2 size){
   vec2 s=abs(p)-size;
   return 1.-smoothstep(-.035,.049,max(s.x,s.y));
}
float ledGlyph(int digit,vec2 p);
float counter(vec2 tc){
   vec2 st=tc*vec2(7.,1.);
   int i=int(floor(st.x));
   float z=floor(transport.x);
   int hours=int(mod(floor(z/3600.),10.));
   int mins=int(mod(floor(z/60.),60.));
   int secs=int(mod(z,60.));
   int digit=i==0?hours:i==2?mins/10:i==3?mins%10:i==5?secs/10:secs%10;
   vec2 p=vec2(fract(st.x)-.5-.111*(st.y-.5),st.y-.5);
   if(i==1||i==4)return segment(vec2(p.x,abs(p.y)-.137),vec2(.067,.036));
   return ledGlyph(digit,p);
}
float ledGlyph(int digit,vec2 p){
   const int masks[10]=int[10](63,6,91,79,102,109,125,7,127,111);
   int flags=masks[digit];
   int y=(p.y>.193?1:p.y<-.193?8:64);
   int x=p.x>.0?(p.y>.0?2:4):(p.y>.0?32:16);
   float vertical=segment(vec2(abs(p.x)-.276,abs(p.y)-.184),vec2(.049,.136));
   float horizontal=segment(vec2(p.x,p.y-clamp(floor(p.y/.37+.5),-1.,1.)*.37),vec2(.214,.027));
   return max(horizontal*((flags&y)>0?1.:.006),vertical*((flags&x)>0?1.:.006));
}
centroid varying vec3 P,N,col;
centroid varying vec4 patchUV;
varying float m;
varying vec2 tc;
${bounce}
// Reflections of the nearest strip lights. Filter the outline at grazing
// angles and broaden it according to the finish on the object.
float strip(vec3 r,vec3 origin,vec2 halfSpan,float polish){
 // A reflection above a downlight cannot hit its emitting face. Negative
 // travel would also invert the blur bounds and make the falloff singular.
 if(r.y<.018||origin.y<=.0)return .0;
 float d=origin.y/r.y;
 vec2 gap=abs(d*r.xz-origin.xz)-halfSpan;
 float spread=.016+(1.007-min(1.,polish))*.117*d;
 return (1.-smoothstep(-spread*.62,spread,max(gap.x,gap.y)))/(1.+d*.27);
}
${chaseGlints}
float luminaires(vec3 r,float gloss){
 if(P.x>36.4&&P.z< -37.2){
    vec2 s=vec2(47.16-P.x,-47.63-P.z);
    return strip(r,vec3(s.x,3.52-P.y,s.y),vec2(.183,.769),gloss)
          +strip(r,vec3(s.x,3.52-P.y,s.y-4.704),vec2(.181,.774),gloss)
          +strip(r,vec3(s.x,3.52-P.y,s.y+4.277),vec2(.181,.774),gloss);
 }
 if(P.z< -30.&&P.x>36.4)
    return strip(r,vec3(47.16,2.472,-31.99)-P,vec2(.706,.074),gloss);
 return .0;
}
void main(){
 vec3 n=normalize(N);
 vec3 v=elevationReady<-.5?vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z):normalize(cameraPosition-P);
 if(clay>.5&&elevationReady>-.5&&(wing.z>-1.5||court(P)||inPassage(P))){
    if((m>2.8&&m<4.25)||abs(m-24.)<.23)discard;
    if(abs(m-5.)<.22||abs(m-41.)<.22||abs(m-86.)<.22||abs(m-166.)<.22){
      gl_FragColor=vec4(vec3(1.81),1.);return;
    }
    if(abs(m-85.)<.22||abs(m-145.)<.22){
      gl_FragColor=vec4(vec3(.056),1.);return;
    }
    if(wing.z>-1.5){
      vec3 irradiance=wing.z<-.5?hotelLux(wing.xy):wing;
      gl_FragColor=vec4(plaster(irradiance*failingTube(P)+torch(P,n)),1.);return;
    }
 }
 if(abs(m-166.)<.22){
    gl_FragColor=vec4(airOf(pleats(tc,col,P,n,v)*failingTube(P),P),1.);return;
 }
 if(abs(m-86.)<.25){
    vec3 centre=nearestDome(P.x,P.z<35.);
    vec2 delta=P.xz-centre.xy;
    float angle=atan(delta.y,delta.x);
    float radius=length(delta);
    float face=sat(dot(v,n));
    vec3 milky=texture2D(tField,P.xz*2.393).rgb;
    float band=abs(sin(radius*37.+.419*milky.g+sin(angle*5.)*.096));
    float vein=smoothstep(.736,.903,.53*milky.g+.42*band);
    float press=sin(angle*44.)*smoothstep(.142,.277,radius);
    float filament=.796+.171*sin(delta.x*18.)+.081*sin(delta.y*29.)+.084*milky.r;
    float opa=.949-.235*vein+.068*press-.146*pow(1.-face,3.);
    // Dust gets trapped in the cup and the guard sits just below it.
    // Keep the contact band legible even when the centre clips.
    float bead=min(abs(radius-.079),min(abs(radius-.167),abs(radius-.242)));
    float wire=radius*abs(sin(3.*(angle+.26-1.5707963)))/3.;
    float spread=clamp(fwidth(radius),.0005,.044);
    float edgeFade=1.-smoothstep(.006,.022,spread);
    float grit=.337+.823*milky.g;
    float collar=smoothstep(.19,.274,radius);
    float shade=.258*exp(-154.*bead)+.279*exp(-113.*wire)+.591*exp(-81.*abs(radius-.068));
    float lip=1.-grit*(.41*collar+.141*(1.-smoothstep(.061,.122,radius)));
    vec3 opal=col*(opa*filament)*(.472+.429*face)*lip*(1.-shade*edgeFade);
    opal*=1.-vec3(.04,.119,.201)*collar;
    gl_FragColor=vec4(opal*failingTube(P),1.);
    return;
 }
 if(m>86.5&&m<88.5){
   vec3 tint=texture2D(tPrint,tc).rgb;
   vec3 diffuse=hotelLux(wing.xy)+torch(P,n)+.001;
   vec3 r=reflect(-v,n);
   bool print=m>87.5;
   vec3 image=elevation(P,r,false,print?.611:2.2);
   float fresnel=pow(1.-sat(dot(n,v)),5.);
   vec3 paper=pow(tint,vec3(2.16))*diffuse;
   float coating=(print?.054:.029)+(print?.728:.216)*fresnel;
   gl_FragColor=vec4(airOf(mix(paper,image,coating),P),1.);
   return;
 }
 // The side of a prismatic diffuser is illuminated through more acrylic
 // than the bottom. At grazing angles the lip used to hide all but a
 // subpixel strip of light. This lens is also visible to the mirror.
 if(abs(m-145.)<.22){
    vec3 reflection=elevation(P,reflect(-v,n),true,.574);
    vec3 glass=mix(vec3(.012,.023,.021),reflection,.219+.51*pow(1.-sat(dot(n,v)),4.));
    gl_FragColor=vec4(airOf(glass,P),1.);return;
 }
 if(abs(m-85.)<.22){
    vec3 pane=sash(reveal(P,n),v,n,vec3(0.));
    gl_FragColor=vec4(airOf(pane+torch(P,n)*.039,P),1.);
    return;
 }
 if(abs(m-84.)<.22){
   float lower=step(.91,-n.y);
   float u=min(tc.x,1.-tc.x);
   float across=min(tc.y,1.-tc.y);
   float edgeFade=.66+.34*smoothstep(.0,.038,min(u,across));
   float corrugation=.946+.049*cos(tc.x*334.8)*(1.-smoothstep(.002,.012,fwidth(tc.x)));
   float falloff=mix(.17,.81,lower)*(.91+.09*sat(-n.y));
   float mica=.83+.16*texture2D(tField,vec2(P.x+P.z,P.z-P.y)*1.3).r;
   gl_FragColor=vec4(col*falloff*edgeFade*corrugation*mica*failingTube(P),1.);
   return;
 }
 bool stair=P.x>36.36&&P.x<47.1&&P.z>29.7&&P.z<40.76;
 vec2 q=vec2(P.x+.57*P.z,(stair?mod(P.y+.012,4.08):P.y)+.41*P.z);
 vec3 noise=texture2D(tField,q*2.26).rgb-.5;
 vec3 wear=texture2D(tField,q*.419).rgb;
 float aged=smoothstep(.43,.86,.63*wear.x+.53*wear.y+.28*noise.g);
 bool hotelPart=wing.z>-1.5;
 float patina=hotelPart?clamp(.744*(.541-wear.r)-.319*noise.x,-.181,.69):clamp((.639-texture2D(tPaint,q*.716).g)*3.7,-.18,.83);
 float coverage=1.;
 vec3 c=col;
 vec3 grainAt=vec3(P.x+P.z,P.y,abs(n.y));
 vec2 sheet=abs(n.y)>.65?P.xz:grainAt.xy;
 // The B1 stencil was sprayed directly on the individual shutter
 // leaves. Paint shares the pressed steel, the hinge gaps stay dark.
 bool curtain=abs(m-83.)<.22;
 vec2 faceUV=tc;
 float paintMask=0.;
 if(curtain){
   vec2 atlas=vec2(8.,16.);
   vec2 slot=floor(tc*atlas);
   faceUV=(tc*atlas-slot-.008)/.984;
   vec2 stencil=vec2((faceUV.x-.5)*4.851/1.266,(P.y-1.451)/.738)+.5;
   vec2 st=(slot+.008+.984*clamp(stencil,.0,1.))/atlas;
   float ink=textureGrad(tSigns,st,dFdx(stencil)*.984/atlas,dFdy(stencil)*.984/atlas).r;
   float wearInk=smoothstep(.199,.424,.36*wear.x+.29*noise.g+.264*wear.r+.17-.35*patina);
   paintMask=ink*wearInk*step(.011,n.y)*step(n.y,.18)*step(max(abs(stencil.x-.5),abs(stencil.y-.5)),.497);
 }
 vec2 inward=min(faceUV,1.-faceUV)/max(vec2(.00001),fwidth(faceUV));
 float edge=max(0.,min(inward.x,inward.y));
 float lip=1.-smoothstep(.0,1.35,edge);
 float shine=.0;
 vec3 emit=vec3(.0);
 vec3 direction=normalize(vec3(-.547,.75,.353));
 bool cabinet=m>89.5&&m<137.5;
 ${organic} ${enamelAge} ${sheetMetal} ${castIron} ${verandaSurface} if(abs(m-1.)<.23||abs(m-14.)<.23||abs(m-7.)<.23||abs(m-26.)<.23||curtain){
   bool dirty=abs(m-7.)<.23, enamel=m>25.;
   vec3 mill=hotelPart?sheetStock(sheet):texture2D(tSteel,sheet*.742+.023*wear.rg).rgb;
   float nick=texture2D(tField,q*vec2(3.,19.)).r;
   float pitting=smoothstep(.419,.862,.41*wear.r+.37*noise.g+.35*patina+.215*nick+mill.r-mill.g);
   float chip=lip*(.55+.45*smoothstep(.26,.66,wear.g));
   float stain=smoothstep(.086,.262,mill.r-mill.b+pitting*.139+chip*.062);
   float rust=(dirty?.879:enamel?.437:.057)*stain;
   c=mix(c,vec3(.173,.052,.014)*(.32+2.72*mill.r),rust);
   n=normalize(n+noise*(.036+.28*rust)+vec3(mill.gr-.24,.0)*(dirty?.29:.063));
   float weathering=.6+1.23*mill.g+.29*noise.g+.157*wear.r;
   c*=mix(.781+.17*nick+.127*noise.b+.161*wear.y,weathering,dirty?.76:enamel?.56:.11);
   if(enamel||dirty)c=mix(c,vec3(.32,.283,.21),chip*.61*pitting);
   shine=(dirty?.471:enamel?.419:.833)-.295*rust+.16*chip;
   if(curtain){
     float base=.713+.096*wear.r+.39*mill.g+.06*noise.r-.41*stain-.21*chip;
     float ridge=(.71+.29*smoothstep(.005,.195,min(faceUV.y,1.-faceUV.y)));
     c=mix(c,vec3(.724,.64,.465)*base*ridge,paintMask);
     shine*=1.-.61*paintMask;
   }
 }else if(abs(m-77.5)<.72){
   // BAY 06. Fold, paint, abrasion and the stencilled number all travel
   // with the curtain. Integrate the trough and hem separately. Neither
   // one should glitter as the operator walks towards the door.
   vec2 local=P.xy-modelMatrix[3].xy;
   // A low cart has bowed three slats and left rubber on the projecting lip.
   vec2 dent=(local-vec2(-.575,.593))*vec2(2.11,8.21);
   float bend=exp(-dot(dent,dent));
   float row=(local.y-.1025)/.081+.131*bend;
   float footprint=clamp(fwidth(row),.001,1.);
   float d=abs(fract(row+.5)-.5);
   float h=abs(fract(row+.412)-.5);
   float gain=1.-smoothstep(.21,.68,footprint);
   float rim=(1.-smoothstep(.023,.088+.48*footprint,h))*.127/(.127+.68*footprint);
   float valley=(1.-smoothstep(.025,.061+.5*footprint,d))*.092/(.092+.68*footprint);
   vec3 mill=texture2D(tSteel,local*.746).rgb;
   vec3 w=texture2D(tField,local*vec2(1.17,3.26)).rgb;
   float stain=smoothstep(.16,.307,mill.r-mill.b+.13*w.r);
   float old=sin(68.73*floor(row)+4.51);
   float paint=.756+.605*mill.g+.16*w.g+.062*old;
   if(m>77.5){
     coverage=texture2D(tSigns,tc).r*smoothstep(.021,.392,.531*w.r+.45*w.b+.203*mill.g);
     paint*=.923-.463*valley*gain;
   }else c=mix(c,vec3(.166,.06,.027),stain*.465);
   float edgeRub=smoothstep(1.234,1.429,abs(local.x)+.046*(w.x-.5));
   float low=1.-smoothstep(.09,.51,local.y+.19*(w.g-.5));
   float scuff=1.-smoothstep(.003,.026+.062*w.x,abs(local.y-.583-.027*local.x-.031*w.r));
   float damp=smoothstep(.339,.678,.45*w.r+.62*mill.g+.208*stain);
   c=mix(c,vec3(.069,.044,.022),.69*damp*max(low,edgeRub));
   c*=paint*(.875+.15*smoothstep(.05,.39,local.y)-.28*edgeRub-.57*scuff*bend*(.4+damp));
   c+=vec3(.047,.036,.021)*damp*rim*gain*max(edgeRub,bend);
   c*=.958+gain*(.073*(fract(row)-.5)-.524*valley+.29*rim);
   n=normalize(n+.035*(w-.5)+vec3(-.071*dent.x*bend,.056-.33*dent.y*bend+gain*(.187*rim-.23*valley),.0));
   shine=.113+.041*mill.g+.073*gain*rim;
 }else if(abs(m-89.)<.25){
   vec3 mark=texture2D(tField,vec2(P.x+P.z,P.y)*vec2(3.1,.39)).rgb;
   c*=.547+.621*mark.r+.17*wear.g;
   shine=.265;
 }else if(wing.z>-1.5&&(abs(m-2.)<.23||abs(m-33.)<.23)){
   bool vertical=m>3.;
   vec2 cut=vertical?sheet.yx:sheet;
   float side=step(0.,n.z);
   float stock=hash21(floor(vec2((P.x-9.858)/3.68,4.*P.z+.24*side)));
   if(court(P)){
     cut=vec2(P.z,abs(n.y)>.6?P.x:P.y);
     stock=hash21(floor(vec2((P.y+P.x)*11.,P.z*.288)));
   }
   vec2 slope;
   float treatment=vertical?1.:.899;
   vec3 raw=mix(c,vec3(dot(c,vec3(.36,.54,.1))),.168);
   c=walnut(cut,stock,raw*treatment*vec3(.916,.968,1.012),slope);
   float handling=exp(-4.6*abs(P.y-1.024))*smoothstep(.239,.721,wear.r);
   c*=.903+.165*wear.r-.152*aged;
   c+=vec3(.029,.017,.008)*lip*(.178+aged);
   vec2 tilt=vertical?slope.yx:slope;
   n=normalize(n+vec3(tilt.x,tilt.y,.0));
   shine=.49+.132*handling-.089*aged;
 }else if(abs(m-2.)<.23||abs(m-33.)<.23){
   vec2 grain=m<3.?sheet:sheet.yx;
   vec3 slab=texture2D(tWalnut,grain*vec2(.773,1.19)+vec2(.627*col.g,.363*col.b)).rgb;
   float fibre=texture2D(tField,grain*vec2(.51,13.67)).g;
   float scratch=texture2D(tSteel,sheet*.63).g;
   c*=clamp(.976+.662*(slab-.581)*vec3(2.9,3.4,3.9)+vec3(.041,.051,.101)+.14*noise.g-.24*patina+.26*(fibre-.5)+.384*(scratch-.264),.216,1.885);
   if(inPassage(P)){
     // Cut each leaf from its own length of timber. Veneer and rails
     // have a different grain direction under the clear varnish.
     float stock=hash21(floor(vec2((P.x-9.861)/3.68,P.z)));
     vec3 oak=texture2D(tWalnut,grain*vec2(.47,.801)+vec2(stock,.349*stock)).rgb;
     float shoulders=abs(P.y-1.026);
     float polish=exp(-4.63*shoulders)*smoothstep(.239,.672,wear.r);
     c*=clamp(vec3(.95+.162*stock)+1.62*(oak-.58),.545,1.578);
     c+=vec3(.026,.017,.004)*polish;
   }
   c+=vec3(.047,.031,.011)*lip*(.41+aged);
   n=normalize(n+vec3(.0,slab.r-.634,noise.x)*.147);
   shine=.113+.103*fibre-.04*aged;
 }else if(m>2.8&&m<4.25||abs(m-24.)<.23){
   coverage=texture2D(tSigns,tc).r;
   if(m>20.)coverage*=smoothstep(.19,.397,.36*wear.x+.29*noise.g+.264*wear.r+.17-.35*patina);
   if(abs(m-4.)<.23)emit=c*.76;
 }else if(abs(m-5.)<.23){
   emit=c*(.83+.22*wear.g+.14*noise.x);
   if(inPassage(P)&&P.y>2.891){
      vec3 dome=nearestDome(P.x,P.z<35.);
      vec2 uv=P.xz-dome.xy;
      float dist=dot(uv,uv);
      if(dist<.117){
        float depth=smoothstep(.0,.091,dist);
        float bulb=.58+.24*cos(16.*uv.x+1.76*dome.x)+.18*sin(8.*uv.y);
        emit*=.59+.236*bulb-.292*depth;
        c*=.6+.16*bulb;
      }
   }
   if(court(P)&&P.y>1.32&&P.y<1.66){
      float glow=(.29+.42*sat(dot(v,n)))*(.22+.78*smoothstep(-.796,.04,n.y));
      emit=c*glow*(.79+.23*wear.g);
      c*=.19;
      shine=.241;
   }
 }else if(abs(m-62.)<.24){
   vec2 rock=vec2(P.x+P.z,P.y+abs(n.y)*P.z);
   float salt=texture2D(tPaint,rock*.439).g;
   float bottom=(1.-smoothstep(.0,.57,P.y+.036-.246*wear.g));
   c*=clamp(.69+wear.r*.38+noise.g*.17+salt*.34-.427*bottom-.18*patina,.26,1.44);
   n=normalize(n+noise*.148);
   shine=.054+.134*bottom;
   if(P.z< -30.54&&P.x>21.41&&abs(n.y)<.35&&P.y<.032&&P.y>-.22){
     vec3 mineral=texture2D(tField,rock*vec2(4.579,2.197)+.071*noise.rb).rgb;
     float rise=P.y+.087+.028*noise.r+.039*(wear.b-.46)+.013*(mineral.g-.52);
     float crystal=exp(-102.*abs(rise))*smoothstep(.347,.761,.42*mineral.r+.24*noise.g+.479*wear.g+.313*patina);
     c*=1.-vec3(.261,.179,.156)*(1.-smoothstep(-.003,.053,rise));
     c+=vec3(.233,.202,.157)*crystal;
     shine*=1.-.783*crystal;
   }
 }else if(abs(m-73.)<.24){
   float end=min(tc.y,1.-tc.y);
   float selvedge=1.-smoothstep(.012,.021,end);
   float yarn=texture2D(tField,q*vec2(5.,18.)).g;
   float band=1.-smoothstep(.011,.018,abs(end-.043));
   float seam=1.-smoothstep(.0008,.0031,abs(end-.017));
   c*=.659+.257*yarn+.233*wear.g+.28*noise.b+.119*selvedge-.36*seam;
   c*=1.-vec3(.61,.436,.387)*band;
   n=normalize(n+.231*noise);
   shine=.035;
 }else if(abs(m-61.)<.24){
   float hem=smoothstep(.959,.966,tc.y);
   float thread=1.-smoothstep(.0005,.002+fwidth(tc.y),abs(tc.y-.969));
   float weave=texture2D(tField,q*vec2(5.,12.)).g;
   float tuck=.58+.49*tc.x+.061*noise.r+.213*weave;
   c*=tuck*(.71+.29*smoothstep(.004,.182,P.y))*(1.-.13*hem-.32*thread);
   n=normalize(n+.101*noise);
   shine=.041;
 }else if(abs(m-8.)<.23||abs(m-16.)<.23||abs(m-21.)<.23){
   float fibre=texture2D(tField,q*vec2(2.3,7.)).b;
   float rib=sin(185.*P.y+noise.g*.43);
   c*=.83+.25*wear.g+.28*noise.r+.21*fibre-.152*aged;
   c*=1.+.077*rib;
   n=normalize(n+.095*noise);
   shine=.039;
 }else if(m>8.75&&m<9.25){
   c*=.82+.15*wear.g;
   emit=.033*c;
   shine=1.16;
 }else if(abs(m-11.)<.2){
   emit=c*(.69+.302*sin(time*2.67+P.z*.23));
 }else if(abs(m-12.)<.2){
   c*=.84+.13*wear.g+.19*noise.g-.25*patina;
   shine=.44;
   if(hotelPart&&court(P)&&P.y<.629){
      // Moisture wicks up from the bed through the porous limestone.
      vec3 grit=finishTile(sheet*1.253,vec2(1.));
      float run=texture2D(tField,sheet*vec2(4.713,.364)).r;
      float tide=1.-smoothstep(.526,.575,P.y-.087*(run-.39));
      float neck=exp(-abs(P.y-.58)*114.);
      float rim=smoothstep(.566,.823,.416*wear.r+.18*wear.g+.402*run+.243*grit.g);
      c*=.753+.581*grit.r+.378*(run-.51)-.283*tide-.429*neck-.29*rim;
      c+=vec3(.062,.057,.047)*lip*wear.x;
      n=normalize(n+noise*.082);
      shine=.137-.067*rim;
   }
 }else if(abs(m-13.)<.2){
   float tip=1.-smoothstep(.62,1.,tc.y);
   vec3 fire=mix(vec3(.137,.205,.71),c*(.48+.9*tip),smoothstep(.138,.42,tc.y));
   emit=fire*candle*(.711+.175*sin(time*17.483+P.x*36.));
   c=vec3(.018);
   coverage=candle-smoothstep(candle+.05,candle+.45,tc.y);
 }else if(abs(m-15.)<.2){
   n=normalize(n+.29*noise);
   float hide=hotelPart?.257+.467*noise.r+.21*(wear.b-.5):texture2D(tSteel,sheet*1.397).r;
   c*=.486+.57*wear.b+.31*noise.g+.32*hide;
   c+=vec3(.069,.044,.024)*(aged*.41+lip)*wear.g;
   shine=.18;
 }else if(abs(m-17.)<.2||abs(m-18.)<.2){
   c*=.859+.15*wear.r+.117*noise.g;
   n=normalize(n+.044*noise);
   shine=.27;
   if(m>17.5)emit=c*(.864+.15*sin(time*4.1+P.y*4.));
 }else if(m>18.5&&m<20.5){
   float r=m<19.5?P.y*19.:P.x*31.+P.z*31.;
   if(court(P)&&P.y<.025){
     vec2 offset=abs(P.xz-vec2(15.45,35.32));
     r=(offset.x>4.18&&offset.y<4.21?P.z:P.x)*34.;
   }
   float rib=smoothstep(.28,.47,abs(fract(r)-.5));
   float frequency=1.-smoothstep(.27,.73,fwidth(r));
   c*=mix(.51,.18+.84*rib,frequency);
   c*=1.-.42*aged;
   shine=.138;
 }else if(m>21.5&&m<23.5){
   c*=.919+.17*wear.g+.11*noise.x;
   n=normalize(n+.096*noise);
   shine=.071;
   if(m>22.5){
     float z=fract(tc.x-47.7*P.y);
     float stripe=smoothstep(.03,.099,z)*(1.-smoothstep(.28,.36,z));
     c=mix(c,vec3(1.,.976,.86),.905*stripe);
     shine=.236;
   }else{
     float brush=1.-smoothstep(.026,.031,abs(fract(P.y*63.)-.5));
     c*=1.-.043*brush;
     c+=vec3(.065,.038,.011)*(1.-sat(dot(n,v)));
   }
   }else if(abs(m-56.)<.22){
   vec3 worn=texture2D(tSteel,sheet*1.16+noise.r*.013).rgb;
   float rub=.4*aged+.51*noise.x+.68*wear.r;
   float flake=smoothstep(.579,.874,rub+.19*lip);
   float rust=smoothstep(.049,.143,worn.r-worn.b)*flake;
   c*=.752+.588*worn.g+.284*wear.r-.21*patina+.123*noise.r;
   c=mix(c,vec3(.171,.063,.039),rust*.617);
   c=mix(c,vec3(.372,.354,.314),lip*flake*.821);
   n=normalize(n+.044*noise+vec3(worn.gr-.249,.0)*.101);
   shine=.227+.14*wear.r-.19*rust;
 }else if(abs(m-54.)<.22){
   vec2 grid=sheet*16.;
   grid.x+=.5*mod(floor(grid.y),2.);
   vec2 d=fract(grid)-.5;
   float outline=length(d);
   float fade=1.-smoothstep(.21,.68,fwidth(grid.y));
   float star=1.-smoothstep(.158,.207,outline-.081*cos(atan(d.y,d.x)*5.));
   float dots=1.-smoothstep(.031,.062,length(abs(d)-.419));
   c=mix(c,vec3(.993,.91,.626),fade*(star*.48+dots*.68));
   c*=.841+.216*wear.r+.151*noise.g;
   n=normalize(n+.026*noise);
   shine=.158;
 }else if(abs(m-55.)<.22){
   float yarn=texture2D(tField,q*vec2(4.,18.)).r;
   c*=.718+.268*yarn+.19*wear.r;
   c+=vec3(.188,.116,.063)*pow(1.-sat(dot(n,v)),2.);
   shine=.446;
 }else if(abs(m-53.)<.22){
   vec2 pits=tc*vec2(12.,9.);
   pits.x+=.5*mod(floor(pits.y),2.);
   vec2 d=(fract(pits)-.5)*vec2(1.21,.82);
   float seed=1.-smoothstep(.052,.232,length(d));
   float crisp=1.-smoothstep(.189,.634,fwidth(pits.y));
   n=normalize(n+.087*noise-crisp*vec3(d.x,d.y,d.x)*2.*seed);
   c*=.93+.286*noise.x+.244*wear.y-.86*seed*crisp;
   c+=vec3(.73,.317,.061)*seed*seed*crisp;
   shine=.264;
 }else if(abs(m-25.)<.22||abs(m-74.)<.22||abs(m-32.)<.22||abs(m-58.)<.22){
   vec4 decal=texture2D(tPrint,tc);
   c*=pow(decal.rgb,vec3(2.13))*(.935+.084*wear.r+.102*noise.g-.117*patina);
   coverage=decal.a;
   if(abs(m-32.)<.22)emit=c*.843;
   shine=.037;
   if(abs(m-74.)<.22){
     // Fired enamel. Keep light letters behind the same grazing sheen
     // as the background and introduce faint, directional rain streaks.
     float dirt=texture2D(tField,vec2((P.x+P.z)*1.91,P.y*.213)).r;
     c*=.944+.187*dirt-.182*aged+.105*noise.r;
     n=normalize(n+.031*noise);
     shine=.094+.095*wear.g-.074*aged;
   }
 }else if(abs(m-27.)<.22||abs(m-57.)<.22||abs(m-6.)<.22||abs(m-37.)<.22){
   float scratch=hotelPart?sheetStock(sheet).g:texture2D(tSteel,sheet*.694).g;
   float dust=smoothstep(.24,.64,scratch*.48+.184*noise.r+.251*wear.b+.197*patina);
   c*=.831+.321*wear.r+.29*noise.g-.21*patina;
   c+=vec3(.024,.022,.018)*(dust+.32*lip+.41*max(n.y,0.))*(.5+.68*wear.x);
   n=normalize(n+noise*(m<7.?.096:.037));
   shine=m<7.?.033:m>36.?.209:.118;
 }else if(abs(m-28.)<.22||abs(m-39.)<.22){
   float veil=hotelPart?sheetStock(sheet*2.71).g:texture2D(tSteel,sheet*1.74).g;
   c*=.81+.73*veil+.139*noise.g;
   c+=vec3(.005,.009,.008);
   shine=m>38.?.269:.666;
 }else if(abs(m-29.)<.22||abs(m-38.)<.22){
   c*=.85+.231*wear.g+.279*noise.g-.277*patina;
   if(m>37.)c*=.86+.217*texture2D(tField,sheet*vec2(.128,6.41)).g;
   n=normalize(n+.078*noise);
   shine=.014;
 }else if(m>29.5&&m<31.5){
   float on=smoothstep(.51,.646,(m<30.5?1.-blackout:blackout));
   emit=c*on*(.79+.18*noise.g);
   c*=.04+.149*on;
   shine=.213;
 ${clothFinish}
 }else if(m>151.5&&m<153.5){
    float stain=smoothstep(.419,.847,.44*wear.r+.398*wear.y+.352*noise.g);
    c*=.939+.124*wear.x+.064*noise.g-.147*stain;
    n=normalize(n+.014*noise);
    shine=m>152.5?.871:.706;
 }else if(abs(m-151.)<.23){
    float mid=1.-smoothstep(.014,.081+fwidth(tc.x),abs(tc.x-.5));
    float streak=texture2D(tField,vec2(tc.x*.261,tc.y*.026)+.01*P.xz).g;
    c*=.612+.481*streak+.236*mid+.248*wear.x+.294*noise.g;
    shine=.136;
 }else if(abs(m-143.)<.23){
    float streak=texture2D(tField,sheet*vec2(3.57,.249)).g;
    float haze=texture2D(tField,(P.xz+P.y*.103)*2.78).x;
    float pool=exp(-19.*abs(mod(P.y+.135,3.21)-.204));
    float grime=smoothstep(.451,.761,.49*streak+.19*noise.r+.19*wear.r+.31*haze);
    c*=.861+.164*noise.r+.159*haze+.102*wear.r-.19*pool-.363*grime;
    c+=vec3(.026,.022,.016)*lip*wear.g;
    shine=.043;
 }else if(abs(m-144.)<.23){
    float patina=smoothstep(.34,.78,.53*wear.r+.27*noise.r+.414*wear.g);
    c*=.954+.192*noise.g-.212*patina;
    c+=vec3(.066,.057,.038)*lip*(.53+wear.g);
    n=normalize(n+.026*noise);
    shine=.339-.197*patina;
 }else if(m>139.5&&m<141.5||m>153.5&&m<155.5){
    bool broad=m>150.;
    float width=abs(tc.x-.5);
    float footprint=max(.0001,fwidth(tc.x));
    float seam=1.-smoothstep(.0,.061+footprint*.47,width);
    float vein=seam*min(1.,.15/footprint);
    float rib=broad?(tc.y-.346*width*(1.17-.31*tc.y)+.017*sin(6.28*tc.y))*14.6:tc.x*12.1+.049*tc.y;
    float wax=.5+.5*sin(6.283*fract(rib)+.362*noise.g);
    float ripple=(wax-.5)*(1.-smoothstep(.163,.538,fwidth(rib)));
    float speck=texture2D(tField,P.xz*5.84+.491*P.y).r;
    float salt=smoothstep(.638,.882,.451*wear.r+.32*noise.r+.218*tc.y+.17*speck);
    float damage=smoothstep(.752,.938,tc.y+.214*width+.491*salt+.125*noise.x-.26*wear.g);
    float edge=smoothstep(.421,.502,width)*(1.-smoothstep(.054,.31,footprint));
    float mid=1.-abs(tc.x-.5)*2.;
    c*=.624+.136*tc.y+.273*wear.g+.31*vein+.274*noise.g+.204*ripple+.22*speck;
    c=mix(c,vec3(.197,.082,.026)*(.596+.599*speck),.87*damage);
    c+=vec3(.046,.057,.009)*(.53*edge+.38*mid)*(.36+.21*noise.x);
    c+=vec3(.076,.081,.026)*vein*(1.-tc.y);
    emit=.007*c;
    shine=(broad?.394:.313)-.169*salt-.138*damage+.143*ripple;
    n=normalize(n+.053*noise+.084*ripple*vec3(.3,1.,.6));
 }else if(abs(m-156.)<.21){
    float loam=texture2D(tField,vec2(3.317,7.41)*P.xz+P.y).g;
    float grit=texture2D(tField,P.xz*9.67).g;
    c*=.32+1.021*loam+.357*grit+.414*noise.x;
    n=normalize(n+.32*noise+.55*vec3(loam-.5,.0,grit-.5));
    shine=.074;
 }else if(abs(m-142.)<.21){
    float reed=texture2D(tField,sheet*vec2(21.,.63)).g;
    float bark=texture2D(tField,sheet*vec2(3.133,27.284)).g;
    float scab=smoothstep(.552,.896,.647*reed+.451*bark+.181*noise.y);
    c*=.361+.315*wear.g+.393*noise.r+.651*reed+.47*bark;
    c=mix(c,vec3(.273,.207,.119)*(.384+.671*bark),scab*.49);
    shine=.067;
 }else if(abs(m-34.)<.22){
   float vein=1.-smoothstep(.0,.019+fwidth(tc.x),abs(tc.x-.5));
   float rib=.5+.5*cos(99.*(tc.y-.227*abs(tc.x-.5))+.16*noise.g);
   c*=.53+.38*tc.y+.14*wear.x+.194*noise.r+.48*vein+.137*rib;
   emit=.046*c;
   shine=.11;
 }else if(abs(m-35.)<.22){
   vec2 grid=tc*vec2(26.,49.);
   grid.x+=.5*mod(floor(grid.y),2.);
   float hole=length(fract(grid)-.5);
   float fade=1.-smoothstep(.28,.79,length(fwidth(grid)));
   c*=mix(.47,.053+.93*smoothstep(.31,.421,hole),fade);
   shine=.067;
 }else if(abs(m-36.)<.22){
   vec2 wires=vec2(sheet.x+P.y,sheet.x-P.y)*32.;
   float sharp=1.-smoothstep(.21,.842,length(fwidth(wires)));
   vec2 w=abs(fract(wires)-.5);
   float grid=1.-smoothstep(.0,.066,min(w.x,w.y));
   c*=1.+.39*noise.x+.271*wear.r+.881*patina;
   c+=vec3(.054,.066,.062)*grid*sharp;
   vec3 r=reflect(-v,n);
   float reflected=abs(r.y-.529+.157*r.x);
   c+=vec3(.049,.039,.026)*(1.-smoothstep(.0,.198,reflected))*(.57+wear.x);
   shine=.315;
  }else if(m>58.5&&m<60.5){
    bool cam=transport.y>6.5;
    emit=cam==(m>59.5)?c:vec3(0.);
    c=vec3(.031,.04,.038);
    shine=.062;
 }else if(abs(m-49.)<.22){
    vec2 digit=tc*vec2(2.,1.);
    int floorIndex=int(floor(liftSignal.x+.5));
    float glyph=ledGlyph(tc.x<.5?0:clamp(floorIndex,0,5),fract(digit)-.5);
    emit=c*glyph;
    c=vec3(.024,.017,.013);
 }else if(m>49.5&&m<51.5){
    float level=m<50.5?liftSignal.y:liftSignal.z;
    emit=c*(.224+.776*level);
    c=vec3(.247,.144,.072);
    shine=.171;
 }else if(abs(m-52.)<.22){
    vec3 smear=texture2D(tSteel,sheet*.807).rgb;
    float hair=texture2D(tField,sheet*vec2(.157,21.)).g;
    c*=.739+.317*hair+.147*wear.g+.21*smear.r-.293*patina;
    n=normalize(n+vec3(.028*noise.r,.118*(hair-.5),.011*noise.r));
    shine=.472;
 }else if(abs(m-48.)<.22){
   float margin=min(tc.x,1.-tc.x);
   float yarn=1.-smoothstep(.019,.027+fwidth(tc.x),abs(margin-.138));
   float thread=smoothstep(.0,.18,sin(tc.y*294.3));
   c*=.784+.197*noise.r+.54*wear.r-.29*patina;
   c+=vec3(.152,.106,.053)*yarn*thread*(1.-smoothstep(.006,.043,fwidth(tc.y)));
   shine=.127;
 }else if(abs(m-46.)<.22||abs(m-47.)<.22){
   float smear=hotelPart?sheetStock(sheet*1.62).g:texture2D(tSteel,sheet*.922).g;
   c*=.528+.43*wear.y+.103*noise.x+.345*smear;
   n=normalize(n+noise*(.013+.039*aged));
   shine=m<46.5?.839:.106;
 }else if(abs(m-45.)<.22){
   float mesh=.5+.5*cos(1721.*(sheet.x+sheet.y));
   float micro=mix(mesh,.5,smoothstep(.00067,.00161,fwidth(sheet.x)));
   float scrape=texture2D(tSteel,sheet*2.48).r;
   c*=clamp(.873+.138*micro+.11*noise.r+.137*wear.y-.402*patina-.42*aged,.21,1.27);
   emit=c*(.006+1.52*length(torch(P,n))*(.57+scrape)*micro);
   shine=.067;
 }else if(m>42.5&&m<44.5){
   float on=m<43.5?steam:1.-steam;
   c*=.104+.34*on;
   emit=col*on;
   shine=.233;
 }else if(abs(m-42.)<.22){
   vec3 base=texture2D(tPrint,tc).rgb;
   c=base*base+.021*wear.r;
   shine=.238;
 }else if(abs(m-41.)<.22){
   float fold=.76+.24*cos(tc.x*301.593);
   float shade=(.344+.683*pow(max(.0,sin(tc.y*3.14159)),.6))*(.36+.64*fold);
   c*=.648*shade;
   emit=col*shade*(.948+.134*noise.g+.084*wear.b);
   shine=.013;
 }else if(abs(m-40.)<.22){
   emit=c*counter(tc);
   c=vec3(.005,.012,.011);
 }else c*=.923+.169*wear.y+.133*noise.g-.134*patina;
 ${furnitureAge}
 ${ironAge}
 if(P.x>13.26&&P.x<14.85&&P.z< -35.232&&P.z> -37.33&&P.y<.09){
   float h=P.y+.115+.047*(wear.r-.5)+.009*(noise.g-.5);
   float paper=step(24.5,m)*step(m,25.5)+step(28.5,m)*step(m,29.5);
   float tide=exp(-abs(h-.029)*89.);
   float wicking=(1.-smoothstep(.001,.049+.026*paper,h))*(1.-.446*paper*(1.-smoothstep(-.53,-.42,P.y)));
   c*=1.-vec3(.327,.297,.255)*wicking-.151*paper*wicking;
   c=mix(c,vec3(.201,.169,.095)*(.74+.629*wear.r),tide*.417);
   shine+=.32*tide+.134*wicking;
 }
 // The long brass rails below the counter are tarnished. Do not
 // apply this falloff to the polished service bell on top of the desk.
 bool footRail=abs(m-14.)<.21&&P.y<1.016&&P.x>23.77&&P.x<23.965&&abs(P.z-35.32)<2.881;
 if(footRail)shine*=.411;
 if(coverage<.38||mirror>.5&&P.y<-.115)discard;
 float pulse=failingTube(P);
 bool builtIn=patchUV.x>.0;
 vec3 probes;
 if(builtIn){
    vec3 front=(exp2(texture2D(tGear,patchUV.xy).rgb*8.)-1.)/30.;
    if(patchUV.w>.0){
      vec3 back=(exp2(texture2D(tGear,patchUV.zw).rgb*8.)-1.)/30.;
      probes=mix(back,front,.5+.5*n.y)*(.798+.202*abs(n.y));
    }else probes=front*sat(patchUV.z);
 }else probes=diffuseAt(P+n*.149,n);
 if(m>78.5&&m<80.5){
    // Broad cool return in the zinc at grazing incidence. Its energy
    // comes from the same covered side as the diffuse bake.
    float graze=pow(1.-sat(dot(n,v)),2.);
    emit+=vec3(.76,.91,1.)*sqrt(probes)*shine*(.046+.145*graze);
    probes*=1.-.094*sat(-n.y);
 }
 // An enamel sign flush against a wall can fall between probes in
 // the masonry. Sample a little farther out into its own room.
 if(abs(m-74.)<.22){
   vec3 room=diffuseAt(P+n*.479,normalize(n+vec3(.0,.37,.0)));
   probes=max(probes,.739*room+.165*probes+.009);
 }
 if(m>56.5&&m<58.5)probes=max(probes,.84*diffuseAt(P+n*.461+vec3(.0,.336,.0),vec3(.0,.879,.476))+.027);
 if(inPassage(P)&&(abs(m-2.)<.22||abs(m-33.)<.22)){
   vec3 returned=diffuseAt(P+n*.455,normalize(n+vec3(.0,.42,.0)));
   probes=max(probes,.654*returned+.005);
 }
 probes=hotelBounce(P,probes);
 vec3 lum=probes+lightThroughOpenings(P,n)+.0019+.048*max(.0,n.y)*sqrt(probes);
 bool plant=P.x>32.119&&P.x<56.581&&P.y<3.041&&P.z>5.319&&P.z<26.001;
 vec3 beam=torch(P,n);
 ${translucence}
 // The coarse coating on stock labels scatters the camera lamp. Keep
 // reflected light out of the clipped shoulder of the DV white response.
 if(cabinet)beam/=1.+.203*max(.0,beam.g-.57);
 if(abs(m-25.)<.22||abs(m-74.)<.22||abs(m-29.)<.22||abs(m-38.)<.22){
    float scatter=builtIn?.734:plant||abs(m-74.)<.22?.813:P.z< -37.18&&P.x>36.41?.72:.369;
    beam/=1.+scatter*max(.0,beam.g-.25);
 }
 bool casting=abs(m-72.)<.22||abs(m-75.5)<.74;
 if(plant && (casting||abs(m-7.)<.22||abs(m-26.)<.22||abs(m-14.)<.22||abs(m-1.)<.22)){
    beam/=1.+.265*max(.0,beam.g-.43);
 }
 vec3 pivot=P-vec3(47.16,1.217,-33.279);
 if(abs(pivot.x)<.42&&abs(pivot.y)<.62&&abs(pivot.z)<.45){
    float a=-2.643*(1.-blackout);
    vec2 grip=mat2(cos(a),sin(a),-sin(a),cos(a))*vec2(-.161,.041);
    lum*=1.-.648*handleShadow(pivot,vec3(.0,1.255,1.289),grip,vec2(.71,.133));
    if(flash>.001&&hasBeam<.5)beam*=1.-.92*handleShadow(pivot,beamOrigin-P+pivot,grip,vec2(.032));
 }
 vec3 lit=lum*pulse+beam+standbyLux(P,n)+sunColor*sunAt(P,n)*max(.0,dot(n,toSun));
 if(wing.z>-1.5){
    probes=wing.z<-.5?hotelLux(wing.xy):wing;
    lit=probes*pulse+beam+.001;
 }
 if(P.z< -30.58&&P.x>21.&&P.x<32.613){
   lit=lum*vec3(.8,.719,.583)+beam+harborLight(P,n,v,.056*shine);
   if(shine>.07)emit+=lunarTint*.263*shine*moonShade(P)*pow(sat(dot(reflect(-v,n),moonRay)),143.);
 }
 if(abs(m-65.)<.23&&P.y<.16){
   float surface=1.-smoothstep(-.158,-.114,P.y);
   float glint=surge(P.xz+.182*P.y)-.74;
   lit*=mix(vec3(1.),absorb(P)*clamp(.923+.461*glint,.521,1.851),surface);
   lit+=vec3(.009,.044,.052)*surface*max(.0,.961+glint);
   shine*=1.-.56*surface;
 }
 // Two low-voltage pilots and the nameplate backlight stay powered
 // while the tubes are off. Their falloff reaches the edge of the lever.
 if(blackout>.002&&abs(P.x-47.16)<.52&&abs(P.z+33.39)<.411&&abs(P.y-1.35)<.53){
    vec3 amber=vec3(47.368,1.557,-33.327)-P;
    vec3 lens=vec3(47.074,1.526,-33.308)-P;
    float spill=.00229*(.217+.783*max(.0,dot(normalize(amber),n)))/(.004+dot(amber,amber));
    float glow=.0049*(.31+.69*max(.0,dot(normalize(lens),n)))/(.029+dot(lens,lens));
    vec3 bounce=vec3(1.,.286,.058)*spill+vec3(.966,.819,.535)*glow;
    lit+=bounce*blackout;
    vec3 r=reflect(-v,n);
    emit+=blackout*shine*(glow*.742*pow(max(.0,dot(r,normalize(lens))),16.)+spill*.551*pow(max(.0,dot(r,normalize(amber))),18.))*vec3(1.,.571,.19);
 }
 if(abs(P.x+1.44)<.69&&abs(P.z-36.14)<.69&&P.y>.81&&P.y<1.34){
    vec3 center=vec3(-1.44,1.278,36.14)-P;
    vec3 warm=vec3(.999,.485,.159)*.00164*candle;
    float flames=.0;
    vec3 catches=vec3(.0);
    for(int i=0;i<7;i++){
       float a=float(i)*.8975979;
       vec3 d=center+vec3(.12*cos(a),.011*sin(3.619*float(i)),.12*sin(a));
       float k=(.922+.141*sin(time*15.47+float(i)*2.873))/(.0039+dot(d,d));
       vec3 l=normalize(d);
       flames+=k*(.14+.86*max(.0,dot(n,l)));
       catches+=warm*k*shine*pow(max(.0,dot(reflect(-v,n),l)),49.)*5.;
    }
    lit+=warm*flames*smoothstep(-.041,.06,center.y);
    emit+=catches;
 }
 float indicator=(P.x>36.5&&P.z< -30.25&&P.z> -37.2&&m>3.5&&m<5.5)?1.:pulse;
 if(abs(m-30.5)<.75||abs(m-32.)<.22)indicator=1.;
 vec3 color=c*lit+emit*indicator;
 if(abs(m-185.)<.22){
   // Fine flutes, not a glowing solid cylinder. The lamp is above a
   // service lane, so it must work even with the breaker open.
   float relief=.89+.1*cos(dot(P,vec3(681.,231.,419.)))/(1.+length(fwidth(P))*215.);
   float face=max(.0,dot(n,v));
   color=lit*c*.61+vec3(1.,.674,.312)*relief*plantState.y*(1.53+4.95*face);
 }
 if(m>163.5&&m<165.5){
   color=bracket(P,n,v,tc,col,lit,m>164.5);
 }else if(wing.z>-1.5&&inPassage(P)&&shine>.002){
   bool brass=abs(m-14.)<.21||abs(m-46.)<.21;
   bool varnish=abs(m-2.)<.21||abs(m-33.)<.21;
   bool silver=abs(m-153.)<.21||abs(m-161.)<.21;
   bool polished=abs(m-46.)<.21||silver;
   bool plate=brass&&P.y<.212&&abs(n.z)>.93;
   if(plate){
      float swarf=texture2D(tField,sheet*vec2(1.16,39.1)).g;
      float tarnish=smoothstep(.33,.752,.42*wear.r+.46*swarf+.27*noise.x);
      float tread=abs(P.y-.092+.036*sin(3.706*P.x)+.008*noise.x);
      float scratch=(1.-smoothstep(.002,.008,tread))*tarnish;
      color*=.54+.53*swarf+.22*wear.r-.51*scratch;
      color+=vec3(.022,.016,.008)*tarnish*scratch;
      n=normalize(n+vec3(.044*noise.g,.106*(swarf-.5),.0));
   }
   float f=pow(1.-sat(dot(v,n)),5.);
   float rough=abs(m-161.)<.21?.312:polished?.193:brass?.347:varnish?.354:abs(m-152.)<.21?.247:.498;
   float reflectance=1.;
   if(brass&&P.y>.876&&P.y<1.152){
     float dx=sign((P.z<35.?27.97:42.67)-P.z)*.466;
     vec2 local=vec2(mod(P.x-11.7-dx+1.84,3.68)-1.84,P.y-1.014);
     if(abs(local.x)<.052){
       vec2 centre=local-vec2(.0,.035);
       vec2 key=local+vec2(.0,.046);
       float radial=length(centre);
       float ring=exp(-abs(radial-.036)*475.);
       vec2 tool=vec2(radial,local.x)*vec2(91.4,4.31);
       float wipe=texture2D(tField,tool+P.z*.18).g;
       float acid=texture2D(tField,vec2(13.7,6.8)*local+vec2(.648*P.z,.161*P.x)).r;
       float spotting=smoothstep(.522,.697,.586*acid+.422*wipe+.117*noise.r);
       float polish=smoothstep(.024,.056,radial)*(1.-smoothstep(.051,.089,radial));
       float rim=max(smoothstep(.028,.046,abs(local.x)),smoothstep(.099,.127,abs(local.y)));
       float age=sat(.679*spotting+.673*rim+.612*ring+.409*exp(-radial*33.)-.331*polish);
       // A key misses the cylinder on short curved arcs, concentrated
       // below the keyhole. The owner rubs the high points by hand.
       float radius=length(key+vec2(.013,.017));
       float hit=abs(radius-.02145+.0019*sin(119.*local.x));
       float width=.00028+.83*fwidth(hit);
       float score=(1.-smoothstep(.00017,width,hit))*min(1.,.00083/width)*smoothstep(.006,.032,-key.y)*smoothstep(.28,.55,acid);
       color*=vec3(1.-.52*age,.981-.43*age,.89-.211*age);
       color+=vec3(.026,.044,.021)*age*spotting;
       reflectance=polished?.886-.294*age:.861-.49*age;
       reflectance+=.196*score;
       rough+=.076+.17*age+.092*(wipe-.5);
       n=normalize(n+vec3(.064*(acid-.5),.072*(wipe-.5),.0));
     }
   }
   rough+=.098*float(plate)+.087*aged+.046*noise.x;
   vec3 f0=silver?vec3(.64):brass?vec3(.672,.407,.175):varnish?vec3(.029):vec3(.055);
   vec3 fresnel=mix(f0,vec3(.92),f)*reflectance;
   vec3 direct=hallwaySpec(P,n,v,rough);
   vec3 local=elevation(P,reflect(-v,n),false,polished?.887+5.*(rough-.193):brass?2.73:3.99);
   vec3 ambient=mix(.336*probes,local,.774*step(.5,elevationReady));
   if(brass||silver)color*=polished?.164:.381;
   color+=fresnel*(ambient+direct)*pulse;
   if(flash>.0)color+=fresnel*beam*pow(sat(dot(normalize(beamOrigin-P),reflect(-v,n))),71.);
 }else if(wing.z>-1.5&&court(P)&&shine>.002){
   ${verandaGloss}
 }else if(shine>.002){
   vec3 r=reflect(-v,n);
   float grazing=pow(1.-sat(dot(n,v)),4.);
   float spot=pow(sat(dot(direction,r)),62.);
   float soft=pow(sat(dot(normalize(vec3(.43,.46,-.85)),r)),26.);
   float band=pow(sat(r.y),19.);
   bool exchange=P.y>4.077&&P.y<7.745&&P.x>32.8&&P.x<53.24&&P.z>7.391&&P.z<16.247;
   vec3 spec=(builtIn?probes:diffuseAt(P+.11*n,r))*pulse;
   vec3 tint=abs(m-14.)<.22||abs(m-46.)<.22?vec3(1.,.679,.312):vec3(1.);
   if(exchange) {
     vec3 stripe=relayGlint(r,n,shine);
     if(cabinet){
       // Soft fresnel return over the hammered enamel, well below the
       // white shoulder even when a tube passes over the centre of a door.
       color+=sqrt(probes)*(.0047+.036*grazing)*shine*pulse;
     }
     color+=shine*tint*((.052+.16*grazing)*min(spec,vec3(.239))+
              (.014+.037*grazing)*(.46+.87*shine)*stripe*pulse);
   }else if(builtIn) {
     color+=shine*tint*((.063+.139*grazing+.147*band)*spec+.009*grazing*sqrt(probes)*pulse);
   }else if(plant){
     float patinated=clamp(.67+.29*wear.x+.281*noise.g-.23*patina,.29,1.);
     vec3 glint=plantStrip(r,shine);
     color+=tint*shine*patinated*(glint*(.56+.83*shine+.87*grazing)*pulse+
           (.42*band+.063+.274*grazing)*spec+.028*grazing*sqrt(probes)*pulse);
   }else color+=shine*tint*((.93*spot+.37*soft+1.81*band+.099+.32*grazing)*spec+.035*grazing*sqrt(probes)*pulse);
   if(inPassage(P)){
      if(abs(m-14.)<.22 && P.y>1.631&&P.y<2.261){
         color*=.633+.15*wear.r;
         color+=vec3(.136,.084,.037)*pow(sat(r.y),8.)*shine;
      }
      bool trim=abs(m-14.)<.22||abs(m-46.)<.22||abs(m-1.)<.22;
      if(trim||abs(m-2.)<.22||abs(m-33.)<.22){
        vec3 bounceLight=hardwareImage(P,r,shine);
        if(trim){
           float sheen=abs(m-46.)<.22?.924:.526;
           color*=.642+.224*wear.r;
           color+=tint*bounceLight*shine*sheen+vec3(.032,.017,.006)*shine*grazing;
        }else{
           color+=bounceLight*(.02+.172*grazing)*(.306+wear.g);
        }
      }
   }
   float highlight=luminaires(r,shine);
   color+=tint*shine*highlight*vec3(.792,.911,.88)*(.22+.9*shine+1.17*grazing)*pulse;
   float reflectivity=m>45.5&&m<47.5?(m<46.5?.583:.163):abs(m-28.)<.2?.533:abs(m-14.)<.2?.294:abs(m-1.)<.2?.144:abs(m-42.)<.22?.231:abs(m-9.)<.22?.134:.0;
   if(footRail)reflectivity*=.62;
   if(cabinet)reflectivity=.163*shine;
   else if(casting)reflectivity=.136*shine;
   else if(curtain||abs(m-26.)<.22||abs(m-74.)<.22)reflectivity=.079*shine;
   if(reflectivity>.01&&quality>.1&&reflectRegion>.001){
      float mip=m>45.5&&m<47.5?.623+.713*aged:abs(m-9.)<.22?.804:1.56+.534*aged;
      if(casting||curtain||abs(m-26.)<.22||abs(m-74.)<.22)mip=3.65-1.546*shine;
      if(footRail)mip=3.37+.232*aged;
      vec3 env=localGlint(P,r,exchange?max(mip,3.62):mip);
      if(footRail)env/=1.+2.73*dot(env,vec3(.27,.64,.09));
      if(exchange)env/=(1.+6.7*dot(env,vec3(.27,.64,.09)));
      color+=tint*env*reflectivity*(.654+.76*grazing)*pulse;
   }
   if(flash>.001){
     // At arm's length the lamp is well away from the optical axis.
     float facing=sat(dot(r,normalize(beamOrigin-P)));
     if(plant)color+=shine*pow(facing,casting?42.+60.*shine:88.)*beam*.347;
     else if(builtIn)color+=shine*pow(facing,48.+103.*shine)*beam*(m>78.5?.154:.345);
     else color+=shine*pow(facing,95.)*beam*.629;
   }
 }
 if(handShade.w>.001 && (m<62.5||m>71.5)){
   vec3 q=P-handShade.xyz;
   float press=1.-smoothstep(.011,.056,length(q));
   float palm=1.-smoothstep(.02,.163,length(q+vec3(.013,.043,-.009)));
   color*=1.-handShade.w*(.48*press+.34*palm);
 }
 if(P.z>26.||P.x>31.8||P.x>21.&&P.z< -30.)color=airOf(color,P);
 else color=haze(color,P);
 gl_FragColor=vec4(color,1.);
}`

export function atelier(uniforms: Uniforms, plan?: Plan) {
  const charts = equipmentCharts(plan)
  const windowGlass = crystal(uniforms)
  const copies = printShop(),
    drop = contactMaterial(uniforms),
    ambient = contactAtlas(uniforms)
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = 2048
  const g = sheet.getContext('2d')!
  const cache = new Map<string, number>()
  // Stencilled glyphs are monochrome. Store coverage in red, leaving
  // the ink colour on the mesh. This also frees room for the larger
  // full-colour sheet of small type and equipment faces.
  g.fillStyle = 'black'
  g.fillRect(0, 0, sheet.width, sheet.height)
  const signs = new T.CanvasTexture(sheet)
  signs.format = T.RedFormat
  signs.anisotropy = 8
  function label(text: string, font: string = 'sans-serif', style = 'bold') {
    const key = style + font + text
    if (cache.has(key)) return cache.get(key)!
    const i = cache.size
    if (i >= 128) throw Error('Too many signs')
    cache.set(key, i)
    const x = (i % 8) * 256,
      y = (i >> 3) * 128
    g.save()
    g.translate(x + 128, y + 64)
    g.font = style + ' 110px ' + font
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = 'white'
    g.scale(Math.min(3.1, 242 / Math.max(1, g.measureText(text).width)), 1)
    g.fillText(text, 0, 5)
    g.restore()
    signs.needsUpdate = true
    return i
  }
  const mat = new T.ShaderMaterial({
    vertexShader: vtx,
    fragmentShader: frag,
    uniforms: { ...uniforms, tSigns: { value: signs }, tPrint: { value: copies.map } },
  })
  Object.assign(mat.defaultAttributeValues, { equipment: [0, 0, 0, 0], inn: [0, 0] })
  const lookup = new Map<string, T.BufferGeometry>()
  function shared(key: string, f: () => T.BufferGeometry) {
    if (!lookup.has(key)) lookup.set(key, f())
    return lookup.get(key)!
  }
  const baseCube = new T.BoxGeometry(),
    basePlane = new T.PlaneGeometry()
  const point = new T.Vector3(),
    nrm = new T.Vector3(),
    q = new T.Quaternion(),
    unit = new T.Vector3(0, 1, 0)
  const rot = new T.Euler(),
    frame = new T.Matrix4(),
    size = new T.Vector3()
  const normal = new T.Matrix3(),
    color = new T.Color()
  function kit() {
    const chart = charts()
    let innParts: number[] = []
    const artWork: { art: Mark; first: number; end: number }[] = []
    const covers: T.Mesh[] = []
    const cover = (p: V, r: number) => {
      covers.push(windowGlass(parent, p, r))
    }
    const contact = shadows(drop),
      shadowMap = ambient.sheet()
    const vs: number[] = [],
      ns: number[] = [],
      cs: number[] = [],
      fx: number[] = [],
      uv: number[] = [],
      ix: number[] = []
    let parent = new T.Matrix4()
    function at(pos: V, yaw: number | V, draw: () => void) {
      const saved = parent
      parent = new T.Matrix4()
        .makeRotationFromEuler(typeof yaw === 'number' ? rot.set(0, yaw, 0) : rot.set(...yaw))
        .setPosition(...pos)
        .premultiply(saved)
      draw()
      parent = saved
    }
    function add(
      geo: T.BufferGeometry,
      p: V,
      d: V,
      c: Coating,
      m = 0,
      turn: V | T.Quaternion = X,
      id = -1,
      art?: Mark
    ) {
      if (typeof c === 'number') color.setHex(c)
      else color.setRGB(...c)
      const a = geo.attributes,
        start = vs.length / 3
      if (art) artWork.push({ art, first: start, end: start + a.position.count })
      const orientation = turn instanceof T.Quaternion ? turn : q.setFromEuler(rot.set(...turn))
      frame.compose(point.set(...p), orientation, size.set(...d)).premultiply(parent)
      normal.getNormalMatrix(frame)
      const e = frame.elements
      if (
        !chart.onLining() &&
        inInn(e[12], e[13], e[14]) &&
        m !== 85 &&
        m !== 5 &&
        m !== 4 &&
        m !== 41 &&
        m !== 86 &&
        m !== 145 &&
        m !== 166
      ) {
        innParts.push(start, start + a.position.count, geo === baseCube || geo === basePlane ? 1 : 0)
      }
      for (let i = 0; i < a.position.count; i++) {
        point.fromBufferAttribute(a.position, i).applyMatrix4(frame)
        nrm.fromBufferAttribute(a.normal, i).applyNormalMatrix(normal)
        chart.sample(start + i, point, nrm)
        vs.push(point.x, point.y, point.z)
        ns.push(nrm.x, nrm.y, nrm.z)
        cs.push(color.r, color.g, color.b)
        fx.push(m)
        const u = a.uv.getX(i),
          v = a.uv.getY(i)
        if (id < 0) uv.push(u, v)
        else uv.push(((id % 8) + 0.008 + 0.984 * u) / 8, 1 - ((id >> 3) + 0.992 - 0.984 * v) / 16)
      }
      if (geo.index) for (const i of geo.index.array) ix.push(start + i)
      else for (let i = 0; i < a.position.count; i++) ix.push(start + i)
    }
    const box = (p: V, d: V, c: Coating, m = 0, r: V = X, stencil?: string) =>
      add(baseCube, p, d, c, m, r, stencil ? label(stencil) : -1)
    function bevel(p: V, d: V, c: Coating, m = 0, r = 0.014, turn: V = X) {
      add(
        shared('box' + [d, r], () => rounded(d, r)),
        p,
        [1, 1, 1],
        c,
        m,
        turn
      )
    }
    const rect = (p: V, w: number, h: number, c: Coating, m = 0, r: V = X) =>
      add(basePlane, p, [w, h, 1], c, m, r)
    const print = (pattern: Mark, p: V, w: number, h: number, turn: V = X, c: Coating = 0xffffff, m = 25) =>
      add(basePlane, p, [w, h, 1], c, m, turn, -1, pattern)
    const wrap = (
      pattern: Mark,
      geometry: T.BufferGeometry,
      p: V,
      scale: V,
      c: Coating = 0xffffff,
      turn: V = X,
      m = 25
    ) => add(geometry, p, scale, c, m, turn, -1, pattern)
    const shade = (p: V, w: number, h: number, blur = 0.04, strength = 0.48, turn: V = X, round = 0.18) =>
      contact.imprint(parent, p, w, h, blur, strength, turn, round)
    const receive = (
      p: V,
      w: number,
      h: number,
      r: V = up,
      ppm = 115,
      strength = 0.78,
      radius = 0.515,
      fade = 0
    ) => shadowMap.receive(parent, p, w, h, r, ppm, strength, radius, fade)
    function shell(
      p: V,
      sections: Section[],
      c: Coating,
      m = 0,
      r: V = X,
      seg = 4,
      caps: boolean | 'front' = true
    ) {
      add(
        shared('shell' + [...sections, seg, caps], () => mould(sections, seg, caps)),
        p,
        [1, 1, 1],
        c,
        m,
        r
      )
    }
    const text = (
      s: string,
      p: V,
      w: number,
      h: number,
      c: Coating = ivory,
      m = 3,
      font = 'sans-serif',
      r: V = X,
      style = 'bold'
    ) => add(basePlane, p, [w, h, 1], c, m, r, label(s, font, style))
    function ball(p: V, d: V, c: Coating, m = 0, turn: V = X, seg = 14) {
      add(
        shared('orb' + seg, () => new T.SphereGeometry(1, seg, Math.ceil(seg * 0.67))),
        p,
        d,
        c,
        m,
        turn
      )
    }
    function ring(p: V, r: number, t: number, c: Coating, m = 1, turn: V = X, seg = 24, rad = 7) {
      add(
        shared('tor' + [r, t, seg, rad], () => new T.TorusGeometry(r, t, rad, seg)),
        p,
        [1, 1, 1],
        c,
        m,
        turn
      )
    }
    function cyl(
      p: V,
      r: number,
      h: number,
      c: Coating,
      m = 0,
      turn: V | T.Quaternion = X,
      base = r,
      seg = 16
    ) {
      add(
        shared('cyl' + [base / r, seg], () => new T.CylinderGeometry(1, base / r, 1, seg)),
        p,
        [r, h, r],
        c,
        m,
        turn
      )
    }
    function rod(a: V, b: V, r: number, c: Coating, m = 0, rEnd = r, seg = 10) {
      const d = point.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
        h = d.length()
      if (h < 0.00001) return
      const aim = q.setFromUnitVectors(unit, d.normalize())
      cyl([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], rEnd, h, c, m, aim, r, seg)
    }
    function pipe(nodes: V[], r: number, c: Coating, m = 0, segments = 17, radial = 9) {
      const path = new T.CatmullRomCurve3(nodes.map((v) => new T.Vector3(...v)))
      const geo = new T.TubeGeometry(path, segments, r, radial)
      add(geo, X, [1, 1, 1], c, m)
      geo.dispose()
    }
    function lathe(p: V, outline: [number, number][], c: Coating, m = 1, turn: V = X, steps = 28) {
      const shape = shared(
        'lathe' + [outline, steps],
        () =>
          new T.LatheGeometry(
            outline.map((v) => new T.Vector2(...v)),
            steps
          )
      )
      add(shape, p, [1, 1, 1], c, m, turn)
    }
    function finish() {
      const geo = bundle(vs, ns, cs, fx, uv, ix)
      for (const { art, first, end } of artWork) copies.register(art, geo.getAttribute('uv'), first, end)
      artWork.length = 0
      chart.apply(geo)
      saveParts(geo, innParts)
      innParts = []
      vs.length = ns.length = cs.length = uv.length = fx.length = ix.length = 0
      const mesh = new T.Mesh(geo, mat)
      contact.attach(mesh)
      shadowMap.attach(mesh)
      for (const lens of covers.splice(0)) mesh.add(lens)
      return mesh
    }
    return {
      at,
      project: chart.project,
      lining: chart.lining,
      add,
      ball,
      box,
      rect,
      bevel,
      cyl,
      rod,
      ring,
      pipe,
      text,
      print,
      wrap,
      shade,
      receive,
      shell,
      lathe,
      cover,
      finish,
    }
  }
  return { kit, mat, signs, copies, ambient }
}
export type Studio = ReturnType<typeof atelier>
export type Kit = ReturnType<Studio['kit']>
