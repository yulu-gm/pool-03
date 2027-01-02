import { k } from '../../../galleria/kit'
import { cells, volume } from './probes'
import { byId } from '../plan'
import { rows } from '../circuits'

// Include the short end bays after the last contactor. The centre of each
// row of tubes is offset a little from the centre of its corridor.
function feeder(id:'prom'|'northWalk',xs:number[]){
  const room=byId[id]
  return [xs[0],xs.at(-1)!,room.z,room.d/2].map(n=>n.toFixed(3)).join(',')
}

const kinds = Object.entries(k).map(([label, key]) => 'const int M_' + label + '=' + key + ';').join('\n')
const decode = /* glsl */ `
uniform sampler2D tLight,tPrintLight;
uniform float upstairs,probeCount;
uniform vec4 show;
uniform vec3 plate;
uniform float chartHeight;
vec4 energy(vec4 packedLux) {
  vec4 logLux = vec4(packedLux.rgb,(packedLux.a*255.-32.)/223.);
  return (exp2(logLux*9.)-1.)*.03125;
}
`

// Flat faces use a private bilinear domain, turned profiles independent
// vertex samples. Moving objects sample six preintegrated cosine lobes.
export const vertex = /* glsl */ `
${decode}
attribute vec4 paper;
attribute vec2 chart;
varying vec4 paint;
varying vec2 st;
centroid varying vec3 P,N;
centroid varying vec4 flux;
varying vec4 wrap;
varying vec3 moving, face;
varying float printFlux;
vec2 address(int plane,vec2 cell) {
  vec2 origin=vec2(float(plane%${volume.columns})*${volume.nx}.,
    chartHeight+float(plane/${volume.columns})*${volume.nz}.);
  return (origin+cell)/vec2(textureSize(tLight,0));
}
vec4 field(int plane,vec2 cell) {
  return energy(textureLod(tLight,address(plane,cell),0.));
}
float density(int plane,vec2 cell) {
  float exposure=textureLod(tPrintLight,address(plane,cell),0.).r;
  return (exp2(exposure*9.)-1.)*.03125;
}
float bounce(int i,vec2 t,vec3 n) {
  ivec3 axis=ivec3(i,i+2,i+4)+ivec3(step(vec3(0.),n));
  return dot(n*n,vec3(density(axis.x,t),density(axis.y,t),density(axis.z,t)));
}
vec4 lobe(int i, vec2 t, vec3 n) {
  ivec3 axis=ivec3(0,2,4)+ivec3(step(vec3(0.),n));
  vec3 w=n*n;
  return w.x*field(i+axis.x,t)+w.y*field(i+axis.y,t)+w.z*field(i+axis.z,t);
}
void main() {
  vec4 world=modelMatrix*vec4(position,1.);
  P=world.xyz-plate;
  // The mask, articulated limbs and coat do not all scale uniformly.
  N=normalize((vec4(normalMatrix*normal,0.)*viewMatrix).xyz);
  paint=paper;
  st=uv;
  moving=position;
  face=normal;
  flux=vec4(chart,-1.,0.);
  // Backlit signs borrow chart.y for the emergency circuit. Preserve
  // the same ambient sample at (0,0) as an ordinary sign.
  if (paper.w==${k.neon}.) flux=vec4(0.,0.,-1.,chart.y);
  wrap=vec4(0.);
  printFlux=0.;
  if (chart.x < 0. && chartHeight>0.) {
    flux=energy(texelFetch(tLight,ivec2(abs(chart)),0));
    if (show.y>.0)
      printFlux=(exp2(texelFetch(tPrintLight,ivec2(abs(chart)),0).r*9.)-1.)*.03125;
  } else if (chart.x==0. && chartHeight>0. && paper.w!=${k.glass}. && paper.w!=${k.bulb}. && paper.w!=${k.neon}. && paper.w!=${k.sky}.) {
    vec2 q=clamp(P.xz-vec2(${volume.x}.,${volume.z}.)+.5,vec2(.5),vec2(${volume.nx}.,${volume.nz}.)-.5);
    float h=clamp((P.y-(${volume.y}))/${volume.dy},0.,${volume.ny-1}.-.001);
    int i=int(h)*6;
    flux=mix(lobe(i,q,N),lobe(i+6,q,N),fract(h));
    if(show.y>0. && abs(P.x)<14. && P.z< -2.)
      printFlux=mix(bounce(i,q,N),bounce(i+6,q,N),fract(h));
    // Broad, fibre-scattered response on the moving costumes. Integrate
    // the two vertical lobes of the same local volume (including backup)
    // rather than adding a fixed rim light to the silhouettes.
    if (paper.w==${k.twill}. || paper.w==${k.garment}. || paper.w==${k.cloth}. ||
        paper.w==${k.vinyl}. || paper.w==${k.wood}. || paper.w==${k.lid}. || paper.w==${k.face}.) {
      vec4 ground=mix(field(i+2,q),field(i+8,q),fract(h));
      vec4 ceiling=mix(field(i+3,q),field(i+9,q),fract(h));
      wrap=mix(ground,ceiling,.42+.27*N.y);
    }
  }
  // The moquette runs continuously across the flat crown (light chart)
  // and the rounded shoulder (vertex samples). Both scatter screen light
  // across the pile. Leave vinyl and the moving costumes on their probes.
  if(paper.w==${k.twill}. && chart.x!=0. && chartHeight>0. && show.y>0. && N.y>.09) {
    float screen=printFlux;
    if(chart.x>0.) {
      float sampleY=textureLod(tPrintLight,chart/vec2(textureSize(tPrintLight,0)),0.).r;
      screen=(exp2(sampleY*9.)-1.)*.03125;
    }
    float lift=show.y*smoothstep(.09,.64,N.y)*screen/(.0017+screen);
    wrap=vec4(.022,.021,.025,.066)*lift;
  }
  gl_Position=projectionMatrix*viewMatrix*world;
  if (paper.w==${k.ink}. || paper.w==${k.neon}. || paper.w==${k.print}.)
    gl_Position.z-=.00000049*gl_Position.w*smoothstep(4.,21.,gl_Position.w);
}
`

export const common = /* glsl */ `
${kinds}
${decode}
uniform sampler2D tField,tEnvironment,tCells;
uniform vec3 bounds[${cells.length}],centres[${cells.length}],probes[${cells.length}];
uniform vec4 threat, actor;
uniform vec4 circuit;
uniform float abandoned;
uniform vec3 beam;
uniform float time,loss,flash,clay,mirroring,ldr;
varying vec4 paint;
varying vec2 st;
centroid varying vec3 P,N;
centroid varying vec4 flux;
varying vec4 wrap;
varying vec3 moving, face;
varying float printFlux;
float sat(float v){ return clamp(v,0.,1.); }
float sq(float a){ return a*a; }
float rand(vec2 v){
  vec3 t=fract(v.xyx*vec3(.101,.129,.143));
  t+=dot(t,t.yzx+27.18);
  return fract((t.x+t.y)*t.z);
}
float line(float x, float r) {
  float blur=max(.00003,fwidth(x)*.51);
  return 1.-smoothstep(r-blur,r+blur,abs(x));
}
float joints(vec2 uv, vec2 stepSize, float w) {
  vec2 dist=abs(fract(uv/stepSize+.5)-.5)*stepSize;
  vec2 a=max(vec2(.00016),fwidth(uv)*.53);
  vec2 seat=(1.-smoothstep(w-a,w+a,dist))*min(vec2(1.),w*1.81/a);
  return max(seat.x,seat.y);
}
vec3 grit(vec2 uv){ return texture2D(tField,uv).rgb-.5; }
vec2 planar(vec3 p, vec3 n) {
  return abs(n.y)>.68 ? p.xz : vec2(abs(n.x)>.69 ? p.z : p.x,p.y);
}
// Correct cuboid parallax before sampling the offline radiance image.
// The 8 px/m cell map selects the right side of a storefront as well.
vec3 reflected(vec3 p,vec3 d,float rough) {
  int cell=int(textureLod(tCells,(p.xz+vec2(57.,41.))/vec2(100.,64.),0.).r*255.+.5);
  if (float(cell)>=probeCount) return vec3(.02,.025,.031);
  vec3 axis=mix(vec3(-1.),vec3(1.),step(vec3(0.),d));
  vec3 edge=centres[cell]+axis*bounds[cell];
  vec3 delta=(edge-p)/(axis*max(vec3(.0001),abs(d)));
  vec3 r=normalize(p+d*max(0.,min(min(delta.x,delta.y),delta.z))-probes[cell]);
  float mip=clamp(rough,0.,4.4);
  float band=.65*exp2(mip)/128.;
  vec2 uv=vec2(.5+atan(r.z,r.x)/6.2831853,
    (float(cell)+clamp(.5+asin(clamp(r.y,-1.,1.))/3.1415926,band,1.-band))/probeCount);
  return energy(textureLod(tEnvironment,uv,mip)).rgb;
}
float outage() {
  float drop=loss;
  if(upstairs>.5) {
    // The working lights in the booth stay on behind the lens ports.
    float boundary=max(abs(P.x)-8.96,abs(P.z+16.)-8.91);
    float projectionist=smoothstep(-9.64,-9.07,P.z)*(1.-smoothstep(3.41,4.07,abs(P.x)));
    float hall=(1.-smoothstep(-.41,.08,boundary))*(1.-projectionist);
    drop=max(drop,show.x*hall);
    if(circuit.w>0.){
      float side=0.;
      if(circuit.z< -8.) {
        // Four real downlights per column, split at the C cross aisle.
        float west=1.-smoothstep(.63,4.17,P.x-circuit.y);
        float pair=smoothstep(-17.6,-14.4,P.z);
        float previous=1.-smoothstep(-4.17,-.63,P.x-circuit.y);
        side=hall*west*(circuit.z< -16. ? 1. : max(previous,pair));
      } else {
        float dx=max(circuit.x-P.x,P.x-circuit.y);
        float street=(1.-smoothstep(1.38,2.18,abs(P.z-5.4)))*(1.-smoothstep(.71,2.68,dx));
        float corner=(1.-smoothstep(1.45,2.01,abs(P.x-19.2)))*
          (1.-smoothstep(.54,2.96,circuit.z-P.z))*(1.-smoothstep(3.5,5.6,P.z));
        side=max(street,corner*step(19.,circuit.y));
      }
      drop=max(drop,side*circuit.w);
    }
  }else if (circuit.w>0.) {
    // A bank trips along the aisle, including the return wall beyond the
    // last fitting. The whole cross-section loses the same supply. Let
    // independent shop light spill back in from the glazing on the north.
    bool north=circuit.z<${((rows.prom.z+rows.north.z)/2).toFixed(3)};
    vec4 aisle=north
      ? vec4(${feeder('northWalk',rows.north.x)}) : vec4(${feeder('prom',rows.prom.x)});
    vec2 ends=north ? vec2(${byId.northWalk.l},${byId.northWalk.right}) : vec2(${byId.prom.l},${byId.prom.right});
    float x=clamp(P.x,aisle.x,aisle.y);
    float along=max(circuit.x-x,x-circuit.y);
    float spread=2.19+1.86*sat((4.7-P.y)*.26);
    float across=P.z-aisle.z;
    float lateral=1.-smoothstep(aisle.w-.04,aisle.w+1.05,abs(across));
    float endDist=max(ends.x-P.x,P.x-ends.y);
    // The end bays receive only the oblique edge of the spill. Widen
    // the penumbra instead of projecting a stripe up the return wall.
    float corner=smoothstep(-2.4,0.,endDist);
    float shop=.16*smoothstep(aisle.w-1.3-.76*corner,aisle.w+.06,-across)*(1.-.66*corner);
    float pool=(1.-smoothstep(.76,spread,along))*lateral*(1.-shop)
      *(1.-smoothstep(.0,.76,endDist))*(1.-smoothstep(4.95,5.32,P.y));
    drop=max(drop,pool*circuit.w);
  }
  if (threat.w<.5) return drop;
  float nearActor=threat.w*(1.-smoothstep(2.,14.,length(threat.xyz-P)));
  float ripple=sin(time*13.6+P.x*.67+P.z*.49)+.46*sin(time*32.);
  return max(drop,nearActor*(.124+.62*smoothstep(.66,1.47,ripple)));
}
// During the carriage pass the department store is seen years later.
// The operator crossing the threshold brings back the clean windows.
float neglect() {
  if (abandoned<.5 || clay>.5) return 0.;
  vec2 shop=abs(P.xz-vec2(15.05,5.95))-vec2(8.16,13.98);
  return (1.-smoothstep(.0,.7,max(shop.x,shop.y)))*(1.-smoothstep(4.75,5.2,P.y));
}
vec3 indirect(vec3 n, float blackout) {
  if (chartHeight<=0.) {
    // Missing/stale draft data is never sampled against a different mesh.
    return vec3(.26,.238,.212)*(.77+.32*n.y)*(1.-blackout*.67);
  }
  vec4 e=flux.z<-.5 ? energy(texture2D(tLight,flux.xy/vec2(textureSize(tLight,0)))) : flux;
  vec3 color=mix(vec3(1.14,.92,.66),vec3(.623,.978,1.34),
    smoothstep(.52,1.68,e.b/(.014+e.r)));
  vec3 result=max(vec3(0.),mix(e.rgb,color*e.a,blackout)) + vec3(.0021,.0023,.0028);
  if(show.y>0. && abs(P.x)<14. && P.z< -2.) {
    float value=printFlux;
    if(flux.z<-.5) {
      float grey=texture2D(tPrintLight,flux.xy/vec2(textureSize(tLight,0))).r;
      value=(exp2(grey*9.)-1.)*.03125;
    }
    // Light scattered from a silver screen reaches the backs of seats
    // on the second and subsequent bounces. Retain the cool cast in the
    // blackouts without lifting spaces the screen never illuminates.
    result+=show.y*vec3(.803,.952,1.14)*value*(1.+.52*blackout);
  }
  return result;
}
vec3 cameraLamp(vec3 v,vec3 n,float d) {
  if (flash<.001 || mirroring>.5) return vec3(0.);
  float u=1.-sat(dot(-v,beam));
  float pattern=1.2*exp(-13.*u)+4.4*exp(-84.*u)+.27*exp(-sq((u-.041)*43.));
  return vec3(1.,.934,.791)*flash*sat(dot(n,v))*pattern/(1.+.367*d*d);
}
// Clip the eye ray to the six planes between the lamp house and the
// 4:3 gate. This resolves the shaft at the actual seating depth, even
// when a spectator walks inside it. No additional transparent geometry.
float projectorBeam(vec3 eye,vec3 segment) {
  vec3 origin=vec3(show.w,3.219,-8.96);
  vec3 end=vec3(0.,3.45,-23.8);
  vec3 a=eye-origin, b=eye+segment-origin;
  float t0=-a.z/14.84, t1=-b.z/14.84;
  vec2 u=a.xy-(end.xy-origin.xy)*t0;
  vec2 v=b.xy-(end.xy-origin.xy)*t1;
  vec2 aperture=vec2(2.66667,2.);
  vec2 p=mix(vec2(.048),aperture,t0),q=mix(vec2(.048),aperture,t1);
  vec4 side=vec4(p+u,p-u),delta=vec4(q+v,q-v)-side;
  vec4 at=-side/mix(min(delta,vec4(-.000001)),max(delta,vec4(.000001)),step(vec4(0.),delta));
  vec4 lo=mix(vec4(0.),at,step(vec4(0.),delta));
  vec4 hi=mix(at,vec4(1.),step(vec4(0.),delta));
  float inv=1./(abs(t1-t0)<.000001?.000001:t1-t0);
  vec2 depth=vec2(-t0,1.-t0)*inv;
  float first=max(max(max(lo.x,lo.y),max(lo.z,lo.w)),max(0.,min(depth.x,depth.y)));
  float last=min(min(min(hi.x,hi.y),min(hi.z,hi.w)),min(1.,max(depth.x,depth.y)));
  if(last<=first)return 0.;
  float s=max(0.,mix(t0,t1,(first+last)*.5));
  float scatter=.0038/(.11+s*s);
  return min(.085,scatter*length(segment)*(last-first));
}
// Restrict air light to lengths of ray actually crossing the open court.
vec3 air(vec3 sourceRadiance, float dark) {
  vec3 c=sourceRadiance;
  if (ldr>.5 && mirroring<.5) {
    // Dither one linear code value before the RGBA8 compatibility
    // framebuffer quantizes the shadow colours. HDR is untouched.
    float offset=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
    c=max(vec3(0.),c+offset/255.);
  }
  vec3 from=cameraPosition-plate, ray=P-from;
  if(upstairs>.5) {
    if(show.z>0. && clay<.5 && mirroring<.5 && min(P.z,from.z)< -8.95) {
      // A projector viewed against the light is more conspicuous than
      // the same volume seen from the booth, looking along the beam.
      float phase=.014+.337*smoothstep(-.76,1.,ray.z/max(.01,length(ray)));
      c+=vec3(.86,.965,1.1)*show.z*phase*projectorBeam(from,ray);
    }
  } else {
    vec2 inv=mix(vec2(-1.),vec2(1.),step(vec2(0.),ray.xz))/max(vec2(.00001),abs(ray.xz));
    vec2 lower=(vec2(-26.1,-6.2)-from.xz)*inv, upper=(vec2(6.,18.4)-from.xz)*inv;
    vec2 lo=min(lower,upper),hi=max(lower,upper);
    float a=max(0.,max(lo.x,lo.y)),b=min(1.,min(hi.x,hi.y));
    if (a<b) {
      vec3 mid=from+(a+b)*.5*ray;
      vec2 q=abs(mid.xz-vec2(-10.15,5.95))-vec2(9.7,4.6);
      float sun=(1.-smoothstep(.0,5.3,length(max(vec2(0.),q))))*smoothstep(-.2,.8,mid.y);
      float optical=(b-a)*length(ray)*(.00046+sun*(.00129+.0044*smoothstep(5.,10.,mid.y)));
      c=mix(c,vec3(.196,.337,.458)*(1.-dark*.58),1.-exp(-optical));
    }
  }
  return c;
}
`
