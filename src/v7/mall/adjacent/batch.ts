import * as T from 'three'
import { floorField, menuBoards, skin, surface } from './landings.ts'

// Only the study meshes use this lighting. In particular it doesn't add
// scene lights or a new material variant to the adjoining M1.
const vertexShader = /* glsl */ `
attribute float finishId;
varying vec3 p, ink, n, local, eye;
varying float finish;
void main() {
  p = (instanceMatrix * vec4(position, 1.)).xyz;
  mat3 m = mat3(instanceMatrix);
  n = normalize(m * (normal / vec3(dot(m[0],m[0]), dot(m[1],m[1]), dot(m[2],m[2]))));
  ink = instanceColor;
  local=position;
  eye=cameraPosition-modelMatrix[3].xyz-p;
  finish=finishId;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`
const fragmentShader = /* glsl */ `
varying vec3 p, ink, n, local, eye;
varying float finish;
uniform float lower;
uniform sampler2D contact, menu;
uniform ivec2 rows[12];
uniform vec2 elevation;
float seed(vec2 v){
  vec3 a=fract(v.xyx*vec3(.1031,.11369,.13787));
  a+=dot(a,a.yzx+19.19);
  return fract((a.x+a.y)*a.z);
}
float noiseAt(vec2 p){
  vec2 b=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(seed(b),seed(b+vec2(1.,0.)),f.x),mix(seed(b+vec2(0.,1.)),seed(b+1.),f.x),f.y);
}
float seams(vec2 uv,vec2 footprint,float size){
  vec2 d=abs(fract(uv+.5)-.5), fw=max(footprint,vec2(.0001));
  vec2 edge=(1.-smoothstep(vec2(0.),vec2(size)+fw,d))*min(vec2(1.),size*2./fw);
  return max(edge.x,edge.y);
}
// Local diffuse and broad highlights from the four surrounding fluorescent
// fittings. Lamp positions come from the actual luminous instances.
vec2 banks(vec3 N,vec3 V,float gloss){
  vec2 total=vec2(0.);
  vec2 cell=floor(p.xz/4.5);
  for(int i=0;i<4;i++){
    vec2 q=cell+vec2(i%2,i/2);
    ivec2 mask=rows[clamp(int(q.y)+7,0,11)];
    int bit=1<<clamp(int(q.x)+8,0,15);
    if((bit&mask.x)==0)continue;
    float h=(bit&mask.y)==0?elevation.x:elevation.y;
    vec2 shift=q*4.5-p.xz;
    vec3 d=vec3(shift.x,h-p.y,shift.y);
    float r=dot(d,d)+.001;
    vec3 L=d*inversesqrt(r);
    float cosine=max(dot(N,L),0.);
    float cone=smoothstep(.29,1.,L.y);
    float cutoff=1.-smoothstep(12.,20.25,dot(shift,shift));
    float strength=(.64+.62*seed(q))*cosine*cone*cone*cutoff/(r+1.28);
    vec3 H=normalize(L+V);
    float spec=pow(max(0.,dot(N,H)),gloss);
    total+=vec2(strength,strength*spec);
  }
  return total*mix(2.12,1.19,lower);
}
void main() {
  vec3 N = normalize(n);
  vec2 uv=abs(N.y)>.65?p.xz:vec2(abs(N.x)>.65?p.z:p.x,p.y);
  vec2 fw=fwidth(uv);
  int k=int(finish+.5);
  float grain=seed(floor(uv*163.))-.5;
  float mottling=noiseAt(uv*2.7)-.5;
  float wear=1.+.104*mottling+.071*grain*(1.-smoothstep(.002,.011,max(fw.x,fw.y)));
  vec3 base=ink*vec3(.65,.58,.455);
  float lustre=.047,gloss=28.;
  if(k==${skin.lamp}){
    float louvre=seams(p.xz/vec2(.116,.202),fw/vec2(.116,.202),.05);
    gl_FragColor=vec4(ink*(.58-.48*louvre),1.);
    return;
  }
  if(k==${skin.floor}){
    vec2 cell=uv/.6;
    float grout=seams(cell,fw/.6,.007);
    float fleck=seed(floor(cell));
    base=ink*mix(vec3(.755,.676,.543),vec3(.62,.558,.461),lower);
    float patina=noiseAt(uv*11.+mottling*.4);
    base*=(.86+.21*fleck+.08*patina)*(1.-grout*(.55+.21*patina));
    lustre=(.22+.38*fleck)*(1.-grout);
    gloss=52.;
  }else if(k==${skin.wall}||k==${skin.pillar}){
    float dado=mix(.86,1.12,lower);
    float panel=1.-smoothstep(dado,dado+.002,p.y);
    float joint=seams(uv/vec2(.30,.15),fw/vec2(.30,.15),.009);
    base=mix(vec3(.65,.56,.402),vec3(.456,.499,.391),lower);
    base=mix(base,mix(vec3(.335,.259,.175),vec3(.146,.238,.211),lower)*(1.-.48*joint),panel);
    if(abs(p.y-dado-.029)<.031)base=vec3(.063,.114,.096);
    if(abs(p.y-dado-.078)<.008)base=vec3(.54,.293,.096);
    if(p.y<.15)base=vec3(.067,.062,.046);
    lustre+=.17*panel;
  }else if(k==${skin.ceiling}){
    base=vec3(.656,.638,.55)*(1.-.49*seams(uv/.6,fw/.6,.011));
  }else if(k==${skin.frame}||k==${skin.plinth}||k==${skin.metal}){
    base=k==${skin.frame}?vec3(.095,.153,.143):vec3(.148,.145,.119);
    lustre=.58;
  }else if(k==${skin.seat}){
    base=p.x< -21.?vec3(.351,.158,.094):vec3(.077,.181,.159);
    vec2 edge=abs(abs(N.y)>.65?local.xz:local.xy);
    float rim=max(edge.x,edge.y);
    base*=1.-.47*smoothstep(.442,.477,rim);
    if(rim>.481)base+=vec3(.065,.049,.031);
    if(abs(N.y)<.4&&p.y>.53){
      // Paired rivets at the bottom of the moulded backs.
      float fastener=length(vec2(edge.x-.341,local.y+.34));
      base=mix(vec3(.48,.437,.312),base,smoothstep(.013,.027,fastener));
    }
    lustre=.25;
  }else if(k==${skin.bench}||k==${skin.table}){
    bool bench=k==${skin.bench};
    base=bench?vec3(.391,.263,.134):vec3(.566,.449,.31);
    if(bench){
      vec2 slat=uv/vec2(.44,.103);
      base*=1.-.47*seams(slat,fw/vec2(.44,.103),.019);
      base*=.88+.24*noiseAt(vec2(uv.x*1.7,uv.y*85.+mottling));
    }else if(N.y>.65){
      base*=.92+.12*noiseAt(uv*13.+mottling*.7);
      if(p.y<.84&&dot(local.xz,local.xz)>.909)base*=.72;
    }
    if(abs(N.y)<.4&&(!bench||p.y>.447))base=vec3(.23,.143,.079);
    if(!bench&&abs(N.y)<.4&&abs(local.y-.26)<.054)base=vec3(.58,.427,.216);
    lustre=.34;
  }else if(k==${skin.counter}){
    base=vec3(.053,.184,.144)*(1.-.42*seams(uv/.145,fw/.145,.012));
    lustre=.2;
  }else if(k>=${skin.board}){
    vec2 a=abs(local.xy);
    int slot=k-${skin.board};
    vec2 index=vec2(slot%3,slot/3);
    vec2 board=(index+vec2(.5+local.x,.5-local.y))/vec2(3.,2.);
    float level=log2(max(1.,max(fw.x,fw.y)*120.));
    float print=textureLod(menu,board,level).r;
    base=mix(vec3(.039,.102,.084),vec3(.864,.724,.457),print);
    if(a.y>.461||a.x>.464)base=vec3(.415,.231,.091);
    lustre=.013;
  }
  float ao=texture2D(contact,(p.xz+vec2(32.,26.))/vec2(64.,45.)).r;
  float shade=1.-.84*ao*(1.-smoothstep(.0,.46,p.y));
  vec2 truss=abs(p.xz-vec2(6.65,-4.32))-vec2(1.35,3.73);
  shade*=1.-lower*.68*(1.-smoothstep(.0,1.75,length(max(vec2(.0),truss))))*(1.-smoothstep(.15,1.95,p.y));
  vec2 light=banks(N,normalize(eye),gloss);
  vec3 fill=mix(vec3(.038,.032,.024),vec3(.020,.022,.018),lower)*(.81+.19*N.y);
  vec3 direct=mix(vec3(1.,.948,.84),vec3(.97,1.,.878),lower);
  vec3 c=(base*wear*(fill+direct*light.x)+direct*light.y*lustre)*shade;
  gl_FragColor=vec4(c,1.);
}`

// Only unit boxes and circular sections. Batch rods with round posts,
// independent of the inspector's per-part tessellation setting.
export function batches(root: T.Group, lower: boolean) {
  // The separate service equipment batch shares the deck's lighting.
  // Its owner is the deck, which is retired last by deck.dispose().
  const deck = root.getObjectByName('decks') as T.InstancedMesh<T.BufferGeometry,T.ShaderMaterial>|undefined
  const field=deck?undefined:floorField()
  const sets = [0,1].map(() => ({ matrix: [] as number[], color: [] as number[], finish:[] as number[] }))
  const up = new T.Vector3(0,1,0), direction = new T.Vector3()
  const position = new T.Vector3(), scale = new T.Vector3()
  const rotation = new T.Quaternion(), matrix = new T.Matrix4(), tint = new T.Color()
  function write(i: number, color: number, emission = 1) {
    const a = sets[i]
    matrix.compose(position, rotation, scale).toArray(a.matrix, a.matrix.length)
    tint.setHex(color).multiplyScalar(emission).toArray(a.color, a.color.length)
    a.finish.push(surface(lower,i===1,position,scale,color,emission))
    field?.add(i===1,position,scale,emission)
  }
  function box(x: number,y: number,z: number,w: number,h: number,d: number,
               color: number, yaw = 0, emission = 1) {
    position.set(x,y,z)
    scale.set(w,h,d)
    rotation.setFromAxisAngle(up,yaw)
    write(0,color,emission)
  }
  function rod(x: number,y: number,z: number,u: number,v: number,t: number,r: number,color: number) {
    direction.set(u-x,v-y,t-z)
    position.set((u+x)/2,(v+y)/2,(t+z)/2)
    scale.set(r,direction.length(),r)
    rotation.setFromUnitVectors(up,direction.normalize())
    write(1,color)
  }
  function finish() {
    const data=field?.finish()
    const menu=lower ? undefined : menuBoards()
    const material = deck?.material??new T.ShaderMaterial({
      vertexShader, fragmentShader, uniforms:{lower:{value:+lower},menu:{value:menu??data?.contact.value},...data}
    })
    const meshes = sets.map((items, i) => {
      const shape = i === 0 ? new T.BoxGeometry() : new T.CylinderGeometry(1,1,1,16)
      shape.setAttribute('finishId',new T.InstancedBufferAttribute(new Uint8Array(items.finish),1))
      const mesh = new T.InstancedMesh(shape,material,items.matrix.length / 16)
      mesh.name = i === 0 ? 'decks' : 'rounds'
      mesh.instanceMatrix.array.set(items.matrix)
      mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(items.color),3)
      items.finish.length = items.matrix.length = items.color.length = 0
      mesh.matrixAutoUpdate = false
      root.add(mesh)
      return mesh
    })
    return () => {
      for (const mesh of meshes) {
        mesh.dispose()
        mesh.geometry.dispose()
        root.remove(mesh)
      }
      if(data){
        menu?.dispose()
        data.contact.value.dispose()
        material.dispose()
      }
    }
  }
  return { box,rod,finish }
}
