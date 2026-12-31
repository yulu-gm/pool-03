import { lampVisibility } from '../fieldlight'
import { returnRun } from './plan'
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
  vec4 p=modelMatrix*vec4(position,1.);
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
}
`

export const mallFrag =
  /* glsl */ `
uniform float banks,sculptureY,flash,time,quality,mirror,mirrorHeight,floorMirror,probeBake,groove,houseLoss;
uniform vec3 beamOrigin,beamDir;
uniform vec4 tide,develop,firstCard,lastCard;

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
  float groove=abs(abs(y+.027*sin(1.32*x+phase))-.62);
  float tread=.64+.28*cos(8.065*x+phase);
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
vec3 transmission(vec3 color, float dist,vec3 local){
  float d=max(0.,dist-.36);
  float mist=(1.-exp(-.00006*d*d))*smoothstep(-36.,-16.,local.x);
  vec3 tint=mix(vec3(.061,.063,.063),vec3(.016,.012,.01),smoothstep(21.,26.,local.x));
  tint*=1.-offGrid()*.954;
  return mix(color,tint,mist);
}
vec3 reflection(vec3 p,vec3 v,float mip){
  if(probeBake>.5) return vec3(.082);
  vec3 dir=mix(vec3(-1.),vec3(1.),step(vec3(0.),v))*max(vec3(.0001),abs(v));
  if(abs(p.z)>13.148||p.x>22.141){
    vec3 q=p-shopAt;
    if(shopHalf.x<.01||any(greaterThan(abs(q),shopHalf+.008)))return vec3(.031,.029,.021);
    vec3 span=(sign(dir)*shopHalf-q)/dir;
    vec3 offset=vec3(shopAt.x==8.8?-1.364:0.,0.,shopAt.x==24.?4.29:0.);
    vec3 bounce=q+v*max(.0,min(span.x,min(span.y,span.z)))-offset;
    return textureCube(tShop,bounce,max(.0,mip-.75)).rgb;
  }
  if(p.x< -22.)return vec3(.039,.041,.032);
  vec3 hit=(mix(vec3(-22.,0.,-13.),vec3(22.,10.45,13.),step(vec3(0.),v))-p)/dir;
  float inside=min(hit.x,min(hit.y,hit.z));
  vec3 fromProbe=p+v*max(.0,inside)-vec3(0.,3.31,0.);
  return textureCube(tCourt,fromProbe,mip).rgb;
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
  // Avoid stretching paint around circular columns as the normal turns.
  if(m==41)u=vec2(dot(p.xz,vec2(.798,.662)),p.y+.206*p.z);
  float facing=sat(dot(v,n)),rim=pow(1.-facing,4.);
  float trim=0.,gloss=0.,coverage=1.;
  vec3 grain=number(u*.234);
  vec3 stain=number(u*.0527+vec2(.039,.54));
  float base=grain.x-.5,coarse=stain.x-.5;
  float grit=grain.y-.5;
  float floorY=P.y>5.19?5.2:0.;
  float dirt=1.-smoothstep(.0,.59,abs(P.y-floorY));
  vec3 lux=lit.z<-.5?vec3(0.):lit;
  if(lit.z<-.5&&lit.x>0.){
    vec2 xy=lit.xy/vec2(textureSize(tMallLight,0));
    lux=(exp2(texture2D(tMallLight,xy).rgb*9.)-1.)*.03125;
  }
  float loss=offGrid();
  float powered=1.-loss;
  bool theatre=p.x>22.18&&p.y>5.2;
  float backup=(p.x< -22.)?.803:theatre?.55:0.;
  if(p.x< -18.7&&p.z>3.8&&p.y<5.)backup=.38;
  if(p.x>18.7&&p.z>3.8&&p.y>5.)backup=.283;
  if(abs(abs(p.x)-8.42)<.142&&abs(abs(p.z)-10.5)<.142&&p.x*p.z<0.)backup=.082;
  if(abs(p.z)>18.&&p.y<3.4&&p.x< -7.8&&p.z< -18.)backup=.216;
  bool inShop=abs(p.z)>13.1||p.x>22.18;
  vec3 standby=vec3(.918,.951,1.041);
  standby=mix(standby,vec3(1.169,.963,.649),smoothstep(18.,24.,p.x));
  if(p.x< -22.)standby=mix(standby,vec3(1.056,.992,.79),1.-smoothstep(-25.,-22.,p.x));
  // Red and blue are the two ends of the mains spectrum. Standby is
  // an independent, more finely quantized solution of the same room.
  vec3 day=vec3(lux.r,mix(lux.r,lux.g,.554),lux.g);
  // The roof grids still admit cold sky light when the ballasts trip.
  // Apply the extra gain to that solution alone, before the banks fade up.
  float court=smoothstep(-23.,-20.41,p.x)*(1.-smoothstep(20.72,22.35,p.x))*
              (1.-smoothstep(11.82,14.03,abs(p.z)));
  standby*=1.+3.314*court;
  lux=mix(day,standby*(lux.b*.158),loss);
  if(m==18){
    vec2 cell=fract((p.xz+vec2(.541,1.129))/vec2(.8948,1.082));
    float panes=hash(floor((p.xz+vec2(.541,1.129))/vec2(.8948,1.082)));
    float sky=(.907+panes*.103+base*.42+coarse*.376+.111*grit);
    sky*=.832+.168*smoothstep(.01,.116,min(min(cell.x,cell.y),min(1.-cell.x,1.-cell.y)));
    gl_FragColor=vec4(mix(vec3(.857,.827,.646),vec3(.0268,.0324,.0412),loss)*sky,1.);
    return;
  }
  if(m==15) {
    float on=mix(inShop?.46:.872,backup,loss);
    if(abs(p.x-26.451)<.005&&p.y>8.6&&abs(p.z)<.085)on=develop.y<0.?.013:1.2+.1*sin(time*75.);
    if(abs(p.y-6.505)<.013&&abs(p.z)<.133&&p.x>23.21&&p.x<26.45)on=max(develop.z,step(.0,develop.y))+.025;
    if(p.z< -16.1&&p.z> -16.28&&abs(p.y-1.109)<.018)on=develop.x+.06;
    gl_FragColor=vec4(transmission(col*on*(.985+.079*base+.01*sin(time*12.)),dist,p),1.);
    return;
  }
  if(m==10){
    if(probeBake>.5)discard;
    vec3 Nf=gl_FrontFacing?n:-n;
    float f=abs(dot(v,Nf));
    vec3 ref=reflection(p,reflect(-v,Nf),.68)*mix(1.,.011,loss);
    // Thin float glass. Most opacity comes from oblique reflections.
    vec3 wet=vec3(.013,.018,.016)*(.816+base*.52+grit*.208)+ref*.334;
    float swabs=smoothstep(.235,.457,base+grit*.52+coarse*.53);
    float haze=swabs*(1.-smoothstep(.0,1.7,p.y-floorY));
    wet+=vec3(.028,.021,.014)*haze;
    float alpha=clamp(.091+pow(1.-f,4.)*.482+base*.014+coarse*.023+.067*haze,.057,.59);
    gl_FragColor=vec4(wet*mix(1.,.052,loss)+bulb(Nf)*.041,alpha);return;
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
    vec2 grid=xz+vec2(.1525);
    vec2 pitch=vec2(.305);
    vec2 tile=floor(grid/pitch);
    float rand=hash(tile);
    float mottle=number(grid*.317+rand*.27).r-.5;
    float seam=seams(grid,pitch,.00228);
    float width=max(abs(xz.y)-8.36,abs(xz.x)-16.77);
    float under=step(.01,width);
    // A half-size brown inset every fifth tile in the court. The
    // perimeter switches to cut diagonals, interrupted at each door.
    float dark=step(max(abs(mod(tile.x+2.,5.)-2.),abs(mod(tile.y+2.,5.)-2.)),.122);
    float diagonal=abs(fract(xz.x/2.44+.5)-.5)+abs(fract(xz.y/2.44+.5)-.5);
    float band=aa(abs(width-1.11),.857)*under*mix(.62,.18,step(5.,P.y));
    float handle=(aa(abs(width-.176),.043)+aa(abs(width-2.01),.031))*(1.-.31*step(5.,P.y));
    float marks=0.;
    if(P.y<.01)marks=${tracks};
    float inlay=mix(dark*.742,1.-smoothstep(.458,.467,diagonal),band);
    vec3 aged=mix(vec3(1.),vec3(.396,.316,.269),sat(max(inlay,handle)));
    col*=aged;
    vec3 variation=vec3(.928,.897,.859)+.109*rand;
    vec2 normalMap=texture2D(tDamage,u*.227).xy-.5;
    col*=variation*(1.+base*.41+grit*.252+coarse*.389+.398*mottle);
    float scum=clamp(.748-stain.y-grain.z*.677-coarse*.7-grain.x*.51,.0,.72);
    float condition=coarse*.439+base*.746+grit*.351+.32*(mottle+rand*.37);
    float residue=smoothstep(.174,.312,condition);
    float etch=.573*residue+.375*aa(abs(condition-.192),.019);
    vec2 fleck=number(u*1.29).xy-.5;
    float dirt=smoothstep(.164,.336,fleck.x+.65*fleck.y-.13*rand);
    float worn=sat(scum+etch*.72+dirt*.43+marks*.52);
    col*=1.-.324*seam-.202*scum;
    col*=mix(vec3(1.),vec3(.693,.628,.541),etch);
    col*=1.-.42*dirt-.61*marks*sat(.624+2.24*base+2.04*fleck.x);
    col*=1.-.352*seam*smoothstep(.008,.26,.12-mottle+.22*grit);
    n=normalize(vec3(.0038*(rand-.5)+.012*normalMap.x+.0045*grit,1.,.0048*(hash(tile-7.)-.5)+.012*normalMap.y));
    trim=(.093+.355*rim)*(1.-.79*seam)*(1.12-.778*worn+grit*.245-.226*rand);
  } else if(m==22){
    float cover=stain.r+base*.39+.164*grain.b+.126*grit;
    if(cover>.676||cover<.182)discard;
    float salt=seams(q,vec2(.049),.00151);
    col*=1.+grit*.282+.091*hash(floor(q/.049))-.286*salt;
    float crust=smoothstep(.549,.681,cover);
    col=mix(col,vec3(.129,.156,.103),.64*crust);
    n=normalize(vec3(.009*base+.006*grit,1.,.008*coarse+.004*grit));
    gloss=(.081+.215*rim)*(1.-.68*crust);
  } else if(m==24){
    col*=.84+base*.512+coarse*.61+.234*grit+.094*grain.z;
    col*=1.-.36*seams(q,vec2(1.68),.004);
    float grime=smoothstep(.094,.313,coarse+.8*base+.58*grit);
    float perimeter=smoothstep(1.24,1.64,abs(p.z-(p.x< -35.?0.:4.)));
    col*=1.-(.263+.252*perimeter)*grime;
    trim=(.008+.021*rim)*(1.-grime);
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
    float t=p.z/.0094;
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
    gloss=.024;
  } else if(m==20){
    col*=.91+.42*base+.415*grit;
    gloss=.011;
  } else if(m==14){
    lux+=(vec3(.025,.041,.018)+.084*abs(n.y)*vec3(.8,.85,.43))*mix(1.,.005,loss);
    col*=.98+base*.42+grit*.26;
    gloss=.012;
  }
  vec3 solar=normalize(vec3(.408,1.,-.488));
  float deckY=sculptureY*(1.-develop.w);
  float distanceAbove=p.y-deckY;
  if(sculpture){
    vec2 skin=vec2(original.x+.57*original.z,original.y);
    vec3 pores=number(skin*1.43);
    vec3 soil=number(skin*vec2(.53,.148)+.172);
    float rank=sat(.433-soil.r+.54*soil.b+.492*pores.b);
    float oxidation=smoothstep(.34,.778,rank);
    if(m==33||m==38) {
      float creases=abs(sin(skin.y*14.1+skin.x*29.+.49*pores.x+soil.x*5.6));
      float chip=aa(creases,.031)*smoothstep(.41,.56,soil.x);
      float holes=smoothstep(.732,.846,.6*pores.b+.45*soil.g);
      col*=.719+pores.y*.319-.448*oxidation-.622*chip;
      if(m==38)col*=.75;
      col=mix(col,vec3(.225,.175,.091),holes*.812);
      if(m==33&&abs(st.x)<.51) {
        // Features are on the sculpt's own sections so the paint moves
        // with its surface, including during play through the projector.
        vec2 face=vec2(abs(st.x),st.y-.041*st.x);
        float a=face.x-.176;
        float eyeY=face.y-.061+.087*a;
        vec2 socket=vec2(a,eyeY);
        float sag=.129*exp(-sq((st.x+.182)/.082));
        float eye=length(socket/vec2(.091,.041-.034*sag))+.174*abs(a)/.091+.119*abs(eyeY)/.041;
        float orbit=length(socket/vec2(.131,.086));
        float brow=eyeY-.118+2.04*sq(a)+.009*sin(16.*st.x);
        float edge=brow/(.026-.012*smoothstep(.022,.106,abs(a)));
        float hair=length(vec2(a/.141,edge));
        float nostril=length((face-vec2(.052,-.156))/vec2(.026,.011));
        vec2 cheek=(face-vec2(.273,-.102))/vec2(.097,.073);
        float lip=face.y+.281-.122*face.x+.014*exp(-sq(st.x/.034))-.004*sin(19.*st.x);
        float mouth=length(vec2(st.x/.129,lip/.015));
        float rose=length(vec2(st.x/.146,(lip+.007)/.047));
        float dirt=1.-smoothstep(.003,.016,abs(face.x-.13+.51*(face.y+.22)));
        col*=1.-dirt*.266*exp(-sq((face.y+.243)/.112));
        col*=1.-.879*(1.-smoothstep(.32,1.593,orbit+pores.g*.064));
        col*=1.-.854*(1.-smoothstep(.53,1.094,nostril+.092*pores.g));
        col*=mix(vec3(1.),vec3(.77,.654,.587),exp(-dot(cheek,cheek)));
        col*=1.-.398*exp(-sq((eyeY+.082-1.47*sq(a))/.007)-sq(a/.113));
        col=mix(col,vec3(.032,.015,.01),.925*(1.-smoothstep(.619,1.18,hair+.142*grit)));
        col=mix(col,vec3(.092,.021,.018),.815*(1.-smoothstep(.64,1.053,rose+.096*pores.x)));
        col*=.093+.907*smoothstep(.636,1.156,mouth);
        col*=1.-.89*(1.-smoothstep(.83,1.47,eye));
        vec2 centre=vec2(a-.001+.071*st.x,eyeY+.005+.004*sin(st.x*14.));
        float iris=length(centre)/.031;
        float brush=.122*cos(37.*atan(centre.x,centre.y))+.139*pores.b;
        vec3 brown=vec3(.083,.051,.026)*(.815+brush);
        brown*=.142+.858*smoothstep(.57,.83,iris);
        vec3 bead=mix(brown,vec3(.277,.203,.139),smoothstep(.984,1.141,iris));
        bead*=.27+.59*smoothstep(-.024,.008,-eyeY);
        float dotLight=length(centre-vec2(.005*sign(st.x),.009));
        bead+=vec3(.325,.289,.229)*(1.-smoothstep(.001,.0063,dotLight));
        col=mix(col,bead,1.-smoothstep(.818,.999,eye+.098*grit));
        // Flaked distemper exposes sepia scraps at the temple and beneath the jaw.
        vec2 scrape=st-vec2(-.318,-.142);
        scrape.x+=scrape.y*.191;
        vec3 chips=number(st*1.744);
        float patchiness=length(scrape/vec2(.048,.109))-.319*pores.g-.381*soil.x;
        patchiness+=1.746*(chips.g-.5)+.927*(chips.r-.5);
        float pulp=smoothstep(.474,.54,.54-patchiness+.19*pores.b);
        col=mix(col,vec3( .137,.078,.035)*(.53+pores.x*1.07),pulp);
        col*=1.-.455*aa(abs(patchiness-.167),.031);
        // A lifting plaster seam, with paper still showing at its foot.
        vec2 flaw=st-vec2(.288,.117);
        float seam=flaw.x-.152*flaw.y+.0075*sin(45.*flaw.y)+.034*flaw.y*flaw.y+.027*(chips.r-.5);
        float lift=smoothstep(-.279,-.222,flaw.y)*(1.-smoothstep(.113,.209,flaw.y));
        col*=1.+lift*(.112*aa(abs(seam-.004),.0035)-.43*aa(abs(seam),.0026));
        float stain=exp(-sq((a+.018+.025*(pores.x-.6))/.011));
        col*=1.-.39*stain*smoothstep(-.365,-.048,st.y)*(1.-smoothstep(.012,.029,st.y));
        gloss=.006+.036*(1.-smoothstep(.76,1.064,eye));
      }
      n=normalize(n+.09*(pores-.48));
    } else if(m==37){
      float fibre=cos(133.*st.x+4.*sin(5.*st.y));
      col*=.599+.422*pores.y+.24*fibre+.163*soil.x-.281*oxidation;
      col*=.53+.47*pow(max(.01,sin(3.14159*st.x)),.461);
      gloss=.002;
    } else if(m==39){
      col*=.65+pores.r*.46-.353*oxidation;
      gloss=.151;
    } else if(m==27||m==8){
      float folds=cos(41.*atan(original.x,original.z)+.96*original.y+soil.x);
      col*=.694+.262*pores.y+.138*folds+.223*soil.x-.362*oxidation;
      col*=.669+.331*smoothstep(.43,1.54,original.y+.51*soil.x);
    } else {
      col*=.643+pores.r*.5-.331*oxidation;
      if(m==3||m==6)col=mix(col,vec3(.054,.078,.061),oxidation*.64);
    }
    float shaft=1.-smoothstep(-23.8,-21.9,p.x);
    float under=.239+.761*smoothstep(.03,.762,distanceAbove);
    float self=shade(P+n*.016+solar*.012,.0031);
    vec3 room=vec3(incident.r,mix(incident.r,incident.g,.554),incident.g);
    lux=mix(room*1.436,standby*incident.b*.151,loss)*under;
    if(m==33||m==38)lux*=1.264;
    lux*=.737+.263*self;
    lux*=.897+.103*vault(P+solar*.032);
    lux+=vec3(.036,.024,.012)*shaft*under*(.31+.69*sat(-n.x));
    gloss*=.54;
  } else if(tide.w>.5&&probeBake<.5&&distanceAbove>=-.061&&distanceAbove<4.6&&length(p.xz-tide.xy)<5.43){
    vec2 d=p.xz-tide.xy;
    vec2 local=mat2(cos(tide.z),sin(tide.z),-sin(tide.z),cos(tide.z))*d;
    vec2 wheel=abs(local)-vec2(.62,.48);
    // A bank of fluorescent tubes behaves like an area source. The
    // chassis occludes it over a much wider solid angle than any one tyre.
    vec2 edge=max(abs(local)-vec2(.519,.413),0.);
    vec2 offset=vec2(.113*tide.xy);
    if(deckY>4.)offset=vec2(.05*tide.x,.46*sign(tide.y));
    offset*=.67/max(1.,length(offset));
    vec2 body=d-offset;
    float contact=.756*exp(-dot(edge,edge)*6.472)+.767*exp(-dot(wheel,wheel)*43.);
    contact+=.125*exp(-.47*dot(d,d))+.276*exp(-.717*dot(body,body));
    float block=1.-shade(P,.012);
    lux*=1.-block*.135;
    float support=1.-smoothstep(.03,.72,distanceAbove);
    lux*=1.-min(.918,contact)*support;
    trim*=1.-min(.73,.51*contact)*support;
  }
  lux+=vec3(.0046,.0048,.0057)*(loss*court);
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
  vec3 c=col*(lux0+bulb(n));
  if(m==22) c*=.55;
  if(gloss>0. && probeBake<.5){
    vec3 incoming=reflection(p,reflect(-v,n),m==3||m==32?1.78:2.85);
    float ambient=clamp(dot(lux0,vec3(.33))*.92+.045,.03,1.);
    c+=incoming*mix(1.,.012+backup*.278,loss)*(gloss*(.64+rim*2.41)*sqrt(ambient))*mix(vec3(1.),sqrt(col),m==3?.72:.21);
  }
  if(develop.y>0.&&develop.w<.5&&p.x>26.13&&p.y>5.2&&abs(p.z)<10.63){
    float spill=smoothstep(26.,38.,p.x)*.115*(1.-smoothstep(3.9,10.6,abs(p.z)));
    c+=col*vec3(.721,.813,.787)*spill*sat(n.x+.27)*(.92+.103*sin(time*43.53));
  }
  if(mirror<.5&&trim>0.&&floorMirror>.002&&abs(mirrorHeight-P.y)<.013){
    vec4 clip=mirrorVP*vec4(P,1.);
    vec2 uv=clip.xy/clip.w*.5+.5;
    float border=smoothstep(.0,.071,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
    float mip=m==2?2.51+1.06*smoothstep(1.,21.,dist)+grit*.733+base*.81:4.69;
    vec3 image=textureLod(tMirror,uv+n.xz*.172,mip).rgb;
    // Scatter the reflection along the view direction. Small ceiling
    // cans become broad broken strokes on worn wax at grazing angles.
    if(m==2) {
      vec2 span=vec2(.001,.0069+.0157*pow(1.-facing,3.));
      vec3 coat=textureLod(tMirror,uv+span,mip+.916).rgb+
                textureLod(tMirror,uv-span,mip+.916).rgb;
      image=mix(image,.5*coat,.362+.288*rim);
    }
    c+=min(image,vec3(1.17))*trim*floorMirror*border;
  }
  gl_FragColor=vec4(transmission(max(c,vec3(0.)),dist,p),coverage);
}
`
