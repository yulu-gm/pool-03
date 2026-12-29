import { floodWear } from './floodplain'
import { registration, officeNap } from './drop'
import { flowToDrain, floodedStock, wickedPaper, brokenFacing, turnedPile } from './moisture'
import { stairSources } from './stairRail'
import { lampVisibility } from './fieldlight'
import { boardSites } from './fixtures'
import { diffusers } from './diffusers'
import { liquid, apparentPosition } from './water'
import { waterTransfer } from './tracks'
import { foreShadow } from './shiftShadows'
import { operatorLight } from './operator'
export const lightCommon =
  operatorLight +
  /* glsl */ `
uniform sampler2D tField;
uniform sampler2D tWave;
uniform highp sampler2DShadow tSun;
uniform mat4 sunMatrix;
uniform vec3 sunColor;
uniform vec3 toSun;
uniform float time;
uniform float mirror;
uniform float flash;
uniform vec3 beamOrigin;
uniform vec3 beamDir;
uniform float wet;
uniform vec4 spray;
uniform float quality;
float sat(float a){return clamp(a,0.,1.);}
float sq(float a){return a*a;}
float hash21(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float noise2(vec2 p){return texture2D(tField,p).r;}
vec3 inLight(vec3 pt){return (sunMatrix*vec4(pt,1.)).xyz*.5+.5;}
float sunAt(vec3 pos,vec3 n){
  float diffuse=dot(toSun,n);
  if(diffuse<=.0||pos.x>10.55||pos.y>8.0)return 0.;
  // Only the six apertures open onto daylight. Clip shadow taps that cross an exterior edge.
  vec3 glass=pos+toSun*((-10.86-pos.x)/toSun.x);
  bool west=pos.x>=-10.862&&glass.y>2.158&&glass.y<6.892&&glass.z>-8.14&&glass.z<11.14&&abs(mod(glass.z+9.,5.25)-2.625)<1.751;
  vec2 well=pos.xz+toSun.xz*((6.64-pos.y)/toSun.y);
  bool north=pos.y<6.642&&well.x>-6.855&&well.x< -1.145&&well.y> -25.505&&well.y< -18.845;
  vec2 lit=pos.xz+toSun.xz*((5.73-pos.y)/toSun.y);
  bool south=pos.y<5.732&&lit.x> -8.755&&lit.x< -5.045&&lit.y>21.795&&lit.y<24.605;
  vec3 highGlass=pos+toSun*((-10.8-pos.x)/toSun.x);
  bool high=highGlass.y>5.01&&highGlass.y<9.79&&highGlass.z> -52.09&&highGlass.z< -32.03&&abs(mod(highGlass.z+53.56,5.75)-2.875)<1.405;
  if(!(west||north||south||high))return 0.;
  vec3 c=inLight(pos+n*.017+toSun*.008);
  if(c.x<=.0||c.y<=.0||c.x>=1.||c.y>=1.)return 0.;
  float a=texture(tSun,c);
  if(mirror<.5&&quality>.0){
    const vec2 d=vec2(.00034,.00016);
    a=(2.*a+texture(tSun,c+vec3(d.x,d.y,0.))+texture(tSun,c-vec3(d.x,d.y,0.))+
        texture(tSun,c+vec3(d.y,-d.x,0.))+texture(tSun,c-vec3(d.y,-d.x,0.)))/6.;
  }
  return a*castShade(pos);
}
${lampVisibility}
vec3 torch(vec3 pos,vec3 n){
  if(flash<.001)return vec3(0.);
  vec3 l=beamOrigin-pos;
  float d=length(l);
  l/=max(d,.001);
  float theta=max(0.,dot(-l,beamDir));
  float r=1.-theta;
  float pat=1.6*exp(-r*10.)+5.8*exp(-r*79.)+.7*exp(-sq((r-.034)*46.));
  return vec3(1.05,1.,.825)*pat*max(0.,dot(n,l))*flash*lampShade(pos,n,l,d)/(1.+.35*d*d);
}
uniform vec4 contacts[10];
${foreShadow}
float occlusion(vec3 p){
 float blocked=0.;
 for(int i=0;i<10;i++){
   vec4 c=contacts[i];
   if(c.w>.0&&abs(p.y-c.y)<.12){
     vec2 dr=p.xz-c.xz;
     float k=dot(dr,dr)/(c.w*c.w);
     if(k<16.)blocked+=i>1?.61*exp(-k*1.93)+.143*exp(-k*.381):.29*exp(-k*1.42)+.127*exp(-k*.35);
   }
 }
 return (1.-clamp(blocked,0.,.83))*occupant(p);
}
float surge(vec2 p){
  vec2 f=p*.216;
  vec3 a=texture2D(tWave,f+vec2(.011,-.014)*time).rgb;
  vec3 b=texture2D(tWave,f.yx*.894+vec2(-.019,.006)*time+.072*a.xy).rgb;
  return 6.5*sq(min(a.z+.065,b.z+.04))+.62*max(a.z,b.z);
}
vec3 absorb(vec3 p){
  float d=max(-.115-p.y,0.);
  return exp(-vec3(1.8,.39,.245)*d);
}
vec3 haze(vec3 col,vec3 pt){
  float d=distance(pt,cameraPosition);
  float fog=(1.-exp(-d*d*.00055))*wet;
  return mix(col,vec3(.205,.289,.316),fog*.52);
}
`
export const buildingVert =
  apparentPosition +
  /* glsl */ `
attribute vec2 lm;
attribute vec4 info;
attribute vec3 tint;
centroid varying vec3 P,N,col;
centroid varying vec2 uvM,uvL;
centroid varying vec4 props;
void main(){
  P=position;
  N=normal;
  col=tint;
  uvM=uv;
  uvL=lm;
  props=info;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(throughSurface(position),1.);
}
`
export const buildingFrag =
  lightCommon +
  liquid +
  waterTransfer +
  diffusers +
  stairSources +
  /* glsl */ `
uniform sampler2D tLight,tReflected;
uniform float bounceReady;
uniform sampler2D tCeramic,tDamage,tSheen;
uniform samplerCube tEnv;
uniform sampler2D tPaint;
uniform sampler2D tPile;
uniform sampler2D tMirror;
uniform mat4 mirrorVP;
uniform float flicker;
centroid varying vec3 P,N,col;
centroid varying vec2 uvM,uvL;
centroid varying vec4 props;
const vec3 D65=vec3(.94,1.01,1.06);
vec3 lightmap(vec2 uv){return (exp2(texture2D(tLight,uv).rgb*8.)-1.)/30.;}
float stripe(float p,float halfWidth,float aa){
  float distanceToEdge=abs(fract(p+.5)-.5);
  return (1.-smoothstep(halfWidth-.5*aa,halfWidth+.5*aa,distanceToEdge))*min(1.,2.*halfWidth/max(.00001,aa));
}
float rectangularHighlight(vec3 p,vec3 r,float rough){
  if(r.x>-.06||p.z>12.||p.z< -9.5)return 0.;
  float t=(-10.8-p.x)/r.x;
  vec2 q=p.zy+t*r.zy;
  vec2 d=vec2(abs(mod(q.x+9.,5.25)-2.625)-1.72,abs(q.y-4.52)-2.32);
  float bound=abs(q.x-1.5)-10.5;
  float blur=.07+t*rough;
  return (1.-smoothstep(-blur,blur,max(bound,max(d.x,d.y))))*sat(1.45-rough*5.);
}
// Box-projected environment for close views of the glazed walls. Reflected
// strips break at each tile bevel, rather than travelling with the camera.
vec3 glazing(vec3 p,vec3 r,float rough){
  vec3 e=mix(vec3(-10.,-.115,-9.),vec3(10.,7.6,12.),step(vec3(0.),r));
  vec3 d=abs(e-p)/max(vec3(.0001),abs(r));
  vec3 probe=p+r*min(d.x,min(d.y,d.z))-vec3(-1.6,1.36,4.6);
  return textureLod(tEnv,probe,clamp(rough*17.4+.61,1.5,5.7)).rgb;
}
// Negative left in the printed vinyl under the removed backboard.
float ghostSign(vec3 p,vec4 rect,float roughness){
 vec2 local=p.xz-rect.xy;
 if(dot(local,local)>1.17)return 1.;
 float orth=mix(abs(local.y),abs(local.x),rect.w);
 if(orth>.004)return 1.;
 float u=mix(local.x,local.y,rect.w);
 vec2 d=abs(vec2(u,p.y-1.515))-rect.z*vec2(.5,.321);
 float mask=max(d.x,d.y)+.009*roughness;
 float ring=exp(-sq((mask-.009)*74.));
 return 1.+.147*(1.-smoothstep(-.021,.013,mask))-.284*ring;
}
float leaves(vec2 p,vec2 deriv){
  vec2 r=p/vec2(.204,.358);
  float row=floor(r.x);
  vec2 a=fract(r+vec2(0.,row*.5))-.5;
  a.x+=.049*sin(5.2*a.y)*cos(6.283185*a.x);
  a.x*=1.09;
  a.y+=.039*sin(5.7*a.x);
  float x=abs(a.x);
  float y=a.y+.17-.46*x+.32*x*x;
  float q=abs(fract(y*5.5+.5)-.5);
  float cut=(1.-smoothstep(.41,.47,x))*(1.-smoothstep(.26,.36,abs(a.y)));
  float detail=(1.-smoothstep(.048,.157,q))*cut*smoothstep(.016,.081,x);
  detail*=.68+.32*(1.-smoothstep(.184,.428,x));
  detail+=.415*(1.-smoothstep(.013,.079,abs(q-.22)))*cut*smoothstep(.085,.22,x);
  float stem=(1.-smoothstep(.014,.03,x))*cut;
  float iris=1.-smoothstep(.042,.068,length(vec2(x,a.y*.73-.214)));
  float ringD=length(vec2(x*.926,(a.y+.02)*1.14));
  float arch=(1.-smoothstep(.007,.024,abs(ringD-.429)))+.41*(1.-smoothstep(.003,.017,abs(ringD-.397)));
  return mix(.147,detail+.85*stem+iris*.81+arch*.71,1.-smoothstep(.008,.055,max(deriv.x,deriv.y)));
}
void main(){
  if(mirror>.5 && P.y<-.116)discard;
  float mat=props.x;
  // At eye height a whole riser lip can cover less than a pixel.
  // Only evaluate the corner falloff inside the actual face. Extrapolated
  // negative distances would turn exponential attenuation into gain.
  vec2 faceUV=clamp(props.yz,0.,1.);
  vec3 n=normalize(N), view=normalize(cameraPosition-P);
  vec2 du=fwidth(uvM);
  float footprint=max(du.x,du.y);
  vec3 a=col;
  vec2 q=uvM;
  bool tiling=(mat<2.5||abs(mat-16.)<.1);
  if(mat>9.5&&mat<10.5){
    float up=sat(.35-view.y);
    float cosA=max(0.,dot(toSun,-view));
    vec3 sky=mix(vec3(3.1,4.14,4.6),vec3(1.15,2.35,4.5),up);
    sky+=vec3(4.,3.4,2.2)*pow(cosA,14.);
    sky*=.93+.11*noise2(q*.237);
    gl_FragColor=vec4(sky,1.);return;
  }
  if(mat>8.5&&mat<9.5){
    vec3 lens=troffer(faceUV,q,col,max(.0,dot(n,view)));
    gl_FragColor=vec4(lens*(.971+.029*flicker),1.);
    return;
  }
  if(mat>36.5&&mat<37.5){
    vec2 mesh=vec2(q.x+q.y,q.y-q.x)*45.;
    float wire=lampGrid(mesh,.029);
    vec3 glass=texture2D(tField,q*.532).rgb;
    vec3 transmitted=col*(.771+.471*glass.g+.21*glass.b)*(1.-.58*wire);
    float edge=min(min(faceUV.x,1.-faceUV.x)*2.,min(faceUV.y,1.-faceUV.y));
    transmitted*=.47+.53*smoothstep(.0,.103,edge);
    // Project a ray to the slat guides. At a distance one DV sample may
    // cover multiple aluminium folds. Integrate their area instead of
    // depth-testing a stack of subpixel quads against the bright glass.
    vec2 dir=view.xy/max(.192,view.z);
    vec2 guide=P.xy-vec2(16.34,2.182)+dir*.036;
    float rail=clamp(floor(guide.x/.992+.5),-1.,1.);
    float height=rail==0.?18.:21.;
    float tilt=rail<0.?-.024:(rail==0.?.014:.006);
    float axis=guide.x-rail*.992;
    float row=-guide.y/(.048-tilt*axis/height);
    float fw=max(.0001,fwidth(row));
    float distance=abs(fract(row+.5)-.5);
    float width=clamp(.367+.061*rail+.27*dir.y,.195,.488);
    float weight=1.-smoothstep(width-.5*fw,width+.5*fw,distance);
    float crisp=1.-smoothstep(.29,1.032,fw);
    weight=mix(2.*width,weight,crisp);
    float inside=smoothstep(-.63,-.344,row)*(1.-smoothstep(height+.44,height+.69,row));
    float lip=(1.-smoothstep(.046,.126+.227*fw,abs(distance-width)))*crisp;
    vec3 paint=vec3(.098,.093,.061)*(.945+.151*glass.g+.136*crisp*sin(row*6.2832));
    paint+=.059*lip;
    gl_FragColor=vec4(mix(transmitted,paint,weight*inside),1.);
    return;
  }
  vec3 s=texture2D(tField,q*.38).rgb;
  vec4 grain=texture2D(tField,q*1.76+vec2(.29,.13));
  vec3 broad=texture2D(tField,q*.106+vec2(n.x*.12,n.z*.32)).rgb;
  vec3 l=lightmap(uvL);
  // Two scales of scanned plaster break up the regularity of the glazing and the backing paper.
  vec3 wear=texture2D(tPaint,q*.308+vec2(.1*n.z,.28*n.x)).rgb;
  float patina=clamp((.639-wear.g)*3.3,-.18,.87);
  float oxide=smoothstep(.09,.48,patina);
  float pitted=texture2D(tPaint,q*.883).g-.636;
  float dripGlint=.0;
  float rough=.64, gloss=.0,moist=.0,grout=0.,edge=0.,scalePatch=0.,glazeSlope=0.;
  vec3 normal=n;
  float flooded=officeWater(P.xz);
  bool composition=abs(mat-56.)<.5;
  if(composition){
    // Twelve-inch marbled composition tile. Cut each square from a
    // different part of the roll, with alternating machine directions.
    const float unit=.3048;
    vec2 st=(P.xz-vec2(5.66,-30.56))/unit;
    vec2 tile=floor(st), local=fract(st)-.5;
    float roll=hash21(tile+1.734), dyeLot=hash21(tile.yx-15.17);
    vec2 grainAxis=mod(tile.x+tile.y,2.)>.5?local.yx:local;
    vec2 mottled=grainAxis+vec2(roll,dyeLot)*2.1;
    vec3 veins=texture2D(tField,mottled*vec2(.137,.461)).rgb;
    vec3 chips=texture2D(tField,(mottled+.032*veins.rb)*vec2(.523,.812)).rgb;
    float finish=.89+.155*roll+.072*dyeLot;
    float mottling=.198*(veins.x-.5)+.154*(chips.g-.5)+.09*(grain.y-.5);
    float fleck=smoothstep(.63,.83,chips.b)*(.54+.46*grain.b);
    float blendOut=1.-smoothstep(.045,.265,footprint);
    a*=mix(.996,finish+mottling-.117*fleck,blendOut);
    a*=vec3(1.+.052*(dyeLot-.5),1.,1.-.081*(dyeLot-.5));
    vec2 border=(.5-abs(local))*unit;
    float edgeD=min(border.x,border.y);
    float aa=max(.0004,.77*footprint);
    float joint=(1.-smoothstep(.0,.0016+aa,edgeD))*min(1.,.00237/aa);
    float glue=(1.-smoothstep(.001,.009+aa,edgeD))*(.1+.43*oxide)*(.27+.73*roll);
    a*=1.-.61*joint-.72*glue;
    float age=texture2D(tField,P.xz*vec2(.079,.243)+.062*wear.rg).r;
    float debris=smoothstep(.53,.834,.48*age+.27*s.r+.144*veins.r+.224*patina);
    float bank=textureLod(tBasin,bathUV(P.xz),0.).g;
    float silt=sat(debris*.65+(.57+.42*s.g)*exp(-bank*4.13));
    a=mix(a,vec3(.155,.147,.116)*(.71+.432*grain.x),silt*.706);
    a*=1.+.586*pitted-.207*patina-.097*oxide;
    ${floodedStock}
    // Inlaid transition to the mosaic, below the open arch only.
    float sill=abs(P.x-5.694);
    a*=.49+.51*smoothstep(.029,.034+aa,sill);
    l*=flicker;
  }else if(tiling){
    bool floorTile=mat>.5&&mat<1.5;
    bool sub=mat>1.5&&mat<2.5;
    float pitch=sub?.0975:(floorTile?.245:.151);
    // Match the grout coursing over every riser and tread. The cheeks
    // have narrower bullnose caps and an independent vertical datum.
    bool stepRun=abs(props.w+1.)<.25;
    bool mount=props.w< -3.5;
    bool cheek=abs(props.w+2.)<.25||mount;
    bool landing=abs(props.w+3.)<.25&&((P.x> -5.51&&P.x< -1.49)||(P.x>9.1&&P.x<12.38));
    vec2 module=vec2(pitch), origin=vec2(0.);
    if(stepRun || cheek || landing){
      bool east=P.x>0.;
      float radial=east?10.74:-3.5;
      float start=radial+sign(P.x-radial)*(east?1.64:2.01);
      module.x=abs(n.x)>.9?.22:(cheek?.12:(east?.205:.201));
      module.y=n.y>.9?.22:.18;
      origin.x=abs(n.x)>.9?-48.44:(cheek?start:radial);
      origin.y=n.y>.9?-48.44:(cheek?.03:.0);
      pitch=min(module.x,module.y);
    }
    vec2 g=(q-origin)/module;
    // Slightly uneven joints are continuous across neighbouring pieces.
    vec2 skew=texture2D(tField,q*.493+vec2(n.x*.28,n.z*.39)).xy-.5;
    g+=.012*skew+.005*(grain.xy-.5);
    vec2 id=floor(g);
    vec2 cells=fract(g)-.5;
    float rnd=hash21(id+vec2(13.4*n.x,14.07*n.z));
    float key=hash21(id+vec2(4.26,-43.6));
    float patches=texture2D(tField,q*.183+n.xy*.51).r;
    vec2 field=floor(g*.25);
    // Re-index four-by-four scanned tiles on integral joints to hide repetition.
    vec2 tc=g*.25+floor(vec2(hash21(field),hash21(field+11.))*4.)*.25;
    vec2 ca=dFdx(q)*(.25/module),cb=dFdy(q)*(.25/module);
    vec3 scanned=textureGrad(tCeramic,tc,ca,cb).rgb;
    vec2 defects=textureGrad(tDamage,tc,ca,cb).xy-.5;
    float sheen=texture2D(tSheen,vec2(g.x+g.y,g.x-g.y)/6.).r;
    float closeUp=1.-smoothstep(.043,.19,footprint);
    float waterline=exp(-12.*abs(P.y+.087));
    float wearAmount=clamp(.088+.25*patches+.11*rnd+.17*waterline+(floorTile?.178:.0),.0,1.);
    float scar=1.-smoothstep(.123,.245,scanned.g);
    scalePatch=wearAmount*scar;
    glazeSlope=clamp((sheen-.697)*4.7,-.45,.68)*closeUp;
    float macro=smoothstep(.07,.4,broad.x);
    vec2 dist=(.5-abs(cells))*module;
    float halfJoint=(floorTile?.00193:.00146)+.00096*(grain.y-.45)+.00036*(s.x-.3)+.00137*scalePatch;
    vec2 aa=max(vec2(.00016),du);
    vec2 lines=(1.-smoothstep(vec2(halfJoint)-aa*.55,vec2(halfJoint)+aa*.55,dist))*min(vec2(1.),(2.*halfJoint)/aa);
    grout=1.-(1.-lines.x)*(1.-lines.y);
    grout=mix(grout,4.*halfJoint/pitch,smoothstep(.42,1.,footprint/pitch));
    vec2 bevel=(1.-smoothstep(vec2(.0008),vec2(.0044)+aa*.32,dist))*sign(cells);
    float near=1.-smoothstep(.006,.082,footprint);
    vec2 randomTilt=vec2(rnd,hash21(id+28.42))-.5;
    vec2 tilt=.243*bevel*near+.031*cells+.044*randomTilt+.017*(s.xy-.5)+.023*(grain.xy-.5);
    tilt+=defects*(.33+.67*wearAmount)*closeUp;
    tilt*=1.-smoothstep(.05,.27,footprint);
    vec3 ts=abs(n.x)>.5?vec3(0,0,1):vec3(1,0,0);
    vec3 bs=abs(n.y)>.5?vec3(0,0,1):vec3(0,1,0);
    if(props.w>.5){ts=normalize(cross(n,vec3(0.,0.,1.))+.0001);bs=cross(n,ts);}
    normal=normalize(n+ts*tilt.x+bs*tilt.y);
    edge=max(abs(bevel.x),abs(bevel.y))*near;
    float tl=mix(rnd,.5,smoothstep(.28,.85,footprint/pitch));
    a*=vec3(1.005+.102*(tl-.5),1.+.075*(tl-.5),.997+.083*(tl-.5));
    a*=.912+.087*s.x+.064*grain.y+.045*(broad.x-.5);
    vec3 chalk=clamp(scanned/vec3(.291,.271,.231)-1.,vec3(-.86),vec3(.73));
    float aged=(floorTile?.43:(sub?.22:.32))*wearAmount;
    a*=1.+chalk*aged-.083*glazeSlope-.082*scalePatch;
    float salt=exp(-abs(P.y+.066+(s.r-.5)*.034+(grain.b-.5)*.009)*104.);
    if(abs(n.y)<.22){
      float streak=texture2D(tField,vec2(q.x*1.93,q.y*.091)).g;
      a*=1.-waterline*(.089+.19*scar+.126*streak)*vec3(.94,.81,.63);
      a+=salt*vec3(.125,.111,.078)*smoothstep(.23,.71,s.g+.21*patches);
    }
    if(sub&&abs(n.y)<.85&&P.y>-.09755)a=vec3(.032,.134,.189)*(.94+.2*tl);
    if(flooded>.0&&abs(n.y)<.58&&P.y<.09){
      float oldFlood=1.-smoothstep(-.103,.058,P.y+.069*(s.x-.45)+.018*(grain.y-.5));
      a=mix(a,vec3(.209,.194,.166)*(.811+.265*tl-.227*oxide),flooded*.793*oldFlood);
    }
    float baseDirt=(1.-smoothstep(.0,.23,abs(P.y)))*(.034+.143*(1.-macro));
    if(!floorTile&&abs(n.y)<.01){
      vec3 stains=texture2D(tField,q*vec2(.63,.075)).rgb;
      float streaks=smoothstep(.59,.92,stains.x)*smoothstep(.32,.8,stains.z);
      a*=1.-vec3(.77,.9,1.)*(baseDirt+.21*streaks);
      a*=1.-.17*exp(-16.*abs(P.y+.105));
    }
    // Recessed, stained mortar and a few chipped corners. Avoid unresolved black
    // lines beyond the distance at which a joint is less than one screen pixel.
    float rimD=min(dist.x,dist.y);
    float corner=(1.-smoothstep(.0028,.008,length(dist)))*near;
    float blemish=corner*smoothstep(.33,.85,grain.r+scar*.3)*smoothstep(.51,.96,key);
    grout=mix(grout,1.,blemish*.87);
    vec3 joint=vec3(.222,.231,.209)*(.54+.73*s.y+.41*grain.w+.18*broad.y);
    joint*=1.-.38*waterline-.22*scar;
    if(key>.926&&footprint<.014){
      float along=cells.x+.45;
      vec2 r=vec2(g.x*.88,g.y*.105);
      float craze=(texture2D(tField,r).r-.5)*.147+(grain.z-.51)*.026;
      float fracture=abs(cells.y-(key-.95)*7.+along*(rnd-.48)-craze);
      float width=.0021+max(du.x,du.y)/pitch;
      float line=(1.-smoothstep(0.,width,fracture))*min(1.,.007/width);
      a*=1.-.53*line*(1.-smoothstep(.13,.48+.42*rnd,along));
    }
    a*=1.-near*(.079+.12*scalePatch)*(1.-smoothstep(.0005,.0048,rimD));
    if(sub)joint*=vec3(.66,.97,1.);
    a=mix(a*(1.-edge*.09),joint,grout);
    a*=1.-.068*smoothstep(.74,.9,grain.z);
    a*=1.+pitted*.57-patina*(floorTile?.49:.245)-oxide*vec3(.07,.11,.15);
    float lime=(1.-smoothstep(.0,.215,abs(P.y+.08)))*(oxide+.51*(1.-macro));
    a*=1.-(1.-abs(n.y))*lime*vec3(.21,.128,.092);
    rough=mix(clamp((floorTile?.159:.072)+.086*glazeSlope+.067*scalePatch,.035,.29),.5,grout);
    gloss=(1.-grout)*(.75+.54*tl)*(1.-.62*scalePatch);
    ${flowToDrain}
    if(floorTile&&n.y>.9&&P.y>-.015){
      float puddle=noise2(q*.49+.019*grain.xy)*.52+broad.x*.36+s.x*.12-.167*patina;
      puddle+=.028*(scanned.r-.25)-.058*glazeSlope;
      float rim=smoothstep(.385,.42,puddle)*(1.-smoothstep(.423,.459,puddle));
      moist=(.11+.89*smoothstep(.393,.493,puddle))*gloss;
      if(P.x>4.88&&P.x<5.81&&P.z>16.45&&P.z<17.45){
        vec2 fromDrop=P.xz-spray.xy;
        float r=length(fromDrop);
        float wash=length(vec2(fromDrop.x*1.152+.024,fromDrop.y*.743-.101));
        float pool=1.-smoothstep(.197,.254,wash+.154*(s.x-.5)+.089*(grain.y-.5)-.023*exp(-114.*rimD));
        float phase=r-spray.z*.518;
        float amplitude=exp(-875.*phase*phase)*exp(-4.6*spray.z)*pool;
        vec2 wave=fromDrop/max(.005,r)*sin(phase*162.)*amplitude;
        normal=normalize(normal+vec3(wave.x,.0,wave.y)*.278);
        dripGlint=(.47+dot(normalize(vec2(.378,.86)),fromDrop/max(.005,r))*.41)*sin(phase*162.)*amplitude;
        a*=1.-.28*pool;
        moist=max(moist,pool*(.871+.25*amplitude));
        gloss+=.27*pool;
      }
      if(hasTracks>.5){
        float transfer=prints(P,footprint,grain.rgb);
        a*=1.-vec3(.44,.392,.338)*transfer;
        moist=max(moist,1.49*transfer*(1.-grout*.42));
        normal=normalize(mix(normal,n,transfer*.67));
        gloss+=.49*transfer;
      }
      // A satin slip-resistant tread scatters the diffuse wet patches.
      // A mirror projected from the basin is only correct on the flat deck.
      if(stepRun)moist*=.15+.28*exp(-3.7*abs(P.y));
      rough=mix(rough,.031,sat(moist));
      a+=vec3(.033,.046,.051)*rim*gloss;
      a*=1.-moist*.145;
    }
    if(mount){
      // The foot rests on a compressed rubber washer. Retain a thin
      // dark seam and the uneven fan of oxidised residue on the glaze.
      vec2 local=(faceUV-.5)*vec2(.24,.44);
      float radial=length(local);
      float ink=1.-smoothstep(.061,.085+footprint,radial);
      float bloom=1.-smoothstep(.055,.125,radial+.024*(grain.x-.5)+.012*(s.g-.39));
      float oxideFan=bloom*(.45+.36*patina+.27*grain.b);
      a*=1.-vec3(.157,.31,.41)*oxideFan;
      a*=1.-.43*ink-.19*exp(-max(.0,radial-.055)*16.);
      gloss*=1.-.62*bloom;
    }
    if(cheek&&n.y>.9){
      float runUp=exp(-faceUV.y*21.);
      a*=1.-runUp*(.15+.17*grain.r);
      float roll=1.-smoothstep(.0,.005+du.y,(1.-faceUV.y)*.44);
      normal=normalize(normal+vec3(.0,.0,.48*roll));
    }
    if(stepRun||landing){
      // One blue-green profiled tile folds over the lip. Specify its
      // return in metres: the landing face extends the full storey.
      bool tread=n.y>.9;
      float front=(1.-faceUV.y)*(tread?.44:(landing?2.7:.18));
      float end=tread?.043:.017;
      float aaStrip=max(.0008,du.y*.67);
      float band=1.-smoothstep(end-aaStrip,end+aaStrip,front);
      float fold=1.-smoothstep(.0015,.008+aaStrip,front);
      float jointEnd=1.-smoothstep(.0,.0026+aaStrip,abs(front-end));
      float scuff=sat(.39*scar+.71*grain.y+.22*pitted-.21*oxide);
      vec3 lip=vec3(.087,.139,.158)*(.72+.42*tl+.63*scuff);
      float mineral=smoothstep(.59,.785,grain.z*.68+patina*.16+patches*.32);
      lip=mix(lip,vec3(.274,.267,.235),min(.58,.35*scar+.46*mineral));
      float inner=min(faceUV.x,1.-faceUV.x)*(P.x>.0?3.28:4.02);
      if(!landing)a*=1.-exp(-inner*17.)*(.134+.206*grain.y);
      if(tread)a*=1.-.11*mineral-.086*exp(-2.*abs(P.y))*(.34+scar);
      float grooves=tread?stripe(front/.012,.122,du.y/.012)*smoothstep(.005,.011,front):.0;
      lip*=1.-.36*grooves;
      float inlay=band*(1.-.77*lines.x)*(1.-.28*blemish);
      a=mix(a,lip,inlay)*(1.-.48*jointEnd);
      a*=1.-.22*exp(-faceUV.y*24.);
      normal=normalize(normal+fold*(tread?vec3(0.,0.,.54):vec3(0.,.51,0.)));
      gloss=mix(gloss,.48+.12*scuff,inlay);
      edge=max(edge,fold*.62);
      moist*=1.-inlay*.82;
    }
  }else if(mat>3.5&&mat<4.5){
    // Pigmented wallcovering, embossed repeat and lap seams.
    float warp=texture2D(tField,vec2(q.x*.18,q.y*.037)).r;
    float wrinkled=(warp-.5)*(.0035+.0086*exp(-abs(P.y-.14)*4.));
    q.x+=wrinkled;
    float weave=stripe(q.x*181.,.14,du.x*181.);
    float seam=stripe((q.x+.09)/.612,.0025,du.x/.612);
    float torn=stripe((q.x+.084+wrinkled)/.612,.007,du.x/.612);
    float edgeWear=smoothstep(.45,.75,warp*.71+patina*.41+s.r*.26);
    ${registration}
    float scuff=pow(1.-sat(P.y*.73),4.)*(.046+.46*sq(1.-broad.r));
    a*=vec3(.994,1.,.954)*(1.-.186*pat-.065*weave-.154*seam-scuff);
    a*=.888+.133*s.r+.138*grain.g+.097*(broad.r-.5);
    a*=1.-.081*smoothstep(.69,.86,grain.b);
    a*=1.+torn*edgeWear*.16-seam*edgeWear*.41;
    float scrape=texture2D(tField,vec2(q.x*.49,q.y*5.6)).r;
    float stain=smoothstep(.62,.823,warp*.62+patina*.26+broad.x*.34);
    a*=1.-vec3(.125,.174,.246)*stain;
    a*=1.-.148*exp(-abs(q.y-.249+.036*broad.r)*13.)*smoothstep(.57,.83,scrape)*(.38+.72*s.r);
    a*=1.+pitted*1.14-patina*vec3(.37,.47,.55)-oxide*.074;
    ${wickedPaper}
    if(P.y<.112){
      a=mix(vec3(.186,.127,.061),vec3(.305,.218,.116),s.g)*(.91+.22*grain.r);
      a*=.68+.37*smoothstep(.002,.038,P.y);
      a*=1.-.53*exp(-abs(P.y-.088)*254.);
      a+=.076*exp(-abs(P.y-.102)*400.);
    }else a*=1.-.23*exp(-(P.y-.112)*54.);
    if(flooded>.0){
      float grit=texture2D(tField,vec2(q.x*.54,q.y*.463)).g;
      float line=P.y+.115+.021*(grain.b-.5)+.038*(grit-.51)+.046*oxide;
      float soak=1.-smoothstep(.018,.185+oxide*.13,line);
      float tide=exp(-abs(line-.044)*79.);
      a*=1.-flooded*soak*vec3(.296,.183,.127);
      a+=flooded*tide*vec3(.094,.097,.077)*smoothstep(.26,.74,grit);
      // Intermittent edge glints from the wet lacquer, just above the meniscus.
      float varnish=(1.-smoothstep(.0,.112,abs(line)))*smoothstep(.31,.78,grain.y);
      a+=.043*varnish*flooded;
    }
    if(P.z>-30.56&&abs(n.y)<.5){
      float ring=1.;
      if(P.y>.83 && P.y<2.205){
      ${boardSites.map(([x, z, angle, w]) => 'ring*=ghostSign(P,vec4(' + [x, z, w, Math.abs(Math.sin(angle))].map((v) => v.toFixed(4)).join(',') + '),grain.r-.38);').join('\n')}
      }
      // Worn paint where the corner of a desk scraped the wall during
      // a move. Break at each return, with a few clean lengths in between.
      float along=abs(n.x)>.5?P.z:P.x;
      float plane=dot(P.xz,n.xz);
      float face=floor(plane*17.+.5)+n.z*711.+n.x*172.;
      float bay=along*.503+hash21(vec2(face,5.1));
      vec2 site=vec2(floor(bay),face);
      float score=texture2D(tField,vec2(q.x*.228,P.y*13.17)).r;
      float scrapeRange=smoothstep(.462,.79,.3*s.r+.56*broad.x+.42*score);

      float halfLength=.111+.302*hash21(site+13.);
      float offset=fract(bay)-.5;
      float wear=(1.-smoothstep(halfLength-.095,halfLength,abs(offset)+.041*(score-.5)));
      float height=.638+.271*hash21(site-2.05)+.074*offset;
      float accident=hash21(site+37.);
      float marks=exp(-abs(P.y-height-.012*(warp-.5)-.014*(grain.x-.5))*93.)*.68*step(.67,accident);
      marks+=.816*exp(-abs(P.y-.281-.14*(warp-.5)+.019*patina-.046*offset)*64.)*step(accident,.28);
      marks+=.42*exp(-abs(P.y-.174-.085*(grain.x-.5))*37.)*step(.729,hash21(site-3.));
      marks*=wear;
      a*=ring*(1.-scrapeRange*marks);
      // The raised lip curls and catches the light on one side of a loose lap.
      float join=fract((q.x+.09)/.612);
      float lifted=smoothstep(.48,.91,warp*.67+.224*patina+.31*grain.g);
      float hem=exp(-min(join,1.-join)*52.)*lifted;
      a*=1.+hem*(join<.5?.277:-.538);
      ${brokenFacing}
    }
    float ceilingY=P.z< -39.51?5.45:(P.z< -30.56?2.72:2.76);
    a*=1.-.37*exp(-abs(ceilingY-P.y)*73.);
    a*=vec3(.97,1.015,1.04);
    ${floodWear}
    l*=flicker;
  }else if(mat>4.5&&mat<5.5){
    if(hasTracks>.5)a*=1.-prints(P,footprint,grain.rgb)*.43;
    vec4 tuft=texture2D(tField,q*2.36);
    float stainMask=texture2D(tField,q*.143).r;
    float dirty=smoothstep(.54,.92,stainMask*.48+s.r*.38+broad.b*.14);
    float pile=smoothstep(.26,.79,tuft.b*.31+tuft.a*.47+tuft.g*.22);
    float nap=texture2D(tField,q*vec2(.61,4.17)).g;
    float streak=smoothstep(.39,.67,texture2D(tField,q*vec2(.186,.038)).r);
    float tread=smoothstep(.51,.812,stainMask*.28+broad.x*.54+streak*.18);
    float fray=texture2D(tField,q*vec2(1.8,3.47)).y;
    float crushed=(1.-.31*streak)*(.16+.23*tread+.26*dirty);
    float weave=sat(dot(normalize(vec3(.31,.38,.93)),view))*.086;
    a*=.51+.27*grain.y+.36*s.r+.26*pile+.081*tuft.r;
    a*=vec3(1.)-vec3(.326,.39,.53)*dirty;
    a*=.93+.14*broad.r;
    a*=1.-vec3(.41,.49,.64)*tread*.50-.067*crushed+.13*(nap-.5)+weave*(.56+.91*streak);
    a+=vec3(.029,.021,.011)*fray*smoothstep(.56,.861,tuft.w);
    vec3 scan=texture2D(tPile,q*.842).rgb;
    vec3 crossPile=texture2D(tPile,mat2(.88,-.475,.475,.88)*q*.311).rgb;
    vec3 fibres=scan/vec3(.2072,.184,.1445);
    a*=max(vec3(.17),.35+.6*fibres+.27*crossPile);
    a*=1.-.23*patina-.1*oxide;
    a*=1.-.093*stripe(q.x*.49,.0009,du.x*.49);
    a+=.019*pow(1.-sat(dot(n,view)),3.);
    // A paired traffic lane through the long aisle, narrow heel paths at
    // the turns, and a rectangle of undisturbed pile behind a former desk.
    vec2 pos=P.xz;
    float lane=pos.x-27.051-.116*sin(.72*pos.y)-.057*(s.g-.5);
    float track=exp(-sq((abs(lane)-.247)*2.611))*smoothstep(-11.,-6.8,pos.y)*(1.-smoothstep(11.22,15.,pos.y));
    float exitway=exp(-sq((pos.y+.77+.087*(s.g-.5))*.99))*smoothstep(25.651,28.74,pos.x);
    float doorWay=exp(-sq((pos.y-8.223+.093*(broad.x-.5))*.904))*(1.-smoothstep(12.82,19.02,pos.x));
    float footpath=max(track,max(exitway,doorWay));
    float rub=smoothstep(.198,.675,.348*streak+.34*tuft.r+.31*s.g);
    a*=1.-footpath*vec3(.218,.206,.147)*(.441+.695*rub);
    a+=footpath*vec3(.012,.009,.004)*smoothstep(.026,.51,-view.z);
    ${turnedPile}
    ${officeNap}
    vec2 cabinet=pos-vec2(16.262,4.784);
    if(abs(cabinet.y)<.81&&abs(cabinet.x)<1.998){
      vec2 d=abs(cabinet)-vec2(1.461,.432);
      float imprint=max(d.x,d.y)+.017*(grain.r-.5);
      float shoe=length(abs(cabinet)-vec2(1.387,.327));
      a*=1.+.168*(1.-smoothstep(-.081,.051,imprint))-.194*exp(-abs(imprint-.007)*48.)-.566*exp(-sq(shoe*29.));
    }
    vec2 recovery=floor((pos-vec2(16.142,5.357))/.5);
    if((recovery.x==.0&&recovery.y==.0)||(recovery.x==-1.&&recovery.y==.0))a*=vec3(.834,.921,.983);
    if(pos.x>30.52){
      float swing=abs(length(vec2(pos.x-31.842,abs(pos.y+.77)-1.14))-1.086);
      a*=1.-.221*exp(-sq(swing*45.))*rub;
    }
    // Narrow, soft bands of cool light scattered through the service
    // hatch. The centre blind is raised a little higher than its neighbours.
    if(pos.y>5.681&&pos.y<8.116&&pos.x>14.641&&pos.x<19.471){
       float depth=pos.y-4.363;
       vec2 hit=vec2(pos.x-16.34-.305*depth,depth*.657);
       vec2 frame=vec2(1.461,.564)-abs(hit-vec2(.0,1.662));
       float gate=smoothstep(-.064,.087,min(frame.x,frame.y));
       float mull=abs(abs(hit.x)-.496);
       float rail=clamp(floor(hit.x/.992+.5),-1.,1.);
       float bottom=rail==0.?1.301:1.161;
       float slope=rail<0.?-.024:(rail==0.?.014:.006);
       float phase=(2.182-hit.y-.73*slope*(hit.x-.992*rail))/.048;
       float fill=.341+.156*cos(6.283*phase)*(1.-smoothstep(.209,.616,du.y*13.7));
       float blind=mix(1.,fill,smoothstep(bottom-.036,bottom+.055,hit.y));
       l+=vec3(.126,.206,.239)*gate*blind*(.344+.656*smoothstep(.009,.081,mull));
    }
    // Carpet wicks water beyond the nosing, with an uneven drying edge.
    if(P.z< -29.47 && abs(P.x-16.2)<1.69){
      float dx=max(abs(P.x-16.2)-1.385,0.);
      float d=length(vec2(dx*2.,P.z+30.56))-.328*stainMask-.173*tuft.b-.057*patina;
      float damp=1.-smoothstep(.03,.428,d);
      float rim=exp(-abs(d-.271)*34.);
      a*=1.-damp*vec3(.448,.421,.386)-rim*.117;
      a+=damp*.009*pow(1.-sat(dot(n,view)),2.);
    }
    l*=flicker;
  }else if(mat>5.5&&mat<6.5){
    // Mineral fibre on exposed runners. The dry wing takes 1200 mm
    // boards. The humid wing uses half-length stock to limit bowing.
    if(serviceBay(P.xz)){
      // Check the far edge of the rolled lip too. At a raking angle
      // the 3 mm return hides the seam between the pan and the sheet.
      vec2 through=P.xz-.003*view.xz/max(.002,-view.y);
      if(serviceBay(through)) discard;
      a*=vec3(.222,.204,.182);
    }
    bool basin=P.z< -30.;
    vec2 stock=vec2(basin?.6:1.2,.6);
    vec2 grid=P.xz/stock;
    vec2 cell=floor(grid), panel=fract(grid)-.5;
    float lot=hash21(cell+41.67);
    float tint=hash21(cell.yx-7.51);
    float replaced=smoothstep(.932,.981,lot);
    vec2 board=(panel*stock)*vec2(step(.5,tint)*2.-1.,step(.51,lot)*2.-1.);
    board+=vec2(lot,tint)*3.16;
    float close=1.-smoothstep(.014,.091,footprint);
    // Rotate and shift the cuts, keeping the flecks within each board.
    vec3 fibres=texture2D(tField,board*vec2(1.411,3.784)).rgb;
    vec3 binder=texture2D(tPaint,board*.419).rgb;
    float pulp=clamp((.637-binder.g)*3.4,-.19,.81);
    float pores=smoothstep(.571,.765,.57*fibres.r+.36*fibres.g+.086*grain.b);
    float pits=smoothstep(.661,.813,grain.r*.38+fibres.b*.68);
    float blank=.884+.093*tint+.155*replaced+.049*s.g+.068*fibres.g;
    a*=blank*vec3(.957,1.,1.102+.089*replaced-.054*lot);
    a*=1.-(.259*pores+.364*pits)*close-(.37-.23*replaced)*pulp;
    vec2 margin=(.5-abs(panel))*stock;
    vec2 edgeAA=max(du*.64,vec2(.0007));
    vec2 shadow=(1.-smoothstep(vec2(.011)-edgeAA,vec2(.016)+edgeAA,margin))*min(vec2(1.),.017/edgeAA);
    float joint=max(shadow.x,shadow.y);
    float stain=exp(-min(margin.x,margin.y)*29.)*(.063+.12*tint);
    a*=1.-.628*joint-stain;
    float bow=lot*smoothstep(.71,1.,tint)+.16*float(basin);
    normal=normalize(n+vec3(panel.x,.0,panel.y)*bow*.104);
    a*=1.-.096*bow*(1.-smoothstep(.015,.067,margin.y));
    // Old leaks spread from the open bay and the condensate line. A
    // stain migrates through the pulp but stops at the metal lip.
    vec2 leak=P.xz-(basin?vec2(13.54,-35.1):vec2(16.23,6.19));
    float drain=length((P.xz-vec2(14.73,-36.83))*vec2(.81,1.36));
    float pool=min(length(leak*vec2(.93,1.499)),drain);
    float flood=pool+.144*patina+.126*pulp+.091*grain.r+.232*tint;
    float rim=exp(-sq((flood-.841)*32.))+.44*exp(-sq((flood-1.001)*42.));
    float wick=1.-smoothstep(.64,.85,flood);
    float damp=basin?smoothstep(.547,.78,.56*broad.g+.337*s.x+.21*pulp):0.;
    a*=1.-vec3(.223,.319,.484)*(.746*rim+.76*wick+.73*damp);
    l*=flicker;
  }else{
    a*=.882+.12*s.y+.085*grain.g+.037*broad.x;
    a*=1.+pitted-.4*patina;
    if(mat>7.5&&mat<8.5)gloss=.68;
  }
  float sun=sunAt(P,n);
  vec3 light=sunColor*sun*max(0.,dot(normal,toSun));
  if((tiling||composition)&&P.y<3.28&&wet>.001){
    float h=max(.0,P.y+.115);
    float depth=max(-.115-P.y,0.);
    float k=exp(-1.09*h);
    vec2 pr=P.xz*.77+P.y*vec2(.34,.56)+P.y*n.zx*.52;
    float caust=surge(pr)-.76;
    if(depth>.0){
      // Direction of light inside the basin obeys Snell's law. Test the sun
      // at the point of entry, so the shadow of a mullion kinks at the surface.
      vec3 L=-refract(-toSun,vec3(0.,1.,0.),.7502);
      vec3 entry=P+L*(depth/L.y);
      float lightAtEntry=min(sunAt(entry,vec3(0.,1.,0.)),castShade(P));
      float beam=concentrated(entry.xz);
      float bounce=concentrated(P.xz);
      float rho=.92*max(.0,dot(normal,L))*toSun.y/max(.05,L.y);
      light=sunColor*rho*lightAtEntry*absorb(P)*(.92+.08*caust)*(.265+.735*beam);
      l*=1.+wet*(vec3(.12,.157,.17)*caust+vec3(.105,.158,.19)*(bounce-1.));
      l+=vec3(.0022,.027,.035)*wet*(.8+.113*caust+.087*bounce)*(1.-flooded);
    }else{
      vec2 source=P.xz+n.xz*(h*.73+.19)+vec2(.33,.51)*h;
      float bounce=concentrated(source)-1.;
      float gain=(.285*max(.085,1.-abs(n.y))+.044)*k;
      l*=max(vec3(.15),1.+(caust*.88+.49*bounce)*gain*vec3(.61,.86,1.)*wet);
      l+=vec3(.0014,.023,.027)*wet*k*max(.0,.7+caust*.48+.28*bounce)*(1.-flooded);
    }
  }
  // The western windows have a clear view of the water in the day hall.
  bool arcade=abs(P.x-3.89)<.004&&n.x<-.99&&P.z> -9.01;
  bool endwall=abs(P.z+9.)<.004&&n.z>.99&&P.x<3.90;
  if(bounceReady>.5&&(arcade||endwall)&&P.y>.0&&P.y<6.48){
     vec2 coord=vec2((P.x-3.89+P.z+9.+9.5)/26.,P.y/6.5);
     float bounce=.795*textureLod(tReflected,coord,.78).r+.205*textureLod(tReflected,coord,2.19).r;
     light+=min(.38,bounce)*sunColor*vec3(.33,.39,.45)*(1.-smoothstep(5.2,6.46,P.y));
  }
  vec3 color=a*(l+light+torch(P,normal)+.0026);
  color*=1.+.67*dripGlint;
  color+=max(.0,dripGlint)*vec3(.15,.205,.217);
  if(tiling&&abs(n.x)>.99&&P.y>.1&&P.y<2.16){
    float dst=12.;
    if(abs(P.x-3.89)<.012)dst=length(P.zy-vec2(6.664,1.417));
    if(abs(P.x-3.30)<.012)dst=length(P.zy-vec2(-21.379,1.269));
    if(abs(P.x+10.)<.012)dst=min(length(P.zy-vec2(-5.066,1.298))/.9,length(P.zy-vec2(-36.83,1.136)));
    if(abs(P.x-10.)<.012)dst=length(P.zy-vec2(14.183,1.331))/.92;
    color*=1.-.41*exp(-sq((dst-.31)/.099))-.13*exp(-sq((dst-.308)/.211));
  }
  if(mat>4.5&&mat<5.5)color*=vec3(.94,.959,.98);
  if(mat>3.5&&mat<4.5)color*=mix(.92,1.04,smoothstep(.05,.68,l.g));
  if(tiling||gloss>.0){
    vec3 r=reflect(-view,normal);
    float fres=.035+.76*pow(1.-sat(dot(normal,view)),5.);
    float shine=pow(max(.00001,dot(r,toSun)),mix(142.,615.,sat(1.-rough*4.)))*sun;
    color+=sunColor*shine*gloss*(fres+.033)*4.2;
    float window=rectangularHighlight(P,r,rough);
    if(P.x>3.68&&P.y<4.37)window*=.18;
    float contact=smoothstep(.021,.37,l.g);
    color+=vec3(1.8,2.5,2.85)*window*gloss*fres*(.065+.83*contact)*wet*(1.-moist*.7);
    color+=.048*edge*D65*gloss*(l.g+sun*.3);
    if(mirror<.5 && P.y>.0 && P.z>-9. && P.z<12. && P.x<10.05 && abs(n.y)<.95 && gloss>.01){
      vec3 env=glazing(P,r,rough);
      float amount=clamp(fres*gloss*(.18+.27*contact),0.,.173);
      color+=min(env,vec3(3.24))*amount*mix(.59,1.,wet);
    }
    if(props.w<-.5 && n.y>.9 && P.y>-.115){
      // The water mirror is below the staircase. Using it on an elevated
      // tile would project a ceiling panel onto the wrong tread.
      float blur=.118+.73*rough+.36*min(footprint,.24);
      vec3 image=stairGlint(P,r,P.x>5.66,blur);
      color+=image*(.072+.42*moist)*gloss*(.35+.73*fres)*contact;
    }else if(moist>.015&&mirror<.5&&wet>.01){
      vec4 mv=mirrorVP*vec4(P.x,-.23-P.y,P.z,1.);
      vec2 m=mv.xy/mv.w*.5+.5;
      float f=smoothstep(0.,.038,min(min(m.x,m.y),min(1.-m.x,1.-m.y)));
      vec2 offset=normal.xz*(.128-.035*moist)+vec2(grain.g-.5,s.g-.5)*.0034;
      vec3 reflected=texture2D(tMirror,m+offset).rgb;
      if(quality>1.5){
        vec2 split=vec2(.026,.048)*rough;
        reflected=.5*reflected+.25*(texture2D(tMirror,m+offset+split).rgb+texture2D(tMirror,m+offset-split).rgb);
      }
      color=mix(color,reflected,min(.71,moist*max(.122,fres*1.42)*f*wet));
    }
  }
  if(n.y>.95)color*=footOcclusion(P)*(P.y<.02?occlusion(P):1.);
  gl_FragColor=vec4(haze(max(color,vec3(0.)),P),1.);
}
`
