import { sun } from './daylight'
import { settings } from '../upper/tenants/settings'

// Round only when writing the four pairs of slab-space contact centres.
const bottles=settings.map(({x,z,ketchup:a,mustard:b})=>
  'vec4('+[x+a[0],z+a[1],x+b[0],z+b[1]].map(v=>v.toFixed(4)).join(',')+')')

// Moving silhouettes and small contacts over the precomputed static solve.
export const occlusion = /* glsl */ `
uniform vec3 leftFoot,rightFoot;
uniform vec2 gait;
float bottleContact() {
  vec4 pair=${settings.slice(0,-1).map(({x},i)=>
    'P.x<'+((x+settings[i+1].x)/2).toFixed(4)+'?'+bottles[i]+':').join('')+bottles.at(-1)};
  vec4 d=P.xzxz-pair;
  float r=sqrt(min(dot(d.xy,d.xy),dot(d.zw,d.zw)));
  // 31 mm foot, 37 mm barrel. A tight contact line inside the softer
  // occlusion under the lip, with no change to the distant table.
  return .49*smoothstep(.026,.041,r)+.29*smoothstep(.029,.064,r)+.22;
}
const vec2 sunOffset=vec2(${-sun.x},${-sun.z});
float shadow(vec2 p,vec2 a,vec2 b,float ra,float rb,float blur) {
  vec2 d=b-a;
  float phase=sat(dot(p-a,d)/max(.00001,dot(d,d)));
  float r=mix(ra,rb,phase);
  return 1.-smoothstep(r-blur,r+blur,length(p-a-d*phase));
}
float footing(vec3 foot) {
  vec2 d=P.xz-foot.xz;
  vec2 local=mat2(gait.x,gait.y,-gait.y,gait.x)*d;
  if(P.y>foot.y+.057)return 0.;
  float lift=max(0.,foot.y-P.y);
  vec2 ext=vec2(.099,.179)+lift*.66;
  vec2 v=local/ext;
  return .84*exp(-dot(v,v)*.88-7.9*lift);
}
float castCart(vec2 d) {
  vec2 box=abs(d-sunOffset*.286)-vec2(.526,.555);
  float plinth=1.-smoothstep(-.037,.06,max(box.x,box.y));
  float body=shadow(d,sunOffset*.33,sunOffset*2.46,.489,.52,.092);
  float head=shadow(d,sunOffset*2.63,sunOffset*3.13,.315,.413,.128);
  vec2 arm=d-sunOffset*2.41;
  // Each copper hand carries a spray. The two flowers sit in front of
  // the shoulders and project back toward the middle of the silhouette.
  float side=arm.x<0.?-1.:1.;
  vec2 shoulder=vec2(side*.43,0.);
  vec2 elbow=vec2(side*.878,.17)-sunOffset*.47;
  vec2 wrist=vec2(side*1.24,.425)+sunOffset*.31;
  float sleeve=shadow(arm,shoulder,elbow,.22,.17,.1);
  float hand=shadow(arm,elbow,wrist,.17,.125,.106);
  float blooms=shadow(arm,wrist,wrist+sunOffset*.27,.099,.241,.132);
  return max(max(plinth,max(body,head)),max(sleeve,max(hand,blooms)));
}
float castHunter(vec2 d) {
  vec2 hips=sunOffset*.966;
  vec2 forward=vec2(gait.y,gait.x);
  float body=shadow(d,hips,sunOffset*1.456+forward*.095,.17,.265,.058);
  float head=shadow(d,sunOffset*1.526+forward*.095,sunOffset*1.737+forward*.16,.131,.159,.061);
  float a=shadow(d,leftFoot.xz-threat.xz+leftFoot.y*sunOffset,hips,.072,.111,.046);
  float b=shadow(d,rightFoot.xz-threat.xz+rightFoot.y*sunOffset,hips,.072,.111,.046);
  return max(max(body,head),max(a,b));
}
uniform vec3 fingertips[2];
// The offscreen teller rests on the stone lip. Keep the tight line
// beneath the fingertips and a much wider shadow under the palm.
// The hand that reaches for the receiver lifts clear of both lobes.
float printHand(vec3 fingertip){
  float h=max(0.,fingertip.y-P.y);
  vec2 d=P.xz-fingertip.xz;
  vec2 tip=vec2(d.x,d.y+.22*d.x)/(.002+h+vec2(.049,.016));
  vec2 palm=(d+vec2(.013,.052))/(.24*h+vec2(.072,.083));
  return .64*exp(-dot(tip,tip)-42.*h)+.61*exp(-dot(palm,palm)-13.*h);
}
vec3 movingShadow(vec3 lux,vec3 n) {
  if(fingertips[0].y>.0 && n.y>.86 && abs(P.y-.965)<.003){
    float shade=max(printHand(fingertips[0]),printHand(fingertips[1]));
    return vec3(1.-min(.962,shade));
  }
  if (n.y<.55 || (upstairs<.5 ? abs(P.y)>.115 : (P.y>1.69 || P.y<-.05)) || (actor.w+threat.w)<.5) return vec3(1.);
  // Only the two roof openings admit a hard, directional beam. A bright
  // shop fitting or a flash near the floor must never cast a sun shadow.
  bool sky=upstairs<.5 && P.z> -8.05 && (P.x>22.75 || (P.x> -27.65 && P.x<7.35));
  float sun=sky?smoothstep(.241,.667,dot(lux,vec3(.241,.673,.086))):0.;
  float shade=0., projection=0.;
  if (actor.w>.5) {
    vec2 d=P.xz-actor.xz;
    if (dot(d,d)<11.1) {
      vec2 at=(abs(d)-vec2(.424,.385))/vec2(.109,.098);
      float chassis=.52*exp(-dot(d,d)*2.37)+.197*exp(-dot(d,d)*.65);
      float wheels=.642*exp(-dot(at,at));
      shade=max(shade,chassis+wheels);
      if (sun>.002) projection=sun*castCart(d);
    }
  }
  if (threat.w>.5) {
    vec2 d=P.xz-threat.xz;
    float r2=dot(d,d);
    if (r2<5.2 && abs(P.y-threat.y)<.49) {
      float ambient=.233*exp(-r2*3.62)+.119*exp(-r2*.87);
      shade=max(shade,ambient*(1.-smoothstep(.1,.49,abs(P.y-threat.y)))+max(footing(leftFoot),footing(rightFoot)));
      if (sun>.002) projection=max(projection,sun*castHunter(d));
    }
  }
  // Remove the warm beam but leave the cool diffuse sky in the penumbra.
  // Ambient visibility still drops below the wheels and grounded soles.
  return (1.-vec3(.827,.793,.712)*projection)*(1.-min(shade,.938));
}
`
