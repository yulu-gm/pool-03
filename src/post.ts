import { roofGlass } from './roofGlass'
import { saltLight } from './coast'
import { liquid } from './water'
import { lightCommon } from './surfaces'
import type { Plan } from './plan'
export const screenVert = /* glsl */ `
varying vec2 st;
void main(){
 st=uv;
 gl_Position=vec4(position.xy,0.,1.);
}
`
// Half-resolution view-space ambient occlusion and single scattering. Depth separates foreground edges.
export const airFrag =
  lightCommon +
  roofGlass +
  /* glsl */ `
varying vec2 st;
uniform sampler2D tDepth;
uniform mat3 cam;
uniform vec3 eye;
uniform vec2 lens,clipZ,size;
uniform float mist;
float zOf(float d){return clipZ.x*clipZ.y/(clipZ.y-d*(clipZ.y-clipZ.x));}
vec3 pos(vec2 uv){
  ivec2 pixel=clamp(ivec2(uv*size),ivec2(0),ivec2(size)-1);
  vec2 pt=(vec2(pixel)+.5)/size;
  return vec3((pt*2.-1.)*lens,-1.)*zOf(texelFetch(tDepth,pixel,0).r);
}
float rnd(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
float contact(vec3 viewPos, float rotation){
  if(quality<.5||viewPos.z< -31.)return 1.;
  vec2 e=2./size;
  vec2 center=(floor(st*size)+.5)/size;
  vec3 l=viewPos-pos(center-vec2(e.x,0.)),r=pos(center+vec2(e.x,0.))-viewPos;
  vec3 b=viewPos-pos(center-vec2(0.,e.y)),t=pos(center+vec2(0.,e.y))-viewPos;
  vec3 normal=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(t.z)?b:t)+vec3(0.,0.,1e-12));
  float radius=min(.483,.152-.044*viewPos.z);
  float closeUp=(1.-smoothstep(.953,3.731,-viewPos.z))*smoothstep(.33,.99,quality);
  vec2 disk=vec2(cos(rotation),sin(rotation));
  const mat2 turn=mat2(-.737369,.67549,-.67549,-.737369);
  float total=0.;
  int taps=quality>1.5?20:11;
  for(int i=0;i<20;i++){
    if(i>=taps)break;
    disk=turn*disk;
    float frac=(float(i)+.81)/float(taps);
    // In a close-up the flange, the gauge rim and even the bolt head
    // need samples close to the centre. Reuse the same spiral budget.
    float spacing=mix(frac,frac*(.269+.731*frac),closeUp);
    vec2 d=radius*.482*disk*spacing/(lens*max(.12,-viewPos.z));
    vec2 uv=center+d;
    vec3 delta=pos(uv)-viewPos;
    float len=length(delta);
    float horizon=dot(normal,delta)/max(.0001,len);
    total+=max(.0,horizon-.073)*(1.-smoothstep(radius*.14,radius,len));
  }
  return clamp(1.-total*(3.53+.23*closeUp)/float(taps),.321,1.);
}
void main(){
  vec3 P=pos(st);
  float jitter=rnd(gl_FragCoord.xy);
  float ao=contact(P,jitter*6.2831);
  float scatter=0.;
  if(wet>.005&&mist>.005&&eye.x<22.1){
    vec3 ray=cam*vec3((st*2.-1.)*lens,-1.);
    float tv=-P.z;
    if(eye.y+ray.y*tv<-.115)tv=(-.115-eye.y)/ray.y;
    float L=min(tv,26.);
    vec3 a=inLight(eye);
    vec3 delta=(inLight(eye+ray*L)-a);
    float fog=0.;
    int steps=quality>1.5?39:(quality>.5?23:9);
    vec3 spacing=delta/float(steps);
    vec3 point=a+spacing*jitter;
    for(int i=0;i<39;i++){
      if(i>=steps)break;
      fog+=texture(tSun,point);
      point+=spacing;
    }
    fog*=L*length(ray)*wet*mist*(1.-smoothstep(18.8,22.1,eye.x))/float(steps);
    float forward=.54+1.92*pow(sat(dot(normalize(ray),toSun)),4.);
    scatter=fog*forward*.052;
  }
  if(eye.z>25.9&&eye.z<44.61&&eye.x>9.52&&eye.x<23.32&&quality>.4){
    vec3 sight=cam*vec3((st*2.-1.)*lens,-1.);
    float span=min(25.,-P.z);
    float dust=.0;
    for(int i=0;i<9;i++){
      vec3 pt=eye+sight*(span*(float(i)+jitter)/9.);
      if(pt.z>29.94&&pt.z<40.7&&pt.x>10.16&&pt.x<20.74)
        dust+=roofBand(pt);
    }
    scatter+=dust*(.0059+.0094*max(.0,sight.y))*length(sight)*span/9.;
  }
  gl_FragColor=vec4(ao,scatter,clamp(-P.z/64.,.0,1.),1.);
}
`
// Expand the basin bounds as GLSL constants from the same plan that drives collision.
export function composite(plan: Plan) {
  const inPool = plan.water
    .map(
      ([a, b, c, d]) =>
        '(q.x>=' +
        (a - 0.001).toFixed(5) +
        '&&q.x<=' +
        (b + 0.001).toFixed(5) +
        '&&q.z>=' +
        (c - 0.001).toFixed(5) +
        '&&q.z<=' +
        (d + 0.001).toFixed(5) +
        ')'
    )
    .join('||')
  return (
    lightCommon +
    saltLight +
    liquid +
    /* glsl */ `
uniform sampler2D tAir;
uniform float video;
vec2 atmosphere(vec2 st,float z,vec2 px){
  vec3 center=texture2D(tAir,st).rgb;
  vec2 val=center.xy;
  float w=1.;
  for(int j=0;j<4;j++){
    vec2 dir=vec2((j==0||j==1)?-1.:1.,(j==0||j==3)?1.:-1.);
    vec3 nearby=texture2D(tAir,st+dir*px*1.51).rgb;
    float k=.98/(1.+abs(nearby.z*64.-z)*8.);
    val+=nearby.xy*k;
    w+=k;
  }
  return val/w;
}
varying vec2 st;
uniform sampler2D tBase;
uniform sampler2D tDepth;
uniform sampler2D tMirror,tMirrorDepth;
uniform mat4 mirrorVP;
uniform mat3 cam;
uniform vec3 eye;
uniform vec2 lens;
uniform vec2 clipZ;
uniform vec2 size;
uniform vec4 ripples[8];
uniform vec2 wake[8];
uniform vec4 slipstream;
uniform float mist;
float zOf(float d){
 return clipZ.x*clipZ.y/(clipZ.y-d*(clipZ.y-clipZ.x));
}
vec2 projectMirror(vec3 p){
 vec4 m=mirrorVP*vec4(p,1.);
 return m.xy/m.w*.5+.5;
}
vec2 onScreen(vec3 w){
 vec3 v=(w-eye)*cam;
 return vec2(.5)+.5*v.xy/(lens*max(.001,-v.z));
}
float within(vec2 q){
 return smoothstep(.002,.038,min(min(q.x,q.y),min(1.-q.x,1.-q.y)));
}
// Fresnel reflectance for an unpolarized ray at the air / water interface.
float fresnelWater(float i){
 const float eta=1.3331;
 float c=sqrt(max(.0,1.-(1.-i*i)/(eta*eta)));
 return .5*(sq((i-eta*c)/(i+eta*c))+sq((c-eta*i)/(c+eta*i)));
}
vec3 water(vec3 opaque,vec3 ray,float t,vec3 hit){
 vec3 p=eye+ray*t;
 vec3 I=normalize(ray);
 float longest=t*max(lens.x/size.x,lens.y/size.y)*2./max(.071,-I.y);
 float lod=clamp(log2(max(.94,longest*56.)),0.,4.);
 vec4 wave=readSurface(p.xz,lod);
 float thickness=length(hit-p);
 float office=officeWater(p.xz);
 float contact=smoothstep(.003,.078,thickness);
 // Intersect the first estimate of the displaced sheet, then refine the normal.
 float dy=wave.z*contact;
 p+=ray*clamp(dy/min(-.111,ray.y),-.078,.078);
 if(quality>1.5)wave=readSurface(p.xz,lod);
 vec2 slope=wave.xy;
 float air=0.;
 vec2 drift=vec2(.0);
 // Fine capillary ripples ride on the height field. Stay in world space:
 // neither the small air pockets nor the wakes move with the lens.
 for(int i=0;i<8;i++){
   vec4 e=ripples[i];
   float age=time-e.z;
   if(age>0.&&age<2.35){
      vec2 delta=p.xz-e.xy;
      vec2 heading=wake[i];
      float leg=step(.291,e.w);
      vec2 local=delta-heading*(.115+.175*(1.-exp(-3.7*age)));
      float d=length(delta);
      float radius=d-age*mix(1.11,1.38,leg);
      float strength=e.w*exp(-age*.88)*smoothstep(.0,.085,age)*(1.-smoothstep(1.33,2.35,age));
      float k=mix(17.2,7.64,leg);
      float oscillation=exp(-radius*radius*k)*(cos(31.*radius)*.082+sin(58.*radius)*.028);
      slope+=delta/max(.02,d)*strength*oscillation;
      if(leg>.5&&age<1.49&&d<1.53){
        float wakeTime=length(local)-age*.509;
        float boil=exp(-sq(wakeTime)*23.)*strength*(1.-smoothstep(.39,1.49,age));
        vec2 micro=textureLod(tWave,local*1.68+age*.16,0.).rg-.5;
        slope+=micro*boil*1.08;
        air+=boil;
        drift+=boil*local*.094;
      }
   }
 }
 // A small bow wave and two broken ridges just aft of the animal.
 // Their longitudinal axis comes from the actual head to tail vector.
 if(slipstream.z>.2){
    vec2 nose=contacts[0].xz;
    vec2 offset=p.xz-nose;
    if(dot(offset,offset)<11.){
      vec2 f=normalize(mix(slipstream.xy,nose-contacts[3].xz,.62));
      vec2 side=vec2(-f.y,f.x);
      float s=dot(offset,side),u=.247-dot(offset,f);
      float ring=length(vec2(s,min(u,.0)));
      float width=.17+.314*max(.0,u);
      vec2 grain=textureLod(tWave,p.xz*1.79-.353*time*f,lod).xy-.5;
      float r=ring-width+.037*grain.x;
      float power=smoothstep(.2,.94,slipstream.z)*min(1.37,slipstream.w)*exp(-.79*abs(u));
      float crest=power*exp(-sq(r)*83.);
      vec2 normal=normalize(side*s-f*min(u,.0)+vec2(.0001));
      slope+=normal*(.164*sin(41.*r)+.049*cos(92.*r))*crest+grain*.347*crest;
      air+=crest*(.347+.329*grain.x);
      drift+=crest*f*.21;
    }
 }
 vec3 N=normalize(vec3(slope.x,1.,slope.y));
 float mu=sat(-dot(I,N));
 float F=fresnelWater(max(.015,mu));
 float s=sunAt(p,vec3(0.,1.,0.));
 vec3 R=reflect(I,N);
 // Reproject a ray from the moving surface, using the depth of the reflected
 // object. This keeps the near end of a rail attached to its own reflection.
 vec2 suv=projectMirror(p);
 float reflDepth=zOf(texture2D(tMirrorDepth,suv).r);
 float travel=clamp((reflDepth-t)*length(ray),.03,33.);
 vec2 bend=projectMirror(p+R*travel)-suv;
 vec2 refUV=suv+bend*(.16+.84*contact);
 refUV=1.-abs(mod(refUV,2.)-1.);
 vec3 reflected=texture2D(tMirror,refUV).rgb;
 if(quality>1.5){
    vec2 disk=(.52+.73*lod)/size;
    reflected=reflected*.60+.2*(texture2D(tMirror,refUV+disk).rgb+texture2D(tMirror,refUV-disk).rgb);
 }
 // The geometry pass already solved the flat-interface ray. For a sloped
 // surface, vary the transmitted direction about that solution at constant
 // physical depth. The depth test below protects the silhouette of each pier.
 vec3 T=refract(I,N,.7502);
 vec3 flatT=refract(I,vec3(0.,1.,0.),.7502);
 float path=clamp(thickness/.7502,.0,1.7);
 vec2 difference=(T.xz*(flatT.y/min(T.y,-.23))-flatT.xz)*path;
 // In the flood the low-relief tile joins resolve the wake below the
 // surface. Preserve the displaced ray when it rolls off a travelling crest.
 difference*=1.+office*(.273+min(.42,1.45*length(wave.xy)));
 difference+=dy*(I.xz/min(I.y,-.24)-flatT.xz/flatT.y);
 vec2 uv=onScreen(hit+vec3(difference.x,0.,difference.y));
 float z1=zOf(texture2D(tDepth,uv).r);
 vec3 qS=eye+cam*vec3((uv*2.-1.)*lens,-1.)*z1;
 float trust=within(uv)*(1.-smoothstep(-.125,-.114,qS.y))*contact;
 vec3 bottom=mix(opaque,texture2D(tBase,uv).rgb,trust);
 path=mix(path,clamp(length(qS-p)/.7502,.0,1.7),trust*.73);
 vec3 absorption=exp(-vec3(2.07,.503,.32)*path);
 vec3 scatter=vec3(.014,.163,.198)*(.66+.67*s)*(1.-exp(-.94*path));
 // Shallow floodwater is lit by whatever reaches this particular patch of
 // floor. Fixed cyan in-scattering made the shadows brighter than the lamps.
 if(office>.0001){
    float incident=max(.0,dot(bottom,vec3(.248,.656,.096)));
    vec3 turbidity=textureLod(tField,p.xz*.193+vec2(.173,.227),2.).rgb;
    float fines=.88+.23*turbidity.x+.165*air;
    float travelLength=path*fines;
    vec3 transmission=exp(-vec3(.902,.612,.534)*travelLength);
    vec3 ambient=mix(vec3(incident),bottom,.29);
    vec3 returnLight=ambient*vec3(.421,.489,.463)*(1.-exp(-.716*travelLength));
    absorption=mix(absorption,transmission,office);
    scatter=mix(scatter,returnLight,office);
 }
 bool midnight=eye.x>21.&&eye.z< -30.;
 if(midnight){
    float key=moonShade(p);
    // Low sun cannot reach this pool. Only the four submerged fixtures
    // behind the grid and the moon supply a directional highlight.
    float gate=wallSconce(p.z);
    float oc=dot(vec2(30.62-p.x,gate),vec2(30.62-p.x,gate));
    float local=.018+.116*key+.87/(1.+oc*1.42);
    float warm=pow(sat(dot(R,normalize(vec3(32.36-p.x,1.82,sconceOffset(p.z))))),84.);
    scatter*=vec3(.094,.084,.067)*(.28+local*3.);
    absorption*=exp(-vec3(.916,.309,.44)*path);
    F=mix(F,sqrt(F),.171);
    float aligned=max(.0,dot(R,moonRay));
    reflected+=key*lunarTint*(1.07*pow(aligned,2247.)+.074*pow(aligned,241.));
    reflected+=vec3(.303,.116,.047)*warm/(1.+oc);
    reflected+=vec3(.007,.018,.022)*local;
 }
 // At the last pixel of a pier, a bilinear mirror tap can straddle the
 // occluder and the tube above it. Bound only that subpixel silhouette.
 reflected=mix(reflected,min(reflected,1.7*bottom+vec3(.008)),office*(1.-smoothstep(.02,.097+min(.213,longest*.92),thickness)));
 vec3 beneath=bottom*absorption+scatter;
 vec3 color=mix(beneath,reflected,F);
 float sparkle=dot(R,toSun);
 float peak=pow(sat(sparkle),1570.)*s;
 float skirt=pow(sat(sparkle),137.)*s;
 color+=sunColor*(peak*(.66+4.98*F)+.045*skirt);
 color+=vec3(.017,.034,.038)*s*(.24+abs(slope.x)*4.)*(1.-.83*office);
 if(air>.007){
    vec2 pool=p.xz-drift;
    vec2 curl=textureLod(tWave,pool*.305+.17,0.).rg-.5;
    float pockets=textureLod(tField,pool*.85-.121,1.).r;
    vec2 xy=mat2(.9415,.33697,-.33697,.9415)*(pool+.063*curl)*47.;
    vec2 u=floor(xy);
    vec2 centre=(vec2(hash21(u),hash21(u+41.))-.5)*.72;
    vec2 cell=fract(xy)-.5-centre;
    float r=length(cell);
    float grain=hash21(u+3.892);
    float rho=.031+.126*grain*grain;
    float aa=clamp(longest*37.,.021,.152);
    float bead=1.-smoothstep(rho-aa,rho+aa,r);
    float light=1.-smoothstep(.017,.031+aa*.55,length(cell+rho*.43));
    float band=smoothstep(.0,rho,r);
    float allow=step(hash21(u+84.),.047+.406*smoothstep(.46,.84,pockets));
    float mask=allow*bead*smoothstep(.0,.314,air-.099-grain*.184);
    vec3 beadLight=mix(vec3(.105,.267,.32),.069+min(reflected*.29+bottom*.56,vec3(.223)),office);
    color=mix(color,beadLight+(.36+1.04*s)*(.23*band+light),mask*(midnight?.29:.64));
    color+=mix(vec3(.032,.053,.057),vec3(.029,.028,.021),office)*min(1.,air*air)*(.16+1.47*pockets)*(midnight?.097:.81);
 }
 float fillet=1.-smoothstep(.001,midnight?.012:.032,thickness);
 // A meniscus turns up into the reflecting surface. Its tint and
 // brightness depend on the reflected light at that particular point.
 vec3 wetLine=min(reflected*.068,vec3(.018,.028,.033));
 color+=fillet*(midnight?wetLine*.118:wetLine+vec3(.003,.007,.008));
 return max(vec3(0.),color);
}
float interleave(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){
 float z=zOf(texture2D(tDepth,st).r);
 vec3 ray=cam*vec3((st*2.-1.)*lens,-1.);
 vec3 hit=eye+ray*z;
 vec3 c=texture2D(tBase,st).rgb;
 vec2 air=atmosphere(st,z,1./size);
 c*=mix(air.r,1.,smoothstep(.6,2.32,max(c.r,max(c.g,c.b))));
 float tv=z;
 if(hit.y<-.115 && eye.y>-.115 && ray.y<-.00001){
   float t=(-.115-eye.y)/ray.y;
   vec3 q=eye+ray*t;
   if(${inPool}){
     c=water(c,ray,t,hit);
     tv=t;
   }
 }
 c+=vec3(.263,.312,.337)*air.g;
 // Guest-wing daylight was compressed for a single, eye-adapted view.
 // Expand its scene-linear headroom before DV metering. Use the position
 // of each visible surface so the sunlit room is bright through a doorway
 // even when the camera is still on the carpet.
 if(video>.5&&hit.z>26.32&&hit.x>9.3&&hit.x<21.6){
   vec2 delta=abs(hit.xz-vec2(15.45,35.32));
   float courtyard=(1.-smoothstep(5.31,5.57,delta.x))*(1.-smoothstep(5.38,5.68,delta.y));
   c*=1.+courtyard*(1.71+.32*smoothstep(.024,.273,dot(c,vec3(.24,.67,.09))));
 }
 gl_FragColor=vec4(c,1.);
}
`
  )
}

export const reduceFrag = /* glsl */ `
uniform sampler2D source;
uniform vec2 pitch;
varying vec2 st;
vec3 readLight(vec2 d){return min(texture2D(source,st+d*pitch).rgb,vec3(8.));}
void main(){
 vec3 a=readLight(vec2(-1.,-1.));
 vec3 b=readLight(vec2(1.,-1.));
 vec3 c=readLight(vec2(-1.,1.));
 vec3 d=readLight(vec2(1.,1.));
 vec3 e=readLight(vec2(0.,0.));
 vec3 col=(a+b+c+d)*.18+e*.28;
 gl_FragColor=vec4(col,1.);
}
`
export const filmFrag = /* glsl */ `
uniform sampler2D source,blur0,blur1,blur2,blur3,blur4,tAuto,tDepth,tColumn;
uniform float scaleEV;
uniform vec2 condensate;
uniform mat4 oldFromNew;
uniform float shutter;
uniform vec2 pitch;
uniform float time;
uniform float grade,exposure,quality,lensFactor,video,splash,clay;
uniform vec3 roomResponse;
uniform vec4 droplets[5];
uniform sampler2D tField;
uniform vec2 clipZ;
varying vec2 st;
float sat(float x){return clamp(x,0.,1.);}
vec3 tone(vec3 x){
  vec3 mapped=clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);
  return mapped;
}
float rnd(vec2 x){
  vec3 a=fract(vec3(x.xyx)*vec3(.1031,.1030,.0973));
  a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
}
vec3 blur(sampler2D src,vec2 p,vec2 delta){
 return texture2D(src,p).rgb*.36+
 (texture2D(src,p+delta).rgb+texture2D(src,p-delta).rgb+
  texture2D(src,p+vec2(delta.x,-delta.y)).rgb+texture2D(src,p+vec2(-delta.x,delta.y)).rgb)*.16;
}
vec3 sourceSample(vec2 p,vec3 base){
  vec3 lum=vec3(.299,.587,.114);
  vec3 n=texture2D(source,p+vec2(0.,pitch.y)).rgb,s=texture2D(source,p-vec2(0.,pitch.y)).rgb;
  vec3 w=texture2D(source,p-vec2(pitch.x,0.)).rgb,e=texture2D(source,p+vec2(pitch.x,0.)).rgb;
  float l=dot(base,lum),ln=dot(n,lum),ls=dot(s,lum),le=dot(e,lum),lw=dot(w,lum);
  float low=min(l,min(min(ln,ls),min(le,lw))),high=max(l,max(max(ln,ls),max(le,lw)));
  vec3 mean=(n+s+e+w)*.25;
  float contrast=high-low;
  if(contrast<.012+high*.11)return max(vec3(0.),base*1.15-mean*.15);
  vec2 dir=vec2(ls-ln,le-lw);
  dir*=inversesqrt(.0000001+dot(dir,dir));
  vec3 sub=(texture2D(source,p+dir*pitch*.61).rgb+texture2D(source,p-dir*pitch*.61).rgb)*.5;
  return base*.23+sub*.61+mean*.16;
}
void main(){
 vec2 d=(st-.5)*2.;
 float r=dot(d,d);
 vec4 metered=texelFetch(tAuto,ivec2(0,0),0);
 metered.r*=scaleEV;
 float dv=grade*step(.5,video);
 float closeUp=smoothstep(.46,2.94,lensFactor);
 float breathing=dv*(.0035+.024*closeUp)*(metered.b-.114);
 vec2 v=.5+.5*d*(1.+dv*(.057*r-.099+.006*closeUp)+breathing);
 // The front element is well outside the focal plane. A wet patch changes
 // magnification and diffuses highlights, with a soft, slipping meniscus.
 float damp=0.,meniscus=0.;
 if(splash>.001&&dv>.001){
   vec2 aspect=vec2(pitch.y/pitch.x,1.);
   for(int i=0;i<5;i++){
      vec4 drop=droplets[i];
      float sec=time-drop.w;
      if(sec<=0.||sec>8.)continue;
      float size=drop.z;
      float creep=sec*sec*size*.071;
      float fade=smoothstep(.0,.069,sec)*(1.-smoothstep(1.7,7.93,sec));
      vec2 a=vec2(drop.x+size*.31*sin(4.3*creep),drop.y-creep);
      vec2 q=(st-a)*aspect;
      q.y*=mix(1.,.785,smoothstep(.007,.068,size));
      q/=max(size,.001);
      float r=dot(q,q);
      float weight=fade*(1.-smoothstep(.03,1.84,r));
      v-=q*size*(.195+.21*exp(-r))*weight/aspect;
      damp+=weight;
      meniscus+=weight*(q.y*.24-.08+.041*q.x);
   }
 }
 vec3 c=texture2D(source,v).rgb;
 if(quality>.5)c=sourceSample(v,c);
 vec2 ca=d*(.93*r+.084)*pitch*dv;
 c.r=mix(c.r,texture2D(source,v+ca).r,.55);
 c.b=mix(c.b,texture2D(source,v-ca*.76).b,.67);
 float focusDepth=dv>.02?texture2D(tDepth,v).r:1.;
 if(shutter>.001&&dv>.02){
   vec4 prev=oldFromNew*vec4(v*2.-1.,focusDepth*2.-1.,1.);
   vec2 flow=(.5*prev.xy/max(.001,prev.w)+.5-v)*shutter;
   // Integrate a single moving aperture. A fixed handful of point samples
   // splits thin, overexposed lights into separate bars during a pan.
   float travel=length(flow/pitch);
   float span=min(travel,quality>1.5?18.:(quality>.5?11.:4.));
   if(span>.55){
     flow*=span/travel;
     int count=int(ceil(span*.5));
     vec3 total=vec3(0.);
     float weights=0.;
     for(int i=1;i<=9;i++){
       if(i>count)break;
       float r=(float(i)-.45)/float(count);
       vec2 stepUV=flow*(r*.5);
       vec3 a=texture2D(source,v+stepUV).rgb;
       vec3 b=texture2D(source,v-stepUV).rgb;
       float profile=1.-.94*r*r;
       vec3 sensitivity=vec3(.096,.285,.043);
       float wa=profile/(1.+dot(sensitivity,a)),wb=profile/(1.+dot(sensitivity,b));
       total+=a*wa+b*wb;
       weights+=wa+wb;
     }
     c=mix(c,total/max(.0001,weights),.84*smoothstep(.55,2.6,span));
   }
 }
 // Small-sensor circle of confusion. At wide angle retain the long depth of field.
 vec3 halfSize=texture2D(blur0,v).rgb,quarterSize=texture2D(blur1,v).rgb;
 if(dv>.02&&lensFactor>.0){
   float power=mix(1./clipZ.x,1./clipZ.y,focusDepth);
   float coc=min(7.5,abs(power-3.5*metered.b)*lensFactor);
   if(coc>.53&&quality<.5){
     // The reduced targets carry the same image as the large aperture.
     // On low budgets reuse those levels for focus and halation together.
     vec3 disc=mix(halfSize,quarterSize,smoothstep(.96,3.55,coc));
     c=mix(c,disc,.967*smoothstep(.53,1.76,coc));
   }else if(coc>.53){
     vec2 ray=vec2(.83,.558);
     vec3 ring=vec3(0.);
     for(int i=0;i<8;i++){
       vec2 o=ray*pitch*coc*sqrt((float(i)+.48)*.125);
       ring+=texture2D(blur0,v+o).rgb;
       ray=mat2(-.73737,.67549,-.67549,-.73737)*ray;
     }
     c=mix(c,ring*.125,.966*smoothstep(.53,2.,coc));
   }
 }
 if(damp>.0001){
    vec3 veil=texture2D(blur3,v).rgb*.39+texture2D(blur2,v+pitch*2.1).rgb*.61;
    c=mix(c,veil,min(1.,damp)*.72)*(1.-meniscus)+.017*damp;
 }
 float ev=metered.r*exposure*(1.-roomResponse.z*dv);
 vec3 hot=halfSize*.21+quarterSize*.18+blur(blur2,v,pitch*5.4)*.204+
           blur(blur3,v,pitch*11.)*.219+blur(blur4,v,pitch*21.)*.187;
 float rad=dot(hot,vec3(.22,.71,.07));
 c+=hot*mix(.009+.028*smoothstep(.4,2.4,rad),.038+.115*smoothstep(.07,1.78,rad),dv)*mix(vec3(1.),vec3(1.12,1.,.88),dv);
 // The clear view bypasses the lens, tape colour matrix, toe crush,
 // gate shading and all camera noise. Keep the shared scene metering.
 if(video<.5) {
    vec3 scene=max(c*ev,vec3(.0));
    if(clay>.5)scene=vec3(dot(scene,vec3(.252,.67,.078)));
    vec3 mapped=tone(scene);
    gl_FragColor=vec4(mix(12.92*mapped,1.055*pow(mapped,vec3(1./2.4))-.055,step(vec3(.0031308),mapped)),1.);
    return;
 }
 if(dv>.001){
    vec3 spill=texture2D(tColumn,vec2(st.x,.5)).rgb;
    // The narrow vertical smear is charge spill, not the lens halo. Keep
    // its amplitude below the surrounding low-contrast ceiling texture.
    float spillY=dot(spill,vec3(.23,.71,.06));
    vec3 streak=mix(spill,vec3(spillY),.61)*vec3(.015,.012,.019)/max(.6,ev);
    float imbalance=metered.a-.5;
    c*=1.+dv*(imbalance*vec3(.194,-.011,-.24)+roomResponse.x*vec3(-.71,.11,1.));
    c+=dv*roomResponse.y*hot*.31;
    c+=streak*dv*vec3(1.14,.95,1.11);
    // The greasy edge of the front element redirects light under backlight.
    // These are blurred ridges in the scattering function, never a decal.
    vec2 glass=(st-.5)*vec2(pitch.y/pitch.x,1.);
    vec3 grime=texture2D(tField,glass*.51+vec2(.485,.363)).rgb;
    vec2 mark=glass-vec2(.514,-.198);
    mark=mat2(.88,.475,-.475,.88)*mark;
    mark.x*=1.55;
    float whorl=length(mark+vec2(.31*mark.y*mark.y,.0));
    float veil=.82+.31*grime.r+.26*smoothstep(.55,.9,grime.g);
    float oil=(1.-smoothstep(.035,.223,whorl))*(.7+.21*sin(whorl*168.+grime.b*2.));
    c+=dv*veil*.031*vec3(.86,.99,1.12)*smoothstep(.19,2.41,rad);
    vec3 spillLight=texture2D(blur4,v+vec2(-.023,.061)).rgb;
    float sideLight=smoothstep(.12,1.56,dot(spillLight,vec3(.229,.69,.081))*ev);
    c=mix(c,c*.925+min(vec3(1.7),spillLight)*.138,oil*sideLight*dv);
    if(condensate.x>.002){
      vec2 drift=vec2(.0,condensate.y*.0039);
      vec3 fog=texture2D(tField,.72*glass+drift+vec2(.17,.93)).rgb;
      float edge=smoothstep(.09,.51,length(glass));
      float dew=condensate.x*dv*(.27+.81*edge)*(.77+.25*grime.g+.41*(fog.r-.5));
      vec2 bend=vec2(fog.r-.5,fog.b-.5)*pitch*8.;
      vec3 mist=texture2D(blur2,v+bend).rgb;
      c=mix(c,.31*mist+.52*min(spillLight,1.15)+.29*hot+.016,clamp(dew*.534,0.,.71));
    }
 }
 c*=ev*mix(1.,1.03-.144*r-.061*r*r,grade);
 // Soft photographic toe, a slight green cast in darks and warm highlight roll-off.
 vec3 x=max(c*vec3(1.015,1.,.947)-.003,vec3(0.));
 float y=dot(x,vec3(.26,.67,.07));
 x=mix(vec3(y),x,.934);
 vec3 response=tone(x);
 // Slightly steeper black toe and a shorter highlight knee on tape.
 // A soft knee preserves the shallow relief in sunlit plaster as the
 // iris closes. Clip individual channels only at the top of the curve.
 vec3 knee=clamp((response-.0041)*1.06-.037*smoothstep(vec3(.79),vec3(.96),response),0.,1.);
 x=mix(response,knee,dv);
 x+=dv*vec3(-.0012,.00166,.0032)*(1.-x);
 x+=vec3(.0029,.005,.006)*grade*(1.-x);
 x=pow(max(vec3(.0001),x),vec3(.488));
 vec2 f=gl_FragCoord.xy;
 float clock=floor(time*29.97);
 float grain=(rnd(f+clock*vec2(13.1,2.7))-.5)+.6*(rnd(floor(f*.5)+clock*1.33)-.5);
 float line=rnd(vec2(floor(f.y),clock))-.5;
 float lum=dot(x,vec3(.22,.71,.07));
 x+=grade*(1.-.76*dv)*(grain*(.031-.017*lum)+line*.0058);
 x+=grade*(1.-.76*dv)*.004*vec3(rnd(f.yx+clock)-.5,0.,rnd(f.xy-clock)-.5);
 gl_FragColor=vec4(x,1.);
}
`
