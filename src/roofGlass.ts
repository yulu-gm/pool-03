import { court, roofPitch } from './courtLayout'
// Match the centre of the solar disc in the offline solve. Evaluate
// the two rows of glazing bars at their own heights for the dust pass.
export const roofGlass = /* glsl */ `
const vec2 redirect=vec2(${court.sun[0]},${court.sun[2]})/${court.sun[1]};
float roofBand(vec3 p){
  float h=max(26.67-p.y,.0);
  vec2 q=p.xz-vec2(15.45,35.32)+redirect*h;
  float blur=.019+.0053*h;
  vec2 margin=vec2(5.29,5.38)-abs(q);
  float band=smoothstep(-blur,blur,min(margin.x,margin.y));
  vec2 pitch=vec2(${roofPitch.join(',')});
  vec2 x=q-redirect*vec2(.284,.179);
  vec2 d=abs(fract(x/pitch+.5)-.5)*pitch;
  band*=smoothstep(.065-blur,.069+blur,min(d.x,d.y));
  if(p.y<23.89){
    vec2 roof=q-redirect*2.777;
    float joist=min(abs(abs(roof.x)-4.696),abs(abs(roof.x)-2.895));
    band*=smoothstep(.097-blur,.102+blur,joist);
  }
  if(p.y<8.16){
    // U-shaped maintenance walkway, including the open centre.
    float d=8.16-p.y;
    vec2 deck=p.xz+d*redirect;
    float rail=.036+.038*d;
    vec2 span=vec2(5.07,1.335)-abs(deck-vec2(15.45,35.505));
    vec2 leg=vec2(1.122,2.13)-abs(vec2(abs(deck.x-15.45)-3.95,deck.y-32.05));
    float slab=max(min(span.x,span.y),min(leg.x,leg.y));
    band*=1.-smoothstep(-rail,rail,slab)*smoothstep(.0,.076,d);
  }
  return band;
}
`
