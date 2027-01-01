// Clip each camera ray to the concourse and integrate the scattered light
// through that section only. A person in a dark shop can look through the
// glowing well without their own ceiling or the adjoining tunnels glowing.
export const courtAir = /* glsl */ `
vec2 throughBox(vec2 a,vec2 d,vec2 r){
  vec2 along=mix(vec2(-1.),vec2(1.),step(vec2(0.),d))/max(abs(d),vec2(.0001));
  vec2 near=(-r-a)*along,far=(r-a)*along;
  vec2 lo=min(near,far),hi=max(near,far);
  return vec2(max(lo.x,lo.y),min(hi.x,hi.y));
}
float scattered(vec3 point){
  vec2 edge=abs(point.xz)-vec2(11.8,3.23);
  float range=length(max(vec2(0.),edge));
  float sky=1.-smoothstep(2.21,5.96,range);
  float height=smoothstep(4.32,16.72,point.y);
  // Integrate the broad sky and the weaker side lobe separately. The
  // latter disappears under the curved gallery instead of tinting it.
  vec2 glazing=point.xz+vec2(.408,-.488)*(17.76-point.y);
  float side=1.-smoothstep(.17,3.716,max(abs(glazing.x)-12.28,abs(glazing.y)-4.036));
  float lit=sky*(.00109+.0192*height*height)+side*sky*(.00042+.00291*height);
  return (.00024+lit)*smoothstep(-.02,.8,point.y);
}
vec3 transmission(vec3 color, float dist, vec3 local){
  if(dist<.2 || probeBake>.5)return color;
  if(local.z>22.47&&local.y<-.21){
    // The much longer tiled street has its own near-neutral green air.
    // Let the image of the pillars separate very gradually in depth.
    float d=max(0.,dist-4.6);
    float air=(1.-exp(-.000188*d*d))*smoothstep(22.47,24.1,local.z);
    return mix(color,vec3(.014,.043,.035),air*.77);
  }
  if(local.y<-.02)return color;
  vec3 ray=P-cameraPosition;
  vec3 origin=local-ray;
  vec2 cut=clamp(throughBox(origin.xz,ray.xz,vec2(20.4,11.42)),0.,1.);
  if(cut.y<=cut.x)return color;
  vec3 mid=origin+ray*((cut.x+cut.y)*.5);
  vec3 width=ray*(cut.y-cut.x)*.363;
  float k=.25*(scattered(mid-width)+scattered(mid+width))+.5*scattered(mid);
  float loss=offGrid();
  float scatter=(1.-exp(-k*dist*(cut.y-cut.x)))*(1.-.65*loss);
  vec3 tint=mix(vec3(.096,.309,.459),vec3(.004,.016,.026),loss);
  return mix(color,tint,scatter);
}
`

export const diffuser = /* glsl */ `
    // Wired, milky glass rises vertically over the return and meets
    // the cap bars at the crown. Dark putty and blown seals interrupt it.
    bool top=abs(n.y)>.5;
    float pitch=abs(n.z)>.999?23.65/17.:abs(n.x)>.999?1.29:.412;
    float sideY=p.y<17.134?(p.y-15.874)/1.26:1.+(p.y-17.134)/.544;
    vec2 pane=top?p.xz/vec2(2.135,1.612):vec2(st.x/pitch,sideY);
    vec2 cell=fract(pane);
    vec2 r=min(cell,1.-cell);
    float h=hash(floor(pane)+floor(n.zx*3.+7.));
    vec3 weather=number(u*.046+vec2(.177*h,.079));
    vec2 film1=number(u*vec2(.416,.168)+.023*grain.xy).rb-.5;
    float film=.621+.523*h+.269*base+.317*coarse+.183*grit;
    float putty=min(r.x,r.y)+film1.y*.069+.028*grit;
    float deposit=1.-smoothstep(.004,.129,putty+.04*base);
    float edge=1.-smoothstep(.003,.041,putty);
    float stain=smoothstep(.627,.836,weather.r+.227*film1.x+.09*grit+.231*deposit);
    float wire=seams(pane,vec2(.014,.018),.00048);
    float damp=smoothstep(.417,.727,weather.b+stain*.197+coarse*.289);
    film*=1.-.326*deposit-.314*edge-.423*stain-.27*wire-.191*damp;
    float north=1.-smoothstep(-9.,11.,p.x-.386*p.z);
    vec3 white=(top?vec3(.348,.655,.889):vec3(.196,.45,.673))*(.924+.226*north);
    if(h>.867)white*=h>.965?vec3(.391,.382,.371):vec3(.981,.823,.614);
    vec3 sky=mix(white,vec3(.011,.022,.041),loss)*max(.117,film);
    gl_FragColor=vec4(transmission(sky,dist,p),1.);
    return;
`

// Long runs of vitreous wall panels with a few failed seals. The distance
// along each curve is the same on both sides of every joint. Streaks start
// at a seam and follow gravity; the glazed face remains intact elsewhere.
export const cladding = /* glsl */ `
  } else if(m==71 || m==72){
    float part=floor(st.x*.5+.01);
    float a=(st.x-2.*part)*6.2831853,y=st.y;
    // These finishes use object-space coordinates rather than the wall
    // projection. The latter changes plane halfway around a face or calf.
    // The island and shoe plates use UV channels centred at 20, 23 and
    // 26. Match the two support positions and shoe axes in fittings.ts.
    if(st.x>18.){
      bool lid=st.x<21.1;
      vec2 wood=vec2(st.x,y);
      vec2 fleck=number(wood*vec2(.821,.447)).rg-.5;
      vec2 chips=number(wood*vec2(4.71,5.315)).rb-.5;
      float shavings=smoothstep(.164,.419,chips.x+.55*fleck.y+.343*chips.y);
      float powder=smoothstep(-.116,.277,fleck.y+.418*fleck.x+.323*chips.x);
      col*=.929+.564*fleck.x+.486*chips.y+.137*powder;
      gloss=.021-.014*powder;
      if(lid){
        vec2 xz=wood-vec2(20.,0.);
        vec2 body=max(abs(xz-vec2(.554,-.744))-vec2(.282,.241),vec2(0.));
        vec2 tall=max(abs(xz-vec2(-.329,.26))-vec2(.282,.241),vec2(0.));
        float shadow=min(length(body),length(tall));
        float rim=.991-max(abs(xz.x),abs(xz.y));
        float chip=1.-smoothstep(.002,.031,rim-.04*fleck.x-.023*chips.x);
        col*=1.-.534*exp(-shadow*81.)-.19*exp(-shadow*12.);
        col+=vec3(.077,.061,.041)*powder*(.4+.6*shavings);
        col=mix(col,vec3(.314,.224,.103),chip*(.21+.72*shavings));
        // Pale adhesive marks left by a long-gone price ticket.
        vec2 t=mat2(.992,-.126,.126,.992)*(xz-vec2(-.78,-.449));
        float edge=max(abs(t.x)-.053,abs(t.y)-.11);
        float spot=1.-smoothstep(-.002,.002,edge+.053*chips.x);
        spot*=smoothstep(-.117,-.032,t.x+t.y+.158*chips.y);
        float tear=smoothstep(.006,.075,t.y-t.x+.018*chips.y);
        spot*=.57+.43*step(.0,.122*chips.x+sin(227.*t.x-78.*t.y)+.511);
        float glue=spot*(.52+.48*tear)*smoothstep(-.04,.026,t.x-t.y+.078*chips.x);
        col*=1.-.44*spot;
        col+=vec3(.309,.231,.142)*spot*(.23+.58*shavings+
                            .49*aa(abs(edge+.008+chips.y*.008),.006));
        col+=vec3(.123,.105,.08)*glue;
      }else if(st.x<27.){
        bool tall=st.x>24.;
        vec2 z=wood-vec2(tall?26.:23.,0.);
        vec2 stand=(tall?mat2(-.437,-.899,.899,-.437):mat2(-.676,-.736,.736,-.676))*
                   (z-(tall?vec2(.014,.046):vec2(.041,.014)));
        if(!tall)stand.x=-stand.x;
        vec2 heel=stand-vec2(.068,-.054);
        vec2 toe=stand-vec2(-.117,.027);
        float sole=min(length(vec2(heel.x-.104*heel.y,.437*(heel.y-.067))),
                       length(vec2(toe.x+.194*toe.y,.447*(toe.y-.067))));
        float shade=1.-smoothstep(.033,.133,sole);
        vec2 edge=abs(z)-vec2(.273,.232);
        float metal=aa(min(-edge.x,-edge.y),.007);
        col*=1.-.81*shade+.113*metal-.18*shavings;
        gloss=.044*(1.-shade);
      }else{
        float top=1.-smoothstep(.0,.013,abs(y-.161));
        float edge=.47*fleck.y+chips.y+.162*chips.x;
        float wear=smoothstep(.109,.429,edge+.134*top);
        col=mix(col,vec3(.187,.126,.082),wear*.741);
        col*=.76+.37*smoothstep(.0,.16,y);
      }
    }else if(m==72&&part>1.5){
      float trim=aa(abs(abs(y-1.03)-.015),.0014);
      if(part==3.){
        float cap=step(.024,y)*aa(y,.062)*aa(abs(fract(st.x)-.5),.341);
        trim=.49*aa(abs(y-.052),.0007)+aa(abs(y-.012),.0016);
        col*=mix(.137,1.,smoothstep(.008,.012,y))*(.83+.161*cap);
        lux+=powered*vec3(.009,.014,.02);
      }
      col*=.972+.186*number(st*.693).r-.382*trim;
      gloss=part==3.?.057:.019;
    }else{
      float cloth=0.;
      vec2 fibre=number(st*vec2(3.661,2.97)).rg-.5;
      if(m==72){
        // Sleeveless day dresses. The narrow binding catches light at the
        // seam between the woven fabric and the exposed shoulder mould.
        bool tall=part>.5;
        float across=abs(sin(a)),front=max(0.,cos(a));
        // Keep strap widths in metres where the shoulder turns into
        // the neck. The sweep from front to back still meets at the crest.
        float radius=.153+.007*smoothstep(1.365,1.392,y)
                    -.034*smoothstep(1.402,1.433,y)-.079*smoothstep(1.43,1.463,y);
        float x=across*radius;
        float neck=tall?1.32+.227*x+.009*front+.125*smoothstep(.081,.107,x):
                          1.363+.12*x-.012*front+.108*smoothstep(.051,.082,x);
        neck=min(neck,tall?1.461-.188*smoothstep(.118,.159,x):
                           1.483-.178*smoothstep(.132,.156,x));
        cloth=aa(y-neck,.0);
        float waist=tall?.581:.549;
        float hem=aa(abs(y-waist-.012),.0019)+.27*aa(abs(y-waist-.018),.0013);
        float stitch=aa(abs(across-.531-.07*cos(9.96*y)),.009)*smoothstep(.98,1.13,y);
        float zip=aa(abs(fract(st.x)-.5),.006)*smoothstep(.918,1.033,y);
        float join=aa(abs(y-neck+.004),.003);
        float piping=tall?aa(abs(y-1.057-.016*sin(a)),.004):.0;
        float small=1.-smoothstep(.0006,.0021,fwidth(y));
        float thread=.025*small*cos(y*1554.+a*67.);
        float weave=.064*fibre.x+.067*fibre.y+.017*sin(11.*a+1.873*y)+thread;
        float nap=pow(1.-abs(dot(v,n)),2.81);
        col*=.962+weave-.241*hem-.169*stitch-.323*zip-.384*join-.438*piping;
        col+=vec3(.164,.171,.182)*nap;
        gloss=tall?.009:.004;
      }
      if(cloth<1.){
        // Semi-gloss fibreglass, in two moulded shells. Soft highlights
        // come from the tall lantern and the last working lamp on the track.
        float seam=aa(abs(y-1.49),.0011)*.61;
        if(m==71){
          if(part==1.)seam=aa(abs(fract(st.x*2.)-.5),.0027);
          if(part==3.)seam=aa(abs(y-1.364),.00155)+.5*aa(abs(y-1.105),.0014);
          if(part==2.)seam+=aa(abs(y-.184),.00088)*.54;
          if(y>.80&&y<.835)seam+=aa(abs(y-.817),.0014);
        }
        vec3 resin=vec3(.757,.838,.86)*(.998+.036*fibre.y-.417*seam);
        vec3 bounce=reflect(-v,n);
        float sky=pow(sat(dot(bounce,normalize(vec3(.46,.88,-.29)))),8.);
        float strip=pow(sat(dot(bounce,normalize(vec3(-.48,.78,.57)))),26.);
        float edge=pow(1.-sat(dot(n,v)),2.4);
        float rim=sat(dot(n,vec3(.79,.64,-.391)));
        col=mix(resin,col,cloth);
        lux+=vec3(.101,.18,.241)*(1.-cloth)*powered*(.509*sky+.314*strip+.383*edge*rim+.127*rim);
        gloss=mix(.096,gloss,cloth);
      }
    }
  } else if(m==57 || m==59) {
    bool pier=m==59;
    vec2 at=pier?vec2(st.x+.003,p.y-.168):st;
    float high=p.y<7.?.922:p.y<13.?1.248:.921;
    vec2 pitch=pier?vec2(.671,.719):vec2(.819,high*.5);
    vec2 cell=at/pitch;
    vec2 id=floor(cell);
    vec2 dd=abs(fract(cell)-.5);
    float seam=seams(at,pitch,.0031);
    float roll=hash(id+floor(p.y*.172)*.037);
    float bond=hash(id+vec2(7.,33.));
    vec3 grain1=number(at*.581+p.y*.061)-.5;
    vec2 run=number(vec2(at.x*.862,p.y*.069+grit*.018)).rg-.5;
    vec2 trail=number(vec2(at.x*.319,p.y*.017)).rg-.5;
    float leak=1.-smoothstep(.0,.492,abs(.5-dd.x));
    float side=pier?1.-smoothstep(.08,1.65,abs(p.y-floorY)):smoothstep(.11,1.,at.y/high);
    float cap=smoothstep(.729,1.,at.y/high);
    float rain=.48*trail.x+.703*run.x+.236*run.y+.35*grit+.371*grain1.x;
    rain+=.293*number(at*vec2(.035,.011)+.337).g-.151;
    float oxide=smoothstep(.131,.349,rain+.076*side+.068*leak);
    float splash=smoothstep(.145,.322,.83*grain1.x+.57*grain1.y+.319*grit-.377*base);
    float stain=smoothstep(.027,.394,trail.y+.661*coarse+.713*trail.x+.423*rain+.151*side);
    float drag=sat(.403*oxide+stain*(.524+.207*side)+.237*splash*side+.27*rain);
    float damage=0.;
    if(!pier){
      float etch=coarse+.43*base+.367*grain1.g+.128*grain1.x+.29*grit;
      float broken=smoothstep(.033,.087,etch+side*.209+.134*dd.y-.46);
      float stripped=step(.981,bond)*smoothstep(.08,.231,etch+.194);
      damage=sat(broken+.673*stripped)*(.896+.104*splash);
      drag+=.217*cap*(.59+.594*run.y);
    }
    col*=.948+.148*roll+.286*base+.369*grit+.314*coarse;
    col*=mix(vec3(1.),vec3(.284,.218,.139),drag);
    col=mix(col,vec3(.097,.083,.073)*(.821+.8*grain1.r+.961*grit),damage);
    col*=1.-.594*seam-.262*leak*splash;
    gloss=.033*(1.-.71*drag-.88*damage)*(1.-seam);
  } else if(m==58){
    float pitch=.076;
    float span=fract(p.y/pitch);
    float line=aa(abs(span-.077),.062);
    float folds=1.-smoothstep(.016,.081,fwidth(p.y));
    float dust=number(q*vec2(.551,.062)).r-.5;
    col*=.839+.426*base+.372*grit+.642*dust+.271*coarse;
    col*=1.-folds*(.411*line+.211*(1.-span));
    gloss=.019;
`

// 24-inch field tiles and a border of 12-inch diagonal cuts. Some
// joints weep through the bedding where the roof drains have failed.
export const courtFloor = /* glsl */ `
    vec2 pitch=vec2(.61);
    vec2 grid=xz+pitch*.5;
    vec2 tile=floor(grid/pitch);
    vec2 inset=fract(grid/pitch)-.5;
    float seam=seams(grid,pitch,.00335);
    vec2 strip=abs(xz)-vec2(16.77,8.36);
    float width=max(strip.x,strip.y);
    float along=strip.x>strip.y?xz.y:xz.x;
    float band=aa(abs(width-1.093),.868);
    float fillet=aa(abs(width-.202),.018)+aa(abs(width-1.983),.018);
    vec2 cuts=vec2(along+width-1.093,along-width+1.093)*.70710678;
    float square=aa(max(abs(cuts.x-.8627*floor(cuts.x/.8627+.5)),
                        abs(cuts.y-.8627*floor(cuts.y/.8627+.5))),.2157);
    float mosaic=seams(cuts+.2157,vec2(.43135),.0028);
    tile=mix(tile,floor((cuts+.2157)/.43135),band);
    float rand=hash(tile);
    float mottle=number(grid*.317+rand*.27).r-.5;
    float edge=fillet;
    seam=mix(seam,mosaic,band);
    float pattern=mix(.073,.239+.439*square,band);
    pattern*=1.-step(5.,P.y)*.247;
    vec3 aged=mix(vec3(1.),vec3(.443,.364,.298),pattern);
    col*=mix(aged,vec3(.64,.468,.25),sat(edge));
    vec3 variation=vec3(.829,.874,.848)+.215*rand;
    vec2 normalMap=texture2D(tDamage,u*.227).xy-.5;
    vec3 granules=number(u*2.61+rand*vec2(.033,.16))-.5;
    col*=variation*(1.+base*.312+grit*.225+coarse*.338+.304*mottle+.31*granules.y);
    float scum=clamp(.778-stain.y-grain.z*.677-coarse*.7-grain.x*.51,.0,.72);
    float condition=coarse*.439+base*.746+grit*.351+.32*(mottle+rand*.37);
    float residue=smoothstep(.174,.312,condition);
    float etch=.573*residue+.375*aa(abs(condition-.192),.019);
    vec2 scrub=u*1.181+(stain.rg-.5)*.413+(grain.rb-.5)*.128;
    vec2 fleck=number(scrub).xy-.5;
    float dust=smoothstep(.007,.23,coarse+.36*base-.74*fleck.y);
    float gritPatch=smoothstep(.116,.316,.84*fleck.x+.65*fleck.y-.124*rand)*(.13+.97*dust);
    float scuff=smoothstep(.118,.37,.312*abs(normalMap.x)+.58*granules.r+fleck.x-.29*grit+.171*base);
    float worn=sat(scum+etch*.72+gritPatch*.43+marks*.52+.43*scuff);
    col*=1.-.331*seam-.166*scum;
    col*=mix(vec3(1.),vec3(.696,.643,.57),etch);
    col*=1.-.368*gritPatch-.61*marks*sat(.624+2.24*base+2.04*fleck.x)-.208*scuff;
    col*=1.-.289*seam*smoothstep(.008,.26,.12-mottle+.22*grit);
    vec2 bevel=sign(inset)*smoothstep(vec2(.473),vec2(.496),abs(inset));
    bevel*=1.-smoothstep(vec2(.012),vec2(.038),fwidth(grid/pitch));
    vec2 fall=.0073*(vec2(rand,hash(tile-7.))-.5)+.028*normalMap+.008*grain.xy;
    fall+=.041*bevel*(1.-band);
    n=normalize(vec3(fall.x-.004,1.,fall.y-.004));
    finish=clamp(.14+.72*worn+grit*.382+.187*rand,.05,1.);
    trim=(.048+.292*rim)*(1.-.842*seam)*(1.12-.76*worn+grit*.227-.125*rand);
    if(p.y<.01){
      // Drain outlets below the inner lip and hard water at the basin.
      // A dry backing is charcoal; water over the same tile reflects a
      // sharp section of the room. Neither surface is self-illuminated.
      vec2 drip=abs(xz-vec2(-9.36,5.87))*vec2(.399,.512);
      vec2 drip2=abs(xz-vec2(10.11,-4.61))*vec2(.375,.452);
      vec2 drip3=abs(xz-vec2(-2.3,-3.47))*vec2(.389,.616);
      vec2 drip4=abs(xz-vec2(6.36,5.5))*vec2(.37,.641);
      float source=1.-smoothstep(.047,1.72,min(min(length(drip),length(drip2)),min(length(drip3),length(drip4))));
      float edge=max(abs(xz.x),abs(xz.y));
      float basin=max(edge,(abs(xz.x)+abs(xz.y))*.707107);
      source=max(source,.726*(1.-smoothstep(2.79,4.135,basin)));
      vec2 failed=abs(xz-vec2(-13.363,4.347))*vec2(.55,.734);
      source=max(source,.881*(1.-smoothstep(.225,1.756,length(failed))));
      vec3 damp=number(xz*.115+grain.xy*.01)-.5;
      float coat=source*.397+.279*damp.r+.131*damp.g+.388*base+.391*coarse+.083*grit;
      vec2 field=abs(tile)*pitch;
      float depression=step(.983,hash(tile-23.296))*step(field.x,14.87)*step(field.y,7.04);
      float chip=.022*granules.g+.031*base+.021*fleck.y;
      float cut=depression*smoothstep(.008,.021,.5-max(abs(inset.x),abs(inset.y))+chip);
      // A recess is only twelve millimetres deep. From a low angle
      // the outer lip hides part of its bed; the reflection ends there.
      vec2 bed=abs(inset-.01967*v.xz/max(.108,v.y));
      float wall=cut*smoothstep(.482,.499,max(bed.x,bed.y)-chip);
      float water=smoothstep(.251,.293,coat+cut*.327)*(1.-wall);
      // Two small low spots under failed glazing seals. Their menisci
      // stay wet even where the broken field tile is comparatively dry.
      vec2 offsets=vec2(length(xz-roofDrops[0].xy),length(xz-roofDrops[1].xy));
      float pool=min(offsets.x,offsets.y)+.086*base+.114*coarse+.023*grit;
      water=max(water,(1.-smoothstep(.135,.242,pool))*(1.-wall));
      float tidemark=1.-smoothstep(.0,.047,abs(coat-.231));
      float seep=smoothstep(.083,.298,coat);
      float slake=smoothstep(.041,.328,.59*base+.871*grain.z-.39+.714*fleck.x+.18*rand);
      col*=1.-.42*seam*slake-.219*slake*max(seam,smoothstep(.28,.487,max(abs(inset.x),abs(inset.y))));
      col*=mix(vec3(1.),vec3(.314,.273,.216),.493*seep+.218*tidemark);
      col*=1.-.656*cut-.247*water;
      col*=.949-.364*step(.966,rand)*(1.-band);
      col=mix(col,vec3(.047,.041,.026)*(.68+.47*grain.y+.53*grit),wall);
      // Fractures follow individual tiles. The thinner branches stop at
      // the grout instead of being printed across the whole floor.
      float cracked=step(.898,hash(tile+4.632))*(1.-band)*(1.-cut);
      vec2 axis=vec2(hash(tile-4.713),rand)-.5;
      vec2 stem=normalize(axis+vec2(.0001));
      vec2 crossAxis=vec2(-stem.y,stem.x);
      float along=dot(inset,stem);
      float bias=.024*granules.r+.056*base+.068*fleck.r+.117*grit;
      float split=dot(inset,crossAxis)+bias+axis.x*.273;
      float fissure=aa(abs(split),.0036)+aa(abs(split+along*.521-.047),.0028)*smoothstep(.08,.19,along);
      col*=1.-.717*cracked*sat(fissure);
      water*=1.-.732*cracked*sat(fissure);
      vec2 wave=.0019*granules.xy+.0031*normalMap;
      if(probeBake<.5&&min(offsets.x,offsets.y)<.573){
        int spot=offsets.y<offsets.x?1:0;
        vec2 offset=xz-roofDrops[spot].xy;
        float radius=offsets[spot],age=roofDrops[spot].z;
        float ds=radius-.504*age;
        float start=smoothstep(.0,.039,age),atten=1.-smoothstep(.034,.829,age);
        float crest=exp(-278.*ds*ds)*start*atten*atten;
        wave+=offset*.029*cos(144.*ds)*crest/max(.003,radius);
        float lip=exp(-907.*sq(radius-.184*age))*(1.-smoothstep(.046,.299,age));
        wave+=offset*.043*cos(119.*ds)*lip/max(.004,radius);
      }
      n=normalize(mix(n,vec3(wave.x,1.,wave.y),water));
      trim=mix(trim*(1.-.69*cut),.152+.538*rim,water);
      finish=mix(finish,-1.,water);
    }
`

// Only one geometric mirror is rendered per eye. In the stairwell and
// across the void, switch continuously to the projected court probe.
// Its wide kernel describes the haze in the wax, not a second mirror.
export const floorVeil = /* glsl */ `
  if(mirror<.5 && probeBake<.5 && trim>0. && develop.w<.5){
    float live=abs(mirrorHeight-P.y)<.013 ? floorMirror : 0.;
    vec3 image=vec3(0.);
    if(live>.001){
      vec4 clip=mirrorVP*vec4(P,1.);
      vec2 uv=clip.xy/clip.w*.5+.5;
      live*=smoothstep(.0,.069,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
      float mip=m==2?2.39+.644*smoothstep(1.,20.,dist)+1.146*finish:4.69;
      float clear=sat(-finish);
      mip=mix(mip,.397+.687*smoothstep(2.,24.,dist),clear);
      vec2 tap=uv+n.xz*.253;
      image=textureLod(tMirror,tap,mip).rgb;
      if(m==2){
        // A tall, broken smear instead of round duplicate can lights.
        vec2 spread=vec2(.00073,.006+.015*finish+.018*rim);
        vec3 coat=textureLod(tMirror,tap+spread,mip+.775).rgb+
                  textureLod(tMirror,tap-spread,mip+.775).rgb;
        image=mix(image,.5*coat,(.488+.188*rim)*(1.-clear));
      }
      image=image/(1.+image*mix(1.26,.561,clear));
      c+=image*trim*live;
    }
    if(live<.999 && m==2){
      vec3 bounce=reflect(-v,n);
      vec3 room=reflection(p,bounce,3.12+1.65*finish);
      vec2 landing=p.xz+(4.742-p.y)*bounce.xz/max(.05,bounce.y);
      float clipped=smoothstep(7.16,7.81,abs(landing.y))+
                    smoothstep(15.7,16.42,abs(landing.x));
      float aperture=p.y<1.?mix(1.,.17,sat(clipped)):1.;
      float standby=mix(1.,.038,loss);
      c+=min(room,vec3(.587))*trim*(1.-live)*aperture*standby;
    }
  }
`

// The shop windows are seen from both sides. The curved returns go
// almost a metre behind the lease line but still reflect the hall when
// viewed from outside. Use the room probe for the counter glass.
export const displayGlass = /* glsl */ `
    if(probeBake>.5)discard;
    vec3 Nf=gl_FrontFacing?n:-n;
    float f=abs(dot(v,Nf));
    bool shopWindow=abs(abs(p.z)-13.)<1.04&&p.y-floorY<3.303&&abs(p.x)<21.99;
    vec2 sheet=shopWindow && abs(n.x)>.001?vec2(st.x+.027*p.x,p.y):u;
    vec2 swab=number(sheet*vec2(.892,.124)+.058*grain.xx).rg-.5;
    float smear=smoothstep(.11,.382,swab.r+.484*swab.g+.376*coarse+.241*grit);
    float low=1.-smoothstep(.23,1.51,p.y-floorY);
    float haze=sat(.36*smear+.23*low+.47*smear*low);
    // The stock side reflects the tenant's probe. On the concourse
    // side the ray starts just inside the straight or curved lease line.
    vec3 at=p;
    if(shopWindow){
      bool stock=sign(p.z)*v.z>0. && shopAt.z*p.z>0. &&
                 abs(shopAt.x-p.x)<shopHalf.x && abs(shopAt.y-p.y)<shopHalf.y;
      at.z=stock?sign(p.z)*max(13.15,abs(p.z)):clamp(at.z,-12.977,12.977);
    }
    // Small bowing of the sheet varies continuously across a mullion.
    Nf=normalize(Nf+vec3(.007*base,.0036*coarse+.0021*grit,.0049*base));
    vec3 ray=reflect(-v,Nf);
    float rough=shopWindow?1.236+1.96*haze:.762+haze*1.33;
    vec3 ref=reflection(at,ray,rough);
    bool lightbox=p.x>21.64&&p.x<21.77&&abs(p.z)<5.4;
    if(lightbox)ref/=1.+1.061*ref;
    float dim=mix(1.,.029,loss);
    float edge=pow(1.-f,4.);
    vec3 wet=vec3(.012,.017,.014)*(.77+.58*base+.33*grit)+ref*(.51+.273*edge);
    wet+=vec3(.018,.015,.011)*haze;
    float alpha=clamp(.113+.479*edge+.054*base+.023*coarse+.076*haze,.073,.62);
    if(shopWindow){
      // The balcony obscures the upper ring in the lower display cases.
      // Worn glass retains the highlights but scatters the blue band.
      vec2 hit=at.xz+ray.xz*((4.67-at.y)/max(.01,ray.y));
      float rim=max(abs(hit.x)-15.887,abs(hit.y)-7.288);
      float block=step(.0,ray.y)*step(at.y,4.619)*smoothstep(-.43,.31,rim);
      float polish=sat(1.-.476*haze-.344*block);
      vec3 clear=mix(vec3(dot(ref,vec3(.234,.67,.096))),ref,.747);
      vec3 soil=vec3(.016,.017,.015)*(.767+.529*base+.364*grit+.919*haze);
      wet=soil+clear*(.224+.362*edge)*polish;
      alpha=clamp(.118+.313*edge+.052*base+.076*haze+.026*smear,.072,.583);
    }
    if(lightbox)alpha*=.68;
    if(!shopWindow && p.y>5.519 && abs(p.z)<7.48 && abs(p.x)<16.14){
      alpha*=.61;
      wet*=.49;
    }
    gl_FragColor=vec4(wet*dim+bulb(Nf)*(.026+.157*haze),alpha);
    return;
`

export const basinSurface = /* glsl */ `
    // A few mm of water remain on the low tiles. The hard water has
    // left a pale meniscus above them and oxidised the drain below.
    vec3 sediment=number(p.xz*.719+.062*grain.xy);
    float film=stain.r+base*.302+.162*grain.b+.101*grit;
    float depth=film-.411-.189*sediment.x;
    if(depth<.0 || film>.779)discard;
    float salt=seams(q,vec2(.049),.00138);
    float edge=1.-smoothstep(.0,.067,min(depth,.779-film));
    float dust=smoothstep(.511,.719,.37*sediment.y+.87*sediment.x);
    col*=.894+grit*.227+.074*hash(floor(q/.049))-.249*salt;
    col=mix(col,vec3(.189,.177,.108),edge*(.22+.48*dust));
    col=mix(col,vec3(.117,.146,.116),.39*dust);
    n=normalize(vec3(.006*base+.003*grit,1.,.0047*coarse+.003*grit));
    coverage=sat(.318+.242*rim+.224*edge+.071*dust);
    gloss=(.119+.354*rim)*(1.-.67*edge-.19*dust)/coverage;
`

export const floatStone = /* glsl */ `
    // The coping is cut perpendicular to each of the eight faces. A
    // rectangular world-space grid would run diagonally over the mitres.
    vec2 span=abs(p.xz);
    float cut=max(span.x,span.y);
    float miter=dot(span,vec2(.70710678));
    float side=max(cut,miter);
    float tangent=cut>miter?min(span.x,span.y):abs(span.x-span.y)*.70710678;
    float end=side*.41421356-tangent;
    float joint=aa(end,.0024);
    if(side>2.3)joint+=aa(abs(tangent-.574),.0026);
    float leg=1.-smoothstep(.017,.167,p.y);
    float drip=number(u*vec2(1.73,.074)+.018*grain.xz).r-.5;
    float stain=smoothstep(.111,.292,.837*drip+grit*.473+base*.46+.217*coarse);
    float salt=smoothstep(.178,.315,coarse*.39+base*.628+.79*grit);
    col*=1.+.405*base+.26*grit+.379*coarse-.56*sat(joint)-.329*leg;
    col*=mix(vec3(1.),vec3(.486,.397,.315),stain*(1.-.768*abs(n.y)));
    col=mix(col,vec3(.641,.598,.459),.432*salt);
    gloss=(.011+.017*abs(n.y))*(1.-sat(joint));
`

// At arm's length the cut ends, paper-thin dry tips and remaining
// chlorophyll should still be visible after turning off the camera pass.
export const planting = /* glsl */ `
  } else if (m==50) {
    vec2 bark=number(2.37*q+.067*grain.rg).rg;
    float humus=number(6.57*q).g;
    float fleck=smoothstep(.65,.836,humus+.58*base);
    col*=max(.16,.716+.643*grit+.329*coarse+.616*base+.651*(bark.x-bark.y)+.57*(humus-.5));
    col+=vec3(.142,.101,.049)*fleck;
    gloss=.003;
  } else if(m==51 || m==53){
    float t=st.y;
    float width=abs(st.x);
    float age=clamp(.063+.31*base,.01,.32);
    if(m==51){
      age=floor((st.x+.016)*.25)*.01;
      width=abs(mod(st.x+.016,4.)-1.516)-.5;
    } else {
      float edge=pow(max(.0,sin(3.14159*t)),.817)*(.96+.29*(.53-t));
      if(width>edge+.016+.041*grit)discard;
    }
    float vein=aa(width,.033);
    float rib=.5+.5*sin(85.*t-9.*width+base*2.1);
    float dead=smoothstep(.993,.999,t+.526*age+.041*grit+.137*base);
    float edge=smoothstep(.57,.937,width);
    float thin=sat(.253+.54*age+.238*edge);
    // The reverse receives scattered light through the skin. Thin tips
    // transmit a little amber even on an otherwise green blade.
    lux+=mix(vec3(.033,.037,.022),vec3(.036,.035,.021),thin)*mix(1.,.017,loss);
    col*=.834+.473*grit+.273*coarse+.441*base+.141*rib;
    col=mix(col,col*vec3(1.314,1.106,.716)+vec3(.025,.017,.008),thin*.821);
    col=mix(col,vec3(.142,.071,.034)*(.78+base+.4*grit),dead*.88);
    col+=vec3(.016,.015,.007)*vein;
    gloss=.012*(1.-.781*age);
  } else if(m==52) {
    vec2 pattern=st*vec2(12.,14.);
    float fibre=number(st*vec2(7.39,.59)).g-.5;
    vec2 cuts=vec2(pattern.y+pattern.x*.5,pattern.y-pattern.x*.5)+grit*.218+fibre*.417+base*.79;
    float scale=seams(cuts,vec2(1.),.027);
    float old=hash(floor(cuts));
    float dry=smoothstep(.038,.323,grit+.479*fibre+.72*base);
    col*=max(.16,.834+.47*base+.303*old-.293*scale+1.47*fibre-.256*dry);
    col+=vec3(.034,.024,.013)*dry;
  } else if(m==54){
    // Rain marks on the brushed panels run down from the expansion joints.
    vec2 sheen=number(u*vec2(.629,.043)+base*.049).rg-.5;
    float drag=smoothstep(.18,.341,.93*sheen.r+.55*sheen.g+.627*base+.348*coarse);
    float chip=smoothstep(.129,.303,grit+.57*base+.141*sheen.y);
    float edge=smoothstep(.338,.74,.722*grit+.86*coarse+.637*base);
    float brush=texture2D(tSteel,u*vec2(1.437,.137)).g-.5;
    col*=.947+.52*brush+.38*base+.29*coarse+.44*grit;
    col*=mix(vec3(1.),vec3(.64,.486,.343),.47*drag+.534*edge);
    col*=1.-dirt*(.233+.34*chip);
    gloss=.041*(1.-.63*drag-.194*chip);
    n=normalize(n+vec3(.0,.037*brush,.005*base));
`
