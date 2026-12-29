import { court } from './courtLayout'
// The slabs of the light well are split at every door. Keep paint,
// sill leaks, cast shadows and joints tied to the whole elevation.
export const courtWeather = /* glsl */ `
     vec2 elevation=vec2(abs(n.z)>.5?P.x:P.z,P.y);
     vec2 brick=elevation/vec2(.464,.258);
     brick.x+=.5*floor(brick.y);
     float mortar=max(seam(brick.x,.007,dd.x/.464),seam(brick.y,.013,dd.y/.258));
     float course=mod(P.y,3.21);
     float batch=hash21(floor(brick));
     float streak=texture2D(tField,elevation*vec2(.607,.053)).g;
     float drips=texture2D(tField,elevation*vec2(2.731,.169)).g;
     float oxide=smoothstep(.64,.921,streak*.58+drips*.31+.293*medium.x+.221*rot);
     a*=.612+.17*batch+.159*grain.g+.186*medium.z+.123*streak;
     a*=1.-.29*mortar-.203*rot+pit*1.21-.16*foot;
     a*=1.-vec3(.209,.315,.391)*oxide;
     bool doorMargin=abs(n.z)>.5&&((P.y<3.21&&abs(P.x-(P.z<35.?15.38:19.06))<1.02)||
                        (P.z<30.&&P.y>=9.63&&P.y<10.72&&abs(P.x-15.45)>2.906));
     if(!doorMargin) a*=1.-.34*exp(-abs(course-.054)*8.)-.41*exp(-abs(course-.253)*17.);
     if(abs(n.x)>.5){
       float offset=P.z-${court.drainZ};
       float bracket=abs(mod(P.y-.614+.8025,1.605)-.8025);
       float plate=rectLight(vec2(offset,bracket),vec2(.097,.051),.034);
       float wallAO=exp(-abs(offset)*8.61);
       float penumbra=exp(-abs(offset-.092)*13.);
       float seep=smoothstep(.387,.741,streak+.16*rot-.13*drips)
                  *exp(-abs(offset+.043*sin(.39*P.y))*6.4);
       a*=1.-.28*wallAO-.47*plate-.146*penumbra;
       a*=1.-vec3(.154,.238,.327)*seep;
       a*=1.-.416*exp(-abs(P.y-25.82)*8.);
     }
     // A projecting sill collects the water from half a bay. It leaves
     // a narrow black recess, a soft angled shadow and a trail at the end.
     vec3 bay=windowAt(P);
     bool glazed=(abs(n.x)>.5||P.y>3.21)&&!(P.z<29.97&&abs(P.x-15.45)>2.65&&P.y>6.42&&P.y<9.63);
     if(glazed){
       float face=abs(n.x)>.5?.21:-.38;
       float under=-.925-bay.y;
       float run=abs(bay.x+face*max(.0,under));
       float apron=(1.-smoothstep(.886,1.041,run))*smoothstep(-.042,.011,under);
       float depth=exp(-max(.0,under)*4.4);
       float contact=edge(abs(bay.x)-.958,.017)*(1.-smoothstep(-.02,.094,under));
       float reveal=exp(-abs(abs(bay.x)-.898)*22.)*edge(abs(bay.y)-.89,.084);
       float sillShade=apron*(.369+.11*streak)*depth;
       a*=1.-sillShade-.31*reveal-.38*contact*smoothstep(-.037,.0,under);
       vec2 salt=texture2D(tField,elevation*vec2(4.79,.117)).rg;
       float drip=abs(abs(bay.x)-.846+.057*(salt.r-.532)+.019*(grain.x-.5));
       float weep=exp(-drip*16.)*exp(-max(.0,under)*1.517);
       float fault=hash21(vec2(floor(elevation.x-bay.x)+sign(bay.x),floor(P.y/3.21))+n.xz);
       float scale=smoothstep(.0,.026,under)*smoothstep(.606,.817,fault+.18*rot);
       a*=1.-vec3(.359,.438,.51)*scale*weep*(.39+.744*drips+.33*salt.y);
       a+=vec3(.011,.008,.005)*exp(-abs(drip-.069)*42.)*scale*depth;
       if(bay.z>.0){
          float rim=length(max(vec2(.0),abs(bay.xy)-vec2(.844,.825)));
          float spill=(1.-smoothstep(.18,.474,rim))*exp(-rim*3.88);
          spec+=(bay.z>1.5?vec3(.062,.078,.112):vec3(.118,.063,.028))
             *spill*(.25+.33*sat(bay.y))*(1.-.56*mortar);
       }
     }
     if(P.y<1.078){
       a*=vec3(.32,.453,.465);
       a*=1.-.53*edge(P.y-.172,px)-.477*exp(-48.*abs(P.y-1.047));
     }
     float corner=min(min(P.x-10.16,20.74-P.x)+abs(n.x)*12.,
                      min(P.z-29.94,40.7-P.z)+abs(n.z)*12.);
     a*=.52+.48*smoothstep(.0,.742,corner);
     if(P.y<2.8&&abs(n.z)>.5){
       float cut=abs(P.x-(P.z<35.?15.38:19.06));
       float door=edge(max(cut-1.02,P.y-2.531),.061);
       a*=1.-.427*door;
     }
`

export const wellPaving = /* glsl */ `
     vec2 loc=P.xz-vec2(15.45,35.32);
     vec2 tile=loc/.714+.5;
     vec2 delta=dd/.714;
     float line=max(seam(tile.x,.004,delta.x),seam(tile.y,.004,delta.y));
     float face=hash21(floor(tile));
     float granite=varied(tCeramic,q*.582).r;
     float clast=smoothstep(.456,.63,grain.g*.63+granite*.34+chipped.x*.24);
     a*=.627+.37*grain.r+.261*medium.y-.237*dirt+.177*clast+pit-.227*rot+.154*(face-.5);
     if(up>.8&&P.y<.1){
        float border=max(abs(loc.x),abs(loc.y));
        float rim=edge(abs(border-3.899)-.193,px);
        float band=edge(abs(abs(border-3.899)-.189)-.011,px);
        a=mix(a,a*vec3(.283,.351,.346),rim);
        a+=vec3(.074,.058,.021)*band;
        a*=1.-.52*line-.47*smoothstep(4.75,5.45,border);
        float margin=abs(border-4.281);
        float flow=exp(-margin*2.11);
        float pool=smoothstep(.466,.742,medium.r*.417+dust.x*.35+.214*polish+.263*flow+.116*face);
        gloss=(.153+.548*pool)*(1.-.764*line);
        rough=.628-.399*pool+.109*line;
        smear*=.374+.27*(1.-pool);
        a*=1.-.341*pool-.19*flow;
        // Iron staining and a narrow damp joint against the grating.
        float edgeRun=abs(margin-.085);
        float dampEdge=exp(-edgeRun*20.)*(.34+.74*clast);
        a*=1.-vec3(.291,.324,.365)*dampEdge;
        gloss+=.15*dampEdge;
        // Legs of the two benches and the planters occlude the sky at
        // their toes. Offset the longer shadow toward the near wall.
        vec2 plinth=vec2(abs(loc.x)-${court.seat},loc.y-.06);
        vec2 dud=abs(plinth)-vec2(.234,1.065);
        float footfall=length(max(vec2(.0),dud));
        vec2 bed=vec2(loc.x<.0?loc.x+3.808:loc.x-3.72,abs(loc.y)-3.747);
        if(loc.x<.0||loc.y<.0)footfall=min(footfall,length(max(vec2(.0),abs(bed)-vec2(.81,.787))));
        float footLight=length(abs(loc)-vec2(${court.bollard},${court.lampZ}));
        float basePipe=length(vec2(abs(loc.x)-${court.leader},P.z-${court.drainZ}));
        a*=1.-.621*exp(-max(.0,min(footLight,basePipe)-.126)*15.);
        a*=1.-.61*exp(-footfall*6.37)-.117*rectLight(plinth-vec2(.17,-.079),vec2(.346,1.041),.204);
     }else{
        float ledge=up>.5?.177:1.;
        float toe=exp(-abs(P.y-.029)*22.);
        float leak=texture2D(tField,vec2((P.x+P.z)*2.39,P.y*.408)).r;
        a*=.853+.28*clast-.47*toe-.18*exp(-abs(P.y-.407)*30.);
        a*=ledge*(.823+.35*leak);
        a*=1.-.33*edge(P.y-.043,px);
     }
`
