// The flights use the L0 datum. J is authored directly on its assembled
// coordinates. Keep the finish off glass, printed arrows and emissive parts.
// Distances are in metres. Derivatives come from the stable surface point,
// including on the last lit sample of an oblique trim.
export const passageWear=/* glsl */`
  if(passage>0&&clay<.5&&kind.w<.5){
    bool dock=passage==2;
    bool back=passage==1&&p.z>13.32&&p.z<18.05&&abs(p.x+5.7)<6.72;
    bool inn=passage==1&&p.y>4.276&&p.z>4.12&&p.z<9.98&&p.x>29.35;
    if(dock||back||inn){
      // Unroll each gradient onto its own local floor. At either end
      // the real landing cuts the ramp. The two F runs overlap in X.
      bool high=p.z>7.05&&(p.x>32.16||p.y>7.3);
      float rise=back?2.15*(sat((-p.x-1.1)/3.7)+sat((-p.x-6.6)/3.7)):
        (high?6.575+2.275*sat((36.6-p.x)/4.2):4.3+2.275*sat((p.x-32.4)/4.2));
      float h=dock?p.y+11.65:p.y-rise;
      float z=p.z-(dock?12.2:back?17.04:high?9.:5.1);
      float run=dock?p.x+9.2:p.x;
      float end=dock?min(run,15.25-run):0.;
      float span=length(abs(dx)+abs(dy));
      float detail=1.-smoothstep(.003,.018,span);
      if(m==CONCRETE_ID&&n.y>.97&&abs(h)<.197){
        // The last few centimetres behind the guard feet never see
        // the floor brush. Fold the side band round the doglegs.
        float side=.86-abs(z);
        if(dock)side=.933-abs(z);
        else if(back){
          float ends=min(abs(run+11.4),abs(run));
          side=min(.86+min(.0,min(-run,run+11.4)),max(side,min(.86-z,.86-ends)));
        }else{
          float turn=max(min(side,38.56-run),min(.86-abs(run-37.7),min(p.z-4.24,9.86-p.z)));
          if(!high){
            // The lower entrance from N+1 doubles back underneath the
            // last landing. Keep its full width up to the threshold.
            float leg=min(.86-abs(run-31.3),min(p.z-4.24,8.66-p.z));
            float mouth=min(.86-abs(p.z-7.8),32.16-run);
            turn=max(min(turn,run-30.44),max(leg,mouth));
          }
          side=turn;
        }
        vec2 dirt=textureGrad(tNoise,p.xz*.122+.46,dx.xz*.122,dy.xz*.122).rg-.5;
        float fill=1.-smoothstep(.013,.184+wide*.092+dirt.x*.092,side);
        float grit=smoothstep(.035,.29,dirt.y+.21*fibre);
        float fine=(1.-smoothstep(.003,.028+span*.35,side))*.185;
        float scoured=fill*(.226+.176*grit+.241*dirt.x)+fine;
        // Heel turns and a short skid. They die out before the next
        // tread or joint. Width and angle differ on the two landings.
        vec2 heel=dock?vec2(end-.343,z+(run<5.?.218:-.491)):
          back?(p.x< -2.?vec2(run+5.417,z+.213):vec2(z+.251,run+.392)):
          high?vec2(run-31.771,z-.234):vec2(z-.217,run-31.33);
        if(dot(heel,heel)<.285){
          if(inn)heel*=high?vec2(1.37,-1.66):vec2(.963,-1.47);
          heel.y+=heel.x*(dock?-.106:back?.391:high?-.64:.735);
          float arc=heel.y-(dock?.125:.57)*heel.x*heel.x+.012*dirt.x;
          // Short strokes describe a shoe dragged over its outer edge.
          float rim=abs(length(vec2(.81*heel.x,heel.y-.171))-.167);
          float echo=(1.-smoothstep(.004,.018+span,rim))*(1.-smoothstep(.015,.083,abs(arc)));
          float drag=(1.-smoothstep(.017,.064+span,abs(arc)))*(1.-smoothstep(.073,.271,abs(heel.x)));
          float line=grainAt(vec2(run*.072,arc*1.71),vec2(span*.035,span*1.2),vec2(-span*.035,span*1.2));
          float skid=dock?.437*drag:inn?.151*drag+.591*echo:.359*drag+.437*echo;
          scoured+=skid*sat(.528+.54*wide+1.13*line+.198*fibre);
        }
        float stepBack=back?sat((min(abs(run+2.95),abs(run+8.45))-1.71)*10.):sat((abs(run-34.5)-1.92)*10.);
        float lane=1.-smoothstep(.084,.431,abs(abs(z+.135*wide+.117*dirt.y)-.261));
        float rubbed=lane*sat(.43+.683*dirt.x+.946*wide)*(dock?.36:.93-.518*stepBack);
        scoured=min(scoured,.743);
        color*=1.-vec3(.87,.96,1.065)*scoured-vec3(.104,.126,.144)*rubbed;
        rough+=scoured*.31-.178*rubbed;
        gloss*=1.+.52*rubbed;
      }
      // A mop dulls the rubber cove up to 34 mm off the slab. The
      // top lip traps loose chalk where the cloth cannot reach it.
      if(m==RUBBER_ID&&h>=0.&&h<.205){
        float foot=1.-smoothstep(.009,.037+.021*wide,h);
        float lip=1.-smoothstep(.002,.007+span*.281,abs(h-(dock?.202:.154)));
        float chalk=sat(.359+.887*wide+.314*fibre);
        color*=1.-.281*foot+vec3(.536,.477,.412)*(lip+.437*foot)*chalk;
        rough+=.126*foot-.118*lip*chalk;
      }
      // Scuffed paint below the metal return. The chalkier perimeter
      // of the spot repair stops just above the old grip line.
      if(m==PAINT_ID&&abs(n.y)<.04&&h>-.069&&h<1.9){
        float dust=1.-smoothstep(.143,.319+.086*wide,h);
        float cuff=(1.-smoothstep(.015,.133,abs(h-.766+.09*wide)))*smoothstep(.051,.241,wide+.24*fibre);
        vec2 brush=vec2(.058,1.742)/max(.01,trim.z);
        float scrape=grainAt(q*vec2(.058,1.742),tileUV(n,dx)*brush,tileUV(n,dy)*brush);
        float toe=dust*smoothstep(.075,.303,wide+.791*scrape+.16*fibre);
        color*=1.-vec3(.063,.081,.106)*dust-vec3(.204,.229,.263)*(toe+.37*cuff);
        rough+=.065*dust-.108*cuff;
        if(!dock&&abs(n.z)>.99&&n.z*(back?-1.:1.)>.0){
          vec2 patchAt=back?vec2(-4.241,2.756):high?vec2(31.62,9.719):vec2(33.615,6.127);
          vec2 point=(p.xy-patchAt)*vec2(1.66,4.43);
          float stroke=max(abs(point.x),abs(point.y+.243*point.x));
          float coat=(1.-smoothstep(.758,1.028,stroke+.114*scrape+.188*wide));
          float rub=(1.-smoothstep(.022,.076,abs(h-1.01+.018*wide)))*smoothstep(.018,.24,wide+.358*scrape);
          color*=1.+vec3(.063,.116,.169)*coat-vec3(.172,.188,.221)*rub;
          rough+=.084*coat-.064*rub;
        }
        if(inn&&p.x>38.54&&p.x<38.565&&p.z>6.03&&p.z<8.03&&h<1.041){
          // Condensation from the two ends of the east sill collects
          // on the paint below. Leave a drier, slightly chalky fringe.
          float drop=1.041-h;
          float x0=p.z<7.?6.282:7.917;
          float line=abs(p.z-x0+.024*wide+.011*fibre);
          float wet=1.-smoothstep(.032,.119+.13*wide,line);
          float wick=1.-smoothstep(.037,.172+.1*wide,line);
          float low=1.-smoothstep(.082,.337,(x0>7.?1.71:.944)*drop-.113*wide);
          color*=1.+(vec3(.143,.124,.101)*wick-vec3(.24,.263,.273)*wet)*low;
        }
      }
      // 62 mm enamel handrail, 54 mm metal guard rail at J. Abrasion
      // follows the upper quadrant only. Below it the finish stays dull.
      if((!dock&&m==ENAMEL_ID&&base.w<.36&&abs(h-1.026)<.061)||
         (dock&&m==STEEL_ID&&abs(h-.899)<.031&&abs(z)>.812)){
        float stop=dock?end:back?min(abs(run+4.835),abs(run+6.597)):min(abs(run-32.4),abs(run-36.6));
        float touch=(1.-smoothstep(.12,.647,stop))*.671;
        float handling=(.361+.52*wide+touch)*smoothstep(.227,.872,n.y);
        float buff=sat(handling*(.907+.267*fibre*detail));
        vec2 edge=textureGrad(tNoise,p.xz*.106+.73,dx.xz*.106,dy.xz*.106).gb-.5;
        float nick=1.-smoothstep(.00071,.003+min(.028,span*.53),abs(h-(dock?.921:1.049)+.006*edge.x+.008*wide));
        float chip=buff*nick*detail*smoothstep(.067,.233,edge.y+.367*wide+.148*fibre);
        color*=1.+buff*vec3(.342,.233,.121);
        color=mix(color,vec3(.286,.224,.135),.89*chip);
        rough=max(.209,rough-.107*buff+.083*chip);
        gloss*=1.+.617*buff;
        microBump*=1.-.4*buff;
      }
      if(dock&&m==ENAMEL_ID&&end<.173&&h<2.42){
        // The folded door collar is exposed at the corner struck by
        // trolleys. A few abrasions break through to the zinc primer.
        float corner=(1.-smoothstep(.002,.009+span*.32,toEdge))*(1.-smoothstep(.31,1.78,h));
        float hit=1.-smoothstep(.018,.111,abs(h-(z<0.?.309:.458)+.043*wide));
        float rub=(.458*corner+.823*hit)*smoothstep(-.139,.136,wide+.21*fibre);
        float dr=h-(h<.69?.29:h<1.69?1.178:2.227);
        float washer=1.-smoothstep(.018,.029,length(vec2(end-.1115,dr)));
        float streak=(1.-smoothstep(.001,.014,abs(end-.1115+.011*wide)))*(1.-smoothstep(.012,.159,-dr))*step(dr,.0);
        color=mix(color,vec3(.349,.297,.18),rub*.555);
        color*=1.-vec3(.325,.391,.422)*washer-vec3(.096,.259,.283)*streak;
        color*=1.-.377*smoothstep(.946,.964,abs(z));
        rough-=rub*.186;
        gloss*=1.+rub*.895;
      }
    }
  }
`
