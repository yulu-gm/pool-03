import {Color} from 'three'
import {edge,lensGain,pendants,ribLamps} from './fixtures04'

const rack=ribLamps.flat(),start=rack[0]
// Linear exitance at the lens. These are the exact same powers, colours
// and branch states used for the lights and for their baked spill.
function lit(lamp: {power:number,color:number}){
  const rgb=new Color(lamp.color).multiplyScalar((1-2*edge)*lensGain*lamp.power)
  return 'vec3('+rgb.toArray().map(v=>v.toFixed(4)).join(',')+')'
}

const mounting=pendants.map(lamp=>{
  const h=lamp.y-.136
  return 'flux+='+lit(lamp)+'*branch[0]*lens04(p.xz+'+h.toFixed(3)+'*v-vec2('+lamp.x+','+lamp.z+'),vec2(.607,.097),cone*'+(h*h).toFixed(3)+');'
}).join('\n      ')

// The wet deck and the high walls use the same rack. The reflection vector
// is in room space, so a left/right mirror in the P frame costs no pass.
export const washOptics=/* glsl */`
float lens04(vec2 offset,vec2 size,vec2 cone){
  vec2 x=offset+size,y=offset-size;
  vec2 pair=.5*(x*inversesqrt(x*x+cone)-y*inversesqrt(y*y+cone));
  return pair.x*pair.y;
}
float crossing04(vec2 p,vec2 inv,vec2 centre,vec2 span,float top){
  vec2 a=(centre-p)*inv,b=abs(span*inv);
  vec2 entry=a-b,exitAt=a+b;
  float begin=max(.0,max(entry.x,entry.y)),end=min(top,min(exitAt.x,exitAt.y));
  return smoothstep(-.024,.028,end-begin);
}
vec3 return04(vec3 p,vec3 R,float rough){
  float dy=max(.067,R.y);
  vec2 v=R.xz/dy;
  float path=1.;
  bool floor04=p.y<.1;
  if(floor04){
    vec2 inv=1./mix(min(v,vec2(-.001)),max(v,vec2(.001)),step(vec2(.0),v));
    // Test the first two metres of the reflected ray against both banks,
    // the pump and the row of seats. Open space under the seat stays open.
    vec2 seat=abs(p.xz+.492*v-vec2(1.011,11.66))-vec2(4.2,.324);
    path=smoothstep(-.084,.09,max(seat.x,seat.y));
    path*=1.-crossing04(p.xz,inv,vec2(.75,8.18),vec2(3.49,.48),1.98);
    path*=1.-crossing04(p.xz,inv,vec2(.75,14.86),vec2(3.49,.48),1.98);
    path*=1.-crossing04(p.xz,inv,vec2(8.77,9.179),vec2(.695,.34),1.19);
    path*=1.-crossing04(p.xz,inv,vec2(8.77,9.52),vec2(.73,.70),.242);
    if(path<.002)return vec3(.0);
  }
  // An integrated lens footprint widens along the direction of travel.
  float width=max(.009,rough*rough);
  vec3 flux=vec3(.0);
  if(quality>.4){
    vec2 cone=(1.+v*v)*(width*width/(dy*dy));
    float height=${(start.y-.136).toFixed(3)}-p.y;
    vec2 hit=p.xz+height*v;
    vec2 first=vec2(${start.x},${start.z}),pitch=vec2(${(ribLamps[1][0].x-start.x).toFixed(3)},${(rack[1].z-start.z).toFixed(3)});
    vec2 group=clamp(floor((hit-first)/pitch+.5),vec2(.0),vec2(3.,2.));
    int key=int(3.*group.x+group.y);
    const vec3 rack[12]=vec3[12](${rack.map(lit).join(',')});
    flux=rack[key]*lens04(hit-first-pitch*group,vec2(.097,.607),cone*(height*height));
    flux*=key==${rack.findIndex(l=>l.circuit===7)}?branch[7]:branch[0];
    if(floor04){
      ${mounting}
    }
    flux*=smoothstep(.083,.29,R.y);
  }
  // Clip the distant diffuse return of 03 to both reveals of the arch.
  // The far face vanishes first when viewed from the side aisle.
  if(floor04&&R.x>.14){
    vec2 sight=R.zy/R.x;
    vec2 a=vec2(p.z-11.52,-1.72)+(14.2895-p.x)*sight;
    vec2 b=a+.461*sight;
    float r=max(length(vec2(a.x,max(.0,a.y))),length(vec2(b.x,max(.0,b.y))));
    float blur=.031+width*(14.76-p.x)/R.x;
    float gap=1.-smoothstep(1.04-blur,1.04+blur,r);
    // Linear radiance of the far tiles and soffit sampled through 04
    // before auto exposure. The 03 side pier masks the brighter return.
    vec2 outer=vec2(p.z-11.7548,-1.854)+(16.285-p.x)*sight;
    float radius=length(vec2(outer.x,1.007*max(.0,outer.y)));
    float open=1.-smoothstep(1.897-blur,1.897+blur,radius);
    vec3 hall=mix(vec3(.089,.142,.158),vec3(.151,.241,.263),open*smoothstep(.137,.269,sight.y));
    flux+=hall*gap*smoothstep(.046,.195,R.y)*branch[8];
  }
  return flux*path;
}
`
export const washFilm=/* glsl */`
  if(basin==1.&&p.x<14.43&&p.x> -5.63&&p.z>5.85&&p.z<17.14&&clay<.5){
    if(m==TILE_ID&&abs(p.y)<.001&&N.y>.98){
      float coat=smoothstep(.1,.87,puddle);
      float fresnel=.022+.71*pow(1.-NoV,5.);
      float joint04=1.-smoothstep(.18,.4,rough);
      if(quality>.4)directSpec*=.31;
      if(coat>.04&&joint04>.01&&(quality>.4||R.x>.14)){
        vec3 returnFlux=return04(p,R,.87*rough);
        shine+=returnFlux*fresnel*coat*joint04;
      }
    }else if(quality>.4&&m==POOLTILE_ID&&p.y>1.98&&p.y<3.75&&abs(N.y)<.08&&R.y>.08){
      // Above locker height, the roof strip is visible directly to the
      // glazed return. The rough grout broadens and suppresses it.
      float side=smoothstep(1.98,2.26,p.y)*(1.-smoothstep(3.51,3.75,p.y));
      vec3 lens=return04(p,R,max(.163,.71*rough));
      shine+=lens*(.038+.48*rim)*side;
      directSpec*=1.-.46*side;
    }
  }
`
