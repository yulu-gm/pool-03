import {washFilm,washOptics} from './lock-finish'

// Room-side finishes for the pool wing. Distances and wear widths in metres.
export const lensCover=/* glsl */`
      // A sealed 197 × 1222 mm prismatic lens. The two fluorescent
      // tubes sit behind it, with a dead zone at each porcelain holder.
      vec2 face=(st-.5)*trim.xy;
      vec2 pixel=abs(ds*trim.xy)+abs(dt*trim.xy);
      float diameter=abs(face.x);
      float ray=dot(V,normalize((dx*dt.y-dy*ds.y)*sign(ds.x*dt.y-ds.y*dt.x)+vec3(1.e-16)));
      float pair=abs(face.x-.012*ray)-.044;
      float core=exp(-pair*pair/(.00082+.106*pixel.x*pixel.x));
      float groove=stripe(face.x/.0062,.114,pixel.x/.0062);
      float lip=1.-smoothstep(.090,.098,diameter);
      float end=1.-smoothstep(.487,.608,abs(face.y));
      float lens=.165+(.394+.832*core)*end*lip;
      float socket=smoothstep(.571,.609,abs(face.y));
      color*=lens*(1.-.221*groove)*(1.-.825*socket);
      color*=mix(vec3(1.),vec3(1.,.895,.69),.057+.6*socket+.128*fibre);
`
export const poolGlass=/* glsl */`
      if(basin==1.){
        // The diffuse outer sky falls toward the parapet. Its blurred
        // horizon changes with eye height. Drying marks on the room-side
        // glass stay put while the sky moves behind them.
        float skirt=1.-smoothstep(-.104,.102,-V.y+.037*(p.y-2.)+.061*haze);
        float wash=grime(film*vec2(3.25,.245)+.311)*.328+fogging;
        float base=1.-smoothstep(.0,.26,recess+.076*wash);
        float scale=smoothstep(.059,.317,wash*.362+.26*base);
        vec3 lower=mix(vec3(.281,.346,.341),vec3(.684,.697,.634),.48+.47*haze);
        float lowSky=roof?.07:skirt;
        sky=mix(sky,lower,lowSky*.818);
        sky*=vec3(1.052,1.026,1.)*(.886-.16*scale-.165*base);
        // The sun casts a warm shaft through the clear centre.
        // A stained putty edge scatters nearly all of the core.
        sun*=1.-.618*gasket;
      }
`
// The three south openings are visible from the railings inside the
// arcade. Analytically integrate the width of a rough reflection over
// the actual glazing. At a grazing angle a point highlight would alias.
export const fenestration=/* glsl */`
${washOptics}
vec3 southWindow(vec3 p,vec3 R,float rough,float NoV){
  if(R.z<.001)return vec3(0.);
  float w=(17.358-p.z)/R.z;
  vec2 hit=p.xy+R.xy*w;
  float blur=max(.015,w*(rough*rough+.006));
  float period=5.5866667;
  float pane=clamp(floor((hit.x-17.58)/period),.0,2.);
  vec2 off=hit-vec2(20.3733333+pane*period,2.535);
  vec2 halfSize=vec2(2.544,1.432);
  vec2 integral=.5*(tail(off+halfSize,blur*blur)-tail(off-halfSize,blur*blur));
  vec2 rail=vec2(abs(off.x)-.86778,off.y-.46629);
  vec2 bar=.5*(tail(rail+vec2(.032,.029),blur*blur)-tail(rail-vec2(.032,.029),blur*blur));
  float visible=integral.x*integral.y*(1.-bar.x)*(1.-bar.y);
  return vec3(.81,.924,.978)*visible*smoothstep(.003,.091,R.z)*(.77+.39*pow(1.-NoV,4.));
}
`
export const polished=/* glsl */`
  ${washFilm}
  if(basin==1.&&p.x>=17.13&&p.x<34.996&&p.z>=-1.58&&p.z<=15.94&&p.y>-.1&&p.y<1.47&&m==STEEL_ID&&clay<.5){
    // Drawn and polished stainless. Its reflected pool is darker below
    // the horizon. Weak probes remain useful on the cylindrical back.
    float rubbed=1.-smoothstep(.282,.405,rough);
    float submerged=1.-smoothstep(-.055,.016,p.y);
    float aperture=smoothstep(.006,.079,light.g)*(1.-submerged);
    vec3 bright=southWindow(p,R,rough,NoV);
    vec3 shade=mix(vec3(.27,.41,.48),vec3(.73,.806,.84),smoothstep(-.099,.133,R.y));
    shine*=mix(vec3(1.),shade,rubbed);
    shine+=bright*aperture*rubbed;
    directSpec*=1.-.44*rubbed;
    objectColor*=1.-.754*rubbed;
  }
`
