// Single schedule for the opening geometry, the radiosity emitters and
// the opposing windows visible in each reflection. The two rooms used by
// the witness stay backlit at both elevations.
let key = 10227
const draw = () => {
  key = (Math.imul(key, 1664525) + 1013904223) >>> 0
  return key / 4294967296
}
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
const bits = (mask: number) =>
  rooms.map((floor) => floor.reduce<number>((v, room, j) => v | ((room & mask ? 1 : 0) << j), 0)).join(',')

export const hotelWindows = /* glsl */ `
bool court(vec3 p) {
  return p.x>10.14&&p.x<20.76&&p.z>29.922&&p.z<40.718&&p.y<26.68;
}
vec3 windowAt(vec3 p) {
  bool across=abs(p.x-15.45)<abs(p.z-35.32)*.9833;
  float along=across?(p.x-10.16)/2.645:(p.z-29.94)/2.69;
  int row=int(clamp(floor(p.y/3.21),0.,7.));
  int side=across?(p.z<35.32?0:2):(p.x<15.45?1:3);
  int slot=4*side+int(clamp(floor(along),0.,3.));
  const int illuminated[8]=int[8](${bits(3)});
  const int cold[8]=int[8](${bits(2)});
  float hue=(cold[row]&(1<<slot))!=0?2.:1.;
  bool lit=(illuminated[row]&(1<<slot))!=0;
  return vec3((fract(along)-.5)*(across?2.645:2.69),p.y-3.21*float(row)-1.684,lit?hue:0.);
}
// Reflect the view vector back across the well. Use the real bay and
// transom positions so glints travel across the glass with the viewer.
vec3 facingRooms(vec3 p,vec3 v,vec3 n,vec2 film){
  vec3 ray=reflect(-v,n);
  ray.xz+=(film-.5)*.014;
  vec3 limit=mix(vec3(10.16,0.,29.94),vec3(20.74,26.67,40.70),step(vec3(.0),ray));
  vec3 run=abs(limit-p)/max(vec3(.0001),abs(ray));
  vec3 hit=p+ray*min(run.x,min(run.y,run.z));
  vec3 bay=windowAt(hit);
  vec2 sep=abs(bay.xy);
  vec2 aa=clamp(fwidth(hit.xy+hit.zz)*.8,.05,.53);
  vec2 pane=1.-smoothstep(vec2(.81,.79)-aa,vec2(.81,.79)+aa,sep);
  float grid=pane.x*pane.y*(.48+.52*smoothstep(.0,.105,sep.x));
  vec3 inside=bay.z>1.5?vec3(.52,.73,.91):bay.z>.5?vec3(.91,.63,.31):vec3(.019,.027,.036);
  vec3 wall=vec3(.116,.154,.189)*(.41+.92*smoothstep(.0,22.,hit.y));
  vec3 image=mix(wall,inside,grid);
  if(hit.y>26.65){
    vec2 bars=abs(fract((hit.xz-vec2(15.45,35.32))/vec2(1.213,1.211)+.5)-.5);
    image=vec3(.51,.783,1.08)*(.44+.56*smoothstep(.0,.127,min(bars.x,bars.y)));
  }
  return image*(.75+.36*film.x);
}
// Follow the refracted sightline to a side wall, the lintel or the back
// of a guest room. The curtain and blind sit on two planes in front.
// All dimensions here are in metres, relative to the centre of the sash.
vec3 roomLight(vec2 pane, vec2 dir, float id, float warm){
  vec3 ray = vec3(dir,1.);
  vec3 end = vec3(mix(vec2(-1.274,-1.68),vec2(1.274,1.125),step(vec2(.0),dir)),3.873);
  vec3 travel = abs(end-vec3(pane,.0))/max(abs(ray),vec3(.0002));
  float depth=min(min(travel.x,travel.y),travel.z);
  vec3 hit=vec3(pane,.0)+ray*depth;
  float roof=smoothstep(1.084,1.122,hit.y);
  float farWall=smoothstep(3.77,3.872,depth);
  float ceilingTrim=exp(-abs(hit.y-1.03)*26.)*(1.-roof);
  vec3 wallpaper=vec3(.158,.169,.16)*(.47+.64*farWall+.29*sat(hit.y+.58));
  wallpaper=mix(wallpaper,vec3(.297,.304,.277),roof);
  wallpaper*=1.-.71*ceilingTrim;
  // Dark headboard and one warm reading light at the wall.
  float halfRoom=step(.48,fract(id*12.863))*2.-1.;
  hit.x*=halfRoom;
  vec3 bulb=vec3(.676,-.305,2.919);
  float r2=dot(hit-bulb,hit-bulb);
  float cone=1.-smoothstep(.18,.92,length(hit.xz-bulb.xz)/(.02+abs(hit.y-bulb.y)));
  float lamp=.248+.691*warm;
  float wash=lamp*(.24+.95*cone)/(.84+r2);
  float headboard=smoothstep(.0,.022,-.53-hit.y)*farWall;
  vec3 interior=wallpaper*(1.-.81*headboard)+vec3(1.,.838,.617)*wash;
  vec2 fixture=pane+min(depth,bulb.z)*vec2(dir.x*halfRoom,dir.y)-bulb.xy;
  fixture.x+=(halfRoom-1.)*pane.x;
  float blur=.016+min(.07,.6*length(fwidth(fixture)));
  vec2 diff=vec2(.197-.174*fixture.y,.149)-abs(fixture);
  float shade=smoothstep(-blur,blur,min(diff.x,diff.y))*step(bulb.z,depth);
  float stem=(1.-smoothstep(.007,blur+.01,abs(fixture.x)))*step(fixture.y,.0)*step(bulb.z,depth);
  interior*=1.-.84*stem;
  interior+=vec3(1.46,1.26,.911)*lamp*shade;
  return interior*(.7+.47*id);
}
// Scratches and deposits stay on the pane. The diffusing fabric hangs
// several centimetres behind it. No extra pass, feedback or cubemap.
vec3 sash(vec3 p,vec3 v,vec3 n,vec3 lamp){
  vec2 xy=vec2(abs(n.z)>.5?p.x:p.z,p.y);
  vec2 pane=windowAt(p).xy;
  float id=hash21(floor(vec2(xy.x-pane.x,p.y-pane.y)) + n.xz*7.34);
  vec2 dust=texture2D(tField,xy*vec2(.98,.076)).rg;
  vec2 speck=texture2D(tField,xy*3.05).rg;
  float eye=sat(dot(v,n));
  vec2 slope=-vec2(abs(n.z)>.5?v.x:v.z,v.y)/max(.084,eye);
  vec2 room=pane+.21*slope;
  float width=room.x+.019*sin(room.y*2.3+id*14.);
  float drape=.57+.43*cos(39.1*width+id*16.+.73*sin(24.*width)+.41*dust.x);
  float fibre=.32+.58*drape+.12*sin(12.31*width+id*21.);
  float gap=.041+.526*fract(id*35.719);
  float curtain=smoothstep(-.019,.026,abs(width+.48*id-.239)-gap);
  vec2 rim=vec2(.84,.813)-abs(pane);
  float border=.28+.72*smoothstep(-.025,.176,min(rim.x,rim.y));
  float facing=1.-eye;
  float dirt=smoothstep(.58,.857,.54*dust.r+.28*speck.g+.27*smoothstep(.38,.85,-pane.y));
  float diffusion=border*(1.-.63*dirt)*(.875+.17*speck.g);
  vec3 through;
  if(lamp.g>.01){
    bool witness=abs(p.z-40.659)<.01&&abs(p.x-14.1275)<.86&&abs(p.y-9.709)<2.5;
    float reach=1.-.271*smoothstep(-.4,.94,-pane.y);
    float dimmer=.302+.251*id+.24*smoothstep(-.76,.47,pane.y);
    float top=.106+1.546*fract(id*3.291);
    if(p.x>20.68&&p.y<3.21&&p.z>37.9)top=.217;
    float height=.821-(pane.y+.078*slope.y);
    float blade=abs(fract(height/.053+.5)-.5);
    float footprint=clamp(fwidth(height)/.053,.027,1.);
    float louvre=mix(1.-smoothstep(.146-.45*footprint,.156+.46*footprint,blade),.302,footprint);
    float blind=1.-.825*louvre*(1.-smoothstep(top-.013,top+.013,height));
    float edgeGlow=smoothstep(.0,.42,min(rim.x,rim.y));
    vec3 roomColor=roomLight(pane,slope,id,step(lamp.b,lamp.r));
    vec3 cloth=vec3(dimmer*(.182+.516*fibre)*reach);
    float voile=.55*step(.536,id);
    vec3 interior=mix(roomColor,cloth,voile+(1.-voile)*curtain);
    interior*=mix(.49,.84,fract(id*4.673));
    through=lamp*diffusion*(witness?vec3(.312+.221*edgeGlow+.167*fibre):blind*interior);
  }else{
    vec3 fabric=mix(vec3(.044,.064,.053),vec3(.157,.141,.122),smoothstep(.07,.96,id));
    through=mix(vec3(.004,.007,.008),fabric*fibre*mix(.227,.816,id),curtain)*diffusion;
  }
  float reflection=.087+.076*id+.424*pow(facing,3.4);
  vec3 glass=facingRooms(p,v,n,dust)*reflection;
  vec3 tint=mix(vec3(.789,.908,.891),vec3(.937,.991,.969),eye);
  return tint*(through*(1.-.35*facing)+glass)+vec3(.034,.047,.043)*dirt*border;
}
`
