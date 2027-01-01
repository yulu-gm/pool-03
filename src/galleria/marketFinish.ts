// The shopping subway is a wet-ground terrazzo pour, not polished
// marble. Read aggregate, binder and long waviness at different scales.
// All patterns are registered to the building, including the return.
export const marketFinish = /* glsl */ `
    if(m==62){
      vec2 t=q-vec2(0.,29.);
      vec2 joint=vec2(1.024,1.024);
      float brass=seams(t,joint,.00171);
      float slab=seams(t,vec2(4.096,2.048),.0038);
      vec4 gritA=texture2D(tField,u*.472);
      vec4 gritB=texture2D(tField,vec2(u.x+u.y,u.x-u.y)*.427);
      vec2 pores=texture2D(tDamage,u*.336).xy-.5;
      float chip=smoothstep(.559,.82,gritA.w+.61*(gritA.g-.5));
      float lightChip=smoothstep(.632,.888,gritB.w+.673*(gritB.b-.5));
      float wear=.38*coarse+.22*base+.47*(gritA.x-.5)+.24*grit;
      float dirtFilm=smoothstep(.01,.266,wear+.16*gritB.y-.088);
      float nearPier=0.;
      if(p.x> -28.75 && p.x<26.1 && p.z>22.8){
        vec2 edge=abs(vec2(fract((p.x+28.)/4.096+.5)*4.096-2.048,abs(p.z-29.)-2.18));
        nearPier=length(max(edge-.292,0.));
        nearPier=1.-smoothstep(.021,.098+.082*gritA.x+.144*grit,nearPier);
      }
      vec2 drag=number(vec2(u.x*.031,u.y*.71)).xy-.5;
      float traffic=(1.-smoothstep(.47,1.925,abs(p.z-29.)))*smoothstep(-31.4,-28.,p.x);
      float wax=traffic*(.345+.384*drag.x)+.52-.634*dirtFilm;
      if(p.z<26.35&&p.x>27.94) wax*=.551;
      float salt=smoothstep(.52,.84,gritA.y+.136*coarse+.375*base+.42*grit);
      // Slow sweeps of a scrubber sit under much smaller aggregate.
      // Two directions of traffic break up the lamp image at the joints.
      float mop=texture2D(tField,vec2(.079*t.x,.81*t.y)+coarse*.129).r-.5;
      float scuff=smoothstep(.072,.25,.78*coarse+.69*base+.38*drag.x+.26*mop+.211*grit);
      float age=smoothstep(21.6,26.,p.z)*(1.-smoothstep(25.6,29.3,p.x));
      float edgeDust=smoothstep(1.26,2.76,abs(p.z-29.));
      float pass=1.-smoothstep(.089,.59,abs(abs(t.y+.34*coarse)-.517));
      float lanes=age*(.12*pass-.132*edgeDust-.202*scuff+.32*mop*traffic);
      wax+=lanes;
      col*=.856+.34*base+.447*coarse+.214*grit+.213*wear-.351*chip+.767*lightChip;
      col*=1.+lanes*.793;
      col*=mix(vec3(1.),vec3(.611,.669,.582),age);
      col*=1.-.29*dirtFilm-.135*salt-.437*nearPier;
      col*=1.-.418*brass-.418*slab;
      col*=mix(vec3(1.),vec3(.729,.645,.559),sat(nearPier+.462*dirtFilm));
      if(n.y>.86){
        float clean=sat(.56*wax+.177+.169*gritA.g-.36*salt);
        finish=sat(.92-.834*clean+.12*drag.y);
        vec2 deflect=pores*.077+vec2(gritA.a-.5,gritB.a-.5)*.015+vec2(base,coarse)*.026;
        deflect+=age*vec2(.008*grit,.019*grit+.011*mop);
        n=normalize(vec3(deflect.x,1.,deflect.y));
        trim=(.061+.324*rim)*(.302+.949*clean)*(1.-.872*max(brass,slab))*(1.-.47*scuff);
        trim*=1.+age*(.178*traffic-.261*edgeDust-.118);
        if(p.x>27.85&&p.z<28.9)trim*=.626;
      }
    } else if(m==63||m==67){
      // Ceramic squares wrap the pier corners. Rust follows the two
      // sides of a grout joint and widens as it reaches the kick line.
      float height=abs(p.y+4.4);
      if(p.x< -33.41 && p.z<30.7)height=abs(p.y+3.3846);
      if(p.x< -33.41 && p.z<17.6)height=abs(p.y+2.03);
      if(p.x< -33.41 && p.z<12.)height=abs(p.y);
      vec2 v0=vec2(q.x+.029,q.y+4.4);
      vec2 pitch=m==67?vec2(.185,.186):vec2(.154);
      vec2 part=fract(v0/pitch)-.5;
      vec2 cell=floor(v0/pitch);
      float h=hash(cell);
      float bed=seams(v0,pitch,.00168);
      float fray=seams(v0+.003*grit,pitch,.007);
      vec2 streaks=number(u*vec2(.83,.044)+.31*coarse).rg-.5;
      vec2 runs=number(vec2(q.x*.392+.0018*base,p.y*.023)).rg-.5;
      float bottom=1.-smoothstep(.024,.39+.48*base+.24*grit,height);
      float damp=smoothstep(.096,.314,.86*coarse+.56*base+.379*grit+.73*runs.x+.098*fray);
      float rust=smoothstep(.117,.381,streaks.x+.473*runs.x+.415*streaks.y+.28*grit+.072*fray);
      float decay=sat(.81*bottom+.756*damp+.173*fray+.175*rust);
      float skip=hash(cell+floor(p.xz*.671))-.5;
      float miss=smoothstep(.409,.471,skip)*smoothstep(.179,.421,base+coarse*.521+grit*.451+.18*fray);
      float scuff=aa(abs(height-.91+.043*base),.016)*smoothstep(.067,.194,coarse+.45*grit);
      col*=.875+.116*h+.401*base+.30*coarse+.173*grit-.579*miss;
      col*=1.-.54*bed-.061*fray-.336*decay-.47*bottom-.266*scuff;
      col*=mix(vec3(1.),vec3(.747,.514,.282),sat(rust*(.298+decay)*1.22));
      vec2 roundness=smoothstep(vec2(.424),vec2(.496),abs(part))*sign(part);
      roundness*=1.-smoothstep(vec2(.009),vec2(.04),fwidth(v0));
      vec2 bump=roundness*.092+vec2(h-.5,hash(cell*-.67)-.5)*.019;
      vec3 horiz=vec3(float(abs(n.z)>.7),0.,float(abs(n.x)>.7));
      n=normalize(n+horiz*bump.x+vec3(.0,bump.y,.0));
      gloss=(.079+.129*rim)*(1.-.913*bed)*(1.-.621*decay)*(1.-miss);
      if(p.z>20.&&abs(n.z)>.72){
        // Image of the nearest transverse tube in the rolled glaze.
        vec3 r=reflect(-v,n);
        float t=(-1.462-p.y)/max(.028,r.y);
        vec2 hit=p.xz+r.xz*t;
        float pitchX=edge((hit.x+28.)/4.096)*4.096;
        float side=max(abs(hit.y-29.)-.573,.0);
        float breadth=.026+.036*max(0.,t);
        float line=exp(-(pitchX*pitchX+side*side)/(breadth*breadth));
        float bank=step(-28.8,hit.x)*step(hit.x,26.2)*step(.0,t)*step(.03,r.y);
        veneer+=vec3(.271,.481,.434)*bank*line*(.198+1.361*rim)*(1.-.86*bed)*(1.-decay*.77);
        if(p.x< -31.43){
          vec2 fl=vec2(-31.866-p.x,-.539-p.y);
          float ft=fl.y/max(.057,r.y);
          float sx=max(abs(p.z+ft*r.z-29.)-.55,0.);
          float sy=fl.x-ft*r.x;
          float front=exp(-(sy*sy+sx*sx)/sq(.053+ft*.099));
          veneer+=vec3(.298,.412,.387)*step(.06,r.y)*step(0.,fl.y)*front*(.187+1.45*rim)*(1.-bed);
        }
      }
    } else if(m==64){
      vec2 form=q*vec2(.178,.196);
      float mould=seams(q,vec2(1.219,2.438),.0024);
      vec3 patina=texture2D(tPaint,form).rgb;
      float fleck=smoothstep(.121,.376,.63*base+.64*grit+.74*coarse);
      float edgeChip=aa(abs(p.y+1.342+.017*base+.01*grit),.023);
      float rust=smoothstep(.05,.31,base+grit*.65+coarse)*edgeChip;
      col*=.43+.382*base+.431*coarse+.294*grit+.427*patina.g+.182*grain.z;
      col*=1.-.254*fleck-.322*mould-.229*rust;
      col*=mix(vec3(1.),vec3(.694,.567,.423),sat(rust+.38*fleck));
    } else if(m==65){
      // Serrations in a die-cast step are continuous over the nose.
      bool south=p.z>13.;
      float u0=(south?p.x-30.:p.z+5.2);
      float groove=u0/.0092;
      float vis=1.-smoothstep(.052,.656,fwidth(groove));
      float tooth=vis*(.312*cos(groove*6.28318)-.298*aa(edge(groove),.122));
      float shoes=1.-smoothstep(.21,.56,abs(abs(u0)-.825));
      float polish=sat(.475+.354*shoes+.31*grit+.424*coarse);
      col*=.585+.475*base+.188*coarse+.193*grit+tooth+.274*polish;
      gloss=.026+.038*polish;
      if(south){
        // Light from the comb plate and facing kick blends into the
        // concave grooves. Only the worn lip of the riser catches sky.
        float y=fract((p.y+4.3998)*5.);
        float edge=aa(1.-y,.071);
        float tread=smoothstep(.03,.74,n.y);
        float grazed=(.00261+.018*edge+.0032*shoes)*(.72+tooth+.336*polish);
        float endLight=1.-.716*smoothstep(19.5,23.71,p.z);
        float sideWash=.139+.861*smoothstep(.29,1.07,abs(u0));
        float cavity=1.-smoothstep(.36,.605,abs(abs(u0)-.8));
        float returnLight=.76+.129*cos(13.*u0)+.116*sideWash;
        float contact=smoothstep(.008,.163,y);
        veneer+=vec3(.94,.921,.812)*endLight*returnLight*(.266+.734*cavity)*
             mix(grazed*contact,.0061+.005*polish,tread);
      }
    } else if(m==69){
      // Grain follows the rolled sheet all the way around both shoulders.
      float x=abs(p.x-30.);
      vec2 brush=number(vec2((x+.79*p.y+.395*p.z)*3.71,p.z*.36)).yz-.5;
      float polish=.544+.169*base+.367*brush.y+.296*grit;
      float soiled=smoothstep(.11,.32,base+coarse*.51+grit*.44);
      float band=sat(.25+abs(n.y));
      float centre=1.-smoothstep(.177,.21,x);
      float laneEdge=min(abs(x-.113),abs(x-1.51));
      float atFoot=smoothstep(23.19,24.042,p.z);
      float away=1.-smoothstep(14.6,21.37,p.z);
      float seal=aa(laneEdge,.011)*(1.-smoothstep(.009,.052,fwidth(laneEdge)));
      float folded=exp(-abs(laneEdge-.036)*36.);
      float shoulder=smoothstep(.081,.457,abs(n.x));
      float pressed=exp(-abs(laneEdge-.057)*171.);
      col*=.154+.255*polish+.102*band-.123*soiled;
      gloss=(.018+.076*polish)*(.69+.31*band);
      float scuff=pow(.5+.5*cos(221.*(p.y+.5*p.z)+brush.x),6.);
      col*=1.-.126*scuff*soiled;
      // The inclined deck reflects the canopy in the bend, then the
      // warm soffit, and finally the dark tile behind the camera.
      float gap=abs(fract((p.z-14.225)*.603)-.5);
      float joint=aa(gap,.0018)*(1.-smoothstep(.018,.084,fwidth(gap)));
      col*=1.-.61*joint;
      vec3 r=reflect(-v,n);
      float front=.51+.49*smoothstep(-.31,.34,r.y);
      float hue=.5+.5*r.x*sign(p.x-30.);
      float window=smoothstep(.08,.28,r.y)*(1.-smoothstep(.331,.691,abs(r.x)));
      float panel=smoothstep(.54,.622,r.y)*(1.-smoothstep(.825,.93,r.y));
      float lobe=(.008+.036*panel+.076*window)*front*(.31+polish);
      float level=.57+.57*away;
      veneer+=vec3(1.,.906,.77)*lobe*level*(1.+.5*hue)*(.29+.82*band)*(1.-.68*joint-.18*soiled);
      float stamp=(.91+.152*brush.x+.072*brush.y-.13*soiled)*(.84+.16*away);
      float contact=1.-.717*seal-.214*folded-.42*pressed;
      float enamel=(1.-.456*centre*(1.-away))*(1.-.651*atFoot);
      finish=stamp*contact*enamel*(.53+1.24*shoulder);
      gloss*=sat(finish);
    } else if(m==68){
      // Broad, worn chrome rolls toward the passing lamps. The front
      // edge picks up the near tube and the outside of the bend goes dark.
      vec3 r=reflect(-v,n);
      vec3 tube=p.z>26.94 ? vec3(-31.866,-.54,29.) :
                p.z>12.77 ? vec3(-35.,.823,13.81) : vec3(-35.,2.553,7.6);
      vec3 t=normalize(tube-p);
      float rub=sat(.623+.267*base+.662*coarse-.186*grit);
      float hot=pow(sat(dot(t,r)),14.);
      float stripe=pow(sat(r.y),4.);
      float ambient=.008+.047*pow(1.-sat(abs(dot(n,v))),3.);
      float beam=(.033+.464*rim)*stripe+.368*hot;
      vec3 dye=p.z>16. ? vec3(.609,1.,.883) : vec3(.824,.973,.943);
      col*=.172+.311*rub;
      veneer+=dye*(.391+.716*rub)*(ambient+beam)*(.747+.682*base);
    } else if(m==66){
      vec2 drip=number(u*vec2(.692,.211)).rg-.5;
      float wipe=smoothstep(.08,.397,.72*base+.28*coarse+.29*grit+drip.y);
      col*=.561+.29*wipe;
      col+=vec3(.039,.041,.034)*wipe;
      if(probeBake<.5 && mirror<.5 && floorMirror>.001){
        vec4 clip=mirrorVP*vec4(P,1.);
        vec2 tap=clip.xy/clip.w*.5+.5;
        float edgeFade=smoothstep(0.,.034,min(min(tap.x,tap.y),min(1.-tap.x,1.-tap.y)));
        tap+=vec2(.0023*drip.x+.004*base,.0031*base+.0049*coarse);
        vec3 back=textureLod(tMirror,tap,.726+1.349*wipe+.305*rim).rgb;
        float shine=(.111+.248*rim)*(.933+.08*base-.326*wipe);
        veneer=back/(1.+.608*back)*shine*floorMirror*edgeFade;
      }
    }
`

// Spread the reflected lamp along the direction of traffic. Sampling the
// actual opposite ceiling keeps every break and worn-out tube registered.
export const marketVeil = /* glsl */ `
  if(m==62 && trim>0. && mirror<.5 && probeBake<.5 && develop.w<.5){
    if(abs(mirrorHeight-P.y)<.013 && floorMirror>.001){
      vec4 clip=mirrorVP*vec4(P,1.);
      vec2 uv=clip.xy/clip.w*.5+.5;
      float edgeFade=smoothstep(.0,.074,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
      vec2 tap=uv+n.xz*.294;
      float lod=2.47+1.71*finish+.297*rim;
      vec2 spread=vec2(.00156,.017+.026*finish+.021*rim);
      vec2 drag=texture2D(tField,p.xz*vec2(.964,.087)).xz-.5;
      tap.y+=.016*drag.x+.071*grit;
      vec3 smear=textureLod(tMirror,tap,lod).rgb*.341;
      smear+=.217*(textureLod(tMirror,tap+spread,lod+.39).rgb+
                   textureLod(tMirror,tap-spread,lod+.39).rgb);
      smear+=.113*(textureLod(tMirror,tap+spread*2.17,lod+.73).rgb+
                   textureLod(tMirror,tap-spread*2.17,lod+.73).rgb);
      c+=smear/(1.+1.34*smear)*(trim*edgeFade*floorMirror)*(.991+.328*drag.y+.138*grit);
    }
    trim=0.;
  }
`
