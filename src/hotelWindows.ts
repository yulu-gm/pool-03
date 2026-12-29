import { furnishings } from './suite.ts'
import { guestLuggage } from './guestLuggage.ts'

// Single schedule for the opening geometry, the radiosity emitters and
// the opposing windows visible in each reflection. The two rooms used by
// the witness stay backlit at both elevations.
function series(key: number) {
  return () => {
    key = (Math.imul(key, 1664525) + 1013904223) >>> 0
    return key / 4294967296
  }
}
const draw = series(10227)
export const rooms = Array.from({ length: 8 }, (_, row) =>
  Array.from({ length: 16 }, (_, slot) => {
    const side = slot >> 2
    if (!row && !(side % 2)) return 0
    const lit = draw() < 0.292 || (slot === 9 && (row === 2 || row === 3))
    const cool = draw() > 0.59
    if (row === 2 && (slot === 0 || slot === 3)) return 0
    return lit ? (cool ? 2 : 1) : 0
  })
)
// The top-hung lights and the draft behind them use one opening
// schedule. The shallow service panels have no hinged light.
export const casements = rooms.map((floor, row) =>
  floor.map((_, slot) => {
    const side = slot >> 2,
      bay = slot & 3
    const roll = series(1039534 + side * 9041 + row * 3829 + bay * 1297)
    const hue = roll()
    const shallow = side === 0 && (row === 2 || row === 3)
    const open = !shallow && (row === 0 ? slot === 5 : roll() < 0.149)
    return { hue, angle: open ? 0.307 + roll() * 0.327 : 0 }
  })
)
const vents = casements
  .map((row) => row.reduce((mask, leaf, i) => (leaf.angle ? mask | (1 << i) : mask), 0))
  .join(',')
const bits = (mask: number) =>
  rooms.map((floor) => floor.reduce<number>((v, room, j) => v | ((room & mask ? 1 : 0) << j), 0)).join(',')

export const hotelWindows = /* glsl */ `
uniform float air;
bool court(vec3 p) {
  return p.x>10.14&&p.x<20.76&&p.z>29.922&&p.z<40.718&&p.y<26.68;
}
vec3 windowAt(vec3 p, out float draft) {
  bool across=abs(p.x-15.45)<abs(p.z-35.32)*.9833;
  float along=across?(p.x-10.16)/2.645:(p.z-29.94)/2.69;
  int row=int(clamp(floor(p.y/3.21),0.,7.));
  int side=across?(p.z<35.32?0:2):(p.x<15.45?1:3);
  int slot=4*side+int(clamp(floor(along),0.,3.));
  const int illuminated[8]=int[8](${bits(3)});
  const int cold[8]=int[8](${bits(2)});
  const int vent[8]=int[8](${vents});
  // A few occupied circuits also feed the room diffusers.
  bool fan=(row==3&&slot==6)||(row==2&&slot==4)||(row==1&&slot==15);
  draft=(vent[row]&(1<<slot))!=0?.51+.58*air:fan?.87*air:0.;
  float hue=(cold[row]&(1<<slot))!=0?2.:1.;
  bool lit=(illuminated[row]&(1<<slot))!=0;
  return vec3((fract(along)-.5)*(across?2.645:2.69),p.y-3.21*float(row)-1.684,lit?hue:0.);
}
vec3 windowAt(vec3 p){
  float draft;
  return windowAt(p,draft);
}
// Reflect the view vector back across the well. Use the real bay and
// transom positions so glints travel across the glass with the viewer.
vec3 facingRooms(vec3 p,vec3 v,vec3 n,vec2 pane,vec2 film,float dirt){
  // Slight crown in each separately glazed light. A moving reflection
  // bends across the rebate while the grime stays fixed to the glass.
  float pivot=p.y<16.05?(pane.y>.422?.59:-.165):.0;
  vec2 centre=vec2(sign(pane.x)*.409,pivot);
  vec2 offset=(pane-centre)*vec2(.0048,.0027)+(film-.5)*vec2(.0051,.0021);
  vec3 tilt=abs(n.z)>.5?vec3(offset,.0):vec3(.0,offset.yx);
  vec3 ray=reflect(-v,normalize(n+tilt));
  // p has been returned to the facade for bay lookup. March from the
  // actual sunken glass back to that plane before sampling the well.
  // Classify the entire bay by its centre, including the top light.
  float storey=p.y-pane.y;
  bool flush=n.z>.93&&storey>7.&&storey<12.;
  if(!flush)p+=.174*(ray/max(.062,dot(ray,n))-n);
  if(elevationReady>.5)return elevation(p,ray,true,.346+film.g*.456+.67*dirt);
  vec3 limit=mix(vec3(10.16,0.,29.94),vec3(20.74,26.67,40.70),step(vec3(.0),ray));
  vec3 run=abs(limit-p)/max(vec3(.0001),abs(ray));
  vec3 hit=p+ray*min(run.x,min(run.y,run.z));
  vec3 bay=windowAt(hit);
  vec2 sep=abs(bay.xy);
  vec2 aa=clamp(fwidth(hit.xy+hit.zz)*.8,.05,.53);
  vec2 patchGlass=1.-smoothstep(vec2(.81,.79)-aa,vec2(.81,.79)+aa,sep);
  float grid=patchGlass.x*patchGlass.y*(.48+.52*smoothstep(.0,.105,sep.x));
  vec3 inside=bay.z>1.5?vec3(.52,.73,.91):bay.z>.5?vec3(.91,.63,.31):vec3(.019,.027,.036);
  vec3 wall=vec3(.116,.154,.189)*(.41+.92*smoothstep(.0,22.,hit.y));
  vec3 image=mix(wall,inside,grid);
  if(hit.y>26.65){
    vec2 bars=abs(fract((hit.xz-vec2(15.45,35.32))/vec2(1.213,1.211)+.5)-.5);
    image=vec3(.51,.783,1.08)*(.44+.56*smoothstep(.0,.127,min(bars.x,bars.y)));
  }
  return image*(.75+.36*film.x);
}
// Only shade the first visible surface of the guest room. This uses a
// planar intersection test on a short list of inward faces, with exactly
// the same geometry and irradiance coordinates as the offline light pass.
${furnishings}
vec3 hotelLux(vec2 pixel);
float furnishing(vec2 st,vec2 halfSize,float blur){
  vec2 d=halfSize-abs(st);
  return smoothstep(-blur,blur,min(d.x,d.y));
}
${guestLuggage}
vec3 roomLight(vec2 pane,vec2 dir,float id,float warm,float blur,bool lit,bool luggage){
  float handed=step(.48,fract(id*12.863))*2.-1.;
  pane.x*=handed;
  dir.x*=handed;
  vec3 eye=vec3(pane,0.),ray=vec3(dir,1.);
  float depth=6.;
  int j=0;
  vec2 st=vec2(.5);
  for(int i=0;i<nRoomFaces;i++){
    vec3 origin=roomOrigin[i].xyz;
    int axis=int(roomOrigin[i].w);
    float vz=ray[axis];
    if(vz*roomExtent[i].w>=-.00001)continue;
    float t=(origin[axis]-eye[axis])/vz;
    if(t<.00001||t>=depth)continue;
    vec3 local=eye+ray*t-origin;
    vec2 q=(axis==0?local.zy:axis==1?local.xz:local.xy)/roomLimits[i].xy;
    if(min(q.x,q.y)<.0||max(q.x,q.y)>1.)continue;
    if(roomExtent[i].z==6.){
      // A pinned pillow seam leaves soft shoulders rather than a box.
      vec2 face=abs(q-.5)*2.;
      vec2 crease=face*face;
      if(dot(crease,crease)>1.)continue;
    }
    depth=t;st=q;j=i;
  }
  vec3 hit=eye+ray*depth;
  int kind=int(roomExtent[j].z);
  vec2 size=roomLimits[j].xy;
  vec2 metric=st*size;
  vec2 margin=min(st,1.-st)*size;
  float rim=min(margin.x,margin.y);
  vec3 tint=roomTint[j].rgb;
  float detail=1.-smoothstep(.009,.047,blur);
  float falloff=1.-smoothstep(.0,.024,rim);
  if(kind==1){
    float y=hit.y;
    float stripe=metric.x*83.97;
    tint*=1.+.089*cos(stripe)*detail;
    tint*=1.-.63*smoothstep(1.013,1.038,y)+.911*smoothstep(1.044,1.083,y);
    tint*=.29+.71*smoothstep(-1.55,-1.52,y);
    tint*=.72+.28*smoothstep(.0,.119,abs(y+.744))-.49*(1.-smoothstep(.003,.016,abs(y+.744)));
  }else if(kind==2){
    tint*=.76+.26*textureLod(tField,metric*.84,1.).r+.12*cos(33.*metric.x)*cos(33.*metric.y)*detail;
  }else if(kind==4){
    float grain=textureLod(tField,st*vec2(2.17,1.29)+id,1.37).r;
    float variant=fract(3.2*id+.628*step(.9,hit.x));
    float shore=.247+.114*grain+.061*sin(8.*st.x-variant*4.);
    float peaks=shore+.064+.139*cos(10.*st.x-6.*variant)+.053*sin(st.x*22.)+.112*grain+.19*variant;
    vec3 view=mix(vec3(.17,.215,.181),vec3(.461,.489,.458),st.y);
    view=mix(vec3(.082,.128,.123),view,smoothstep(peaks-blur,peaks+blur,st.y));
    view=mix(vec3(.068,.059,.032),view,smoothstep(shore-blur,shore+blur,st.y));
    view=mix(vec3(.213,.214,.163)*(.586+.96*grain),view,smoothstep(.251,.28,st.y));
    tint=mix(vec3(.099,.048,.027),vec3(.635,.531,.368),smoothstep(.024,.042,rim));
    view*=mix(vec3(1.22,.912,.72),vec3(.786,.965,1.07),variant);
    tint=mix(tint,view,smoothstep(.089,.101,rim));
  }else if(kind==5||kind==6){
    vec2 pillow=sin(3.14159*st);
    float puff=max(.0,pillow.x*pillow.y);
    float creases=textureLod(tField,vec2(3.15,.74)*metric+id,1.296).g;
    tint*=.749+.427*sqrt(puff)+.403*(creases-.5);
    if(kind==6){
      float seam=1.-smoothstep(.001,.006+blur,abs(rim-.021));
      tint*=(1.029+.172*sin((st.y-.21)*4.33))*(.75+.393*sqrt(puff)-.268*seam);
    }else{
      float shift=.015*cos(5.47*hit.x+id)+.011*(creases-.5);
      float runner=smoothstep(2.026,2.053,hit.z+shift)-smoothstep(2.421,2.448,hit.z+shift);
      float welt=1.-smoothstep(.004,.011+blur,abs(abs(hit.z+shift-2.235)-.161));
      vec3 cloth=mix(vec3(.362,.129,.069),vec3(.148,.226,.183),step(.57,id));
      tint*=mix(vec3(.956+.053*detail*sin(metric.x*96.)),cloth+.23*welt,runner);
      if(roomOrigin[j].w!=1.)tint*=.81+.229*creases+.112*detail*sin(61.*metric.x+3.5*creases);
    }
    tint*=1.-.263*falloff;
  }else if(kind>0){
    float grain=textureLod(tField,metric*vec2(.294,4.67),1.127).g;
    tint*=(.769+.49*grain)*(1.+.193*falloff);
    if(kind==8&&roomOrigin[j].w==2.){
      vec2 drawer=vec2(st.x-.5,fract(st.y*3.)-.5)*size*vec2(1.,.333);
      float lip=min(.302-abs(drawer.x),.083-abs(drawer.y));
      tint*=.131+.869*smoothstep(-.015,.0,lip)+.471*(1.-smoothstep(.003,.012,abs(lip)));
      tint+=vec3(.631,.349,.079)*(1.-smoothstep(.01,.022,length(drawer)));
    }else if(kind==9){
      tint*=1.-.345*(1.-smoothstep(.002,.014,abs(metric.x-.493)));
      tint*=.874+.089*detail*sin(metric.y*152.);
    }else if(kind==3&&hit.y>-.986){
      tint*=.69+.49*smoothstep(.0,.071,rim)-.629*(1.-smoothstep(.002,.012,abs(rim-.071)));
    }
  }
  // The baked suite includes the bedside lamp. For an unpowered room
  // reuse only its geometry and albedos. Borrow soft light from the
  // courtyard aperture with a little diffuse bounce at the back wall.
  vec3 interior;
  if(lit)interior=hotelLux(roomLimits[j].zw+roomExtent[j].xy*st)*tint*vec3(1.,1.093,1.19);
  else{
    float d2=dot(hit,hit);
    float facing=max(.0,-roomExtent[j].w*hit[int(roomOrigin[j].w)])*inversesqrt(.23+d2);
    vec3 daylight=vec3(.147,.169,.202)*(.272+facing)*(.067+1.09/(.86+.36*d2));
    // Broad occlusion under the bed, at wall junctions, and where the
    // headboard and framed prints mask the courtyard aperture.
    float ambient=.72+.28*smoothstep(.0,.176,rim);
    if(kind==1){
      vec2 around=max(abs(hit.xy-vec2(-.372,.2385))-vec2(.575,.364),vec2(.0));
      float panel=length(max(abs(hit.xy-vec2(-.382,-.922))-vec2(.861,.548),vec2(.0)));
      ambient*=.64+.36*smoothstep(-1.58,.66,hit.y);
      ambient*=1.-.52*exp(-17.*min(panel,length(around)))*smoothstep(3.977,4.112,hit.z);
    }else if(kind==2){
      float bed=length(max(abs(hit.xz-vec2(-.388,3.017))-vec2(.863,1.),vec2(.0)));
      ambient*=.26+.74*smoothstep(.0,.421,bed);
    }else if(kind==5&&roomOrigin[j].w==1.)ambient*=1.-.47*smoothstep(3.32,3.602,hit.z);
    interior=daylight*tint*ambient;
  }
  vec3 bulb=vec3(.856,-.458,3.744);
  if(depth>bulb.z){
    vec2 q=pane+bulb.z*dir-bulb.xy;
    float rad=max(.092,.161-.268*q.y);
    float shade=furnishing(q,vec2(rad,.139),blur);
    float stem=furnishing(q+vec2(0.,.173),vec2(.014,.338),blur);
    float trim=1.-smoothstep(.002,.009+blur,abs(abs(q.y)-.128));
    float fold=cos(121.*q.x/rad*.16);
    float weave=(.85+.129*fold*detail)*(1.-.45*trim)*(.61+.39*warm);
    float glow=1.28-.78*abs(q.x/rad)-.36*abs(q.y/.139);
    vec3 linen=lit?vec3(.773,.636,.479)*max(.22,glow):vec3(.031,.028,.021);
    interior=mix(interior,vec3(.074,.047,.016)*(lit?1.:.21),stem);
    interior=mix(interior,linen*weave,shade);
  }
  if(luggage)interior=overnightCase(interior,eye,ray,depth,blur,lit);
  return max(vec3(.0),interior)*(.923+.736*id);
}
// The reeded tape pulls folds towards the pelmet. Light through a pair
// of folds is attenuated where there is twice as much cloth on the ray.
vec2 cotton(vec2 q,float id,float stretch){
  float s=9.+id*5.;
  q.x+=.028*sin(q.y*2.62+s)*(.4+.5*sin(q.x*8.+s));
  float gather=.31*sin(q.x*12.+s)+.146*sin(q.x*27.+q.y)+.036*sin(q.x*65.+s);
  float phase=stretch*q.x*(.989+.021*q.y)+gather+s;
  float aa=1.-smoothstep(.235,.76,fwidth(phase));
  float wave=6.283185*phase;
  float slope=.5+.5*cos(wave+.51*sin(.63*wave)+.163*sin(wave*2.));
  float folds=.441+.53*pow(max(.0001,slope),.64)+.134*sin(wave-.77);
  float pleat=1.-smoothstep(.0,.186,abs(fract(phase)-.5));
  float fibres=.5+.5*cos(1402.*q.x+3.91*slope);
  float threads=1.-smoothstep(.0012,.0039,fwidth(q.x));
  float light=mix(.704,folds-.116*pleat,aa)*(.89+.11*sin(10.6*q.x+s)+.059*cos(19.17*q.x-s));
  return vec2(light*(1.-.143*threads*fibres),q.x);
}
vec3 reveal(vec3 p,vec3 n){
  bool shallow=p.z>29.96&&p.z<30.01&&n.z>.93;
  return shallow?p:p+n*.174;
}
// Scratches and deposits stay on the pane. The diffusing fabric hangs
// several centimetres behind it. No extra pass, feedback or cubemap.
vec3 sash(vec3 p,vec3 v,vec3 n,vec3 lamp){
  vec2 xy=vec2(abs(n.z)>.5?p.x:p.z,p.y);
  float draft;
  vec2 pane=windowAt(p,draft).xy;
  float id=hash21(floor(vec2(xy.x-pane.x,p.y-pane.y)) + n.xz*7.34);
  vec2 dust=texture2D(tField,xy*vec2(.98,.076)).rg;
  vec2 speck=texture2D(tField,xy*3.05).rg;
  float eye=sat(dot(v,n));
  vec2 slope=-vec2(abs(n.z)>.5?v.x:v.z,v.y)/max(.084,eye);
  float type=fract(id*11.743);
  bool witness=abs(p.z-40.659)<.01&&abs(p.x-14.1275)<.86&&abs(p.y-9.709)<2.5;
  bool southRoom=p.x>20.68&&p.y<3.21&&p.z>37.9;
  bool westRoom=p.x<10.25&&p.y<3.21&&p.z>38.;
  bool ventRoom=p.x<10.25&&p.y<3.21&&p.z>32.6&&p.z<35.32;
  bool study=p.z>40.62&&p.y<6.42&&p.x>18.095;
  bool hasBlind=(type<.341&&!westRoom)||southRoom||ventRoom;
  vec2 room=pane+.186*slope;
  vec2 sheer=pane+.085*slope;
  if(draft>.0001&&(!hasBlind||ventRoom)&&!witness){
    // Pin the rod and the jambs. The lighter sheer sags into the room
    // first. The lined curtain responds later, with a shorter throw.
    float free=smoothstep(.0,1.57,.77-pane.y)*(1.-smoothstep(.49,.806,abs(pane.x)));
    float phase=time*(1.53+.476*id)+45.2*id+.87*pane.x+.66*pane.y;
    float breath=.68+.32*sin(.738*time+13.42*id);
    float pulse=free*draft*breath;
    float foldWave=sin(phase*1.87+3.28*pane.x);
    float billow=sin(phase)+.18*foldWave;
    sheer+=pulse*(vec2(.021*billow,.0026*foldWave)+slope*(.009*billow));
    room+=pulse*(vec2(.0083*sin(phase-.58),.0011*foldWave)+slope*(.003*billow));
  }
  vec2 fold=cotton(room,id,4.68+1.73*id);
  vec2 voile=cotton(sheer,id+.327,8.18+1.91*id);
  vec2 rim=vec2(.826,.798)-abs(pane);
  float border=.214+.786*smoothstep(-.01,.116,min(rim.x,rim.y));
  float edge=smoothstep(.58,.818,abs(pane.x))+smoothstep(.43,.794,-pane.y);
  float facing=max(.0,1.-eye);
  float dirt=smoothstep(.51,.848,.49*dust.r+.28*speck.g+.164*edge);
  float diffusion=border*(1.-.49*dirt)*(.852+.22*speck.g);
  bool light=lamp.g>.01;
  // A housekeeping tie draws one side in more than the other. The
  // heavier lining and the sheer behind it never share an opening edge.
  bool drawn=southRoom||westRoom||study||ventRoom;
  float gap=drawn?(ventRoom?.49:.648):.028+.636*fract(id*35.719);
  float pull=1.-smoothstep(.0,.965,abs(room.y+.327));
  float offset=westRoom?.119:ventRoom?-.141:id*.38-.19;
  float panel=abs(fold.y+offset-.043*pull)-(gap+.082*pull);
  float netEdge=abs(voile.y+offset*.54+.072*pull)-(gap*(.68+.196*id)+.045*pull);
  float aa=.003+clamp(fwidth(panel)*.69,.0,.074);
  float curtain=smoothstep(-aa,aa,panel);
  float hem=1.-smoothstep(.012,.03+aa,abs(panel-.021));
  // Stained slats, two cotton tapes, a weighted bottom bar and the
  // off-square gap left by the lift cord on one side.
  vec2 chain=pane+.053*slope;
  float hang=.053+1.592*fract(id*3.291);
  float height=.821-chain.y+chain.x*(id-.57)*.032;
  if(southRoom)hang=.296;
  if(ventRoom)hang=.642;
  float blade=abs(fract(height/.042+.5)-.5);
  float footprint=clamp(fwidth(height)/.042,.028,1.);
  float tilt=clamp(.18+.162*clamp(slope.y,-.7,1.)+.068*id,.062,.412);
  float slats=mix(1.-smoothstep(tilt-.48*footprint,tilt+.48*footprint,blade),2.*tilt,footprint);
  float tape=1.-smoothstep(.007,.013+aa,abs(abs(chain.x)-.562));
  float bottom=1.-smoothstep(.007,.016+aa,abs(height-hang));
  float cord=1.-smoothstep(.001,.004+aa,abs(chain.x-.691+.007*height));
  float stop=furnishing(vec2(chain.x-.683,height-1.138),vec2(.009,.019),aa);
  cord=(cord*(1.-smoothstep(1.119,1.147,height))+.83*stop)*min(1.,.008/aa);
  float strip=(1.-smoothstep(hang,hang+.006+aa,height))*(.057+.659*slats+.43*tape+.679*bottom);
  float blind=hasBlind?1.-min(.92,strip+.492*cord):1.;
  float head=smoothstep(.0,.23,min(rim.x,rim.y));
  float leaf=.44+.43*fold.x;
  float reach=1.-.421*smoothstep(-.66,.94,-room.y);
  float blur=.003+min(.052,.379*length(fwidth(pane+3.744*slope)));
  vec3 interior=vec3(.0051,.0076,.008);
  float net=smoothstep(-aa,aa,netEdge);
  if((light||drawn)&&curtain<.999&&!witness){
    interior=roomLight(pane,slope,id,step(lamp.b,lamp.r),blur,light,southRoom||westRoom);
  }
  vec3 through;
  if(light){
    vec3 tone=mix(lamp,vec3(1.06,1.,.87),.331);
    float dimmer=.097+.154*id+.078*smoothstep(-.76,.47,pane.y);
    vec3 lining=vec3(.878,.77,.611)*dimmer*fold.x*reach*(1.-.38*hem);
    float voileMask=drawn?.068+.379*net:mix(.113,.916,smoothstep(.209,.713,type));
    vec3 drape=mix(interior,lining,curtain);
    vec3 silk=(.135+.301*id)*leaf*voile.x*reach*vec3(1.,.972,.919);
    vec3 layers=mix(drape,silk,voileMask*(.737+.237*voile.x));
    if(witness)layers=(.112+.19*head+.11*fold.x)*(.68+.44*voile.x)*vec3(1.,.977,.911);
    through=tone*diffusion*(witness?layers:blind*layers);
  }else{
    vec3 fabric=mix(vec3(.046,.055,.047),vec3(.129,.118,.109),smoothstep(.1,.86,id));
    vec3 back=mix(interior,fabric*fold.x*mix(.31,.817,id)*(1.-.25*hem),curtain);
    float screen=drawn?.047+.423*net:.046+.229*type;
    through=mix(back,vec3(.11,.105,.093)*voile.x,screen)*diffusion*blind;
  }
  float reflection=.067+.047*id+.607*pow(facing,4.16);
  vec3 glass=facingRooms(p,v,n,pane,dust,dirt)*reflection*(1.-.54*dirt);
  vec3 tint=mix(vec3(.747,.918,.869),vec3(.948,.993,.975),eye);
  return tint*(through*(1.-.44*facing)+glass)+vec3(.047,.057,.054)*dirt*border;
}
`
