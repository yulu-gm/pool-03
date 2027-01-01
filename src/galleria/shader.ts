import { marketFinish, marketVeil } from './marketFinish'
import { axle, wheelX } from './parade/shroud'
import { paperMotion } from './parade/motion'
import { figureFinish } from './parade/finish'
import { lampVisibility } from '../fieldlight'
import { returnRun } from './plan'
import {
  courtAir,
  diffuser,
  courtFloor,
  cladding,
  floorVeil,
  displayGlass,
  basinSurface,
  floatStone,
  planting,
} from './courtFinish'
const tracks = returnRun
  .slice(1)
  .map(([x, z], i) => {
    const [a, b] = returnRun[i]
    return `casterMark(xz,vec2(${a},${b}),vec2(${x},${z}),${(0.38 + i * 0.59).toFixed(2)})`
  })
  .join('+')

// Pixel-space coordinates avoid a second atlas descriptor. A negative U is
// a vertex sample on a turned profile rather than a rectangular chart.
export const mallVert = /* glsl */ `
attribute vec4 paper;
attribute vec2 chart;
${paperMotion}
uniform sampler2D tMallLight;
varying vec4 paint;
centroid varying vec3 P,N,lit;
varying vec2 st;
varying vec3 original;
varying vec3 incident;
uniform vec4 develop;
uniform float sculptureY,fieldsEnd;
vec3 lobe(vec2 local,float plane,float direction){
  vec2 extent=vec2(textureSize(tMallLight,0));
  vec2 uv=vec2(local.x+48.*(plane*6.+direction),local.y+fieldsEnd-27.);
  return (exp2(texture2D(tMallLight,uv/extent).rgb*9.)-1.)*.03125;
}
vec3 volume(vec3 p,vec3 n){
  vec3 axis=vec3(0.,2.,4.)+step(vec3(.0),n);
  vec2 t=clamp(p.xz-vec2(106.,-9.)+vec2(25.,13.5),vec2(.5),vec2(47.5,26.5));
  float deck=step(3.6,sculptureY)*(1.-develop.w);
  float z=clamp((p.y-5.2*deck-.274)/.687,.0,5.999)+7.*deck;
  float y=floor(z);
  vec3 nn=n*n;
  vec3 low=nn.x*lobe(t,y,axis.x)+nn.y*lobe(t,y,axis.y)+nn.z*lobe(t,y,axis.z);
  vec3 high=nn.x*lobe(t,y+1.,axis.x)+nn.y*lobe(t,y+1.,axis.y)+nn.z*lobe(t,y+1.,axis.z);
  return mix(low,high,fract(z));
}
vec3 fetchLux(ivec2 xy){return (exp2(texelFetch(tMallLight,xy,0).rgb*9.)-1.)*.03125;}
void main(){
  vec4 p=modelMatrix*vec4(lag(position,uv,paper.w),1.);
  P=p.xyz;
  N=mat3(modelMatrix)*normal;
  paint=paper;st=uv;original=position;
  incident=vec3(0.);
  if(chart.x==0.&&chart.y>0.){
    int i=int(chart.y)-1;
    float ao=fetchLux(ivec2(i%4096,i/4096+int(fieldsEnd))).r;
    incident=volume(p.xyz,N/max(.0001,length(N)))*(.301+.699*ao);
  }
  lit=chart.x<0.?fetchLux(ivec2(abs(chart))):vec3(chart,-1.);
  gl_Position=projectionMatrix*viewMatrix*p;
  // A few mm of relief on painted sign faces fall below the camera's
  // depth precision across the court. Bias just these applique layers,
  // fading to physical depth at reading distance.
  if(paper.w==16.||paper.w==17.||paper.w==28.)
    gl_Position.z-=.00000056*gl_Position.w*smoothstep(5.,23.,gl_Position.w);
}
`

export const mallFrag =
  /* glsl */ `
uniform float banks,sculptureY,flash,time,quality,mirror,mirrorHeight,floorMirror,probeBake,groove,houseLoss;
uniform vec3 beamOrigin,beamDir;
uniform vec4 tide,develop,firstCard,lastCard,badgeCard,patches[2];
uniform vec3 roofDrops[2];

uniform sampler2D tProof,tFilm;
uniform sampler2D tMallLight,tLetter,tMirror,tField,tWalnut,tPaint,tSteel,tPile,tDamage;
uniform samplerCube tCourt,tShop;
uniform vec3 shopAt,shopHalf;
uniform mat4 mirrorVP,vaultVP,paradeVP;
uniform highp sampler2DShadow tVault,tParade;
varying vec4 paint;
centroid varying vec3 P,N,lit;
varying vec2 st;
varying vec3 original;
varying vec3 incident;
` +
  lampVisibility +
  /* glsl */ `
float offGrid(){
  float x=P.x-106.;
  if(P.z>13.3 || (P.z>4.04 && abs(x-30.)<2.29&&P.y<4.))return .0;
  float east=smoothstep(1.58,2.17,banks);
  float center=smoothstep(4.31,5.019,banks);
  float west=smoothstep(6.76,7.532,banks);
  float on=mix(mix(west,center,smoothstep(-11.,-.6,x)),east,smoothstep(.6,11.,x));
  float local=max(1.-on,houseLoss*smoothstep(7.154,7.532,banks));
  return local*(1.-develop.w)*(1.-probeBake)*smoothstep(-33.,-22.,x);
}
vec4 printAt(vec2 uv){
   vec2 dim=vec2(textureSize(tLetter,0));
   return texture2D(tLetter,vec2(uv.x,uv.y*(dim.x/dim.y)));
}
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float hash(vec2 q){
  vec3 p=fract(q.xyx*vec3(.1099,.1151,.1361));p+=dot(p,p.yzx+19.19);
  return fract((p.x+p.y)*p.z);
}
float aa(float a,float w){float e=max(.00004,fwidth(a)*.54);return 1.-smoothstep(w-e,w+e,a);}
// Two narrow parallel tyres. A second scuff from the swivel appears on
// bends. Use world-space arc lengths so the abrasions join across tiles.
float casterMark(vec2 p,vec2 a,vec2 b,float phase){
  vec2 v=b-a;
  float len=length(v);
  vec2 up=v/len;
  float x=dot(p-a,up),y=dot(p-a,vec2(up.y,-up.x));
  float fade=smoothstep(0.,.38,min(x,len-x));
  float groove=abs(abs(y+.027*sin(1.32*x+phase))-${wheelX.toFixed(3)});
  float tread=.64+.28*cos(${(1 / axle).toFixed(3)}*x+phase);
  return fade*tread*(.42*aa(groove,.034)+.36*aa(abs(groove-.023),.009)+.21*aa(groove,.093));
}
float edge(float x){return abs(fract(x+.5)-.5);}
float seams(vec2 q,vec2 pitch,float w){
  vec2 u=abs(fract(q/pitch+.5)-.5)*pitch;
  vec2 a=max(vec2(.0001),fwidth(q)*.5);
  vec2 m=(1.-smoothstep(w-a,w+a,u))*min(vec2(1.),vec2(w*2.)/a);
  return max(m.x,m.y);
}
vec3 bulb(vec3 n){
  if(flash<.001)return vec3(.0);
  vec3 l=beamOrigin-P;
  float d=length(l);
  l/=max(.001,d);
  float r=1.-max(0.,dot(-l,beamDir));
  float pat=1.6*exp(-r*10.)+5.8*exp(-r*79.)+.7*exp(-sq((r-.034)*46.));
  return vec3(1.05,1.,.825)*pat*max(0.,dot(n,l))*flash*lampShade(P,n,l,d)/(1.+.35*d*d);
}
${courtAir}
vec3 reflection(vec3 p,vec3 v,float mip){
  if(probeBake>.5) return vec3(.082);
  vec3 dir=mix(vec3(-1.),vec3(1.),step(vec3(0.),v))*max(vec3(.0001),abs(v));
  // The high storefront displays open onto the court, even though
  // the curved TV tubes sit behind the lease line.
  if(p.y>5.21&&p.z>13.148&&p.z<14.522&&abs(p.x-8.8)<4.194&&v.z<-.085)
    p.z=12.972;
  if(abs(p.z)>13.148||p.x>22.141){
    vec3 q=p-shopAt;
    if(shopHalf.x<.01||any(greaterThan(abs(q),shopHalf+.008)))return vec3(.031,.029,.021);
    vec3 span=(sign(dir)*shopHalf-q)/dir;
    vec3 offset=vec3(shopAt.x==8.8?-1.364:0.,0.,shopAt.x==24.?4.29:0.);
    vec3 bounce=q+v*max(.0,min(span.x,min(span.y,span.z)))-offset;
    return textureLod(tShop,bounce,max(.0,mip-.75)).rgb;
  }
  if(p.x< -22.)return vec3(.039,.041,.032);
  vec3 hit=(mix(vec3(-22.,0.,-13.),vec3(22.,10.45,13.),step(vec3(0.),v))-p)/dir;
  // Only rays crossing the void see the clerestory, never the ceiling over the aisles.
  vec2 projected=abs(p.xz+v.xz*hit.y);
  if(v.y>0. && projected.x<15.28 && projected.y<6.67) hit.y=(17.76-p.y)/dir.y;
  float inside=min(hit.x,min(hit.y,hit.z));
  vec3 fromProbe=p+v*max(.0,inside)-vec3(0.,3.31,0.);
  return textureLod(tCourt,fromProbe,mip).rgb;
}
float shadowGather(highp sampler2DShadow depth,vec3 q,float r) {
  if(any(greaterThan(abs(q-.5),vec3(.495))))return 1.;
  vec3 u=vec3(r,0.,0.);
  return (texture(depth,q)+texture(depth,q+u)+texture(depth,q-u)+texture(depth,q+u.yxz)+texture(depth,q-u.yxz))*.2;
}
float vault(vec3 p) {
  vec3 coord=(vaultVP*vec4(p,1.)).xyz*.5+.5;
  return shadowGather(tVault,coord,.00156);
}
float shade(vec3 p,float offset) {
  vec3 q=(paradeVP*vec4(p,1.)).xyz*.5+.5;
  return shadowGather(tParade,q,offset);
}
vec3 plaster(vec2 t) {
  vec3 a=texture2D(tPaint,t*.336).rgb;
  return mix(vec3(1.),a*1.52,.49);
}
vec3 number(vec2 t) {
  return texture2D(tField,t).rgb;
}
void main(){
  if(mirror>.5&&P.y<mirrorHeight+.0065)discard;
  int m=int(paint.a+.5);
  vec3 v=cameraPosition-P;
  float dist=length(v);v/=max(.0001,dist);
  vec3 n=normalize(N);
  vec3 col=paint.rgb;
  vec3 p=P-vec3(106.,0.,-9.);
  bool sculpture=lit.x==0.&&lit.z<-.5&&m!=10&&m!=15&&m!=17&&m!=18&&m!=21&&m!=30;
  if(sculpture&&!gl_FrontFacing)n=-n;
  vec2 q=abs(n.y)>.66?p.xz:vec2(abs(n.x)>.72?p.z:p.x,p.y);
  vec2 u=q+vec2(.147,-.253)*dot(p,abs(n));
  // Wheels, sleeves and wood share finishes with the building. Keep
  // the weave and scratches attached to each moving part.
  if(sculpture){
    q=original.xy+original.z*vec2(.635,-.477);
    u=q;
  }
  // Avoid stretching paint around circular columns as the normal turns.
  if(m==41)u=vec2(dot(p.xz,vec2(.798,.662)),p.y+.206*p.z);
  float facing=sat(dot(v,n)),rim=pow(1.-facing,4.);
  float trim=0.,gloss=0.,coverage=1.,finish=.65;
  vec3 grain=number(u*.234);
  vec3 stain=number(u*.0527+vec2(.039,.54));
  float base=grain.x-.5,coarse=stain.x-.5;
  float grit=grain.y-.5;
  float floorY=P.y>5.19?5.2:p.y<-.1?-4.4:0.;
  float dirt=1.-smoothstep(.0,.59,abs(P.y-floorY));
  vec3 lux=lit.z<-.5?vec3(0.):lit;
  if(lit.z<-.5&&lit.x>0.){
    vec2 xy=lit.xy/vec2(textureSize(tMallLight,0));
    lux=(exp2(textureLod(tMallLight,xy,0.).rgb*9.)-1.)*.03125;
  }
  float loss=offGrid();
  float powered=1.-loss;
  bool theatre=p.x>22.18&&p.y>5.2;
  float backup=(p.x< -22.)?.803:theatre?.55:0.;
  if(p.x< -18.7&&p.z>3.8&&p.z<6.&&p.y<5.&&m!=17)backup=.38;
  if(abs(p.x+16.503)<.18&&abs(p.z+11.716)<.18&&p.y>10.2)backup=.113;
  if(abs(p.x+19.2)<.18&&abs(p.z+4.81)<.18&&p.y>10.2)backup=.372;
  if(abs(p.x-21.171)<.17&&abs(p.z+3.11)<.17&&p.y<3.2)backup=.247;
  if(abs(p.x-19.2)<.17&&abs(p.z)<.17&&p.y<5.)backup=.308;
  if(abs(p.x+12.63)<.19&&abs(abs(p.z)-10.5)<.16&&p.y>10.2)backup=.241;
  if(abs(abs(p.x)-8.4)<.17&&abs(abs(p.z)-7.451)<.134&&p.y>7.719)backup=.341;
  if(p.x< -21.&&p.x>-22.&&m==17&&p.y<5.)backup=.38;
  if(p.x>18.7&&p.x<22.18&&p.z>3.8&&p.y>9.45)backup=.283;
  if(abs(abs(p.x)-8.42)<.142&&abs(abs(p.z)-10.5)<.142&&p.x*p.z<0.)backup=.082;
  if(abs(p.z)>18.&&p.y<3.4&&p.x< -7.8&&p.z< -18.)backup=.216;
  bool inShop=abs(p.z)>13.1||p.x>22.18;
  vec3 standby=vec3(.918,.951,1.041);
  standby=mix(standby,vec3(1.169,.963,.649),smoothstep(18.,24.,p.x));
  if(p.x< -22.)standby=mix(standby,vec3(1.056,.992,.79),1.-smoothstep(-25.,-22.,p.x));
  // The emergency solution is stored as luma. Restore the warmer
  // temperature near the sealed-beam heads and the surviving sconces.
  if(p.y>5.18){
    float gang=1.-smoothstep(2.06,6.434,distance(p.xz,vec2(-.55,-10.47)));
    vec2 wall=vec2(-9.52,8.916);
    float jamb=1.-smoothstep(2.47,5.44,distance(vec2(p.x,abs(p.z)),wall));
    float east=1.-smoothstep(.9,3.76,distance(p.xz,vec2(8.4,7.45)));
    standby=mix(standby,vec3(1.565,.937,.484),max(gang,max(jamb,east)));
  }
  // Red and blue are the two ends of the mains spectrum. Standby is
  // an independent, more finely quantized solution of the same room.
  vec3 marketLux=lux.rbg;
  vec3 veneer=vec3(0.);
  vec3 day=vec3(lux.r,mix(lux.r,lux.g,.554),lux.g);
  day.g+=.049*max(0.,lux.g-lux.r)*step(-.02,p.y)*
         (1.-smoothstep(21.12,22.,abs(p.x)))*(1.-smoothstep(12.14,13.,abs(p.z)));
  if(p.y<4.19&&p.x>22.)day.g*=1.+.064*smoothstep(22.,26.,p.x);
  // The roof grids still admit cold sky light when the ballasts trip.
  // Apply the extra gain to that solution alone, before the banks fade up.
  float court=smoothstep(-23.,-20.41,p.x)*(1.-smoothstep(20.72,22.35,p.x))*
              (1.-smoothstep(11.82,14.03,abs(p.z)));
  standby*=1.+3.314*court;
  lux=mix(day,standby*(lux.b*.158),loss);
  // In the independent tunnel circuit both solves see the very same
  // fluorescent banks. Here the standby channel is the missing green.
  float subway=max(smoothstep(22.26,23.85,p.z),step(p.x,-31.376)*smoothstep(10.,18.,p.z));
  if(subway>0.)lux=mix(lux,marketLux,subway);
  if(m==18){
${diffuser}
  }
  if(m==55){
    gl_FragColor=vec4(transmission(mix(col*lux,vec3(1.781,1.189,.654),loss),dist,p),1.);
    return;
  }
  if(m==15) {
    float on=mix(inShop?.46:.872,backup,loss);
    if(subway>.0 || (p.z>13. && p.x>27.9&&p.y<4.)) on=.81;
    if(p.x>22. && abs(p.y-4.156)<.002) {
      vec2 local=fract(p.xz/vec2(1.213,.608))-.5;
      float tube=.901-.136*cos(local.y*25.133);
      float end=1.-smoothstep(.35,.471,abs(local.x));
      on*=tube*(.691+.309*end+.107*grit);
    }
    if(abs(p.x-26.451)<.005&&p.y>8.6&&abs(p.z)<.085)on=develop.y<0.?.013:1.2+.1*sin(time*75.);
    if(abs(p.y-6.505)<.013&&abs(p.z)<.133&&p.x>23.21&&p.x<26.45)on=max(develop.z,step(.0,develop.y))+.025;
    if(p.z< -16.1&&p.z> -16.28&&abs(p.y-1.109)<.018)on=develop.x+.06;
    gl_FragColor=vec4(transmission(col*on*(.985+.079*base+.01*sin(time*12.)),dist,p),1.);
    return;
  }
  if(m==10){
${displayGlass}
  }
  if(m==30){
    vec3 proof=develop.w>.5?vec3(0.):texture2D(tProof,st).rgb;
    float value=dot(proof,vec3(.29,.6,.11));
    vec3 emulsion=vec3(.99,.781,.593)*pow(sat(value/(value+.336)),1.32);
    vec2 gate=vec2(fract(st.x*3.),st.y);
    float edgeY=abs(gate.y-.5);
    float rebate=max(smoothstep(.438,.452,edgeY),smoothstep(.482,.49,abs(gate.x-.5)));
    float sprocket=aa(abs(edgeY-.472),.013)*aa(abs(fract(gate.x*8.)-.5),.151);
    vec3 baseFilm=vec3(.012,.006,.003);
    vec3 light=mix(emulsion*.902,baseFilm,rebate);
    vec3 dark=(vec3(.0065,.0038,.003)+emulsion*.081)*(.92+.18*base+.18*grit);
    dark*=1.-.61*rebate;
    // The switch controls the backlight. A camera lamp can glint on
    // the emulsion but never reveals the same transmitted image.
    dark*=mix(1.,.061,loss);
    dark+=bulb(n)*(.012+emulsion*.097);
    vec3 frame=mix(dark,light,develop.x);
    gl_FragColor=vec4(mix(frame,vec3(1.,.862,.633)*mix(.032,.691,develop.x),sprocket),1.);
    return;
  }
  if(m==34 && develop.y>=0. && develop.w<.5){
    float t=develop.y;
    float frame=floor(t*12.);
    vec2 uv=st/vec2(8.3,3.606);
    uv+=(vec2(hash(vec2(frame,37.)),hash(vec2(37.,frame)))-.5)*vec2(.002,.004);
    vec4 lettering=t<3.16?firstCard:lastCard;
    vec3 reel=printAt(lettering.xy+lettering.zw*vec2(uv.x,1.-uv.y)).rgb;
    float luma=dot(texture2D(tFilm,uv).rgb,vec3(.24,.61,.15));
    if(t>=3.16&&t<=19.97)reel=vec3(.92,.934,.782)*pow(sat(luma/(.159+luma)),1.25);
    float edge=1.-.72*dot(uv-.5,uv-.5);
    float dust=hash(floor(uv*vec2(384.,235.))+.1221*frame);
    float dropout=hash(vec2(floor(uv.x*850.),floor(frame*.035)));
    float gain=smoothstep(.211,1.28,t)*(1.-smoothstep(23.5,24.47,t));
    reel*=gain*(.417+.051*hash(vec2(frame,22.0)))*edge*(dropout>.9965?.438:1.);
    reel+=.0215*(dust-.441)*gain;
    gl_FragColor=vec4(max(vec3(.004),reel*.917+vec3(.01,.008,.006)),1.);
    return;
  }
  if(m==36) {
    float y=(p.y-1.112)/.428;
    float offset=hash(vec2(sign(p.x-9.),floor((p.z-14.63)/1.64)));
    vec3 tube=printAt(st).rgb;
    float roll=fract(y*.68-time*.326+offset);
    float blink=smoothstep(.048,.114,abs(y-.23));
    float sync=mix(1.-.79*smoothstep(.65,.76,fract(time*.61)),1.,blink);
    float stripe=1.-.134*exp(-sq((roll-.27)*9.));
    float edge=1.-.44*sq(y-.5);
    tube=tube*tube*stripe*edge*sync;
    vec3 ref=reflection(p,reflect(-v,n),2.31);
    gl_FragColor=vec4(transmission((tube*.277+ref*.013)*mix(1.,.009,loss),dist,p),1.);
    return;
  }
  if(m==35){
    vec2 polar=p.xz-vec2(7.807,-20.463);
    float rad=length(polar);
    if(rad>.227)discard;
    float a=atan(polar.y,polar.x);
    float spin=clamp(groove-.18,0.,11.961)*3.49066;
    float grooves=.821+.132*cos(rad*1424.)*(1.-smoothstep(.001,.003,fwidth(rad)));
    float shine=.044+.221*pow(abs(sin(a+v.x-.357)),21.);
    col=vec3(.019,.021,.022)*grooves*(1.+shine*4.);
    if(rad<.063){
      col=vec3(.41,.121,.041)*(.93+.22*grit);
      if(cos(a+spin)>.716&&rad>.021&&rad<.057)col*=.237;
      if(cos(a+spin)<-.21&&abs(rad-.043)<.004)col=vec3(.702,.529,.327);
    }
    gloss=rad<.063?.007:shine*.728;
  }
  if(m==16||m==17||m==28){
    vec4 card=printAt(st);
    if(card.a<.414)discard;
    col*=card.rgb*card.rgb*(.947+base*.215+grit*.139);
    if(m==17){
      float edge=1.-.082*sat((dist-3.)*.07);
      float fixture=mix(p.x< -22.?1.:.663,backup+.008,loss);
      if(abs(p.x+18.94)<.23 && abs(p.z-1.71)<1.03 && p.y<2.12){
        vec2 local=vec2((p.z-1.71)/.909,(p.y-1.28)/.685);
        float sleeve=.907+.067*cos(local.x*12.566)+.038*cos(local.y*7.854);
        vec2 mount=smoothstep(vec2(.77),vec2(1.),abs(local));
        col*=sleeve*(1.-.171*mount.x-.156*mount.y);
      }
      if(p.z< -17.93&&p.z> -18.04&&p.y>7.45&&p.y<8.43){
        float cell=fract((p.x+8.8*floor(.5-p.x/8.8))/2.663+.5);
        float vertical=(p.y-7.95)/.8;
        float glow=.938+.083*cos(3.14159*vertical*4.);
        glow*=smoothstep(.0,.05,min(cell,1.-cell))*.27+.73;
        col*=glow*(1.-.368*sq(vertical));
      }
      gl_FragColor=vec4(transmission(col*edge*(fixture+.32*bulb(n)),dist,p),1.);
      return;
    }
    gloss=m==16?.014:.004;
  }
  if(m==31) {
    // Integrate each strip across the pixel footprint. The shutter
    // stays open to the display even when many links fit in a pixel.
    vec2 diamond=vec2(q.x+q.y*.56,q.x-q.y*.56)*11.2+.064;
    vec2 span=max(vec2(.001),fwidth(diamond));
    vec2 a=diamond-.5*span,b=diamond+.5*span;
    vec2 bars=clamp(((floor(b)-floor(a))*.128+min(fract(b),.128)-min(fract(a),.128))/span,0.,1.);
    coverage=1.-(1.-bars.x)*(1.-bars.y);
    if(coverage<.006)discard;
    float rib=abs(fract(diamond.x-.064)-.5);
    col*=.79+.32*min(1.,15.*rib+span.x)+grit*.192;
    gloss=.021;
  }
  if(m==2){
    vec2 xz=p.xz;
    float marks=0.;
    if(P.y<.01)marks=${tracks};
${courtFloor}
  } else if(m==22){
${basinSurface}
  } else if(m==24){
    col*=.84+base*.512+coarse*.61+.234*grit+.094*grain.z;
    col*=1.-.36*seams(q,vec2(1.68),.004);
    float grime=smoothstep(.094,.313,coarse+.8*base+.58*grit);
    float perimeter=smoothstep(1.24,1.64,abs(p.z-(p.x< -35.?0.:4.)));
    col*=1.-(.263+.252*perimeter)*grime;
    trim=(.008+.021*rim)*(1.-grime);
  } else if((m==5||m==4) && max(abs(p.x),abs(p.z))<2.89 && p.y<1.){
${floatStone}
  } else if(m==4 && p.x>22. && p.y<.02){
    // Different from the glazed field outside, a glue-down vinyl floor.
    // Scattered replacement squares and an old contrasting perimeter.
    vec2 field=p.xz-vec2(22.,.1525);
    vec2 key=floor(field/.305);
    float row=abs(key.y+1.);
    float run=max(row-37.,abs(key.x-26.)-20.);
    float tape=1.-step(.5,abs(run));
    float id=hash(key);
    float bond=seams(field,vec2(.305),.00129);
    vec2 layup=id>.5?u:u.yx;
    float fibre=number(layup*vec2(.76,2.79)).g-.5;
    vec2 spot=number(u*.653).rg-.5;
    float wax=smoothstep(.149,.357,spot.g+.42*base+.56*grit);
    col*=mix(vec3(1.07,1.147,1.285),vec3(.428,.536,.555),tape);
    col*=1.+.38*base+.287*grit+.517*coarse+.54*fibre-.29*bond-.17*wax;
    col*=.927+id*.122-.142*step(.975,id);
    gloss=.013*(1.-.617*wax)*(1.-.831*bond);
  } else if(m==1||m==4||m==5||m==25){
    vec2 size=m==1?vec2(.049):m==4?vec2(.192,.099):m==25?vec2(.417,.199):vec2(.79,1.09);
    vec2 tiled=q;
    if(m==25||m==4)tiled.x+=.5*size.x*mod(floor(tiled.y/size.y),2.);
    float joint=seams(tiled,size,m==1?.00145:m==4?.00279:.00214);
    float shade=hash(floor(tiled/size)+vec2(.523,-.573))-.5;
    float g=m==5?.518:.253;
    col*=.973+base*g+grit*.168+coarse*.46+shade*(m==1?.491:.165);
    col=mix(col,m==1?vec3(.296,.277,.248):col*.537,joint*.88);
    col*=1.-dirt*(.169+.73*coarse);
    gloss=(m==1?.049:m==4?.017:.007)*(1.-joint*.869);
    if(m==25)col*=p.y<1.12?vec3(.156,.314,.248):vec3(1.);
    if(m==1){
      float tideMark=1.-smoothstep(.008,.042,abs(p.y-.341+grit*.037+base*.028));
      float scale=smoothstep(.084,.32,coarse+.62*base+.47*grit);
      float bloom=sat(.64*scale+tideMark*(.471+.862*base));
      col=mix(col,vec3(.373,.342,.23),bloom*.55);
      col*=1.-.43*smoothstep(.466,.778,grain.y-.53*base-.14*grain.b);
      gloss*=1.-.76*bloom;
    }
    if(abs(n.y)<.37){
      vec2 drip=number(u*vec2(1.11,.098)).xy-.5;
      float streak=smoothstep(.046,.312,drip.x+drip.y*.526+coarse*.71+grit*.35);
      float edge=1.-smoothstep(.11,1.,p.y-floorY);
      col*=1.-(.145+.29*edge)*streak;
    }
  } else if(m==11||m==0||m==9){
    col*=plaster(u)*(.981+.389*base+.23*coarse+.188*grit);
    if(m==11) {
      float gap=seams(q,vec2(1.213,.608),.005);
      col*=1.-.544*gap+.07*(hash(floor(q/vec2(1.213,.608)))-.5);
      float damp=stain.x+.372*grain.b+.41*base+.31*grit;
      col*=1.-.247*smoothstep(.818,.991,damp);
      col*=1.-.129*aa(abs(damp-.901),.011);
      col*=mix(vec3(1.),vec3(.917,.855,.69),smoothstep(.781,.976,damp));
    } else col*=1.-dirt*(.16+.37*base);
  } else if(m==3||m==6||m==19||m==26||m==32){
    vec3 oxid=texture2D(tSteel,u*vec2(.724,.516)).rgb;
    col*=.753+.461*oxid.g+.329*base+.177*coarse+.14*grit;
    gloss=m==3?.128:m==6?.086:m==19?.028:m==32?.122:.051;
    if(m==32&&p.y>5.21&&abs(p.x-8.8)<4.194&&p.z>13.14&&p.z<14.14)gloss=.213;
    gloss*=1.+base*.342+coarse*.478;
  } else if(m==7){
    vec3 grainV=texture2D(tWalnut,u*vec2(.397,.845)).rgb;
    col*=.537+grainV*1.71;
    float scratch=smoothstep(.089,.37,base-grit*.727+coarse*.57);
    col=mix(col,col*1.311+vec3(.047,.028,.011),scratch*.438);
    gloss=.021*(1.-.783*scratch);
  } else if(m==40){
    // Cut yardage follows each garment, including the sleeve and side seam.
    float style=floor(st.x+.5);
    vec2 pattern=st+vec2(.0024*base,.0035*grit);
    vec2 grid=pattern/(style<1.5?.041:style<2.5?.066:.016);
    vec2 strength=1.-smoothstep(vec2(.058),vec2(.393),fwidth(grid));
    vec2 line=(1.-smoothstep(vec2(.054),vec2(.141),abs(fract(grid)-.5)))*strength;
    col*=.945+.117*base+.226*coarse+.335*grit+.162*texture2D(tPile,pattern*1.4).g;
    if(style<2.5){
      col*=1.-dot(line,vec2(.26,.217));
      col+=vec3(.021,.017,.012)*dot(strength,1.-smoothstep(vec2(.025),vec2(.067),abs(fract(grid+.201)-.5)));
    }else col+=vec3(.078,.066,.052)*line.x;
    col+=.012*rim;
  } else if(m==8||m==23||m==27){
    col*=texture2D(tPile,q*.37).g*.781+.647+.23*base+.351*coarse;
    if(m==23){
      float r=length(fract(q*2.04)-.5);
      float pattern=aa(abs(r-.332),.014);
      col*=1.+.118*pattern;
      col*=1.-.342*smoothstep(.091,.347,coarse+grit*.58+base*.91);
    }
  } else if(m==41){
    vec2 across=vec2(dot(p.xz,vec2(-.627,.823)),p.y+.174*p.x);
    vec3 paint=mix(plaster(u),plaster(across),.43);
    float low=1.-smoothstep(.18,.842,p.y);
    float stain=smoothstep(.026,.186,base*grit+.083*coarse);
    float wear=aa(abs(p.y-.753+grit*.08+.04*base),.008);
    col*=paint*(1.+.28*base+.227*coarse+.23*grit-.27*low-.184*wear*stain);
    col+=vec3(.071,.05,.025)*stain;
  } else if(m==42){
    float t=(p.z>13. && p.x>27.8?p.x:p.z)/.0094;
    float visible=1.-smoothstep(.072,.62,fwidth(t));
    float tooth=visible*(.163*cos(t*6.28318)-.46*aa(edge(t),.087));
    float seam=aa(abs(st.y-.331),.004);
    vec2 border=min(st,vec2(1.346,.844)-st);
    float screw=aa(distance(border,vec2(.061,.057)),.012);
    float rub=smoothstep(.171,.336,.88*grit+.63*base-.18*coarse);
    col*=.942+tooth+.32*grit+.21*base+.36*coarse-.39*seam-.52*screw-.163*rub;
    gloss=.042*(1.-.57*rub);
  } else if(m==43){
    // Flat, oxidised edges and a satin track where hands used to rest.
    float wear=abs(n.y);
    col*=.957+.395*base+.71*coarse+.41*grit+.34*wear;
    gloss=.0027+.0112*wear;
  } else if(m==12||m==13){
    float t=m==12?p.y/.058:p.z/.0118;
    float visible=1.-smoothstep(.04,.564,fwidth(t));
    float roll=cos(t*6.28318);
    col*=.826+.4*base+.377*coarse+.26*grit+visible*(.22*roll-.326*aa(edge(t),.069));
    gloss=.022;
    if(m==12 && abs(n.y)<.1){
      vec2 film=number(u*vec2(.719,.074)).xz-.5;
      float rust=smoothstep(.14,.36,film.x+.58*base+.163*coarse);
      float low=1.-smoothstep(.08,.611,p.y-floorY);
      float path=1.-smoothstep(.0,.044,abs(fract(t*.2)-.811));
      float oil=sat(rust*(.41+.639*low)+.211*path+.337*low*abs(grit));
      col*=mix(vec3(1.),vec3(.579,.414,.31),oil);
      n=normalize(n+vec3(.0,.172*visible*sin(t*6.28318),0.));
      gloss=.038*(1.-.68*oil);
    }
    if(m==13){
      float track=abs(abs(p.z+5.2)-.814);
      col*=1.12-.19*smoothstep(.24,.67,track);
    }
  } else if(m>=62 && m<=69){
${marketFinish}
  } else if(m==60){
    vec2 mesh=(q.xy+vec2(-q.y,q.x))/.026;
    float wire=seams(mesh,vec2(1.),.038);
    float bulbLine=abs(reflect(-v,n).y-.39+.017*base);
    col*=.954+.68*coarse+.244*grit-.625*wire;
    gloss=.284+.61*rim;
    col+=vec3(.108,.15,.139)*aa(bulbLine,.012)*(.32+.43*grit);
  } else if(m==61){
    vec2 brushed=number(u*vec2(.098,3.29)).xy-.5;
    float sanding=smoothstep(.092,.31,brushed.y+grit*.58+base*.47);
    float smear=.556+.298*base+.19*grit+.302*coarse;
    if(abs(n.y)>.66){
      float t=p.x/.009;
      smear*=1.-.253*aa(edge(t),.14)*(1.-smoothstep(.051,.71,fwidth(t)));
    }
    col*=.813*smear+.176*sanding;
    gloss=.127-.057*sanding;
  } else if(m==56){
    float table=floor(st.x*.25+.5);
    vec2 local=st-vec2(table*4.,0.);
    vec2 off=vec2(hash(vec2(table,8.42)),hash(vec2(8.42,table)))-.5;
    vec2 ring=local-.656*off;
    float wet=aa(abs(length(ring)-.038+.002*grit),.0031)*smoothstep(-.14,.121,base+coarse);
    float crumbs=smoothstep(.447,.616,grit+number(u*1.967).b*.619);
    float salt=number(u*2.768).g-.5;
    col*=1.+.239*base+.204*grit+.167*coarse+.36*salt-.173*crumbs;
    col*=mix(vec3(1.),vec3(.811,.675,.431),wet);
    gloss=.023+.011*base;
  } else if(m==20){
    col*=.91+.42*base+.415*grit;
    gloss=.011;
${cladding}
${planting}
  } else if(m==14){
    lux+=(vec3(.025,.041,.018)+.084*abs(n.y)*vec3(.8,.85,.43))*mix(1.,.005,loss);
    col*=.98+base*.42+grit*.26;
    gloss=.012;
  }
  vec3 solar=normalize(vec3(.408,1.,-.488));
  float deckY=sculptureY*(1.-develop.w);
  float distanceAbove=p.y-deckY;
  vec3 varnish=vec3(.0);
  if(sculpture){
    ${figureFinish}
  } else if(tide.w>.5&&probeBake<.5&&distanceAbove>=-.061&&distanceAbove<4.6&&length(p.xz-tide.xy)<5.43){
    vec2 d=p.xz-tide.xy;
    vec2 local=mat2(cos(tide.z),sin(tide.z),-sin(tide.z),cos(tide.z))*d;
    vec4 a=local.xyxy-patches[0],b=local.xyxy-patches[1];
    float nearWheel=min(min(dot(a.xy,a.xy),dot(a.zw,a.zw)),min(dot(b.xy,b.xy),dot(b.zw,b.zw)));
    // A bank of fluorescent tubes behaves like an area source. The
    // chassis occludes it over a much wider solid angle than any one tyre.
    vec2 edge=max(abs(local)-vec2(.29,.271),0.);
    vec2 offset=vec2(.113*tide.xy);
    if(deckY>4.)offset=vec2(.05*tide.x,.46*sign(tide.y));
    offset*=.67/max(1.,length(offset));
    vec2 body=d-offset;
    float contact=.756*exp(-dot(edge,edge)*10.72)+.792*exp(-nearWheel*101.);
    contact+=.125*exp(-.47*dot(d,d))+.276*exp(-.717*dot(body,body));
    float block=1.-shade(P,.012);
    lux*=1.-block*.135;
    float support=1.-smoothstep(.03,.72,distanceAbove);
    lux*=1.-min(.918,contact)*support;
    trim*=1.-min(.73,.51*contact)*support;
  }
  lux+=vec3(.0046,.0048,.0057)*(loss*court);
  if(subway>.01)lux*=mix(vec3(1.),vec3(.909,.749,.933),subway);
  // Narrow highlights follow rolled edges. Evaluate only the visible
  // part of the canopy, including the soffit's cut-off near the bottom.
  if(p.x>27.82 && p.x<32.18 && p.z>13. && p.z<26.26 && p.y<3.2){
    if(m==6||m==43||m==61||m==42||m==3||m==69){
      vec3 r=reflect(-v,n);
      float flight=(1.-smoothstep(23.41,25.08,p.z))*(1.-smoothstep(-1.64,-1.17,p.y)*smoothstep(22.54,23.55,p.z));
      float t=(3.39-p.y)/max(.063,r.y);
      vec2 hit=p.xz+r.xz*t;
      vec2 err=max(abs(hit-vec2(30.,15.46))-vec2(1.71,2.21),0.);
      float reflected=exp(-dot(err,err)/sq(.329+.168*t))*smoothstep(.062,.166,r.y);
      vec3 source=normalize(vec3(30.,3.39,15.41)-p);
      float edge=pow(sat(dot(normalize(source+v),n)),7.)*sat(n.y+.24);
      float power=(m==43?.097:m==42?.153:m==69?.56:.556)*(.87+.284*base+.177*grit);
      veneer+=vec3(.955,.899,.78)*flight*power*(.223*reflected+.098*edge);
    }
    if(m==16 && abs(p.x-30.)<.081 && p.z>22. &&
       p.z<23.61 && p.y< -3.)lux+=vec3(.208,.193,.156);
    if(p.z>20.25 && p.x<28.146)gloss*=.142;
  }
  vec3 lux0=max(vec3(0.),lux);
  lux0+=mix(vec3(.0031,.0033,.0037),vec3(.00168,.00156,.00163),loss);
  if(develop.x>.5&&p.z< -15.6&&abs(p.x+8.8)<1.24&&p.y>1.031&&p.y<2.12){
    // Coordinates of the tilted diffuser in retail.ts. Only the acrylic
    // and the two slips transmit the lamp. The ballast and the cabinet
    // below the opaque worktop cannot catch a circular pool of light.
    vec3 q=p-vec3(-8.8,1.3725,-16.4415);
    vec2 basis=normalize(vec2(.445,.323));
    float height=dot(q.yz,basis);
    vec2 uv=vec2(q.x,dot(q.yz,vec2(basis.y,-basis.x)));
    vec2 inset=vec2(.485,.275)-abs(uv);
    vec3 lamp=vec3(.515,.473,.389);
    if(abs(height)<.009&&min(inset.x,inset.y)>-.0015&&(m==19||m==16)){
      float edge=smoothstep(.006,.078,min(inset.x,inset.y));
      float diffuse=.93+.061*cos(uv.y*29.)+.03*grit;
      lux0+=lamp*diffuse*(.58+.42*edge)*(m==16?.386:1.);
    }else if(height>0.){
      vec3 ray=vec3(clamp(uv.x,-.412,.412),vec2(basis.y,-basis.x)*clamp(uv.y,-.218,.218))-q;
      float d2=max(dot(ray,ray),.001);
      float view=sat(dot(n,ray)*inversesqrt(d2))*smoothstep(.002,.121,height);
      lux0+=lamp*(.19*view/(1.+9.*d2));
    }
  }
  vec3 c=col*(lux0+bulb(n))+varnish+veneer;
  if(m==22) c*=.731;
  // Floor wax and glossy objects use the same projected ray. Keep a single
  // probe lookup site so the driver need not inline both projection trees.
${floorVeil}
  if((gloss>0. || probeWeight>0.) && probeBake<.5){
    float mip=probeWeight>0.?3.12+1.65*finish:(m==3||m==32?1.78:2.85);
    vec3 incoming=reflection(p,reflect(-v,n),mip);
    if(probeWeight>0.) c+=min(incoming,vec3(.587))*probeWeight;
    else {
      if(m==69)incoming/=1.+.74*incoming;
      if(m==65||m==42)incoming/=1.+8.61*incoming;
      float ambient=clamp(dot(lux0,vec3(.33))*.92+.045,.03,1.);
      c+=incoming*mix(1.,.012+backup*.278,loss)*(gloss*(.64+rim*2.41)*sqrt(ambient))*mix(vec3(1.),sqrt(col),m==3?.72:.21);
    }
  }
  if(m==69)c*=finish;
  if(develop.y>0.&&develop.w<.5&&p.x>26.13&&p.y>5.2&&abs(p.z)<10.63){
    float spill=smoothstep(26.,38.,p.x)*.115*(1.-smoothstep(3.9,10.6,abs(p.z)));
    c+=col*vec3(.721,.813,.787)*spill*sat(n.x+.27)*(.92+.103*sin(time*43.53));
  }
${marketVeil}
  gl_FragColor=vec4(transmission(max(c,vec3(0.)),dist,p),coverage);
}
`
