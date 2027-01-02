import * as T from 'three'
import type {Porter} from '../story'
import {bodyShadows} from './shadow'
import type {Game} from '../../app/game'
import type {Layer} from '../../app/layer'
import {frame,roomAt} from '../../shared/world'
import {count} from './pattern'

const lightCount=3
const office=frame('L0')
export function lamps(){
  const lights=Array.from({length:lightCount},()=>new T.Vector4())
  const colours=Array.from({length:lightCount},()=>new T.Color())
  const sizes=Array.from({length:lightCount},()=>new T.Vector2(.528,1.126))
  const rank=new Float32Array(lightCount)
  const indices=new Int16Array(lightCount)
  function output(l:Layer['lights'][number],area:Layer,advanced:boolean){
    const circuit=l.circuit??0
    let strength=l.power*area.u.branch.value[circuit]
    if(advanced&&circuit===0&&area.u.copier.value){
      const archive=(1-T.MathUtils.smoothstep(l.x,-5.85,-5.15))*(1-T.MathUtils.smoothstep(l.z,-3.62,-3.2))
      strength*=1-.988*archive*area.u.copier.value
    }
    return strength
  }
  function sample(v:Porter,area?:Layer,g?:Game){
    if(!area){
      for(let i=1;i<lightCount;i++)lights[i].w=0
      lights[0].set(office.ox+v.x-1.41,3.07,v.z+.68,1)
      colours[0].setHex(0xe8eddf)
      return
    }
    const room=roomAt('L0',v.x,v.z)
    rank.fill(0);indices.fill(-1)
    for(let j=0;j<area.lights.length;j++){
      const l=area.lights[j],dx=l.x-v.x,dz=l.z-v.z,r2=dx*dx+dz*dz
      if(r2>53||l.y<2.67||l.transfer||!g&&l.id&&!l.id.startsWith(room+':'))continue
      const strength=(g?output(l,area,true):l.power)/(1.6+r2)
      if(strength<=rank[lightCount-1])continue
      if(g&&!g.rig.line(office.ox+v.x,1.61-.44*v.bend,v.z,office.ox+l.x,l.y,l.z,.035,true))continue
      for(let i=0;i<lightCount;i++)if(strength>rank[i]){
        for(let k=lightCount-1;k>i;k--){rank[k]=rank[k-1];indices[k]=indices[k-1]}
        rank[i]=strength;indices[i]=j
        break
      }
    }
    for(let i=0;i<lightCount;i++){
      const l=area.lights[indices[i]]
      if(!l){lights[i].w=0;continue}
      const weight=g&&i>0?T.MathUtils.smoothstep(rank[i],.052*rank[0],.125*rank[0]):1
      lights[i].set(l.x+office.ox,l.y,l.z,weight*output(l,area,!!g))
      colours[i].setHex(l.color);sizes[i].set(l.w,l.d)
    }
  }
  return {lights,colours,sizes,sample}
}

export const bodyVert=/* glsl */`
attribute vec3 joints,finish;
uniform mat4 bones[${count}];
centroid varying vec3 P,N,q,coat,thread;
void main(){
  mat4 A=bones[int(joints.x)],B=bones[int(joints.y)];
  mat4 skin=A+(B-A)*joints.z;
  vec4 world=modelMatrix*skin*vec4(position,1.);
  P=world.xyz;
  N=normalize(mat3(modelMatrix)*mat3(skin)*normal);
  q=position;coat=finish;thread=vec3(0.,1.,0.);
  if(abs(finish.x-2.)<.4){
    thread=normalize(mat3(modelMatrix)*mat3(skin)*vec3(finish.y,1.,finish.z));
    coat.yz=vec2(.81,.85);
  }
  gl_Position=projectionMatrix*viewMatrix*world;
}`
export const bodyFrag=/* glsl */`
centroid varying vec3 P,N,q,coat,thread;
uniform float level,red,torch,clay;
${bodyShadows}
uniform vec3 head;
float hash(vec2 p){
  vec3 v=fract(p.xyx*vec3(.1031,.1136,.0973));
  v+=dot(v,v.yxz+33.33);
  return fract((v.x+v.y)*v.z);
}
float grain(vec2 p){
  vec2 i=floor(p),s=fract(p);
  s=s*s*(3.-2.*s);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),s.x),
             mix(hash(i+vec2(0.,1.)),hash(i+1.),s.x),s.y);
}
void main(){
  int kind=int(coat.x+.5);
  bool panel=kind>=6;
  bool shirt=kind==0||kind==5||panel;
  bool locks=kind==2;
  vec3 V=normalize(cameraPosition-P);
  vec2 uv=q.xy+q.z*vec2(.839,-.297);
  float fabricPx=length(fwidth(q));
  float fade=1.-smoothstep(.0018,.008,length(fwidth(uv)));
  // A running stitch around the applied pieces. Use the foot of the
  // actual weave and the pitch of the stitch, not distance from camera.
  vec2 panelUV=vec2(fract(coat.x)/.36,coat.y);
  vec2 size=kind==6?vec2(.031,1.08):kind==7?vec2(.097,.161):
            kind==8?vec2(.112,.046):vec2(.114,.133);
  vec2 cut=(.5-abs(panelUV-.5))*size;
  float edge=min(cut.x,cut.y);
  float along=cut.x<cut.y?panelUV.y*size.y:panelUV.x*size.x;
  float pitch=along*225.;
  float footprint=max(.00034,.58*fwidth(edge));
  float resolve=1.-smoothstep(.24,.66,fwidth(pitch));
  float wash=grain(uv*vec2(29.,6.));
  float pool=grain(uv*vec2(83.,24.)+wash*.78);
  float wick=grain(uv*vec2(340.,61.)+wash*2.);
  float speck=grain(uv*440.);
  // Across-comb phase follows the physical strands. Resolve the sparser
  // clumps first, then fade the fine splits as they leave the pixel grid.
  float phase=(coat.x-2.)*11.+.119*sin(q.y*26.)+.037*wick;
  float fibreFootprint=fwidth(phase);
  vec3 axis=normalize(thread);
  float twillFade=1.-smoothstep(.00072,.00195,fabricPx);
  float wet=clamp(wash*.43+pool*.53+.041+fade*(wick-.5)*.44,.0,1.);
  vec3 f=vec3(wick-.5,speck-.5,pool-.5);
  vec3 n=normalize(N+f*vec3(.14,.08,.12)*(.18+.82*fade));
  float rim=pow(1.-min(1.,abs(dot(V,n))),3.);
  vec3 pigment=vec3(.0165,.0186,.0199);
  float film=.061,gloss=.36,silk=1.;
  if(kind==1){
    pigment=vec3(.0197,.0174,.0154);
    vec2 sockets=(vec2(abs(q.x),q.y)-vec2(.049,2.484+q.x*.094))/vec2(.034,.024);
    pigment*=1.-.49*exp(-dot(sockets,sockets));
    // Concentrate shallow folds in the palm and on flexing joints.
    float hand=1.-smoothstep(.855,.952,q.y);
    float pore=grain(q.xz*365.+q.y*vec2(130.,329.));
    float wrinkleField=grain(vec2(q.x-q.z,q.y)*vec2(67.,24.)+.91*wash);
    pigment*=.939+.17*wrinkleField+.20*fade*(pore-.5);
    n=normalize(n+(.24+.76*fade)*.082*vec3(pore-.5,wick-.5,wrinkleField-.5));
    float tendon=grain(vec2(211.*(q.z-.12*q.y),q.y*30.));
    float pad=grain(vec2(q.y*271.,q.z*95.)+tendon*1.6);
    pigment*=1.+hand*(.242*(pad-.5)+.33*(tendon-.5)-.048);
    // Along the hand the material code stores phalanx distance in mm.
    // The keratin sits flush with a darkened cuticle around the edge.
    float mm=clamp((coat.x-.62)*(130./.38),0.,130.);
    float back=clamp((coat.z-.91)/.34,-1.,1.);
    float bed=abs((mm-13.8+.95*(pad-.5))*.1);
    float arc=(1.-back)*(3.84+.81*smoothstep(11.,24.,mm));
    float nailEdge=arc*arc+bed*bed*(mm<13.8?bed*bed:1.);
    float nail=1.-smoothstep(.73,1.32,nailEdge);
    float fold=abs(min(abs(mm-44.+2.37*back),abs(mm-91.+3.78*back))+.89*(pad-.5));
    float wrinkle=1.-smoothstep(.16,1.23,min(fold,abs(fold-3.54-.87*back)));
    float knuckle=1.-smoothstep(3.4,9.,fold);
    // Paired creases fade out on the sides of the joint. Let some colour
    // from the pad show through the plate, except at its worn free edge.
    pigment*=1.-fade*mix(.25,.094,.5+.5*back)*wrinkle*abs(back)+.089*knuckle;
    float cuticle=(1.-smoothstep(.04,.5,abs(nailEdge-1.25)))*fade;
    pigment*=1.-cuticle*(.053+.157*smoothstep(7.,21.,mm));
    float tip=1.-smoothstep(5.6,7.2,mm+1.15*(pad-.5));
    float stria=grain(vec2(q.z*816.+2.*back,q.y*63.)+.24*pad);
    float moon=1.-smoothstep(.024,.19,abs(1.-back)+.022*abs(mm-20.));
    vec3 ivory=mix(pigment,vec3(.049,.041,.031),.365+.34*tip+.18*moon);
    ivory*=.95+.1*wick*fade+.16*(stria-.5)*fade;
    pigment=mix(pigment,ivory,nail);
    film=.043+.041*nail;gloss=.26+.31*nail;
  }else if(locks){
    // Swollen bundles separate into thinner, glossy filaments. Vary the
    // spacing transverse to the grain while the fine thread is resolved.
    float split=grain(vec2(phase*1.93+.48*wash,q.y*5.7));
    float fibre=sin(6.283*(phase+.24*split));
    silk=1.+(fibre*.35+1.04*(split-.5))*(1.-smoothstep(.24,.7,fibreFootprint));
    pigment=vec3(.0063,.0056,.0047)*silk;
    film=.078;gloss=.42;
  }else if(kind==3){
    float welt=smoothstep(.029,.033,q.y)*(1.-smoothstep(.036,.039,q.y));
    float vamp=smoothstep(.037,.052,q.y);
    float fold=abs(q.z+.126+.005*sin(52.*q.x));
    float crease=(1.-smoothstep(.002,.012,fold))*vamp;
    float toe=1.-smoothstep(-.189,-.151,q.z);
    pigment=mix(vec3(.0062,.0054,.0043),vec3(.0105,.0103,.0099),vamp);
    pigment*=1.+.27*welt-.23*crease+.36*toe*wash;
    film=.052+.084*vamp+.045*welt-.031*crease;gloss=.41+.13*toe;
  }else if(kind==4){
    // Rolled horn buttons with two hollow eyes and the thread between.
    vec2 c=vec2(fract(coat.x)/.19-1.,coat.y*2.-1.);
    vec2 hole=vec2(abs(c.x)-.30,c.y);
    float pit=1.-smoothstep(.10,.21,length(hole));
    float loop=(1.-smoothstep(.04,.12,abs(c.y)))*(1.-smoothstep(.26,.39,abs(c.x)));
    float lip=smoothstep(.60,.81,length(c));
    pigment=mix(vec3(.031,.028,.018),vec3(.059,.048,.032),lip);
    pigment=mix(pigment,vec3(.0042,.0049,.0056),pit*(1.-loop));
    pigment=mix(pigment,vec3(.029,.03,.031),loop);
    film=.113*(1.-.71*max(pit,loop));gloss=.67;
  }else if(kind==5){
    pigment*=1.235;
  }else if(panel){
    float seam=(1.-smoothstep(.00034,.001+footprint,abs(edge-.00345)))/(1.+177.*footprint);
    float dash=smoothstep(-.2,.35,sin(6.283*pitch+.52*pool));
    float braid=mix(.53,dash,resolve)*seam;
    float rolled=smoothstep(.0001,.0024,edge);
    float wear=.78+.24*rolled+.54*braid;
    pigment*=wear*(kind==7?.88:1.18);
    film*=1.+.29*braid;
  }
  float ao=panel||kind==4?mix(.50,1.,smoothstep(.38,.90,coat.z)):coat.y;
  float shadow=ao*mix(.62,1.,smoothstep(.05,.31,P.y));
  if(shirt){
    float seam=1.-smoothstep(.003,.045,abs(abs(q.x)-.195));
    float underarm=smoothstep(1.76,2.,q.y)*(1.-smoothstep(2.08,2.18,q.y));
    shadow*=(.73+.25*smoothstep(.036,.19,abs(q.x)))*(1.-.36*seam*underarm);
    pigment*=.67+.33*smoothstep(1.12,1.19,q.y);
    // A damp twill reacts differently across the nap and down a sleeve.
    // The line pairs disappear as soon as a pixel covers more than a yarn.
    float twist=(q.x*.674+q.z*.661)*324.+q.y*228.+.36*wick;
    float fibre=.52*sin(6.283*twist)+.48*sin(6.283*q.y*336.);
    float yarn=twillFade*fade*fibre;
    pigment*=1.+.16*yarn;
    // A folded allowance on the outer panel, topstitched 4 mm in.
    float route=(coat.x-.2)/1.5;
    float arm=smoothstep(.968,.992,q.y)*(1.-smoothstep(2.05,2.108,q.y))*fade;
    float line=1.-smoothstep(.0003,.0025,abs(route));
    float threadEdge=1.-smoothstep(.00014,.0013,abs(route-.004));
    float dash=.74+.26*sin(6.283*(q.y*229.+.031*wick));
    pigment*=1.+arm*(.67*dash*threadEdge-.47*line);
    float shoulder=smoothstep(.174,.231,abs(q.x))*smoothstep(1.96,2.126,q.y);
    film*=(.79+.26*wash+.18*yarn)*(1.-.39*shoulder);
  }
  pigment*=1.11-.58*wet+.146*fade*(speck-.5);
  if(clay>.5){
    n=normalize(N);pigment=vec3(.51);film=.019;gloss=.10;
    rim=pow(1.-min(1.,abs(dot(V,n))),3.);
  }
  vec3 ambient=vec3(.89,.934,.863)*(.33+.23*n.y);
  vec3 tint=mix(vec3(1.),vec3(1.362,.232,.12),red);
  float power=smoothstep(.0,.72,max(lights[0].w,max(lights[1].w,lights[2].w)));
  vec3 bounce=mix(vec3(1.),mix(vec3(1.83,1.644,1.481),vec3(1.794,.688,.342),red),castOn);
  vec3 edgeLight=mix(vec3(.013,.014,.015),vec3(.012,.0063,.0049),red);
  vec3 colour=mix(level,.30+.79*power,castOn)*(ambient*pigment*bounce+edgeLight*rim*coat.z*(locks?.29:.91));
  float shininess=14.+gloss*wet*116.;
  for(int i=0;i<${lightCount};i++){
    if(lights[i].w<=.001)continue;
    vec3 delta=lights[i].xyz-P;
    float r2=max(.17,dot(delta,delta));
    vec3 L=delta*inversesqrt(r2);
    float direct=max(0.,dot(n,L));
    vec3 H=normalize(V+L);
    float d=max(0.,dot(H,n));
    float spec=pow(d,shininess)*(.31+.68*wet)*coat.z;
    // Wet clumps have a broad longitudinal band rather than a point
    // highlight running down a cylindrical tube.
    if(locks){
      float h=dot(axis,H)+.039+.045*(wick-.5);
      float band=pow(max(0.,1.-h*h),19.);
      spec=(spec*.11+band*d*d*silk*.47)*coat.z;
    }
    float occlusion=1.;
    vec3 ahead=head-P;
    float t=max(0.,dot(ahead,L));
    float offset=length(ahead-t*L);
    if(shirt)occlusion*=1.-.88*(1.-smoothstep(.04,.223,offset))*smoothstep(.02,.212,t);
    float e=lights[i].w*occlusion/(1.25+.54*r2);
    if(castOn>.0){
      float visibility=1.-.898*intercepted(i,P);
      float flux=lights[i].w*max(0.,L.y)*4.25/(r2+.177*luminousSize[i].x*luminousSize[i].y);
      e=mix(e,visibility*min(flux,2.26),castOn);
    }
    vec3 shine=vec3((spec+rim*.177)*film*(.28+.72*direct));
    colour+=tint*colours[i]*e*(.97*pigment*direct+shine);
  }
  float cameraLight=torch/(.5+distance(P,cameraPosition));
  float normalLight=max(.0,dot(n,V));
  if(grip.w>.0&&castOn>.0){
    vec3 L=normalize(grip.xyz-P);
    vec3 axis=normalize(vec3(shades[3][0].w,shades[3][1].w,shades[3][2].w));
    float lens=smoothstep(.784,.997,dot(-L,axis));
    float reach=distance(grip.xyz,P);
    float beam=1.67*torch*(lens*lens+.23*lens)/(.99+reach*reach*.6);
    cameraLight=mix(cameraLight,beam*(1.-.661*intercepted(3,P)),castOn*grip.w);
    normalLight=mix(normalLight,max(.0,dot(n,L)),castOn*grip.w);
  }
  colour+=vec3(.836,.91,1.)*cameraLight*(normalLight*1.61*pigment+film*.49*pow(normalLight,28.)*wet*wet);
  gl_FragColor=vec4(colour*shadow,1.);
}`

// A projected contact lobe follows each heel and toe. The broad body
// occlusion is supplied by the receiving floor in the room shader.
export function footShadow(feet:{at:T.Vector4;grade:T.Vector2}[]){
  const ground=new T.PlaneGeometry(1.48,2.22)
  ground.rotateX(-Math.PI/2)
  const ink=new T.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,
    uniforms:{feet:{value:feet.map(f=>f.at)},grade:{value:feet.map(f=>f.grade)}},
    vertexShader:`varying vec2 local;
      void main(){
        local=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 local;
      uniform vec4 feet[2];
      uniform vec2 grade[2];
      float contact(vec4 foot,vec2 slope){
        vec2 d=local-foot.xy;
        float c=cos(foot.w),s=sin(foot.w);
        d=mat2(c,s,-s,c)*d;
        // Recover longitudinal position along the actual pitched tread.
        // The heel can be 58 mm up while the toe still bears weight.
        d.y/=slope.x;
        float h=max(.0,foot.z+clamp(d.y,-.146,.146)*slope.y-.001);
        float v=clamp(d.y/.146,-1.,1.);
        float pinch=exp(-pow(abs(v-.28)/.291,2.));
        float halfWidth=.067*(1.-.089*v-.127*pinch);
        float edge=(length(vec2(d.x/halfWidth,d.y/.146))-1.)*.072;
        float near=1.-smoothstep(-.013,.029+1.42*h,edge);
        vec2 q=vec2(d.x,max(0.,abs(d.y)-.071));
        return .621*near*exp(-42.*h)+.355*exp(-dot(q,q)/(.011+.087*h)-12.*h);
      }
      void main(){
        float shade=1.-(1.-contact(feet[0],grade[0]))*(1.-contact(feet[1],grade[1]));
        gl_FragColor=vec4(.0007,.0005,.0004,shade);
      }`
  })
  const shadow=new T.Mesh(ground,ink)
  shadow.position.y=.0035
  return shadow
}
