// Surface wear is evaluated in metres. Mixed panel colours use the same
// coordinate system as the ceiling grid; marks in the floor field are fixed
// to the building rather than the camera or a moving door.
export const wallFinish=/* glsl */`
    float wall=floor(dot(p.xz,n.xz)*7.+.5);
    vec2 repeatUV=q/paperRoll.xy;
    float strip=floor(repeatUV.x);
    float bias=hash(vec2(strip,wall));
    float press=stripe(repeatUV.x,.00254,deriv.x/paperRoll.x)*(1.-smoothstep(.008,.064,deriv.x));
    vec3 ink=textureGrad(tPaper,repeatUV+vec2(.0,.004*bias),dFdx(q)/paperRoll.xy,dFdy(q)/paperRoll.xy).rgb;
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
      color*=vec3(.982,.998,.965)*(1.+.476*(weave-1.)+.138*wide-.182*gum-.46*roll-.63*rub-.071*toe);
    }
    rough+=.09*wide-.18*damp-.05*rub;microBump=.063;
`

// The cleaned length runs east along the counter and the public corridor.
// The pile turns ninety degrees in front of the staff doors. Keep the
// entire response in floor coordinates so a reverse view sees opposite nap.
export const officePile=/* glsl */`
      if(office>.5&&atFloor>.5){
        vec2 at=p.xz;
        float lateral=at.y+.095*sin(at.x*.484)+.068*wide;
        float bend=smoothstep(1.53,2.95,abs(at.y-1.16));
        float cut=1.-smoothstep(.622,1.15,abs(at.x+12.30));
        float run=(1.-bend)*(1.-cut*.47);
        vec2 strip=vec2(at.x+.048*sin(at.y*.782)+.062*wide,lateral);
        vec2 passes=sin(6.154*strip+.115*sin(strip*2.33));
        float swath=mix(passes.x,passes.y,run);
        float brush=smoothstep(-.29,.31,swath+.208*fibre)*2.-1.;
        float mm=max(deriv.x,deriv.y);
        float tuft=texture2D(tCarpet,mat2(1.265,-.793,1.048,1.397)*at).r;
        float seed=grain(at*vec2(.066,.043));
        float foot=1.-smoothstep(.009,.086,mm);
        float wearLine=clamp(trail*1.21+.326*wide+.13*seed,.0,1.);
        float dirt=smoothstep(.07,.97,.15+wearLine+.058*seed+fibre*.21);
        float change=mix(V.z,V.x,run)+.199*V.x;
        float rake=brush*change*(.037+.126*wearLine+.132*seed)*(1.-smoothstep(.036,.184,mm));
        color*=vec3(.925,.934,.89)*(1.+(nap-.474)*.477+.34*wide+.153*seed+.258*fibre);
        color*=1.+foot*((tuft-.22)*.79+.223*fibre)+rake;
        color*=1.-vec3(.212,.214,.168)*dirt;
        // Two stock widths have been cut out and re-seamed at the cashier
        // and at the far end of the corridor. 4 mm blackened hot tape.
        vec2 edge=at.x<6.4?abs(at-vec2(-1.471,1.731))-vec2(.721,.441):
                           abs(at-vec2(14.625,1.804))-vec2(.974,.394);
        float splice=max(edge.x,edge.y)+.0042*fibre;
        float edgeFilter=max(.0021,.63*mm);
        float insertWeight=1.-smoothstep(-edgeFilter,edgeFilter,splice);
        color*=mix(vec3(1.),vec3(.912,.978,1.044)*(1.-rake*.74),insertWeight);
        color*=1.-.342*sat(.005/edgeFilter)*exp(-abs(splice)/edgeFilter);
        color*=1.-.177*join;
        color=max(color,vec3(.001));
        rough-=.044*wearLine;
      }
`
export const ceilingFinish=/* glsl */`
    float grainy=paperNoise(q*2.39);
    float pinholes=texture2D(tNoise,q*.6).g;
    vec2 grid=(st-.5)*trim.xy/vec2(.6096,1.2192)+.5;
    if(office>.5&&abs(trim.x-26.4)<.04)grid.x+=.5;
    vec2 cell=floor(grid);
    float id=hash(cell+floor(p.y*27.)+.733*floor(trim.xy));
    float fresh=smoothstep(.871,.943,id);
    vec2 within=fract(grid)-.5;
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
    vec2 cove=(1.-smoothstep(vec2(.0),vec2(.042),.5-abs(within)))*sign(within);
    cutSlope=-cove*.031*quality;
    microBump=.102;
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
