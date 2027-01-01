import { sun } from './daylight'

// Evaluate just the moving silhouettes over the precomputed static solve.
export const occlusion = /* glsl */ `
uniform vec3 leftFoot,rightFoot;
uniform vec2 gait;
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
vec3 movingShadow(vec3 lux,vec3 n) {
  if (n.y<.55 || abs(P.y)>.115 || (actor.w+threat.w)<.5) return vec3(1.);
  // Only the two roof openings admit a hard, directional beam. A bright
  // shop fitting or a flash near the floor must never cast a sun shadow.
  bool sky=P.z> -8.05 && (P.x>22.75 || (P.x> -27.65 && P.x<7.35));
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
    if (r2<5.2) {
      float ambient=.233*exp(-r2*3.62)+.119*exp(-r2*.87);
      shade=max(shade,ambient+max(footing(leftFoot),footing(rightFoot)));
      if (sun>.002) projection=max(projection,sun*castHunter(d));
    }
  }
  // Remove the warm beam but leave the cool diffuse sky in the penumbra.
  // Ambient visibility still drops below the wheels and grounded soles.
  return (1.-vec3(.827,.793,.712)*projection)*(1.-min(shade,.938));
}
`
