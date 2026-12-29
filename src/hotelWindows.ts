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
// Scratches and deposits stay on the pane. The diffusing fabric hangs
// several centimetres behind it. No extra pass, feedback or cubemap.
vec3 sash(vec3 p,vec3 v,vec3 n,vec3 lamp){
  vec2 xy=vec2(abs(n.z)>.5?p.x:p.z,p.y);
  vec2 pane=windowAt(p).xy;
  float id=hash21(floor(vec2(xy.x-pane.x,p.y-pane.y)) + n.xz*7.34);
  vec2 dust=texture2D(tField,xy*vec2(.98,.076)).rg;
  vec2 speck=texture2D(tField,xy*3.05).rg;
  float eye=sat(dot(v,n));
  vec2 room=pane-.115*vec2(abs(n.z)>.5?v.x:v.z,v.y)/max(.18,eye);
  float width=room.x+.019*sin(room.y*2.3+id*14.);
  float drape=.57+.43*cos(39.1*width+id*16.+.73*sin(24.*width)+.41*dust.x);
  float fibre=.32+.58*drape+.12*sin(12.31*width+id*21.);
  float curtain=smoothstep(.0,.034,abs(width+.43*id-.251)-.044-id*.471);
  vec2 rim=vec2(.84,.813)-abs(pane);
  float border=.28+.72*smoothstep(-.025,.176,min(rim.x,rim.y));
  float facing=1.-eye;
  float dirt=smoothstep(.58,.857,.54*dust.r+.28*speck.g+.27*smoothstep(.38,.85,-pane.y));
  float diffusion=border*(1.-.63*dirt)*(.875+.17*speck.g);
  vec3 through;
  if(lamp.g>.01){
    bool witness=abs(p.z-40.659)<.01&&abs(p.x-14.1275)<.86&&abs(p.y-9.709)<2.5;
    float reach=1.-.39*smoothstep(.04,.84,-pane.y);
    float shear=mix(1.,.37+.52*fibre,curtain);
    float dimmer=.253+.44*id+.23*smoothstep(-.7,.54,pane.y);
    float top=.134+.97*id;
    if(witness) top=p.y>9.7?.193:.073;
    float height=.821-pane.y;
    float blade=abs(fract(height/.067+.5)-.5);
    float footprint=clamp(fwidth(height)/.067,.028,1.);
    float louvre=mix(1.-smoothstep(.167-.47*footprint,.176+.47*footprint,blade),.343,footprint);
    float blind=p.y>6.42?1.-.851*louvre*(1.-smoothstep(top-.012,top+.012,height)):1.;
    float edgeGlow=smoothstep(.0,.42,min(rim.x,rim.y));
    through=lamp*diffusion*reach*blind*(witness?(.31+.24*edgeGlow+.16*fibre):dimmer*shear);
  }else{
    vec3 fabric=mix(vec3(.029,.043,.048),vec3(.152,.144,.118),smoothstep(.06,.94,id));
    through=mix(vec3(.0027,.0039,.005),fabric*fibre*mix(.132,1.,id),curtain)*diffusion;
  }
  float reflection=.078+.081*id+.46*pow(facing,3.4);
  vec3 glass=facingRooms(p,v,n,dust)*reflection;
  return through*(1.-.33*facing)+glass+vec3(.046,.055,.055)*dirt*border;
}
`
