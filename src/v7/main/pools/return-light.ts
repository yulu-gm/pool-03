// All dimensions below are in P−1 metres. The third maintenance door
// faces -X, so Z runs from hinge to strike. Share the actual inner widths
// and the front plane of the gap between the model and its illumination.
export const gap08={
  x:-5.24,z:-40.66,reveal:.129,
  edge:.653,frame:.665,foot:.029,top:2.371,head:2.382,
  tint:0xffae61,output:3.5625
}
const g=gap08
const k=(v:number)=>v.toFixed(5)
const output=(shift:number)=>k(g.output*(((g.tint>>shift)&255)/255)**2.2)
// Narrow slot light, integrated along the sill. An infinite line against
// a diffuse perpendicular receiver gives half the cosine difference of
// its two edges. Fade the finite ends over the same range as the light.
export const returnLight=/* glsl */`
  if(gate08>=.5&&abs(p.z-(${k(g.z)}))<1.72&&p.x<${k(g.x-g.reveal)}&&p.x>${k(g.x-g.reveal-1.55)}&&p.y>=-.001&&p.y<${k(g.head+.075)}){
    float d=${k(g.x-g.reveal)}-p.x, x=p.z-(${k(g.z)}), w=${k(g.frame)};
    vec3 tint08=vec3(${output(16)},${output(8)},${output(0)});
    float reach08=(1.-smoothstep(.96,1.55,d))*(1.-smoothstep(1.09,1.72,abs(x)));
    vec2 sideGap=vec2(abs(x)-w,abs(x)-${k(g.edge)});
    vec2 k08=d*inversesqrt(sideGap*sideGap+d*d+.000006);
    float sideLight=.5*max(0.,(k08.x-k08.y)*sign(x)*-n.z);
    float leak=sideLight*(1.-smoothstep(${k(g.head)},${k(g.head+.075)},p.y));
    if(p.y<.033&&n.y>.5){
      float a0=max(.0,.002-p.y), a1=max(a0,${k(g.foot)}-p.y);
      vec2 ends=tail(vec2(w-x,w+x),d*d+.00012);
      float spread=.5*(ends.x+ends.y);
      float core=.5*d*(inversesqrt(a0*a0+d*d+.000006)-inversesqrt(a1*a1+d*d+.000006));
      vec2 s=vec2(x-w+.006,x+w-.006);
      vec2 jamb=vec2(.003*d)/(d*d+s*s+.00019);
      leak+=(core*spread+jamb.x+jamb.y)*n.y;
      // The same undercut glances off the damp ceramic. Integrate its
      // rectangular image over the angular footprint of the rough lobe.
      vec3 ray=reflect(-V,n);
      float t=d/max(.055,ray.x);
      vec2 hit=vec2(x+t*ray.z,p.y+t*ray.y-${k((g.foot+.002)*.5)});
      vec2 size=vec2(w,${k((g.foot-.002)*.5)});
      float b=max(.008,t*rough*rough*.86);
      vec2 response=.5*(tail(hit+size,b*b)-tail(hit-size,b*b));
      directSpec+=reach08*tint08*response.x*response.y*(.039+.32*rim)*smoothstep(.06,.3,ray.x);
    }
    light+=tint08*leak*reach08;
  }
`
