import * as T from 'three'
import { SEA, type Plan } from './plan'

// A metre in one pool always occupies the same area of the solver texture as a metre
// in another. The narrow empty border keeps the five independent domains apart.
const extent = 41.4
const islands = [
  [0.12, 18.48],
  [12.62, 18.48],
  [21.85, 18.48],
  [0.13, 0.2],
  [32.7, 0.17],
]
type Params = Record<string, T.IUniform>
const param = (value: any) => ({ value })
const limit = (v: number) => Math.max(0, Math.min(1, v))

// Red is water depth in metres. Green is a small signed-distance band at the
// banks. BA point away from the coping. A one-cell apron of signed distance
// inside the masonry lets bilinear taps resolve the wet edge to millimetres,
// even on the mobile grid. Dry cells still have zero solver depth.
const inset = 0.052
const shore = 0.42
export function bathymetry(plan: Plan, mobile: boolean) {
  const n = mobile ? 832 : 1280
  const pixels = new Uint8Array(n * n * 4)
  const unit = extent / n
  for (const [id, rect] of plan.water.entries()) {
    const [a, b, c, d] = rect,
      [ox, oz] = islands[id]
    if (ox + b - a > extent - inset || oz + d - c > extent - inset) throw Error('Water chart overflow')
    const intersects = ([x0, x1, z0, z1]: number[]) =>
      x1 > a - 0.01 && x0 < b + 0.01 && z1 > c - 0.01 && z0 < d + 0.01
    const walls = plan.walls.filter(intersects)
    const steps = plan.steps.filter(intersects)
    // The rail still stops the walker over the flooded sockets. End the
    // hydraulic bank at the last dry riser so the waves continue over them.
    for (const { wall, tops } of plan.curbs) {
      const index = walls.indexOf(wall)
      if (index < 0) continue
      const wet = tops.filter((top) => top[4] < SEA)
      if (!wet.length) continue
      walls[index] = [wall[0], wall[1], wall[2], wet[0][2]]
      steps.push(...wet)
    }
    // A dry nose or end wall can also be the nearest bank.
    for (const [l, r, lo, hi, y] of steps) if (y >= SEA) walls.push([l, r, lo, hi])
    // The file cabinet is turned relative to the wall. Its conservative
    // walking collider overhangs the side panels and open drawer.
    const chest = plan.sets.find(
      ({ kind, tag, p: [x, , z] }) =>
        kind === 'ledgerChest' && tag === 'wet' && x > a && x < b && z > c && z < d
    )
    const box =
      chest &&
      walls.find(([l, r, u, v]) => l < chest.p[0] && r > chest.p[0] && u < chest.p[2] && v > chest.p[2])
    if (box) walls.splice(walls.indexOf(box), 1)
    const cs = Math.cos(chest?.r ?? 0),
      sn = Math.sin(chest?.r ?? 0)
    const lowZ = Math.floor((oz - inset) / unit),
      endZ = Math.ceil((d - c + oz + inset) / unit)
    const lowX = Math.floor((ox - inset) / unit),
      endX = Math.ceil((b - a + ox + inset) / unit)
    for (let j = lowZ; j < endZ; j++) {
      const z = c + (j + 0.5) * unit - oz
      const rowSteps = steps.filter((t) => z >= t[2] && z <= t[3])
      const rowWalls = walls.filter((w) => z >= w[2] - shore && z <= w[3] + shore)
      for (let i = lowX; i < endX; i++) {
        const x = a + (i + 0.5) * unit - ox
        let y = 0
        for (const t of rowSteps) if (x >= t[0] && x <= t[1]) y = t[4]
        let away = x - a,
          nx = 1,
          nz = 0
        if (b - x < away) {
          away = b - x
          nx = -1
        }
        if (z - c < away) {
          away = z - c
          nx = 0
          nz = 1
        }
        if (d - z < away) {
          away = d - z
          nx = 0
          nz = -1
        }
        for (const r of rowWalls) {
          if (x < r[0] - shore || x > r[1] + shore) continue
          const px = x - 0.5 * (r[0] + r[1]),
            pz = z - 0.5 * (r[2] + r[3])
          const dx = Math.abs(px) - 0.5 * (r[1] - r[0]),
            dz = Math.abs(pz) - 0.5 * (r[3] - r[2])
          const gap = dx > 0 && dz > 0 ? Math.sqrt(dx * dx + dz * dz) : Math.max(dx, dz)
          if (gap < away) {
            away = gap
            if (away < -inset) break
            nx = Math.sign(px) * (dx > 0 && dz > 0 ? dx / gap : +(dx > dz))
            nz = Math.sign(pz) * (dx > 0 && dz > 0 ? dz / gap : +(dx <= dz))
          }
        }
        if (chest && Math.abs(x - chest.p[0]) < 0.84 && Math.abs(z - chest.p[2]) < 1.06) {
          const a = x - chest.p[0],
            b = z - chest.p[2]
          const u = cs * a - sn * b,
            v = sn * a + cs * b
          const dx = Math.abs(u) - 0.2445,
            dz = Math.abs(v - 0.006) - 0.3045
          const gap = Math.max(dx, dz)
          if (gap < away) {
            away = gap
            nx = dx > dz ? cs * Math.sign(u) : sn * Math.sign(v)
            nz = dx > dz ? -sn * Math.sign(u) : cs * Math.sign(v)
          }
        }
        if (away < -inset) continue
        const base = (i + j * n) * 4
        if (away >= 0.0001) pixels[base] = Math.round(255 * limit(SEA - y))
        pixels[base + 1] = Math.round(255 * limit((away + inset) / (shore + inset)))
        pixels[base + 2] = Math.round(127.5 + 127.5 * nx)
        pixels[base + 3] = Math.round(127.5 + 127.5 * nz)
      }
    }
  }
  const t = new T.DataTexture(pixels, n, n)
  t.minFilter = t.magFilter = T.LinearFilter
  t.needsUpdate = true
  const offsets = islands.map(([x, y], i) => new T.Vector2(x - plan.water[i][0], y - plan.water[i][2]))
  return { depth: t, unit, n, offsets }
}

// Analytic surface spectrum. Each harmonic has its own gravity/capillary dispersion.
// Integer spatial frequencies make the sheet periodic without looping its time.
const spectrum = /* glsl */ `
varying vec2 st;
uniform sampler2D fineWave;
uniform float clockT;
uniform vec4 bandX[8],bandZ[8],bandAmp[8],bandPhase[8];
void main(){
 vec2 g=vec2(0.);
 float height=0.;
 for(int i=0;i<8;i++){
   vec4 kx=bandX[i],kz=bandZ[i];
   vec4 angle=(kx*st.x+kz*st.y)*6.4+bandPhase[i];
   vec4 slope=bandAmp[i]*cos(angle);
   g+=vec2(dot(kx,slope),dot(kz,slope));
   height+=dot(sin(angle),bandAmp[i]);
 }
 // Short wind ripples move more slowly than the underlying swell.
 vec2 uv=st+g*.018;
 vec4 h=texture2D(fineWave,uv*2.+vec2(.023,-.034)*clockT)-.5;
 vec4 a=texture2D(fineWave,uv.yx*4.+vec2(-.035,.067)*clockT+h.gr*.028)-.5;
 vec4 b=texture2D(fineWave,st*7.+vec2(.071,.049)*clockT)-.5;
 g+=h.rg*.086+a.gr*.052+b.rg*.025;
 height+=.0045*h.w+.0012*a.w+.00038*b.w;
 gl_FragColor=vec4(.5-g*2.8,.5+height*16.,1.);
}
`

// A fixed-step finite difference wave solver, with a no-flux condition at tile and
// concrete boundaries. The stored height and horizontal slopes use metres.
const solve = /* glsl */ `
uniform sampler2D eventsLast,basin;
uniform vec4 impulses[4];
uniform int count;
uniform float scale,k2,invCell,damping;
float neighbor(ivec2 p,float h){
 vec4 v=texelFetch(eventsLast,p,0);
 return v.g< -1.5?h:v.r;
}
void main(){
 ivec2 p=ivec2(gl_FragCoord.xy);
 float depth=texelFetch(basin,p,0).r;
 if(depth<.016){gl_FragColor=vec4(0.,-2.,0.,0.);return;}
 vec2 z=texelFetch(eventsLast,p,0).rg;
 float e=neighbor(p+ivec2(1,0),z.r),w=neighbor(p-ivec2(1,0),z.r);
 float n=neighbor(p+ivec2(0,1),z.r),s=neighbor(p-ivec2(0,1),z.r);
 float laplace=e+w+s+n-4.*z.x;
 float v=damping*z.y+k2*mix(.45,1.,smoothstep(.018,.424,depth))*laplace;
 float h=z.x+v+.036*laplace;
 for(int i=0;i<4;i++){
   if(i>=count)break;
   vec4 impulse=impulses[i];
   vec2 delta=gl_FragCoord.xy*scale-impulse.xy;
   float r=dot(delta,delta)/impulse.w;
   // Each impact pushes the displaced water into a short annular crest.
   float hit=impulse.z*(r-1.)*exp(-r);
   h+=hit;v+=.28*hit;
 }
 vec2 normal=.5*invCell*vec2(w-e,s-n);
 gl_FragColor=vec4(clamp(h,-.054,.054),clamp(v,-.031,.031),clamp(normal,vec2(-.46),vec2(.46)));
}
`

// Shared by the caustic grid, wall illumination and the optical surface pass.
export const liquid = /* glsl */ `
uniform sampler2D tBasin,tActivity,tSurface,tFocusField;
uniform vec2 chartOffset[5];
uniform vec4 lightRect;
uniform vec4 plantState;
uniform float fieldReady,waterClock;
float bankDistance(vec4 b){return max(0.,b.g*${shore + inset}-${inset});}
vec2 bathUV(vec2 p){
  int index=p.y< -29.5?(p.x>21.?4:3):(p.y< -12.?1:(p.y>13.?2:0));
  return (p+chartOffset[index])*(1./41.4);
}
// The office is separated from the pool by a row of arches. Blend over
// several metres of shared water, independently of the camera and its grade.
float officeWater(vec2 p){
  if(p.y>=-30.54||p.y<=-48.46||p.x>=20.55)return 0.;
  // Exchange is through two openings. Behind the solid returns the tint
  // changes inside the wall instead of tracing a cyan band along its foot.
  float jamb=smoothstep(1.211,2.497,min(abs(p.y+35.58),abs(p.y+44.33)));
  return smoothstep(mix(4.97,5.36,jamb),mix(8.65,6.038,jamb),p.x);
}
vec4 readSurface(vec2 p,float lod){
 vec2 coords=bathUV(p);
 vec4 terrain=textureLod(tBasin,coords,0.);
 vec4 shock=textureLod(tActivity,coords,0.);
 shock.w=abs(shock.w)>1.?0.:shock.w;
 float office=officeWater(p);
 vec2 q=p/6.4;
 vec3 a=textureLod(tSurface,q,lod).rgb-.5;
 vec3 b=textureLod(tSurface,vec2(-q.y,q.x)*.69+vec2(.34,.82),max(lod-.5,0.)).rgb-.5;
 vec2 wave=(a.xy+.45*vec2(b.y,-b.x))/2.8;
 float height=(a.z+.635*b.z)/16.;
 float strength=(p.y< -30.5&&p.x>21.?.49:(p.y>16.?.63:1.))*(.55+.45*smoothstep(.0,.29,terrain.r));
 // Flow entering through the two archways shelters behind the square
 // piers. A broad, slow cross-current breaks up the fast tiled spectrum.
 // Its phase is continuous even as the pump runs down to a stop.
 float bank=bankDistance(terrain);
 if(office>.0){
    float throat=min(abs(p.y+35.58),abs(p.y+44.33));
    float jet=exp(-.031*(p.x-5.66)*(p.x-5.66)-.347*throat*throat);
    float rate=clamp(plantState.x,.0,1.);
    float lee=smoothstep(.0,.37,bank);
    vec2 t=p-vec2(5.66,-35.58);
    float pulse=dot(t,vec2(.489,1.742))-.793*waterClock;
    float crest=dot(t,vec2(2.835,-.911))+.681*sin(pulse)-1.54*waterClock;
    float shear=dot(t,vec2(-.789,4.627))+.567*sin(.91*t.x)+1.13*waterClock;
    float drift=office*(.43+.57*lee)*(.134+.866*rate)*(.818+.481*jet);
    height+=drift*(.0046*sin(crest)+.00251*sin(shear));
    wave-=drift*(.0046*cos(crest)*(vec2(2.835,-.911)+.681*cos(pulse)*vec2(.489,1.742))
                +.00251*cos(shear)*vec2(-.789+.516*cos(.91*t.x),4.627));
    float wind=.338+(.454+.366*jet+.218*sin(pulse))*rate;
    strength*=mix(1.,wind*(.712+.288*lee),office);
 }
 // Propagated footsteps and contact impulses are independent of plant power.
 vec2 normal=wave*strength+shock.ba;
 float border=exp(-bank*83.);
 vec2 bankNormal=terrain.ba*2.-1.;
 normal-=bankNormal*dot(bankNormal,normal)*border;
 normal+=bankNormal*.168*border;
 height=height*strength+shock.r+.002*border;
 return vec4(normal,height,terrain.r);
}
#ifndef SURFACE_VERTEX
float concentrated(vec2 entry){
 vec2 p=(entry-lightRect.xy)*lightRect.z;
 float radius=max(abs(p.x-.5),abs(p.y-.5));
 float influence=fieldReady*(1.-smoothstep(.405,.482,radius));
 if(influence<.001)return 1.;
 float densityLod=max(.57,log2(max(.001,max(length(dFdx(p)),length(dFdy(p)))*1024.)));
 vec2 spread=vec2(.00064,.00037);
 float e=textureLod(tFocusField,p,densityLod).r*.45;
 e+=.275*(textureLod(tFocusField,p+spread,densityLod).r+textureLod(tFocusField,p-spread,densityLod).r);
 return mix(1.,clamp(e,.045,5.4),influence);
}
#endif
`

const projection =
  '#define SURFACE_VERTEX\n' +
  liquid +
  /* glsl */ `
uniform vec3 lightDir;
varying vec2 undistorted;
varying float activeWater;
void main(){
 vec2 uv=position.xy;
 vec2 xz=lightRect.xy+uv*lightRect.w;
 vec4 h=readSurface(xz,0.);
 vec3 N=normalize(vec3(h.x,1.,h.y));
 vec3 R=refract(-lightDir,N,.7502);
 vec3 ref=refract(-lightDir,vec3(0.,1.,0.),.7502);
 vec2 shift=R.xz/max(.21,-R.y)-ref.xz/(-ref.y);
 vec2 offset=(shift*h.w+R.xz*h.z/max(.21,-R.y))*lightRect.z;
 undistorted=uv;
 activeWater=smoothstep(.00,.075,h.w);
 gl_Position=vec4(2.*(uv+offset)-1.,0.,1.);
}
`
const irradiance = /* glsl */ `
varying vec2 undistorted;
varying float activeWater;
uniform float resolution;
void main(){
 // Surface area before and after refraction. Folds add their energies.
 vec2 x=dFdx(undistorted)*resolution,y=dFdy(undistorted)*resolution;
 float density=min(abs(x.x*y.y-x.y*y.x),5.6);
 gl_FragColor=vec4(mix(1.,density,activeWater),0.,0.,1.);
}
`
// Specular return from the sunlit water to the long arcade and the end wall.
// Unwrap the two receivers at their common corner. The density of the resulting
// mesh is the transformed area of the ray bundle, just like the submerged pass.
// These are static architectural planes in hall 03, not a screen-space effect.
const bounceVert =
  '#define SURFACE_VERTEX\n' +
  liquid +
  /* glsl */ `
uniform vec3 lightDir;
uniform mat4 sunMatrix;
uniform highp sampler2DShadow sunMask;
varying vec2 origin;
varying float energy;
void main(){
 origin=mix(vec2(-6.4,-6.4),vec2(3.89,6.5),position.xy);
 vec4 h=readSurface(origin,2.33);
 vec3 at=vec3(origin.x,-.115+h.z,origin.y);
 vec3 normal=normalize(vec3(h.x*.94,1.,h.y*.94));
 vec3 ray=reflect(-lightDir,normal);
 float travel=min((3.89-at.x)/max(.21,ray.x),(at.z+9.)/max(.13,-ray.z));
 vec3 hit=at+travel*ray;
 float u=hit.x-3.89+hit.z+9.;
 vec2 coord=vec2((u+9.5)/26.,hit.y/6.5);
 gl_Position=vec4(coord*2.-1.,0.,1.);
 vec3 windowPt=at+lightDir*((-10.86-at.x)/lightDir.x);
 float aperture=step(2.17,windowPt.y)*step(windowPt.y,6.88)*step(windowPt.z,11.14)*step(-8.14,windowPt.z);
 vec3 s=(sunMatrix*vec4(at+vec3(0.,.014,0.),1.)).xyz*.5+.5;
 float sun=texture(sunMask,s)*aperture;
 float cosIn=clamp(dot(lightDir,normal),.03,1.);
 float f=.02037+.97963*pow(1.-cosIn,5.);
 energy=f*cosIn*sun*smoothstep(.03,.24,h.w)*smoothstep(.005,.079,ray.y);
}
`
const bounceFrag = /* glsl */ `
varying vec2 origin;
varying float energy;
void main(){
 vec2 dx=dFdx(origin)*39.384615,dy=dFdy(origin)*39.384615;
 float irradiance=energy*min(abs(dx.x*dy.y-dy.x*dx.y),36.);
 gl_FragColor=vec4(irradiance,0.,0.,1.);
}
`
const planar = /* glsl */ `
varying vec2 st;
void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}
`

function makeBands() {
  let state = 622391
  const random = () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
  const x: number[] = [],
    z: number[] = [],
    amp: number[] = [],
    speed: number[] = [],
    phase: number[] = []
  for (let i = 0; i < 32; i++) {
    const f = 2.14 * Math.pow(17, i / 31)
    const theta = 6.283185 * random() + i * 2.4
    const ax = Math.round(f * Math.cos(theta)) * (Math.PI / 3.2)
    const az = Math.round(f * Math.sin(theta)) * (Math.PI / 3.2)
    const k = Math.hypot(ax, az)
    x.push(ax)
    z.push(az)
    amp.push(((0.0067 + 0.0053 * random()) * Math.pow(f / 8, 0.081)) / k)
    speed.push(Math.sqrt((9.81 * k + 0.000074 * k * k * k) * Math.tanh(k * 0.64)) * 0.78)
    phase.push(random() * Math.PI * 2)
  }
  return { x, z, amp, speed, phase }
}
export function createWater(renderer: T.WebGLRenderer, plan: Plan, u: Params, mobile: boolean, hdr: boolean) {
  const viewAxis = new T.Vector3()
  const { depth, unit, n, offsets } = bathymetry(plan, mobile)
  const cellRate = mobile ? 53 : 74
  const h = 1 / cellRate
  const strength = ((1.27 * h) / unit) ** 2
  const target = (size: number, float: boolean, mip = false) => {
    const rt = new T.WebGLRenderTarget(size, size, {
      type: float && hdr ? T.HalfFloatType : T.UnsignedByteType,
      depthBuffer: false,
      minFilter: mip ? T.LinearMipmapLinearFilter : T.LinearFilter,
      magFilter: T.LinearFilter,
      generateMipmaps: mip,
    })
    return rt
  }
  const sheet = target(mobile ? 320 : 512, false, true)
  sheet.texture.wrapS = sheet.texture.wrapT = T.RepeatWrapping
  const updates = [target(n, true), target(n, true)]
  const size = mobile ? 512 : 1024
  const focus = target(size, true, true)
  const bounce = target(2, true, true)
  bounce.setSize(mobile ? 2 : 1024, mobile ? 2 : 256)
  const reflected = param(0)
  Object.assign(u, { tReflected: param(bounce.texture), bounceReady: reflected })
  const area = mobile ? 9 : 13.5,
    segments = mobile ? 216 : 432
  const lightRect = new T.Vector4(0, 0, 1 / area, area)
  const linked: Params = {
    plantState: u.plantState ?? param(new T.Vector4(1, 1, 1, 1)),
    waterClock: u.time,
    tBasin: param(depth),
    tActivity: param(updates[0].texture),
    tSurface: param(sheet.texture),
    tFocusField: param(focus.texture),
    chartOffset: param(offsets),
    lightRect: param(lightRect),
    fieldReady: param(0),
  }
  Object.assign(u, linked)
  const blank = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial())
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  blank.frustumCulled = false
  const shader = (uniforms: Params, fragmentShader: string, vertexShader = planar) =>
    new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    })
  const impulses = Array.from({ length: 4 }, () => new T.Vector4())
  const wave = shader(
    {
      eventsLast: linked.tActivity,
      basin: linked.tBasin,
      count: param(0),
      impulses: param(impulses),
      scale: param(unit),
      invCell: param(1 / unit),
      k2: param(strength),
      damping: param(Math.exp(-h * 0.85)),
    },
    solve
  )
  const bands = makeBands(),
    phase = new Float32Array(32)
  const pattern = shader(
    {
      fineWave: u.tWave,
      clockT: u.time,
      bandX: param(new Float32Array(bands.x)),
      bandZ: param(new Float32Array(bands.z)),
      bandAmp: param(new Float32Array(bands.amp)),
      bandPhase: param(phase),
    },
    spectrum
  )
  const lensMat = shader({ ...linked, lightDir: u.toSun, resolution: param(size) }, irradiance, projection)
  lensMat.blending = T.AdditiveBlending
  lensMat.transparent = true
  lensMat.side = T.DoubleSide
  lensMat.forceSinglePass = true
  const field = new T.Mesh(new T.PlaneGeometry(1, 1, segments, segments).translate(0.5, 0.5, 0), lensMat)
  field.frustumCulled = false
  const bounceMat = shader(
    { ...linked, lightDir: u.toSun, sunMask: u.tSun, sunMatrix: u.sunMatrix },
    bounceFrag,
    bounceVert
  )
  bounceMat.blending = T.AdditiveBlending
  bounceMat.transparent = true
  bounceMat.side = T.DoubleSide
  bounceMat.forceSinglePass = true
  const returned = new T.Mesh(
    new T.PlaneGeometry(1, 1, mobile ? 1 : 255, mobile ? 1 : 312).translate(0.5, 0.5, 0),
    bounceMat
  )
  returned.frustumCulled = false
  let ping = 0,
    accum = 0,
    lastHit = -30,
    initialized = false,
    lastDraw = -10,
    activity = false
  const queue: { p: T.Vector4; time: number }[] = []
  function impact(x: number, z: number, time: number, power: number, vx = 0, vz = 0) {
    const i = plan.water.findIndex(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d)
    if (i < 0 || !hdr) return
    const e = offsets[i],
      drop = power < 0.29
    const add = (dx: number, dz: number, t: number, amplitude: number, r2: number) => {
      queue.push({ p: new T.Vector4(x + e.x + dx, z + e.y + dz, amplitude * power, r2), time: time + t })
    }
    add(0, 0, 0, drop ? 0.042 : 0.034, drop ? 0.0034 : 0.0197)
    if (drop) return
    // Push a bow wave ahead of the shin, then a pair of smaller disturbances
    // to either side. Delayed impulses follow the current direction of travel.
    const speed = Math.max(0.35, Math.hypot(vx, vz))
    const dx = vx / speed,
      dz = vz / speed,
      reach = Math.min(0.39, 0.118 + 0.119 * speed)
    if (vx || vz) {
      add(dx * reach, dz * reach, 0.043, -0.028, 0.031)
      for (const s of [-1, 1])
        add(dx * reach * 0.54 - s * 0.105 * dz, dz * reach * 0.54 + s * 0.105 * dx, 0.118, 0.0131, 0.0116)
      add(dx * reach * 1.38, dz * reach * 1.38, 0.171, -0.01, 0.016)
    } else add(0.096, -0.084, 0.046, -0.016, 0.024)
  }
  function render(rt: T.WebGLRenderTarget, m: T.ShaderMaterial) {
    blank.material = m
    renderer.setRenderTarget(rt)
    renderer.render(blank, camera)
  }
  function clear() {
    const alpha = renderer.getClearAlpha()
    renderer.setClearAlpha(0)
    for (const rt of updates) {
      renderer.setRenderTarget(rt)
      renderer.clear()
    }
    renderer.setClearAlpha(alpha)
    queue.length = 0
    activity = false
    lastHit = -30
    accum = 0
  }
  function tick(now: number, dt: number, eye: T.PerspectiveCamera, visible: boolean) {
    if (!initialized || dt > 1.5) {
      clear()
      initialized = true
    }
    reflected.value = 0
    if (!visible) {
      linked.fieldReady.value = 0
      if (activity && now - lastHit > 6) clear()
      return
    }
    if (now !== lastDraw || dt > 1.5) {
      for (let i = 0; i < 32; i++) phase[i] = (bands.phase[i] - bands.speed[i] * now) % (Math.PI * 2)
      render(sheet, pattern)
      lastDraw = now
    }
    if (hdr && (activity || queue.length)) {
      accum = Math.min(accum + Math.min(dt, 0.09), 0.099)
      let maxSteps = 8
      while (accum >= h && maxSteps-- > 0) {
        accum -= h
        let k = 0
        for (let i = 0; i < queue.length && k < 4;) {
          if (queue[i].time > now - accum + 0.001) {
            i++
            continue
          }
          lastHit = now
          activity = true
          impulses[k++].copy(queue.splice(i, 1)[0].p)
        }
        wave.uniforms.count.value = k
        if (activity) {
          ping = 1 - ping
          render(updates[ping], wave)
          linked.tActivity.value = updates[ping].texture
        }
      }
      if (activity && now - lastHit > 5.75 && !queue.length) clear()
    }
    const p = eye.position,
      f = eye.getWorldDirection(viewAxis)
    const canLight =
      p.x < 21 &&
      hdr &&
      u.quality.value > 0.5 &&
      plan.water.some(([a, b, c, d]) => p.x > a - 8 && p.x < b + 8 && p.z > c - 8 && p.z < d + 8)
    if (canLight) {
      const snap = area / segments
      lightRect.x = Math.round((p.x + f.x * 3.55 - area * 0.5) / snap) * snap
      lightRect.y = Math.round((p.z + f.z * 3.55 - area * 0.5) / snap) * snap
      renderer.setRenderTarget(focus)
      renderer.render(field, camera)
    }
    linked.fieldReady.value = canLight ? 1 : 0
    if (canLight && !mobile && u.quality.value > 1.5 && p.z > -15.6 && p.z < 17.9 && p.x < 13.8) {
      renderer.setRenderTarget(bounce)
      renderer.render(returned, camera)
      reflected.value = 1
    }
  }
  return { impact, tick, clear }
}

// For a flat interface, a submerged point appears at the same horizontal position
// and a shallower depth. Solve Snell's equation in the vertical plane of the ray.
// Keep true positions for shading. Only the camera projection sees the virtual point.
export const apparentPosition = /* glsl */ `
uniform float mirror;
vec3 throughSurface(vec3 p){
 if((p.x>36.&&p.z>29.)||mirror>.5 || p.y>=-.115 || cameraPosition.y<=-.115)return p;
 float d=-.115-p.y;
 const float eta=.7502;
 float eyeHeight=cameraPosition.y+.115;
 vec2 lateral=p.xz-cameraPosition.xz;
 float c=dot(lateral,lateral)*(1.-eta*eta);
 float ap=d*eta;
 for(int i=0;i<6;i++){
    float h=eyeHeight+ap;
    ap=d*eta*h*inversesqrt(h*h+c);
 }
 return vec3(p.x,-.115-ap,p.z);
}
`

// Insert in the optical pass after the refracted ray and reflected room
// have been resolved. Use the floor illumination for local backscatter,
// a constant blue fog would turn a shadow into a light source.
export const floodOptics = /* glsl */ `
 vec4 shoreMap=textureLod(tBasin,bathUV(p.xz),0.);
 float shoreGap=bankDistance(shoreMap);
 if(office>.0001){
   vec2 driftUv=p.xz*.119+(.009+.019*plantState.x)*vec2(cos(.226*time+p.z),sin(.287*time+p.x));
   vec3 soil=textureLod(tField,driftUv,1.4+lod*.43).rgb;
   float quiet=exp(-7.3*shoreGap);
   float fines=.914+.491*(soil.r-.39)+.212*(soil.g-.39)+.47*quiet+.52*air;
   float veil=path*fines;
   // The deep return loses reds first. Silt thrown up by a step settles
   // before the long wake dies. Sheltered margins retain more ochre fines.
   vec3 trans=exp(-vec3(2.974,2.21,2.034)*veil);
   float incident=max(.0,dot(bottom,vec3(.248,.656,.096)));
   vec3 tint=mix(vec3(.122,.19,.173),vec3(.196,.211,.161),quiet+.16*(soil.b-.5));
   vec3 ret=incident*tint*(1.-exp(-1.43*veil));
   absorption=mix(absorption,trans,office);
   scatter=mix(scatter,ret,office);
   // The wet side of a low pier reflects part of the opposite wall.
   // Preserve the virtual image at the waterline instead of allowing a
   // bright panel on the other side of the pier to leak through it.
   float bank=1.-smoothstep(.008,.135,shoreGap);
   reflected=mix(reflected,texture2D(tMirror,suv).rgb,office*bank*(1.-smoothstep(.0,.16,thickness))*.66);
   // The thin grime film left against the walls wrinkles under shear.
   // Resolve some of the grazing microfacets lost in the normal average.
   float film=clamp(.182+.152*soil.g+.431*quiet-.119*air,.0,.65);
   F=mix(F,sqrt(F),office*film);
   if(quality>.5){
     vec2 disk=vec2(.89,-1.32)*(.93+.45*lod)/size;
     vec3 pair=texture2D(tMirror,refUV+disk).rgb+texture2D(tMirror,refUV-disk).rgb;
     reflected=mix(reflected,.5*pair,office*.356);
   }
 }
`

export const edgeOptics = /* glsl */ `
 // Angular width of the bent strip in the direction of the closest wall.
 // The same footprint keeps the line continuous in oblique views of piers.
 vec2 bankNormal=shoreMap.ba*2.-1.;
 float along=abs(dot(I.xz,bankNormal));
 float pixel=max(.0004,longest*max(along,-I.y));
 float capillary=1.-smoothstep(.0,.014+pixel,shoreGap);
 float edgeSharp=.012/max(.012,pixel);
 float film=capillary*edgeSharp;
 float rim=1.-smoothstep(.0,.009+pixel,thickness);
 // Reflections curve toward the light above the waterline. Track the
 // undistorted wall, not a second bright point behind the reflected object.
 vec3 rimLight=min(.065*reflected+.06*bottom,vec3(.021));
 vec3 wetLine=mix(min(reflected*.093,vec3(.018,.028,.033)),rimLight,office);
 color*=1.-.114*film;
 color+=(midnight?.119:1.)*wetLine*(.291*film+rim*edgeSharp*.341);
`
