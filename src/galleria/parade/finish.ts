// Fragment finish of the rolling exhibit. Worn paint, ink, glass and
// crepe are attached to the material coordinates of each separate part.
export const figureFinish = /* glsl */ `
    vec2 paperUV=vec2(original.x+.57*original.z,original.y-.28*original.z);
    vec3 pores=number(paperUV*1.483);
    vec3 soil=number(paperUV*vec2(.53,.148)+.172);
    float rank=sat(.393-soil.r+.54*soil.b+.492*pores.b);
    float oxidation=smoothstep(.34,.778,rank);
    float shaft=1.-smoothstep(-23.8,-21.9,p.x);
    float under=.227+.773*smoothstep(.015,.539,distanceAbove);
    float self=shade(P+n*.016+solar*.014,.0031);
    vec3 room=vec3(incident.r,mix(incident.r,incident.g,.554),incident.g);
    lux=mix(room*1.49,standby*incident.b*.213,loss)*under;
    lux*=.683+.317*self;
    lux*=.875+.125*vault(P+solar*.032);
    lux+=vec3(.036,.024,.012)*shaft*under*(.31+.69*sat(-n.x));
    float brightness=dot(lux,vec3(.31,.59,.1));
    if(m==33||m==38||m==47||m==48){
      float creases=abs(sin(paperUV.y*14.1+paperUV.x*29.+.49*pores.x+soil.x*5.6));
      float chip=aa(creases,.029)*smoothstep(.443,.602,soil.x);
      float holes=smoothstep(.742,.833,.64*pores.b+.429*soil.g);
      col*=.874+pores.y*.301-.203*oxidation-.295*chip;
      col=mix(col,vec3(.264,.149,.071),holes*.655);
      if(m==33&&abs(st.x)<.501) {
        vec2 face=vec2(abs(st.x),st.y);
        float a=(face.x-.216)/.167;
        float h=face.y-.125+.337*(face.x-.216);
        float eye=length(vec2(a,h/.094));
        float hollow=1.-smoothstep(.617,1.52,eye);
        col*=mix(vec3(1.),vec3(.423,.284,.241),hollow);
        float brow=h-.159+.081*sq(a);
        col*=1.-.36*exp(-sq(brow/.029)-sq(a/1.12));
        float lash=exp(-sq((h+.152-.076*sq(a))/.006)-sq(a));
        col*=1.-.285*lash;
        // Watered red and cream bands on the planes below the eyes.
        float cheek=exp(-sq((face.x-.264)/.14)-sq((face.y+.066)/.083));
        col*=mix(vec3(1.),vec3(1.21,.87,.82),cheek);
        col*=1.+.49*exp(-sq((h+.14-.043*sq(a))/.039)-sq(a));
        col*=1.-.257*exp(-sq((h+.196-.058*sq(a))/.014)-sq(a));
        vec2 arch=vec2(face.x-.221,h-.161+.049*sq(a));
        col*=1.-.147*exp(-sq(arch.x/.18)-sq(arch.y/.036));
        float fold=face.x-.163+.347*(face.y+.207);
        col*=1.-.38*exp(-sq(fold/.009)-sq((face.y+.195)/.079));
        vec2 split=vec2(face.x+.039*sin(face.y*6.1),face.y+.018*sin(face.x*10.));
        split+=.0046*(pores.xy-.5);
        float strip=seams(split,vec2(.108,.147),.00165);
        col*=1.-strip*(.054+.191*oxidation);
        vec2 scrape=st-vec2(-.318,-.114);
        scrape.x+=scrape.y*.191;
        float patchiness=length(scrape/vec2(.026,.057))-.15*pores.g-.12*soil.x;
        patchiness+=1.319*(pores.g-.5)+.927*(pores.r-.5);
        float pulp=smoothstep(.441,.519,.54-patchiness+.19*pores.b);
        col=mix(col,vec3(.244,.142,.073)*(.57+pores.x),pulp*.74);
        col*=1.-.376*aa(abs(patchiness-.18),.024);
      } else if(m==47){
        float h=abs(st.y);
        float top=step(.0,st.y);
        float edge=aa(h,.061);
        float paint=exp(-sq((h-.736)/.132));
        float ray=aa(abs(fract(st.x*13.6+.152*h)-.5),.096);
        col*=1.-.706*paint-.39*ray*top;
        col*=1.+.703*exp(-sq((h-.395)/.151));
        float cream=exp(-sq((h-.311)/.165))*(1.-.71*ray);
        col=mix(col,vec3(.923,.727,.547),.54*cream*top);
        col*=mix(vec3(1.091,.876,.766),vec3(.894,.793,.866),top);
        col=mix(col,vec3(.019,.008,.01),edge*.943);
        col*=1.-.51*pow(2.*abs(st.x-.5),3.);
      }
      n=normalize(n+.075*(pores-.48));
      lux*=m==38?1.14:1.25;
      gloss=m==48?.024:.007;
      float paintLight=pow(sat(dot(n,normalize(v+vec3(-.06,.99,.19)))),17.);
      varnish=vec3(.021,.017,.014)*paintLight*powered*(.725+.5*pores.b);
      if(m==48){
        lux*=1.63;
        float line=pow(sat(dot(n,normalize(v+vec3(.05,1.13,.18)))),9.);
        varnish+=line*vec3(.087,.044,.036)*smoothstep(.002,.061,brightness);
      }
    } else if(m==39){
      // The dark iris is painted under a convex cap. The highlight is
      // reflected light from the room and the DV lamp, never a fixed dot.
      vec2 rad=st*vec2(.943,1.036);
      float a=length(rad)/.096;
      float iris=1.-smoothstep(.953,1.048,a);
      float brush=.119*sin(43.*atan(st.x,st.y))+.146*pores.b;
      vec3 umber=vec3(.075,.042,.025)*(.879+brush);
      umber*=.082+.918*smoothstep(.634,.813,a);
      umber*=1.-.872*smoothstep(.812,.947,a);
      float glare=(1.-smoothstep(-.01,.096,st.y));
      col=mix(vec3(.521,.471,.415)*(.209+.637*glare),umber,iris);
      col*=.44+.56*smoothstep(.01,.07,abs(st.y-.068));
      lux*=1.194;
      vec3 ahead=vec3(sin(tide.z),0.,cos(tide.z));
      vec3 horizontal=vec3(ahead.z,0.,-ahead.x);
      vec3 cornea=normalize(ahead+horizontal*(rad.x*10.52+sign(original.x)*.135)+vec3(0.,rad.y*10.52-.157,0.));
      vec3 w=reflect(-v,normalize(cornea+.047*(pores-.5)));
      vec3 roomImage=reflection(p,w,1.04);
      float lobe=pow(sat(dot(cornea,v)),619.);
      float key=pow(sat(dot(w,solar)),159.);
      vec3 lamp=bulb(n);
      // A short bank of catchlights from the high concourse. Avoid
      // reflecting a complete, razor-sharp horizon across the sockets.
      vec3 upper=normalize(vec3(.436,.744,.501));
      float glint=pow(sat(dot(w,upper)),177.)+.128*pow(sat(dot(w,normalize(upper+vec3(-.276,0.,-.08)))),284.);
      float litRoom=smoothstep(.002,.112,brightness);
      varnish=min(roomImage,vec3(1.03))*(.054+.082*rim)*mix(1.,.014,loss);
      varnish+=vec3(1.,.951,.853)*(key*.354+glint*.567)*litRoom*mix(1.,.013,loss);
      varnish+=lamp*lobe*.811;
      vec3 sky=normalize(vec3(.161,.96,-.457));
      float upperCourt=pow(sat(dot(w,sky)),111.);
      varnish+=vec3(.95,.964,1.)*.147*upperCourt*litRoom*powered;
      varnish*=iris;
      gloss=0.;
    } else if(m==37){
      col*=.618+.458*pores.y+.15*soil.r;
      gloss=.002;
    } else if(m==44){
      float pleat=cos(24.*st.x+2.7*pores.x+3.*sin(st.y*7.));
      col*=.724+.311*pores.y+.153*pleat+.14*soil.x;
      col*=.7+.3*pow(max(.01,sin(3.14159*st.x)),.41);
      float fold=smoothstep(.298,.711,pores.b+.119*pleat+.136*soil.x);
      n=normalize(n+.132*(pores-.5));
      // Individual strips pick up long soft streaks. The highlights
      // subside with distance as a single pixel covers several strips.
      vec3 refl=reflection(p,reflect(-v,n),2.09);
      float foil=mix(.041,.009,smoothstep(4.,13.,dist));
      varnish=min(vec3(.613),refl)*foil*(.38+.796*fold)*mix(1.,.018,loss);
      varnish+=bulb(n)*fold*pow(sat(dot(n,v)),23.)*.031;
      varnish+=vec3(.036,.039,.042)*(.098+.902*fold)*pow(sat(dot(n,normalize(v+vec3(.25,1.,.11)))),32.)*smoothstep(.001,.049,brightness)*powered;
      gloss=.004;
    } else if(m==45){
      float dye=soil.y+.47*pores.b+.18*pores.r;
      vec3 faded=vec3(dot(col,vec3(.28,.61,.11)));
      col=mix(col,faded,.071+.256*smoothstep(.735,1.062,dye));
      col*=.788+.591*pores.y-.202*oxidation;
      if(st.y<0.){
        vec3 twig=number(paperUV*4.379);
        float bud=smoothstep(.594,.848,twig.x+.167*pores.y);
        col=mix(col*.36,vec3(.259,.188,.069),.72*bud);
        col*=.446+.478*twig.b+.716*twig.g;
      }else{
        float seam=cos(st.x*6.283185+.92*pores.b+st.y*1.678);
        float drop=1.-smoothstep(.023,.345,st.y+.095*seam);
        float crease=step(.45,st.y)*smoothstep(.671,.946,seam);
        float stroke=smoothstep(.832,.943,cos(st.x*31.416+.52*st.y+pores.b));
        col*=.976-.367*crease-.235*drop+.13*stroke;
        col=mix(col,vec3(.236,.104,.017)*(.61+pores.b),drop*.69);
      }
      lux*=1.361;
      lux+=vec3(.032,.036,.03)*(.63+.67*pores.b)*mix(1.,.023,loss);
      gloss=.004;
    } else if(m==49){
      // A hexagonal scaffold under sparse dried blossoms. Filter it
      // towards a mossy base before individual wires turn subpixel.
      vec2 cell=st;
      cell.x+=.071*pores.x;
      vec2 spacing=vec2(1.,1.73205);
      vec2 a=mod(cell,spacing)-.5*spacing;
      vec2 b=mod(cell+.5*spacing,spacing)-.5*spacing;
      vec2 nearest=abs(dot(a,a)<dot(b,b)?a:b);
      float d=.5-max(nearest.x,dot(nearest,vec2(.5,.8660254)));
      float span=length(fwidth(st));
      float near=1.-smoothstep(.165,.94,span);
      float wire=aa(abs(d),.038)*near;
      if(d>.051&&near>.82)discard;
      col=mix(vec3(.069,.092,.028),col,wire);
      lux+=vec3(.035,.039,.032)*mix(1.,.012,loss);
      gloss=.008*wire;
    } else if(m==46){
      vec3 ticket=printAt(badgeCard.xy+st*badgeCard.zw).rgb;
      col*=ticket*ticket*(1.161+pores.r*.146);
    } else if(m==27||m==8){
      float folds=cos(41.*atan(original.x,original.z)+.96*original.y+soil.x);
      float nap=sin(paperUV.y*559.+pores.x*8.);
      col*=.711+.292*pores.y+.115*folds+.185*soil.x-.228*oxidation;
      col*=.859+.141*smoothstep(.193,1.41,distanceAbove+.51*soil.x);
      col*=1.+.076*nap*(1.-smoothstep(.003,.014,fwidth(paperUV.y)));
      float drag=1.-smoothstep(.075,.355,distanceAbove+.079*(soil.x-.5));
      col+=vec3(.0064,.0041,.0024)*drag*(.5+pores.y);
      // The worn nap has a broad grazing sheen. Leave rib shadows
      // in the folds even where the skylight is directly behind them.
      float shoulder=pow(1.-sat(dot(v,n)),1.94);
      float brush=.46+.52*soil.b+.414*pores.r;
      float bound=aa(abs(st.y+.991),.016)*step(st.y,-.5);
      float ribbing=smoothstep(.524,.749,.536*soil.y+.614*pores.r);
      vec2 slub=texture2D(tPile,paperUV*2.341).rg;
      col*=2.034*(.676+.386*slub.y+.25*slub.x+.162*ribbing);
      col+=vec3(.004)*bound;
      col+=vec3(.0053,.005,.0057)*brush;
      col+=vec3(.009,.009,.012)*rim;
      float above=sat(n.y+.36)*brush;
      float radiance=smoothstep(.0008,.068,brightness);
      varnish=vec3(.0094,.0095,.0102)*(.192+.904*shoulder+above*.328)*radiance;
      gloss=.0012;
    } else {
      col*=.643+pores.r*.5-.331*oxidation;
      if(m==20 || m==6){
        float powder=1.-smoothstep(.124,.327,distanceAbove);
        col+=vec3(.018,.013,.009)*powder*pores.x;
        lux*=1.+.69*powder;
      }
      if(m==3||m==6)col=mix(col,vec3(.054,.078,.061),oxidation*.64);
      gloss*=.46;
    }
`
