// Ground finishes of the plant, parking deck and public corridors.
export const machineFloor = /* glsl */ `
     if(pos.y>5.1){
        // The pump foundation and the steam trap are the only sources
        // here. A dry aisle cannot pick up a white tube from the garage.
        vec2 tray=pos-vec2(40.28,22.26);
        float foundation=rectBorder(tray,vec2(.542,.907));
        float oil=length((tray-vec2(.398,.45))*vec2(1.867,1.074))+
              (trough.r-.53)*.39+.18*(grain.r-.47)+.173*(medium.g-.61);
        float seam=exp(-12.*abs(foundation))*(.31+.936*medium.r);
        vec2 leak=pos-vec2(39.734,17.763);
        float flow=length(vec2(leak.x,leak.y*1.29+.56*leak.x))+
              .33*(trough.g-.53)+.17*(medium.x-.5)+.106*(grain.x-.53);
        float rust=exp(-4.*abs(flow-.346))*(.21+.43*rot+.641*grain.r);
        float oilFilm=sat(1.-smoothstep(.203,.619,oil)+.477*seam);
        float wet=1.-smoothstep(.311,.541,flow);
        float soot=smoothstep(.47,.68,.383*level.g+.343*trough.x+.27*grain.g+.113*rot);
        a*=vec3(1.)-vec3(.399,.489,.54)*oilFilm-vec3(.33,.467,.58)*rust-.122*soot;
        a*=1.-.23*seam-.284*exp(-43.*abs(oil-.459))-.312*wet-.18*exp(-46.*abs(flow-.461));
        gloss=.082+.081*soot+.39*wet+.244*oilFilm;
        rough=clamp(.911-.387*wet-.291*oilFilm-.106*soot,.213,.951);
        smear*=1.-.47*wet;
     }else{
        // Engine drips are offset from the wheel stops, a few older
        // drops sit just beyond the dark perimeter of the main spot.
        vec2 car=pos-vec2(45.44,-10.548);
        vec2 old=pos-vec2(41.92,-14.527);
        vec2 spot=dot(car,car)<dot(old,old)?car:old;
        float roundness=length((spot+vec2(.126,-.042))*vec2(1.126,.831));
        float dots=min(length(spot-vec2(.146,.087))-.049,length(spot-vec2(.081,.157))-.027);
        float trace=min(dots,roundness-.154+.078*(grain.x-.46)+.094*(medium.g-.53));
        trace=min(trace,length((spot+vec2(.204,-.208))*vec2(1.417,.65))-.065+.034*(grain.b-.46));
        trace=min(trace,length(spot-vec2(-.192,-.284))-.023);
        trace+=.024*(grain.b-.511)+.011*rot;
        float stain=1.-smoothstep(-.014,.048,trace);
        a*=vec3(1.)-vec3(.511,.585,.611)*stain-.113*exp(-54.*abs(trace));
        rough=mix(rough,.293,.621*stain);
        gloss+=.214*stain;
     }
`

export const oldRunner = /* glsl */ `
   float centre=abs(path+.214*(dust.g-.52)+.134*(grain.x-.5));
   float turn=length((P.xz-vec2(26.433,43.601))*vec2(.879,.539));
   float reception=length((P.xz-vec2(26.793,28.706))*vec2(.429,.721));
   float wornOut=1.-smoothstep(.12,.871,min(centre,min(turn,reception))+.218*(medium.b-.5));
   float bald=smoothstep(.36,.714,.46*medium.r+.31*grain.g+.271*fibre.x+.247*rot);
   float fade=sat(wornOut*(.482+.653*bald));
   a=mix(a,vec3(.197,.102,.06)*(.671+.57*nap),.61*fade);
   a*=1.-.164*fade-.292*bald*fade;
   a+=vec3(.029,.021,.014)*fade*(.191+.868*abs(view.x));
`

export const returnTraffic = /* glsl */ `
    float path=abs(P.x-47.16+.116*(grain.b-.473));
    float last=length((P.xz-vec2(47.134,-50.892))*vec2(.762,1.112));
    float stop=1.-smoothstep(.071,1.012,last+.16*(dust.b-.5));
    float rub=1.-smoothstep(.197,1.32,path+.194*medium.g);
    float worn=sat(.719*rub+.63*stop);
    float bald=smoothstep(.234,.632,.462*grain.r+.281*medium.x+.227*carpet.y+.181*rot);
    a*=1.-.251*worn*(.51+.82*bald)-.169*stop;
    a+=vec3(.036,.029,.019)*bald*worn*(.482+abs(view.x));
`

export const sweatingSill = /* glsl */ `
   if(abs(P.z-29.94)<.01&&abs(P.x-16.7725)<1.183&&P.y<10.394&&P.y>9.383){
      float x=P.x-16.7725;
      float drop=10.383-P.y;
      vec2 weep=texture2D(tField,vec2(P.x*4.128,P.y*.236)+.016*grain.rg).rg;
      float turn=abs(abs(x)-.791+.024*(weep.x-.52));
      float hook=exp(-24.*turn);
      float stain=exp(-drop*5.4)*edge(abs(x)-.883,.081)+hook*exp(-2.73*drop);
      a*=1.-vec3(.44,.412,.379)*sat(stain)*(.423+.716*weep.r+.41*rot);
      a+=vec3(.153,.133,.086)*hook*exp(-4.71*drop)*smoothstep(.46,.84,weep.g+.4*grain.g);
   }
`

export const moonRim = /* glsl */ `
    if(wall&&abs(P.y+.115)<.289&&P.x>21.41&&P.z< -30.54){
       float rise=P.y+.089+.021*(grain.y-.471)+.047*(medium.x-.49)-.038*weep;
       float shell=smoothstep(.276,.781,.46*grain.r+.344*medium.g+.274*vertical+.194*rot);
       float hair=exp(-136.*abs(rise))*shell;
       float tide=1.-smoothstep(-.014,.096,rise);
       a*=vec3(1.)-vec3(.356,.281,.324)*tide*(.36+.659*shell);
       a+=vec3(.285,.246,.181)*hair;
    }
`
