import * as T from 'three'
import {frame,rooms,type Flags} from '../../shared/world'
import {cctv,W,H,counter,type Camera} from './cctv'
import {mercer} from './mercer'

// Seven-row character generator in the video path. Its halo is shadowed
// like a time-base corrector's white keys over a bright stair landing.
const rom:Record<string,number[]>={
 '0':[14,17,19,21,25,17,14], '1':[4,12,4,4,4,4,14], '2':[14,17,1,6,8,16,31],
 '3':[30,1,1,14,1,1,30], '4':[2,6,10,18,31,2,2], '5':[31,16,30,1,1,17,14],
 '6':[6,8,16,30,17,17,14], '7':[31,1,2,4,8,8,8], '8':[14,17,17,14,17,17,14],
 '9':[14,17,17,15,1,2,12], ':':[0,4,4,0,4,4,0], '-':[0,0,0,31,0,0,0],
 A:[14,17,17,31,17,17,17], C:[14,17,16,16,16,17,14], D:[30,17,17,17,17,17,30],
 H:[17,17,17,31,17,17,17], J:[7,2,2,2,18,18,12], L:[16,16,16,16,16,16,31],
 M:[17,27,21,21,17,17,17], P:[30,17,17,30,16,16,16], S:[15,16,16,14,1,1,30],
 T:[31,4,4,4,4,4,4], U:[17,17,17,17,17,17,14], Y:[17,17,10,4,4,4,4],
 '>':[16,24,28,30,28,24,16], '|':[10,10,10,10,10,10,10],
}
function text(p:Uint8Array,x:number,y:number,s:string){
  for(const shadow of [1,0])for(let j=0;j<s.length;j++){
    const rows=rom[s[j]]
    if(!rows)continue
    for(let v=0;v<7;v++)for(let u=0;u<5;u++)if(rows[v]&(16>>u)){
      const i=(y+v*2)*W+x+u*2+12*j
      const border=shadow*(y<H?2:1),width=2+2*border
      for(let q=0;q<width;q++){
        const k=i+(q-border)*W-border
        p.fill(shadow?22:245,k,k+width)
      }
    }
  }
}
const jump=2.5,end=7.916,hold=1.5
export function recorder(low=false){
  const signal=new Uint8Array(W*(H+counter))
  let lens:Camera|undefined,back:ReturnType<Camera['landing']>|undefined
  let last=-1,day=0
  function picture(seconds:number,copy:boolean){
    // The original transfer starts with two impacts and a scrape in an
    // empty stairwell on the 16th. The following day's damaged time code
    // must never assert the time of the death at the other end of the tape.
    const t=Math.max(0,Math.min(copy?end:hold,seconds))
    const early=copy&&t<jump,still=t===(copy?end:hold)
    const fps=low?8:12
    const n=early?Math.floor(t):Math.floor(t*fps)
    const frame=(copy?2000:0)+(still?1000:0)+n
    if(frame===last)return false
    last=frame
    lens??=cctv()
    const d=early?16:17
    if(!back||d!==day){day=d;back=lens.landing(!early)}
    lens.begin(back)
    if(!early)mercer(lens,copy?(still?end:n/fps)-jump:1.424+Math.min(n/fps,1.06)*1.59)
    signal.set(lens.pixels.subarray(0,W*H))
    text(signal,22,21,'CAM D')
    const status=copy?(still?'| CH 2':'> PLAY CH 2'):(still?'| AUD --':'> AUD --')
    text(signal,W-21-status.length*12,21,status)
    text(signal,22,H-36,d+' JUL 98')
    text(signal,W-22-8*12,H-36,early?'23:10:'+String(32+n):'--:--:--')
    signal.fill(0,W*H)
    text(signal,8,H+3,'00:00:0'+Math.floor(t)+' LP')
    if(still){lens=undefined;back=undefined}
    return true
  }
  return {signal,picture}
}

const vert=/* glsl */`
varying vec2 st;
void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`
const frag=/* glsl */`
varying vec2 st;
uniform sampler2D tSignal;
uniform float time,age,copyTape;
float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1357,.1273,.1381));
  q+=dot(q,q.yzx+13.83);
  return fract((q.x+q.y)*q.z);
}
void main(){
  if(st.y>1.5){
    vec2 uv=vec2((4.+st.x*138.)/384.,(288.+(st.y-2.)*20.)/308.);
    float lit=texture2D(tSignal,uv).r;
    gl_FragColor=vec4(vec3(.016,.039,.036)+vec3(.139,.638,.481)*lit,1.);
    return;
  }
  vec2 d=st-.5;
  vec2 uv=.5+d*(.993+.032*dot(d,d));
  float row=uv.y*288.;
  float px=max(.001,fwidth(row));
  float field=floor(time*59.94);
  float dirty=1.-copyTape;
  float splice=copyTape*(1.-smoothstep(.015,.129,abs(age-2.5)));
  float vhold=1.-smoothstep(.0,.077,abs(uv.y-fract(time*.117)));
  float noise=hash(vec2(floor(row),field))-.5;
  float low=hash(vec2(floor(row*.069),floor(field*.5)))-.5;
  float scar=dirty*(1.-smoothstep(1.,8.,abs(row-184.-1.9*low)));
  float shear=(vhold*.63+splice*3.+scar*1.24);
  uv.x+=(.0015+dirty*.00141)*noise+low*.0017+shear*(.016*noise+.009*low);
  uv.y+=.00095*noise+.032*splice*(.5+low);
  uv=clamp(uv,vec2(.003),vec2(.997));
  uv.y*=288./308.;
  float core=texture2D(tSignal,uv).r;
  float echo=texture2D(tSignal,uv-vec2(.0054,0.)).r;
  float luma=mix(core,echo,.169+dirty*.127);
  float beam=(.5+.5*cos(6.283185*row*.5))*(1.-smoothstep(.63,2.36,px));
  float snow=hash(vec2(floor(st.x*285.),floor(row))+vec2(3.,33.)*field)-.5;
  float speckle=smoothstep(.471,.5,snow)*(.097+.162*dirty);
  luma+=snow*(.065+dirty*.087)+speckle+noise*.024;
  luma=mix(luma,(.48+snow),min(.8,scar*.54+splice*.58));
  float light=max(.0,luma-.072);
  float border=1.-.33*smoothstep(.179,.489,dot(d,d));
  float glow=(.009+1.396*light*light)*border*(1.-.171*beam)*(1.-dirty*.192);
  gl_FragColor=vec4(glow*vec3(.684,1.,.792),1.);
}
`

// The crown of the CRT stays as a separate transparent skin. The clock and
// raster share the same draw, red channel texture and recording start.
export function playback(root:T.Group,time:T.IUniform<number>,low:boolean){
  const video=recorder(low)
  const texture=new T.DataTexture(video.signal,W,H+counter,T.RedFormat)
  texture.generateMipmaps=true
  texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter
  texture.needsUpdate=true
  const uniforms={time,tSignal:{value:texture},age:{value:0},copyTape:{value:0}}
  const material=new T.ShaderMaterial({vertexShader:vert,fragmentShader:frag,uniforms,toneMapped:false})
  const geometry=new T.BufferGeometry()
  const positions:number[]=[],uv:number[]=[]
  function panel(x:number,y:number,z:number,w:number,h:number,top:number){
    for(const [u,v] of [[0,1],[1,1],[1,0],[0,0]]){
      positions.push(18.15+x+(u-.5)*w,y+(.5-v)*h,-11.01+z)
      uv.push(u,top+v)
    }
  }
  panel(0,1.646,.4205,1.186,.847,0)
  panel(-.509,.948,.5195,.252,.043,2)
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex([0,1,2,2,3,0,4,5,6,6,7,4])
  const mesh=new T.Mesh(geometry,material)
  mesh.name='D camera / channel 2'
  mesh.visible=false;root.add(mesh)
  const loc=frame('B−2')
  let start=0
  mesh.onBeforeRender=(_renderer,_scene,camera)=>{
    const eye=camera.position,[x,y,z]=loc.local(eye.x,eye.y,eye.z)
    if(y<-.05||y>3.41||x<rooms.tv.l||x>rooms.tv.right||z< -10.61||z>rooms.tv.b)return
    const age=Math.max(0,time.value-start)
    uniforms.age.value=age
    if(video.picture(age,!!uniforms.copyTape.value))texture.needsUpdate=true
  }
  return {
    material,texture,
    update(m:Flags){
      start=m.deckStart??0
      uniforms.copyTape.value=+(m.record>0)
      mesh.visible=m.power>0&&(m.record>0||m.preview>0)
    },
    dispose(){mesh.removeFromParent();geometry.dispose()}
  }
}
