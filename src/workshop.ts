import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { V } from './plan'
import { apparentPosition } from './water'
import { lightCommon } from './surfaces'
import { wingLight } from './night'

export type Coating = number | V
export const pi = Math.PI
export const black = 0x272624,
  steel = 0x999892,
  gold = 0xd9a865,
  ink = 0x141511,
  ivory = 0xeee4cc,
  wood = 0x683d2b,
  red = 0xb33626
export const X: V = [0, 0, 0],
  Y: V = [0, 1, 0]
export const dirZ: V = [pi * 0.5, 0, 0]
export const dirX: V = [0, 0, pi * 0.5]
export const palette = {
  paint: 0,
  metal: 1,
  oak: 2,
  decal: 3,
  backlit: 4,
  bulb: 5,
  rubber: 6,
  rust: 7,
  cloth: 8,
  latex: 9,
  string: 10,
  red: 11,
  marble: 12,
  fire: 13,
  brass: 14,
  hide: 15,
  serge: 16,
  porcelain: 17,
  eye: 18,
  grill: 19,
  louvre: 20,
  curtain: 21,
  frosting: 22,
  wax: 23,
  chipped: 24,
}
export type Uniforms = Record<string, T.IUniform>
export function seeded(s = 1453) {
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}

const vtx =
  apparentPosition +
  /* glsl */ `
attribute vec3 pigment;
attribute float coating;
varying vec3 P,N,col;
varying float m;
varying vec2 tc;
uniform float time;
void main(){
 vec3 p=position;
 vec3 n=normal;
 #ifdef USE_INSTANCING
  p=(instanceMatrix*vec4(p,1.)).xyz;
  mat3 r=mat3(instanceMatrix);
  n=r*(n/vec3(dot(r[0],r[0]),dot(r[1],r[1]),dot(r[2],r[2])));
 #endif
 N=normalize((vec4(normalMatrix*n,0.)*viewMatrix).xyz);
 col=pigment;m=coating;tc=uv;
 P=(modelMatrix*vec4(p,1.)).xyz;
 if(m>8.5&&m<10.5){
   float anchor=clamp((P.y-.74)*.716,0.,1.);
   P.xz+=vec2(.059*sin(time*.982+P.z*.28),.035*sin(time*1.43+P.x))*anchor;
 }
 if(m>12.5&&m<13.5){
   float lean=pow(max(.0,uv.y),2.);
   P.x+=lean*(.004*sin(time*15.+P.x*155.)+.002*cos(time*28.));
   P.y+=lean*.006*sin(time*16.+P.x*211.);
 }
 gl_Position=projectionMatrix*viewMatrix*vec4(throughSurface(P),1.);
}`

// The six directional irradiance values of each probe are packed horizontally.
// Z increases down the image. Vertical interpolation uses denser probes at eye level.
const frag =
  lightCommon +
  wingLight +
  /* glsl */ `
uniform sampler2D tProbes,tSigns,tPaint;
uniform float veil;
varying vec3 P,N,col;
varying float m;
varying vec2 tc;
vec3 bandAt(vec2 p,float band,vec3 n){
 vec2 u=p+vec2(0.,band/6.);
 vec3 k=mix(vec3(1.,3.,5.),vec3(0.,2.,4.),step(vec3(0.),n))*(1./6.);
 vec3 x=texture2D(tProbes,u+vec2(k.x,.0)).rgb;
 vec3 y=texture2D(tProbes,u+vec2(k.y,.0)).rgb;
 vec3 z=texture2D(tProbes,u+vec2(k.z,.0)).rgb;
 vec3 w=n*n;
 return ((exp2(x*8.)-1.)*w.x+(exp2(y*8.)-1.)*w.y+(exp2(z*8.)-1.)*w.z)/30.;
}
vec3 diffuseAt(vec3 pos,vec3 normal){
 vec2 c=clamp((pos.xz+vec2(10.33,56.))*1.5,vec2(.0),vec2(110.,151.));
 vec2 uv=(c+.5)/vec2(666.,912.);
 float h=pos.y;
 float band=clamp((h-.18)/.85,0.,1.)+clamp((h-1.03)/.84,0.,1.)+clamp((h-1.87)/.81,0.,1.)+clamp((h-2.68)/1.18,0.,1.)+clamp((h-3.86)/2.07,0.,1.);
 vec3 a=bandAt(uv,floor(band),normal);
 vec3 b=bandAt(uv,min(5.,floor(band)+1.),normal);
 return mix(a,b,fract(band));
}
void main(){
 vec3 n=normalize(N);
 vec3 v=normalize(cameraPosition-P);
 bool stair=P.x>36.36&&P.x<47.1&&P.z>29.7&&P.z<40.76;
 vec2 q=vec2(P.x+.57*P.z,(stair?mod(P.y+.012,4.08):P.y)+.41*P.z);
 vec3 noise=texture2D(tField,q*2.26).rgb-.5;
 vec3 wear=texture2D(tField,q*.419).rgb;
 float aged=smoothstep(.43,.86,.63*wear.x+.53*wear.y+.28*noise.g);
 float patina=clamp((.639-texture2D(tPaint,q*.716).g)*3.7,-.18,.83);
 float coverage=1.;
 vec3 c=col;
 float shine=.0;
 vec3 emit=vec3(.0);
 vec3 direction=normalize(vec3(-.547,.75,.353));
 if(abs(m-1.)<.23||abs(m-14.)<.23||abs(m-7.)<.23){
   float nick=texture2D(tField,q*vec2(3.,19.)).r;
   bool dirty=abs(m-7.)<.23;
   float stain=smoothstep(.39,.761,.6*wear.r+.29*noise.g+.31*patina+.163*nick);
   float rust=dirty?stain:.085*stain;
   c=mix(c,vec3(.197,.058,.019)*(.59+.8*nick),rust*.91);
   n=normalize(n+noise*(.049+.27*rust));
   c*=.79+.212*nick+.18*noise.b+.134*wear.y-.35*rust;
   shine=(dirty?.613:.94)-.382*rust;
 }else if(abs(m-2.)<.23){
   vec2 grain=abs(n.y)>.73?P.xz:vec2(P.x+P.z,P.y);
   float drift=texture2D(tField,grain*.253).r;
   float fibre=texture2D(tField,grain*vec2(3.68,.124)+drift*.17).g;
   c*=.38+.74*fibre+.47*drift+.28*noise.g-.27*patina;
   shine=.19;
 }else if(m>2.8&&m<4.25||abs(m-24.)<.23){
   vec4 label=texture2D(tSigns,tc);
   coverage=label.a;
   c*=label.rgb;
   if(m>20.)coverage*=smoothstep(.19,.397,.36*wear.x+.29*noise.g+.264*wear.r+.17-.35*patina);
   if(abs(m-4.)<.23)emit=c*.76;
 }else if(abs(m-5.)<.23){
   emit=c*(.83+.22*wear.g+.14*noise.x);
 }else if(abs(m-8.)<.23||abs(m-16.)<.23||abs(m-21.)<.23){
   float fibre=texture2D(tField,q*vec2(2.3,7.)).b;
   float rib=sin(185.*P.y+noise.g*.43);
   c*=.83+.25*wear.g+.28*noise.r+.21*fibre-.152*aged;
   c*=1.+.077*rib;
   n=normalize(n+.095*noise);
   shine=.039;
 }else if(m>8.75&&m<9.25){
   c*=.82+.15*wear.g;
   emit=.033*c;
   shine=1.16;
 }else if(abs(m-11.)<.2){
   emit=c*(.69+.302*sin(time*2.67+P.z*.23));
 }else if(abs(m-12.)<.2){
   c*=.84+.13*wear.g+.19*noise.g-.25*patina;
   shine=.44;
 }else if(abs(m-13.)<.2){
   emit=c*candle*(.72+.21*sin(time*17.483+P.x*36.));
   coverage=candle;
 }else if(abs(m-15.)<.2){
   n=normalize(n+.29*noise);
   c*=.53+.58*wear.b+.44*noise.g;
   shine=.18;
 }else if(abs(m-17.)<.2||abs(m-18.)<.2){
   c*=.859+.15*wear.r+.117*noise.g;
   n=normalize(n+.044*noise);
   shine=.27;
   if(m>17.5)emit=c*(.864+.15*sin(time*4.1+P.y*4.));
 }else if(m>18.5&&m<20.5){
   float r=m<19.5?P.y*19.:P.x*31.+P.z*31.;
   float rib=smoothstep(.28,.47,abs(fract(r)-.5));
   float frequency=1.-smoothstep(.27,.73,fwidth(r));
   c*=mix(.51,.18+.84*rib,frequency);
   c*=1.-.42*aged;
   shine=.138;
 }else if(m>21.5&&m<23.5){
   c*=.919+.17*wear.g+.11*noise.x;
   n=normalize(n+.096*noise);
   shine=.06;
 }else c*=.923+.169*wear.y+.133*noise.g-.134*patina;
 // A moving silhouette dissolves into tape grain only at the boundary
 // of a sighting. Ordinary furnishings always have full coverage.
 if(coverage<.38||mirror>.5&&P.y<-.115)discard;
 if(veil<.999&&hash21(floor(gl_FragCoord.xy)+floor(time*23.))>veil)discard;
 float pulse=failingTube(P);
 vec3 probes=diffuseAt(P+n*.149,n);
 vec3 lum=probes+.0019+.048*max(.0,n.y)*sqrt(probes);
 vec3 lit=lum*pulse+torch(P,n)+sunColor*sunAt(P,n)*max(.0,dot(n,toSun));
 float indicator=(P.x>36.5&&P.z< -30.25&&P.z> -37.2&&m>3.5&&m<5.5)?1.:pulse;
 vec3 color=c*lit+emit*indicator;
 if(shine>.002){
   vec3 r=reflect(-v,n);
   float grazing=pow(1.-sat(dot(n,v)),4.);
   float spot=pow(sat(dot(direction,r)),62.);
   float soft=pow(sat(dot(normalize(vec3(.43,.46,-.85)),r)),26.);
   float band=pow(sat(r.y),19.);
   vec3 spec=diffuseAt(P+.11*n,r);
   vec3 tint=abs(m-14.)<.22?vec3(1.,.679,.312):vec3(1.);
   color+=shine*tint*((.93*spot+.37*soft+1.81*band+.099+.32*grazing)*spec+.035*grazing*sqrt(probes));
   color+=shine*pow(sat(dot(r,v)),95.)*torch(P,n)*.629;
 }
 if(P.z>26.||P.x>31.8||P.x>21.&&P.z< -30.)color=airOf(color,P);
 else color=haze(color,P);
 gl_FragColor=vec4(color,1.);
}`

export function atelier(uniforms: Uniforms) {
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = 2048
  const g = sheet.getContext('2d')!
  const cache = new Map<string, number>()
  const signs = new T.CanvasTexture(sheet)
  signs.anisotropy = 8
  function label(text: string, font: string = 'sans-serif', style = 'bold') {
    const key = style + font + text
    if (cache.has(key)) return cache.get(key)!
    const i = cache.size
    if (i >= 128) throw Error('Too many signs')
    cache.set(key, i)
    const x = (i % 8) * 256,
      y = (i >> 3) * 128
    g.save()
    g.translate(x + 128, y + 64)
    g.font = style + ' 110px ' + font
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = 'white'
    g.scale(Math.min(3.1, 242 / Math.max(1, g.measureText(text).width)), 1)
    g.fillText(text, 0, 5, 246)
    g.restore()
    signs.needsUpdate = true
    return i
  }
  const mat = new T.ShaderMaterial({
    vertexShader: vtx,
    fragmentShader: frag,
    uniforms: { ...uniforms, veil: { value: 1 }, tSigns: { value: signs } },
  })
  const lookup = new Map<string, T.BufferGeometry>()
  function shared(key: string, f: () => T.BufferGeometry) {
    if (!lookup.has(key)) lookup.set(key, f())
    return lookup.get(key)!
  }
  const baseCube = new T.BoxGeometry(),
    basePlane = new T.PlaneGeometry()
  const point = new T.Vector3(),
    nrm = new T.Vector3(),
    q = new T.Quaternion(),
    unit = new T.Vector3(0, 1, 0)
  const rot = new T.Euler(),
    frame = new T.Matrix4(),
    size = new T.Vector3()
  const lift = new T.Matrix4(),
    normal = new T.Matrix3(),
    color = new T.Color()
  function kit() {
    const vs: number[] = [],
      ns: number[] = [],
      cs: number[] = [],
      fx: number[] = [],
      uv: number[] = [],
      ix: number[] = []
    let parent = new T.Matrix4()
    function at(pos: V, yaw: number | V, draw: () => void) {
      const saved = parent
      parent = new T.Matrix4()
        .makeRotationFromEuler(typeof yaw === 'number' ? rot.set(0, yaw, 0) : rot.set(...yaw))
        .setPosition(...pos)
        .premultiply(saved)
      draw()
      parent = saved
    }
    function add(geo: T.BufferGeometry, p: V, d: V, c: Coating, m = 0, turn: V | T.Quaternion = X, id = -1) {
      if (typeof c === 'number') color.setHex(c)
      else color.setRGB(...c)
      const a = geo.attributes,
        start = vs.length / 3
      const orientation = turn instanceof T.Quaternion ? turn : q.setFromEuler(rot.set(...turn))
      frame.compose(point.set(...p), orientation, size.set(...d)).premultiply(parent)
      normal.getNormalMatrix(frame)
      for (let i = 0; i < a.position.count; i++) {
        point.fromBufferAttribute(a.position, i).applyMatrix4(frame)
        nrm.fromBufferAttribute(a.normal, i).applyNormalMatrix(normal)
        vs.push(point.x, point.y, point.z)
        ns.push(nrm.x, nrm.y, nrm.z)
        cs.push(color.r, color.g, color.b)
        fx.push(m)
        const u = a.uv.getX(i),
          v = a.uv.getY(i)
        if (id < 0) uv.push(u, v)
        else uv.push(((id % 8) + 0.008 + 0.984 * u) / 8, 1 - ((id >> 3) + 0.992 - 0.984 * v) / 16)
      }
      if (geo.index) for (const i of geo.index.array) ix.push(start + i)
      else for (let i = 0; i < a.position.count; i++) ix.push(start + i)
    }
    const box = (p: V, d: V, c: Coating, m = 0, r: V = X) => add(baseCube, p, d, c, m, r)
    function bevel(p: V, d: V, c: Coating, m = 0, r = 0.014, turn: V = X) {
      add(
        shared('box' + [d, r], () => new RoundedBoxGeometry(...d, 1, r)),
        p,
        [1, 1, 1],
        c,
        m,
        turn
      )
    }
    const rect = (p: V, w: number, h: number, c: Coating, m = 0, r: V = X) =>
      add(basePlane, p, [w, h, 1], c, m, r)
    const text = (
      s: string,
      p: V,
      w: number,
      h: number,
      c: Coating = ivory,
      m = 3,
      font = 'sans-serif',
      r: V = X,
      style = 'bold'
    ) => add(basePlane, p, [w, h, 1], c, m, r, label(s, font, style))
    function ball(p: V, d: V, c: Coating, m = 0, turn: V = X, seg = 14) {
      add(
        shared('orb' + seg, () => new T.SphereGeometry(1, seg, Math.ceil(seg * 0.67))),
        p,
        d,
        c,
        m,
        turn
      )
    }
    function ring(p: V, r: number, t: number, c: Coating, m = 1, turn: V = X, seg = 24, rad = 7) {
      add(
        shared('tor' + [r, t, seg, rad], () => new T.TorusGeometry(r, t, rad, seg)),
        p,
        [1, 1, 1],
        c,
        m,
        turn
      )
    }
    function cyl(
      p: V,
      r: number,
      h: number,
      c: Coating,
      m = 0,
      turn: V | T.Quaternion = X,
      base = r,
      seg = 16
    ) {
      add(
        shared('cyl' + [base / r, seg], () => new T.CylinderGeometry(1, base / r, 1, seg)),
        p,
        [r, h, r],
        c,
        m,
        turn
      )
    }
    function rod(a: V, b: V, r: number, c: Coating, m = 0, rEnd = r, seg = 10) {
      const d = point.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
        h = d.length()
      if (h < 0.00001) return
      const aim = q.setFromUnitVectors(unit, d.normalize())
      cyl([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], rEnd, h, c, m, aim, r, seg)
    }
    function pipe(nodes: V[], r: number, c: Coating, m = 0, segments = 17, radial = 9) {
      const path = new T.CatmullRomCurve3(nodes.map((v) => new T.Vector3(...v)))
      const geo = new T.TubeGeometry(path, segments, r, radial)
      add(geo, X, [1, 1, 1], c, m)
      geo.dispose()
    }
    function finish() {
      const geo = new T.BufferGeometry()
      for (const [key, n, list] of [
        ['position', 3, vs],
        ['normal', 3, ns],
        ['pigment', 3, cs],
        ['uv', 2, uv],
        ['coating', 1, fx],
      ] as const)
        geo.setAttribute(key, new T.Float32BufferAttribute(list, n))
      geo.setIndex(ix)
      geo.computeBoundingSphere()
      vs.length = ns.length = cs.length = uv.length = fx.length = ix.length = 0
      return new T.Mesh(geo, mat)
    }
    return { at, add, ball, box, rect, bevel, cyl, rod, ring, pipe, text, finish }
  }
  return { kit, mat, signs }
}
export type Studio = ReturnType<typeof atelier>
export type Kit = ReturnType<Studio['kit']>
