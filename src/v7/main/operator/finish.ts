import {camera,count,head,left,right,torso} from './tailor'
const lighting=/* glsl */`
uniform vec4 origin[3];
uniform vec3 flux[3],fill;
uniform float floorY,vertical,clay;
varying vec3 pos,local,N,light,ink;
varying float finish;
varying vec2 stitch;
`

// The same expression projects the joints into the reflection and the
// shadow pass. Exclude the two ground-contact quads (coating >= 240) when
// building a caster. The enclosing material owns the matrix uniform.
export const skinPosition=/* glsl */`
vec3 skin(int slot){
  mat4 a=bones[slot];
  if(slot==${camera}||uv.x<=.0)return (a*vec4(position,1.)).xyz;
  mat4 b=bones[slot+1];
  vec3 z=normalize(mix(a[2].xyz,b[2].xyz,uv.x));
  float q=position.y-1.;
  return b[3].xyz+b[0].xyz*position.x+z*position.z+a[1].xyz*min(.0,q)+b[1].xyz*max(.0,q);
}
`

export const vertex=/* glsl */`
${lighting}
attribute vec3 pigment;
attribute float coating;
uniform mat4 bones[${count}];
${skinPosition}
vec3 rotate(mat4 m,vec3 n){
  mat3 basis=mat3(m);
  return normalize(basis*(n/max(vec3(.001),vec3(1.,dot(basis[1],basis[1]),1.))));
}
float shade(vec3 centre,vec3 l,float radius,float area){
  vec3 d=centre-pos;
  float t=dot(l,d);
  float edge=radius+max(0.,t)*area;
  return smoothstep(.006,radius,t)*(1.-smoothstep(.35*radius,edge,length(d-t*l)));
}
void main(){
  int slot=int(coating+.5),bone=slot%16;
  mat4 joint=bones[bone];
  finish=float(slot/16);local=position;ink=pigment;
  N=rotate(joint,normal);
  pos=skin(bone);
  stitch=uv;
  if(bone!=${camera}&&uv.x>.0){
    mat4 next=bones[bone+1];
    vec3 z=normalize(mix(joint[2].xyz,next[2].xyz,uv.x));
    vec3 y=normalize(cross(z,next[0].xyz));
    N=normalize(next[0].xyz*normal.x+y*normal.y/max(.001,length(joint[1].xyz))+z*normal.z);
  }
  mat4 rig=bones[${camera}];
  vec3 eye=rig[3].xyz+rig[2].xyz*.128;
  vec3 brow=bones[${head}][3].xyz+bones[${head}][1].xyz*.059;
  vec3 armL=bones[${left+1}][3].xyz+bones[${left+1}][1].xyz*.49;
  vec3 armR=bones[${right+1}][3].xyz+bones[${right+1}][1].xyz*.49;
  bool digit=finish>13.5&&finish<14.5;
  bool flesh=finish>2.5&&finish<3.5||digit;
  float ambient=.693+.39*N.y+.17*max(0.,N.x);
  if(bone==${head}){
    ambient*=.67+.33*smoothstep(-.035,.043,local.y);
    if(flesh)ambient*=.72;
  }
  if(bone==${torso}){
    float open=min(length(pos-armL),length(pos-armR));
    ambient*=.59+.41*smoothstep(.08,.42,length(pos-eye));
    ambient*=.58+.42*smoothstep(.06,.39,open);
    ambient*=.48+.52*smoothstep(.12,.36,length(pos-brow));
  }
  if(bone==${camera}&&flesh){
    float grip=1.-smoothstep(.044,.109,length(local.xy));
    ambient*=1.-.56*grip;
    ambient*=.79+.21*smoothstep(.045,.092,abs(local.x));
    ambient*=1.-.36*(1.-smoothstep(.052,.081,abs(local.y)))*smoothstep(.05,.13,local.z);
  }
  if(bone!=${camera}&&bone!=${head}&&bone!=${torso}){
    vec3 chest=bones[${torso}][3].xyz+.572*bones[${torso}][1].xyz;
    ambient*=.54+.46*smoothstep(.134,.351,length(pos-chest));
    ambient*=.67+.33*smoothstep(.114,.29,length(pos-eye));
  }
  light=fill*max(.172,ambient);
  for(int i=0;i<3;i++){
    vec3 beam=origin[i].xyz-pos;
    float radius=origin[i].w;
    float range=max(.001,dot(beam,beam));
    vec3 l=beam*inversesqrt(range);
    float wrap=flesh?.21:.16;
    float incidence=max(0.,(dot(N,l)+wrap)/(1.+wrap));
    float penumbra=.082+1.21*sqrt(radius/range);
    float occlusion=0.;
    if(bone!=${camera}||flesh){
      occlusion=shade(eye,l,.112,penumbra);
      if(bone==${head}){
        if(local.y<.039)occlusion=max(occlusion,shade(brow-bones[${head}][2].xyz*.087,l,.092,penumbra));
      }else{
        occlusion=max(occlusion,shade(brow,l,.13,penumbra));
      }
      if(bone==${torso}||bone==${head}){
        occlusion=max(occlusion,shade(armL,l,.104,penumbra));
        occlusion=max(occlusion,shade(armR,l,.104,penumbra));
      }
    }
    light+=flux[i]*(incidence*(1.-.92*occlusion)/(range+radius));
  }
  light*=(digit?1.:uv.y)*(.46+.54*smoothstep(.017,.37,pos.y-floorY));
  gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
}
`

export const fragment=/* glsl */`
${lighting}
uniform mat4 bones[${count}];
float band(float f,float w,float aa){return 1.-smoothstep(w-aa,w+aa,abs(f));}
// Filter a diagonal weave when individual threads pass below the pixel
// footprint, retaining only the broader grain of the twill.
float thread(vec3 p,vec3 axis){
  float x=dot(p,axis);
  return sin(x)*(1.-smoothstep(.7,3.8,fwidth(x)));
}
vec3 lens(){
  vec2 p=local.xy/.039;
  float r=length(p);
  float aa=clamp(fwidth(r)*.69,.009,.13);
  // A stopped-down entrance pupil, two coating returns and a recessed
  // retaining ring. Keep the entrance pupil dark even at grazing angles.
  float angular=cos(7.*atan(p.y,p.x));
  float stop=r*(1.+.047*angular);
  vec3 base=vec3(.0011,.0014,.0017)+vec3(.004,.006,.006)*smoothstep(.19,.76,r);
  base*=.61+.39*smoothstep(.25-aa,.25+aa,stop);
  base+=vec3(.008,.012,.012)*band(r-.39,.006,aa);
  base+=vec3(.004,.006,.009)*band(r-.669,.014,aa);
  base*=1.-.88*smoothstep(.737-aa,.778+aa,r);
  base+=vec3(.032,.026,.019)*band(r-.90,.009,aa);
  mat3 basis=mat3(bones[${camera}]);
  vec3 eye=normalize(cameraPosition-pos);
  for(int i=0;i<3;i++){
    vec3 l=origin[i].xyz-pos;
    float r2=max(.001,dot(l,l));
    vec3 H=normalize(eye+normalize(l))*basis;
    vec2 q=H.xy*1.057;
    float size=.055+.89*sqrt(origin[i].w/r2);
    vec2 a=p-q;
    a.y+=a.x*.16;
    float el=length(a*vec2(.67,1.48));
    vec3 c=flux[i]/(r2+origin[i].w);
    float first=band(el,size,aa+.018);
    float second=band(length(p+.57*q),size*.68,aa+.041);
    base+=c*(vec3(1.27,1.68,1.74)*first+vec3(.19,.106,.244)*second)*(1.-smoothstep(.62,.74,r));
  }
  // The curved front element returns the ceiling toward its upper rim.
  float hood=1.-smoothstep(.63,.768,r);
  vec3 ray=normalize(vec3(p,-.68));
  float horizon=dot(basis*ray,vec3(0.,1.,0.));
  float stripe=smoothstep(.145,.49,horizon)*(1.-smoothstep(.46,.67,horizon));
  base+=hood*vec3(.057,.097,.151)*fill*(.16+1.37*stripe);
  return base;
}
void main(){
  if(finish>14.5){
    if(vertical<.5||pos.y-floorY>.032)discard;
    vec2 d=vec2(local.x*.1,(local.z+.048)*.042)*163.;
    float shadow=exp(-dot(d,d))*(1.-smoothstep(.003,.033,pos.y-floorY));
    if(shadow<.008)discard;
    gl_FragColor=vec4(.002,.002,.001,.79*shadow);
    return;
  }
  vec3 n=normalize(N),v=normalize(cameraPosition-pos);
  float edge=1.-max(0.,dot(n,v));
  vec3 albedo=ink;
  float sheen=.009,focus=16.;
  if(finish<2.5){
    float seam=sin(dot(local,vec3(41.,15.,23.)));
    float tension=sin(32.*local.y+19.*local.x+1.43*seam);
    float grain=sin(dot(local,vec3(213.,17.,99.)));
    float weave=thread(local,vec3(1146.,-333.,523.));
    float warp=thread(local,vec3(793.,287.,721.));
    albedo*=.942+.063*seam+.052*tension+.034*grain+.038*weave+.021*warp;
    if(finish>1.5){
      float y=local.y;
      float aa=clamp(fwidth(y),.005,.073);
      float join=band(y-.722+local.x*.532,.009,aa);
      float hem=band(y-.764+local.x*.537,.004,aa);
      float stress=band(y-.516-local.x*.853+.016*seam,.032,aa+.02);
      float tuck=band(y-.302+.486*local.z+.021*tension,.042,aa+.038);
      albedo*=1.-.22*join-.16*hem-.068*stress-.061*tuck;
    }
    if(finish>.5&&finish<1.5&&local.z<0.){
      float x=local.x,y=local.y;
      float aa=clamp(fwidth(x)*.87,.001,.03);
      float dart=band(abs(x)-.145,.052,aa)*band(y-.118-abs(x)*.66,.017,aa*2.);
      float yoke=band(y-.725+.163*abs(x),.011,aa*2.);
      float welt=band(abs(x)-.014,.0028,aa);
      albedo*=1.-.38*dart-.31*yoke-.283*welt;
      albedo*=.59+.41*smoothstep(-.19,-.082,y);
    }
  }else if(finish<3.5){
    albedo*=vec3(.96,1.,1.023);
    sheen=.018;focus=19.;
  }else if(finish<4.5)albedo*=.62;
  else if(finish>6.5&&finish<7.5&&clay<.5){
    gl_FragColor=vec4(lens(),1.);
    return;
  }else if(finish<6.5||finish>10.5&&finish<11.5){
    sheen=finish<5.5?.034:.126;
    if(finish<5.5){
      float edgeLight=pow(1.-abs(dot(v,n)),2.);
      albedo+=vec3(.022,.027,.032)*edgeLight;
    }
    focus=finish<5.5?44.:73.;
  }else if(finish>8.5&&finish<9.5){
    sheen=.027;focus=29.;
  }else if(finish>13.5){
    float x=stitch.x+.043*(1.-stitch.y),dorsal=stitch.y;
    float aa=clamp(fwidth(x)*.61,.006,.16);
    float crease=band(x-.365,.015,aa)+band(x-.608,.009,aa)+.44*band(x-.656,.007,aa);
    float rim=band(x-.842,.109,aa);
    float bed=rim*smoothstep(.794,.933,dorsal);
    float cuticle=band(x-.738,.011,aa)*smoothstep(.772,.89,dorsal);
    albedo*=1.-.134*crease-.146*cuticle;
    albedo=mix(albedo,albedo*vec3(1.16,1.235,1.298)+.008,bed);
    sheen=.015+.033*bed;
    focus=24.;
  }else if(finish>12.5){
    float rib=sin(254.*local.y+67.*local.x);
    albedo*=.93+.05*rib;
  }
  if(clay>.5){
    albedo=vec3(.42);
    sheen=.004;
  }
  vec3 reflection=vec3(0.);
  for(int i=0;i<2;i++){
    vec3 l=origin[i].xyz-pos;
    float r2=max(.01,dot(l,l));
    vec3 h=normalize(v+normalize(l));
    float lob=pow(max(0.,dot(n,h)),focus);
    reflection+=(flux[i]/(r2+origin[i].w))*lob;
  }
  vec3 c=albedo*light+sheen*(.98*edge*edge*fill+.91*reflection)*smoothstep(.001,.147,light.g);
  if(finish>7.5&&finish<8.5&&clay<.5)c+=vec3(.49,.036,.009);
  gl_FragColor=vec4(c,1.);
}
`
