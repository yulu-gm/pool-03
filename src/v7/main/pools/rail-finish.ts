import {drawdown,waters,type Tank} from './data'

function bounds(key:Tank){
  const {l,r,t,b}=waters[key]
  return [(l+r)/2,(t+b)/2,(r-l)/2,(b-t)/2].map(v=>v.toFixed(5)).join(',')
}

// Rectangular lites seen by a 44–48 mm stainless tube. Work in the local
// P−1 frame with the same curbs, wall planes and sills as the survey. The
// reflected image is integrated over a finite angular lobe, including the
// pixel footprint on the tube. No screen-space history or extra pass.
export const railOptics=/* glsl */`
float lightRail(vec3 p,vec3 R,float width,int room){
  vec2 offset,span,bar,frame;
  float t,visibility=1.;
  if(room==1){
    // 01. A ray from the lower flight must clear the concrete landing.
    if(R.x<.054)return .0;
    float edge=p.y+max(.0,6.65-p.x)*R.y/R.x;
    if(edge<2.56)return .0;
    visibility=smoothstep(2.56,2.78,edge);
    t=(14.57-p.x)/R.x;
    vec2 h=p.zy+t*R.zy;
    offset=h-vec2(h.x< -11.52?-14.4:-8.64,3.962);
    span=vec2(2.284,.799);
    bar=vec2(mod(offset.x+.39,.78)-.39,offset.y-.257);
    frame=vec2(.039,.031);
  }else if(room==2){
    // 02. The well is narrower at the soffit than the visible sky.
    if(R.y<.067)return .0;
    t=(4.894-p.y)/R.y;
    offset=p.xz+t*R.xz-vec2(2.93,.0);
    span=vec2(4.812,1.789);
    bar=vec2(mod(offset.x+.81833,1.63667)-.81833,offset.y);
    frame=vec2(.0715,.0635);
  }else if(room==8){
    if(R.y<.15)return .0;
    t=(11.076-p.y)/R.y;
    vec2 h=p.xz+t*R.xz+vec2(20.9,37.08);
    float bay=clamp(round((h.y-2.67)/6.32),-3.,2.);
    offset=vec2(abs(h.x)-7.,h.y-(6.32*bay+2.67));
    span=vec2(1.395,2.12);
    bar=vec2(0.,mod(offset.y+.552,1.104)-.552);
    frame=vec2(0.,.052);
  }else{
    if(R.z<.082)return .0;
    t=(17.358-p.z)/R.z;
    vec2 h=p.xy+t*R.xy;
    float bay=clamp(floor((h.x+37.4)/5.28),.0,5.);
    offset=h-vec2(-34.76+5.28*bay,3.241);
    span=vec2(2.282,.69);
    bar=vec2(abs(offset.x)-.77933,offset.y-.233);
    frame=vec2(.035,.031);
  }
  float r=max(.012,width*t);
  vec2 pane=.5*(tail(offset+span,r*r)-tail(offset-span,r*r));
  vec2 mask=.5*(tail(bar+frame,r*r)-tail(bar-frame,r*r));
  return visibility*pane.x*pane.y*(1.-mask.x)*(1.-mask.y);
}

// Trace to the coping first. Its dark overflow grid interrupts the much
// brighter return from the wet porcelain. The tank occupies only the
// inner half-space and the muted dye in a drained 02 reveals the risers.
vec3 deckRail(vec3 p,vec3 R,float width,int room){
  float dy=max(.071,-R.y);
  vec3 tile=vec3(.092,.131,.129);
  if(room==1||room==25){
    // A guard at the stair sees white glazed risers on the inside
    // and the dark service pocket on the other side.
    if(room==1){
      float t=max(.0,p.y-2.695)/dy;
      vec2 deck=p.xz+t*R.xz;
      float lower=max(.0,1.23-abs(p.z+13.14));
      float drift=R.z*sign(p.z+13.14);
      float w=.09+width;
      float hole=smoothstep(-w,w,drift-.09-lower);
      float access=smoothstep(6.65-w,6.65+w,deck.x);
      float gap=smoothstep(-14.4-w,-14.4+w,deck.y);
      tile*=mix(1.-.856*hole,1.-.792*gap*(1.-access),smoothstep(2.65,3.1,p.y));
    }else tile*=.35+.67*smoothstep(-.37,.27,R.z);
    return tile;
  }
  vec4 tank=room==3?vec4(${bounds('sun')}):
            room==2?vec4(${bounds('well')}):vec4(${bounds('abyss')});
  float t=max(p.y,.0)/dy;
  vec2 hit=abs(p.xz+R.xz*t-tank.xy)-tank.zw;
  float bank=max(hit.x,hit.y);
  float w=.019+t*width/dy;
  float wet=(1.-smoothstep(-w,w,bank));
  float rib=smoothstep(.208-w,.208+w,bank)-smoothstep(.493-w,.493+w,bank);
  float cap=1.-smoothstep(.197-w,.197+w,bank);
  vec3 pool=vec3(.017,.155,.216);
  if(room==3){
    tile*=.27+1.09*smoothstep(-.31,2.34,p.z);
    pool*=.46+1.28*smoothstep(-.09,.59,R.z);
    // Near the 03 flight, a downward ray sees the pale submerged
    // treads and their 75 mm darker noses, not another deep blue bed.
    if(p.x<20.&&p.z<3.1){
      vec2 h=p.xz+(p.y-(${waters.sun.level}))*R.xz/dy;
      vec2 edge=abs(h-vec2(18.4,1.13))-vec2(1.008,1.65);
      float steps=1.-smoothstep(-w,w,max(edge.x,edge.y));
      float tread=stripe((h.y+.39)/.33,.114,(2.*w)/.33);
      pool=mix(pool,vec3(.093,.179,.176)*(1.-.71*tread),steps);
    }
  }else if(room==2)pool=mix(pool,vec3(.032,.063,.068),drain);
  else pool*=.41+.96*smoothstep(-.48,.21,-R.z);
  return mix(tile*(1.+.51*cap-.716*rib),pool,wet);
}

// The operator, a nearby dark vertical obstruction in a curved mirror.
// Integrate the angle subtended by the body and stop at the foot.
float cameraRail(vec3 p,vec3 R,float width){
  vec2 to=localEye.xz-p.xz;
  float t=dot(R.xz,to)/max(.001,dot(R.xz,R.xz));
  float below=localEye.y-(p.y+t*R.y);
  float radius=.107+.122*smoothstep(.031,.394,below);
  vec2 d=vec2(length(to-R.xz*t)-radius,abs(below-.665)-.787);
  float w=.084+abs(t)*width;
  return (1.-smoothstep(-w,w,max(d.x,d.y)))*smoothstep(.0,.133,t);
}
`

export const railFilm=/* glsl */`
  float railArc=basin==1.?min(1.55,length(fwidth(normalize(N)))):.0;
  if(basin==1.&&clay<.5&&m==STEEL_ID&&base.a<.308&&!printed){
    int room=0;
    if(p.x>17.13&&p.x<35.17&&p.z> -1.58&&p.z<15.94&&p.y<1.47)room=3;
    else if(p.x> -5.13&&p.x<12.4&&abs(p.z)<4.1&&p.y<1.25)room=2;
    else if(p.x> -4.12&&p.x<13.44&&p.z> -17.04&&p.z< -11.1&&p.y>.059&&p.y<3.85)room=1;
    else if(p.x> -34.38&&p.x< -6.018&&p.z> -3.78&&p.z<5.91&&p.y<1.42)room=25;
    else if(p.z< -19.89&&p.z> -54.11&&p.x< -8.&&p.x> -33.9&&p.y<1.25)room=8;
    float top=room==3?${waters.sun.level}:room==2?${waters.well.level}-${drawdown}*drain:room==8?${waters.abyss.level}:-3.;
    if(room!=0&&p.y>top){
      float spread=sqrt(rough*rough*rough*rough+railArc*railArc/12.);
      float width=max(.028,.009+.89*spread);
      float coarse=smoothstep(.133,.61,railArc);
      float polished=1.-smoothstep(.28,.414,rough);
      vec3 sky;
      if(room==3)sky=southWindow(p,R,sqrt(width),NoV);
      else sky=vec3(.684,.762,.834)*lightRail(p,R,width,room);
      float arc=.051+width;
      float upper=smoothstep(-arc,arc,R.y-.191);
      float lower=1.-smoothstep(-arc,arc,R.y+.071);
      vec3 roomTint=mix(vec3(.018,.027,.032),vec3(.101,.143,.161),upper);
      if(lower>.0)roomTint=mix(roomTint,deckRail(p,R,width,room),lower);
      // The polished metal sees a distant luminous surface even when
      // its own diffuse chart is in shadow. Near the foot, clamp that
      // distant contribution against the real gasket and water level.
      float gain=room==3?.97:room==8?.69:room==1?.78:room==2?.831:.62;
      float seat=smoothstep(top,top+.033,p.y);
      float open=.59+.41*smoothstep(.009,.163,light.g);
      float F=.453+.516*rim;
      vec3 radiance=roomTint*(gain*open*activePower);
      radiance+=sky*(.84*branch[8]*(1.-.64*coarse));
      // Keep the angular detail of the local capture. The analytic
      // return fills shadowed interiors and narrow missed apertures.
      float capture=bay>0?.665:.386;
      vec3 tube=capture*shine+F*radiance;
      tube*=1.-.702*cameraRail(p,R,width);
      // Drying droplets roughen the cold band just above the surface.
      // Most visible on the uprights, below the frequently rubbed grip.
      float lime=(1.-smoothstep(.044,.308,abs(p.y-top)))*sat(.238+.77*fibre+.69*wide);
      tube=mix(tube,light*vec3(.26,.23,.182),.43*lime);
      tube=mix(tube,F*(.21*light+.79*radiance),coarse);
      shine=mix(shine,tube,seat*polished);
      directSpec*=1.-(.37+.57*coarse)*polished;
      objectColor*=1.-.796*polished;
    }
  }
`
