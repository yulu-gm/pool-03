import { reserveLight } from './backupLight'
import { roofPitch } from './courtLayout'
import { roomRays } from './roomProjection'
import { finishes, paperAndPanels, runner } from './marquetry'
import { stalls, bayCentre, bayWidth } from './fixtures'
import { hotelWindows } from './hotelWindows'
import { courtWeather, wellPaving, steelWalk } from './courtFinish'
import { hotelLight } from './hotelLight'
import { behindGlass } from './pane'
import { diffusers } from './diffusers'
import { wearFunctions, vinylWear, stairWear, riserWear, cartWear } from './traffic'
import { machineFloor, returnTraffic, sweatingSill, moonRim } from './operation'
import { concreteFinish } from './concrete'
import { lightCommon } from './surfaces'
import { waterTransfer } from './tracks'

import { beyond, saltLight } from './coast'
export const wingLight =
  reserveLight +
  saltLight +
  roomRays +
  hotelWindows +
  hotelLight +
  finishes +
  /* glsl */ `
uniform sampler2D tInn;
// Visible only in the two gallery spaces. Keep the reflection atlas intact
// so a live material/clay toggle never changes a later tinted reflection.
uniform float clay;
vec3 plaster(vec3 lux){
  return vec3(.42*dot(lux,vec3(.252,.67,.078))+.0013);
}
vec3 hotelLux(vec2 pixel){
  vec2 st=pixel/vec2(textureSize(tInn,0));
  return (exp2(textureLod(tInn,st,0.).rgb*9.)-1.)/32.;
}
uniform float emergency, blackout;
uniform vec4 warden;
uniform float corridor;
uniform float candle;
// Project the same incident direction used in the pool through the roof
// and its steel bars. This light reaches the far wall, not the floor below
// the concrete lip. A broad penumbra comes from the ribbed glass.
vec3 lightThroughOpenings(vec3 p,vec3 normal){
 if(p.y>8.152&&p.y<11.29&&p.x>32.82&&p.x<40.452&&p.z>12.12&&p.z<26.284){
    float dist=(11.35-p.y)/max(.1,toSun.y);
    vec2 q=p.xz+dist*toSun.xz-vec2(32.84,16.2);
    vec2 frame=min(q,vec2(5.31,10.08)-q);
    float soft=.044+.015*dist;
    float portal=smoothstep(-soft,soft,min(frame.x,frame.y));
    // Where the wall continues into the break room, the finite jamb
    // casts its own diagonal shadow across the uninterrupted plaster.
    vec2 crossZ=p.z+(vec2(38.15,38.56)-p.x)*toSun.z/toSun.x;
    float cut=smoothstep(16.0,16.2,crossZ.x)*(1.-smoothstep(16.2,16.4,crossZ.y));
    portal*=1.-cut*smoothstep(38.15,38.51,p.x);
    vec2 pitch=vec2(1.3275,1.44);
    vec2 bars=abs(fract(q/pitch+.5)-.5)*pitch;
    float lintel=1.-smoothstep(soft,soft*1.8,bars.y);
    float bar=1.-smoothstep(.0,soft*1.28,bars.x);
    float grid=max(lintel*.684,bar*.542);
    float pane=.68+.178*noise2(q*.555)+.183*hash21(floor(q/pitch));
    vec2 b=abs(bars-pitch*.5);
    pane*=.849+.151*smoothstep(.0,soft,min(b.x,b.y));
    float rail=abs(p.y+(38.11-p.x)*toSun.y/toSun.x-10.035);
    float brace=.616+.384*smoothstep(.0,.136,rail);
    return max(.0,dot(normal,toSun))*vec3(.619,.661,.685)*portal*(1.-grid)*pane*brace;
 }
 if(court(p))return wellSky(p,normal);
 if(inPassage(p))return passageLight(p,normal);
 return vec3(.0);
}
float failingTube(vec3 p){
 float dist=length(p.xz-vec2(47.32,-8.96));
 float t=fract(.164*time);
 float flick=1.-.79*step(.905,t)*smoothstep(.0,.24,sin(68.*time));
 float buzz=mix(flick,1.,smoothstep(1.1,5.,dist));
 if(p.x>56.78&&p.z>5.12){
   float slope=.76+.19*sin(2.74*time-p.z*.67);
   float chase=mix(1.,.027,smoothstep(0.,2.7,(abs(corridor)-p.z)*sign(corridor)));
   buzz*=slope*mix(1.,chase,emergency);
 }
 if(p.x>36.55&&p.z< -30.265&&p.z>= -37.16){
   float bars=smoothstep(0.,.94,blackout);
   float glow=.011+.0091*(1.-smoothstep(.12,1.211,p.y));
   if(p.y>2.31)glow=.000047;
   buzz*=mix(1.,glow,bars);
 }
 if(p.x<9.6&&p.z>26.32)buzz*=mix(.24,1.,candle);
 return buzz;
}
vec3 airOf(vec3 color,vec3 p){
 if(elevationReady<-.5)return color;
 float d=distance(p,cameraPosition);
 vec3 dust=p.x>36.45&&p.z< -30.1?(p.z< -37.?vec3(.078,.061,.032):vec3(.009,.017,.014)):p.z< -30.?vec3(.027,.041,.049):p.z>26.16&&p.x<50.?vec3(.127,.088,.055):p.x>56.8&&p.z>5.16?vec3(.247,.014,.009):vec3(.072,.094,.104);
 float k=1.-exp(-d*d*(p.z< -30.?(p.x>21.&&p.x<36.4?.00053:.00123):p.z>5.&&p.z<26.&&p.x>32.?.00119:.000562));
 // Integrate the fraction of the sightline in each air volume. Faces
 // on opposite sides of a threshold share a single extinction curve.
 if(p.z>26.16&&cameraPosition.z>26.16){
    float front=min(p.x,cameraPosition.x);
    float len=max(.002,abs(p.x-cameraPosition.x));
    float amber=sat((50.10-front)/len);
    float alarm=1.-sat((56.8-front)/len);
    dust=mix(vec3(.051,.065,.068),vec3(.099,.074,.049),amber);
    dust+=alarm*vec3(.196,-.051,-.059);
    k=1.-exp(-d*d*mix(.000562,.000367,amber));
 }
 if(court(p))dust=vec3(.072,.098,.126);
 if(inPassage(p)||court(p)){
    k*=court(p)?.37:.456;
    if(!court(p))dust=vec3(.118,.104,.094);
 }
 return mix(color,dust,k*.71);
}
`

// Compile each lane's *actual* stop positions into a few interval tests.
// The end of one aisle may be clear while the other bank is full.
const stallLimits = stalls
  .map(([back, stop, places], i) => {
    const tests = places
      .map((j) => 'abs(pos.x-' + bayCentre(j).toFixed(3) + ')')
      .reduce((a, b) => 'min(' + a + ',' + b + ')')
    const z = back + Math.sign(stop - back) * 2.297
    return (
      (i ? 'else ' : '') +
      'if(abs(pos.y-(' +
      z.toFixed(4) +
      '))<2.35){side=' +
      tests +
      ';run=abs(pos.y-(' +
      z.toFixed(4) +
      '));}'
    )
  })
  .join('\n')
export const nightFrag =
  lightCommon +
  waterTransfer +
  wingLight +
  diffusers +
  /* glsl */ `
uniform sampler2D tLight,tCeramic,tDamage,tSheen,tPaint,tPile,tMirror;
uniform mat4 mirrorVP;
uniform float floorMirror, mirrorHeight;
uniform float flicker;
centroid varying vec3 P,N,col;
centroid varying vec2 uvM,uvL;
centroid varying vec4 props;
float seam(float p,float hw,float aa){
 float d=abs(fract(p+.5)-.5);
 return (1.-smoothstep(hw-aa*.5,hw+.5*aa+.00003,d))*min(1.,2.*hw/max(.0001,aa));
}
float edge(float d,float aa){
 return 1.-smoothstep(-aa,aa+.00001,d);
}
${beyond}
${behindGlass}
${concreteFinish}
${wearFunctions}
vec3 reflection(vec3 base,vec2 micro,float amount,float rough,float fresnel){
 if(mirror>.5||amount<.002||floorMirror<.002)return base;
 if(abs(P.y-mirrorHeight)>.085)return base;
 vec4 a=mirrorVP*vec4(P.x,2.*mirrorHeight-P.y,P.z,1.);
 vec2 pt=a.xy/a.w*.5+.5;
 vec2 f=min(pt,1.-pt);
 float fade=smoothstep(.0,.056,min(f.x,f.y));
 vec2 coord=pt+micro*mix(.0011,.019,rough);
 bool gallery=abs(props.x-23.)<.22&&P.z>5.1;
 if(mirrorHeight>1.||abs(props.x-28.)<.21||(gallery&&rough>.724)){
    // The worn finish is dry. Integrate a broad lobe in screen space at
    // all render scales. Roll off the *radiance* of bare fluorescent tubes
    // before mixing them into a dark tile, preserving the colour of the lamp.
    float footprint=.043+.098*rough;
    float lod=log2(max(1.,float(textureSize(tMirror,0).y)*footprint*.56));
    vec2 tap=vec2(.22,.34)*footprint;
    vec3 wax=.4*textureLod(tMirror,coord,lod).rgb;
    wax+=.15*(textureLod(tMirror,coord+tap,lod).rgb+textureLod(tMirror,coord-tap,lod).rgb+
             textureLod(tMirror,coord+vec2(-tap.x,tap.y),lod).rgb+textureLod(tMirror,coord+vec2(tap.x,-tap.y),lod).rgb);
    vec3 lum=vec3(.263,.656,.081);
    float shoulder=.109+.62*sqrt(max(.0,dot(base,lum)));
    wax/=1.+dot(wax,lum)/shoulder;
    return mix(base,wax,amount*(.051+.248*fresnel)*fade*floorMirror);
 }
 // A continuous optical footprint. Several widely spaced samples made
 // a single strip light look like a row of disconnected duplicate lights.
 float lod=.533+3.049*rough+.534*(1.-smoothstep(.06,.871,fresnel));
 if(abs(props.x-32.)<.25)lod=2.246+2.04*rough;
 bool bay=abs(props.x-23.)<.22;
 if(bay)lod=max(lod,log2(float(textureSize(tMirror,0).y)*(.0054+.017*rough)));
 bool ground=abs(props.x-46.)<.21;
 if(ground)lod=max(lod,log2(max(1.,float(textureSize(tMirror,0).y)*(.0037+.045*rough*rough))));
 vec3 incoming=textureLod(tMirror,coord,lod).rgb;
 if(ground)incoming/=1.+dot(incoming,vec3(.263,.656,.081))*(.148+1.642*smoothstep(.448,.871,rough));
 if(gallery)incoming/=1.+dot(incoming,vec3(.263,.656,.081))*1.84;
 if(bay)incoming/=1.+dot(incoming,vec3(.263,.656,.081))*(1.07+rough*2.13);
 float fres=.044+.771*fresnel;
 return mix(base,min(incoming,vec3(2.056)/(1.+rough*4.31)),amount*fres*fade*floorMirror);
}
void main(){
 if(mirror>.5 && P.y<-.116)discard;
 vec3 n=normalize(N),view=elevationReady<-.5?vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z):normalize(cameraPosition-P);
 float m=props.x;
 vec2 face=clamp(props.yz,0.,1.);
 vec2 q=uvM;
 vec2 dd=fwidth(q);
 if(m>42.5&&m<44.5&&abs(n.y)<.5)q.y=mod(P.y+.012,4.08);
 float px=max(dd.x,dd.y);
 float up=n.y;
 float pulse=failingTube(P)*(.993+.007*flicker);
 if(clay>.5 && elevationReady>-.5){
    if(uvL.x<.0){
       gl_FragColor=vec4(plaster(hotelLux(abs(uvL))*pulse+torch(P,n)),1.);return;
    }
    if(abs(m-45.)<.2&&P.z>29.2){
       gl_FragColor=vec4(vec3(4.),1.);return;
    }
    if(abs(m-37.)<.2&&P.y<26.68&&P.x>9.95&&P.x<20.96&&P.z>29.71&&P.z<40.94){
       gl_FragColor=vec4(vec3(.061+.232*col.g),1.);return;
    }
 }
 if(abs(m-45.)<.2){
   bool staff=P.y>9.25&&P.y<11.19&&abs(P.z-12.142)<.012;
   bool atrium=P.z>29.2;
   if(!staff&&!atrium)
      gl_FragColor=vec4(castGlass(face,vec2(8.,14.),col*.655,view.xz,1.),1.);
   else if(staff)
      gl_FragColor=vec4(castGlass(face,vec2(9.,6.),col*.347,view.xy,0.),1.);
   else {
     // The underside of rough wired glass. Putty and the weathered
     // margin attenuate the sky most where it meets the bearing bars.
     vec2 cell=(P.xz-vec2(15.45,35.32))/vec2(${roofPitch.join(',')});
     float batch=hash21(floor(cell)+.5193);
     vec2 ends=abs(fract(cell+.5)-.5);
     float aa=clamp(length(fwidth(cell))*.48,.0014,.076);
     vec3 grit=texture2D(tField,cell*1.369+.112*batch).rgb;
     float film=texture2D(tField,cell*.489+batch).g;
     float flange=min(ends.x,ends.y);
     float putty=1.-smoothstep(.029-aa,.038+aa,flange+.012*(grit.r-.5));
     float seal=1.-smoothstep(.041-aa,.05+aa,flange);
     float dirt=exp(-flange*8.661)*(.429+.82*grit.g);
     float scum=smoothstep(.559,.873,.365*grit.r+.521*film+.47*dirt);
     float grid=lampGrid(cell*10.,.009);
     float blaze=dot(normalize(vec3(redirect.x,1.,redirect.y)),-view);
     float bloom=pow(max(.0001,blaze),49.);
     float band=.967+.054*hash21(floor(cell+vec2(.0,14.)));
     float clouds=.693+.313*noise2(cell*.329+1.1*view.xz);
     float level=clouds*(.751+.321*batch+.164*(film-.5)+.215*(grit.b-.5));
     vec3 temperature=mix(vec3(.911,.973,1.),vec3(1.084,1.,.862),bloom*.68+batch*.23);
     vec3 glass=col*level*(.489+.622*bloom)*temperature*band;
     glass+=vec3(1.,.979,.823)*pow(max(.0001,blaze),482.)*2.;
     glass*=1.-.133*grid;
     vec3 glazing=glass*max(.033,1.-.648*dirt-.397*scum-.314*seal);
     glazing=mix(glazing,vec3(.067,.063,.041),putty);
     gl_FragColor=vec4(glazing,1.);
   }
   return;
 }
 if(abs(m-9.)<.2 && (P.z>26.&&P.x<9.8||P.z< -37.17&&P.x>36.5)){
   bool archive=P.z<0.;
   gl_FragColor=vec4(troffer(archive?face.yx:face,q,col,max(.0,dot(view,n)))*pulse,1.);
   return;
 }
 if(abs(m-36.)<.2){gl_FragColor=vec4(midnight(-view),1.);return;}
 if(abs(m-37.)<.2&&P.y<.191&&((P.z< -29.81&&P.z> -29.95&&P.x>37.)||P.x>61.91&&P.x<62.091&&P.z< -12.)){
   // Daylight across the concrete beyond a half-open shutter. Project
   // the grey apron away from the lens, behind the rubber toe of the door.
   float run=P.y/max(.036,view.y);
   vec2 yard=P.xz-run*view.xz;
   float grit=texture2D(tField,yard*.932).g;
   float scour=texture2D(tField,yard*.217).r;
   float spill=.040+.112*smoothstep(.0,.67,run);
   float shade=.554+.446*smoothstep(.0,.116,min(face.x,1.-face.x));
   vec3 outside=col*spill*(.606+.46*grit+.308*scour)*shade;
   gl_FragColor=vec4(airOf(outside,P),1.);return;
 }
 if(abs(m-37.)<.2||abs(m-9.)<.2){
   vec3 colMask=vec3(1.);
   vec2 rim=min(face,1.-face);
   float led=1.;
   if(m<10.){
     vec2 along=fwidth(face);
     float band=max(along.x,along.y);
     float coord=along.x>along.y?face.x:face.y;
     led=.76+.314*cos(coord*12.566);
     led*=1.-.41*seam((along.x>along.y?face.y:face.x)*22.,.026,22.*min(along.x,along.y));
   }else{
     led*=.87+.16*noise2(q*1.2);
     // A diffuse, back-lit shadow belongs to the selected pane, not the screen.
     if(warden.z>.001 && abs(P.z-40.833)<.01 && abs(P.x-14.1275)<.852 && abs(P.y-warden.y)<.824){
       vec2 w=P.xy-vec2(14.1275+warden.x,warden.y);
       vec2 fog=texture2D(tField,P.xy*vec2(2.13,.297)).gb;
       vec3 shape=figureAt(w,warden.w);
       colMask=mix(vec3(1.),shape,warden.z)*(.826+.228*fog.g+.21*(fog.r-.609));
     }
     if(up<-.97 && P.y<4. && P.z>26.&&P.x>9.6 && (P.z<29.6||P.z>41.)){
        if(length(face-.5)>.483)discard;
     }
   }
   if(m>36.5&&abs(n.y)<.1&&P.y<26.68&&P.x>9.95&&P.x<20.96&&P.z>29.71&&P.z<40.94){
     vec3 inner=reveal(P,n);
     gl_FragColor=vec4(airOf(sash(inner,view,n,col)*colMask,P),1.);
     return;
   }
   float bevel=.52+.48*smoothstep(.0,.072,min(rim.x,rim.y));
   gl_FragColor=vec4(colMask*col*pulse*led*bevel,1.);return;
 }
 vec3 lamp=(exp2(texture2D(tLight,uvL).rgb*8.)-1.)/30.;
 vec3 a=col;
 vec3 dust=texture2D(tField,q*.138+n.xz*.17).rgb;
 vec3 medium=texture2D(tField,q*.472+.16).rgb,grain=texture2D(tField,q*2.14+vec2(.42,.128)).rgb;
 bool guest=uvL.x<.0;
 vec3 scan=guest?vec3(.639)+.26*(texture2D(tField,q*.351+n.xz*.45).rgb-.5):texture2D(tPaint,q*.378+n.xz*.26).rgb;
 float rot=clamp((.639-scan.g)*3.29,-.279,.851);
 float pit=guest?.18*(grain.x-.517):texture2D(tPaint,q*.928).g-.636;
 vec3 chipped=guest?medium:texture2D(tCeramic,q*.468).rgb;
 vec2 scratch=guest?.372*(grain.br-.5):texture2D(tDamage,q*.536).rg-.5;
 float polish=guest?.34*medium.r+.66*dust.g:texture2D(tSheen,q*.378).r;
 float dirt=smoothstep(.485,.782,medium.r*.43+dust.g*.47+rot*.34+.127*grain.b);
 float foot=1.-smoothstep(.0,.31,abs(P.y));
 float damage=.76+.227*medium.g+.231*grain.b+.112*dust.r;
 float dark=.0,gloss=.0,rough=.0;
 float fresnel=pow(1.-sat(dot(view,n)),4.);
 vec3 spec=vec3(.0);
 vec2 smear=(grain.rg-.5)*.46+(medium.rg-.5)*.89+scratch*.95;
 bool wall=abs(up)<.1;
 if(m>51.5){
    // Distemper above oil paint, with salt blooms, trowel marks and
    // heel scuffs at the cove. Heights stay local to the slab they sit on.
    bool high=P.y>8.15;
    bool shaft=P.x>32.82&&P.x<38.15&&P.z>16.197&&P.z<26.279;
    float h=P.y-((high&&!shaft)?8.16:4.08);
    // The outer stringer sits above a vertical wall, not below its own steps.
    if(shaft&&P.x<33.)h-=4.08*clamp((P.z-16.2)/10.08,.0,1.);
    float heel=exp(-4.1*max(.0,h));
    if(m<52.5){
       vec2 coatUV=q+vec2(.41,-.237)*dot(P.xz,n.xz);
       vec2 lines=coatUV*vec2(.629,.087);
       float drip=varied(tField,lines+.019*dust.rg).x;
       float pitWall=varied(tPaint,mat2(.542,.238,-.238,.542)*coatUV).g-.636;
       float flake=clamp((.003-pitWall)*3.29,-.279,.851);
       float bloom=smoothstep(.599,.884,drip*.58+medium.g*.36+flake*.389+grain.g*.122);
       float split=h+(.006+.045*bloom)*(grain.b-.36)+.002*pit;
       vec3 lower=high&&!shaft?vec3(.247,.167,.092):vec3(.104,.228,.203);
       if(P.z<2.)lower=vec3(.114,.167,.186);
       float mask=edge(split-1.196,dd.y)*(.983-.622*bloom);
       a=mix(a,lower,mask);
       a*=1.-.57*edge(abs(split-1.223)-.014,dd.y)-.687*edge(split-.122,dd.y);
       float joint=seam(q.x/3.625,.00084,dd.x/3.625);
       a*=.824+.334*grain.r+.153*medium.g+pitWall*1.854-.41*flake-.38*joint;
       a*=1.-.34*heel-.15*dirt-bloom*vec3(.163,.24,.289);
       // Abraded gloss where a hand truck has caught the skirting.
       vec2 offset=sampleOrigin(vec2(floor(q.x/2.76),dot(P.xz,n.xz)));
       float slide=(fract(q.x/2.76)-.261-.482*offset.y)*2.76;
       float height=h-.153-.326*offset.x+.046*(offset.y-.5)*slide+.004*(grain.x-.5);
       float hit=max(abs(height)-.007-.016*offset.y,abs(slide)-.13-.333*offset.y);
       float bruise=edge(hit+.017*(grain.g-.5)+.033*flake,px);
       bruise+=.4*edge(abs(height-.034)-.003,px)*edge(abs(slide+.074)-.138,px);
       float scratchMask=mask*step(.46,offset.x)*sat(.328+.563*grain.g-.26*drip);
       a*=1.-.73*bruise*scratchMask*smoothstep(.16,.64,.56*grain.x+.44*medium.x)-.178*exp(-54.*abs(h-.124))*mask;
       ${cartWear}
       a+=.036*mask*pow(max(.0,1.-abs(dot(n,view))),4.)*(.32+polish);
    }else if(m<53.5){
       bool stepFace=shaft&&P.x<35.53;
       vec2 pitch=stepFace?vec2(.708,.42):vec2(.4572);
       vec2 grid=(q+vec2(.191,-16.2))/pitch;
       vec2 fw=dd/pitch;
       float joint=max(seam(grid.x,.0036,fw.x),seam(grid.y,.0036,fw.y));
       float batchTone=hash21(floor(grid));
       vec2 lay=mod(floor(grid),2.);
       vec2 streak=mod(lay.x+lay.y,2.)<.5?q:q.yx;
       float curl=texture2D(tField,streak*vec2(.242,4.71)+.53*medium.rb).x;
       float speck=texture2D(tCeramic,streak*4.36).r;
       float polishMask=smoothstep(.26,.732,.262*medium.r+.362*grain.g+.348*polish+.17*dust.b);
       vec3 lino=high?vec3(.417,.373,.296):vec3(.307,.317,.272);
       if(P.x>40.45&&P.z>16.)lino=vec3(.256,.213,.127);
       a=lino*(.506+.154*batchTone+.19*speck+.321*curl+.239*grain.b+.143*medium.g-.36*joint-.209*dirt-.35*rot);
       a*=1.-.249*step(.942,batchTone);
       if(stepFace){
          float lip=mod(P.z-16.2,.42);
          ${stairWear}
       }
       if(!stepFace){
         vec2 ends=abs(fract(grid+.5)-.5)*pitch;
         // Grit settles in the unbuffed border. A damaged corner exposes
         // dark adhesive under the tile, with a short chalky broken edge.
         vec2 cutSide=sampleOrigin(floor(grid)*.893+vec2(5.17,-9.48));
         vec2 edgeDist=mix(fract(grid),1.-fract(grid),step(vec2(.5),cutSide))*pitch;
         float corner=dot(edgeDist,vec2(.58+cutSide.x,1.26-cutSide.x*.71))+
                      .009*(grain.r-.5)+.007*(medium.g-.5);
         float flaw=hash21(floor(grid)+vec2(1.12,7.33));
         float chip=(.009+.016*dust.r)*step(.949,flaw);
         float nick=edge(corner-chip,px)*step(.001,chip)*sat(.022/max(px,.001));
         float border=exp(-113.*min(ends.x,ends.y));
         a*=1.-.164*border*(.24+.71*grain.x+.27*rot)-.527*nick;
         a+=.027*edge(abs(corner-chip)-.003,px)*step(.001,chip)*sat(.009/max(px,.001));
         float haze=.63*polishMask+.37*smoothstep(.24,.73,curl*.43+dust.x*.57);
         ${vinylWear}
         gloss=(.128+.227*haze)*(1.-.811*joint-.476*dirt);
         rough=.886-.179*haze;
         smear*=.49;
       }
    }else if(m<54.5){
       vec2 grid=q/vec2(2.11,2.402);
       float joint=max(seam(grid.x,.0016,dd.x/2.11),seam(grid.y,.0021,dd.y/2.402));
       float tyre=texture2D(tField,q*vec2(1.26,.121)).r;
       float grooved=seam(q.y*10.,.13,dd.y*10.)*step(up,.99);
       float scar=edge(abs(abs(P.x-55.985)-.783)-.164,dd.x);
       a*=.628+chipped.g*.39+grain.x*.382+pit*1.03-.21*grooved-.52*joint-.27*dirt;
       a*=1.-.68*tyre*scar;
       float stripe=edge(abs(abs(P.x-55.985)-1.018)-.054,dd.x);
       if(up>.99)stripe=max(stripe,edge(abs(P.z+6.991)-.045,dd.y));
       float loss=smoothstep(.577,.858,.47*tyre+medium.g*.36+rot*.412+grain.g*.186);
       a=mix(a,vec3(.59,.413,.105)*damage,stripe*sat(.919-.72*dirt-.375*loss));
       gloss=up>.99?.101:.0;rough=.42;
    }else{
       ${steelWalk}
    }
 }else if(m>46.5){
   if(m<47.5){
     a*=.45+.81*medium.g+.47*grain.r+.21*dust.r-.48*rot;
     a*=1.-.26*seam(q.x/1.206,.003,dd.x/1.206);
     if(wall){
       a*=1.-.39*edge(P.y-.224,dd.y)-.265*edge(abs(P.y-1.43)-.094,dd.y);
       a*=1.-.407*dirt;
     }else if(up>.9){
       gloss=.613*polish;rough=.434;
     }
   }else if(m<48.5){
     vec3 carpet=texture2D(tPile,q*.771).rgb;
     float crosshatch=seam((q.x+q.y)*2.3,.021,px*2.4)*seam((q.x-q.y)*2.3,.169,px*2.4);
     float border=abs(max(abs(P.x-47.16)-1.413,-51.351-P.z));
     float stripe=edge(abs(border-.086)-.021,px);
     a*=.547+.77*carpet.g+.367*grain.r+.16*medium.y+.181*crosshatch-.24*rot;
     a=mix(a,vec3(.31,.216,.083),stripe*.91);
     a*=1.-.347*edge(border-.053,px)-.304*dirt;
     ${returnTraffic}
   }else if(m<49.5){
     a*=.744+.179*grain.r+.27*medium.g+.04*hash21(floor(q*1.6))-.31*rot+pit;
     a*=1.-.19*seam(q.x/.74,.002,dd.x/.74)-.311*foot-.164*dirt;
     if(P.y<.152||P.y>3.484)a=vec3(.081,.043,.021);
     if(P.z< -55.91&&P.x>44.48&&P.x<49.843){
        a*=.71+.27*seam(q.x*9.6,.041,dd.x*9.6);
     }
   }else{
     float grain=texture2D(tField,q*vec2(1.62,.096)).g;
     a*=.43+grain*.58+.14*medium.x;
     if(P.z< -39.94&&P.z> -50.969&&abs(n.x)>.9){
        float shelf=fract((P.y-.164)/.322);
        a*=.41+.485*sin(shelf*3.1416);
        a*=1.-.61*exp(-abs(shelf-.87)*6.);
     }
   }
 }else if(m>41.5&&m<47.){
   if(m>42.5&&m<44.5){
     float y=mod(P.y+.01,4.08);
     bool halfFloor=P.z>37.66;
     float approach=sat((P.z-32.58)/5.28);
     float height=2.04*(P.x<43.11?approach:2.-approach);
     if(P.x>42.45&&P.x<43.771&&P.z>37.37&&P.z<38.175)height=2.04;
     float rel=mod(y-height+.08,4.08);
     if(wall&&m<43.5){
        a=vec3(.397,.417,.374);
        float low=edge(rel-1.22,px);
        vec3 green=vec3(.106,.242,.243);
        a=mix(a,green,low);
        a*=1.-.578*edge(abs(rel-1.22)-.027,px);
        a*=1.-.56*edge(rel-.187,px);
        float hard=seam(q.x*.367,.0013,dd.x*.367);
        a*=1.-.331*hard;
        a*=.92+grain.g*.19+pit*2.23-.47*rot;
        a*=1.-vec3(.23,.337,.387)*dirt;
        a*=1.-.189*texture2D(tField,q*vec2(1.18,.039)).g;
     }else{
        a*=.65+.302*grain.g+.349*chipped.x+pit*.689-.24*rot;
        if(up>.9&&P.z>32.573&&P.z<37.862){
          float tread=mod((P.x<43.106?1.:-1.)*(P.z-32.58),.44);
          float mark=edge(tread-.056,dd.y);
          float paint=mark*(.986-.62*dirt-.48*rot);
          a=mix(a,vec3(.687,.503,.149),paint);
          a*=1.-.51*edge(abs(tread-.063)-.006,dd.y);
        }
        if(wall){
          a*=.512;
          ${riserWear}
        }
     }
   }else if(m<42.5){
     ${courtWeather}
     ${sweatingSill}
   }else{
     ${wellPaving}
   }
 }else if(wall&&m>=21.5&&m<24.5){
   a=garageWall(col,q,dd,n,m>23.5);
 }else if(m>=21.5&&m<26.5){
   // Cast concrete form joints, plugged ties, diagonal stalls and abraded paint.
   vec2 form=q/vec2(2.4,1.22);
   vec2 fw=dd/vec2(2.4,1.22);
   float line=max(seam(form.x,.0019,fw.x),seam(form.y,.003,fw.y));
   float board=hash21(floor(form));
   float plug=length((fract(form*2.+.5)-.5)*vec2(1.2,.61));
   float band=seam(q.x*9.,.036,dd.x*9.);
   bool garageFloor=abs(m-23.)<.2&&up>.99;
   // The parking deck is trowelled in place. Board impressions only
   // survive on the soffit and retaining walls, never on the wearing face.
   if(garageFloor)a*=.76+.136*dust.r+.222*medium.g+.145*grain.y;
   else a*=.73+.126*board+medium.g*.257+grain.y*.136-.29*line-.066*band;
   a*=1.+pit*1.91-.43*rot-.247*dirt;
   if(wall){
     float runoff=texture2D(tField,q*vec2(1.14,.054)).r;
     float streak=smoothstep(.614,.964,.68*runoff+.64*dust.x+.24*rot);
     a*=1.-streak*vec3(.276,.314,.379)-.23*foot;
     a*=1.-.51*edge(plug-.016,px)*sat(.021/max(px,.001));
     if(m<25.5){
       vec2 block=q/vec2(.452,.214);
       block.x+=.5*floor(block.y);
       float brick=max(seam(block.x,.008,dd.x/.452),seam(block.y,.018,dd.y/.214));
       a*=.842+.246*hash21(floor(block))-.51*brick;
       a=mix(a,a*vec3(.274,.593,.514),smoothstep(.01,.03,1.285-P.y)*(.91-.36*dirt));
       a*=1.-.59*exp(-abs(P.y-1.391)*58.);
       // Penetrations through the east block wall are only 134 mm from
       // the jamb. Old leaks follow gravity and collect in the bed joints.
       if(abs(P.x-56.58)<.012&&P.z>9.12&&P.z<21.06){
         float bore=P.z<15.?9.334:20.866;
         float toe=P.z-bore+.011*(grain.x-.5)+.022*(medium.r-.5);
         float run=min(abs(toe-.032),.018+abs(toe+.067));
         float waterCourse=texture2D(tField,vec2(P.z*2.372,P.y*.128)).r;
         float stain=smoothstep(.08,.921,P.y+.414*medium.x)*(1.-smoothstep(1.15,1.272,P.y));
         float leak=exp(-17.7*run)*stain*(.49+.731*waterCourse+.52*brick+.198*grain.r);
         float fine=exp(-143.*abs(toe-.037))*stain*(.84+.31*grain.r);
         a=mix(a,vec3(.161,.054,.017),sat(.717*leak+.431*fine));
         a*=1.-.34*exp(-21.*abs(length(vec2(toe,P.y-1.255))-.176));
       }
     }
   }
   if(garageFloor){
     vec2 pos=P.xz;
     float side=100.,run=100.;
     ${stallLimits}
     float stall=${(bayWidth * 0.5).toFixed(4)};
     float div=edge(abs(side-stall)-.046,dd.x)*edge(run-2.293,dd.y);
     float head=edge(abs(run-2.263)-.048,dd.y)*edge(side-stall,dd.x);
     float mark=max(div,head);
     float wear=smoothstep(.26,.79,grain.r*.56+medium.g*.27+.56*rot+.16*dirt);
     // Two wheel paths in the drive aisle. Turn-in scuffs are arcs rather
     // than a periodic sine wave stamped everywhere, even through walls.
     float lane=abs(mod(pos.y+26.7,14.16)-7.08);
     float tread=abs(lane+.194*sin(.387*pos.x)-.772);
     float bend=abs(length(pos-vec2(42.51,-15.48))-4.714);
     float turn=abs(bend-.789);
     float arc=(1.-smoothstep(39.17,42.51,pos.x))*smoothstep(-21.67,-19.74,pos.y)*(1.-smoothstep(-15.22,-13.24,pos.y));
     float tyre=texture2D(tField,pos*vec2(.127,.912)).r;
     float skid=max(.64*(1.-smoothstep(.078,.411,tread)),arc*(1.-smoothstep(.077,.269,turn)));
     skid=max(skid,.59*(1.-smoothstep(.06,.337,abs(side-.758)))*smoothstep(.43,.728,medium.x));
     // The pump gallery shares the slab finish, but has no road traffic.
     float cars=1.-smoothstep(2.18,4.73,pos.y);
     skid*=cars;
     float path=min(tread,mix(1.,turn,arc));
     float rubber=1.-smoothstep(.063,.104+.041*medium.r,path);
     float groove=.63*seam(path/.039,.11,px/.039)+.15*seam(path/.063,.27,px/.063);
     float contact=cars*rubber*(1.-.82*groove)*smoothstep(.383,.69,.75*tyre+.25*dust.r);
     a*=.811+.261*chipped.g+.32*grain.r-.324*skid*smoothstep(.286,.732,tyre)-.247*contact;
     a=mix(a,vec3(.702,.656,.472)*damage,mark*(.89-.81*wear));
     vec2 arrow=pos.yx-vec2(-5.46,46.991);
     float stem=edge(abs(arrow.x+.288)-.744,dd.x)*edge(abs(arrow.y)-.111,dd.y);
     float tip=edge(abs(arrow.x-.667)-.472,dd.x)*edge(abs(arrow.y)+.647*arrow.x-.73,dd.y);
     a=mix(a,vec3(.623,.432,.162)*damage,max(stem,tip)*(.839-.738*wear));
     vec2 cuts=(pos-vec2(36.669,-26.7))/vec2(3.52,3.54);
     float gap=min(abs(fract(cuts.x+.5)-.5)*3.52,abs(fract(cuts.y+.5)-.5)*3.54);
     float spall=edge(gap-.007-.021*rot-.002*grain.x,px);
     a*=.957+.094*hash21(floor(cuts))-.219*spall;
     a*=1.-(.56-.217*mark)*max(seam(cuts.x,.0013,dd.x/3.52),seam(cuts.y,.0013,dd.y/3.54));
     // Low points between the saw cuts hold actual pools of water.
     // A darker, much rougher damp margin survives outside the waterline.
     vec2 crown=1.-2.*abs(fract(cuts)-.5);
     vec3 level=varied(tField,mat2(.062,.024,-.017,.052)*pos+.719);
     vec3 trough=varied(tField,mat2(.147,-.086,.109,.137)*pos+.029*level.rb);
     float depth=.62*(level.r-.5)+.24*(trough.r-.5)+.092*(polish-.5)+.047*(grain.r-.5)
                +.006-.044*skid-.012*contact-.042*crown.x*crown.y;
     float aa=.008+.63*fwidth(depth);
     float damp=smoothstep(-.14,.06,depth);
     float tide=smoothstep(.029-aa,.067+aa,depth);
     float rim=edge(abs(depth-.036)-.005,aa);
     gloss=.087+.209*damp+.632*tide;
     rough=.693-.231*damp-.341*tide;
     a*=1.-.225*damp-.147*tide;
     a+=.006*rim;
     smear*=.96-.842*tide;
     ${machineFloor}
   }
 }
 else if(m<28.5&&m>26.5){
   if(wall){
     a*=damage+pit*2.-rot*.43-.31*dirt;
     float band=1.-smoothstep(1.04,1.053,P.y);
     a*=1.-band*vec3(.45,.73,.73)-.28*foot;
     a*=1.-.57*edge(abs(P.y-1.143)-.019,dd.y);
     a*=1.-.78*edge(P.y-.126,dd.y);
     a*=1.-.33*seam(q.x/1.812,.0015,dd.x/1.812);
   }else{
     vec2 grid=q/.49;
     float joint=max(seam(grid.x,.0041,dd.x/.49),seam(grid.y,.0041,dd.y/.49));
     a*=.593+.12*grain.x+.22*chipped.r+.31*mod(floor(grid.x)+floor(grid.y),2.);
     a*=1.+pit*.63-.28*dirt-.39*joint;
     // Wax survives by the skirting and under the door stops. Shoes
     // abrade a soft lane, turning into each of the two cross corridors.
     float route=P.x>56.8?abs(P.x-58.62+.106*sin(.847*P.z)) : min(abs(P.z-28.),abs(P.z-42.6));
     float lane=1.-smoothstep(.354,1.42,route+.239*medium.g-.161*grain.b);
     float dull=clamp(lane*(.582+.536*chipped.g)+.25*dirt,0.,1.);
     a*=1.-.153*dull;
     gloss=(.578-.414*dull)*(1.-.74*joint-.263*dirt);
     rough=.194+.494*dull+.051*grain.r;
     a*=1.-.47*edge(abs(abs(P.x-58.62)-1.287)-.052,dd.x);
   }
 }else if(abs(m-29.)<.23){
   ${paperAndPanels}
 }else if(abs(m-30.)<.21){
   ${runner}
 }else if(abs(m-32.)<.22){
   // Polished marble, brass inlay, rosette and black/ivory border.
   vec2 t=(P.xz-vec2(26.98,35.32));
   vec2 pos=t/.782;
   float radius=length(t);
   float vein=abs(sin(q.x*1.66+q.y*3.1+4.64*dust.x+medium.x+grain.g*.18));
   float tiles=mod(floor(pos.x)+floor(pos.y),2.);
   a=mix(vec3(.318,.245,.177),vec3(.565,.509,.42),tiles);
   if(max(abs(t.x)/5.642,abs(t.y)/5.69)>.87)a=vec3(.081,.047,.036);
   if(radius<2.687){
     float wheel=atan(t.y,t.x);
     float rays=abs(fract(wheel*1.909859+.5)-.5);
     a=mix(vec3(.389,.296,.199),vec3(.089,.045,.034),step(rays,(1.-radius*.432)*.61));
     if(radius>2.21)a=vec3(.117,.052,.028);
     if(abs(radius-2.39)<.052||abs(radius-2.64)<.024||abs(radius-.615)<.023)a=vec3(.722,.485,.192);
   }
   float grout=max(seam(pos.x,.0028,dd.x/.782),seam(pos.y,.0028,dd.y/.782));
   a*=.813+.16*medium.x+.14*grain.y-.21*edge(vein-.132,.121)-.31*grout-.143*dirt;
   vec2 rel=P.xz-vec2(28.011,32.163);
   float track=abs(abs(length(rel)-2.797)-.229);
   float arc=(1.-smoothstep(.044,.117,track))*(1.-smoothstep(.27,1.418,rel.y))*smoothstep(-1.,1.59,rel.x);
   float worn=smoothstep(.317,.722,.392*dust.g+.324*grain.b+.263*polish+.174*medium.x);
   a*=1.-.31*arc*grain.r-.085*worn-.114*rot;
   gloss=.712-.173*polish-.246*worn;rough=.21+.194*worn+.029*arc;smear*=.435;
 }else if(abs(m-33.)<.22){
   vec2 repeatUV=q/vec2(.51,.48);
   float stripe=seam(repeatUV.x,.206,dd.x/.51);
   float dotty=edge(length(fract(repeatUV*2.)-.5)-.174,px*3.);
   a*=vec3(1.)-vec3(.094,.084,.067)*stripe;
   a*=1.-.186*dotty;
   if(P.y<1.07)a=mix(vec3(.203,.445,.47),vec3(.071,.233,.246),edge(P.y-.163,dd.y));
   if(abs(P.y-1.07)<.052||abs(P.y-3.72)<.213)a=vec3(.619,.129,.108);
   if(abs(P.y-1.206)<.046)a=vec3(.738,.451,.123);
   float chairMarks=smoothstep(.43,.773,grain.b*.532+medium.x*.173+.46*rot)*exp(-sq((P.y-.711)*7.1));
   float dryWall=seam(q.x/.535,.00191,dd.x/.535);
   a*=damage+pit-rot*.51-.22*dirt-.29*foot-.24*chairMarks-.17*dryWall;
 }else if(abs(m-34.)<.22){
   vec2 grid=(q+.034)/.612;
   float id=hash21(floor(grid));
   float joint=max(seam(grid.x,.0035,dd.x/.612),seam(grid.y,.0035,dd.y/.612));
   float bright=mod(floor(grid.x)+floor(grid.y),2.);
   vec3 tile=id<.277?vec3(.512,.132,.104):id<.52?vec3(.081,.292,.422):id<.72?vec3(.684,.449,.118):vec3(.083,.313,.26);
   a=mix(tile,vec3(.593,.543,.448),bright);
   a*=.872+.288*chipped.x+.187*grain.x-.324*joint-.422*dirt-.23*rot;
   float path=min(abs(P.x-1.685),abs(P.x+2.576));
   float traffic=(1.-smoothstep(.136,1.02,path))*smoothstep(.328,.789,.341*medium.x+.37*polish+.337*grain.r);
   float chips=(1.-smoothstep(.023,.248,min(abs(fract(grid.x)-.5),abs(fract(grid.y)-.5))))*step(.927,id);
   float fade=.112*chipped.g+.261*traffic+.161*dirt+.195*chips;
   a=mix(a,vec3(.416,.347,.218),min(.64,fade));
   a*=1.-.112*traffic-.121*chips;
   gloss=.371-.19*dirt-.132*traffic;rough=.39+traffic*.193;
 }else if(abs(m-35.)<.2||abs(m-2.)<.2||abs(m-1.)<.2){
   // Granite facing above a green mosaic liner. Wet stones share a
   // dark waterline, while salt blooms remain above the splash zone.
   bool liner=abs(m-2.)<.2;
   bool steps=m<1.45,top=up>.88;
   vec2 stride=liner?vec2(.079,.079):top?vec2(.736,.511):vec2(.928,.461);
   if(steps)stride=vec2(.326,.415);
   vec2 cut=(q+.002)/stride;
   if(!liner&&!steps)cut.x+=floor(cut.y)*.5;
   float stone=hash21(floor(cut));
   float gap=liner?.00157:.005;
   vec2 width=dd/stride;
   vec2 distanceEdge=abs(fract(cut+.5)-.5)*stride;
   vec2 side=mix(vec2(-1.),vec2(1.),step(vec2(.5),fract(cut)));
   vec2 bevel=side*(1.-smoothstep(vec2(.001),vec2(.008)+dd*.6,distanceEdge))*(1.-smoothstep(vec2(.006),vec2(.026),dd));
   float joint=max(seam(cut.x,gap/stride.x,width.x),seam(cut.y,gap/stride.y,width.y));
   float rim=exp(-abs(P.y+.079)*2.);
   float vertical=texture2D(tField,q*vec2(.846,.082)).r;
   float weep=smoothstep(.45,.78,.37*medium.r+.45*vertical+.31*dust.r)*smoothstep(.085,.459,.31*grain.b-.13*rot+.164);
   float line=P.y+.094+.013*(.89*grain.b+1.73*medium.g-1.1);
   float brine=(.47+.53*grain.g)*exp(-abs(line-.031-.137*weep)*11.7);
   float damp=1.-smoothstep(-.015,.78,line-.26*weep);
   float frost=smoothstep(.48,.72,.49*chipped.r+.36*grain.b+.27*vertical);
   if(liner){
     a=mix(vec3(.11,.218,.187),vec3(.327,.443,.384),stone);
     float lane=abs(mod(P.x-23.61+1.345,2.69)-1.345);
     float mark=min(lane-.075,abs(abs(P.z+43.32)-8.58)-.054+step(.426,lane));
     if(top)a=mix(a,vec3(.028,.081,.086),1.-smoothstep(-.011,.012+px,mark));
     a*=.923+.27*grain.g-.23*joint-.416*dirt;
   }else{
     a=mix(vec3(.215,.22,.219),vec3(.296,.304,.284),stone);
     if(top)a*=vec3(.661,.683,.684);
     if(up<-.6)a=mix(a,vec3(.414,.387,.353),.711);
     if(abs(P.y-6.84)<.24||abs(P.y-4.49)<.117)a*=.791;
     a*=.778+.294*medium.x+.169*grain.g+.174*grain.b+.16*chipped.g-.31*joint-.243*rot-.14*dirt-.159*weep;
     a*=1.-.366*damp;
     a+=vec3(.242,.214,.167)*(brine+.123*weep+.079*frost);
     if(wall&&P.x>32.53&&P.y<1.17)a*=vec3(.413,.496,.48);
     if(steps)a*=1.-.543*(1.-smoothstep(.025,.034+px,abs(fract(q.y/.415+.5)-.5)*.415));
   }
   ${moonRim}
   if(wall){
     vec3 tangent=abs(n.x)>.69?vec3(.0,.0,1.):vec3(1.,.0,.0);
     n=normalize(n+(.13*bevel.x+.12*scratch.x)*tangent+vec3(.0,.183*bevel.y+scratch.y*.22,.0));
   }else n=normalize(n+vec3(scratch.x+.286*bevel.x,0.,scratch.y+.263*bevel.y)*.392);
   float soft=foot*.143+.856*rim;
   float beam=surge(P.xz+n.zx*P.y*.53-vec2(P.y*.24,0.));
   float mount=wallSconce(P.z);
   float wash=exp(-.23*sq(30.58-P.x)-.19*sq(mount)-.75*abs(P.y+.417));
   float dapple=clamp(beam-.86,-.57,1.4);
   vec3 spill=vec3(.006,.031,.037)*soft*(.41+.59*wash+.39*beam);
   // Mix down the blue sky fill without losing the occlusion in the bake.
   lamp*=vec3(.826,.713,.51);
   lamp+=vec3(.005,.006,.008)+spill;
   lamp+=harborLight(P,n,view,liner?.13:.024);
   lamp+=vec3(.013,.082,.089)*wash*(.23+.78*beam);
   lamp*=1.+(.163+.137*wash)*soft*dapple;
   lamp*=1.-.27*brine;
   if(top&&P.y>-.02&&P.y<.014&&mirror<.5){
     vec4 reflected=mirrorVP*vec4(P.x,-.23,P.z,1.);
     vec2 center=reflected.xy/max(.01,reflected.w)*.5+.5;
     float fade=smoothstep(.0,.077,min(min(center.x,1.-center.x),min(center.y,1.-center.y)));
     float glossMask=smoothstep(.29,.584,medium.r*.527+dust.r*.4+.21*chipped.r-.47*joint);
     vec2 warp=.009*smear+.011*n.xz;
     vec3 gleam=texture2D(tMirror,center+warp).rgb;
     vec3 r=reflect(-view,n);
     float cut=pow(sat(dot(r,moonRay)),262.)*moonShade(P);
     spec+=min(gleam,vec3(.841))*fade*(.009+.43*fresnel)*glossMask+lunarTint*cut*.174*glossMask;
   }
 }else if(abs(m-31.)<.2||abs(m-38.)<.2){
   vec2 grainPos=wall?q.yx:q;
   float cut=texture2D(tField,grainPos*vec2(3.029,.091)).g;
   a*=.436+cut*.831+medium.g*.401-.25*rot;
   a*=1.-.4*seam(q.x/.49,.003,dd.x/.49);
 }else if(abs(m-39.)<.2){
   float brushed=texture2D(tField,q*vec2(.169,15.7)).g;
   a*=.829+.22*brushed+.151*grain.r-.115*rot;
   if(wall){
     a*=1.-.44*seam(q.x/.716,.0037,dd.x/.716);
     a*=1.-.68*edge(P.y-.175,dd.y);
     spec+=vec3(.168,.144,.102)*pow(sat(n.y-view.y+.26),4.);
   }else {gloss=.231;rough=.327;}
 }else if(abs(m-6.)<.2||abs(m-40.)<.2){
   vec2 pitch=m<7.?vec2(1.21,.612):vec2(1.38,1.61);
   vec2 g=q/pitch;
   float join=max(seam(g.x,.006,dd.x/pitch.x),seam(g.y,.008,dd.y/pitch.y));
   a*=damage+.077*hash21(floor(g))-.476*join-.306*rot-.231*dirt;
   if(P.x>36.5&&P.z< -37.13){
      vec2 perforation=q*43.;
      a*=1.-.409*edge(length(fract(perforation)-.5)-.178,.102)*(1.-smoothstep(.31,.926,43.*px));
      a*=1.-.198*seam(g.x+.5,.004,dd.x/1.21);
   }
   a*=1.+pit*.61;
   if(inPassage(P)){
      float band=min(abs(P.z-28.),abs(P.z-42.6));
      float ring=abs(length(P.xz-nearestDome(P.x,P.z<35.).xy)-.367);
      float smoke=smoothstep(.417,.72,.391*medium.x+.407*dust.g+.16*grain.x+.18*rot);
      a*=1.-.152*smoke-.394*exp(-ring*15.)-.217*smoothstep(1.238,1.611,band);
      vec2 centre=P.xz-nearestDome(P.x,P.z<35.).xy;
      spec+=vec3(.029,.017,.008)*exp(-dot(centre,centre)*1.085)*(.52+.54*medium.x);
   }
 }else a*=damage-rot*.31;
 if(hasTracks>.5&&up>.9&&P.y>=-.002){
   float transfer=P.y<.04?prints(P,px,grain):0.;
   a*=1.-.54*transfer;
   gloss+=.36*transfer;
 }
 vec3 shade=hotelBounce(P,lamp)*pulse+lightThroughOpenings(P,n)+torch(P,normalize(n+vec3(smear.x,0.,smear.y)*.082))+.0031;
 if(abs(m-27.)<.25&&P.x>60.33){
   // Recessed alarm lamp behind the wire guard on the latch side.
   vec2 lampOffset=vec2(P.y-2.078,mod(P.z-8.111+1.955,3.91)-1.955);
   shade+=vec3(1.071,.138,.039)*(.016/(.019+dot(lampOffset,lampOffset)));
 }
 if(uvL.x<.0){
   shade=hotelLux(abs(uvL))*pulse+torch(P,n)+.001;
   if(inPassage(P)&&m>39.9&&m<40.1){
      // Lime plaster on lath. High grazing light catches trowel marks.
      float salt=texture2D(tField,q*vec2(.643,.837)).g;
      float ring=abs(length(P.xz-nearestDome(P.x,P.z<35.).xy)-.387);
      float tint=.09*(medium.r-.54)+.134*(grain.g-.5)+.066*(dust.g-.5)+.053*(salt-.5);
      a=vec3(.667,.631,.598)*(.976+tint-.168*exp(-ring*14.));
      spec=vec3(.0);
   }
 }
 shade+=standbyLux(P,n);
 vec3 rgb=shade*a+spec;
 if(n.y>.95)rgb*=footOcclusion(P)*(P.y<.02?occlusion(P):1.);
 if(gloss>.0)rgb=reflection(rgb,smear,min(.99,gloss),rough,fresnel);
 gl_FragColor=vec4(airOf(max(rgb,vec3(.0)),P),1.);
}`
