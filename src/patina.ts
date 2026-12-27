// Small, location-dependent histories for stationary fittings. No marks
// on controls, serial plates, moving mechanisms or the printed inserts.
export const furnitureAge = /* glsl */ `
 if(abs(m-2.)<.22){
   bool front=P.y>1.018&&P.y<1.117&&P.x>23.316&&P.x<23.911&&abs(P.z-35.32)<2.959;
   bool returns=P.y>.88&&P.y<.972&&P.z< -51.72&&P.z> -52.443&&abs(P.x-47.16)<2.542;
   if(front||returns){
      float along=front?P.z-35.39:P.x-47.16;
      float trim=front?23.909-P.x:-51.7235-P.z;
      float top=front?1.113-P.y:.9685-P.y;
      float radius=length(vec2(trim,top));
      vec3 sand=texture2D(tField,sheet*5.429+.057*wear.gr).rgb;
      float use1=abs(along+.038),use2=abs(along-(front?.936:-.71));
      float rubbed=exp(-sq(use1*1.941))+.731*exp(-sq(use2*2.41));
      float fade=exp(-8.*radius)*(.219+.832*rubbed)*(.57+.879*wear.r);
      float edgeLoss=exp(-78.*radius);
      float nick=smoothstep(.514,.724,sand.r*.48+noise.r*.211+wear.g*.44+.263*patina+.156*rubbed);
      float chip=sat(1.63*edgeLoss*nick+.139*fade*nick);
      float segment=abs(along-(front?.217:-.491));
      float catchLine=exp(-164.*abs(top-.017+noise.g*.004))*exp(-37.*abs(trim));
      float ding=exp(-15.*segment)*catchLine*(.613+1.241*sand.x);
      chip=sat(chip+ding);
      float scratch=abs(trim-.128+.071*along+.001*noise.y);
      float score=exp(-379.*scratch)*smoothstep(.269,.567,sand.g)*exp(-sq((along-.312)*5.61));
      c=mix(c,vec3(.393,.179,.076)*(.592+.866*sand.g),sat(.571*fade));
      c=mix(c,vec3(.491,.281,.109),sat(chip+.813*score));
      c*=1.-.47*exp(-98.*abs(radius-.019))*nick;
      c*=1.-.287*exp(-109.*abs(top-.029))*exp(-47.*abs(trim))*smoothstep(.417,.684,sand.x+.117*noise.g);
      shine=clamp(shine+.177*fade-.287*chip,.035,.78);
   }
   if(P.z< -39.98&&P.z> -50.96&&P.x>37.831&&P.x<59.309&&P.y<2.235){
      float level=floor((P.y-.164)/.322+.5);
      float height=P.y-.164-level*.322;
      vec3 grain=texture2D(tField,sheet*4.79+vec2(level*.317,.218)).rgb;
      // Fine back dust and pinprick chips where cassettes were pulled out.
      if(abs(height)<.028){
        vec2 band=vec2(floor(-P.z*3.62),level+floor(P.x));
        float tossed=hash21(band);
        float x=fract(-P.z*3.62);
        float gap=1.-smoothstep(.201,.247,abs(x-.5)+.08*noise.g);
        float ghost=step(.781,tossed)*gap;
        float film=(1.-.813*ghost)*(.231+.664*grain.g)*smoothstep(.731,.931,n.y);
        float breach=smoothstep(.539,.698,.51*grain.g+.31*wear.x+.21*noise.g+.237*patina);
        float chipped=exp(-abs(height-.012)*99.)*breach*sat(1.-.098*level);
        float blunt=exp(-88.*abs(height-.011))*smoothstep(.36,.663,.427*grain.r+.629*wear.g+.263*patina)*step(.43,tossed);
        c=c*(1.-.223*film)+vec3(.154,.128,.094)*film;
        c=mix(c,vec3(.419,.247,.112),sat(chipped*1.21));
        c*=1.-.53*breach*exp(-89.*abs(height-.001))-.482*blunt;
        shine*=1.-.743*film;
      }
   }
 }else if(abs(m-14.)<.22&&abs(P.x-23.852)<.031&&abs(P.z-35.32)<2.86&&P.y<.146){
   float toe=exp(-sq((P.z-35.516)*1.32));
   c*=1.+.512*toe-.474*aged;
   shine+=.18*toe;
 }
 // Tea wicks along the weave under the one toppled cup on the west table.
 // Distance continues down the pleats, with only the centre reaching the hem.
 if((abs(m-8.)<.22||abs(m-61.)<.22)&&P.x< -4.039&&P.x> -4.897&&abs(P.z-36.229)<.52&&P.y<.786){
   bool drape=m>60.;
   float u=drape?.433+(.765-P.y):P.x+4.5425;
   float x=P.z-36.229-.104*u;
   vec2 map=vec2(u,x);
   vec3 blot=texture2D(tField,map*vec2(1.131,2.011)+.065*noise.rg).rgb;
   vec3 yarn=texture2D(tField,map*vec2(6.251,7.872)+.024*blot.rg).rgb;
   float rough=.098*(blot.x-.5)+.024*(yarn.g-.5)+.011*noise.g;
   float pool=length(vec2((u-.092)*.837,x))-.137;
   float path=max(abs(x-.029*sin(15.*u))-.068+.058*u,max(-u,.731*max(u-.718,.0)-.031));
   float spill=min(pool,path)+rough;
   float rind=exp(-151.*abs(spill));
   float stain=1.-smoothstep(-.042,.021,spill);
   c*=1.-vec3(.157,.311,.444)*sat(.91*stain+.411*rind)*(.631+.761*blot.g);
   shine*=1.-.571*stain;
 }
`

export const ironAge = /* glsl */ `
 // Oxide runs from the low point of a failed seal on rack 3 across
 // the steel lip, onto the recessed black toe and down to the tile.
 if((abs(m-1.)<.22||abs(m-26.)<.22)&&P.y>4.079&&P.y<4.291&&abs(P.x-41.01)<.073&&abs(P.z-14.367)<.393){
    float down=4.28-P.y;
    float d=P.z-14.367+.008*noise.g+.026*down;
    float reach=1.-smoothstep(.109,.194,down+.04*noise.r);
    float pool=exp(-34.*down)*exp(-24.*abs(d));
    float run=exp(-119.*abs(d))+.62*exp(-168.*abs(d-.027));
    float stain=sat((.27+wear.r+.461*noise.g)*reach*(.51*run+pool));
    c=mix(c,vec3(.135,.06,.021)*(.827+.327*noise.x),.819*stain);
    shine*=1.-.473*stain;
 }
 // Drawer faces are a separate paint batch from the telephone exchange.
 if(abs(m-26.)<.23&&P.y>4.146&&P.y<4.834&&abs(P.z-21.198)<.026&&abs(P.x-44.057)<2.621){
   float y=P.y-4.08;
   float along=abs(P.x-44.057);
   float x=along<1.57?along-.99:along-2.224;
   float dy=mod(y-.181+.145,.251)-.126;
   vec3 fines=texture2D(tField,sheet*5.333+.036*wear.rg).rgb;
   float reach=length(vec2(x,.83*dy))+.014*noise.r;
   float hand=1.-smoothstep(.048,.178,reach);
   float base=1.-smoothstep(.082,.204,y+.031*noise.g);
   float rim=exp(-117.*abs(dy+.094));
   float dust=smoothstep(.321,.685,.46*wear.r+.34*fines.x+.22*noise.g+.29*patina+.138*rim);
   c*=1.-vec3(.29,.342,.381)*hand*(.79+.531*dust)-.276*rim-.13*base;
   float nick=smoothstep(.531,.827,.213*dust+.326*fines.r+.164*patina+.266*rim+.194*base+.24*hand);
   c=mix(c,vec3(.123,.047,.013),nick);
   shine=clamp(shine+.077*hand-.28*nick,.072,.576);
 }
 if(P.y>4.1&&P.y<6.44&&P.z>9.51&&P.z<15.48&&P.x<50.018&&abs(m-26.)<.23){
    float dust=smoothstep(.183,.936,n.y)*sat(.39+.64*wear.g+.364*noise.x);
    c=mix(c,vec3(.187,.164,.129),dust*(.279+.22*wear.x));
    shine*=1.-.63*dust;
 }
 if(P.y>8.163&&P.y<8.928&&abs(m-26.)<.22&&abs(P.z-27.039)<.081&&abs(P.x-23.544)<.143){
    float level=P.y-8.354;
    float paint=smoothstep(.381,.77,.211*noise.r+.358*wear.r+.37*patina+.492*exp(-13.*abs(level)));
    c=mix(c,vec3(.132,.076,.038),paint);
    c+=vec3(.146,.132,.101)*smoothstep(.597,.923,paint+.23*noise.g);
 }
 if(P.y>8.36&&P.y<8.574&&abs(P.z-26.698)<.34&&abs(P.x-27.083)<.283&&abs(m-29.)<.21){
    float seam=min(abs(P.y-8.365),abs(P.y-8.565));
    float spill=1.-smoothstep(.0,.087,P.y-8.356+.047*noise.r+.05*(wear.g-.5));
    c*=1.-vec3(.291,.369,.442)*spill-.123*exp(-91.*seam)-.218*aged;
 }
 if(abs(m-26.)<.23&&P.y<1.01){
   // Stoving enamel on the filing pedestals. The soaked one sheds
   // flakes as water wicks up each return, above the actual waterline.
   bool flood=abs(P.x-13.938)<.53&&abs(P.z+36.813)<.646;
   bool dry=abs(P.x-12.892)<.593&&abs(P.z+12.073)<.491;
   if(flood||dry){
     float level=P.y+(flood?.54:.0);
     vec3 blister=texture2D(tField,mat2(5.83,-1.81,1.81,5.83)*sheet+.017*wear.rg).rgb;
     vec3 drip=texture2D(tField,vec2(sheet.x*3.162,P.y*.216)+.017*blister.rg).rgb;
     float line=abs(level-(flood?.464:.083)+.095*noise.r+.029*(drip.g-.56));
     float joint=min(abs(level-.704),abs(level-.387));
     float crest=exp(-14.*line)+.42*exp(-46.*joint)+.39*exp(-45.*abs(level-.738));
     float wet=flood?smoothstep(.014,.189,.232-P.y):.19;
     float scale=.393*blister.r+.21*noise.g+.331*drip.g+.228*patina+.136*wet+.183*crest;
     float rust=smoothstep(.583,.764,scale);
     float edge=exp(-32.*abs(scale-.608));
     c*=1.-.188*crest-.157*wet*(.641+drip.b);
     c=mix(c,vec3(.151,.056,.017)*(.61+.61*blister.b),.889*rust);
     c+=vec3(.042,.029,.018)*edge;
     shine*=1.-.751*rust;
   }
 }
 if(P.x>38.18&&P.x<41.158&&P.z>16.96&&P.z<23.318&&P.y<1.591){
    if(abs(P.z-17.73)<.41&&P.x>39.104&&P.x<39.835&&P.y>.92&&
       (abs(m-72.)<.22||abs(m-7.)<.22||abs(m-1.)<.22||abs(m-14.)<.22)){
       vec3 offset=P-vec3(39.78,1.26,17.73);
       float neck=abs(offset.x+.061);
       float joint=abs(abs(offset.z)-.269);
       float underside=1.-smoothstep(-.246,.047,offset.y);
       vec3 dust=texture2D(tField,sheet*5.148+.061*wear.rg).rgb;
       float run=exp(-32.*abs(offset.z+.022*noise.g))*(1.-smoothstep(-.187,.037,offset.y));
       float source=exp(-29.*joint)+exp(-21.*neck)+.593*run;
       float stain=sat(source*(.238+1.07*underside));
       float erode=.37*dust.x+.183*noise.r+.449*wear.g+.314*patina+.249*stain;
       float salt=smoothstep(.528,.711,erode)*stain;
       float scale=smoothstep(.32,.734,erode)*stain;
       c=mix(c,vec3(.167,.052,.013),sat(.98*scale+.36*run));
       c=mix(c,vec3(.538,.453,.307)*(.46+.92*dust.r),.868*salt);
       c*=1.-.331*scale;
       shine*=1.-.86*stain;
    }
    if(P.z>21.259&&P.y<.292&&abs(P.x-40.28)<.589&&(abs(m-56.)<.22||abs(m-7.)<.22)){
       vec2 base=P.xz-vec2(40.28,22.26);
       float bolt=length(abs(base)-vec2(.449,.796));
       float rail=abs(abs(base.x)-.314);
       float pump=length((base-vec2(.227,.497))*vec2(1.,.473));
       float oil=exp(-19.*bolt)+.616*exp(-7.*rail)+.552*exp(-5.*pump);
       float smear=smoothstep(.467,.745,.68*oil+.34*wear.g+.231*noise.r+.17*patina);
       c*=vec3(1.)-vec3(.561,.642,.671)*smear;
       shine+=.17*smear;
    }
 }
 if(P.x>35.8&&P.z<2.13&&P.z> -27.51&&P.y<.766&&(abs(m-6.)<.22||abs(m-45.)<.22)){
    // Rubber guards and the ends of the reflective yellow bands on B1.
    vec2 post=min(abs(P.xz-vec2(43.68,-12.54)),abs(P.xz-vec2(50.72,-19.62)));
    float contact=length(post-vec2(.385,.386));
    float ride=abs(P.y-.367-.057*noise.r);
    float scuff=exp(-8.1*contact)*exp(-8.*ride);
    float wheel=1.-smoothstep(.071,.167,P.y);
    float dirt=smoothstep(.394,.751,.47*wear.g+.346*noise.r+.183*patina+.186*aged+.521*scuff+.19*wheel);
    float mark=exp(-83.*abs(P.y-.359+.037*noise.r-.091*post.x))*exp(-7.*contact);
    if(m>40.){
       float end=1.-smoothstep(.0,.19,min(min(tc.x,1.-tc.x),min(tc.y,1.-tc.y)));
       float abrasion=sat(.713*dirt*(.471+.918*end)+.987*mark);
       c=mix(c,vec3(.023,.024,.018),abrasion);
       emit*=1.-.946*abrasion;
    }else c+=vec3(.124,.108,.069)*sat(.47*dirt+1.171*mark);
    shine*=1.-.67*dirt;
 }
`
