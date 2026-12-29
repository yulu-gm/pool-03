import { court } from './courtLayout'
// Common datum for the grout, cap and string courses. Each 3210 mm storey
// takes thirty courses of glazed brick or fifteen of cut limestone.
export const courtWeather = /* glsl */ `
     bool across=abs(n.z)>.5;
     vec2 wallUV=vec2(across?P.x-10.16:P.z-29.94,P.y);
     vec3 bay=windowAt(P);
     bool lower=P.y<3.21;
     bool green=P.y<.749;
     float scale=lower?1.:2.;
     vec2 pitch=scale*vec2(across?.22041667:.22416667,.107);
     vec2 grid=wallUV/pitch;
     if(!green)grid.x+=.5*mod(floor(grid.y),2.);
     vec2 cell=floor(grid);
     vec2 dist=fract(grid);
     vec2 gap=min(dist,1.-dist)*pitch;
     vec2 footprint=fwidth(wallUV);
     float joint=max(seam(grid.x,.00174/pitch.x,footprint.x/pitch.x),seam(grid.y,.00174/pitch.y,footprint.y/pitch.y));
     float batch=hash21(cell+vec2(32.,147.)*n.xz);
     float cloud=texture2D(tField,wallUV*vec2(.639,.107)).g;
     float streak=texture2D(tField,wallUV*vec2(3.074,.138)).r;
     float oxide=smoothstep(.591,.841,.43*cloud+.32*medium.r+.37*streak+.11*grain.g);
     float rim=1.-smoothstep(.001,.0057+min(.029,px),min(gap.x,gap.y));
     float grime=.084*(grain.x-.5)+.146*(medium.g-.5)+.181*(dust.g-.5);
     float course=mod(P.y,3.21);
     if(green){
       // The high-gloss bottle-green tile has a slight pillow profile.
       // Its reflected windows break at the hand-set mortar lines.
       vec2 bell=pow(abs(dist-.5)*2.,vec2(7.))*sign(dist-.5);
       vec2 bend=.069*bell+.019*(dist-.5)+.009*(grain.rg-.5);
       bend+=.012*vec2(batch-.5,hash21(cell+.344)-.5);
       vec3 N=normalize(n+(across?vec3(bend.x,bend.y,.0):vec3(.0,bend.y,bend.x)));
       float grazing=pow(1.-sat(dot(N,view)),5.);
       vec3 shine=elevation(P,reflect(-view,N),true,.91+.61*batch);
       a=mix(vec3(.028,.092,.076),vec3(.082,.203,.158),batch);
       a*=.924+grime+.166*(grain.b-.5)-.203*rim;
       if(cell.y==6.)a=mix(a,vec3(.02,.068,.057),.71);
       if(cell.y==5.)a=mix(a,vec3(.087,.168,.131),.41);
       a=mix(a,vec3(.214,.232,.192)*(.754+.37*grain.x),joint);
       spec+=min(shine,vec3(1.36))*(.061+.364*grazing)*(1.-.928*joint);
       a*=1.-.336*exp(-max(.0,P.y-.123)*7.43)-.19*oxide;
     }else{
       vec3 stone=vec3(.552,.519,.443);
       if(lower)stone=vec3(.569,.544,.467);
       float saw=.034*(texture2D(tField,wallUV*vec2(.157,5.391)).r-.5);
       vec3 tint=vec3(.119,.103,.076)*(batch-.5);
       a=(stone+tint)*(.958+grime+saw-.043*rim);
       vec3 bedding=vec3(.289,.276,.247)*(.74+.481*grain.r);
       a=mix(a,bedding,joint*(lower?.91:.74));
       float salts=exp(-abs(course-.184)*5.81);
       a*=1.-vec3(.129,.206,.248)*oxide*(.651+.71*salts);
       a*=1.-.21*salts*(.61+.477*streak);
       if(lower){
          vec3 N=normalize(n+vec3(grain.rg-.5,medium.b-.5)*.066);
          spec+=(.014+.107*fresnel)*elevation(P,reflect(-view,N),true,3.181)*(1.-joint);
       }
     }
     // Runoff starts at a chipped end of a sill. An intact bed joint
     // diverts water, a fault bleeds through to the course below.
     bool window=(abs(n.x)>.5||P.y>3.21)&&!(P.z<29.97&&abs(P.x-15.45)>2.65&&P.y>6.42&&P.y<9.63);
     if(window){
       float under=-.921-bay.y;
       float fault=hash21(vec2(floor(wallUV.x-bay.x)+sign(bay.x),floor(P.y/3.21))+n.xz);
       float trail=abs(abs(bay.x)-.893+.061*(streak-.5)+.007*(grain.x-.5));
       float seep=exp(-trail*(13.+24.*fault))*exp(-max(.0,under)*(1.24+fault));
       float apron=1.-smoothstep(.839,1.026,abs(bay.x));
       float black=smoothstep(.37,.86,cloud+.34*streak);
       float tide=smoothstep(-.056,.0,under)*(.599+black*.413);
       float stain=(.122+.51*smoothstep(.471,.892,fault))*seep+.29*apron*exp(-max(.0,under)*5.46);
       a*=1.-vec3(.713,.923,1.)*tide*stain;
       a+=vec3(.017,.012,.006)*exp(-78.*abs(trail-.067))*tide;
     }
     if(!across){
       a*=1.-.173*exp(-abs(P.z-${court.drainZ})*5.6)*(.51+streak);
     }
     float corner=min(min(P.x-10.16,20.74-P.x)+abs(n.x)*12.,
                      min(P.z-29.94,40.7-P.z)+abs(n.z)*12.);
     a*=1.-.27*exp(-max(.0,corner)*2.93)*oxide;
`

export const wellPaving = /* glsl */ `
     vec2 loc=P.xz-vec2(15.45,35.32);
     if(up>.8&&P.y<.1){
        // Cast in 914 mm square bays. A new pour is made up against a
        // brass divider, then ground flush. The chips stop at the strip.
        vec2 grid=loc/.9144;
        float id=hash21(floor(grid));
        vec2 cut=fract(grid)-.5;
        if(id<.5)cut.yx=cut.xy;
        cut*=id<.253||id>.75?-1.:1.;
        vec3 chips=finishTile(cut*.763+.249*id,vec2(1.));
        vec2 offset=dd/.9144;
        float line=max(seam(grid.x,.0027,offset.x),seam(grid.y,.0027,offset.y));
        float shadow=max(seam(grid.x,.0044,offset.x),seam(grid.y,.0044,offset.y));
        float edgeD=max(abs(loc.x),abs(loc.y));
        float margin=abs(edgeD-2.7432);
        float border=edge(margin-.136,px);
        float outline=edge(abs(margin-.165)-.008,px)+edge(abs(margin-.202)-.004,px);
        float outer=edge(abs(edgeD-3.915)-.052,px);
        float separator=max(line*(1.-border),edge(abs(margin-.136)-.004,px));
        vec3 cement=mix(vec3(.246,.269,.241),vec3(.378,.374,.319),smoothstep(.493,1.28,3.291-edgeD));
        cement=mix(cement,vec3(.046,.09,.078),sat(border+outer+outline));
        float wear=texture2D(tField,loc*vec2(.261,.148)).g;
        float flour=.945+.136*(id-.5)+.231*(dust.r-.5)+.173*(medium.g-.5)+.114*(wear-.5);
        a=cement*flour*pow(max(vec3(.123),chips*1.912),vec3(1.572));
        a*=1.-.38*shadow*(1.-line)-.19*dirt;
        a=mix(a,vec3(.286,.226,.133)*(.746+.452*grain.r),separator);
        float flow=exp(-abs(edgeD-4.282)*3.98);
        float queue=1.-smoothstep(.07,1.4,abs(loc.x-.47*loc.y-1.676+.583*(dust.g-.53)));
        float heel=texture2D(tField,mat2(2.189,.132,-1.423,.649)*loc).r;
        float fountain=.54*wear+.33*medium.x+.212*dust.g+.087*grain.b;
        float pools=smoothstep(.632,.821,fountain+.154*flow-.053*queue);
        float buff=smoothstep(.327,.724,fountain+.27*heel);
        float rim=exp(-abs(fountain-.666)*34.)*smoothstep(.11,.424,flow);
        a*=1.-.32*pools-.136*flow-.173*rim;
        a+=.013*rim;
        // Water survives around the drain, while the drier crossing
        // near either doorway is scuffed by passing shoes.
        float threshold=1.-smoothstep(.38,1.383,abs(loc.x-(loc.y>.0?3.61:-.07)));
        float worn=smoothstep(2.67,3.97,edgeD)*(.611+.389*threshold)*(1.-pools);
        gloss=(.59+.326*pools+.068*buff-.092*queue)*(1.-.56*separator)*(1.-.687*worn);
        rough=.437-.317*pools+.074*queue+.112*(1.-buff)+.092*line+.326*worn;
        smear=(medium.rg-.5)*.737+(grain.rg-.5)*.187+(chips.rg-.5)*.181;
        smear*=.51+.429*(1.-pools);
        float grate=abs(abs(edgeD-4.282)-.079);
        float bed=exp(-grate*18.)*(.453+.713*medium.g);
        a*=1.-vec3(.239,.297,.318)*bed;
        vec2 bench=vec2(abs(loc.x)-${court.seat},loc.y-.06);
        float seat=length(max(vec2(.0),abs(bench)-vec2(.234,1.065)));
        float light=length(abs(loc)-vec2(${court.bollard},${court.lampZ}));
        a*=1.-.273*exp(-seat*12.)-.27*exp(-max(.0,light-.129)*14.);
     }else{
        // Honed precast stone upstands and a darker waterproof course.
        vec2 slab=vec2(P.x+P.z,P.y);
        vec3 grit=finishTile(slab*.917,vec2(1.));
        float weep=texture2D(tField,slab*vec2(3.007,.362)).g;
        float salt=exp(-abs(P.y-.112-.06*(medium.r-.5))*52.);
        float toe=exp(-abs(P.y-.029)*22.);
        a=vec3(.379,.38,.348)*(.871+.196*grain.g+.427*(weep-.5))*pow(max(vec3(.186),grit*1.93),vec3(1.283));
        a*=1.-.49*toe-.17*exp(-abs(P.y-.409)*22.);
        a*=1.-.49*edge(P.y-.084,px);
        a+=.049*salt*weep;
     }
`

// A bridge panel is rolled from 4×8 stock cut to each span. Rust starts
// under the plates and at the fixing rows, not at random across the lane.
export const steelWalk = /* glsl */ `
   vec2 coord=P.xz-vec2(10.38,29.94);
   vec2 pitch=vec2(1.125,1.38);
   vec2 board=coord/pitch;
   vec2 off=abs(fract(board+.5)-.5)*pitch;
   float cut=max(seam(board.x,.0018,dd.x/pitch.x),seam(board.y,.0023,dd.y/pitch.y));
   float rim=1.-smoothstep(.005,.054,min(off.x,off.y));
   float bay=min(abs(P.x-11.501),abs(P.x-19.396));
   float turn=abs(P.z-35.505);
   float walk=min(bay,turn+max(.0,abs(P.x-15.45)-4.021));
   float rail=min(abs(P.z-36.723),abs(P.z-34.239)+max(.0,abs(P.x-15.45)-2.928));
   if(P.z<34.24)rail=min(rail,abs(bay-1.034));
   float dirtLine=exp(-rail*8.6);
   float brush=texture2D(tField,vec2(.216,8.597)*coord).r;
   float oxide=texture2D(tField,coord*.627+.092*medium.rg).g;
   float rust=smoothstep(.576,.758,.345*grain.g+.32*medium.x+.413*oxide+.127*rim+.172*dirtLine+.093*brush);
   if(up>.9){
      float run=1.-smoothstep(.013,.772,walk+.211*(medium.r-.5)+.061*sin(1.6*P.x));
      float id=hash21(floor(board)+vec2(.21,-.32));
      vec2 cell=P.xz/.0417;
      vec2 local=fract(cell)-.5;
      float phase=mod(dot(floor(cell),vec2(1.)),2.)*2.-1.;
      vec2 chisel=vec2(local.x+phase*local.y,local.x-phase*local.y);
      float width=max(.023,min(.493,px/.0417));
      float taper=pow(max(.00001,abs(chisel.x)*1.41),3.);
      float shape=abs(chisel.y)+.114*taper;
      float seen=1.-smoothstep(.006,.022,px);
      float swelling=1.-smoothstep(.021-width,.127+width,shape);
      float rib=mix(.081,swelling,seen);
      float flank=sign(chisel.y)*seen*swelling;
      vec2 head=abs(fract((coord-.045)/vec2(.28125,.345)+.5)-.5)*vec2(.28125,.345);
      float fastener=edge(length(head)-.009,px)*edge(off.y-.066,px);
      float polish=smoothstep(.374,.852,.644*medium.r+.54*run+.166*brush);
      float steel=.717+.157*id+.234*grain.r+.153*(dust.r-.47)+.228*polish+.143*(brush-.51);
      vec3 coat=vec3(.078,.091,.089);
      a=coat*steel;
      a=mix(a,vec3(.114,.053,.023)*(.671+.519*oxide),rust*(.93-.37*rib));
      a+=vec3(.057,.058,.052)*rib*(.41+.784*polish)+vec3(.048,.04,.036)*fastener;
      a*=1.-.28*dirtLine-.147*rim-.392*cut-.182*dirt+.297*flank*phase;
      vec3 nf=normalize(vec3(flank*.389+.036*smear.x,1.,-phase*flank*.389+.032*smear.y));
      vec3 room=elevation(P,reflect(-view,nf),true,3.94-1.16*polish);
      room/=1.+room*.389;
      spec+=room*(.0064+.016*rib+.0165*polish+.122*fresnel)*(1.-.862*rust-.076*rim);
   }else{
      float leak=smoothstep(.572,.823,texture2D(tField,q*vec2(.7,.132)).r+oxide*.25);
      a=mix(vec3(.078,.092,.084),vec3(.147,.064,.031),rust*.74+leak*.21);
      a*=.637+.46*grain.r+.24*medium.g-.381*cut-.16*dirt;
   }
`
