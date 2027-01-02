// Surface wear is evaluated in metres. Mixed panel colours use the same
// coordinate system as the ceiling grid; marks in the floor field are fixed
// to the building rather than the camera or a moving door.
export const innWool=/* glsl */`
      if(hotel){
        // Axminster pile. The yarn is resolved only at close range and
        // reflects more light when brushed away from the traveller.
        vec2 bundle=vec2(.0054,.0041);
        vec2 rib=cos(q*(6.283185/bundle)+.19*wide);
        rib*=1.-smoothstep(bundle*.17,bundle*.48,deriv);
        float wear=clamp(1.61*trail+.163*fibre+.201*wide,.0,1.);
        float sweep=grain(q*vec2(.031,.118));
        float lean=tanh(5.*sin(p.x*2.427+wide*.44+sweep*.61));
        float sheared=lean*V.x*pow(max(.0,1.-abs(dot(n,V))),1.61);
        color*=1.+.156*wide+.33*fibre+.166*sweep+.136*(rib.x+.75*rib.y)+.135*sheared;
        color=mix(color,color*vec3(1.019,1.146,1.232)*(.758+.54*wide),.331*wear);
        gloss+=.25*wear;rough-=.096*wear;
      }
`
export const wallFinish=/* glsl */`
    float wall=floor(dot(p.xz,n.xz)*7.+.5);
    vec2 repeatUV=q/paperRoll.xy;
    float strip=floor(repeatUV.x);
    float bias=hash(vec2(strip,wall));
    float press=stripe(repeatUV.x,.00254,deriv.x/paperRoll.x)*(1.-smoothstep(.008,.064,deriv.x));
    vec3 ink=textureGrad(tPaper,repeatUV+vec2(.0,.004*bias)+office*vec2(.0026,-.0018)*wide,dFdx(q)/paperRoll.xy,dFdy(q)/paperRoll.xy).rgb;
    float weave=ink.r;
    if(quality>.5){
      // The cylinder raises the leaves about 0.3 mm. At a butt joint
      // the wet paper returns gently into the pressed edge.
      float offset=(fract(repeatUV.x+.5)-.5)*paperRoll.x;
      float turn=sign(offset)*(1.-smoothstep(.0007,.0049,abs(offset)));
      slope+=(ink.gb-128./255.)*paperRoll.z*.754;
      slope.x-=.085*turn*(1.-smoothstep(.0016,.009,deriv.x));
    }
    float yellow=paperNoise(q*.514)*.68+paperNoise(q*.153)*.32;
    float toe=exp(-abs(p.y-.139)*10.);
    // Sample the actual walking surface on THIS side of the partition.
    // A counter, tall cabinet or desk in the cart's path protects the
    // paper behind it. Empty wall runs outside working aisles stay clean.
    float brushing=1.,passage=1.,shift=.0;
    if(office>.5){
      vec2 apron=textureLod(tSite,(p.xz+.49*n.xz-site.xy)*site.zw,1.25).rg;
      float openAisle=1.-smoothstep(.13,.59,apron.r);
      float travelled=smoothstep(.012,.32,apron.g);
      shift=.138*(hash(vec2(wall,12.3))-.5);
      brushing=openAisle*travelled;
      passage=brushing*smoothstep(.035,.457,apron.g);
    }
    float hand=exp(-abs(p.y-.946+shift+wide*.06)*6.);
    float cut=1.-smoothstep(.02,.51,abs(p.y-.31));
    float tide=paperNoise(q*vec2(.63,.09))-.62;
    float wisp=grain(q*vec2(.215,.0032)+.044*wide);
    float run=smoothstep(.03,.43,wisp+tide*.6);
    float residue=smoothstep(-.08,.42,.42*wide+grain(q*vec2(.0012,.0043)));
    float height=.03+.413*residue+.157*run+.24*tide;
    float rising=smoothstep(height-.025,height+.048,height*2.-p.y+.017*fibre+.031*wide);
    float damp=rising*(.17+.79*history.b)*(.57+.47*residue);
    damp+=.14*history.b*run*cut;
    float scuff=grain(q*vec2(.026,1.15)+.06)*.39+wide*.23;
    float rub=hand*brushing*smoothstep(-.06,.16,scuff)*(.095+.17*residue);
    float stainBand=exp(-abs(p.y-height-.02*wide)*64.);
    float age=toe*(.22-.17*wide)+rub+.077*cut*residue;
    float seamBand=office>.5?.940+.115*bias-.28*press:.955+.088*bias-.216*press;
    color*=vec3(1.033,1.009,.993)*(1.+paperRoll.z*(weave-1.)+.405*(yellow-.678)+wide*.15+fibre*.096-age)*seamBand;
    color*=1.-vec3(.37,.44,.51)*(damp+(.037+.26*history.b)*stainBand);
    color*=1.-stain*(.27+max(0.,.83-p.y)*(.64+wide));
    if(office>.5){
      // Below the handrail polish and the rubbed paper above the cove
      // lie in different bands, with sparse wheel strikes between them.
      float edge=abs(fract(q.x/.53+.5)-.5);
      float gum=exp(-edge*58.)*smoothstep(-.22,.29,wide+scuff);
      float hit=exp(-abs(.268-p.y+.044*wide)*32.);
      float roll=passage*smoothstep(.051,.251,scuff)*hit*(.37+.6*residue);
      float strike=smoothstep(.13,.85,.49+grain(q*.721)+.67*wide);
      float joint=exp(-abs(3.127-p.y)*25.);
      color*=vec3(.957,1.034,1.077)*(1.+(.391+.481*strike)*(weave-1.)+.172*wide-.206*gum-.46*roll-.63*rub-.071*toe-.322*joint);
      color*=1.+.173*grain(q*vec2(.748,.384))+.093*fibre;
    }
    if(hotel){
      // The ribbed ground absorbs paste differently along the warp.
      // Keep this phase independent of the engraved plate repeat.
      vec2 pick=vec2(.962,.056);
      float warp=grainAt(q*pick,sx*pick,sy*pick);
      float seam=exp(-abs(fract(repeatUV.x+.5)-.5)*39.);
      float soak=smoothstep(-.33,.24,warp+.32*wide-.36*tide);
      color*=vec3(.954,.968,.993)*(1.+.068*fibre+.071*warp+.127*wide-.053*soak-.087*seam);
      rough+=.032*warp;
    }
    rough+=.09*wide-.18*damp-.05*rub;microBump=.063;
`

// The cleaned length runs east along the counter and the public corridor.
// The pile turns ninety degrees in front of the staff doors. Keep the
// entire response in floor coordinates so a reverse view sees opposite nap.
export const officePile=/* glsl */`
      if(office>.5&&atFloor>.5){
        vec2 at=p.xz;
        // Pile rebounds at the end of each cleaner pass. As the machine
        // swings round a desk or through a narrow doorway its overlapping
        // strokes drift out of phase with the next length of carpet.
        float pass=grain(at*vec2(.037,.18)+vec2(.174,.39));
        float swing=grain(at*vec2(.014,.059)+vec2(.712,.27));
        float lateral=at.y+.092*sin(at.x*.484)+.068*wide;
        float bend=smoothstep(1.53,2.95,abs(at.y-1.16));
        float cut=1.-smoothstep(.622,1.15,abs(at.x+12.30));
        float run=(1.-bend)*(1.-cut*.47);
        vec2 strip=vec2(at.x+.048*sin(at.y*.782)+.062*wide,lateral);
        // At the crosscuts the strips are brushed square. Elsewhere
        // the cleaner wanders across the stitching as it changes lane.
        vec2 relative=abs(at-(at.x<6.4?vec2(-1.471,1.731):vec2(14.625,1.804)));
        float crossLap=smoothstep(.6,2.44,relative.x+max(.0,relative.y-1.16));
        vec2 passes=sin(6.154*strip+.115*sin(strip*2.33)+(pass*1.56+swing*.93)*crossLap);
        float swath=mix(passes.x,passes.y,run);
        float brush=smoothstep(-.29,.31,swath+.208*fibre)*2.-1.;
        float mm=max(deriv.x,deriv.y);
        // Two stock widths have been cut out and re-seamed at the cashier
        // and at the far end of the corridor. 4 mm blackened hot tape.
        vec2 edge=relative-(at.x<6.4?vec2(.721,.441):vec2(.974,.394));
        float splice=max(edge.x,edge.y)+.0042*fibre;
        float edgeFilter=max(.0021,.63*mm);
        float insertWeight=1.-smoothstep(-edgeFilter,edgeFilter,splice);
        // A reversed remnant from a second roll has a different dye phase.
        // Use the floor differentials for both sides, including the last
        // partial pixel of the cut. Never differentiate across the seam.
        vec2 pick=at*.842;
        // At a raking angle a pixel covers the tops of several loops.
        // Widen the mip footprint there, retaining full thread detail
        // directly at the camera's feet.
        float rate=.842*(1.+.208*smoothstep(.0026,.0094,mm));
        vec2 along=dx.xz*rate,across=dy.xz*rate;
        vec3 yarn=textureGrad(tCarpet,pick,along,across).rgb;
        if(insertWeight>.0){
          vec2 end=at.x<6.4?vec2(.177,.426):vec2(.381,.315);
          vec3 remnant=textureGrad(tCarpet,end-pick,-along,-across).rgb;
          yarn=mix(yarn,remnant,insertWeight);
        }
        yarn/=vec3(.20814,.18325,.14469);
        vec4 tuft=texture2D(tNoise,at*vec2(1.65,2.19));
        float matting=grain(at*vec2(.71,4.03));
        float seed=grain(at*vec2(.066,.043));
        float foot=1.-smoothstep(.009,.086,mm);
        float wearLine=clamp(trail*1.21+.326*wide+.13*seed,.0,1.);
        float dirt=smoothstep(.07,.97,.15+wearLine+.058*seed+fibre*.21);
        float change=mix(V.z,V.x,run)+.199*V.x;
        float standing=1.-smoothstep(.38,.97,dirt);
        float reset=smoothstep(-.26,.342,pass+.36*wide-.088*seed);
        float lay=mix(brush,(brush*.773+.227*tanh(6.02*swing))*(.63+.24*reset+.13*standing),.33+.67*crossLap);
        float rake=lay*change*(.061+.119*wearLine+.103*seed)*(1.-smoothstep(.034,.147,mm));
        color*=1.+.074*swing+.072*pass-.065*wearLine*grain(.23*at);
        color*=vec3(.958,.985,.901)*(1.+(nap-.184)*.403+.247*wide+.136*seed+.244*fibre);
        // The mustard pick reads high in red and green and low in blue.
        // Repeated brushing has washed its tint into the grey ground.
        // Preserve the individual dark loops and their contact shadows.
        float gold=.5*(yarn.r+yarn.g)-yarn.b;
        float scrub=clamp(.685+.282*dirt+.193*swing+.185*pass,.39,.996);
        yarn-=vec3(.632,.612,-.361)*(gold*scrub);
        color*=max(vec3(.159),.346+.654*yarn);
        color*=1.+foot*((tuft.r-.5)*.314+.219*fibre+.177*matting)+rake;
        slope+=foot*(tuft.gb-.5)*.236;
        color*=1.-vec3(.212,.214,.168)*dirt;
        color*=mix(vec3(1.),vec3(.912,.978,1.044)*(1.-rake*.74),insertWeight);
        color*=1.-.342*sat(.005/edgeFilter)*exp(-abs(splice)/edgeFilter);
        color*=1.-.177*join;
        color=max(color,vec3(.001));
        rough-=.044*wearLine;
      }
`
export const ceilingFinish=/* glsl */`
    vec2 stock=vec2(.6096,1.2192);
    vec2 offset=(st-.5)*trim.xy;
    vec2 grid=offset/stock+.5;
    bool hall=office>.5&&abs(trim.x-26.4)<.04;
    if(hall)grid.x+=.5;
    vec2 cell=floor(grid),within=fract(grid)-.5;
    if((office>.5||northWing>.5)&&n.y<-.5){
      // Per-room tee grid, centred on the actual 24 by 48 inch stock.
      // Identify each cut by its room and grid address, never the pixel.
      // Use two pixel-centre interpolants for the room centre. Mixing
      // a centroid UV with P can change the batch at an MSAA silhouette.
      vec2 origin=p.xz-(footprint-.5)*trim.xy;
      vec2 room=floor(origin*10.+.5);
      float batch=hash(room+cell),lot=hash(room.yx-cell+8.7);
      float newTile=smoothstep(.908,.984,batch);
      vec2 margin=(.5-abs(within))*stock;
      vec2 aa=max(deriv*.58,vec2(.0006));
      vec2 lip=(1.-smoothstep(vec2(.010)-aa,vec2(.018)+aa,margin))*min(vec2(1.),.018/aa);
      float edge=min(margin.x,margin.y);
      float contact=max(lip.x,lip.y);
      // Mineral fissures and shallow pinholes. The darker islands in the
      // binder are coarser. Keep the lookups continuous across tile cuts.
      vec3 pit=texture2D(tNoise,q*vec2(.632,1.135)).rgb;
      vec3 island=texture2D(tNoise,q*vec2(.147,.263)).rgb;
      vec2 board=q*.354+vec2(lot,batch);
      float binder=textureGrad(tWall,board,dFdx(q)*.354,dFdy(q)*.354).g;
      float pulp=clamp((.638-binder)*4.1,-.22,.83);
      float flake=smoothstep(.593,.754,.49*island.r+.36*island.b+.15*pit.g+.21*pulp);
      float pore=smoothstep(.69,.886,.64*pit.r+.31*pit.b+.082*island.r+.092*fibre);
      float bow=smoothstep(.72,1.,lot)*batch+.13;
      float grit=flake*(.088+.187*lot)+.521*pore;
      // Concentrate deposits at the 3 supply registers in the hall and
      // the 4-way registers at the other occupied work stations.
      vec2 vent=offset-vec2(1.2192,-1.5242);
      if(hall)vent=vec2(mod(offset.x+3.3528,8.5344)-4.2672,offset.y+1.5242);
      if(abs(trim.x-15.)<.01)vent=offset-vec2(3.048,2.1334);
      if(origin.y< -4.)vent=vec2(5.);
      if(northWing>.5){
        // Supply grilles cut into the 24 by 48 grid in north/ceiling.ts.
        // The back corridor uses wall returns, with no ceiling outlets.
        if(trim.y>14.)vent=abs(offset)-stock.x*vec2(3.,4.5);
        else if(trim.x>20.)vent=vec2(5.);
        else if(trim.x>12.)vent=abs(offset)-stock.x*vec2(0.,2.5);
        else if(trim.x>10.)vent=vec2(abs(offset.x),offset.y)-stock.x*vec2(3.,-2.5);
        else vent=offset-sign(offset.x)*stock.x*vec2(3.,-.5);
      }
      vec2 skirt=abs(vent)-.29;
      float trail=length(max(skirt,vec2(0.)));
      float stainArc=trail+.034*island.r+.077*wide+.056*pulp;
      float ring=exp(-abs(.139-stainArc)*58.);
      float sweat=smoothstep(.28,.52,wide+island.g*.391)*(.29*ring+.174*(1.-smoothstep(.081,.143,stainArc)));
      float soot=exp(-trail*5.2)*(.301+.47*wide+.18*island.g)+sweat;
      float age=(lot-.5)*.113+.111*newTile;
      float dust=exp(-edge*33.)*(.093+.149*batch+.25*wide);
      float film=dust+soot+(.41-.29*newTile)*pulp;
      color*=vec3(.906,1.009,1.092+.131*newTile+.046*batch);
      color*=max(.32,.987+age+.20*wide+.17*fibre-grit-.434*contact);
      color*=max(vec3(.36),1.-vec3(.89,.998,1.178)*film);
      slope+=within*bow*.147+(pit.gb-.5)*.14;
      microBump=.084;
    }else{
      float grainy=paperNoise(q*2.39);
      float pinholes=texture2D(tNoise,q*.6).g;
      float id=hash(cell+floor(p.y*27.)+.733*floor(trim.xy));
      float fresh=smoothstep(.871,.943,id);
      float joint=max(abs(within.x),abs(within.y));
      float rim=1.-smoothstep(.0,.072,.5-joint);
      float age=(id-.53)*.116+fresh*.080;
      vec2 drip=within-vec2(.54*sign(id-.044),.63*(hash(cell.yx+.02)-.5));
      float rr=length(drip*vec2(.74,1.09))+.051*wide+.013*fibre;
      float leak=(1.-smoothstep(.171,.226,rr))*(1.-smoothstep(.046,.063,id));
      float mark=leak*(.51+.34*smoothstep(.131,.181,rr)+.39*wide);
      float grit=smoothstep(.765,.93,pinholes);
      color*=(.927+age+.42*(grainy-.65)+.19*wide+.205*fibre-.34*grit-.081*rim);
      color*=1.-vec3(.276,.366,.493)*mark;
      microBump=.102;
    }
    vec2 cove=(1.-smoothstep(vec2(.0),vec2(.042),.5-abs(within)))*sign(within);
    cutSlope=-cove*.031*quality;
`
export const timberFinish=/* glsl */`
    vec2 grainUV=trim.w>0.?st*trim.xy:q;
    if(trim.x<trim.y)grainUV=grainUV.yx;
    float piece=hash(floor(trim.xy*1.e3+.5)+floor((kind.w+.5)*.5));
    grainUV+=vec2(.67,.39)*piece;
    grainUV.y+=.007*grain(.021*grainUV.yx);
    vec3 wood=texture2D(tWood,grainUV*vec2(.514,.376)+.156).rgb;
    vec3 knots=wood-vec3(.663,.537,.443);
    float strength=m==WOOD_ID?1.:.177;
    float fibreline=grain(grainUV*vec2(.0087,1.125)+.117);
    float scar=grain(grainUV*vec2(.028,1.917)+.193);
    float scratch=smoothstep(.196,.41,scar)*(.28+.74*sat(.58+wide));
    float finish=.053*wide+.076*fibre+.138*fibreline*strength;
    color*=max(vec3(.36),vec3(1.+finish)+strength*(1.41*knots+.61*dot(knots,vec3(.284,.518,.198))));
    color=mix(color,vec3(dot(color,vec3(.315,.587,.098))),strength*.084);
    float foot=exp(-abs(p.y)*11.);
    float raw=smoothstep(.132,.44,wide*.51+scar*.49+fibre*.21);
    float chip=(wear*(.54+.46*raw)+.24*scratch)*(.19+foot*.22+raw*.37);
    color=mix(color,vec3(.452,.322,.207),chip*strength);
    color*=1.-.21*foot*(.83+.46*wide);
    color*=.977+.047*piece;
    color+=vec3(.021,.017,.009)*wear*(.7+scar);
    rough+=wide*.157-.061*wear+.245*chip+.056*fibreline;
    gloss=mix(.77,1.145,strength);
    if(quality>.5&&m==WOOD_ID){
      float cut=clamp(fibreline*.066+scar*.045,-.042,.042);
      cutSlope=trim.x<trim.y?vec2(cut,0.):vec2(.0,cut);
    }
    microBump=.011+.019*strength;
    if(office>.5&&m==LAMINATE_ID&&n.y>.92&&trim.y>.68&&trim.x>1.56){
      // Low-pressure linen print under a clear resin surface. Fibres in
      // the printed stock do not change the slope of the hard finish.
      vec2 top=p.xz;
      vec2 threads=vec2(grain(top*vec2(.043,2.66)),grain(top*vec2(2.44,.058)+.42));
      float strand=dot(threads,vec2(.134,.126));
      float cloud=grime(top*vec2(1.39,.85));
      vec4 pigment=texture2D(tNoise,vec2(.754,.907)*top+.034*cloud);
      float flake=smoothstep(.171,.388,pigment.a-.5+.227*(pigment.g-.5));
      float cut=1.-smoothstep(.0,.016,toEdge);
      // Yellowed edge and buffed elbow area at the working side. Avoid
      // the lip facing the tack board. Station centres match the crank.
      float touched=0.;
      if(p.z>7.959&&p.z<8.98&&p.x>7.4&&abs(p.y-.823)<.004){
        float origin=p.x>10.?14.13:8.34;
        vec2 line=vec2((fract((p.x-origin-.099)/1.754+.5)-.5)*1.754,p.z-8.84);
        touched=exp(-3.82*line.x*line.x-44.*line.y*line.y);
      }
      color*=max(.4,1.+strand+.147*cloud+.098*(pigment.b-.5)-.141*flake);
      color*=vec3(1.)-vec3(.126,.161,.207)*cut-vec3(.038,.052,.069)*touched;
      float hair=grain(mat2(.014,.121,.003,2.47)*top);
      rough+=.075*cloud+.112*flake-.119*touched+.091*hair;
      microBump+=.015;
      gloss*=.79+.33*touched;
    }
`
export const hardFinish=/* glsl */`
    bool coating=m==ENAMEL_ID||m==PAINT_ID;
    bool brass=m==BRASS_ID;
    vec3 stock=texture2D(tMetal,q*vec2(.347,.71)).rgb;
    float stainFine=dot(stock-vec3(.33,.287,.24),vec3(.26,.51,.23));
    float draw=grain(q*vec2(.017,1.426)+.13);
    float craze=smoothstep(.18,.43,draw+wide*.21)*smoothstep(-.125,.32,wide+.33*fibre);
    float baseBand=exp(-abs(p.y-.034)*9.5);
    float damp=basisWet*(.24+.76*baseBand);
    float dirt=max(.0,stainFine*-.94+.08-wide*.18);
    float oxide=smoothstep(.14,.316,dirt+.11*fibre)*(.185+.63*baseBand+.42*damp);
    float wearBand=max(0.,1.-abs(p.y-1.03)*2.);
    float clear=smoothstep(.015,.275,wide+.25*fibre)*wear;
    if(coating){
      color*=.976+.186*wide+.11*fibre+.204*stainFine;
      color=mix(color,vec3(.137,.118,.083),(.145+.46*oxide)*clear);
      color*=1.-baseBand*(.068+.147*dirt);
      microBump=.032;
      rough+=wide*.122-.109*clear+.094*craze;
    }else{
      color*=.81+.161*wide+.51*stainFine+.115*draw+.081*fibre;
      color=mix(color,brass?vec3(.19,.16,.108):vec3(.161,.115,.072),oxide*.41);
      gloss=m==MIRROR_ID?5.61:brass?3.03:3.286;
      rough+=wide*.156+.11*craze+.129*oxide+.082*draw-.094*clear*wearBand;
      microBump=.021+.027*oxide;
    }
`
