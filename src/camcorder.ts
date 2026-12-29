// Four texels hold the meter and motor state entirely on the GPU. 0 is the
// image control word, 1 the iris and amplifier, 2 the focus drive, and 3 the
// measured target / confidence. The latter also supports offline camera tests.
export const autoControl = /* glsl */ `
uniform sampler2D source,history,tDepth,detail;
uniform vec2 clipZ;
uniform float dt,video,scaleEV,resetMeter,zoomPower;
float luma(vec3 c){return dot(c,vec3(.244,.672,.084));}
vec2 drive(float pos,float v,float goal,float hz,float damping,float t){
  // Closed form of a damped spring. No frame-rate dependent overshoot.
  float k=hz*damping;
  float b=hz*sqrt(1.-damping*damping);
  float x=pos-goal;
  float sn=sin(b*t)/b,cs=cos(b*t);
  return vec2(goal,0.)+exp(-k*t)*vec2(x*cs+(v+k*x)*sn,v*cs-(v*k+hz*hz*x)*sn);
}
float focusAt(vec2 p){
  float depth=texture2D(tDepth,p).r;
  return min(1.,mix(1./clipZ.x,1./clipZ.y,depth)/3.5);
}
// An RGBA8 camera carries its sub-code remainder on a second line.
// Otherwise slow focus and white-balance movements stall at high frame rates.
vec4 readControl(int i){
  vec4 value=texelFetch(history,ivec2(i,0),0);
  if(scaleEV>1.)value+=(texelFetch(history,ivec2(i,1),0)-128./255.)/254.;
  return value;
}
vec4 writeControl(vec4 value){
  if(scaleEV<=1.)return value;
  vec4 code=clamp(value,.0,1.)*255.;
  vec4 coarse=floor(code+.5);
  return gl_FragCoord.y<1.?coarse/255.:((code-coarse)*254.+128.)/255.;
}
void main(){
  int index=int(gl_FragCoord.x);
  vec4 memory=readControl(0);
  vec4 motor=readControl(1);
  vec4 af=readControl(2);
  vec4 last=readControl(3);
  bool cut=resetMeter>.5||dt>.45||memory.r<=.0;
  bool dv=video>.5;
  float span=min(.106,dt);
  float lum=0.,weight=0.,tint=0.,neutral=0.,ceiling=0.;
  for(int j=0;j<6;j++)for(int i=0;i<10;i++){
    vec2 p=(vec2(float(i),float(j))+.5)/vec2(10.,6.);
    float w=.36+1.1*exp(-dot(p-.5,p-.5)*7.);
    vec3 readout=texture2D(source,p).rgb;
    float l=luma(readout);
    lum+=log(.012+min(2.5,l))*w;
    ceiling+=w*smoothstep(.28,1.45,l);
    float redBlue=(readout.b-readout.r)/(.085+l);
    float cred=w*smoothstep(.027,.14,l)*(1.-.90*smoothstep(.62,1.85,l))
                    *(.20+.80*(1.-smoothstep(.15,.67,abs(redBlue))));
    tint+=redBlue*cred;neutral+=cred;
    weight+=w;
  }
  float grey=exp(lum/weight);
  float wb=.5+clamp(tint/(neutral+.0001),-.5,.5);
  float ev=clamp(.27/pow(grey,.81),.61,4.15);
  if(!dv){
    // Preserve the gallery view, including its exposure curve.
    float k=1.-exp(-dt*(memory.r*scaleEV<ev?1.34:3.14));
    float e=cut?ev:exp2(mix(log2(max(.0001,memory.r*scaleEV)),log2(ev),k));
    gl_FragColor=writeControl(vec4(e/scaleEV,grey,.0,wb));
    return;
  }
  // The sensor integrates first. The iris chases that result, and the
  // amplifier only picks up the remaining stops with the lens fully open.
  float white=ceiling/weight;
  float requested=clamp(log2(.268)-.89*log2(grey)-.41*smoothstep(.027,.234,white),-.84,2.29);
  float reading=motor.x*4.-1.;
  float iris=motor.y*4.-1.;
  float gain=motor.w*2.;
  float velocity=(motor.z-.5)*32.;
  float response=1.-exp(-span*(reading>requested?14.1:8.32));
  float average=mix(reading,requested,response);
  if(abs(average-requested)<.009)average=requested;
  float held=.5*(reading+average);
  float limit=1.12;
  float want=min(limit,held);
  float g=max(.0,held-limit);
  vec2 blade=drive(iris,velocity,want,want<iris?9.24:6.78,.585,span);
  gain=mix(gain,g,1.-exp(-span*(gain>g?8.94:3.51)));
  if(abs(gain-g)<.006)gain=g;
  if(abs(blade.x-want)<.005&&abs(blade.y)<.038)blade=vec2(want,.0);
  if(cut){
    average=requested;
    blade=vec2(min(limit,requested),.0);
    gain=max(.0,requested-limit);
  }
  float stops=clamp(blade.x+gain,-.94,2.43);
  float balance=cut?wb:mix(memory.a,wb,1.-exp(-span*(.27+.65*smoothstep(.4,6.,neutral))));
  if(index==1){
    gl_FragColor=writeControl(vec4(.25*(average+1.),.25*(blade.x+1.),.5+blade.y/32.,gain*.5));
    return;
  }

  // Contrast-weighted range through the centre of the finder. A narrow
  // foreground edge must first occupy enough of the focus gate to win it.
  float centre=focusAt(vec2(.5));
  float target=.0, weights=.0, contrast=.0, confidence=.0;
  for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){
    vec2 cell=vec2(i,j);
    vec2 uv=.5+cell*vec2(.017,.025);
    float d=focusAt(uv);
    float c=luma(texture2D(detail,uv).rgb);
    vec2 delta=vec2(.003,.004);
    float h=luma(texture2D(detail,uv+vec2(delta.x,0.)).rgb);
    float v=luma(texture2D(detail,uv+vec2(0.,delta.y)).rgb);
    float edge=(abs(h-c)+abs(v-c))/(.018+c+h+v);
    float weight=(3.-abs(cell.x))*(3.-abs(cell.y));
    float match=1.-smoothstep(.063,.246,abs(centre-d));
    confidence+=match*weight;
    contrast+=weight*min(.6,edge);
    float vote=weight*(.19+match)*(.36+min(1.,edge*8.));
    weights+=vote;
    target+=vote*d;
  }
  target/=weights;
  float quality=smoothstep(.008,.095,contrast/81.)*smoothstep(.21,.84,confidence/81.);
  float candidate=af.x, waitTime=af.y, goal=af.z;
  float speed=(af.a-.5)*12.;
  float lens=memory.b;
  float difference=abs(target-goal);
  float foot=.005+.021/(zoomPower*zoomPower);
  // A low-contrast wall or a fast crossing defers acquisition. When focus
  // is lost, the drive searches slightly beyond the new plane and returns.
  float hunt=last.b;
  if(cut){
    candidate=goal=lens=target;
    waitTime=speed=0.;
    hunt=.5;
  }else{
    bool agrees=abs(target-candidate)<max(.048,difference*.5);
    candidate=mix(candidate,target,agrees?1.-exp(-span*19.):1.);
    waitTime=agrees?min(1.,waitTime+span):span*.24;
    float dwell=mix(.224,.069,quality)+.036*smoothstep(1.3,2.8,zoomPower);
    if(difference>foot&&waitTime>dwell){
      if(difference>.12&&abs(lens-goal)<.074&&abs(hunt-.5)<.11)
        hunt=.5+sign(candidate-lens)*(.12+.32*(1.-quality));
      goal=candidate;
    }
    if(abs(goal-lens)>.62) speed=clamp(speed,-3.,3.);
    float offset=(hunt-.5)*.24;
    vec2 focus=drive(lens,speed,clamp(goal+offset,0.,1.),14.4-.87*zoomPower,.74,span);
    lens=clamp(focus.x,0.,1.);
    speed=clamp(focus.y,-5.9,5.9);
    hunt=mix(hunt,.5,1.-exp(-span*5.8));
  }
  if(index==2)gl_FragColor=writeControl(vec4(candidate,waitTime,goal,.5+speed/12.));
  else if(index==3)gl_FragColor=writeControl(vec4(.25*(requested+1.),target,hunt,quality));
  else gl_FragColor=writeControl(vec4(exp2(stops)/scaleEV,grey,lens,balance));
}
`

// A CCD transfers charge along columns. Read the *current* HDR image once
// per column and suppress broad bright walls. Nothing persists at the old
// screen coordinates, even on a one-frame pan past a fluorescent fixture.
export const columnFrag = /* glsl */ `
varying vec2 st;
uniform sampler2D source,tAuto;
uniform float lensShift;
void main(){
  float iris=texelFetch(tAuto,ivec2(1,0),0).y*4.-1.;
  float exposure=exp2(iris);
  vec3 overflow=vec3(0.);
  float large=.0;
  float x=st.x-.5;
  for(int i=0;i<80;i++){
    float y=(float(i)+.5)/80.-.5;
    vec2 v=vec2(x,y);
    vec2 p=.5+v*(.901+lensShift+.228*dot(v,v));
    vec3 c=texture2D(source,p).rgb*exposure;
    float l=dot(c,vec3(.255,.655,.09));
    large+=smoothstep(.48,1.67,l);
    overflow+=max(vec3(.0),min(c,vec3(13.))-vec3(1.95))*smoothstep(1.71,3.33,l);
  }
  float amount=(1.-.92*smoothstep(4.,28.,large));
  vec3 s=1.-exp(-overflow*.049);
  gl_FragColor=vec4(s*amount,1.);
}
`
