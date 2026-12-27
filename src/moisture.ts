// Moisture travels from a source, following the grout and the direction
// of gravity. Most of the glazed envelope is left intact for daylight.
export const flowToDrain = /* glsl */ `
    if(P.x>4.413&&P.x<6.297&&P.z>16.354&&P.z<19.51){
       vec3 fines=texture2D(tField,q*5.713+.037*s.rb).rgb;
       float coarse=.53*grain.r+.28*fines.g+.19*s.b;
       float wicking=.953*exp(-rimD*117.);
       float x=P.x-5.34;
       if(n.y>.9){
          vec2 sink=P.xz-vec2(5.34,17.204);
          float sill=max(abs(sink.x),abs(sink.y));
          float deposit=exp(-39.*abs(sill-.091))*(.444+.901*coarse);
          float shade=exp(-19.6*min(abs(P.z-16.36),min(abs(P.x-4.425),abs(P.x-6.285))));
          float run=length((sink+vec2(.021,.106))*vec2(1.24,.693));
          float margin=run-.208+.076*(s.x-.52)+.065*(grain.y-.5)-.032*wicking;
          float trace=exp(-115.*abs(margin))*smoothstep(.351,.631,coarse+.13*patina);
          a*=1.-vec3(.35,.488,.51)*sat(.63*shade+.646*deposit+.56*trace+.22*wicking*exp(-3.*run));
          a+=vec3(.168,.135,.081)*trace*(.21+.71*fines.x);
          rough+=.172*deposit;
       }else if(abs(n.y)<.22){
          float low=exp(-10.*abs(P.y))*(.433+.768*coarse);
          float corner=exp(-14.*(abs(P.z-16.36)+abs(abs(x)-.931)));
          float fall=0.,cut=0.;
          if(abs(P.z-16.36)<.021){
             float cascade=texture2D(tField,vec2(P.x*8.461,P.y*.274)+.043*grain.rb).r;
             float wander=.019*(s.r-.5)+.012*(grain.y-.5);
             float left=abs(x+.093+wander),right=abs(x-.093+wander-.006);
             float handle=max(exp(-43.*left),.623*exp(-58.*right));
             float dish=abs(abs(x-.471+wander+.014*(cascade-.5))-.079);
             float below=1.-smoothstep(.895,.941,P.y);
             float crust=abs(length(vec2(min(left,right),P.y-.97))-.062);
             cut=exp(-197.*crust)*(.49+.75*fines.r);
             float lift=smoothstep(.228,.779,.53*cascade+.201*fines.g+.39*grain.y+.27*patina);
             float reach=x>.471?.751:.287;
             float soap=exp(-41.*dish)*(1.-smoothstep(1.16,1.214,P.y))*smoothstep(reach-.27,reach+.36,P.y+.176*(lift-.5));
             fall=(below*handle*(.41+.69*P.y)+soap*.706)*(.382+1.063*lift);
             fall+=.38*wicking*exp(-6.*abs(x+.071))*below*lift;
             a+=vec3(.224,.182,.14)*(.58*cut+.38*soap*lift)*smoothstep(.338,.678,fines.x);
          }
          float loss=sat((.571*low+.31*corner)*(.41+.49*wicking+.51*coarse)+.68*fall+.48*cut);
          a*=1.-loss*vec3(.38,.507,.562);
          a=mix(a,vec3(.207,.119,.042),smoothstep(.41,.87,fall+cut)*.44*coarse);
          gloss*=1.-.784*loss;
          rough+=.269*loss;
       }
    }
    if(n.y>.92&&P.z>12.46&&P.z<13.64&&P.x> -2.91&&P.x<1.795){
       // The hinges move. This iron stain stays under the locker frame.
       float across=P.x+.53;
       float foot=length(vec2(max(abs(across)-1.836,.0),max(P.z-12.948,.0)));
       float join=abs(fract((P.x+2.37)/.46+.5)-.5)*.46;
       float pin=exp(-19.*join);
       float rust=exp(-9.3*foot)*(.58+.762*pin);
       float pocket=.32+.54*smoothstep(.29,.691,.49*s.r+.513*grain.b+.147*patina);
       float extension=exp(-4.64*foot)*exp(-132.*rimD);
       float speck=texture2D(tField,P.xz*6.04+.013*s.rb).r;
       float scale=smoothstep(.427,.694,.502*grain.b+.284*speck+.299*grain.g+.32*patina+.158*pin);
       float bloom=sat(.64*extension+.82*rust)*(.513+.64*scale);
       a*=1.-vec3(.18,.328,.372)*bloom;
       a=mix(a,vec3(.156,.085,.034)*(.72+.681*grain.x),sat(1.312*bloom*scale*pocket));
       gloss*=1.-.786*bloom;
    }
    if(n.y>.931&&abs(P.y)<.015&&(P.x< -6.39&&abs(P.z-.3)<1.16||P.z>6.49&&P.z<7.61&&abs(P.x-2.45)<1.16)){
       // Two dissimilar flanges, a calcium crust and a short run to the channel.
       vec2 t=P.x<.0?vec2(P.z-.3,-P.x-6.734):vec2(P.x-2.45,P.z-6.834);
       float lateral=abs(t.x)-.298;
       float r=length(vec2(lateral,t.y));
       float ring=r-.101+.022*(grain.g-.5)+.031*(s.y-.51)+.007*(grain.r-.5);
       float mineral=smoothstep(.298,.693,.38*s.r+.51*grain.g+.18*grain.r+.283*patina);
       float shell=(1.-smoothstep(.003,.015+footprint,abs(ring)))*mineral;
       float old=exp(-22.*abs(r-.079))*(.36+.687*mineral);
       float run=exp(-16.*abs(lateral+.098*t.y+.042*(grain.x-.5)))*(1.-smoothstep(-.281,.025,t.y));
       run*=smoothstep(-.341,-.251,t.y)*(.36+.612*mineral);
       a*=vec3(1.)-vec3(.279,.37,.441)*sat(.867*old+.431*run+.267*exp(-4.*r)*exp(-87.*rimD));
       a+=vec3(.331,.269,.156)*shell;
       rough+=.186*(shell+.35*old);
       gloss*=1.-.81*shell-.134*old;
    }
`

export const floodedStock = /* glsl */ `
    vec2 offset=P.xz-vec2(13.938,-36.813);
    vec2 d=abs(mat2(.981,.193,-.193,.981)*offset)-vec2(.221,.32);
    float muck=length(max(vec2(.0),d))+.034*(grain.x-.5)+.018*(s.b-.5);
    float shoe=1.-smoothstep(.006,.131,muck);
    a*=vec3(1.)-vec3(.322,.428,.494)*shoe*(.38+.933*grain.g);
`

export const wickedPaper = /* glsl */ `
    // The flood has receded. Horizontal joins, lifted lap seams and bubbles
    // break the old high-water mark above the live meniscus.
    if(P.z< -30.53&&P.y<.997){
      vec2 sheet=vec2(abs(n.x)>.5?P.z:P.x,P.y);
      sheet.x+=.582*dot(n.xz,P.xz);
      vec3 body=texture2D(tField,sheet*vec2(1.84,.413)+.059*s.rb).rgb;
      vec3 pores=texture2D(tField,sheet*vec2(5.837,3.79)+.017*grain.xy).rgb;
      float capillary=texture2D(tField,sheet*vec2(8.471,.317)+.019*body.gb).g;
      float lap=abs(fract((q.x+.09)/.612+.5)-.5)*.612;
      float bridge=exp(-33.*lap);
      float pier=1.-smoothstep(.69,1.47,length(P.xz-vec2(13.28,-37.7)));
      float wall=exp(-4.*abs(P.z+39.52))*(1.-smoothstep(.13,.856,min(abs(P.x-12.52),abs(P.x-17.295))));
      float start=.32+.46*pier+.57*wall;
      float flow=smoothstep(.299,.811,.539*capillary+.44*body.x+.247*patina);
      float top=P.y-.251-(.081+.153*start)*body.x-.081*(grain.b-.51)-.018*(pores.r-.48)
                -.291*start*flow-.146*bridge*flow-.062*oxide;
      float wetFront=1.-smoothstep(-.28,.103,top);
      float line=exp(-74.*abs(top))*smoothstep(.24,.724,body.g+.11*grain.x);
      float growth=smoothstep(.495,.79,.45*grain.g+.35*pores.r+.17*body.g+.174*flow+.14*patina);
      float plume=wetFront*(.271+.474*growth+.417*flow);
      a*=1.-vec3(.399,.371,.305)*plume;
      a*=1.-vec3(.334,.428,.462)*line;
      float lifted=.49*pores.x+.41*grain.b+.16*capillary+.24*patina+.14*bridge;
      float rim=(1.-smoothstep(.027,.195,abs(top)))*start;
      float blister=smoothstep(.562,.709,lifted);
      float split=exp(-61.*abs(lifted-.642))*rim;
      a=mix(a,vec3(.511,.415,.261)*(.63+.68*body.g),.692*rim*blister);
      a*=1.-.61*split-.329*bridge*growth*wetFront;
      a+=.136*exp(-45.*abs(lifted-.71))*rim;
      normal=normalize(normal+vec3(n.z,0.,-n.x)*.235*(pores.r-.49)*rim+vec3(.0,.191*rim*(grain.r-.5),.0));
    }
`

export const brokenFacing = /* glsl */ `
      // Two exposed corners in the long office aisle. A furniture strike
      // takes the paper off both sides of one edge at the same height.
      float radius=min(length(P.xz-vec2(25.77,6.39)),length(P.xz-vec2(28.54,2.07)));
      if(radius<.815&&P.y<1.19){
         vec3 tears=texture2D(tField,q*vec2(2.478,4.36)+.046*grain.rb).rgb;
         bool right=P.x>27.;
         float desk=P.y-(right?.541:.698)-.028*radius+.01*(grain.g-.47);
         float lengthM=right?.076:abs(n.x)>.5?.148:.431;
         float broken=.041*(tears.r-.53)+.036*(grain.x-.57)-.027*patina;
         float kick=length(vec2(radius*.35,(P.y-.149)*.827))-.041+broken;
         float slash=max(radius-lengthM-.11*(s.g-.5),abs(desk)-.013+broken+.031*(score-.46));
         float lower=max(radius-1.16*lengthM,abs(desk+.031-.018*radius)-.003+.173*broken);
         float worn=min(min(kick,slash),lower);
         float strip=radius-(right?.028:.009)+.061*(tears.r-.5)+.022*(s.r-.45);
         float curl=1.-smoothstep(.2,.867,P.y-.022*(tears.g-.5));
         float nick=1.-smoothstep(-footprint,.002+footprint,min(worn,strip+.09*(1.-curl)));
         a*=1.-.362*exp(-76.*abs(worn-.011))-.172*curl*exp(-13.*radius);
         a=mix(a,mix(vec3(.155,.077,.032),vec3(.539,.435,.266),smoothstep(.32,.697,tears.g)),nick);
         a+=vec3(.228,.158,.078)*exp(-127.*abs(worn-.004))*smoothstep(.29,.697,tears.x);
         a*=1.-.369*exp(-97.*abs(desk-.019))*smoothstep(.213,.613,score)*(1.-smoothstep(.0,lengthM,radius));
         if(right){
            float peel=strip+.006*grain.b+.087*abs(P.y-.493);
            a+=vec3(.372,.314,.201)*exp(-161.*abs(peel))*smoothstep(.235,.616,tears.x);
            a*=1.-.516*exp(-117.*abs(peel-.015))*curl;
         }
      }
`
export const turnedPile = /* glsl */ `
    vec2 cornerA=pos-vec2(25.77,6.39), cornerB=pos-vec2(28.54,2.07);
    float arcA=abs(length(cornerA)-.766)+max(.0,-min(cornerA.x,cornerA.y));
    float arcB=abs(length(cornerB)-.847)+max(.0,-min(-cornerB.x,cornerB.y));
    float curve=1.-smoothstep(.048,.667,min(arcA,arcB)+.176*(s.x-.51)+.086*(tuft.b-.5));
    float pressed=sat(curve*(.57+.914*rub)+.11*footpath);
    a*=vec3(1.)-vec3(.358,.321,.245)*pressed;
    a+=vec3(.041,.03,.015)*pressed*abs(view.x)*(.36+.82*streak);
    // Dents in backing from a former filing pedestal and a local drink spill.
    vec2 desk=mat2(.992,-.12,.12,.992)*(pos-vec2(27.828,8.813));
    vec2 sides=abs(desk)-vec2(.275,.316);
    float edgeD=max(sides.x,sides.y)+.033*(tuft.g-.5);
    float hollow=length(sides+.041);
    a*=1.+.132*(1.-smoothstep(-.037,.058,edgeD))-.196*exp(-68.*abs(edgeD))-.631*exp(-sq(43.*hollow));
    float stain=length((desk-vec2(-.304,.513))*vec2(.763,1.129))+.132*(s.r-.45)+.036*tuft.g;
    float coffee=(1.-smoothstep(.081,.236,stain))+.637*exp(-67.*abs(stain-.177));
    a*=1.-vec3(.241,.313,.449)*coffee*(.512+.834*tuft.r);
`
