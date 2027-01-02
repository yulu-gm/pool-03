// A light-field record is RG = (lamp ID, direct fraction), BA =
// (second ID, fraction + 1). Decode before interpolation. A light behind
// an opaque partition has no weight at the receiver.
import * as T from 'three'
export function practicalUniforms(fallback:T.Texture){
  const slot=()=>({value:Array.from({length:4},()=>new T.Vector3())})
  return {
    tWalk:{value:fallback},nearCentre:{value:new T.Vector4()},
    nearID:{value:new T.Vector4()},nearFade:{value:new T.Vector4()},
    nearPV:{value:Array.from({length:4},()=>new T.Matrix4())},
    acrossLamp:slot(),alongLamp:slot()
  }
}

export const localShadows=/* glsl */`
uniform highp sampler2D tWalk;
uniform vec4 nearCentre,nearID,nearFade;
uniform mat4 nearPV[4];
uniform vec3 acrossLamp[4],alongLamp[4];
vec4 lampPart(ivec2 st){
  vec4 raw=floor(.5+255.*texelFetch(tGloss,ivec2(min(511,st.x),max(0,st.y)),0));
  vec4 a=1.-min(abs(abs(nearID)-raw.r),vec4(1.));
  vec4 b=1.-min(abs(abs(nearID)-raw.b),vec4(1.));
  return (a*raw.g+b*(raw.a-1.))*(1./63.);
}
vec4 lampWeights(){
  vec2 q=recordUV-.5;
  ivec2 start=ivec2(floor(q));
  start.y=int(nearCentre.w)-1-start.y;
  vec2 f=fract(q);
  vec4 r0=mix(lampPart(start),lampPart(start+ivec2(1,0)),f.x);
  vec4 r1=mix(lampPart(start+ivec2(0,-1)),lampPart(start+ivec2(1,-1)),f.x);
  return mix(r0,r1,f.y)*nearFade;
}
float walkDepth(vec2 pair){
  return 8.*(1.-pair.x/max(.004,pair.y));
}
float walkShade(int i,vec3 p){
  vec4 clip=nearPV[i]*vec4(p,1.);
  if(clip.w<.12||clip.w>=7.89)return .0;
  vec2 s=clip.xy/clip.w;
  float edge=max(abs(s.x),abs(s.y));
  if(edge>.944)return .0;
  vec2 centre=vec2(float(i&1),float(i>>1))*.5+.25;
  vec2 uv=centre+.25*s;
  vec2 blocker=textureLod(tWalk,uv,3.87).rg;
  vec2 core=textureLod(tWalk,uv,1.3).rg;
  float support=smoothstep(.012,.195,blocker.y+core.y);
  if(support<.001)return .0;
  float depth=walkDepth(blocker+core*.61);
  // Project the two halves of the actual luminous aperture. Penumbra
  // width grows with blocker/receiver separation, including the long
  // axis of a fluorescent strip at grazing angles.
  float scale=.25*max(.0,1./max(.269,depth)-1./clip.w);
  vec2 a=(acrossLamp[i].xy-s*acrossLamp[i].z)*scale;
  vec2 b=(alongLamp[i].xy-s*alongLamp[i].z)*scale;
  float r=max(length(a),length(b));
  float ext=max(.0,min(.068,(1.-edge)*.116-.009))/(r+.00001);
  vec2 u=a*min(ext,.54),v=b*min(ext,.54);
  float lod=clamp(log2(max(1.,r*316.)),.0,4.);
  vec2 body=textureLod(tWalk,uv,lod).rg*1.32;
  body+=textureLod(tWalk,uv+u+v,lod).rg+textureLod(tWalk,uv-u-v,lod).rg;
  body+=textureLod(tWalk,uv+u-v,lod).rg+textureLod(tWalk,uv-u+v,lod).rg;
  body*=1./5.32;
  float intercept=smoothstep(.022,.072,clip.w-walkDepth(body));
  return body.y*intercept*support*(1.-smoothstep(.657,.94,edge));
}
vec2 walkedLight(vec3 w){
  vec3 d=w-nearCentre.xyz;
  float r=dot(d,d);
  if(nearCentre.w<=.0||recordUV.x<.5||r>21.)return vec2(.0);
  vec4 visible=lampWeights();
  vec2 covered=vec2(.0);
  for(int i=0;i<4;i++){
    if(visible[i]>.001){
      float blocked=visible[i]*walkShade(i,w);
      // Negative IDs indicate emergency lights stored in the alpha bank.
      if(nearID[i]<.0)covered.y+=blocked;else covered.x+=blocked;
    }
  }
  return min(vec2(.906),covered)*(1.-smoothstep(11.,21.,r));
}
`
