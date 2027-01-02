import {Color} from 'three'
import {pendantFlux,pendantTint,opalOutput,portFlux,centreTrim,portTint} from './illumination'
import {ray,moonTint,moonIntensity} from './night'
import {moonBasin} from './apertures'
import {extinction00} from '../pools/data'

// The drawn tube approaches one pixel at the far sill. A single
// mirror sample then resolves the bright sky only once every few
// pixels. Integrate the change of the normal over the pixel square
// (variance 1/12) before selecting the captured specular lobe.
export const lunarCoverage=/* glsl */`
  float spread00=0.;
  if(basin>1.5&&clay<.5&&p.y<1.34&&p.y>-.69&&p.x>1.4&&
     (m==STEEL_ID||m==BRASS_ID||m==ENAMEL_ID||m==CERAMIC_ID||m==MARBLE_ID)){
    // On flat ledges use the fraction of the whole face spanned by
    // a sample. Even a 32 mm return can project to a quarter pixel.
    vec2 width=abs(ds)+abs(dt);
    float cusp=trim.w>.0?max(width.x,width.y)*.52:.0;
    spread00=min(1.48,max(cusp,arc00));
    float variance=spread00*spread00/12.;
    rough=sqrt(sqrt(rough*rough*rough*rough+variance));
  }
`

// The widest capture is 10x10 directions. A broader reflected cone
// converges to the local irradiance times Fresnel; retaining the sharp
// horizon of that capture would still strobe across a receding rail.
export const lunarHemisphere=/* glsl */`
  if(spread00>.0){
    float f0=.039+steel*.649;
    float gloss00=f0+(1.-f0)*rim*.24;
    float band00=.45+.52*smoothstep(-.52,.32,R.y);
    // A low disc is a small part of the reflected hemisphere. Its
    // irradiance belongs on the facing side of the tube only. Keeping
    // it in the diffuse fallback turns a subpixel rail into a white bar.
    vec3 sky00=light;
    if(steel>.5&&sunBeam>.0){
      float cosine=max(.0,dot(R,toward00));
      float glint00=pow(cosine,10.+86.*(1.-rough));
      sky00-=min(light,silver00*sunBeam)*(.78-.73*glint00);
    }
    vec3 hemi=sky00*(gloss00*band00);
    shine=mix(shine,hemi,smoothstep(.132,.56,spread00));
  }
`

const {l,r,t,b,level}=moonBasin
const fixed=(q:number)=>q.toFixed(7)
const opalColour=new Color(pendantTint).toArray().map(fixed).join(',')
const portScatter=new Color(portTint).multiplyScalar(portFlux).toArray().map(fixed).join(',')
const tint=new Color(moonTint).toArray().map(fixed).join(',')
// The arch and the printed sky are in room coordinates. The lens,
// reflected light and operator shadow live in the assembled world.
export const moonFrame=/* glsl */`
const vec3 toward00=vec3(${ray});
const vec3 source00=vec3(-toward00.z,toward00.y,toward00.x);
const vec3 silver00=vec3(${tint});
const vec3 sigma00=vec3(${extinction00});
const float datum00=${fixed(level)};
`


// The 101.6 mm underwater mosaics came from several firing batches.
// Fade the individual pieces when they occupy less than one pixel.
export const lunarGlaze=/* glsl */`
    if(moonPool&&m==POOLTILE_ID){
      float resolved=1.-smoothstep(.36,1.18,max(delta.x,delta.y));
      float kiln=hash(id.yx+vec2(7.3,19.1))-.5;
      float shade=.223*(variation-.5)+.061*kiln;
      color*=1.+resolved*(1.-joint)*(shade+vec3(.146,.051,-.126)*kiln);
      color*=vec3(1.,1.071,.888);
    }else if(basin>1.5&&n.y>.91&&p.y>-.004&&p.y<.045){
      vec2 d=abs(p.xz-vec2(7.2,-4.2625))-vec2(5.7,8.64);
      float distance=length(max(d,vec2(0.)));
      float byStair=min(length((p.xz-vec2(2.61,-12.9025))*vec2(.62,1.)),
                        length((p.xz-vec2(7.2,4.3775))*vec2(.54,1.)));
      float wick=.154*(1.-smoothstep(.0,.86,distance))+.21*(1.-smoothstep(.0,1.74,byStair));
      float salt=paperNoise(q*.833+.02*wide)-.51;
      float film=.284-.318*distance+wick+1.14*wide+.62*salt+.187*fibre;
      float wet=smoothstep(.0,.34,film)*(1.-smoothstep(.77,1.68,distance));
      wet*=1.-.84*joint;
      color*=1.-wet*vec3(.188,.146,.111);
      slope*=1.-.358*wet;
      rough=mix(rough,max(.105,.53*rough),wet);
      microBump*=1.-.76*wet;
      gloss*=1.+.54*wet;
      // Wet soles track the pool through the Waiting Room door.
      // The marble outside the heavily walked strip dries first.
      if(p.x< -1.3&&p.x> -8.6&&p.z> -1.4&&p.z<4.9){
        float run=-p.x-1.3;
        float width=abs(p.z-1.2375+.17*run)-.16*wide;
        float trail=(1.-smoothstep(.47,1.39,width))*(1.-smoothstep(.16,6.2,run));
        wet=trail*smoothstep(.0,.268,.127+1.02*wide+.46*salt+.091*fibre)*(1.-.86*joint);
        color*=1.-vec3(.248,.172,.121)*wet;
        rough=mix(rough,max(.105,.59*rough),wet);
        microBump*=1.-.76*wet;
      }
      film00=wet;
    }
`
export const lunarFilm=/* glsl */`
  if(film00>.001&&clay<.5&&p.x>=12.89&&p.x<13.81){
    // Only the narrow uninterrupted strip under the two pendant bowls.
    // Beyond its edge the piers cut this sight line. At shallow grazing
    // angles the rail occupies the projection instead. Integrate the
    // projected opal area with the glaze lobe, replacing the generic
    // rectangular glint where it underestimated that same luminaire.
    float z=p.z< -6.8113?-11.9089:-1.7137;
    vec3 lamp=vec3(13.108,2.855,z)-p;
    float extent=max(.0,dot(lamp,R));
    float sq=dot(lamp,lamp);
    float miss=max(.0,sq-extent*extent);
    float area=.197*.197*(.45+.55*sat(R.y));
    float blur=.01+rough*rough;
    float cone=area+sq*blur*blur;
    float image=area/cone*exp(-miss/cone);
    float f=.023+.83*pow(1.-NoV,5.);
    float valid=smoothstep(.085,.27,R.y)*smoothstep(.004,.068,light.r);
    float opal=z< -6.8?${fixed(opalOutput(pendantFlux[0]))}:${fixed(opalOutput(pendantFlux[1]))};
    vec3 dome=vec3(${opalColour})*(.84*opal*film00*f*image*valid*branch[9]);
    directSpec=max(directSpec,dome);
  }
  if(film00>.001&&sunBeam>.0&&clay<.5){
    // Align the water film with the real eastern disc in the local
    // frame. The separate direct mask already contains the penumbra
    // of the pier, the lower rail and the photographer.
    float width=.022+rough*rough;
    vec3 cone=R-toward00;
    float q2=dot(cone,cone)/(width*width);
    float mask=sat(sunBeam/(${fixed(moonIntensity)}*toward00.y));
    float f=.021+.83*pow(1.-NoV,5.);
    shine+=silver00*(mask*film00*f*.31/((1.+q2)*(1.+q2)));
  }
`

export const moonWater=/* glsl */`
${moonFrame}
// Chart folding and gutter widths exactly match waterApertures(). The
// same texture also stores the wall's reflected component in red.
vec2 aperture00(vec2 local,vec2 origin,vec3 world){
  vec2 uv=(local-vec2(${fixed(l)},${fixed(t)}))/vec2(${fixed(r-l)},${fixed(b-t)});
  if(any(lessThan(uv,vec2(.0)))||any(greaterThan(uv,vec2(1.))))return vec2(.0);
  vec2 q=uv*vec2(510.,320.);
  float fold=min(3.,floor(q.y/80.));
  q+=vec2(512.,-80.)*fold+1.;
  vec2 rays=textureLod(tLight,vec2(.0,1.-returnBand)+q/vec2(textureSize(tLight,0)),0.).gb;
  vec2 d=local-origin;
  rays.x-=eclipse(rays.x,world+vec3(-d.y,.0,d.x));
  return vec2(max(.0,rays.x),rays.y*rays.y);
}
// The nearest recessed flood lights one side of the pool. Its beam
// points inward and below the surface. Sampling along the refracted
// eye ray avoids a circular patch glued to the surface.
float flood00(vec3 toLamp,float side){
  float dist2=dot(toLamp,toLamp);
  float a=(side*toLamp.x+.591*toLamp.y)*inversesqrt(1.34928*dist2+.016);
  float lobe=max(.0,a);
  return lobe*(.14+2.58*lobe*lobe*lobe*lobe)/(.168+dist2);
}
vec3 transmit00(vec3 bed,vec3 ray,float path,vec2 here,vec3 world,vec2 win){
  vec3 wet=-refract(-source00,vec3(.0,1.,.0),.7502);
  float ratio=-ray.y/wet.y;
  vec2 reach=ray.xz+wet.xz*ratio;
  vec2 march=vec2(reach.y,-reach.x)*path;
  // Interleave two half-intervals. Cabling, the coping and stair
  // rails can cut the light before it enters the water volume.
  float first=aperture00(here+march*.25,here,world).x;
  float last=aperture00(here+march*.75,here,world).x;
  vec3 span=exp(-sigma00*(1.+ratio)*path*.25);
  vec3 lunar=span*(first+last*span*span)*silver00*(${fixed(moonIntensity)}*.0108*path);
  vec3 transit=vec3(ray.z,ray.y,-ray.x)*path;
  vec3 at=vec3(here.x,datum00,here.y);
  vec3 mid=at+transit*.5;
  float side=mid.x<7.2?-1.:1.;
  float station=clamp(floor((mid.z+4.2625)/6.14+.5),-1.,1.);
  vec3 lamp=vec3(7.2+side*5.568,-.384,-4.2625+6.14*station);
  vec3 d=lamp-mid;
  float amount=flood00(d+transit*.223,side)+flood00(d-transit*.223,side);
  vec3 haze=vec3(.0017,.0049,.0053)+vec3(.009,.047,.061)*win.y;
  vec3 lampLight=vec3(${portScatter})*(.056*amount*mix(${fixed(centreTrim)},1.,abs(station)));
  vec3 pass=exp(-sigma00*path);
  return bed*pass+lunar+(1.-pass)/sigma00*(haze+lampLight);
}
vec3 glance00(vec3 direction,vec2 visible,vec3 reflected,float fresnel){
  // A projected moon already in the planar return needs no second
  // disc. Recover only the subpixel lobe missed by the reduced target.
  float cosine=sat(dot(direction,source00));
  float sharp=1.5*pow(cosine,1950.)+.116*pow(cosine,247.);
  float exposed=1.-smoothstep(.105,.62,max(reflected.g,reflected.b));
  return vec3(.697,.826,1.)*(visible.x*sharp*exposed*fresnel);
}
`
