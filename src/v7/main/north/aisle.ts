import { rooms } from '../../shared/world'

// Twelve-inch composition tile under the exchange frames. In service
// traffic, shoe soles scuff the old wax. In the protected strips at the
// plinth the yellowed wax retains dust and grease at the butt joints.
// Use the parent tile's measured footprint and the same joint grid.
const r=rooms.pbx
export const exchangeAisle=/* glsl */`
    if(northWing>.5&&m==TILE_ID&&n.y>.99&&atFloor>.99
        &&all(lessThan(abs(p.xz-vec2(${r.x},${r.z})),vec2(${r.w/2},${r.d/2})))){
      vec2 gap=abs(fract(t+.5)-.5)*pitch;
      float detail=1.-smoothstep(.006,.028,max(deriv.x,deriv.y));
      float rubbed=sat(1.47*compaction+.193*wide+.065*fibre);
      float lip=(1.-smoothstep(.0012,.0094,min(gap.x,gap.y)))*detail;
      float aggregate=clamp(1.+.74*(cloud-.45)+.484*wide+.153*fibre,.54,1.28);
      float soil=sat(.45*history.r+.27*lip+.39*joint)*(.924-.4*rubbed);
      float repair=hash(id+11.791);
      vec3 stock=mix(vec3(1.04,.924,.784),vec3(.918,.97,1.),smoothstep(.916,.94,repair));
      color*=stock*aggregate*(.862+.17*variation-.195*rubbed-.648*soil);
      rough=clamp(.305+.174*rubbed+.308*soil+.211*(cloud-.44)+.146*wide,.239,.753);
      gloss*=1.08-.413*rubbed-.428*soil;
    }
`
