import * as T from 'three'
import { indoorLight } from './reflections'
import { cutToB1, cutToDesk, cutToPool, end17, tape17 } from './incident'
import { READER } from './archive'
import type { Uniforms } from './workshop'

type Frame = { stamp: string; jpg: string } | null
const vert = /* glsl */ `
varying vec2 coords;
varying vec3 facing;
void main(){
 coords=uv;
 vec3 local=position;
 vec2 l=uv*2.-1.;
 local.z+=.047-.021*dot(l,l);
 vec4 world=modelMatrix*vec4(local,1.);
 facing=cameraPosition-world.xyz;
 gl_Position=projectionMatrix*viewMatrix*world;
}`
const frag =
  indoorLight +
  /* glsl */ `
varying vec2 coords;
varying vec3 facing;
uniform sampler2D tape, security, tDust;
uniform float time, splice, watch, scan, flash;
uniform vec3 beamDir;
float rand(vec2 x){
 vec3 h=fract(x.xyx*vec3(.1313,.1157,.1193));
 h+=dot(h,h.zyx+23.71);
 return fract((h.x+h.y)*h.z);
}
void main(){
 vec2 u=coords*2.-1.;
 vec2 bevel=abs(u)-vec2(.844,.791);
 float corner=length(max(vec2(0.),bevel)*vec2(1.,.746));
 if(corner>.156)discard;
 float roll=fract(time*.643);
 float bar=exp(-abs(fract(coords.y-roll)-.5)*17.);
 float age=max(0.,time-splice);
 float seek=1.-smoothstep(.21*scan,1.13*scan,age);
 float tick=floor(time*29.97);
 vec2 tc=.5+u*(.478+.017*dot(u,u));
 float l=floor(tc.y*258.);
 float drift=(rand(vec2(tick,l))-.5);
 float noise=rand(vec2(floor(tc.x*391.)+tick,l+.53*tick));
 tc.y=fract(tc.y+seek*.797*sin(age*13.7));
 tc.x+=(.0027+.119*seek)*drift+.023*bar*seek;
 float shift=(.0024+.013*seek)*(.78+.63*bar);
 vec3 c=texture2D(tape,tc).rgb;
 c.r=mix(c.r,texture2D(tape,tc+vec2(shift,0.)).r,.69);
 c.b=mix(c.b,texture2D(tape,tc-vec2(shift*.84,0.)).b,.58);
 if(watch>.5){
    vec2 point=(tc-.5);
    point=.5+point*(.907+.272*dot(point,point));
    vec3 feed=texture2D(security,point).rgb;
    float lum=dot(feed,vec3(.23,.68,.09));
    float grey=sqrt(smoothstep(.003,1.,lum/(.244+lum)));
    if(watch>1.5){
       vec3 faded=sqrt(max(vec3(0.),feed/(.216+feed)));
       vec3 frame=mix(vec3(dot(faded,vec3(.22,.67,.11))),faded,.768);
       float dropout=1.-.62*step(.989,rand(vec2(l,floor(time*5.))))*step(.92,abs(u.y));
       c=max(c,frame*vec3(1.149,1.,.932)*dropout+.012+(noise-.5)*.051);
    }else c=max(c,vec3(.84,1.,.887)*grey+.024+(noise-.5)*.11);
 }
 c=mix(c,vec3(noise),.59*seek+.021);
 c*=.897-.102*bar;
 float sharp=1.-smoothstep(.26,1.,fwidth(tc.y)*248.);
 c*=1.+sharp*(.119*sin(1558.23*tc.y)+.014*cos(1997.*tc.x));
 c=pow(max(c,.0),vec3(1.84))*vec3(.74,1.12,1.18);
 c*=1.-.193*dot(u,u);
 c+=vec3(.019,.047,.041)*.67;
 // Reconstruct the true normal of the convex tube. The ceiling fixtures
 // smear on the anti-glare coating, while the phosphor pattern stays put.
 vec3 n=normalize(vec3(u.x*.112,u.y*.14933,1.));
 vec3 r=reflect(-normalize(facing),n);
 vec2 pos=vec2(-.081,-52.17+.302)+vec2(.375*u.x,-.021*dot(u,u));
 vec2 hit=pos+r.xz*(1.936-.28125*u.y)/max(.01,r.y);
 float smear=texture2D(tDust,coords*.64).g;
 for(int j=0;j<2;j++){
   vec2 ext=abs(hit-vec2(0.,j==0?-47.63:-43.353))-vec2(.174,.761);
   float d=max(ext.x,ext.y);
   float spread=j==0?.104:.221;
   float strip=(1.-smoothstep(-spread,spread,d))+.212*(1.-smoothstep(-.104,spread*3.,d));
   c+=vec3(.208,.211,.168)*strip*smoothstep(.0,.21,r.y)*(.45+2.3*smear);
 }
 float fresnel=pow(1.-max(.0,dot(normalize(facing),n)),3.);
 vec3 glass=localGlint(cameraPosition-facing,r,.944+smear*.617);
 c+=min(glass,vec3(.478))*(.077+.221*fresnel);
 c+=vec3(.093,.089,.072)*fresnel+.026*(smear-.258);
 // Wide anti-glare bloom around the camera lamp, with a smaller sharp
 // reflection displaced slightly by the offset between lens and lamp.
 if(flash>.001){
    vec3 eye=normalize(facing);
    vec3 lamp=normalize(facing+vec3(.062,.059,.0));
    float reach=pow(max(.0,dot(eye,-beamDir)),23.)*flash/(1.+dot(facing,facing)*.5);
    float s=max(.0,dot(lamp,r));
    float pickUp=pow(s,1735.)*.82+pow(s,108.)*(.043+.34*smear)+.011;
    c+=vec3(1.,.963,.827)*pickUp*reach;
 }
 c+=.024*smoothstep(.846,.986,abs(u.x))*smoothstep(-.127,.634,u.y);
 gl_FragColor=vec4(c*(1.-.477*smoothstep(.105,.155,corner)),1.);
}`

// The monitor samples a private canvas, never the render buffer it is being
// drawn into. Offline captures and stored shots share the same colour path.
export function playback(u: Uniforms) {
  const stock = document.createElement('canvas'),
    lead = document.createElement('canvas')
  stock.width = lead.width = 544
  stock.height = lead.height = 408
  const g = stock.getContext('2d')!,
    first = lead.getContext('2d')!
  const tape = new T.CanvasTexture(stock)
  tape.anisotropy = 4
  const splice = { value: -10 },
    scan = { value: 1 },
    watch = { value: 0 },
    security = { value: null as T.Texture | null }
  const screen = new T.Mesh(
    new T.PlaneGeometry(0.75, 0.5625, 52, 39),
    new T.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      uniforms: {
        tDust: u.tSteel,
        flash: u.flash,
        beamDir: u.beamDir,
        indoor: u.indoor,
        reflectRoomMin: u.reflectRoomMin,
        reflectRoomMax: u.reflectRoomMax,
        reflectOrigin: u.reflectOrigin,
        reflectRegion: u.reflectRegion,
        time: u.time,
        tape: { value: tape },
        splice,
        security,
        watch,
        scan,
      },
    })
  )
  screen.position.set(READER[0] - 0.081, READER[1] + 0.041, READER[2] + 0.255)
  const draw = (g: CanvasRenderingContext2D, p: HTMLCanvasElement | HTMLImageElement) => {
    g.fillStyle = '#060a09'
    g.fillRect(0, 0, 544, 408)
    const ratio = Math.min(544 / p.width, 408 / p.height)
    const w = p.width * ratio,
      h = p.height * ratio
    g.drawImage(p, (544 - w) * 0.5, (408 - h) * 0.5, w, h)
  }
  function standby() {
    watch.value = 0
    const bars = ['#cfcfbf', '#c8bb36', '#3dc5c3', '#46aa56', '#ae4b9a', '#c53c35', '#3044a2']
    bars.forEach((col, i) => {
      g.fillStyle = col
      g.fillRect(Math.floor((i * 544) / 7), 0, 79, 266)
    })
    g.fillStyle = '#121820'
    g.fillRect(0, 266, 544, 142)
    g.fillStyle = '#c1d7cb'
    g.font = 'bold 32px monospace'
    g.fillText('LINE  03   /   SP', 91, 328)
    g.font = 'bold 26px monospace'
    g.fillText('STANDBY', 215, 367)
    tape.needsUpdate = true
  }
  standby()
  let current = -1,
    order = 0,
    frames: Frame[] = [],
    ready = false
  const count = () => frames.filter(Boolean).length
  function addCover(view: HTMLCanvasElement) {
    if (!ready && view.width > 16) {
      draw(first, view)
      ready = true
    }
  }
  function sync(entries: Frame[]) {
    const before = count()
    frames = entries.slice()
    if (current > 0 && current !== 8 && (current === 7 ? before > count() : !frames[current - 1])) {
      current = -1
      order++
      standby()
    }
  }
  function play(now: number) {
    const choices = [0, ...frames.flatMap((f, i) => (f ? [i + 1] : [])), 7]
    current = choices[(choices.indexOf(current) + 1) % choices.length]
    const target = current,
      serial = ++order
    splice.value = now
    scan.value = target === 0 ? 1 : target === 7 ? 0.46 : 0.64
    watch.value = target === 7 ? 1 : 0
    if (target === 7) {
      // An OSD layer for a second virtual camera inside the archive.
      g.save()
      g.fillStyle = '#000'
      g.fillRect(0, 0, 544, 408)
      g.font = 'bold 24px monospace'
      g.fillStyle = '#edf9e2'
      g.fillText('CAM 07', 33, 50)
      g.fillText('● LIVE', 417, 50)
      g.fillText('JUL 18 98', 33, 371)
      g.restore()
      tape.needsUpdate = true
      return
    }
    const write = (picture: HTMLCanvasElement | HTMLImageElement, stamp: string) => {
      if (serial !== order) return
      draw(g, picture)
      g.save()
      g.font = 'bold 23px monospace'
      g.fillStyle = '#ffffff'
      g.shadowOffsetX = 1
      g.shadowOffsetY = 1
      g.shadowBlur = 3
      g.shadowColor = '#0f1716'
      g.fillText('PLAY  ►', 26, 47)
      g.fillText(target ? 'INDEX 0' + target : 'POOL 03', 405, 47)
      g.fillText('1998. 7.18', 25, 377)
      g.fillText(stamp, 395, 377)
      g.restore()
      tape.needsUpdate = true
    }
    const selected = frames[target - 1]
    if (!selected) {
      write(lead, '00:00:00')
      return
    }
    const picture = new Image()
    picture.onload = () => write(picture, selected.stamp)
    picture.onerror = () => {
      if (order === serial) standby()
    }
    picture.src = selected.jpg
  }
  const label = () =>
    current === 8
      ? '退出 17 号带'
      : current < 0
        ? '播放录像带'
        : current === 7
          ? count()
            ? '倒带至片头'
            : '重播 03 号池'
          : frames.some((f, i) => i >= current && f)
            ? '下一张记录'
            : '切换至 07 号监控'
  let visitors = true
  let shown = -1
  function insert(now: number) {
    order++
    splice.value = now
    scan.value = 0.71
    watch.value = 2
    current = 8
    shown = -1
    osd(0)
  }
  function eject() {
    if (current === 8) clear()
  }
  function clear() {
    order++
    current = -1
    watch.value = 0
    shown = -1
    standby()
  }
  function osd(elapsed: number) {
    const { clock, date, label } = tape17(elapsed)
    const sec = (elapsed >= end17 - 0.02 ? 1000 : 0) + Math.floor(elapsed * 5)
    if (shown === sec || current !== 8) return
    shown = sec
    g.save()
    g.fillStyle = '#000'
    g.fillRect(0, 0, 544, 408)
    g.fillStyle = '#e7efe5'
    g.font = 'bold 24px monospace'
    g.fillText(elapsed >= end17 - 0.02 ? 'STILL  Ⅱ' : 'PLAY  ►', 29, 47)
    g.fillText(label, 395, 47)
    g.fillText(date, 29, 372)
    g.fillText(clock, 383, 372)
    const jump = Math.min(
      Math.abs(elapsed - cutToB1),
      Math.abs(elapsed - cutToDesk),
      Math.abs(elapsed - cutToPool)
    )
    if (jump < 0.108) {
      g.fillStyle = '#929e93'
      for (let i = 0; i < 19; i++) g.fillRect(0, 178 + Math.floor(jump * 1803) + i * 2, 544, i % 4 ? 1 : 3)
    }
    g.restore()
    tape.needsUpdate = true
  }
  return {
    screen,
    addCover,
    sync,
    play,
    label,
    security,
    insert,
    eject,
    clear,
    osd,
    // The VCR remains loaded. LINE 2 on the monitor is the live
    // camcorder return, with its own date and elapsed timecode.
    checkFrame(draw: (g: CanvasRenderingContext2D, t: number) => boolean, t: number) {
      if (current !== 8 || !visitors || !draw(g, t)) return
      watch.value = 0
      tape.needsUpdate = true
    },
    allowVisitors: (enabled: boolean) => {
      visitors = enabled
    },
    monitor: () => ({ roll: current === 8, live: current === 7, since: splice.value, visitors }),
    state: () => ({ current, count: count(), ready, camcorder: current === 8 && watch.value === 0 }),
  }
}
