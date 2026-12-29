// The west strip of the atrium roof is prismatic glass. Like the louvres,
// it redirects the low morning sun down the well. Evaluate it in the roof
// plane even for suspended dust, independently of the view and exposure.
export const roofGlass = /* glsl */ `
const vec2 redirect=vec2(-.246,-.271);
float roofBand(vec3 p){
  float h=max(26.35-p.y,.0);
  vec2 q=p.xz-vec2(15.45,35.32)+redirect*h;
  float blur=.042+.0085*h;
  vec2 margin=vec2(2.426,3.633)-abs(q+vec2(2.426,.0));
  float band=smoothstep(-blur,blur,min(margin.x,margin.y));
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
