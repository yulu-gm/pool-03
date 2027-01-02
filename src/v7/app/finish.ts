import {suspendedLight} from './scattering'
import {localShadows,practicalUniforms} from './practical-shadow'
import {directShadow,reflectedShadow} from './direct-shadow'
import * as T from 'three'
import {poolBed} from '../main/pools/column'
import {poolGlaze} from '../main/pools/glaze'
import {polished,fenestration,lensCover,poolGlass} from '../main/pools/light-finish'
import {collectorFoil} from '../main/hotel/collector-optics'
import {chipFloor,glazedPlinth,frostGlass} from '../main/hotel/mosaic'
import {roomShell} from './room-shell'
import {wallLamp} from '../../lampProfile'
import {exchangeAisle} from '../main/north/aisle'
import {hallLacquer} from '../main/structure/lacquer'
import {slabFinish} from '../main/plant/slab-finish'
import {pipeFinish} from '../main/plant/metal-film'
import {returnLight} from '../main/pools/return-light'
import {passageWear} from '../main/structure/passage-wear'
import {stairOptics} from '../main/structure/stair-optics'
import {waveOptics} from './ripple'
import {moonFrame,lunarCoverage,lunarHemisphere,lunarGlaze,lunarFilm} from '../main/moon/path'
import {ray as moonRay} from '../main/moon/night'
import {innWool,wallFinish,officePile,ceilingFinish,timberFinish,hardFinish} from './history'
import {finishes} from '../shared/kit'
import {apparentDepth} from '../main/pools/optics'
import {waters,sunDir,prismRay,flutes,extinction03} from '../main/pools/data'
import {receivedShadows,shadowUniforms} from '../main/porter/shadow'
import type {Zone} from '../shared/world'
const kinds=finishes.map((x,i)=>'const int '+x.toUpperCase()+'_ID='+i+';').join('\n')
const vertex=/* glsl */`
// Normal meshes are still size 2 (WebGL fills z=0,w=1). Only hinged
// leaves with a second illumination chart use four components.
attribute vec4 chart;
attribute vec4 coating,surface,edge,sourceIds;
uniform sampler2D tLight;
uniform mat4 localFromWorld;
uniform vec3 localEye;
uniform float drain,apparent;
centroid varying vec2 lm;
centroid varying vec2 st;
// Sample inside the covered area, but derive the anisotropic footprint
// from pixel centres. Centroid derivatives vary with the preceding depth
// writes, which can change the mip level on a distant enamel number.
varying vec2 footprint;
// A pixel centre can lie outside a narrow triangle even when one
// MSAA sample is covered. Extrapolating encoded light there and then
// squaring the result can produce isolated flashes on dark edges.
centroid varying vec4 vertexLight,base;
varying vec4 kind,profile;
varying vec3 P,N,worldP;
centroid varying vec2 recordUV;
flat out vec4 lamps;
flat out float tankId;
void main(){
  vec4 world=modelMatrix*vec4(position,1.);
  vec3 localN=mat3(localFromWorld)*mat3(modelMatrix)*normal;
  worldP=world.xyz;P=mod(surface.z,32.)>=16.?position:(localFromWorld*world).xyz;
  if(surface.x==${finishes.indexOf('sky')}.&&surface.z==9.){
    // A distant sky in both the normal and reflected optical centres.
    // Openings and the two sloping lanterns of 188 remain fixed (bus 8).
    world.xyz+=cameraPosition-modelMatrix[3].xyz;
    P=position;
  }
  N=localN;
  lm=chart.xy;footprint=uv;st=uv;kind=surface;
  vec4 trim=edge*vec4(.001,.001,1./1024.,.00001);
  profile=trim;
  if(surface.x==${finishes.indexOf('trace')}.&&surface.w==1.){
    // A printed trace has no bevel. Decode the local atlas frame
    // from the same four words, before interpolation.
    uvec4 bits=uvec4(edge);
    vec2 a=unpackHalf2x16(bits.x|(bits.y<<16));
    vec2 b=unpackHalf2x16(bits.z|(bits.w<<16));
    vec3 axis=abs(normal.y)<.784?vec3(0.,1.,0.):vec3(1.,0.,0.);
    vec3 tangent=normalize(cross(axis,normal));
    vec3 bitangent=cross(normalize(normal),tangent);
    mat3 toRoom=mat3(localFromWorld)*mat3(modelMatrix);
    vec3 du=toRoom*(a.x*tangent+a.y*bitangent);
    vec3 dv=toRoom*(b.x*tangent+b.y*bitangent);
    profile=vec4(du,dv.x);
    footprint=dv.yz;
    trim.w=0.;
  }
  base=coating;
  uvec3 ids=uvec3(sourceIds.xyz);
  uvec3 hi=ids>>10;
  ivec2 cell=ivec2(hi.x+((hi.y&7u)<<6), (hi.y>>3)+(hi.z<<3));
  recordUV=vec2(-1.);
  if(any(notEqual(cell,ivec2(0)))){
    uint residual=uint(surface.y);
    recordUV=vec2(cell)+.5+vec2(residual&15u,residual>>4)*(1./16.);
    kind.y=0.;
  }
  lamps=vec4(vec3(ids&1023u),sourceIds.w);
  // Continuous normals on a curved mesh cross unrelated chart addresses.
  // Fetch at the vertices before interpolating the irradiance in that case.
  vertexLight=textureLod(tLight,lm,0.);
  if(chart.z>.0){
    vec3 hinge=mat3(localFromWorld)*modelMatrix[0].xyz;
    float turn=smoothstep(-.91,.91,abs(hinge.z)-hinge.x);
    if(turn>=1.){
      lm=chart.zw;
      vertexLight=textureLod(tLight,lm,0.);
    }else if(turn>.0){
      // Flat panels can use two per-pixel samples even while moving.
      // The fourth value is normally nonnegative encoded irradiance.
      if(trim.w>.0)vertexLight=vec4(chart.zw,turn,-1.);
      else vertexLight=mix(vertexLight,textureLod(tLight,chart.zw,0.),turn);
    }
  }
  // apparentDepth strips tank bits before interpolating mixed dry rims.
  tankId=floor(surface.z/32.);
  ${apparentDepth}
  gl_Position=projectionMatrix*viewMatrix*world;
}
`
const wetZone=Object.entries(waters).map(([id,w])=>
  'if(p.x>='+w.l+'&&p.x<='+w.r+'&&p.z>='+w.t+'&&p.z<='+w.b+')return '+w.level+(id==='well'?'-1.914*drain':'')+';'
).join('\n')
const fragment=/* glsl */`
uniform vec4 portal;
uniform sampler2D tLight,tPrint,tSources,tWall,tNoise,tWood,tMetal,tCarpet,tTile,tPaper,tBanks,tFlow,tSite;
uniform vec4 site;
uniform mat4 localFromWorld,mirrorPV,sunPV,courtPV,courtEdges;
uniform float solar,sunStep,returnBand;
uniform sampler2D tMirror,tGloss;
uniform float realMirror,basin,drain,polish;
uniform vec3 localEye;
uniform vec4 cameraFoot;
uniform float cartZ;
uniform float coast;
uniform bool plant,hotel;
uniform int passage;
uniform float seamClosed,slabRow,clay,time,branch[10],failure,stain,office,northWing,backup,copier,quality,gate08,underwater;
uniform vec3 torchDir,actor;
uniform float torch,actorWeight;
centroid varying vec2 lm;
centroid varying vec2 st;
// Sample inside the covered area, but derive the anisotropic footprint
// from pixel centres. Centroid derivatives vary with the preceding depth
// writes, which can change the mip level on a distant enamel number.
varying vec2 footprint;
// A pixel centre can lie outside a narrow triangle even when one
// MSAA sample is covered. Extrapolating encoded light there and then
// squaring the result can produce isolated flashes on dark edges.
centroid varying vec4 vertexLight,base;
varying vec4 kind,profile;
uniform vec2 pixelAngle;
varying vec3 P,N,worldP;
centroid varying vec2 recordUV;
uniform float incidentResponse,boxRow;
uniform vec3 boxMin,boxMax;
uniform vec3 paperRoll;
flat in vec4 lamps;
flat in float tankId;
${kinds}
${waveOptics}
${receivedShadows}
float sat(float x){return clamp(x,0.,1.);}
float hash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1021,.1169,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float grain(vec2 p){return texture2D(tNoise,p).r-.5;}
float grainAt(vec2 p,vec2 dx,vec2 dy){return textureGrad(tNoise,p,dx,dy).r-.5;}
float paperNoise(vec2 p){return texture2D(tWall,p).g;}
float stripe(float t,float width,float dx){
  float d=abs(fract(t+.5)-.5);
  float dx2=max(.00001,dx),r=dx2*.5;
  float span=max(0.,min(d+r,width)-max(d-r,-width));
  return mix(span/dx2,2.*width,smoothstep(.45,1.,dx2));
}
float grime(vec2 p){
  return .60*grain(.0137*p)+.36*grain(.047*p+.3)+.23*grain(.352*p+.63);
}
vec2 tileUV(vec3 n,vec3 p){
  vec3 b=abs(n);
  return b.y>max(b.x,b.z)?p.xz:(b.x>b.z?vec2(p.z,p.y):p.xy);
}
${moonFrame}
float waterline(vec3 p){
  if(basin<.5)return -85.;
  if(basin>1.5){
    if(p.x>1.5&&p.x<12.9&&p.z> -12.9025&&p.z<4.3775)return -.055;
  }else{
    ${wetZone}
  }
  return -85.;
}
${directShadow}
${poolBed}
${reflectedShadow}
${localShadows}
${suspendedLight}
float switchAt(vec3 p,out vec2 accessLight){
  accessLight=vec2(1.);
  if(office<.5)return branch[0];
  float off=branch[0];
  if(failure>.0||seamClosed>.5){
    vec2 coord=lm*vec2(.5,1.);
    vec4 a=texture2D(tBanks,coord),b=texture2D(tBanks,coord+vec2(.5,0.));
    if(vertexLight.w<-.5){
      vec2 other=vertexLight.xy*vec2(.5,1.);
      a=mix(a,texture2D(tBanks,other),vertexLight.z);
      b=mix(b,texture2D(tBanks,other+vec2(.5,0.)),vertexLight.z);
    }
    if(seamClosed>.5)accessLight=vec2(a.a,b.a);
    if(failure>.0)off+=dot(a.rgb,vec3(branch[1],branch[2],branch[3])-vec3(off))+dot(b.rgb,vec3(branch[4],branch[5],branch[6])-vec3(off));
    off=clamp(off,.001,1.4);
  }
  float archive=(1.-smoothstep(-5.85,-5.15,p.x))*(1.-smoothstep(-3.62,-3.2,p.z));
  off*=1.-.988*copier*archive;
  return off;
}
// A fluorescent strip or a glazed aperture has an extent. Integrate a
// rough lobe across the rectangle instead of a point at its centre.
vec2 tail(vec2 v,float a){return v*inversesqrt(v*v+max(1.e-6,a));}
${fenestration}
vec2 tail(vec2 v,vec2 a){return v*inversesqrt(v*v+max(vec2(1.e-6),a));}
// A broad sealed slab cannot share four lamp indices picked once at its
// centre. Back-project the specular ray to each mounting plane in metres.
// The aperture lookup changes with view. Visibility at p does not.
vec2 reflectedPair(vec2 hit,int bank){
  ivec2 cell=ivec2(floor((hit+vec2(32.,20.))*4.));
  if(any(notEqual(cell,clamp(cell,ivec2(0),ivec2(255,159)))))return vec2(0.);
  return floor(.5+255.*texelFetch(tGloss,cell+ivec2(bank*256,int(abs(slabRow))),0).rg);
}
float visibleGlass(int i,vec2 delta){
  if(slabRow<.0)return 0.;
  vec2 local=delta*(1./.1875);
  float d=max(abs(local.x),abs(local.y));
  if(d>=47.)return 0.;
  vec2 tile=vec2((i%15)/3,i/15)*96.+vec2(48.,slabRow+208.);
  vec3 cover=textureLod(tGloss,(tile+local)/vec2(textureSize(tGloss,0)),0.).rgb;
  return cover[i%3]*(1.-smoothstep(37.,47.,d));
}
vec3 glint(int id,vec3 p,vec3 n,vec3 eye,float rough,float gloss,bool slab){
  if(id==0)return vec3(0.);
  vec4 src=texelFetch(tSources,ivec2(id,0),0);
  vec3 v=src.xyz-p;
  float r2=max(.0003,dot(v,v));
  vec3 L=v*inversesqrt(r2),R=reflect(-eye,n);
  float cor=dot(R,L);
  vec4 U=texelFetch(tSources,ivec2(id,2),0);
  vec4 W=texelFetch(tSources,ivec2(id,3),0);
  vec3 facing=cross(U.xyz,W.xyz);
  float receive=sat(-dot(L,facing));
  if(receive<.001||dot(n,L)<-.18)return vec3(0.);
  vec4 tint=texelFetch(tSources,ivec2(id,1),0);
  float live=branch[int(tint.w+.01)];
  vec2 size=vec2(U.w,W.w);
  float d=sqrt(r2);
  float a=max(slab?.004:.009,rough*rough),g=max(.006,d*a*.94);
  float incidence=-dot(R,facing);
  vec3 intercept=R*(receive*d/max(.045,incidence))-v;
  vec2 off=vec2(dot(intercept,U.xyz),dot(intercept,W.xyz));
  vec2 lobes=vec2(g*g);
  if(slab){
    // Project a circular cone about R onto the emitter. The footprint
    // elongates along the grazing axis, not across the fluorescent tube.
    vec2 slope=vec2(dot(R,U.xyz),dot(R,W.xyz))/max(.26,incidence);
    lobes*=1.+slope*slope;
  }
  vec2 lit=.5*(tail(off+size,lobes)-tail(off-size,lobes));
  if(slab&&abs(min(size.x,size.y)-.0765)<.0001){
    // Two T12 lamps at +/-42 mm under the same clear cover. Keep the
    // total flux when the two images merge on the rough shoulders.
    int j=size.x<size.y?0:1;
    vec2 bands=off[j]+vec2(-.042,.042);
    vec2 pair=.5*(tail(bands+.021,lobes[j])-tail(bands-.021,lobes[j]));
    lit[j]=mix((pair.x+pair.y)*1.82,lit[j],smoothstep(.001,.009,lobes[j]));
  }
  float card=lit.x*lit.y*smoothstep(.02,.25,incidence);
  float area=size.x*size.y*4.;
  float luma=min(5.3,src.w*1.23/max(.05,area));
  // Integrate the grazing tail even when its centre misses the emitter.
  float broad=.27+.73*sat(cor);
  float fringe=src.w*receive*broad*broad*(.45+rough)/(r2+.15);
  float f=.035+.208*pow(1.-sat(dot(n,eye)),4.);
  if(slab){
    float window=visibleGlass(id-1,-v.xz);
    float spread=length(v.xz-R.xz*v.y/max(.14,R.y));
    float fade=1.-smoothstep(1.21,2.74,spread);
    // A tired tube reflects less than a new one of the same length.
    // Clearcoat catches the luminaire without a second diffuse shadow.
    luma=tint.w>6.5?4.2:min(6.2,src.w*(area<.15?10.2:5.65));
    live*=window*fade;
    fringe*=.25;
  }
  return tint.rgb*live*gloss*f*(luma*card+.16*min(1.6,fringe));
}
${roomShell}
// Each capture has three independently prefiltered lobes with seam gutters.
// Estimate the travel distance with a single medium-cone sample. Limit the
// depth correction near occluders to avoid a bent horizon at a probe's rim.
vec2 octant(vec3 d){
  vec2 yz=d.xz/(abs(d.x)+abs(d.y)+abs(d.z));
  if(d.y<0.)yz=(1.-abs(yz.yx))*mix(vec2(-1.),vec2(1.),step(vec2(0.),yz));
  return yz*.5+.5;
}
vec3 reflectedRoom(int id,vec3 p,vec3 ray,float rough,vec3 fallback,vec3 light,float live,float metal,float rim){
  vec4 at=texelFetch(tSources,ivec2(id,4),0);
  vec3 offset=p-at.xyz;
  float influence=1.-smoothstep(.6,1.,length(offset)/at.w);
  vec2 slot=vec2((id-1)%8*64,(id-1)/8*48)+1.;
  vec2 inv=1./vec2(textureSize(tGloss,0));
  vec4 path=textureLod(tGloss,(slot+vec2(42.,0.)+20.*octant(ray))*inv,0.);
  float t=max(1.42,24.*path.w*path.w);
  vec2 uv=octant(ray+offset*min(.8/t,.41/max(.001,length(offset))));
  vec2 mid=slot+vec2(42.,0.)+uv*20.;
  vec2 end=rough<.324?slot+uv*40.:slot+vec2(42.,22.)+uv*10.;
  float r=rough<.324?1.-smoothstep(.127,.324,rough):smoothstep(.324,.596,rough);
  vec3 a=textureLod(tGloss,mid*inv,0.).rgb;
  vec3 b=textureLod(tGloss,end*inv,0.).rgb;
  vec3 flux=4.*mix(a*a,b*b,r)*live;
  // Dark occluded metal cannot reflect a bright aperture through its own
  // closed housing. The analytic glints still follow individual switches.
  float ambient=dot(light,vec3(.24,.63,.13));
  flux*=smoothstep(.0009,.028,ambient);
  vec3 f0=vec3(.039+metal*.649);
  vec3 f=f0+(1.-f0)*rim*.72;
  return mix(fallback,flux*f*(1.-rough*.52),influence*(.62+metal*.273));
}
void main(){
  // Both eyes have the same projection and depth mapping. Split the
  // rays at the inside of the two jambs, before contact shadows and DV.
  // In particular do not project a flat video image on the door leaf.
  if(portal.w!=0.){
    float from=max(.000015,localEye.z-portal.y);
    float behind=portal.y-P.z;
    vec2 gate=mix(localEye.xy,P.xy,from/max(.000015,from+behind));
    bool through=behind>=0.&&abs(gate.x-portal.x)<abs(portal.w)&&gate.y>-.003&&gate.y<portal.z;
    if(through!=(portal.w>0.))discard;
  }
  // In H the car, its wood grain and the two ceiling banks all move
  // together. View direction follows the real eye in the identity shaft.
  if(kind.x==float(SKY_ID)&&kind.z==9.){
    vec3 d=normalize(P);
    vec3 night=mod(kind.w,2.)>.5?textureGrad(tPrint,st,dFdx(footprint),dFdy(footprint)).rgb:base.rgb;
    vec3 sky=pow(night,vec3(2.2))*.125;
    float r=length(d-vec3(${moonRay}));
    float w=max(.00011,.59*length(fwidth(d)));
    float disc=1.-smoothstep(.00602-w,.00602+w,r);
    sky+=vec3(.789,.891,1.)*(3.522*disc+.306*exp(-r*126.));
    gl_FragColor=vec4(sky,1.);
    return;
  }
  vec3 toEye=kind.z>15.5?cameraPosition-worldP:localEye-P;
  vec3 p=P,n=normalize(N),V=normalize(toEye);
  int m=int(kind.x+.5);
  bool marked=m==TRACE_ID&&kind.w>.5;
  bool translucent=m==GLASS_ID||m==TRACE_ID;
  vec4 trim=marked?vec4(1.,1.,1.,0.):profile;
  vec2 q=tileUV(n,p)/max(.01,trim.z);
  vec2 sx=vec2(0.),sy=vec2(0.);
  vec2 ds=dFdx(footprint),dt=dFdy(footprint);
  vec3 dx=dFdx(p),dy=dFdy(p);
  float arc00=basin>1.5?length(fwidth(n)):0.;
  if(translucent){
    // At a grazing silhouette a helper lane can fall past the tangent
    // plane. A new occluded glass draw must not change the texel footprint.
    // Intersect the camera's two pixel differentials with the surface.
    mat3 viewToRoom=mat3(localFromWorld)*transpose(mat3(viewMatrix));
    vec2 pitch=pixelAngle/max(.00001,gl_FragCoord.w);
    float incidence=dot(n,V);
    vec3 alongRay=V/((incidence<0.?-1.:1.)*max(.025,abs(incidence)));
    dx=pitch.x*(viewToRoom[0]-alongRay*dot(viewToRoom[0],n));
    dy=pitch.y*(viewToRoom[1]-alongRay*dot(viewToRoom[1],n));
    sx=tileUV(n,dx)/trim.z;sy=tileUV(n,dy)/trim.z;
    if(marked){
      vec3 du=profile.xyz;
      vec3 dv=vec3(profile.w,footprint);
      ds=vec2(dot(du,dx),dot(dv,dx));
      dt=vec2(dot(du,dy),dot(dv,dy));
    }
  }
  float det=ds.x*dt.y-ds.y*dt.x;
  vec3 right=normalize((dx*dt.y-dy*ds.y)*sign(det)+vec3(1.e-16));
  vec3 up=normalize((dy*ds.x-dx*dt.x)*sign(det)+vec3(1.e-16));
  vec2 deriv=max(fwidth(q),vec2(.00001));
  vec2 halfPanel=trim.xy*.5;
  vec2 seam=trim.xy*(.5-abs(st-.5));
  float toEdge=min(seam.x,seam.y);
  float wear=1.-smoothstep(.0,.0044,toEdge);
  vec3 color=pow(max(base.rgb,vec3(.001)),vec3(2.2));
  bool stone=m==TERRAZZO_ID;
  float rough=base.w,emission=kind.y/16.;
  int circuit=int(kind.z+.5)&15;
  float distanceToEye=length(toEye);
  vec4 enc=trim.w>.0?texture2D(tLight,lm):vertexLight;
  vec3 energy=enc.rgb*2.55;energy*=energy;
  if(vertexLight.w<-.5){
    vec4 next=texture2D(tLight,vertexLight.xy);
    energy=mix(energy,next.rgb*next.rgb*6.5025,vertexLight.z);
    enc.a=mix(enc.a,next.a,vertexLight.z);
  }
  // Practical fractions are relative to the unshadowed atlas. A solar
  // eclipse must not shrink the fluorescent component a second time.
  vec3 fixedFlux=energy;
  float aux=0.;
  float sunBeam=0.,film00=0.;
  vec3 transmitted=vec3(0.);
  vec3 entry=worldP;
  bool brightPool=basin==1.&&tankId==1.&&p.y<${waters.sun.level};
  bool moonPool=basin>1.5&&tankId==5.&&p.y<datum00;
  if(solar==0.)aux=max(0.,enc.a*2.55-.32);
  else{
    float beam=(enc.a*255.-128.)*sunStep;
    vec3 incident=basin>1.5?silver00:vec3(1.,.92,.755);
    vec3 spectrum=incident;
    if(moonPool){
      vec3 under=-refract(-source00,vec3(.0,1.,.0),.7502);
      float length00=(datum00-p.y)/under.y;
      entry+=under*length00;
      spectrum*=exp(-sigma00*length00);
    }else if(brightPool){
      // The photographer interrupts rays in air, before refraction.
      vec3 air=normalize(vec3(${sunDir.map(v=>v.toFixed(4))}))*vec3(-1.,1.,1.);
      vec3 wet=-refract(-air,vec3(0.,1.,0.),.7502);
      float travel=(${waters.sun.level}-p.y)/wet.y;
      entry+=wet*travel;
      spectrum*=exp(-vec3(${extinction03})*travel);
      // Replace exclusively the coarse direct component on the horizontal
      // bed. The folded field includes *both* occlusion legs. Leave the
      // stair treads, which have a shorter submerged segment, unaltered.
      if(returnBand>0.&&n.y>.999&&abs(p.y- (${waters.sun.bottom}))<.002){
        float fine=ceramic03(p.xz);
        energy=max(.04*energy,energy+spectrum*(fine-abs(beam)));
        beam=fine;
      }
    }
    float lost=eclipse(beam,entry);
    energy=max(energy*.04,energy-spectrum*lost);
    sunBeam=max(0.,abs(beam)-lost);
    if(moonPool||brightPool)transmitted=spectrum*sunBeam;
    // The reflected ray is independent of the direct shadow above.
    // The lightmap stores its mean contribution plus all diffuse fill.
    // Modulate only that contribution over the matching Fourier field.
    float level=basin>1.5?datum00:${waters.sun.level};
    if(lm.y<returnBand&&trim.w>.0&&p.y>level){
      float scale=2.55*texture2D(tLight,lm+vec2(0.,1.-returnBand)).r;
      float back=scale*scale;
      if(back>.001){
        vec3 backRay=vec3(${sunDir.map(v=>v.toFixed(4))})*vec3(-1.,-1.,1.);
        if(basin>1.5)backRay=source00*vec3(1.,-1.,1.);
        float travel=(level-p.y)/backRay.y;
        vec3 hit=worldP+travel*backRay;
        float rayLength=length(backRay)*travel;
        float blocked=waveEclipse(back,hit,rayLength,-normalize(backRay).y);
        // At grazing incidence one wall patch collects many ripples.
        // The fine structure softens across the long reflected path.
        float swell=waveLens(hit.xz*.478,time*.628).z;
        float fine=waveLens(hit.xz*1.03,time*.917).z;
        float farPath=smoothstep(1.,15.,rayLength);
        float fluct=mix(.631,.294,farPath)*swell+mix(.383,.041,farPath)*fine;
        float delta=clamp(fluct,-.405,.688)*(1.-smoothstep(.043,.19,deriv.x+deriv.y));
        energy=max(.04*energy,energy+incident*((back-blocked)*delta-blocked));
      }
    }
  }
  vec2 accessLight;
  float activePower=switchAt(p,accessLight)*accessLight.x;
  vec2 occlusion=walkedLight(worldP);
  vec3 light=max(.04*energy,energy-fixedFlux*occlusion.x)*activePower + .5*aux*aux*accessLight.y*vec3(1.,.66,.39)*branch[7]*(1.-occlusion.y);
  float outputPower=branch[circuit];
  if(circuit==0)outputPower=activePower;
  float wide,fibre;
  if(translucent){
    wide=.6*grainAt(q*.0137,sx*.0137,sy*.0137)+.36*grainAt(q*.047+.3,sx*.047,sy*.047)
        +.23*grainAt(q*.352+.63,sx*.352,sy*.352);
    fibre=grainAt(1.4*q,1.4*sx,1.4*sy);
  }else{wide=grime(q);fibre=grain(1.4*q);}
  float microBump=.025;
  float gloss=.85;
  vec3 glow=vec3(0.);
  vec3 history=vec3(0.);
  if(site.z>.0&&p.y<1.86&&p.y>-.28)history=texture2D(tSite,(p.xz-site.xy)*site.zw).rgb;
  float atFloor=1.-smoothstep(.009,.025,abs(p.y));
  float basisWet=sat(history.b*1.23+.092*basin);
  float compaction=history.g*(.808+.43*wide);
  float puddle=smoothstep(.37,.76,history.b+.312*wide+.245*(paperNoise(.62*q)-.645)+.082*fibre);
  vec2 slope=vec2(0.),cutSlope=vec2(0.);
  float pipeResponse=0.;
  bool paved=plant&&n.y>.963&&atFloor>.5&&(m==CONCRETE_ID||m==VINYL_ID||m==TRACE_ID);
  bool slab=paved&&abs(slabRow)>.0;
  if(paved&&m!=TRACE_ID){
    ${slabFinish}
  }else if(m==WALLPAPER_ID){
    ${wallFinish}
  }else if(m==CARPET_ID||m==FABRIC_ID){
    vec2 coord=q*(m==CARPET_ID?.59:1.65);
    float nap=texture2D(tCarpet,coord).g;
    float other=texture2D(tCarpet,mat2(.421,-.637,.637,.421)*coord+vec2(.237,.21)).g;
    float trail=m==CARPET_ID?compaction:0.;
    float pile=.756+.46*(nap-.35)+.22*other+.125*wide+.154*fibre;
    color*=max(.45,pile)*vec3(1.02,1.012,.958)*(1.-.286*trail);
    if(m==CARPET_ID){
      float join=stripe((p.z+.12)/3.6576,.00055,deriv.y/3.6576);
      color*=1.-.143*join;
      color*=1.-vec3(.39,.36,.327)*puddle;
      color*=1.-stain*.63*(.81+.46*wide);
      float napSheen=pow(1.-abs(dot(n,V)),3.)*(.87+.13*V.x);
      color*=1.+napSheen*(.24+.176*trail)+.094*grain(q*vec2(.084,.007))*(1.-trail);
      rough=mix(.875,.39,max(stain,puddle*.72))-.119*trail;gloss=.19+stain+puddle*.51;
      ${officePile}
      ${innWool}
    }
    microBump=.105;
  }else if(m==CEILING_ID){
    ${ceilingFinish}
  }else if(m==WOOD_ID||m==LAMINATE_ID){
    ${timberFinish}
    ${hallLacquer}
  }else if(stone){
    ${chipFloor}
  }else if(m==TILE_ID||m==POOLTILE_ID||m==MARBLE_ID||m==STONE_ID){
    float pitch=m==POOLTILE_ID?.1016:(m==MARBLE_ID?.6096:.3048);
    vec2 t=q/pitch;
    vec2 id=floor(t);
    float width=m==POOLTILE_ID?.014:m==MARBLE_ID?.00193:.004;
    vec2 delta=deriv/pitch;
    float joint=max(stripe(t.x,width,delta.x),stripe(t.y,width,delta.y));
    joint=mix(joint,width*3.9,smoothstep(.21,.63,max(delta.x,delta.y)));
    if(m==STONE_ID)joint=0.;
    else{
      vec2 residual=fract(t+.5)-.5;
      vec2 ridge=abs(residual)*pitch;
      vec2 bevel=smoothstep(vec2(.0),vec2(.0015),ridge)*(1.-smoothstep(vec2(.0019),vec2(.0043),ridge));
      vec2 resolve=1.-smoothstep(vec2(.0013),vec2(.012),deriv);
      slope=-.148*sign(residual)*bevel*resolve;
      if(quality>.5&&m!=MARBLE_ID){
        // A pressed tile crowns slightly before the rounded glaze lip.
        // Fractional-millimetre warpage varies with the firing of each tile.
        vec2 tilt=vec2(hash(id+1.75),hash(id-4.34))-.5;
        vec2 crown=(fract(t)-.5)*(.42+hash(id));
        slope+=(.014*crown+.011*tilt)*(.25+.75*resolve)*(1.-joint);
      }
    }
    float variation=m==STONE_ID?.5:hash(id);
    float cloud=texture2D(tTile,q*.47).r;
    if(m==MARBLE_ID)cloud=paperNoise(q*.41+grime(q)*.031);
    color*=.91+.111*(variation-.42)+.168*wide+.059*fibre+.49*(cloud-.423);
    if(m==STONE_ID)color*=.985+.169*grime(q*.322)+.063*fibre;
    if(m==TILE_ID||m==MARBLE_ID)color*=1.-.136*compaction*atFloor;
    vec3 grout=m==POOLTILE_ID?vec3(.184,.194,.167):vec3(.145,.138,.112);
    color=mix(color,grout*(.88+.25*wide-.246*basisWet),joint*(m==MARBLE_ID?.4:.71));
    rough+=.115*(cloud-.54)+joint*.31-.093*wear;
    microBump=.048;gloss=1.38;
    ${poolGlaze}
    ${lunarGlaze}
    ${exchangeAisle}
    ${glazedPlinth}
    float level=waterline(p);
    if(m==POOLTILE_ID&&abs(n.y)<.18){
      float line=abs(p.y-max(-.102,level)+.017*wide);
      float salts=(1.-smoothstep(.014,.091,line))*(.71+.46*wide);
      float drip=grain(q*vec2(.277,.009));
      float edge=1.-smoothstep(.029,.20,abs(p.y-.083)+.07*wide);
      color*=1.-vec3(.145,.176,.164)*(edge*(.82+.35*drip)+salts);
      rough+=.168*salts-.133*edge;
    }
    if(level> -52.&&p.y<level+.02){
      color*=vec3(.83,.931,.943);rough*=.61;
      // A thin film cannot focus the entire lens field. The path to
      // the tiles grows as the tank fills. Normals, phase and wind are
      // sampled in the same world coordinates as the reflected surface.
      float depth=max(.0,level-p.y);
      vec2 surface=brightPool||moonPool?entry.xz:worldP.xz+vec2(-.423,.698)*depth;
      float caustic=waveLens(surface*1.03,time*.917).z;
      float focus=.021+.979*smoothstep(.0,.715,depth);
      float strength=.156+.584*smoothstep(.048,.91,light.g);
      strength*=focus*exp(-.103*depth);
      gloss*=mix(.17,.62,smoothstep(.06,.81,depth));
      float ripple=max(-.45,caustic)*(1.-smoothstep(.036,.18,deriv.x+deriv.y));
      if(moonPool||brightPool){
        // Redistribute only the transmitted solar beam. Its colour and
        // occlusion were integrated on the way down to this very texel.
        // Sky and bounced light cannot draw the missing part of a jamb.
        float gain=moonPool?.954:.737;
        light+=min(light,transmitted*activePower)*(gain*focus*ripple);
      }else light*=1.+strength*ripple;
    }
  }else if(m==CONCRETE_ID||m==PLASTER_ID||m==GROUT_ID||m==RUST_ID){
    float aggregate=texture2D(tWall,q*.31).r;
    float grit=texture2D(tTile,q*.22).g;
    float strength=(m==PLASTER_ID?.51:1.);
    color*=max(.35,1.+strength*((aggregate-.72)*.79+(grit-.52)*.57+wide*.28+fibre*.13));
    if(p.y>.0&&abs(n.y)<.24)color*=1.-strength*.24*exp(-abs(p.y)*4.);
    if(m==CONCRETE_ID){
      float streak=grain(q*vec2(.164,.0041)+.051);
      float streaks=smoothstep(.165,.51,.27*wide+.62*streak+.27*grit)*(1.-abs(n.y));
      color*=1.-streaks*vec3(.204,.22,.246)-.287*compaction*atFloor;
      rough-=compaction*.198*atFloor;
    }
    microBump=m==PLASTER_ID?.04:.115;rough+=wide*.12;
  }else if(m==STEEL_ID||m==BRASS_ID||m==MIRROR_ID||m==ENAMEL_ID||m==PAINT_ID){
    ${hardFinish}
    ${pipeFinish}
  }else if(m==LAMP_ID){
    if(basin==1.&&abs(trim.x-.197)<.001&&abs(trim.y-1.222)<.001&&abs(n.y)>.9){
      ${lensCover}
    }else if(trim.y>.88&&(trim.x>.39||office>.5&&abs(trim.x-.264)<.003)&&abs(n.y)>.51){
      // Only the underside of the 527 by 1125 mm north-wing pan.
      // The seven crosswise luminaires in the service corridor share
      // the diffuser, but parallax and dirt follow the rotated fixture.
      bool northPan=northWing>.5&&n.y<-.5&&abs(trim.x-.527)<.0006&&abs(trim.y-1.125)<.0006;
      if(office>.5||northPan){
        // A 528 mm diffuser is always one sheet, including the four
        // split fittings. Only its right tube is live in that case.
        bool single=trim.x<.39;
        vec2 uv=st;
        vec2 panOffset=(footprint-.5)*trim.xy;
        if(northPan)panOffset=right.xz*panOffset.x+up.xz*panOffset.y;
        vec3 lamp=color;
        float powered=office>.5?smoothstep(.01,.43,emission*outputPower):1.;
        if(single){
          uv.x=.5*(uv.x+step(.01,emission));
          panOffset.x+=.264*(step(.01,emission)-.5);
          // Both faces refer to the one emitter on the surviving side.
          int fixture=int(lamps.x);
          lamp=texelFetch(tSources,ivec2(fixture,1),0).rgb;
          emission=4.3*2.*texelFetch(tSources,ivec2(fixture,0),0).w;
        }
        vec2 size=northPan?trim.xy:vec2(.528,1.126);
        vec2 face=(uv-.5)*size;
        vec2 edge=.5*size-abs(face);
        float border=min(edge.x,edge.y);
        float pixel=dot(fwidth(footprint)*trim.xy,vec2(1.));
        float seat=smoothstep(.001,.009+.31*min(.022,pixel),border);
        float frame=smoothstep(.012,.047,border);
        // The diamond pitch stays on the cover while the two tube
        // images shift behind it. Area-filter the ridges before minifying.
        vec2 diamond=vec2(face.x+face.y,face.y-face.x)/.0136;
        float cellSize=pixel/.0136;
        float crossA=stripe(diamond.x,.071,cellSize);
        float crossB=stripe(diamond.y,.071,cellSize);
        float ridge=1.-(1.-crossA)*(1.-crossB);
        vec2 tooth=fract(diamond)-.5;
        float facets=1.-smoothstep(.15,.61,cellSize);
        vec2 flank=smoothstep(vec2(-.052),vec2(.052),tooth)*2.-1.;
        float side=smoothstep(-.071,.071,abs(tooth.x)-abs(tooth.y));
        vec2 slopeUV=facets*mix(flank.y*vec2(-1.,1.),vec2(flank.x),side);
        // Let each of the four facets redirect the tube image, with
        // the unresolved cone averaging away over the pixel footprint.
        vec2 sight=northPan?vec2(dot(V,right),dot(V,up)):V.xz;
        float x=face.x-.014*sight.x+.0107*slopeUV.x;
        float axis=(single?x:abs(x))-.118;
        float core=exp(-axis*axis*399.);
        float scatter=exp(-axis*axis*63.);
        // Use the same angular profile as the prism distribution in
        // bake/v7/transport.cpp. Its cosine-weighted mean is one.
        float mu=V.y*V.y;
        float prism=kind.w>3.5?.115+(53.1/13.)*mu*(1.-.85*mu):.14+2.58*mu*mu;
        // The narrow image of each tube is visible through the facets at
        // grazing angles. Broader scattered light follows the fixture lobe.
        float clearTube=.596*core*(.84+.16*prism);
        float tube=clearTube+((single?.028:.063)+.205*scatter)*prism;
        vec3 grain=texture2D(tNoise,q*vec2(.719,1.138)).rgb;
        float fleck=smoothstep(.684,.882,grain.b+.052*grain.g);
        // Specks inside the cover accumulate at its clips and end caps.
        vec2 skew=mat2(.394,-.277,.151,.304)*q;
        float pocket=smoothstep(.758,.938,texture2D(tNoise,skew).a+.109*(grain.r-.5));
        float end=smoothstep(.012,.148,edge.y+.012*wide);
        vec2 pan=floor((p.xz-panOffset)*10.+.5);
        float age=hash(pan+sign(face)*2.11);
        float deposit=core*(1.-end)*(.26+.74*age);
        float dirt=(.218+.234*(1.-frame))*fleck+(.108+.188*(1.-frame)+.059*(1.-end))*pocket;
        float soil=.068*wide-.83*dirt-.206*ridge+.053-.089*dot(slopeUV,sight);
        vec3 paint=vec3(.977,1.,1.062)-vec3(.079,.134,.232)*(1.-end)-vec3(.294,.344,.396)*deposit;
        float mask=(.37+.63*end)*(.59+.41*frame);
        vec3 lens=paint*max(.22,1.+soil)*mask;
        glow=lamp*outputPower*emission*tube*seat*lens;
        if(quality<.5){
          // RGBA8 clips both tubes and the valley between them to 1.
          // Roll off only this lens's emission before that hard limit.
          vec3 shoulder=max(vec3(0.),glow-.198);
          glow-=shoulder*shoulder/(.818+shoulder);
        }
        // The reflector still sees room light behind an unpowered pan.
        // An inert tube occludes that return. Do not print a luminous
        // double stripe onto a dead cover or the failed half of a pair.
        float shadowTube=exp(-399.*pow(abs(abs(x)-.118),2.));
        vec3 inactive=vec3(.846,.906,.955)*(.664-.065*shadowTube+.058*ridge+.058*(grain.r-.5));
        vec3 plastic=mix(inactive,vec3(.587+.212*core),powered);
        color=mix(vec3(.142,.126,.101),lens*(single?vec3(.64,.536,.393):color)*plastic,seat);
        if(northPan)slopeUV=right.xz*slopeUV.x+up.xz*slopeUV.y;
        slope+=(grain.rg-.5)*.041+.037*slopeUV;
        gloss=.274;rough=.533;
        emission=0.;
      }else{
        vec2 t=st-.5;
        float tube=abs(t.x)-.233;
        float core=exp(-tube*tube*124.);
        float cap=smoothstep(.438,.505,abs(t.y));
        float rib=stripe(st.x*124.,.11,fwidth(footprint.x)*124.);
        color*=max(.043,(.139+core*.95)*(1.-.71*cap)*(1.-.17*rib));
      }
    }
    glow+=color*emission*outputPower;
    if(office>.5&&stain>.0&&circuit>=1&&circuit<=6)glow=mix(glow,glow*vec3(1.64,.05,.025),stain);
    emission=0.;
  }else if(m==SKY_ID){
    if(circuit==8){
      // Room-side diffusing glass. The sky gradient follows the sightline
      // while the scale and dust trapped by the gaskets stay on the pane.
      bool roof=abs(n.y)>.93;
      float up=smoothstep(-.21,.9,-V.y);
      vec2 film=q;
      float recess=toEdge;
      float pane=0.;
      if(!roof&&basin>.5&&basin<1.5&&p.z>17.22){
        float panes=3.;
        float row=st.y>.657?1.:0.;
        float bar=abs(fract(st.x*panes+.5)-.5)*trim.x/panes;
        recess=min(recess,min(bar,abs(st.y-.657)*trim.y));
        pane=hash(vec2(floor(st.x*panes),row)+floor(.831+p.x+trim.x*(st.x-.5)))-.5;
      }
      float fogging=grime(film*.427)+.55*grime(film*vec2(3.8,.28))+.28*fibre;
      float gasket=1.-smoothstep(.023,.168,recess+.021*fogging);
      float haze=grime(V.xz*vec2(5.,10.)+V.y*4.1);
      vec3 sunward=vec3(${sunDir.map(v=>v.toFixed(4))});
      if(roof&&basin==1.){
        // Prismatic rooflights of 02 and 08. The ribs are parallel to X.
        // Suppress the cross-section below Nyquist at shallow view angles.
        sunward=vec3(${prismRay.map(v=>v.toFixed(6))});
        float rib=p.z/${flutes.pitch},blur=(abs(dx.z)+abs(dy.z))/${flutes.pitch};
        float facet=(fract(rib)-.5)*(1.-smoothstep(.13,.69,blur));
        pane+=facet*.605;
        fogging+=.251*grime(film*vec2(.164,2.84));
      }
      if(northWing>.5)sunward=vec3(-.248,.344,-1.);
      else if(!roof&&basin<.5)sunward=abs(n.x)>.9?vec3(1.,.473,-.281):vec3(-.21,.486,-1.);
      ${stairOptics}
      ${collectorFoil}
      float sun=pow(sat(dot(-V,normalize(sunward))),11.)*step(.01,-dot(n,sunward));
      vec3 sky=mix(vec3(1.013,1.002,.945),vec3(.571,.752,1.04),up);
      ${poolGlass}
      float transmission=clamp(.829+.232*pane+.199*fogging-.562*gasket,.134,1.13);
      color*=(sky*(.828+.321*haze)+.59*sun*vec3(1.08,1.,.87))*transmission;
    }
  }else{
    color*=1.+.115*wide+.065*fibre;
    rough+=.07*wide-.06*wear;
  }

  if(n.y>.87&&atFloor>.0){
    light*=1.-atFloor*.577*history.r;
    if(m==CONCRETE_ID||m==TILE_ID||m==POOLTILE_ID||m==MARBLE_ID){
      color*=1.-vec3(.266,.224,.20)*puddle;
      rough=mix(rough,.134+.09*wide,puddle);
      gloss+=.974*puddle;
    }
  }
  // The smooth water/air interface owns the return in the flooded file
  // room. A rough second glint from the submerged tile reads as another lamp.
  if(office>.5&&m==TILE_ID&&p.x< -18.95&&p.z< -3.62&&abs(p.y)<.016){
    gloss=0.;rough=.98;
  }
  if(m==FABRIC_ID&&emission>.1){
    // Cloth transmits the bulb inside the shade. Its emissive artwork is
    // separate from the broad, attenuated reflection of the room outside.
    light*=.42/(1.+.22*light);
  }
  ${passageWear}
  float opacity=1.;
  bool printed=mod(floor(kind.w+.5),2.)>.5;
  if(printed){
    vec4 texel=textureGrad(tPrint,st,ds,dt);
    if(texel.a<(m==TRACE_ID?.028:.16))discard;
    vec3 printInk=pow(min(vec3(1.),texel.rgb/max(texel.a,.03)),vec3(2.2));
    color*=printInk;
    if(m==LAMP_ID)glow*=printInk;
    if(m==TRACE_ID){opacity=.76*texel.a;gloss=rough>.82?0.:1.45;}
    else if(!(plant&&m==ENAMEL_ID))rough=.706;
  }
  ${frostGlass}
  // Rounded edge response from the real face dimensions. Only alter the
  // normal inside a narrow band, not the printed graphic's UV derivatives.
  if(trim.w>.0&&!printed&&abs(det)>1.e-13){
    vec2 bevel=1.-smoothstep(vec2(0.),max(vec2(trim.w),vec2(.000001)),seam);
    bevel*=sign(st-.5)*(.74-.2*rough);
    n=normalize(n+right*bevel.x+up*bevel.y);
  }
  vec2 variation=(translucent?textureGrad(tNoise,q*.555+.17,sx*.555,sy*.555)
                            :texture2D(tNoise,q*.555+.17)).gb-.5;
  vec3 an=abs(N);
  vec3 relief=an.y>max(an.x,an.z)?vec3(slope.x,0.,slope.y):(an.x>an.z?vec3(0.,slope.y,slope.x):vec3(slope,0.));
  if(m==GLASS_ID&&kind.w>1.5){
    // A rolled sheet bends over centimetres. Independent microfacet
    // scratches affect the sheen, never the whole reflected facade.
    microBump=.00124;
    vec2 lens=vec2(.019,.006);
    slope+=.0047*(textureGrad(tNoise,q*lens,sx*lens,sy*lens).gb-.5);
  }
  vec2 detail=microBump*variation+cutSlope;
  n=normalize(n+right*detail.x+up*detail.y+relief);
  float NoV=max(.0,dot(n,V));
  ${lunarCoverage}
  rough=clamp(rough,.075,.99);
  if(clay>.5&&m!=GLASS_ID&&m!=SKY_ID&&m!=LAMP_ID&&emission<.01){
    color=vec3(.51);gloss=.29;rough=.83;n=normalize(N);
  }
  if(recordUV.x>.0&&clay<.5&&incidentResponse>.0){
    // A new surface normal changes the diffuse cosine. The response is
    // measured in the same floor basis as the bake, before reflection
    // into world space. Retain the sharp direct and reserve masks.
    vec2 tex=recordUV/vec2(textureSize(tGloss,0));
    vec3 moment=(textureLod(tGloss,vec2(tex.x,1.-tex.y),0.).rgb*255.-128.)*(1./48.);
    float contrast=dot(moment,n-normalize(N));
    float presence=smoothstep(.001,.027,light.g);
    if(office>.5&&failure>.0)presence*=smoothstep(.21,.93,activePower);
    light*=1.+presence*incidentResponse*clamp(contrast,-.49,.61);
  }
  vec3 directSpec=vec3(0.);
  if(gloss>.04&&rough<.815&&dot(light,vec3(.3))>.006&&clay<.5&&(!paved||slab)){
    vec4 ids=lamps;
    if(slab){
      vec3 reflected=reflect(-V,n);
      vec2 stepXZ=reflected.xz/max(.14,reflected.y);
      ids=vec4(reflectedPair(p.xz+stepXZ*2.806,0),reflectedPair(p.xz+stepXZ*2.335,1));
    }
    directSpec=glint(int(ids.x),p,n,V,rough,gloss,slab)+glint(int(ids.y),p,n,V,rough,gloss,slab);
    if(quality>.4)directSpec+=glint(int(ids.z),p,n,V,rough,gloss,slab)+glint(int(ids.w)&1023,p,n,V,rough,gloss,slab);
    if(!slab)directSpec*=smoothstep(.004,mix(.34,.096,pipeResponse),light.g);
    if(m==BRASS_ID)directSpec*=vec3(1.,.705,.406);
  }
  // Small Fresnel return and a rough environment hemisphere. No dynamic
  // cubemap draws in the office, or when an adjoining floor is dormant.
  vec3 R=reflect(-V,n);
  float rim=pow(1.-NoV,4.);
  float steel=(m==STEEL_ID||m==BRASS_ID||m==MIRROR_ID)?1.:0.;
  float envY=mix(R.y,reflect(-V,normalize(N)).y,rough*.64);
  float radius=.133+.87*rough;
  float band=.29+.155*envY+.351*smoothstep(.32-radius,.32+radius,envY)+.118*smoothstep(-.2-radius,-.2+radius,envY);
  float floorBand=1.-smoothstep(.0,.02+.27*rough,abs(envY+.15));
  band*=1.-.51*floorBand;
  band+=.101*smoothstep(.33,.88,R.x)*(.5+.5*R.y);
  vec3 shine=light*band*(.035+.129*rim+steel*.476)*(1.-rough);
  if(steel>.1)shine*=1./(1.+.24*light);
  int bay=int(lamps.w)>>10;
  if(bay>0&&clay<.5&&rough<.77)shine=reflectedRoom(bay,p,R,rough,shine,light,activePower,steel,rim);
  ${lunarHemisphere}
  ${lunarFilm}
  if(m==BRASS_ID)shine*=vec3(1.03,.673,.328);
  vec3 objectColor=color*(1.-steel*.71);
  ${polished}
  if(m==BRASS_ID&&kind.w>1.5&&clay<.5){
    // A fixed escutcheon sees its own shade a handspan away. The room
    // capture is too far to see this reflection parallax. Intersect a
    // widened specular ray with the sewn cone, keeping its two open ends.
    vec4 source=texelFetch(tSources,ivec2(int(lamps.w)&1023,0),0);
    vec3 toward=source.xyz-p;
    float reach=max(.0,dot(R,toward));
    vec3 tip=R*reach-toward;
    float radius=mix(${wallLamp.hem},${wallLamp.hem*wallLamp.taper},sat(tip.y/${wallLamp.height}+.5));
    float miss=max(length(tip.xz)-radius,abs(tip.y)-${.5*wallLamp.height});
    float blur=.003+rough*rough*(.059+1.28*reach);
    float shape=1.-smoothstep(-blur,blur,miss);
    float coverage=smoothstep(.026,.129,reach)*smoothstep(-.018,.031,dot(n,toward));
    // Oil on the stamped steps remains darker than the exposed brass.
    // Differentiate successive lines of turning on the arm and the nut
    // in world millimetres. Do not modulate the surrounding plaster.
    float salt=grainAt(q*vec2(.324,.512),sx*vec2(.324,.512),sy*vec2(.324,.512));
    float cut=grainAt(q*vec2(.051,2.74),sx*vec2(.051,2.74),sy*vec2(.051,2.74));
    float patina=sat(.439+wide*.92+.391*salt-.259*fibre+1.13*(rough-.28));
    float buff=(1.-.64*patina)*(.933+.23*cut+.22*fibre);
    vec3 tint=mix(vec3(.892,.717,.399),vec3(.139,.109,.072),patina);
    float dim=activePower*min(1.,source.w*118.)/(1.+98.*blur*blur);
    vec3 glossLobe=tint*(dim*shape*coverage)*vec3(.586,.376,.188);
    // The metal reflects the lamp, it does not radiate like the cloth.
    directSpec=(glossLobe+.624*directSpec)*buff;
    shine*=.717*buff;
    objectColor*=(.232+.14*buff)*(1.-.49*patina);
  }
  ${returnLight}
  if(actorWeight>0.&&n.y>.1){
    vec2 q=p.xz-actor.xz;
    // Indirect light occluded by the body is independent of which
    // fluorescents still reach the floor. Preserve it when a lamp fails.
    // The two smaller, moving contact lobes follow the soles separately.
    float height=abs(p.y-actor.y);
    light*=1.-.516*exp(-dot(q,q)*4.1)*actorWeight*exp(-height*5.);
  }
  float lens=smoothstep(.836,.998,dot(-V,torchDir));
  vec3 key=vec3(.84,.925,1.)*torch*(lens*lens+.095*lens)*max(0.,dot(n,V))*2.95/(.86+distanceToEye*distanceToEye*.6);
  if(castOn>.0){
    vec2 r=p.xz-actor.xz;
    if(dot(r,r)<32.){
      vec3 loss=blockedLight(worldP,normalize(N))*castOn*(1.-smoothstep(21.,32.,dot(r,r)));
      directSpec*=1.-.6*min(1.,loss.g/max(.001,light.g));
      light-=min(.814*light,loss);
    }
    // Preserve the aim and metering of the broad camera beam as the
    // pursuer enters view. Its occlusion starts at the handheld emitter.
    if(grip.w>.0&&torch>.0&&lens>.0)key*=1.-.975*castAt(3,worldP)*castOn*grip.w;
  }
  vec3 result=objectColor*(light+key+.0018)+directSpec+shine+glow+emission*color*outputPower;
  if(stain>.005&&office>.5){
    float falloff=(1.-smoothstep(12.56,14.45,abs(p.x-7.5)))*(1.-smoothstep(4.32,5.7,abs(p.z-1.2)));
    result=mix(result,result*vec3(1.26,.32,.187),stain*.88*falloff);
  }
  // A moving photographer in the hotel mirror also interrupts floor bounce.
  if(cameraFoot.w>.0&&n.y>.67&&abs(worldP.y-cameraFoot.y)<.042){
    vec2 v=worldP.xz-cameraFoot.xz;
    result*=1.-.49*exp(-dot(v,v)*5.82);
  }
  if(cartZ>.0&&n.y>.67&&abs(p.y)<.025){
    vec2 v=p.xz-vec2(1.769,cartZ);
    float tread=length(abs(v)-vec2(.242,.491));
    vec2 foot=max(abs(v)-vec2(.274,.527),vec2(0.));
    result*=(1.-.62*exp(-dot(foot,foot)*24.))*(1.-.66*exp(-tread*tread*216.));
  }
  if(underwater>.0){
    float depth=max(0.,-localEye.y-.19);
    vec3 trans=exp(-vec3(.235,.095,.076)*distanceToEye);
    float sky=smoothstep(-.69,.77,-V.y);
    vec2 transport=localEye.xz+vec2(.165,.33)*localEye.y-(V.xz+vec2(.23,.42)*V.y)*min(distanceToEye,14.)*.55;
    float shaft=texture2D(tFlow,.099*transport+.0041*time).b;
    vec3 waterRadiance=vec3(.018,.087,.114)*(.48+.78*sky)*(.872+.41*shaft);
    result=mix(waterRadiance,result,trans);
    result*=exp(-vec3(.083,.047,.036)*depth);
    result+=key*objectColor*.54*exp(-.08*distanceToEye);
  }
  if(stone&&polish>.001&&clay<.5){
    vec4 proj=courtPV*vec4(worldP,1.);
    vec2 uv=.5+.5*proj.xy/proj.w;
    vec4 edges=courtEdges*vec4(uv,1.,0.);
    float dist=min(min(edges.x,edges.y),min(edges.z,edges.w));
    float guard=(quality>.5?.0045:.009);
    vec2 wav=vec2(grime(q*.421),grime(q*.521+4.321));
    float polishFilm=smoothstep(.117,.41,rough);
    float ripple=.35+.65*polishFilm;
    vec2 jitter=(wav*vec2(.0048,.0112)+.00143*variation)*ripple;
    float spread=(.00134+.0175*rough*rough)*mix(.91,1.23,1.-NoV);
    float margin=sat((dist-guard)/(length(jitter)+spread*2.));
    uv+=jitter*margin;spread*=margin;
    vec2 u=vec2(.946,.324)*spread,v=vec2(-u.y,u.x);
    vec3 reflected=texture2D(tFlow,uv).rgb*3.;
    reflected+=texture2D(tFlow,uv+u).rgb+texture2D(tFlow,uv-u).rgb;
    reflected+=texture2D(tFlow,uv+v).rgb+texture2D(tFlow,uv-v).rgb;
    if(quality>.5){
      u*=1.37;v*=1.37;
      reflected+=texture2D(tFlow,uv+u+v).rgb+texture2D(tFlow,uv-u-v).rgb;
      reflected+=texture2D(tFlow,uv+u-v).rgb+texture2D(tFlow,uv-u+v).rgb;
    }
    reflected/=quality>.5?11.:7.;
    float F=(.067+.437*pow(1.-NoV,3.61))*(1.24-.397*polishFilm);
    result=mix(result,reflected,polish*smoothstep(guard,guard+.004,dist)*F*clamp(1.22-rough,.34,1.));
  }
  if(m==MIRROR_ID&&realMirror>.5){
    // The sliding leaves are recessed relative to the two fixed mirrors.
    // Project the reflected direction, not an off-plane world position.
    // Otherwise the reflection runs out of texels along the viewport edge.
    vec4 proj=mirrorPV*vec4((worldP-cameraPosition)*vec3(1.,1.,-1.),0.);
    vec2 uv=proj.xy/proj.w*.5+.5;
    if(uv.x>.0&&uv.x<1.&&uv.y>.0&&uv.y<1.){
      vec3 reflected=texture2D(tMirror,uv+variation*.0007).rgb;
      vec3 silver=reflected*vec3(.79,.853,.825)*(1.+.057*wide);
      result=mix(silver,result,clamp(.055+.125*wear+.025*fibre,.03,.19));
    }
  }
  if(m==GLASS_ID){
    vec2 streak=vec2(.115,.013);
    float dirt=clamp(.35+wide+grainAt(q*streak,sx*streak,sy*streak)*.62,.0,1.);
    float edgeDirt=trim.w>0.?1.-smoothstep(.013,.106,toEdge+.017*wide):.0;
    // The front-facing sheet represents a pair of glass/air surfaces.
    // Sum the internal reflections of a parallel plate. The environment
    // and fluorescent terms already contain a single-interface Fresnel
    // factor. Straight-alpha blending must not attenuate this light twice.
    float F=.042+.958*rim*(1.-NoV);
    float pane=2.*F/(1.+F);
    float haze=(.029+.092*dirt+.091*edgeDirt)*(1.-pane);
    opacity=pane+haze;
    vec3 dust=light*(color*.26+vec3(.105,.139,.147)*band)*haze;
    vec3 reflected=shine*min(2.12,pane/(.039+.69*rim))
      +directSpec*min(2.36,pane/(.035+.208*rim));
    if(kind.w>1.5&&boxRow>=0.&&clay<.5){
      // Trace both interfaces in one pass. A small portion of the field
      // comes from nearer furniture, which stays in the octahedral map.
      vec3 shell=farPanel(p,R,rough*.814)*activePower;
      float streaking=.14+.86*smoothstep(-.22,.32,wide+.178*fibre);
      dust+=light*vec3(.41,.445,.414)*haze*(.372+streaking);
      reflected=mix(reflected,shell*vec3(.952,.989,.977)*pane,quality>.5?.913:.969);
    }
    result=(dust+reflected*(1.-.61*haze))/opacity;
    if(office>.5&&realMirror>.0&&abs(p.z+.443)<.009&&abs(n.z)>.8&&p.y>1.1){
      vec4 proj=mirrorPV*vec4((worldP-cameraPosition)*vec3(1.,1.,-1.),0.);
      vec2 uv=proj.xy/proj.w*.5+.5;
      vec2 shift=vec2(variation.x*.00071+.0008*wide,variation.y*.0005);
      vec3 ref=texture2D(tMirror,clamp(uv+shift,.001,.999)).rgb;
      vec3 rear=texture2D(tMirror,clamp(uv+.004*R.xy+shift,.001,.999)).rgb;
      float glassR=.119+.53*pow(1.-NoV,3.);
      vec3 reflection=mix(ref,rear,.26)*vec3(.842,.947,.912);
      float haze=.016+.036*dirt+.041*edgeDirt;
      float alpha=min(.82,glassR+haze);
      vec3 coat=(reflection*glassR+light*vec3(.31,.348,.322)*haze)/alpha;
      result=mix(result,coat,realMirror);
      opacity=mix(opacity,alpha,realMirror);
    }
  }
  // The low salt layer offshore occupies the last tens of metres to
  // the breakwater. It never veils the interior or a nearby pier.
  if(coast>.0&&max(abs(p.x),abs(p.z))>18.){
    float travel=clamp((distanceToEye-12.)*.00248,0.,.187);
    result=mix(result,vec3(.017,.028,.042),travel);
  }
  if(kind.z<15.5&&underwater==.0)result=airPath(result,p,toEye,distanceToEye);
  gl_FragColor=vec4(max(result,vec3(0.)),opacity);
}`
export const value=<T>(v:T)=>({value:v})
export function finishesFor(zone:Zone,stock:Record<string,T.Texture>,map:T.Texture,prints:T.Texture,table:T.Texture,low:boolean){
  const u:Record<string,T.IUniform>={
    pixelAngle:value(new T.Vector2()),solar:value(0),sunStep:value(.025),returnBand:value(0),sunPV:value(new T.Matrix4()),courtPV:value(new T.Matrix4()),courtEdges:value(new T.Matrix4()),tGloss:value(stock.tNoise),tMirror:value(stock.tNoise),mirrorPV:value(new T.Matrix4()),realMirror:value(0),polish:value(0),apparent:value(1),basin:value(zone==='P−1'?1:zone==='00'?2:0),drain:value(0),
    tSite:value(stock.tNoise),site:value(new T.Vector4()),tFlow:value(stock.tNoise),tBanks:value(stock.tNoise),tLight:value(map),tPrint:value(prints),tSources:value(table),localFromWorld:value(new T.Matrix4()),
    cartZ:value(0),cameraFoot:value(new T.Vector4(0,0,0,0)),localEye:value(new T.Vector3()),portal:value(new T.Vector4(0,0,0,0)),branch:value(new Float32Array(10).fill(1)),copier:value(0),underwater:value(0),
    airLo:value(new T.Vector4()),airSpan:value(new T.Vector4()),extinction:value(0),
    boxRow:value(-1),boxMin:value(new T.Vector3()),boxMax:value(new T.Vector3()),
    passage:value(zone==='flights'?1:zone==='J'?2:0),
    hotel:value(zone==='H+2'),plant:value(zone==='B−2'),seamClosed:value(0),slabRow:value(0),paperRoll:value(new T.Vector3(.53,zone==='L0'?.746:.664,.63)),incidentResponse:value(low?0:1),gate08:value(0),coast:value(+(zone==='00')),clay:value(0),failure:value(0),time:value(0),stain:value(0),office:value(zone==='L0'?1:0),northWing:value(zone==='N+1'?1:0),backup:value(0),quality:value(low?0:1),
    ...practicalUniforms(stock.tNoise),...shadowUniforms(),actor:value(new T.Vector3()),actorWeight:value(0),torchDir:value(new T.Vector3()),torch:value(0),
  }
  for(const [k,v] of Object.entries(stock))u[k]=value(v)
  const solid=new T.ShaderMaterial({uniforms:u,vertexShader:vertex,fragmentShader:fragment,toneMapped:false})
  const glass=new T.ShaderMaterial({uniforms:u,vertexShader:vertex,fragmentShader:fragment,toneMapped:false,transparent:true,depthWrite:false})
  const view=new T.Vector4()
  glass.onBeforeRender=(renderer,scene,camera)=>{
    renderer.getCurrentViewport(view)
    const p=camera.projectionMatrix.elements
    u.pixelAngle.value.set(2/(p[0]*view.z),2/(p[5]*view.w))
  }
  return {u,solid,glass}
}
