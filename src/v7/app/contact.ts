import * as T from 'three'
import {preparePrograms} from './programs'
import {screenVert} from '../../post'
import {value as val} from './finish'
// Reconstruct a normal from the closer neighbours of the camera depth.
// The baked solution carries the long-range shadow. This pass supplies the
// narrow occlusion under rollers, paper edges and other sub-chart detail.
const horizon=/* glsl */`
uniform sampler2D tZ;
uniform vec2 texel,ray;
varying vec2 vUv;
float linearZ(vec2 uv){return 4.032/(126.-125.968*texture2D(tZ,uv).r);}
vec3 pos(vec2 uv){vec2 p=(floor(uv/texel)+.5)*texel;float z=linearZ(p);return vec3((p-.5)*ray,-1.)*z;}
void main(){
  vec2 uv=(gl_FragCoord.xy*2.+.5)*texel;
  vec3 p=pos(uv);
  vec3 l=p-pos(uv-vec2(texel.x,0.)),r=pos(uv+vec2(texel.x,0.))-p;
  vec3 b=p-pos(uv-vec2(0.,texel.y)),t=pos(uv+vec2(0.,texel.y))-p;
  vec3 N=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(t.z)?b:t));
  float d=-p.z,noise=fract(52.982*.9999*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float a=noise*6.2831853;
  vec2 angle=vec2(cos(a),sin(a));
  float amount=0.,closeShadow=0.;
  float fall=smoothstep(14.,32.,d);
  if(fall<1.){
    for(int i=0;i<16;i++){
      float f=(float(i)+.56)*.0625;
      float radius=.012+.234*f*f;
      vec2 v=uv+angle*max(1.24*texel,radius/(ray*d));
      vec3 delta=pos(v)-p;
      float dd=dot(delta,delta);
      float distance=sqrt(max(.0000001,dd));
      float ao=max(0.,dot(delta,N)/distance-.126-.00037/distance);
      float fade=1.-smoothstep(.036,.349,distance);
      amount+=ao*fade;
      angle=mat2(-.73736888,.67549029,-.67549029,-.73736888)*angle;
    }
  }
  // A spoon or a lifted corner of a slip may cover just a few
  // millimetres. Sample a second, much smaller footprint only when the
  // lens resolves it. The camera zoom changes the projected footprint.
  float resolved=1.-smoothstep(.0021,.0092,texel.y*ray.y*d);
  if(resolved>.01){
    for(int i=0;i<10;i++){
      float f=(float(i)+.77)*.1;
      float radius=.0018+.042*f*f;
      vec2 v=uv+angle*max(1.07*texel,radius/(ray*d));
      vec3 delta=pos(v)-p;
      float len=max(.0001,length(delta));
      float cover=max(0.,(dot(delta,N)-.000165)/len-.098);
      closeShadow+=cover*(1.-smoothstep(.013,.068,len));
      angle=mat2(-.73736888,.67549029,-.67549029,-.73736888)*angle;
    }
  }
  float ambient=(1.-1.95*amount/16.*(1.-fall))*(1.-1.14*resolved*closeShadow*.1);
  gl_FragColor=vec4(max(.237,ambient),d,.0,1.);
}`
const composite=/* glsl */`
uniform sampler2D tZ,tColor,tObscurance;
uniform vec2 texel;
uniform float ao;
void main(){
  vec2 uv=gl_FragCoord.xy*texel;
  float z=texture2D(tZ,uv).r;
  vec3 c=texture2D(tColor,uv).rgb;
  if(ao>.5){
    float d=4.032/(126.-125.968*z);
    float total=.0,shadow=.0;
    vec2 offset=fract(gl_FragCoord.xy*.5)-.5;
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
      vec2 k=vec2(float(i),float(j))-offset;
      vec2 a=texture2D(tObscurance,uv+2.*texel*k).rg;
      float diff=(d-a.g)/(.014+.014*d);
      float w=max(.0,1.-.256*dot(k,k))/(1.+diff*diff);
      shadow+=a.r*w;total+=w;
    }
    c*=mix(1.,(shadow+.018)/(total+.018),1.-smoothstep(1.32,2.86,max(c.r,max(c.g,c.b))));
  }
  gl_FragDepth=z;
  gl_FragColor=vec4(c,1.);
}`
export function contacts(renderer:T.WebGLRenderer,src:T.WebGLRenderTarget,low:boolean){
  const ao=!low&&src.texture.type===T.HalfFloatType
  const dst=new T.WebGLRenderTarget(2,2,{type:src.texture.type,depthBuffer:true})
  dst.texture.colorSpace=src.texture.colorSpace
  dst.depthTexture=new T.DepthTexture(2,2)
  const shadow=new T.WebGLRenderTarget(2,2,{type:src.texture.type,depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
  const u={tZ:val(src.depthTexture),tColor:val(src.texture),tObscurance:val(shadow.texture),ao:val(+ao),
    texel:val(new T.Vector2()),ray:val(new T.Vector2())}
  const make=(frag:string,depth=false)=>new T.ShaderMaterial({vertexShader:screenVert,fragmentShader:frag,uniforms:u,
    toneMapped:false,depthWrite:depth,depthTest:depth,depthFunc:T.AlwaysDepth})
  const A=make(horizon),B=make(composite,true),quad=new T.Mesh(new T.PlaneGeometry(2,2),A)
  const lens=new T.OrthographicCamera(-1,1,1,-1,0,1)
  quad.frustumCulled=false
  function draw(cam:T.PerspectiveCamera,water:boolean){
    if(!ao&&!water)return src
    const w=src.width,h=src.height
    dst.setSize(w,h);u.tZ.value=src.depthTexture
    u.texel.value.set(1/w,1/h)
    if(ao){
      shadow.setSize(w>>1,h>>1)
      const m=cam.projectionMatrix.elements
      u.ray.value.set(2/m[0],2/m[5])
      quad.material=A;renderer.setRenderTarget(shadow);renderer.render(quad,lens)
    }
    quad.material=B;renderer.setRenderTarget(dst);renderer.render(quad,lens)
    return dst
  }
  return {draw,
    async warm(){
      const epoch=renderer.properties
      for(const m of ao?[A,B]:[B]){
        if(renderer.properties!==epoch||renderer.getContext().isContextLost())return
        quad.material=m
        renderer.setRenderTarget(src)
        const job=preparePrograms(renderer,quad,lens)
        renderer.setRenderTarget(null)
        await job
      }
    },dispose(){A.dispose();B.dispose();quad.geometry.dispose();dst.dispose();shadow.dispose()}}
}
