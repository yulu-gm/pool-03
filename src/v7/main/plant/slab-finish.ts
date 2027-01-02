// Per-pixel finishing on the industrial floors only. No additional render
// pass, light lists or image maps. Every cut is dimensioned in local metres.
import {vinyl} from './resilient'
export const slabFinish=/* glsl */`
  if(m==CONCRETE_ID){
    vec2 ground=p.xz,px=abs(dx.xz)+abs(dy.xz);
    bool bay=ground.x<0.,ramp=ground.y>5.95;
    // The existing black rubber joints divide the gallery and parking
    // slab in one direction. The narrow saw cuts cross them at the pier
    // centres. In the loading aisle they meet the line of the two grates.
    vec2 pitch=bay?vec2(5.14,100.):ramp?vec2(5.23,3.75):vec2(100.,5.68);
    vec2 origin=bay?vec2(-22.5,31.):ramp?vec2(3.09,9.32):vec2(64.,.35);
    vec2 grid=(ground-origin)/pitch;
    float cut=max(stripe(grid.x,.0038/pitch.x,px.x/pitch.x),stripe(grid.y,.0038/pitch.y,px.y/pitch.y));
    vec2 rim=(.5-abs(fract(grid)-.5))*pitch;
    float gap=min(rim.x,rim.y);
    // Behind the two nosings, the drop seal seats directly on a
    // continuous strip of concrete. Both saw cuts stop under the steel.
    float sill=(1.-smoothstep(.046,.097,abs(ground.x)))*step(8.69,ground.y);
    cut*=1.-sill;
    // The aggregate is exposed beside the cut. A capillary tide line
    // and putty residue remain when a patch of slab has dried again.
    vec3 tooth=textureGrad(tNoise,ground*.224+.419,dx.xz*.224,dy.xz*.224).rgb-.5;
    float lip=(1.-sill)*(1.-smoothstep(.003,max(.006,.019+.049*tooth.r+.016*wide),gap));
    vec3 stone=textureGrad(tWall,ground*.329,dx.xz*.329,dy.xz*.329).rgb;
    // The wall aggregate has no tile seams. Let a longer wavelength
    // control the ponding, and resolve the capillary front separately.
    float crown=grainAt(ground*.006+.406,dx.xz*.006,dy.xz*.006);
    float relief=.716*wide+.223*tooth.r+.114*fibre+.801*crown;
    float tread=sat(compaction*(1.17-.26*relief));
    float depth=history.b-.45-.367*relief-.095*cut-.091*tread;
    float spread=.016+.577*min(.15,px.x+px.y);
    float wet=smoothstep(-spread,spread+.019,depth);
    float damp=smoothstep(-.289,.022,depth);
    float halo=1.-smoothstep(.012,.068+spread,abs(depth+.108));
    float polish=sat(.296+tread+.664*damp-.55*wide);
    vec3 mortar=mix(vec3(.77,.742,.687),vec3(.239,.171,.116),.41+.446*tooth.b);
    float holes=smoothstep(.215,.444,fibre+.216*wide)*smoothstep(.057,.19,tooth.r);
    color*=max(.368,.998+.416*wide+.113*fibre+.122*tooth.b+.51*(stone.r-.72)-.227*holes+
      .068*(hash(floor(grid))-.5)-.353*tread-.167*damp-.219*wet);
    color=mix(color,mortar,.073*halo+.071*lip);
    color*=1.-.613*cut-.24*lip-.42*sill;
    rough=mix(.381,.153,polish)+.101*wide-.051*tooth.b;
    rough=mix(clamp(rough,.143,.524),.072+.025*tooth.r,wet)+.29*cut;
    gloss=(1.04+.914*polish+.85*wet)*(1.-cut*.874);
    microBump=mix(.048-.024*polish,.006,wet);
    slope+=tooth.yz*mix(.039,.0093,wet);
    puddle=0.;
  }
  if(m==VINYL_ID){
    // VCT and the replacement patches use the same 12-inch datum in
    // each room. Seams cut through the wax. Buffing reaches joints only
    // after the tile crowns and the turn at the panel have been worn.
    vec2 board=(p.xz-vec2(sign(p.x)*${vinyl.x},${vinyl.z}))/${vinyl.pitch};
    vec2 pixel=(abs(dx.xz)+abs(dy.xz))/${vinyl.pitch};
    float join=max(stripe(board.x,${vinyl.joint/(2*vinyl.pitch)},pixel.x),stripe(board.y,${vinyl.joint/(2*vinyl.pitch)},pixel.y));
    vec2 code=floor(board);
    float batch=hash(code)-.5;
    vec2 scale=hash(code+.327)<.5?vec2(.513,.053):vec2(.053,.513);
    float chips=grainAt((p.xz+code*.029)*scale,dx.xz*scale,dy.xz*scale);
    float polish=sat(.721+.272*batch+.146*chips-.712*compaction-.57*history.r);
    color*=max(.41,.93+.196*wide+.184*chips+.145*batch-.229*compaction-.522*join);
    rough=.458-.264*polish+.163*wide+.148*chips+.194*join;
    gloss=.694+1.019*polish;
    microBump=.027-.014*polish;
  }
`
