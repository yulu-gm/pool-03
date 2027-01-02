import * as T from 'three'

// No downloaded frames. The leader is a single 4:3 layout. All subsequent
// images come from a second camera inside the three-dimensional ticket hall.
export function leader() {
  const buffer=document.createElement('canvas')
  buffer.width=768
  buffer.height=576
  const c=buffer.getContext('2d')!
  c.fillStyle='#bebdb1'
  c.fillRect(0,0,768,576)
  c.fillStyle='#918f85'
  c.beginPath()
  c.moveTo(384,288);c.lineTo(384,0);c.lineTo(628,0);c.closePath();c.fill()
  c.fillStyle='#514e46'
  c.fillRect(0,287,768,2)
  c.fillRect(383,0,2,576)
  c.strokeStyle='#e6e7dd'
  c.lineWidth=3.2
  for(const r of [181,201]){
    c.beginPath();c.arc(384,288,r,0,Math.PI*2);c.stroke()
  }
  c.fillStyle='#171814'
  c.textAlign='center'
  c.textBaseline='middle'
  c.font='bold 219px Arial'
  c.fillText('3',384,302)
  const texture=new T.CanvasTexture(buffer)
  texture.colorSpace=T.SRGBColorSpace
  return texture
}

export const stockVertex=/* glsl */ `
varying vec2 uvFilm;
void main() {
  uvFilm=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`

// Light on the cloth is linear. Film density, gate hairs, image weave and
// the ghost image in the glass all precede the player's own exposure and DV.
export const stockFragment=/* glsl */ `
uniform sampler2D picture,reflection;
uniform float samplePrint,mirror,number,shutter;
varying vec2 uvFilm;
float tooth(vec2 v){
  vec3 p=fract(v.xyx*vec3(.1111,.1271,.113));
  p+=dot(p,p.yzx+17.26);
  return fract((p.x+p.y)*p.z);
}
void main(){
  float frame=max(0.,number);
  float still=step(.5,samplePrint);
  float spinning=(1.-still)*step(0.,number);
  vec2 uv=uvFilm+spinning*vec2(.0016*sin(frame*1.96),.0021*cos(frame*1.21));
  vec2 off=uv-.5;
  float edge=max(abs(off.x),abs(off.y));
  float clear=1.-smoothstep(.486,.501,edge);
  vec3 negative=texture2D(picture,uv).rgb;
  if(mirror>.0) {
    vec4 image=texture2D(reflection,uv);
    if(still>.5){
      // A standing camera caught the same hand on both faces of the
      // 12 mm pane. At this range the second image slips by about
      // one texel. The displacement vanishes on the surface normal.
      vec2 second=uv+.0072*(uv-vec2(.66,.824));
      vec4 back=texture2D(reflection,second);
      image.rgb=mix(image.rgb,back.rgb,.38*back.a);
    }
    // The reflection plate is clipped by the physical sill and ticket slot.
    float amount=mirror*image.a;
    negative=mix(negative,image.rgb*(.72+.26*still)+vec3(.002,.003,.006),amount);
  }
  float density=dot(negative,vec3(.263,.67,.067));
  float silver=1.-exp(-max(0.,density-.009)*1.75);
  float leader=1.-step(-.5,number);
  silver=mix(pow(silver,1.27),density*.82,leader);
  vec3 tint=mix(vec3(.77,.909,.986),vec3(1.057,1.046,.862),silver);
  vec3 c=mix(vec3(silver)*tint,negative,.053*spinning);
  float shade=1.-dot(off,off)*.66;
  float grain=tooth(floor(uv*vec2(686.,515.))+frame*13.)-.5;
  float spot=tooth(floor(uv*vec2(221.,166.))+frame*.779);
  float hair=1.-smoothstep(.00012,.0013,abs(uv.x-.734-.0011*sin(18.*uv.y+.055*frame)));
  c*=1.+(.121*grain-.349*step(.99978,spot)-hair*.167)*(1.-still*.75);
  c*=shade*clear;
  vec3 reflected=mix(vec3(.0024,.0035,.0046),vec3(.027,.019,.012),still);
  float stop=mix(.66+.42*shutter,3.17*shutter,leader);
  c=mix(c*stop,c*vec3(.736,.689,.568),still);
  gl_FragColor=vec4(c+reflected,1.);
}`
