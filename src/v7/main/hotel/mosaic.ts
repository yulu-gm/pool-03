import {rooms} from '../../shared/world'

// Six-inch border with a half-inch brass inlay around the central pour.
// Coordinates follow the centre of the entrance and the two grates. The
// hinge-side edge forms a return, so no divider ends halfway into a band.
const origin=rooms.court
export const chipFloor=/* glsl */`
    vec2 offset=p.xz-vec2(${origin.x},${origin.z});
    vec2 slab=offset/1.2192;
    vec2 span=max(fwidth(offset),vec2(.00001));
    float bars=max(stripe(slab.x,.00126,span.x/1.2192),stripe(slab.y,.00126,span.y/1.2192));
    vec2 side=abs(offset)-vec2(4.8768,6.096);
    float edge=max(side.x,side.y);
    float lens=max(.0001,side.x>side.y?span.x:span.y);
    float across=clamp(.5+edge/lens,0.,1.);
    float reveal=across-clamp(.5+(edge-.1524)/lens,0.,1.);
    float leaf=min(abs(edge-.1524),abs(edge));
    float fillet=clamp((.00635-leaf)/lens+.5,0.,min(1.,.0127/lens));
    float cloud=texture2D(tTile,.276*q).r-.465;
    float chip=grain(q*.435);
    float aggregate=.59*chip+.4*grain(q*.929)+.23*grain(q*.127);
    float powder=grain(q*vec2(.186,.387));
    float fleck=clamp(.5+.77*aggregate,.0,1.);
    vec3 matrix=mix(vec3(.906,.729,.563),vec3(.723,.658,.555),across);
    matrix=mix(matrix,vec3(.236,.339,.241),reveal);
    vec3 chipTint=mix(vec3(.81,.87,.754),vec3(1.22,1.13,1.06),fleck);
    color*=matrix*chipTint*clamp(1.+.348*wide+.604*cloud+.106*(hash(floor(slab))-.5)+aggregate*.591+.14*powder,.16,1.8);
    float metal=max(fillet,.774*bars);
    color=mix(color,vec3(.263,.192,.084)*(1.+wide*.63+.32*aggregate),metal);
    float tilePress=hash(floor(slab)+71.4)-.5;
    float wax=clamp(.287+wide*.36-cloud*.397-.219*compaction+.082*across+.099*tilePress,.115,.52);
    rough=wax+.092*metal-.074*abs(aggregate);
    gloss=.39+.19*metal;microBump=.008;
`

// The green six-course dado has a vitreous glaze and a pale body at
// worn corners. The larger pressed faces above are satin faience.
export const glazedPlinth=/* glsl */`
    if(hotel&&m==TILE_ID&&abs(n.y)<.1&&p.z<.73&&p.z>-15.43&&p.x<11.24&&p.x>-7.72){
      float press=hash(id+14.6);
      if(trim.z<.43){
        float salt=smoothstep(.068,.33,abs(wide)+.205*fibre)*exp(-3.08*abs(p.y-.173));
        float scab=smoothstep(.36,.545,wide+.233*fibre);
        float firing=1.+.323*(press-.5)+.083*fibre+.18*wide;
        color*=vec3(.694,1.043,1.019)*firing;
        color=mix(color,vec3(.125,.144,.086),joint*.518+salt*.119+scab*.21);
        rough=clamp(.172+.16*press+.086*wide+.12*salt+.416*joint,.121,.88);
        gloss=1.96;microBump=.014;
        slope*=1.75;
      }else{
        color*=vec3(.983,.953,.913)*(1.+.158*wide+.127*(press-.5));
        float mould=smoothstep(-.16,.33,wide+.2*fibre)*exp(-3.3*abs(p.y-.757));
        color*=vec3(1.)-vec3(.176,.143,.18)*mould;
      }
    }
`

// An enclosed milk-glass globe scatters into the frosted hemisphere.
// The brass compression ring and the socket exclude parts of the bulb.
// Both distances are measured on the globe, not at an image coordinate.
export const frostGlass=/* glsl */`
  if(m==LED_ID&&kind.w>1.5){
    float h=p.y-1.889;
    float socket=smoothstep(-.143,-.035,h);
    float bead=exp(-193.*max(.0,abs(h)-.0045));
    float wall=clamp(dot(V,n),.0,1.);
    float path=mix(.53,1.,sqrt(wall));
    float scatter=1.019*path*(.27+.78*socket)*(1.-.43*bead);
    emission*=scatter;
    light*=.35/(.74+light*.38);
    if(boxRow>=.0&&clay<.5){
      vec3 sky=farPanel(p,reflect(-V,n),.287);
      glow+=sky*activePower*(.031+.306*pow(1.-wall,4.))*(1.-.85*bead);
    }
    rough=.387;gloss=.39;microBump=.006;
  }
  if(m==FABRIC_ID&&kind.w>1.5&&clay<.5){
    // A raised nap gathers light along each fold facing the skylight.
    float pile=1.-sat(dot(n,V));
    light*=1.+(1.-smoothstep(.05,.37,light.g))*(.229+.73*pile+.27*n.y);
  }
`
