// Wallcovering is installed a drop at a time. A corner bead exists
// only where the two exposed faces of a pier meet, not at every UV split.
import type { Surface } from './plan'
export function wrappedCorners(faces: Surface[], paper: number) {
  const edges = new Map<string, Surface[]>()
  const width = (f: Surface) => Math.hypot(...f.u)
  const key = (f: Surface, end: number) =>
    [0, 2].map((i) => Math.round(1000 * (f.p[i] + end * f.u[i]))).join(',')
  const eligible = (f: Surface) => f.m === paper && f.p[1] < 0.01 && f.v[1] > 1.85 && !f.hole
  for (const f of faces) {
    if (!eligible(f)) continue
    for (const end of [0, 1]) {
      const k = key(f, end)
      if (!edges.has(k)) edges.set(k, [])
      edges.get(k)!.push(f)
    }
  }
  return (f: Surface) => {
    if (!eligible(f)) return 0
    const wraps = (end: number) =>
      Number(
        edges
          .get(key(f, end))
          ?.some(
            (g) =>
              (g.n[0] * f.u[0] + g.n[2] * f.u[2]) * (2 * end - 1) > 0.005 &&
              (f.n[0] * g.u[0] + f.n[2] * g.u[2]) * (key(g, 1) === key(f, end) ? 1 : -1) > 0.005
          ) ?? false
      )
    return width(f) + 64 * (wraps(0) + 2 * wraps(1))
  }
}

// Three repeats across a 612 mm roll. Ink density varies independently
// of the fibre. On the staircase only the replacement drops cross a joint.
export const registration = /* glsl */ `
    float backing=mat>4.124?props.w:dot(n.xz,P.xz);
    float run=floor(backing*89.+.5)+17.*n.x+121.*n.z;
    float registry=hash21(vec2(run,7.32));
    float dropIndex=floor((q.x+.09)/.612);
    float stock=hash21(vec2(run,dropIndex));
    float hang=hash21(vec2(run+1.65,dropIndex-2.68));
    float seamAt=fract((q.x+.09)/.612);
    float rehang=smoothstep(.939,.948,stock)*step(.0,P.z+30.4);
    float soakAge=sat(.21+.59*warp+.35*patina);
    float edgeAge=exp(-24.*min(seamAt,1.-seamAt));
    vec2 printUV=q+vec2(.0027*grain.r,.158*registry);
    printUV.y+=(hang-.5)*(.006+rehang*.166)+.003*(s.y-.5)+.0016*grain.r;
    printUV.x+=.0009*sin(P.y*3.7+registry*6.)+.0011*grain.y;
    float pat=leaves(printUV,du);
    float laid=texture2D(tField,vec2(13.76*printUV.x,.647*printUV.y+.293*run)).g;
    float fixedInk=.44+.39*s.r+.219*grain.b+.353*(laid-.42);
    float old=1.-.52*rehang;
    pat*=clamp(fixedInk,.33,1.19)*(.86+.32*hang)*old;
    float toner=.063*(stock-.51)+.091*(registry-.49);
    a*=vec3(.974+toner,1.+.52*toner,1.095-.167*toner);
    a+=rehang*vec3(.024,.032,.047);
    a*=1.+.103*(laid-.5)+.067*(s.g-.55);
    // A narrow roll at the corner catches an oblique fluorescent.
    float band=mat>4.124?.0:floor(props.w/64.);
    float lengthM=max(.01,props.w-64.*band);
    float tip=(faceUV.x<.5?mod(band,2.):floor(.5*band));
    float alongEdge=min(faceUV.x,1.-faceUV.x)*lengthM;
    vec3 axis=vec3(abs(n.z),.0,abs(n.x));
    float bend=tip*(1.-smoothstep(.0,.0047+.38*du.x,alongEdge))*min(1.,.011/max(.0001,du.x));
    float turn=faceUV.x<.5?-1.:1.;
    float dent=tip*exp(-22.*alongEdge)*smoothstep(.58,.843,.51*grain.y+.37*s.g+.123*warp+.26*patina);
    float swell=clamp(soakAge+.19*laid-.32,.0,1.);
    float blister=exp(-min(seamAt,1.-seamAt)*103.)*swell;
    normal=normalize(n+axis*(bend*.83*turn+.063*(laid-.51)+.49*blister*sign(.5-seamAt)));
    a*=1.+.1*bend-.31*dent-.12*edgeAge*swell;
    a+=vec3(.035,.032,.019)*bend;
    l*=1.-.15*tip*exp(-alongEdge*51.)*(.73+.61*grain.x);
    if(P.y>.11&&P.z> -30.5) {
       float top=abs(P.y-2.76);
       float under=exp(-28.*top);
       float dust=exp(-7.3*max(.0,P.y-.121));
       float dry=smoothstep(.42,.692,.41*laid+.53*s.g+.128*grain.g+.089*patina);
       a*=1.-vec3(.167,.151,.119)*(dust+under)*(.42+1.39*dry);
       // One repaired length of vinyl, with the old paper still visible
       // along the ragged foot of the repair. Close to the load-out route.
       if(P.z>-.12&&P.z<2.09&&abs(P.x-28.54)<.003) {
         float x=P.z-1.021;
         float y=P.y-.644;
         float hole=max(abs(x)-.278,abs(y)-.289)+.012*(grain.r-.51)+.004*s.g;
         float filler=1.-smoothstep(.0,.005+footprint,hole);
         a=mix(a,vec3(.586,.517,.327)*(.81+.303*grain.x+.056*laid),.87*filler);
         a*=1.-.26*exp(-abs(hole)*246.);
       }
       // A moisture plume just below the duct, with its darkest deposit
       // at the old glue line, in the bay which backs onto the pool.
       if(P.z>4.321&&P.z<4.361&&P.x>13.17&&P.x<15.02) {
         vec2 runnel=vec2((P.x-14.29)*2.1,top);
         float branch=smoothstep(.335,.676,.73*laid+.36*s.g+.184*patina);
         float limit=length(runnel)+.213*(grain.g-.48)+.242*(warp-.52)-.113*branch;
         float crown=exp(-abs(limit-.684)*54.);
         float runDown=(1.-smoothstep(.355,.759,limit))*(.24+.53*branch);
         a*=1.-vec3(.247,.326,.421)*(runDown+.45*crown);
       }
    }
`

// The pulled partition, cleaner's turns and cuts left by the replacement
// carpet all stay in building coordinates when the operator circles them.
export const officeNap = /* glsl */ `
    float foot=1.-smoothstep(.006,.052,footprint);
    vec2 bayPos=P.xz-vec2(27.141,6.24);
    float pass=exp(-sq(.777*bayPos.x))*(1.-smoothstep(12.7,18.,abs(bayPos.y+3.)));
    float buff=smoothstep(.02,.87,tuft.x*.419+grain.y*.189+.44*broad.y);
    // Directional pile lies over where the floor was vacuumed in strips.
    float strip=(P.x+.092*sin(.673*P.z)+.054*(s.g-.5)+.008*grain.x)/.512;
    float angleNap=mix(-.84,.93,smoothstep(-.21,.21,sin(strip*3.14159)));
    float comb=dot(view.xz,vec2(.22,.97))*angleNap;
    float bias=(.106+.094*buff)*pass+.037;
    a*=1.+bias*comb*(.36+.657*tuft.r)+.11*(tuft.y-.56)*foot;
    vec3 velour=texture2D(tPile,P.xz*vec2(2.87,1.718)+s.xy*.081).rgb;
    a*=1.+(velour.r-.213)*.69*foot;
    normal=normalize(n+foot*vec3((tuft.x-.51)*.33,.0,(tuft.b-.52)*.25));
    a+=vec3(.037,.034,.029)*pow(1.-max(view.y,.0),2.54)*(.48+.79*nap);
    if(P.x>10.55&&P.x<21.361&&P.z>3.45&&P.z<9.1){
      vec2 off=P.xz-vec2(14.918,7.088);
      float entry=exp(-sq((off.y-1.093+.081*(s.r-.4))*.821));
      float returnLine=exp(-sq((P.x-20.132)*1.73))*smoothstep(3.5,4.981,P.z);
      float drag=smoothstep(.24,.699,.31*tuft.r+.43*s.g+.38*velour.y);
      a*=1.-sat(entry+returnLine)*vec3(.203,.207,.189)*drag;
      // Floor channel removed with the returns wall. At the end the
      // drill holes and rusty screw shadows stop before the walkway.
      vec2 v=P.xz-vec2(16.273,5.873);
      float toEdge=abs(v.y)+.008*(grain.r-.51);
      float damp=1.-smoothstep(1.563,1.636,abs(v.x)+.026*(s.x-.48));
      float clean=1.-smoothstep(.025,.064,toEdge);
      float bolt=1.-smoothstep(.003,.018+footprint,length(vec2(mod(v.x+.282,.564)-.282,toEdge)));
      a*=1.+damp*(.128*clean-.206*exp(-abs(toEdge-.047)*108.)-.59*bolt);
    }
    if(P.x>24.09&&P.x<30.5&&P.z> -8.55&&P.z<11.241) {
      vec2 peel=P.xz-vec2(28.071,4.728);
      vec2 tile=abs(peel)-vec2(.452,.715);
      float seam=max(tile.x,tile.y)+.0023*(grain.y-.45);
      float replace=1.-smoothstep(-.002,.003+footprint,seam);
      a*=mix(vec3(1.),vec3(.842,.944,1.032),replace);
      a*=1.-.356*exp(-abs(seam)*231.)*min(1.,.017/max(.001,footprint));
      vec2 turn=vec2(min(abs(P.x-25.77),abs(P.x-28.54)),mod(P.z+.79,4.32)-2.16);
      float edge=length(max(vec2(.0),vec2(turn.x,abs(turn.y)-.69)));
      a*=1.-.169*exp(-edge*8.)*(.46+.817*tuft.g);
    }
`
