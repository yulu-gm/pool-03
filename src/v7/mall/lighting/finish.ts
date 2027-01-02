import { common } from './transport'
import { glintFrag } from './glints'
import { occlusion } from './occlusion'
import { porcelain } from './porcelain'
import { weathering,residualWater } from './pond'

export const solid = common + glintFrag + occlusion + porcelain + /* glsl */ `
uniform sampler2D tLetter,tMetal,tOak,tPaint,tTile,tDents,tPile,tReflection;
uniform mat4 reflectedVP;
uniform float polish;
uniform vec4 risers[4];
uniform vec3 riserPower;

// Amber light leaking past the hood onto a passing shoe. The luminous
// slit faces the lower tread (-Z). Exclude the back of the riser and
// roll off above the lip. The carpet already has this light baked in.
vec3 stepLight(vec3 n,vec3 v,vec3 albedo,float gloss){
  vec3 sum=vec3(0.);
  for(int j=0;j<4;j++){
    vec4 src=risers[j];
    if(src.w<=0.)continue;
    vec3 d=src.xyz-P;
    float side=abs(d.x);
    d.x-=clamp(d.x,-src.w,src.w);
    float r2=dot(d,d);
    float gate=smoothstep(-.019,.066,d.z)*(1.-smoothstep(.072,.255,r2));
    gate*=smoothstep(-.069,.02,d.y)*(1.-smoothstep(.089,.155,d.y));
    // Upper lights are boxed in by the cheeks of the two 880 mm aisles.
    if(abs(src.x)>1. && src.y>.15)gate*=1.-smoothstep(.407,.44,side);
    vec3 l=d*inversesqrt(r2+.0003);
    float ndl=sat(dot(l,n));
    float sheen=pow(sat(dot(reflect(-l,n),v)),12.);
    sum+=gate*ndl*(.16*albedo+.46*gloss*sheen)/(.021+r2);
  }
  return riserPower*sum;
}

// Corrosion follows fixings and runoff. Fibre and stamp scale are in metres.
float streaks(vec2 u) {
  vec2 run=vec2(u.x,u.y*.081);
  vec2 drift=grit(run*vec2(.108,.69)).rg;
  vec3 q=grit(run*vec2(.801,.53)+drift*vec2(.207,.042));
  float streak=grit(run*vec2(4.24,.86)+q.rg*.045).g;
  return smoothstep(.093,.396,q.r+.58*streak+.49*drift.x);
}
` + weathering + /* glsl */ `
// Mix two non-aligned cuts of the original plaster. A continuous, slow
// change in phase prevents the same blister repeating at each lamp.
float plaster(vec2 u,vec2 drift) {
  vec2 a=mat2(.419,.071,-.071,.419)*u+.062*drift;
  vec2 b=mat2(.188,-.213,.213,.188)*u-.049*drift;
  return mix(texture2D(tPaint,a).g,texture2D(tPaint,b).r,
    smoothstep(-.191,.237,drift.x-.73*drift.y));
}
vec3 sky(vec3 n, vec2 uv, vec3 field) {
  vec2 panel=abs(n.y)>.72 ? vec2(1.9,1.8168) : vec2(1.9,1.25);
  vec2 t=fract(st/panel);
  vec2 border=min(t,1.-t);
  float seed=rand(floor(st/panel));
  vec3 weather=grit(uv*.071);
  field=.61*grit(uv*.394+weather.gb*.087)+.39*field;
  float edge=1.-smoothstep(.016,.132,min(border.x,border.y)+.065*field.r);
  float smudge=smoothstep(.138,.38,field.r+.38*field.g+.52*weather.r+.18*edge);
  float wire=joints(uv,vec2(.015,.024),.00056);
  float translucency=(.91+seed*.174+.313*field.r+.146*field.g)*(1.-.38*edge-.183*wire-.43*smudge);
  vec3 color=paint.rgb*(abs(n.y)>.75 ? 1.47 : 1.02);
  if (seed>.927) color*=vec3(.98,.84,.68);
  return color*max(.18,translucency);
}
void main() {
  int m=int(paint.a+.5);
  vec3 v=cameraPosition-plate-P;
  float dist=max(.0001,length(v)); v/=dist;
  vec3 n=normalize(gl_FrontFacing ? N : -N);
  // The chart belongs to the moving door, the light to the room.
  vec2 q=planar(moving,face), u=q+vec2(.193,-.336)*dot(moving,abs(face));
  bool moquette=m==M_twill && st.x< -2.5;
  if(moquette){ q=st; u=st; }
  vec3 broad=grit(u*.0817);
  vec2 drift=vec2(broad.r,grit(mat2(.037,-.056,.056,.037)*u+.421).r);
  vec3 g=grit(mat2(.443,.226,-.226,.443)*u+drift*.346);
  float coarse=dot(drift,vec2(.64,.54)), fleck=grit(u*3.83+broad.gb*.128).g;
  float dark=outage();
  vec3 albedo=paint.rgb;
  float rim=pow(1.-sat(dot(v,n)),4.);
  if (m==M_sky) {
    gl_FragColor=vec4(air(sky(n,q,g)*(1.-dark*.57),dark),1.);
    return;
  }
  if (m==M_backup || m==M_bulb) {
    float drive=m==M_backup ? 1.-.63*dark : 1.-.994*dark;
    float rolled=1.;
    if (abs(n.y)>.7 && P.y>2.52) {
      float phase=st.y*25.48;
      float ridges=1.-smoothstep(.004,.021,fwidth(st.y));
      rolled=(.937+.091*cos(phase)+.051*ridges*cos(phase*13.));
      rolled*=.77+.23*smoothstep(.0,.092,min(st.x,1.107-st.x));
    }
    float jitter=.993+.006*sin(time*94.)+.003*sin(time*13.6+P.z);
    vec3 source=albedo*drive*rolled*1.19*jitter*(1.+.063*g.g+.089*g.r);
    gl_FragColor=vec4(air(source,dark),1.);
    return;
  }
  vec3 lux=indirect(n,dark);
  vec3 bounce=mix(wrap.rgb,wrap.a*vec3(.916,.958,1.038),dark);
  float nap=0.;
  float metal=.0, gloss=.011, rough=3.4, floorGloss=.0;
  if (m==M_ink || m==M_print || m==M_neon) {
    vec2 dim=vec2(textureSize(tLetter,0));
    vec4 label=texture2D(tLetter,st*vec2(1.,dim.x/dim.y));
    if (label.a<.42) discard;
    albedo*=label.rgb*label.rgb*(.986+.085*g.g+.084*fleck);
    if (m==M_neon) {
      float modulation=.941+.068*g.r+.027*sin(st.x*154.);
      albedo*=modulation;
      // The battery-fed exit boxes dim with the stair nosings.
      lux=vec3(1.-mix(.992,.63,flux.w)*dark)+.071*lux;
    }
    gloss=.006;
  } else if (m==M_floor || m==M_terrazzo || m==M_tile || m==M_mosaic || m==M_wall) {
    bool floorTile=m==M_floor || m==M_terrazzo || (m==M_tile && upstairs>.5 && abs(P.y)<.03 && n.y>.83);
    vec2 lattice=m==M_floor ? vec2(.7) : m==M_terrazzo ? vec2(.6) :
      m==M_mosaic ? vec2(.052) : m==M_wall ? vec2(.237,.121) : vec2(.37);
    vec2 surface=m==M_floor ? q-vec2(-10.15,5.95) : q;
    if(m==M_mosaic && n.y>.98)surface=submerged(surface,v);
    vec2 key=floor(surface/lattice);
    float seed=rand(key);
    float bond=joints(surface,lattice,m==M_mosaic?.00176:.0028);
    if (m==M_floor) bond=max(bond,joints(surface,vec2(1.4),.0057));
    if (floorTile) {
      // Select and rotate a subfield of real stone for each paver. The
      // wax layer is a broader, continuous pattern across multiple joints.
      vec2 local=fract(surface/lattice)-.5;
      vec2 coin=vec2(rand(key-28.14),rand(key+32.12));
      vec2 signUV=2.*step(vec2(.5),coin)-1.;
      mat2 axes=seed<.5 ? mat2(signUV.x,0.,0.,signUV.y) : mat2(0.,signUV.y,signUV.x,0.);
      float cut=.747+.162*rand(key+3.71);
      vec2 f=axes*local*cut+.5+(coin-.5)*(.915-cut);
      vec2 tile=(f+vec2(floor(4.*seed),floor(4.*rand(key+51.25))))*.25;
      vec2 dx=axes*(dFdx(surface)/lattice)*(.25*cut),dy=axes*(dFdy(surface)/lattice)*(.25*cut);
      vec3 aggregate=textureGrad(tTile,tile,dx,dy).rgb;
      vec2 chip=transpose(axes)*(textureGrad(tDents,tile,dx,dy).xy-.5);
      float grime=smoothstep(.107,.367,g.r+.286*g.g+.46*coarse+.226*fleck);
      float exposed=smoothstep(.182,.39,.216-aggregate.g+g.r*.341+.173*g.g+.11*fleck);
      albedo*=.702+aggregate*.713+.169*g.r+.146*coarse+.086*g.g;
      albedo*=1.+(seed-.5)*.237-.284*grime-.291*exposed;
      if (seed>.981) albedo*=seed>.993 ? vec3(.462,.488,.481) : vec3(.721,.735,.759);
      // Mineral tide around the masonry, and traffic scuffing in the wax.
      // The two wide stains follow the actual frame of the leaking lantern.
      vec2 xy=abs(q-vec2(-10.15,5.95));
      float oct=.9238795*max(xy.x,xy.y)+.3826834*min(xy.x,xy.y);
      float rimRun=1.-smoothstep(3.58,4.79,oct+.47*g.r+.193*fleck);
      vec2 ridge=abs(xy-vec2(11.4,5.4));
      float drip=max(0.,1.-smoothstep(.06,.89,min(ridge.x,ridge.y)+.39*coarse+.63*g.r));
      float leak=drip*(1.-smoothstep(.0,1.6,max(xy.x-11.68,xy.y-5.47)));
      float water=sat(rimRun+.83*leak)*(1.-smoothstep(.02,.089,abs(P.y)))*(1.-upstairs);
      vec2 polish=grit(mat2(.8,.6,-.6,.8)*u*vec2(.52,2.61)+g.rg*.084).rg;
      float scuff=smoothstep(.214,.421,polish.r+.45*fleck+.29*g.g);
      float pepper=smoothstep(.092,.36,.28*coarse+fleck+.241*g.r);
      albedo*=1.-.147*scuff-.162*pepper*grime-water*(.152+.367*grime);
      albedo*=mix(vec3(1.),vec3(.81,.904,.903),water*pepper);
      if (m==M_terrazzo) {
        float chipStone=smoothstep(.261,.495,g.g+.41*fleck);
        albedo*=.939+.414*chipStone;
      }
      float burnish=smoothstep(-.315,.177,g.r+.507*coarse+.114*g.g-.27*scuff);
      floorGloss=(.017+.138*burnish+.084*water)*(1.-.807*bond)*(1.-.782*exposed);
      gloss=floorGloss;
      rough=2.52+1.21*(1.-burnish);
      if (n.y>.85) n=normalize(n+vec3(chip.x,.0,chip.y)*.089+vec3(g.g,.0,fleck)*.017);
    } else {
      albedo*=.931+seed*(m==M_mosaic?.344:.163)+g.r*.213+g.g*.123+coarse*.224;
      gloss=(m==M_mosaic?.062:.026)*(1.-.88*bond);
      rough=m==M_mosaic?2.01:3.01;
      if (abs(n.y)<.45) {
        float dirt=streaks(q);
        albedo*=1.-.117*dirt-.128*(1.-smoothstep(.02,.57,P.y));
      }
    }
    albedo*=1.-.46*bond;
  } else if (m==M_ceiling || m==M_paint || m==M_render || m==M_pier || m==M_fascia) {
    albedo*=.587+.548*plaster(u,drift)+.183*g.r+.137*g.g+.205*coarse+.105*fleck;
    float bloom=.091*g.g+.086*fleck+.421*coarse+.344*g.r;
    if (m==M_ceiling) {
      vec2 size=vec2(1.2,.6);
      float link=joints(q+.5*size,size,.0091);
      float metalBar=joints(q+.5*size,size,.0036);
      float tile=rand(floor(q/size+.5));
      float damp=smoothstep(.172,.326,bloom+.149*tile);
      float tide=line(bloom-.231+.059*tile,.019);
      albedo*=1.-.56*link+.32*metalBar+.124*(tile-.5)-.148*tide-.25*damp;
      albedo*=mix(vec3(1.),vec3(.981,.883,.669),damp);
      gloss=.003;
    } else if (m==M_fascia) {
      vec2 rain=grit(vec2(q.x*1.74,q.y*.054)+vec2(.23*coarse,.08*g.g)).rg;
      float run=streaks(q);
      float drip=run*smoothstep(-.15,.407,coarse+g.r*.4+.137);
      float seam=line(abs(fract(q.x/1.179+.5)-.5),.0026);
      float starting=smoothstep(.019,.53,P.y-5.1+.426*rain.x+.13*fleck);
      float lineRust=smoothstep(.104,.352,rain.y+.349*rain.x+.276*fleck);
      vec3 deposits=vec3(.33,.298,.227)*(.79-.14*fleck);
      albedo*=mix(vec3(1.),deposits,sat(.53*drip+.29*run+.77*lineRust*starting));
      albedo*=1.-.364*seam;
    } else {
      float stain=streaks(q)*smoothstep(.13,.47,bloom+.213);
      float kick=(1.-smoothstep(.13,.63,P.y))*(.486+g.r*.36);
      albedo*=1.-.32*stain-.26*kick;
      if (m==M_pier) {
        float seam=line(abs(fract(P.y/.945)-.5),.00139);
        albedo*=1.-.22*seam;
        gloss=.029;
      }
    }
  } else if (m==M_cement || m==M_stone || m==M_formwork) {
    float sanding=plaster(u*.853+.143,drift);
    albedo*=.622+.527*sanding+.197*g.r+.268*coarse+.142*g.g+.146*fleck;
    if (m==M_cement) {
      float joint=joints(q,vec2(2.74,2.55),.0028);
      albedo*=1.-.416*joint;
      if (n.y>.72) {
        // Trolley abrasion is dragged along the service aisles.
        vec2 track=grit(u*vec2(.161,2.22)+drift*.118).rg;
        float rubber=smoothstep(.173,.43,.71*track.x+.342*g.r+.522*coarse+.31*track.y);
        albedo*=1.-.24*rubber-.078*smoothstep(.139,.389,g.r+.38*g.g+coarse*.37);
      } else if (n.y<-.72) {
        // Condensation on the soffit dries from the edges of a patch.
        float wet=.54*drift.x-.34*drift.y+.31*g.r+.127*g.g+.068*fleck;
        float tide=line(wet-.183,.012)*(1.-smoothstep(.02,.089,fwidth(wet)));
        albedo*=1.-.112*tide-.143*smoothstep(.11,.317,wet);
      } else {
        float wash=streaks(q+drift*.085);
        float damp=smoothstep(.062,.274,.62*coarse+.45*g.r+.141*g.g);
        float kick=1.-smoothstep(.22,1.58,q.y+.26*g.r);
        albedo*=1.-.162*wash*damp-.078*damp-.156*kick;
      }
      gloss=.006;
    } else gloss=.023;
  } else if (m==M_wood || m==M_laminate) {
    if(upstairs>.5 && m==M_laminate && n.y>.98 && abs(P.y-.798)<.001 && abs(P.z+22.15)<.52)
      lux*=bottleContact();
    vec3 grain=texture2D(tOak,u*vec2(.417,1.109)).rgb;
    float wear=smoothstep(.194,.382,g.r-.387*g.g+.147*coarse);
    albedo*=m==M_wood ? .47+grain*1.81 : .759+grain*.811;
    albedo*=.968+.193*g.r+.089*g.g+.151*wear;
    gloss=.027-.016*wear;
  } else if (m==M_cloth || m==M_carpet || m==M_twill || m==M_garment) {
    float pile=texture2D(tPile,u*.416).g;
    albedo*=.639+pile*.793+.24*g.r+.166*g.g+.26*coarse;
    if (m==M_carpet) {
      vec2 tile=fract(q*2.05)-.5;
      albedo*=1.-.114*line(length(tile)-.349,.018);
      // Foot traffic brushes the apron across the screen and the
      // level paths along it. At grazing angles the fibre tips scatter
      // part of the local light, still occluded by the passing shoes.
      if(upstairs>.5 && abs(P.y)<.01 && n.y>.98 && abs(P.x)<9. && P.z< -7.) {
        float apron=(1.-smoothstep(-18.6,-15.,P.z))*smoothstep(.24,.96,abs(v.x));
        float path=smoothstep(7.62,7.98,abs(P.x))*(1.-smoothstep(8.59,8.86,abs(P.x)));
        float lane=path*smoothstep(.42,.97,abs(v.z));
        float sheen=max(apron,1.48*lane)*(.30+.17*pile+.08*fleck);
        albedo+=sqrt(max(albedo,vec3(0.)))*sheen;
      }
    }
    if (m==M_twill || m==M_garment) {
      // The metre-space weave follows the limb and runs across the
      // individual strips of the tailoring. Mask sockets use black felt.
      vec2 seam=mat2(.897,.442,-.442,.897)*q;
      vec3 fibre=grit(seam*(moquette ? vec2(9.4,13.5) : vec2(4.1,13.5))+g.gr*.056);
      float twill=cos(seam.x*1904.)*cos(seam.y*2433.)*
        (1.-smoothstep(.0005,.0021,length(fwidth(seam))));
      float dye=smoothstep(.004,.021,max(paint.g,paint.r));
      float rub=smoothstep(.076,.389,.39*fleck+.72*fibre.g+.41*g.r+.34*coarse);
      albedo*=.992+.163*twill+.373*fibre.g+.208*fibre.r+.349*rub;
      albedo+=vec3(.019,.017,.013)*dye*rub;
      n=normalize(n+.046*fibre+.037*g);
      lux+=.62*bounce*dye;
      nap=dye*(.012+.087*pow(1.-sat(dot(n,v)),2.3))*(.96+.379*fibre.g+.27*rub);
      // In the EXIT downlight cone only the sleeve facing the seat-side
      // can catches the light at grazing angles. These are the centres
      // of the two battery fixtures in auditorium/house. Colour and
      // power still come from the probes. Resolve the folds up close.
      if(upstairs>.5 && m==M_garment && threat.w>.5) {
        float x=abs(P.x);
        float aisle=smoothstep(7.748,8.04,x)*(1.-smoothstep(8.79,8.95,x));
        vec3 l=vec3(sign(P.x)*8.781,2.597,-11.2)-P;
        l*=inversesqrt(dot(l,l)+.0003);
        float spill=smoothstep(.42,.88,l.y)*smoothstep(.14,.72,-dot(l,v));
        vec3 key=vec3(sign(P.x)*4.8,6.131,-14.2)-P;
        key*=inversesqrt(dot(key,key)+.0003);
        float grazing=(1.-sq(sat(dot(n,v))))*smoothstep(.05,.76,dot(n,key));
        float sleeve=smoothstep(.92,1.31,P.y-threat.y)*smoothstep(2.7,5.6,dist);
        nap+=aisle*spill*grazing*sleeve*dye*(.94+.18*fibre.g+.13*rub);
      }
    } else if (m==M_cloth) lux+=.47*bounce;
    gloss=.003;
  } else if (m==M_leaf || m==M_palm || m==M_fig || m==M_sword) {
    // UV runs from -1 to +1 across the two halves of the lamina, and
    // 0 to 1 from the petiole to the tip. Veins curve outward in pairs.
    float s=abs(st.x), t=st.y, seed=.5+g.b;
    float mid=line(s,.019+.021*(1.-t))*(1.-smoothstep(.91,1.,t));
    float arc=t-.149*s+.037*s*s+.031*t*t+.0052*g.g;
    float vein=line(abs(fract(arc*13.+.51)-.5),.029);
    vein*=(1.-smoothstep(.017,.082,fwidth(arc)))*(1.-smoothstep(.6,.98,s));
    float edge=smoothstep(.72,1.,s)+.96*smoothstep(.79,1.,t);
    float decay=smoothstep(.73,1.37,edge+.31*seed+.78*g.r+.28*fleck);
    float holes=smoothstep(.259,.409,.61*g.g+.23*fleck+.72*g.r);
    albedo*=1.+.327*g.r+.43*g.g+.123*coarse+.223*vein;
    albedo=mix(albedo,vec3(.239,.246,.099),.42*mid);
    albedo=mix(albedo,vec3(.196,.106,.026)*(1.+.52*g.r),sat(decay+.54*holes));
    gloss=.043*(1.-.79*decay);
    rough=1.94+decay;
    lux+=vec3(.024,.032,.018)*(1.-dark)*(.74+.28*t);
  } else if (m==M_mulch) {
    // A coarse bed of damp bark and white perlite, with no wax reflection.
    vec3 bark=grit(q*6.61+g.rg*.25);
    float chip=smoothstep(.21,.39,bark.g+.36*bark.r+.11*g.g);
    float lime=smoothstep(.344,.454,bark.r+.246*fleck);
    albedo*=.913+.43*g.r+.79*bark.r+.49*bark.g+.56*chip;
    albedo+=vec3(.173,.161,.141)*lime;
    gloss=.0;
  } else if (m==M_trace) {
    float dirt=smoothstep(-.066,.281,g.r+.47*fleck+.387*g.g);
    albedo*=.481+.542*dirt+.305*fleck;
    if(st.x< -.5) {
      // A rolled cloth welt, with a fine running stitch only near the
      // lens. Let the last 14 mm sink into the shoulder of the insert.
      float edge=abs(st.x+2.);
      float closeUp=1.-smoothstep(.0011,.0044,fwidth(st.y));
      float stitch=closeUp*smoothstep(-.33,.32,cos(st.y*1496.));
      float roundEnd=smoothstep(.0,.014,1.015-st.y);
      albedo*=.82+.49*(1.-edge)+.24*stitch;
      lux+=bounce*(.52-.29*edge*roundEnd);
      nap=(.012+.009*stitch)*(1.-edge);
    }
    gloss=.007;
  } else if (m==M_lid && upstairs>.5) {
    // Skin on the projection negative. Give cheeks a broad warm return
    // and a small oil lobe, quite distinct from the porcelain mask.
    albedo*=.731+.044*fleck+.063*g.g;
    // The aperture is narrower than the 1 m probe cells. Resolve the
    // directional component of its soft return across noses and hands.
    vec3 side=normalize(vec3(-3.69,2.214,-3.61)-P);
    float facing=sat(.42+.58*dot(n,side));
    lux*=.59+.57*facing;
    lux+=vec3(.18,.112,.081)*bounce*(.34+.81*facing);
    gloss=.037+.017*rim;
    rough=2.27;
  } else if (m==M_face) {
    glaze(albedo,n,gloss,rough);
    lux+=.148*bounce;
  } else if (m==M_vinyl) {
    vec3 pores=grit(q*7.48+g.rg*.062);
    vec3 grain=grit(q*vec2(2.18,1.42)+pores.rb*.014);
    float rub=smoothstep(.12,.412,g.r+.6*grain.g+.47*coarse+.22*pores.g);
    float crack=smoothstep(.20,.407,grain.g+.24*pores.r+.38*g.g);
    albedo*=.953+.184*pores.g+.098*pores.r+.253*grain.r+.259*g.r+.36*rub-.27*crack;
    albedo+=vec3(.035,.027,.017)*rub*crack;
    n=normalize(n+.043*pores+.067*grain);
    gloss=.058+.034*g.r-.024*rub;
    rough=2.29+.66*rub;
    lux+=.49*bounce;
    nap=.009+.043*rim;
  } else if (m==M_mirror && st.x<-.5) {
    // An inset eight-blade iris shifts behind the glass with view
    // angle. The convex face above it takes the real reflected room.
    vec2 p=st+vec2(2.,0.)-v.xy*.24;
    vec2 blade=abs(p);
    float edge=max(max(blade.x,blade.y),dot(blade,vec2(.707107)));
    float iris=smoothstep(.297,.326,edge);
    float ridges=.5+.5*cos(124.*edge);
    albedo*=mix(.041,.31+.17*ridges,iris);
    gloss=.221+.18*rim;
    rough=.39+.077*fleck;
  } else if (m==M_rubber || m==M_belt) {
    // Ebonite and moulded phenolic age to a slightly lighter carbon
    // colour. A clean specular lobe survives on regularly handled edges.
    float wear=smoothstep(-.12,.23,g.g+.24*coarse+.29*fleck);
    albedo*=1.031+.25*g.r+.187*g.g+.086*fleck;
    albedo+=vec3(.0049,.0058,.0062)*(.38+.79*wear);
    gloss=m==M_rubber?.083+.042*wear:.036;
    rough=1.86-.83*wear+g.r;
    // Dusty kick strips and feet are matt rubber. They cannot resolve
    // a light box above the counter in a room-centred reflection probe.
    if(upstairs>.5 && m==M_rubber){
      float kick=(1.-smoothstep(.12,.19,P.y))*(1.-smoothstep(.43,.72,abs(n.y)));
      gloss=mix(gloss,.018,kick);
      rough=mix(rough,3.72,kick);
    }
  } else {
    float mill=texture2D(tMetal,u*vec2(.652,.722)).g;
    float wipe=grit(u*vec2(.263,4.83)).g;
    float age=smoothstep(.119,.43,g.r+.397*coarse+.311*wipe+.126*g.g);
    albedo*=.716+.426*mill+.13*g.r+.128*g.g+.104*wipe;
    metal=m==M_enamel || m==M_resin ? .14 : .72;
    gloss=m==M_mirror ? .319 : m==M_brass ? .222 : m==M_stainless ? .316 : metal>.2 ? .156 : .069;
    gloss*=1.-.48*age+.194*wipe;
    rough=(m==M_mirror? .67 : m==M_brass || m==M_stainless ? 1.17 : 2.12)+.94*age;
    if (m==M_steel || m==M_stainless || m==M_brass) {
      // Rolled sheet retains a brushed horizontal tooth under handling
      // marks. Curved hardware gets its normals from its turned section.
      vec2 hairline=grit(q*vec2(.238,14.73)).rg;
      float brushed=.68*hairline.x+.34*wipe+.41*hairline.y;
      float scratches=smoothstep(.182,.374,brushed+.36*g.g+.217*fleck);
      albedo*=1.+.211*brushed+.213*scratches;
      n=normalize(n+vec3(g.g,brushed,g.r)*vec3(.021,.128,.021));
      gloss*=1.+.36*brushed-.31*scratches;
      if(upstairs>.5 && m==M_steel && st.x<-.5) {
        // The seasoned hot plate was cleaned with a narrow scraper, leaving
        // two overlapping polished areas and burnt oil around the margins.
        vec2 p=vec2(-st.x-1.5,st.y-.5);
        float stroke=grit(p*vec2(6.7,.39)+.024*drift).g;
        float patchiness=length(vec2(abs(p.x)-.22,p.y)*vec2(2.08,1.27));
        float clean=1.-smoothstep(.23,.56,patchiness-.22*g.g-.31*stroke);
        albedo*=mix(vec3(.53,.41,.32),vec3(1.14,1.07,.95),clean)*(.95+.45*stroke);
        gloss*=.61+1.02*clean;
        rough+=.49-.92*clean;
      }
      if(upstairs>.5 && m!=M_steel) {
        // Polished cinema hardware, dulled in the repeatedly handled
        // patches. Preserve the local probe hue on the curved returns.
        albedo*=m==M_brass?.71:.64;
        gloss*=m==M_brass?1.86:1.62;
        rough=max(.68,rough-.45+.16*scratches);
        metal=.91;
      }
    }
    if (m==M_comb || m==M_ribbed || m==M_tread) {
      float clear=1.-smoothstep(.002,.0067,fwidth(P.x));
      float tooth=cos(P.x*523.599);
      albedo*=.81+.26*clear*tooth;
      n=normalize(n+vec3(.19*clear*tooth,0.,0.));
    } else if (m==M_shutter) {
      float slot=line(abs(fract(P.y/.07+.5)-.5),.037);
      float roll=sin(89.76*P.y);
      float rust=(1.-smoothstep(.09,.796,P.y))*(.26+.78*age);
      albedo*=1.-.643*slot+.086*roll;
      albedo*=mix(vec3(1.),vec3(.652,.352,.157),.771*rust);
      n=normalize(n+vec3(0.,roll*.296,0.));
      gloss*=.62;
    }
  }
  if (abandoned>.5 && P.x>6.1) {
    float debris=neglect();
    // Dust settles on upward-facing surfaces. Traffic through the two
    // doorways leaves a less dusty stripe and a small, worn turning area.
    float track=1.-smoothstep(.48,1.48,abs(P.z-5.95+.34*g.r));
    float trail=track*(1.-smoothstep(10.,13.,P.x));
    float coat=sat(.42+.76*n.y+.47*g.r+.78*coarse+.38*fleck);
    float waterline=(1.-smoothstep(.04,.81,P.y+.23*g.g))*(1.-max(n.y,0.));
    albedo=mix(albedo,vec3(.239,.198,.142),debris*coat*.66*(1.-.83*trail));
    albedo*=1.-debris*(.29*waterline+.21*smoothstep(.107,.31,g.r+coarse));
    gloss*=1.-.92*debris*coat;
  }
  if(upstairs<.5 && (m==M_mosaic || m==M_brass || m==M_stone))basinFinish(m,g,fleck,albedo,gloss,rough);
  bool boot=upstairs>.5 && st.y< -1.5 && threat.w>.5;
  vec3 visibility=boot ? vec3(1.) : movingShadow(lux,n);
  float contact=visibility.g;
  lux*=visibility;
  if (clay>.5) { albedo=vec3(.52); gloss=.0; }
  if (m==M_wood) lux+=.343*bounce;
  vec3 light=albedo*(lux+cameraLamp(v,n,dist)*mix(.43,1.,contact));
  if (clay<.5) light+=bounce*nap;
  if (boot)light+=stepLight(n,v,albedo,gloss);
  if (gloss>.001 && mirroring<.5) {
    vec3 ray=reflect(-v,n);
    vec3 ref=reflected(P+n*.064,ray,rough);
    if (floorGloss>.0 && abs(P.y)<.032 && n.y>.83 && polish>.0) {
      vec4 ndc=reflectedVP*vec4(P+plate,1.);
      vec2 at=.5+.5*ndc.xy/max(.0001,ndc.w)+n.xz*.071;
      float falloff=1.-smoothstep(.403,.5,max(abs(at.x-.5),abs(at.y-.5)));
      vec3 mirror=textureLod(tReflection,at,max(.0,rough-1.38)).rgb;
      ref=mix(ref,mirror,falloff*polish);
    }
    vec3 tint=mix(vec3(1.),.37+.63*sqrt(max(vec3(.0),albedo)),metal);
    if(m==M_mirror && st.x<-.5)
      tint=mix(vec3(.304,.914,1.12),vec3(.657,.439,1.14),smoothstep(.04,.59,1.-sat(dot(v,n))));
    float strength=clamp(.286+dot(lux,vec3(.81)),.23,1.);
    if (m==M_rubber || m==M_enamel || m==M_face || metal>.2) {
      strength=max(strength,.78*smoothstep(.003,.096,dot(lux,vec3(.333)))+.21);
    }
    light+=tint*ref*gloss*(.71+3.12*rim)*strength*(1.-.876*dark)*mix(.31,1.,contact);
    if (dist<6. && gloss>.026 && floorGloss<.001) {
      float shine=smoothstep(.002,.125,dot(lux,vec3(.333)));
      light+=glints(n,v,ray,rough,dark)*tint*gloss*mix(.27,.98,shine)*
        (1.-smoothstep(3.14,6.,dist));
    }
  }
  gl_FragColor=vec4(air(max(light,vec3(0.)),dark),1.);
}
`

export const glass = common + glintFrag + residualWater + /* glsl */ `
uniform vec2 glazing;
// The three teller bays are centred on the box office. Work in metres
// from each talk port so the marks continue across the glass above the
// cash slot. The join between its three quads isn't a glazing bar.
void teller(vec3 view,float clear,vec3 grain,float dark,float nearPane,
    inout vec3 radiance,inout float strength) {
  int room=int(textureLod(tCells,(P.xz+vec2(57.,41.))/vec2(100.,64.),0.).r*255.+.5);
  float x=P.x-centres[min(room,int(probeCount)-1)].x;
  float bay=round(x/2.325);
  vec2 p=vec2(x-bay*2.325,P.y);
  float aa=clamp(.54*length(fwidth(p)),.00045,.009);
  float stile=min(1.067-abs(p.x),min(p.y-1.057,2.221-p.y));
  float slot=max(abs(p.x)-.247,p.y-1.248);
  float seal=length(p-vec2(0.,1.475))-.091;
  float gasket=min(seal,min(stile,slot));
  vec2 card=p-vec2(-.78,1.32);
  vec2 lip=abs(card)-vec2(.1355,.1435);
  float paper=max(lip.x,lip.y);
  if(abs(bay)>.5){
    vec2 tag=abs(p-vec2(.38,1.713))-vec2(.243,.069);
    paper=min(paper,max(tag.x,tag.y));
  }
  // Short lengths of 19 mm clear tape run under the top corners of the
  // rules card. The adhesive edge picks up fines from the cleaning rag.
  vec2 strip=abs(vec2(abs(card.x)-.102,card.y-.142)) - vec2(.0095,.02);
  float tab=1.-smoothstep(-aa,aa,max(strip.x,strip.y)+.0014*grain.g);
  float seat=min(paper,gasket);
  float contact=1.-smoothstep(-aa,.0026+aa,seat);
  // Each bay was wiped from a different position. Keep a broken trace
  // of dried dust mostly along the sill and below the talk port.
  float lower=1.-smoothstep(1.24,1.82,p.y);
  vec2 arc=vec2(P.x,length(vec2(.54*p.x-.21*bay,p.y-.731+.116*bay)));
  vec3 wipe=grit(arc*vec2(.76,6.1)+.015*grain.rg);
  float rub=smoothstep(.196,.46,wipe.r+.43*wipe.g+.23*grain.r);
  float residue=(1.-smoothstep(.0007,.008,seat+.006*grain.g))*
    smoothstep(-.12,.27,grain.r+.57*wipe.g+.42*grain.g);
  float haze=(.157*residue+.047*rub)*(.22+.78*lower);
  float spec=clear*(1.-clear)*(.54-.19*rub-.41*residue);
  radiance+=nearPane*(view*spec+(vec3(.055,.043,.032)*haze+
    vec3(.072,.053,.033)*tab)*(1.-.92*dark));
  strength+=nearPane*max(0.,.98-strength)*(.052+.235*haze+.19*contact+.147*tab);
}
void main() {
  vec3 v=cameraPosition-plate-P;
  float dist=max(.001,length(v)); v/=dist;
  vec3 n=normalize(gl_FrontFacing ? N : -N);
  int m=int(paint.a+.5);
  // Signed door UVs stay continuous across the six bends in the cold case.
  bool cold=upstairs>.5 && st.x< -2.5;
  vec2 unit=vec2(-st.x-(cold?3.:1.),st.y);
  vec2 q=cold ? unit*vec2(1.8,.795) : planar(moving,face);
  vec3 g=grit(q*.531);
  float dark=outage();
  if(m==M_water){
    if(mirroring>.5)discard;
    gl_FragColor=surface(v,dark);
    return;
  }
  if (m==M_grille) {
    vec2 mesh=(q+vec2(.62*q.y,-.51*q.x))/.042;
    float mask=joints(mesh,vec2(1.),.041);
    if (mask<.01) discard;
    gl_FragColor=vec4(air(paint.rgb*indirect(n,dark),dark),mask);
    return;
  }
  float dust=smoothstep(.141,.427,g.r+.246*g.g+.211*grit(q*.083).r);
  vec2 jitter=g.rg*.014;
  n=normalize(n+(abs(n.y)>.76 ? vec3(jitter.x,0.,jitter.y) :
    abs(n.x)>.69 ? vec3(0.,jitter.y,jitter.x) : vec3(jitter,0.)));
  float edge=pow(1.-sat(dot(v,n)),5.);
  // Offset far enough to sample the shop's probe behind the sill. From
  // inside the shop the nearest 125 mm cell used to be in the passage.
  vec3 ref=reflected(P+n*.235,reflect(-v,n),1.37+dust*1.2);
  // A faded backing and dirt soften hot reflections of the roof panes,
  // especially in the thin clear bands over the mezzanine handrail.
  ref/=1.+.82*max(ref.r,max(ref.g,ref.b));
  float opacity=.114+.36*edge+.104*dust;
  vec3 body=paint.rgb*.072*(1.-dark*.79);
  vec3 light=body+ref*(.596+.38*edge)*(1.-.78*dark);
  if(upstairs>.5 && st.x<-.5 && mirroring<.5) {
    // Each door has its own rebates. Cold glass retains moisture at the
    // frame and above the ice; a warmer picks up a thin film of oil.
    vec2 border=min(unit,1.-unit);
    float gap=min(border.x,border.y);
    float cut=1.-smoothstep(.002,.012,gap);
    float lip=1.-smoothstep(.001,.089,gap);
    vec3 run=grit(q*vec2(3.4,.59)+.043*g.rg);
    vec3 bevel=mix(vec3(1.),vec3(.22,.71,.63),lip);
    vec3 ray=reflect(-v,n);
    if(cold) {
      vec2 arc=vec2(q.x,q.y+.086*sq(q.x-.76));
      float wipe=grit(arc*vec2(.45,6.4)).g;
      float mist=(.85*lip+.32*(1.-smoothstep(.05,.36,q.y)))*
        smoothstep(-.36,.27,g.r+.47*run.g+.28*wipe);
      // Capillary drops have a brighter lower rim. Filter the silhouettes
      // at the pixel footprint so the highlights cannot crawl at a distance.
      vec2 grid=q*94., id=floor(grid);
      vec2 p=fract(grid)-.5+.54*(vec2(rand(id),rand(id+13.))-.5);
      float r=.058+.113*rand(id+26.);
      float blur=clamp(.57*length(fwidth(grid)),.02,.45);
      float bead=(1.-smoothstep(r-blur,r+blur,length(p)))*
        smoothstep(.64,1.03,mist+.59*rand(id+19.))*(1.-smoothstep(.19,.45,blur));
      opacity=.115+.47*edge+.037*dust+.142*mist+.26*bead+.23*cut;
      vec3 scatter=vec3(.58,.82,.93)*(.13*mist+bead*(.18-.16*p.y/r));
      light=bevel*(ref*(.72+.3*edge)+body+scatter*(1.-.85*dark));
      light+=glints(n,v,ray,1.37+mist,dark)*(.18+.14*cut);
    } else {
      float oil=smoothstep(.092,.382,g.r+.48*run.r+.14*lip);
      opacity=.16+.37*edge+.094*dust+.076*oil+.27*cut;
      light=bevel*(ref*(.83+.2*edge)+body+.041*oil);
      light+=glints(n,v,ray,1.2+oil,dark)*(.21+.29*cut);
    }
  }
  if (glazing.y>0. && abs(P.z-glazing.x)<.009 && abs(n.z)>.99 && mirroring<.5) {
    // The two faces of laminated plate reflect about 8% at normal
    // incidence. A second, weaker image recedes into the pane at a
    // grazing angle. The two streets share a single clipped reflection.
    vec4 proj=detailVP*vec4(P+plate,1.);
    vec2 at=.5+.5*proj.xy/max(.001,proj.w);
    vec2 seam=abs(at-.5);
    float vis=glazing.y*(1.-smoothstep(.416,.498,max(seam.x,seam.y)));
    vec2 ripple=grit(q*.126).rg*.007+jitter*.19;
    float film=smoothstep(.14,.42,grit(q*vec2(1.7,.061)).r+.44*g.g+.19*g.r);
    float rough=.41+dust*.84+film*.33;
    vec3 view=textureLod(tDetail,at+ripple,rough).rgb;
    vec2 slip=vec2(-v.x,v.y)*.006/max(dist,.9);
    view=mix(view,textureLod(tDetail,at+ripple+slip,rough+.36).rgb,.34);
    float f=.042+.958*edge;
    float clear=2.*f/(1.+f);
    float strength=.108+.79*clear+.095*dust+.065*film;
    vec3 radiance=view*(clear*(1.-.19*dust))+body*(.123+.26*dust+.16*film);
    // Only the audience side of the ticket glass. The moving reel
    // omits this pass. The bridal proof brings its own reflected hall.
    if(upstairs>.5 && clay<.5 && n.z>.99 && st.x>=0.)
      teller(view,clear,g,dark,1.-smoothstep(4.9,8.7,dist),radiance,strength);
    light=mix(light,radiance/strength,vis);
    opacity=mix(opacity,strength,vis);
  }
  if (abandoned>.5) {
    vec2 run=grit(q*vec2(1.93,.119)+g.rg*.021).rg;
    float dustLayer=neglect()*smoothstep(-.24,.227,.69*g.r+.41*g.g+.72*run.x+.143*run.y);
    light=mix(light,vec3(.085,.068,.054)*(1.-.71*dark),.72*dustLayer);
    opacity=mix(opacity,.73,dustLayer);
  }
  if (clay>.5) light=vec3(.2);
  gl_FragColor=vec4(air(light,dark),opacity);
}
`
