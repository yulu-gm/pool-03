// Fixed points in the same local coordinates as the irradiance solver.
// Keeping these separate lets the glass, air and the lower-deck floor
// agree on the location of the panels even in the shot from the bridge.
export const courtAir = /* glsl */ `
const vec2 lay = vec2(.408,-.488);
const float bay = 10.666666667;
float bayLamp(float i) { return i < -.5 ? .044 : i > .5 ? .711 : .259; }
vec2 throughBox(vec2 a, vec2 d, vec2 r) {
  vec2 along = mix(vec2(-1.),vec2(1.),step(vec2(0.),d))/max(abs(d),vec2(.0001));
  vec2 near=(-r-a)*along,far=(r-a)*along;
  vec2 lo=min(near,far),hi=max(near,far);
  return vec2(max(lo.x,lo.y),min(hi.x,hi.y));
}
float span(vec2 a,vec2 b){
  return max(.0,min(a.y,b.y)-max(a.x,b.x));
}
vec3 transmission(vec3 color, float dist, vec3 local){
  float d=max(0.,dist-.36);
  float loss=offGrid();
  float mist=(1.-exp(-.000046*d*d))*smoothstep(-36.,-16.,local.x);
  vec3 tint=mix(vec3(.047,.048,.051),vec3(.014,.011,.009),smoothstep(21.,26.,local.x));
  vec3 c=mix(color,tint*(1.-loss*.967),mist);
  // Integrate only the part of the ray that actually crosses a shaft.
  // This also works on silhouettes and in shop windows; it never covers
  // a wall in front of the aperture. The third well has an opaque baffle.
  if(loss<.99 && d>1. && quality>.5 && probeBake<.5 && mirror<.5 && develop.w<.5){
    vec3 ray=P-cameraPosition;
    vec2 court=clamp(throughBox(local.xz-ray.xz,ray.xz,vec2(15.98,7.43)),0.,1.);
    vec2 path=ray.xz-lay*ray.y;
    vec2 p=local.xz+lay*(11.448-local.y)-path;
    vec2 r=vec2(3.956,4.862);
    float len=bayLamp(1.)*span(court,throughBox(p-vec2(bay,0.),path,r))
             +bayLamp(0.)*span(court,throughBox(p,path,r));
    float angle=sat(dot(ray,normalize(vec3(lay.x,1.,lay.y)))/max(.1,dist));
    float scatter=.00069*d*len*(1.-loss)*(.77+2.18*sq(sq(angle)));
    c+=vec3(.837,.908,.977)*scatter;
  }
  return c;
}
`

export const diffuser = /* glsl */ `
    // Mullions are centred on full increments inside each of the three
    // wells. Grime runs outwards from the putty, darkest at the corners.
    float i=clamp(floor(p.x/bay+.5),-1.,1.);
    vec2 pane=vec2(p.x-i*bay,p.z)/vec2(.8948,1.082);
    vec2 cell=fract(pane);
    vec2 r=min(cell,1.-cell);
    float h=hash(floor(pane)+17.33*i);
    float bloom=smoothstep(.018,.127+.048*grit,min(r.x,r.y));
    float border=.71+.29*bloom;
    float filterAge=.774+.248*h+.24*base+.37*coarse+.081*grit;
    vec3 white=mix(vec3(.603,.674,.727),vec3(1.27,1.28,1.31),bayLamp(i));
    if(h>.968)white*=vec3(.733,.721,.57);
    vec3 sky=mix(white,vec3(.029,.037,.056),loss)*max(.3,filterAge*border);
    gl_FragColor=vec4(sky,1.);
    return;
`

// A porcelain field, a border of diagonal cuts and brass transition
// strips. Wear is continuous across a row of tiles; lippage is not.
export const courtFloor = /* glsl */ `
    vec2 grid=xz+vec2(.1525);
    vec2 pitch=vec2(.305);
    vec2 tile=floor(grid/pitch);
    vec2 inset=fract(grid/pitch)-.5;
    float seam=seams(grid,pitch,.00207);
    vec2 strip=abs(xz)-vec2(16.77,8.36);
    float width=max(strip.x,strip.y);
    float along=strip.x>strip.y?xz.y:xz.x;
    float band=aa(abs(width-1.093),.868);
    float fillet=aa(abs(width-.202),.018)+aa(abs(width-1.983),.018);
    float inlay=step(max(abs(mod(tile.x+2.,5.)-2.),abs(mod(tile.y+2.,5.)-2.)),.122);
    vec2 cuts=vec2(along+width-1.093,along-width+1.093)*.70710678;
    float square=aa(max(abs(cuts.x-.8627*floor(cuts.x/.8627+.5)),
                        abs(cuts.y-.8627*floor(cuts.y/.8627+.5))),.2157);
    float mosaic=seams(cuts+.2157,vec2(.43135),.0028);
    tile=mix(tile,floor((cuts+.2157)/.43135),band);
    float rand=hash(tile);
    float mottle=number(grid*.317+rand*.27).r-.5;
    float edge=fillet;
    seam=mix(seam,mosaic,band);
    float pattern=mix(.652*inlay,.193+.497*square,band);
    pattern*=1.-step(5.,P.y)*.247;
    vec3 aged=mix(vec3(1.),vec3(.443,.364,.298),pattern);
    col*=mix(aged,vec3(.64,.468,.25),sat(edge));
    vec3 variation=vec3(.962,.928,.893)+.084*rand;
    vec2 normalMap=texture2D(tDamage,u*.227).xy-.5;
    vec3 granules=number(u*2.61+rand*vec2(.033,.16))-.5;
    col*=variation*(1.+base*.312+grit*.225+coarse*.338+.304*mottle+.31*granules.y);
    float scum=clamp(.778-stain.y-grain.z*.677-coarse*.7-grain.x*.51,.0,.72);
    float condition=coarse*.439+base*.746+grit*.351+.32*(mottle+rand*.37);
    float residue=smoothstep(.174,.312,condition);
    float etch=.573*residue+.375*aa(abs(condition-.192),.019);
    vec2 scrub=u*1.181+(stain.rg-.5)*.413+(grain.rb-.5)*.128;
    vec2 fleck=number(scrub).xy-.5;
    float dust=smoothstep(.007,.23,coarse+.36*base-.74*fleck.y);
    float gritPatch=smoothstep(.116,.316,.84*fleck.x+.65*fleck.y-.124*rand)*(.13+.97*dust);
    float scuff=smoothstep(.118,.37,.312*abs(normalMap.x)+.58*granules.r+fleck.x-.29*grit+.171*base);
    float worn=sat(scum+etch*.72+gritPatch*.43+marks*.52+.43*scuff);
    col*=1.-.331*seam-.166*scum;
    col*=mix(vec3(1.),vec3(.696,.643,.57),etch);
    col*=1.-.368*gritPatch-.61*marks*sat(.624+2.24*base+2.04*fleck.x)-.208*scuff;
    col*=1.-.289*seam*smoothstep(.008,.26,.12-mottle+.22*grit);
    vec2 bevel=sign(inset)*smoothstep(vec2(.473),vec2(.496),abs(inset));
    bevel*=1.-smoothstep(vec2(.012),vec2(.038),fwidth(grid/pitch));
    vec2 fall=.0073*(vec2(rand,hash(tile-7.))-.5)+.028*normalMap+.008*grain.xy;
    fall+=.041*bevel*(1.-band);
    n=normalize(vec3(fall.x-.004,1.,fall.y-.004));
    finish=clamp(.14+.72*worn+grit*.382+.187*rand,.05,1.);
    trim=(.061+.413*rim)*(1.-.842*seam)*(1.12-.76*worn+grit*.227-.125*rand);
`

// Only one geometric mirror is rendered per eye. In the stairwell and
// across the void, switch continuously to the projected court probe.
// Its wide kernel describes the haze in the wax, not a second mirror.
export const floorVeil = /* glsl */ `
  if(mirror<.5 && probeBake<.5 && trim>0. && develop.w<.5){
    float live=abs(mirrorHeight-P.y)<.013 ? floorMirror : 0.;
    vec3 image=vec3(0.);
    if(live>.001){
      vec4 clip=mirrorVP*vec4(P,1.);
      vec2 uv=clip.xy/clip.w*.5+.5;
      live*=smoothstep(.0,.069,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
      float mip=m==2?2.39+.644*smoothstep(1.,20.,dist)+1.146*finish:4.69;
      vec2 tap=uv+n.xz*.253;
      image=textureLod(tMirror,tap,mip).rgb;
      if(m==2){
        // A tall, broken smear instead of round duplicate can lights.
        vec2 spread=vec2(.00073,.006+.015*finish+.018*rim);
        vec3 coat=textureLod(tMirror,tap+spread,mip+.775).rgb+
                  textureLod(tMirror,tap-spread,mip+.775).rgb;
        image=mix(image,.5*coat,.488+.188*rim);
      }
      image=image/(1.+image*1.26);
      c+=image*trim*live;
    }
    if(live<.999 && m==2){
      vec3 bounce=reflect(-v,n);
      vec3 room=reflection(p,bounce,3.12+1.65*finish);
      vec2 landing=p.xz+(4.742-p.y)*bounce.xz/max(.05,bounce.y);
      float clipped=smoothstep(7.16,7.81,abs(landing.y))+
                    smoothstep(15.7,16.42,abs(landing.x));
      float aperture=p.y<1.?mix(1.,.17,sat(clipped)):1.;
      float standby=mix(1.,.038,loss);
      c+=min(room,vec3(.587))*trim*(1.-live)*aperture*standby;
    }
  }
`

// The shop windows are seen from both sides. The curved returns go
// almost a metre behind the lease line but still reflect the hall when
// viewed from outside. Use the room probe for the counter glass.
export const displayGlass = /* glsl */ `
    if(probeBake>.5)discard;
    vec3 Nf=gl_FrontFacing?n:-n;
    float f=abs(dot(v,Nf));
    vec2 swab=number(u*vec2(.892,.124)+.058*grain.xx).rg-.5;
    float smear=smoothstep(.11,.382,swab.r+.484*swab.g+.376*coarse+.241*grit);
    float low=1.-smoothstep(.23,1.51,p.y-floorY);
    float haze=sat(.36*smear+.23*low+.47*smear*low);
    bool shopWindow=abs(abs(p.z)-13.)<1.04&&p.y-floorY<3.303;
    vec3 at=p;
    if(shopWindow && abs(cameraPosition.z+9.)<13.1)
      at.z=clamp(at.z,-12.977,12.977);
    // Small bowing of the sheet varies continuously across a mullion.
    Nf=normalize(Nf+vec3(.007*base,.0036*coarse+.0021*grit,.0049*base));
    vec3 ref=reflection(at,reflect(-v,Nf),.762+haze*1.33);
    bool lightbox=p.x>21.64&&p.x<21.77&&abs(p.z)<5.4;
    if(lightbox)ref/=1.+1.061*ref;
    float dim=mix(1.,.029,loss);
    float edge=pow(1.-f,4.);
    vec3 wet=vec3(.012,.017,.014)*(.77+.58*base+.33*grit)+ref*(.51+.273*edge);
    wet+=vec3(.018,.015,.011)*haze;
    float alpha=clamp(.113+.479*edge+.054*base+.023*coarse+.076*haze,.073,.62);
    if(shopWindow)alpha+=.039+.028*smear;
    if(lightbox)alpha*=.68;
    gl_FragColor=vec4(wet*dim+bulb(Nf)*(.026+.157*haze),alpha);
    return;
`

export const basinSurface = /* glsl */ `
    // A few mm of water remain on the low tiles. The hard water has
    // left a pale meniscus above them and oxidised the drain below.
    vec3 sediment=number(p.xz*.719+.062*grain.xy);
    float film=stain.r+base*.302+.162*grain.b+.101*grit;
    float depth=film-.411-.189*sediment.x;
    if(depth<.0 || film>.779)discard;
    float salt=seams(q,vec2(.049),.00138);
    float edge=1.-smoothstep(.0,.067,min(depth,.779-film));
    float dust=smoothstep(.511,.719,.37*sediment.y+.87*sediment.x);
    col*=.894+grit*.227+.074*hash(floor(q/.049))-.249*salt;
    col=mix(col,vec3(.189,.177,.108),edge*(.22+.48*dust));
    col=mix(col,vec3(.117,.146,.116),.39*dust);
    n=normalize(vec3(.006*base+.003*grit,1.,.0047*coarse+.003*grit));
    coverage=sat(.318+.242*rim+.224*edge+.071*dust);
    gloss=(.119+.354*rim)*(1.-.67*edge-.19*dust)/coverage;
`

export const floatStone = /* glsl */ `
    // The coping is cut perpendicular to each of the eight faces. A
    // rectangular world-space grid would run diagonally over the mitres.
    vec2 span=abs(p.xz);
    float cut=max(span.x,span.y);
    float miter=dot(span,vec2(.70710678));
    float side=max(cut,miter);
    float tangent=cut>miter?min(span.x,span.y):abs(span.x-span.y)*.70710678;
    float end=side*.41421356-tangent;
    float joint=aa(end,.0024);
    if(side>2.3)joint+=aa(abs(tangent-.574),.0026);
    float leg=1.-smoothstep(.017,.167,p.y);
    float drip=number(u*vec2(1.73,.074)+.018*grain.xz).r-.5;
    float stain=smoothstep(.111,.292,.837*drip+grit*.473+base*.46+.217*coarse);
    float salt=smoothstep(.178,.315,coarse*.39+base*.628+.79*grit);
    col*=1.+.405*base+.26*grit+.379*coarse-.56*sat(joint)-.329*leg;
    col*=mix(vec3(1.),vec3(.486,.397,.315),stain*(1.-.768*abs(n.y)));
    col=mix(col,vec3(.641,.598,.459),.432*salt);
    gloss=(.011+.017*abs(n.y))*(1.-sat(joint));
`

// At arm's length the cut ends, paper-thin dry tips and remaining
// chlorophyll should still be visible after turning off the camera pass.
export const planting = /* glsl */ `
  } else if (m==50) {
    vec2 bark=number(2.37*q+.067*grain.rg).rg;
    float humus=number(6.57*q).g;
    float fleck=smoothstep(.65,.836,humus+.58*base);
    col*=max(.16,.716+.643*grit+.329*coarse+.616*base+.651*(bark.x-bark.y)+.57*(humus-.5));
    col+=vec3(.142,.101,.049)*fleck;
    gloss=.003;
  } else if(m==51 || m==53){
    float t=st.y;
    float width=abs(st.x);
    float age=clamp(.063+.31*base,.01,.32);
    if(m==51){
      age=floor((st.x+.016)*.25)*.01;
      width=abs(mod(st.x+.016,4.)-1.516)-.5;
    } else {
      float edge=pow(max(.0,sin(3.14159*t)),.817)*(.96+.29*(.53-t));
      if(width>edge+.016+.041*grit)discard;
    }
    float vein=aa(width,.033);
    float rib=.5+.5*sin(85.*t-9.*width+base*2.1);
    float dead=smoothstep(.993,.999,t+.526*age+.041*grit+.137*base);
    float edge=smoothstep(.57,.937,width);
    float thin=sat(.253+.54*age+.238*edge);
    // The reverse receives scattered light through the skin. Thin tips
    // transmit a little amber even on an otherwise green blade.
    lux+=mix(vec3(.033,.037,.022),vec3(.036,.035,.021),thin)*mix(1.,.017,loss);
    col*=.834+.473*grit+.273*coarse+.441*base+.141*rib;
    col=mix(col,col*vec3(1.314,1.106,.716)+vec3(.025,.017,.008),thin*.821);
    col=mix(col,vec3(.142,.071,.034)*(.78+base+.4*grit),dead*.88);
    col+=vec3(.016,.015,.007)*vein;
    gloss=.012*(1.-.781*age);
  } else if(m==52) {
    vec2 pattern=st*vec2(12.,14.);
    float fibre=number(st*vec2(7.39,.59)).g-.5;
    vec2 cuts=vec2(pattern.y+pattern.x*.5,pattern.y-pattern.x*.5)+grit*.218+fibre*.417+base*.79;
    float scale=seams(cuts,vec2(1.),.027);
    float old=hash(floor(cuts));
    float dry=smoothstep(.038,.323,grit+.479*fibre+.72*base);
    col*=max(.16,.834+.47*base+.303*old-.293*scale+1.47*fibre-.256*dry);
    col+=vec3(.034,.024,.013)*dry;
  } else if(m==54){
    // Rain marks on the brushed panels run down from the expansion joints.
    vec2 sheen=number(u*vec2(.629,.043)+base*.049).rg-.5;
    float drag=smoothstep(.18,.341,.93*sheen.r+.55*sheen.g+.627*base+.348*coarse);
    float chip=smoothstep(.129,.303,grit+.57*base+.141*sheen.y);
    float edge=smoothstep(.338,.74,.722*grit+.86*coarse+.637*base);
    float brush=texture2D(tSteel,u*vec2(1.437,.137)).g-.5;
    col*=.947+.52*brush+.38*base+.29*coarse+.44*grit;
    col*=mix(vec3(1.),vec3(.64,.486,.343),.47*drag+.534*edge);
    col*=1.-dirt*(.233+.34*chip);
    gloss=.041*(1.-.63*drag-.194*chip);
    n=normalize(n+vec3(.0,.037*brush,.005*base));
`
