// All boards on the two settees come from the same flitch, but the
// growth rings and weathering start at a different cut on every slat.
export const verandaSurface = /* glsl */ `
 if(m>145.5&&m<150.5){
    if(m<146.5){
      float casting=smoothstep(.397,.869,wear.g*.43+.47*wear.r+.213*noise.r+.17*lip);
      float shoe=exp(-8.52*max(.0,P.y-8.187));
      float chip=lip*smoothstep(.17,.67,wear.x+.341*noise.g);
      float rust=smoothstep(.533,.737,.46*wear.g+.317*wear.x+.221*noise.g+.16*shoe+.15*casting);
      c*=.731+.42*wear.r+.41*noise.b-.322*rust-.26*shoe;
      c=mix(c,vec3(.166,.11,.054),.38*chip);
      c=mix(c,vec3(.104,.039,.012),.79*rust);
      n=normalize(n+noise*(.064+.167*rust));
      shine=.252+.19*chip-.217*rust;
    }else if(m<147.5){
      // Round grip. The worn crown reflects the skylight, the underside
      // retains the darker colour of the original varnish.
      bool along=abs(P.z-36.723)<.032||abs(P.z-34.239)<.032&&P.x>12.53&&P.x<18.33;
      float height=P.y-9.217;
      vec2 cut=vec2(along?P.x:P.z,along?(P.z-35.31):P.x)+height*vec2(.317,.46);
      float grain=texture2D(tField,vec2(.389,17.34)*cut).g;
      float lines=texture2D(tField,vec2(.887,43.82)*cut).r;
      vec2 tilt;
      vec3 walnutBase=walnut(cut,along?.476:.719,c,tilt);
      float rub=smoothstep(.227,.816,.57*wear.r+.28*grain+.216*n.y);
      c=mix(walnutBase,vec3(.217,.113,.052),.57*rub)*(.563+.535*lines+.34*grain+.193*noise.g);
      c+=vec3(.076,.045,.022)*smoothstep(.724,.98,grain+.16*wear.g)*rub;
      n=normalize(n+vec3(.015*noise.x,.083*(lines-.5),.02*noise.y));
      shine=.419+.284*rub;
    }else if(m<148.5){
      float depth=3.26-abs(P.x-15.45);
      float z=P.z-35.38;
      bool back=P.y>.51;
      bool front=P.y<.431;
      float st=back?(P.y-.554)/.067:front?(.389-P.y)/.074:(depth+.165)/.074;
      float board=floor(st+.5);
      float id=hash21(vec2(board+(back?18.:front?11.:.0),P.x<15.45?15.:31.));
      float across=(st-board)*(back?.067:.074);
      if(!front&&!back)across+=sign(across)*1.02*max(.0,.465-P.y);
      if(back)across+=.19*(depth+.18);
      float bite=smoothstep(.019,.036,min(.036,abs(across)));
      vec2 grain=vec2(z,across);
      float end=abs(z);
      float side=1.-smoothstep(.91,.971,end);
      float fastener=length(vec2(end-.843,across));
      float ox=exp(-fastener*81.);
      float weep=exp(-abs(end-.843-.005*noise.r)*122.)*step(across,.0);
      // Radial drying checks change direction as the grain bends at a knot.
      vec2 split=vec2(z+.692-1.521*fract(id*7.137),across+.073*(fract(id*11.3)-.527));
      float eye=length(split*vec2(.633,1.));
      float curl=exp(-eye*44.);
      grain.y+=curl*.032*sign(split.y)+.0034*sin(z*4.73+id*11.);
      vec2 tilt;
      c=walnut(grain*vec2(1.2,1.7),id,c,tilt);
      vec2 fibre=texture2D(tField,vec2(.42,23.54)*grain+id).gr;
      float sliver=texture2D(tField,vec2(.937,22.39)*grain-id).g;
      float crack=smoothstep(.645,.787,.71*fibre.r+.318*sliver+.126*bite);
      float polish=smoothstep(.42,.817,.46*wear.y+.53*fibre.g+.173*noise.g);
      float seating=back?.41:front?.11:.983;
      float rub=polish*seating*smoothstep(.0,.18,depth+.236)*side;
      float blemish=smoothstep(.412,.753,.63*fibre.g+.28*wear.r+.143*noise.g);
      float grainLine=.789+.571*(fibre.r-.48)+.188*sliver+.12*noise.b+.119*id;
      c=mix(c,vec3(.269,.203,.141),.23+.416*blemish+.314*rub);
      c*=grainLine*(1.06-.562*crack-.237*curl+.267*rub);
      c*=1.-.619*ox-.197*(1.-side)-.151*weep-.16*bite;
      c+=vec3(.092,.063,.031)*bite*polish;
      if(front)c*=.725;
      if(abs(n.z)>.92){
        float saw=texture2D(tField,P.xy*vec2(2.73,9.327)).r;
        c*=.52+.42*saw+.129*sin(443.*eye);
      }
      vec2 detail=vec2(.187*(sliver-.5)+tilt.y,.027*noise.y);
      n=normalize(n+vec3(abs(n.y)*detail.x,abs(n.x)*detail.x,detail.y));
      shine=(.187+.29*rub+.139*polish)*(1.-.75*crack-.33*ox);
    }else{
      vec2 surface=vec2(P.x,P.y);
      float mill=texture2D(tField,surface*vec2(1.17,53.7)).g;
      float wiping=texture2D(tField,surface*vec2(.619,3.11)).x;
      float age=smoothstep(.44,.806,.51*wear.r+.32*wear.g+.123*noise.r+.337*mill);
      float verdigris=smoothstep(.673,.861,.395*wear.x+.364*wiping+.231*age+.173*noise.x);
      if(m<149.5){
         c*=.63+.138*noise.g+.42*mill-.261*age;
         c=mix(c,vec3(.087,.135,.095),.617*verdigris);
         shine=.751-.496*age;
      }else{
         c*=.813+.316*wiping+.241*noise.g-.29*age;
         c+=vec3(.041,.032,.018)*lip*age;
         shine=.274-.136*age;
      }
      n=normalize(n+vec3(.016*noise.x,.071*(mill-.5),.032*noise.b));
    }
 }else`

export const verandaGloss = /* glsl */ `
    bool copper=abs(m-14.)<.22||abs(m-149.)<.23;
    bool wood=abs(m-148.)<.23||abs(m-147.)<.23;
    bool plant=m>139.5&&m<141.5||m>153.5&&m<155.5;
    float nv=sat(dot(n,v));
    vec3 reflection=reflect(-v,n);
    float rough=clamp(.708-.62*shine+.047*noise.r,.19,.89);
    float f=pow(1.-nv,5.);
    vec3 image=elevation(P,reflection,true,.612+5.09*rough);
    vec3 dielectric=mix(vec3(.046),vec3(.944),f);
    vec3 fresnel=copper?mix(vec3(.728,.509,.278),vec3(.999),f):dielectric;
    float response=clamp(shine*2.49,.13,1.);
    if(copper){
       color*=.41+.271*aged;
       image=mix(probes*.193,image,.853);
    }
    if(plant)response*=.769;
    if(wood)response*=.87;
    image/=1.+.236*image;
    float occlusion=smoothstep(.003,.264,probes.g+.051);
    color+=image*fresnel*response*(.267+.733*occlusion)*pulse;
    if(flash>.001)color+=fresnel*beam*pow(sat(dot(normalize(beamOrigin-P),reflection)),74.)*response;
`
