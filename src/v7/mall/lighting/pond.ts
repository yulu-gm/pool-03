import { pond } from '../concourse/basin'
import { sun } from './daylight'

// Same surface normal for refraction of the mosaic and reflection of
// the lantern. Disturbance begins at the actual leaking union.
const ripples=/* glsl */ `
uniform vec3 splash;
const float level=${pond.y};
float radius8(vec2 q){
  vec2 p=abs(q);
  return max(p.x,p.y)+.41421356*min(p.x,p.y);
}
// Fold the octagon onto one union. This is shared by the stain on the
// tiles, the capillary ring and the bronze crossing the waterline.
vec2 jointOffset(vec2 q){
  vec2 p=abs(q);
  vec2 axial=vec2(min(p.x,p.y),max(p.x,p.y));
  vec2 diagonal=vec2(axial.y-axial.x,axial.y+axial.x)*.70710678;
  return (axial.x<diagonal.x?axial:diagonal)-vec2(0.,1.76);
}
vec3 ripples(vec2 p,bool upper){
  vec2 q=p-vec2(-10.15,5.95);
  vec2 drift=grit(q*.58+time*vec2(-.012,.007)).rg;
  vec2 current=vec2(sin(dot(q,vec2(17.3,9.7))+time*1.34+drift.g),
                    sin(dot(q,vec2(-4.3,12.1))-time*1.1+drift.r));
  vec2 slope=.083*drift+.015*current+.019*grit(q*1.973+.15*drift+time*vec2(.016,.009)).rg;
  float t=splash.z, shine=0.;
  if(!upper && t>=0. && t<2.67){
    vec2 d=p-splash.xy;
    float r=length(d), x=r-.53*t+min(t,.5)*.021*drift.g;
    float envelope=smoothstep(-.207,-.116,x)*(1.-smoothstep(-.015,.031,x));
    float amplitude=envelope*exp(-1.19*t)*smoothstep(.0,.051,t);
    float crest=cos(x*97.+.68*t);
    float wave=crest*.207+sin(x*155.+1.57*t)*.066;
    vec2 radial=d/max(r,.005);
    slope+=radial*amplitude*wave;
    // Only the facets turned towards the roof catch a bright glint.
    // Other arcs remain visible through refraction of the mosaic below.
    float sunward=smoothstep(-.47,.93,dot(radial,normalize(vec2(${sun.x},${sun.z})))+drift.r);
    shine=amplitude*((.061+.232*sunward)*pow(max(.0,crest),4.)-.081*sin(97.*x))
      +.58*exp(-17.*t-36.*r);
  }
  return vec3(slope,shine);
}
`

// Dye, lime scale and wear are evaluated in metres, relative to the
// actual nozzle ring and coping. No texture is projected on other floors.
export const weathering=ripples+/* glsl */ `
vec2 submerged(vec2 tile, vec3 v){
  vec2 q=P.xz-vec2(-10.15,5.95);
  if(P.y<.131||P.y>.133||v.y<.05||radius8(q)>2.798)return tile;
  float depth=level-P.y;
  vec2 entry=v.xz*depth/max(.26,v.y);
  vec2 slope=ripples(P.xz+entry,false).xy;
  vec3 n=normalize(vec3(slope.x,1.,slope.y));
  vec3 ray=refract(-v,n,1./1.333);
  return tile+entry+ray.xz*(depth/max(.41,-ray.y));
}
void basinFinish(int m, vec3 g, float fleck, inout vec3 base, inout float gloss, inout float rough){
  vec2 q=P.xz-vec2(-10.15,5.95);
  float r=radius8(q);
  if(r>3.81||P.y<.028||P.y>1.48)return;
  // The shallow pool has withdrawn from the green band of mosaic.
  vec2 u=vec2(q.x+q.y*.571,q.y-q.x*.77);
  vec3 grain=grit(u*1.471+vec2(.149*g.r,.32*P.y));
  float mixage=g.r+.62*grain.r+.251*fleck;
  float corrosion=smoothstep(-.21,.32,mixage);
  if(m==M_mosaic){
    float y=P.y+.031*mixage+.002*fleck;
    float former=smoothstep(.288,.31,y)*(1.-smoothstep(.322,.353,y));
    float waterline=smoothstep(-.019,.0,y-level)*(1.-smoothstep(.006,.044,y-level));
    float wet=1.-smoothstep(.0,.049,y-level);
    float scale=sat(.866*former+.612*waterline)*smoothstep(-.031,.416,grain.g+.322*fleck+.137);
    // Iron oxides leach out of the old brass union onto the low tiles.
    vec2 nozzle=jointOffset(q);
    float plume=length((nozzle+vec2(.033*mixage,.05+.057*g.g))*vec2(1.14,.64));
    float rust=1.-smoothstep(.047,.234,plume-.042*corrosion);
    float edge=1.-smoothstep(.032,.268,min(abs(r-2.786),abs(r-.671))+.08*mixage);
    base*=1.-.29*wet-.14*corrosion-.28*wet*(edge+.29*mixage);
    base=mix(base,vec3(.157,.087,.043),rust*(.28+.53*corrosion)*wet);
    base=mix(base,vec3(.374,.368,.268),scale*.53);
    base*=1.-.19*waterline*(1.-scale);
    // Slight mottling as the light crosses six centimetres of water.
    vec2 drift=grit(q*.48+vec2(.003,.014)*time).rg;
    float caustic=grit(q*1.14+drift*.17-vec2(.009,.0023)*time).r;
    base*=1.+wet*(.34*caustic+.33*line(caustic,.035)*max(.0,drift.x+.096));
    gloss*=1.-.72*wet;
  }else if(m==M_stone){
    float lip=smoothstep(.477,.553,P.y)*(1.-smoothstep(.58,.615,P.y));
    float edge=smoothstep(3.066,3.119,r)+1.-smoothstep(2.784,2.84,r);
    float wear=smoothstep(.11,.443,mixage+.25*grain.g);
    float drip=streaks(vec2(u.x+grain.r*.031,P.y));
    float bleed=(.166+.58*drip)*smoothstep(.39,.54,P.y)*(1.-smoothstep(.52,.607,P.y));
    float blot=lip*sat(edge)*smoothstep(.14,.458,g.g+.26*fleck+.57*grain.r);
    base*=1.-.16*wear-.13*bleed-.32*blot;
    base*=mix(vec3(1.),vec3(.795,.693,.46),.29*wear+.43*blot);
    gloss+=.031*lip*(1.-.77*wear);
    rough-=.49*lip;
  }else if(m==M_brass&&r<2.85){
    float exposed=1.-smoothstep(.134,.41,P.y+.184*mixage);
    float oxidised=sat(.37*corrosion+.64*exposed);
    base=mix(base,vec3(.042,.113,.084),.77*oxidised);
    gloss*=1.-.79*oxidised;
    rough+=.75*oxidised;
    float low=1.-smoothstep(level-.012,level+.013,P.y);
    float tide=1.-smoothstep(.002,.011,abs(P.y-level-.012+mixage*.009));
    base=mix(base*mix(vec3(1.),vec3(.41,.63,.69),low),vec3(.26,.263,.177),tide*.44);
    rough-=.77*low;
    gloss+=.048*low;
  }
}
`

export const residualWater=ripples+/* glsl */ `
uniform mat4 detailVP;
uniform sampler2D tDetail;
uniform float wet;
vec4 surface(vec3 view, float dark){
  vec2 q=P.xz-vec2(-10.15,5.95);
  vec2 w=abs(q);
  bool upper=P.y>.7;
  float r=radius8(q);
  float rim=abs((upper?.946:2.795)-r);
  float foot=upper ? abs(length(w)-.185) : abs(r-.69);
  float meniscus=1.-smoothstep(.003,.022,min(foot,rim));
  vec2 axis=sign(q)*step(w.yx,w)+.41421356*sign(q)*step(w,w.yx);
  vec2 tee=jointOffset(q);
  float capillary=upper?0.:1.-smoothstep(.043,.067,length(tee));
  vec2 normal=normalize(q+vec2(.00001));
  vec2 radial=q-1.76*normalize(round(normal*1.22));
  vec3 wave=ripples(P.xz,upper);
  vec2 slope=wave.xy+axis*meniscus*(foot<rim?.29:-.29)+
    normalize(radial+vec2(.0001))*capillary*.38;
  float shine=wave.z+(meniscus+capillary)*(.056+.214*sat(.47+3.4*slope.x));
  vec3 n=normalize(vec3(slope.x,1.,slope.y));
  float facing=sat(dot(n,view));
  float edge=pow(1.-facing,5.);
  vec3 ray=reflect(-view,n);
  vec3 ref=reflected(P+n*.037,ray,.41);
  if(!upper && wet>.0){
    vec4 proj=detailVP*vec4(P+plate+ray*mix(3.2,8.,facing),1.);
    vec2 at=.5+.5*proj.xy/max(.0001,proj.w);
    float visible=1.-smoothstep(.445,.498,max(abs(at.x-.5),abs(at.y-.5)));
    ref=mix(ref,textureLod(tDetail,at,.34).rgb,visible*wet);
  }
  // Fresnel and attenuation are separate. A sunlit roof has a visible
  // image over the dark bottom even when looking almost straight down.
  float f=.083+.83*edge+.09*sq(1.-facing);
  float opacity=sat(.218+.148*(1.-facing)+f+.126*(meniscus+capillary)+max(.0,-wave.z));
  vec3 light=ref*(f/opacity)+vec3(.008,.044,.051)*(1.-edge)+vec3(.72,.91,1.)*shine;
  light*=1.-.61*dark;
  if(clay>.5)return vec4(vec3(.33),.28);
  return vec4(air(max(light,vec3(.0)),dark),opacity);
}
`
