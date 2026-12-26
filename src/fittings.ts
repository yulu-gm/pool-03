import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { Plan, V } from './plan'
import atlas from '../assets/atlas.json'
import { lightCommon } from './surfaces'

import { apparentPosition } from './water'
const vert =
  apparentPosition +
  /* glsl */ `
attribute vec3 hue;
attribute float finish;
attribute vec2 lm;
varying vec3 P,N,color;
varying vec2 texCoord,uvL;
varying float m;
void main(){
  P=position; N=normal; color=hue; texCoord=uv; m=finish; uvL=lm;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(throughSurface(position),1.);
}
`
const frag =
  lightCommon +
  /* glsl */ `
uniform sampler2D tLabels,tLight,tCeramic;
uniform samplerCube tEnv;
varying vec3 P,N,color;
varying vec2 texCoord,uvL;
varying float m;
void main(){
 // Keep alpha tests at the end. All lanes must finish texture filtering and
 // screen-space derivatives before transparent parts of a stencil are killed.
 float coverage=1.;
 vec3 n=normalize(N);
 vec3 V=normalize(cameraPosition-P);
 vec2 f=vec2(P.x+P.z*.392,P.y+P.z*.924);
 vec3 micro=texture2D(tField,f*1.72).rgb-.5;
 float dirt=texture2D(tField,f*.59).r;
 vec3 c=color;
 if(m>2.9&&m<4.2){
   vec4 decal=texture2D(tLabels,texCoord);
   coverage=decal.a;
   c*=decal.rgb;
   if(m<3.6){
   float joint=min(abs(fract(P.y/.151+.5)-.5),abs(fract((abs(n.x)>.5?P.z:P.x)/.151+.5)-.5));
   float chip=texture2D(tField,f*3.66).g*.66+.34*texture2D(tField,f*.43).r;
   if(chip>.792)coverage=0.;
   c*=.92+.23*dirt+.29*micro.g;
   float slot=1.-smoothstep(.004,.017,joint);
   c+=vec3(.168,.166,.147)*slot*.5+smoothstep(.69,.81,chip)*vec3(.26,.233,.191);
   c*=1.-.27*slot;
   }
 }
 if(m>4.5&&m<5.5){
   float lane=abs(fract(texCoord.x+.5)-.5);
   float cut=(1.-smoothstep(.22,.26,lane))*(1.-smoothstep(.35,.39,abs(texCoord.y-.5)));
   c*=mix(1.,.051,cut*(1.-smoothstep(.32,.8,fwidth(texCoord.x))));
   c*=.72+.45*dirt;
 }
 float weather=0.,bead=0.,rim=0.,grain=0.;
 bool pipe=m>5.5&&m<6.5;
 if(pipe){
   // Tube UVs are physical distance along and around the rail.
   vec2 q=texCoord;
   vec3 dp1=dFdx(P),dp2=dFdy(P);
   vec2 ds=dFdx(q),dt=dFdy(q);
   float orient=sign(ds.x*dt.y-dt.x*ds.y);
   vec3 tangent=normalize((dp1*dt.y-dp2*ds.y)*orient+vec3(1.e-8));
   vec3 bitangent=normalize((dp2*ds.x-dp1*dt.x)*orient+vec3(1.e-8));
   float aa=max(length(ds),length(dt));
   vec3 tool=texture2D(tField,q*vec2(1.73,28.)).rgb-.5;
   vec3 stains=texture2D(tField,q*.92+P.zy*.441).rgb;
   vec2 tiles=q*vec2(70.,84.);
   vec2 id=floor(tiles);
   vec2 spot=fract(tiles)-.5-.32*(vec2(hash21(id+18.),hash21(id+11.9))-.5);
   float rad=mix(.035,.191,sq(hash21(id+5.61)));
   spot.x*=mix(.70,1.09,hash21(id+1.76));
   spot.y+=.12*spot.x*(hash21(id)-.5);
   spot.x+=.085*spot.y*spot.y;
   float d=length(spot);
   float wetEdge=(1.-smoothstep(.0021,.006,aa))*step(.681,hash21(id+12.12))*smoothstep(-.12,.044,P.y);
   bead=(1.-smoothstep(rad-aa*31.,rad+aa*35.,d))*wetEdge;
   vec2 light2=normalize(vec2(dot(tangent,toSun),dot(bitangent,toSun))+vec2(.031,.024));
   vec2 rel=spot/max(.00001,rad);
   float arc=pow(max(.0,dot(light2,normalize(spot+.0001))),4.);
   float pin=1.-smoothstep(.05,.26+aa*143.,length(rel+.41*light2));
   rim=wetEdge*((1.-smoothstep(.005,.021+aa*34.,abs(d-rad)))*(.074+.69*arc)+1.61*pin);
   grain=tool.g*.44+tool.r*.48+micro.r*.24;
   weather=smoothstep(.48,.84,stains.r*.8+dirt*.42)*.64;
   weather+=.32*exp(-abs(P.y+.096)*39.)+.36*exp(-abs(P.y)*23.);
   weather=clamp(weather+.23*grain,0.,1.);
   vec2 grad=.014*vec2(grain*.46,tool.r+grain);
   grad+=bead*rel*.53;
   n=normalize(n+tangent*grad.x+bitangent*grad.y+.017*micro*weather);
   c*=1.-vec3(.09,.126,.16)*weather;
 }else if(m>6.5&&m<8.2){
   float textureA=texture2D(tField,f*3.01).r;
   float age=texture2D(tField,f*.41+P.yz*.57).r;
   if(m>7.5){
      float braid=texCoord.x*213.+texCoord.y*3.;
      float roughThread=sin(braid*6.283)*max(0.,1.-fwidth(braid));
      c*=.81+.17*roughThread+.32*(textureA-.5)+.18*micro.r;
   }else{
      float ring=length(vec2(fract(texCoord.y+.25)-.5,0.));
      float mould=smoothstep(.486,.498,ring);
      float rub=smoothstep(.57,.81,.39*micro.g+.62*textureA+.32*age);
      float fade=smoothstep(.09,.91,age);
      c=mix(c,vec3(.62,.56,.456),(.12*fade+.59*rub)*(1.-mould));
      c*=.927+.23*micro.g+.153*(textureA-.5)-.34*mould;
   }
   n=normalize(n+.066*micro);
 }
 float lambert=dot(n,toSun);
 float sun=sunAt(P,n)*max(0.,lambert);
 vec3 lm=(exp2(texture2D(tLight,uvL).rgb*8.)-1.)/30.;
 lm=max(lm,vec3(.035,.037,.035));
 vec3 key=normalize(vec3(-.45,.82,.33));
 vec3 bounced=lm*(.48+.44*max(.0,dot(n,key))+.28*max(.0,n.y)+.121*abs(n.x));
 vec3 l=bounced+sunColor*sun+torch(P,n)+vec3(.006);
 vec3 r=reflect(-V,normalize(n+.018*micro));
 float f0=pow(sat(1.-abs(dot(V,n))),4.);
 vec3 outColor=l*c*(.95+.133*micro.g+.087*dirt);
 if((m>0.9&&m<2.1)||pipe){
   float polish=pipe?.854-.19*weather:(m<1.5?.83:.437);
   vec3 sampleDir=r;
   if(P.x<10.&&P.x> -10.&&P.z> -9.&&P.z<12.){
      vec3 edge=mix(vec3(-10.,-.115,-9.),vec3(10.,7.6,12.),step(vec3(0.),r));
      vec3 d=abs(edge-P)/max(abs(r),vec3(.0001));
      vec3 bouncedRay=P+r*min(d.x,min(d.y,d.z));
      sampleDir=bouncedRay-vec3(-1.6,1.36,4.6);
   }
   vec3 env=textureLod(tEnv,sampleDir,pipe?.48+1.43*weather:2.06-polish*1.47).rgb;
   if(P.x>10.6||(P.x>3.75&&P.z< -9.56)){
      env=mix(vec3(.042,.032,.018),vec3(1.27,1.12,.72),pow(sat(r.y),6.));
   }else{
      env=pow(env,vec3(1.17))*(.68+.1*dirt);
      env*=.48+.52*smoothstep(.018,.29,abs(r.y));
      float blue=smoothstep(-.03,.54,-r.y);
      env+=vec3(.008,.087,.116)*blue;
      if(pipe)env+=blue*vec3(.003,.048,.056)*min(1.,surge(P.xz+vec2(.55,.1)*r.xz));
   }
   outColor=mix(outColor,env*(c*.77+.27)*(.7+.55*f0),polish);
   float s=pow(max(.0001,dot(r,toSun)),470.);
   outColor+=sunColor*s*sun*2.;
   if(pipe){
     outColor*=vec3(.98,1.,1.)*(1.+.31*grain)-vec3(.073,.109,.152)*weather;
     outColor+=vec3(.039,.041,.039)*weather*(.4+dirt);
     outColor+=vec3(.265,.30,.331)*rim;
     outColor*=1.-bead*.31;
     outColor+=.22*torch(P,n)*pow(max(.0,dot(V,n)),26.);
   }
 }else if(m<.9||m>5.5){
   float sp=pow(max(.0001,dot(r,toSun)),91.);
   outColor+=vec3(.042,.054,.062)*(f0+.08)+sunColor*sun*sp*.14;
   outColor+=.036*min(vec3(1.4),textureCube(tEnv,r,3.6).rgb)*(.55+f0);
   outColor*=1.-.49*exp(-abs(P.y)*14.);
 }
 if(P.y<-.115)outColor*=absorb(P);
 if(coverage<.43||(mirror>.5&&P.y<-.114))discard;
 gl_FragColor=vec4(m>3.6&&m<4.2?c:haze(outColor,P),1.);
}
`

const pi = Math.PI
const steel: V = [0.69, 0.72, 0.73],
  chrome: V = [0.76, 0.78, 0.779],
  enamel: V = [0.63, 0.65, 0.62],
  dark: V = [0.027, 0.034, 0.039],
  brushed: V = [0.36, 0.39, 0.387],
  navy: V = [0.03, 0.078, 0.114],
  rubber: V = [0.017, 0.019, 0.02],
  orange: V = [0.725, 0.064, 0.017],
  rope: V = [0.75, 0.68, 0.46]
const clamp = (v: number) => Math.max(0, Math.min(v, 1))
const v3 = (v: V) => new T.Vector3(...v)
const size2 = (v: V) => v[0] * v[0] + v[1] * v[1] + v[2] * v[2]

export function makeFittings(plan: Plan, uniforms: Record<string, T.IUniform>) {
  const vs: number[] = [],
    ns: number[] = [],
    uv: number[] = [],
    hue: number[] = [],
    material: number[] = [],
    lm: number[] = [],
    tri: number[] = []
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 1024
  const ctx = canvas.getContext('2d')!,
    labels = new Map<string, number>()
  const labelTex = new T.CanvasTexture(canvas)
  labelTex.anisotropy = 8
  const point = new T.Vector3(),
    nrm = new T.Vector3(),
    orient = new T.Matrix4()
  const parent = new T.Matrix4(),
    local = new T.Matrix4()
  let surfaceIndex = 0
  const cached = plan.faces.map((f, id) => ({ f, id, wi: 1 / size2(f.u), hi: 1 / size2(f.v) }))
  function findSupport(p: V, normal: V) {
    let d = 1e6
    for (const { f, id, wi, hi } of cached) {
      if (f.n[0] * normal[0] + f.n[1] * normal[1] + f.n[2] * normal[2] < 0.98 || f.m === 9 || f.m === 10)
        continue
      const a = p[0] - f.p[0],
        b = p[1] - f.p[1],
        c = p[2] - f.p[2]
      const u = clamp((f.u[0] * a + f.u[1] * b + f.u[2] * c) * wi),
        v = clamp((f.v[0] * a + f.v[1] * b + f.v[2] * c) * hi)
      const error =
        (a - u * f.u[0] - v * f.v[0]) ** 2 +
        (b - u * f.u[1] - v * f.v[1]) ** 2 +
        (c - u * f.u[2] - v * f.v[2]) ** 2
      if (error < d) {
        surfaceIndex = id
        d = error
      }
    }
  }
  function add(geometry: T.BufferGeometry, p: V, c: V, m = 0, rot: V = [0, 0, 0], label = -1, repeat = 1) {
    const g = geometry.attributes
    const start = vs.length / 3
    const support = cached[surfaceIndex]
    const { f, wi, hi } = support,
      [x, y, w, h] = atlas.rects[surfaceIndex]
    local
      .makeRotationFromEuler(new T.Euler(...rot))
      .setPosition(...p)
      .premultiply(parent)
    orient.extractRotation(local)
    for (let i = 0; i < g.position.count; i++) {
      point.fromBufferAttribute(g.position, i).applyMatrix4(local)
      nrm.fromBufferAttribute(g.normal, i).transformDirection(orient)
      vs.push(point.x, point.y, point.z)
      ns.push(nrm.x, nrm.y, nrm.z)
      const px = point.x - f.p[0],
        py = point.y - f.p[1],
        pz = point.z - f.p[2]
      const a = clamp((f.u[0] * px + f.u[1] * py + f.u[2] * pz) * wi)
      const b = clamp((f.v[0] * px + f.v[1] * py + f.v[2] * pz) * hi)
      lm.push((x + 0.5 + (w - 1) * a) / atlas.width, (y + 0.5 + (h - 1) * b) / atlas.height)
      const u = g.uv.getX(i),
        v = g.uv.getY(i)
      if (label >= 0)
        uv.push(((label % 4) + u * 0.992 + 0.004) / 4, 1 - (Math.floor(label / 4) + 0.996 - v * 0.992) / 4)
      else uv.push(u * repeat, v)
      hue.push(...c)
      material.push(m)
    }
    if (geometry.index) for (const i of geometry.index.array) tri.push(i + start)
    else for (let i = 0; i < g.position.count; i++) tri.push(i + start)
    geometry.dispose()
  }
  const box = (p: V, size: V, c: V, m = 0, r = 0, rot?: V) =>
    add(r > 0 ? new RoundedBoxGeometry(...size, 1, r) : new T.BoxGeometry(...size), p, c, m, rot)
  function cylinder(p: V, r: number, h: number, c: V = steel, m = 1, rot?: V, r2 = r, sides = 20) {
    add(new T.CylinderGeometry(r, r2, h, sides), p, c, m, rot)
  }
  function tube(points: V[], r: number, c: V = chrome, m = 1, steps = 36, sides = 12) {
    const path = new T.CatmullRomCurve3(points.map(v3), false, 'centripetal')
    const tubeMesh = new T.TubeGeometry(path, steps, r, sides, false)
    const finish = c === rope ? 8 : m === 1 ? 6 : m
    const len = path.getLength()
    const tc = tubeMesh.getAttribute('uv')
    for (let i = 0; i < tc.count; i++)
      tc.setXY(i, tc.getX(i) * len, tc.getY(i) * (finish === 6 ? 2 * pi * r : 1))
    add(tubeMesh, [0, 0, 0], c, finish)
  }
  function foot(x: number, y: number, z: number) {
    cylinder([x, y + 0.003, z], 0.069, 0.006, rubber, 0)
    cylinder([x, y + 0.014, z], 0.054, 0.021, brushed, 1, undefined, 0.068, 28)
    cylinder([x, y + 0.028, z], 0.029, 0.015, chrome, 1)
    for (let i = 0; i < 3; i++) {
      const a = (i * 2 * pi) / 3
      cylinder(
        [x + 0.046 * Math.sin(a), y + 0.027, z + 0.046 * Math.cos(a)],
        0.006,
        0.008,
        brushed,
        2,
        undefined,
        0.006,
        6
      )
    }
  }
  function label(tag: string) {
    if (labels.has(tag)) return labels.get(tag)!
    const index = labels.size
    labels.set(tag, index)
    ctx.save()
    ctx.translate(512 * (index % 4), 256 * Math.floor(index / 4))
    ctx.beginPath()
    ctx.rect(6, 5, 500, 246)
    ctx.clip()
    ctx.fillStyle = 'white'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    if (tag === 'exit') {
      ctx.fillStyle = '#005531'
      ctx.fillRect(0, 0, 512, 256)
      ctx.strokeStyle = '#cbffea'
      ctx.lineWidth = 6
      ctx.strokeRect(11, 11, 490, 234)
      ctx.fillStyle = 'white'
      ctx.fillRect(286, 35, 115, 187)
      ctx.fillStyle = '#005531'
      ctx.fillRect(330, 51, 71, 171)
      ctx.fillStyle = 'white'
      ctx.beginPath()
      ctx.arc(323, 66, 15, 0, 2 * pi)
      ctx.fill()
      ctx.lineCap = 'round'
      ctx.lineWidth = 17
      ctx.strokeStyle = 'white'
      const path = (p: number[][]) => {
        ctx.beginPath()
        ctx.moveTo(p[0][0], p[0][1])
        p.slice(1).forEach(([x, y]) => ctx.lineTo(x, y))
        ctx.stroke()
      }
      path([
        [213, 130],
        [79, 130],
        [129, 86],
      ])
      path([
        [79, 130],
        [129, 174],
      ])
      path([
        [290, 126],
        [317, 97],
        [350, 98],
        [371, 124],
      ])
      path([
        [333, 96],
        [315, 147],
        [361, 157],
        [379, 199],
      ])
      path([
        [315, 147],
        [286, 183],
        [252, 200],
      ])
    } else {
      ctx.font = tag.length < 3 ? 'bold 250px Arial' : 'bold 136px Arial'
      ctx.translate(256, 133)
      if (tag.length < 3) ctx.scale(0.91, 1.18)
      ctx.fillText(tag, 0, 0, 484)
    }
    ctx.restore()
    return index
  }
  function print(tag: string, p: V, w: number, h: number, c: V = navy, onFloor = false, lit = false) {
    add(new T.PlaneGeometry(w, h), p, c, lit ? 4 : 3, onFloor ? [-pi / 2, 0, 0] : [0, 0, 0], label(tag))
  }
  for (const { kind, p, r, size, tag } of plan.prop) {
    parent
      .makeRotationY(r)
      .scale(new T.Vector3(size, size, size))
      .setPosition(...p)
    const upright =
      kind === 'ladder' || kind === 'rail' || kind === 'stairRail' || kind === 'depth' || kind === 'drain'
    findSupport(p, upright ? [0, 1, 0] : kind === 'vent' ? [0, -1, 0] : [Math.sin(r), 0, Math.cos(r)])
    switch (kind) {
      case 'rail': {
        tube(
          [
            [0, 0.003, 0.39],
            [0, 0.59, 0.39],
            [0, 0.784, 0.39],
            [0, 0.879, 0.35],
            [0, 0.914, 0.289],
            [0, 0.915, 0.184],
            [0, 0.904, 0.076],
            [0, 0.86, -0.084],
            [0, 0.648, -0.587],
            [0, 0.367, -1.267],
            [0, 0.274, -1.496],
            [0, 0.209, -1.582],
            [0, 0.134, -1.61],
            [0, -0.226, -1.61],
            [0, -0.85, -1.61],
          ],
          0.024,
          steel,
          1,
          144,
          20
        )
        foot(0, 0, 0.39)
        foot(0, -0.85, -1.61)
        cylinder([0, 0.144, -0.646], 0.019, 0.975, steel)
        foot(0, -0.34, -0.646)
        break
      }
      case 'clerestory': {
        for (const x of [-1.985, 0, 1.985]) box([x, 2.445, 0.046], [0.046, 4.89, 0.094], brushed, 2)
        for (const y of [0.044, 3.939, 4.846]) box([0, y, 0.046], [4.02, 0.062, 0.094], brushed, 2)
        box([0, -0.012, 0.066], [4.23, 0.078, 0.173], enamel)
        break
      }
      case 'stairRail': {
        tube(
          [
            [0, 0.15, -0.08],
            [0, 0.658, -0.08],
            [0, 0.832, -0.043],
            [0, 0.88, 0.047],
            [0, 0.847, 0.201],
            [0, -2.215, 7.678],
            [0, -2.311, 7.817],
            [0, -2.424, 7.865],
            [0, -3.03, 7.865],
          ],
          0.028,
          chrome,
          1,
          90,
          16
        )
        for (let i = 2; i <= 16; i += 2) {
          let y = 0.21 - i * 0.18,
            z = 0.44 * i - 0.221
          cylinder([0, y + 0.41, z], 0.018, 0.82, steel)
          foot(0, y, z)
        }
        break
      }
      case 'ladder': {
        for (const x of [-0.298, 0.298]) {
          tube(
            [
              [x, 0, 0.334],
              [x, 0.55, 0.334],
              [x, 0.69, 0.31],
              [x, 0.777, 0.244],
              [x, 0.826, 0.157],
              [x, 0.841, 0.054],
              [x, 0.834, -0.037],
              [x, 0.791, -0.124],
              [x, 0.723, -0.182],
              [x, 0.617, -0.217],
              [x, 0.389, -0.225],
              [x, -0.424, -0.225],
              [x, -0.517, -0.207],
              [x, -0.559, -0.164],
              [x, -0.574, -0.084],
              [x, -0.574, -0.012],
            ],
            0.023,
            steel,
            1,
            105,
            20
          )
          foot(x, 0, 0.334)
          cylinder([x, -0.574, -0.023], 0.038, 0.041, rubber, 0, [pi / 2, 0, 0])
        }
        for (const y of [-0.16, -0.44]) {
          box([0, y, -0.22], [0.587, 0.033, 0.104], chrome, 1, 0.009)
          box([0, y + 0.021, -0.22], [0.504, 0.011, 0.077], rubber, 0)
        }
        break
      }
      case 'drain': {
        parent.makeRotationY(r).setPosition(...p)
        add(
          new T.PlaneGeometry(size, 0.114),
          [0, 0, 0],
          [0.37, 0.379, 0.36],
          5,
          [-pi / 2, 0, 0],
          -1,
          size * 47
        )
        for (const z of [-0.063, 0.063]) box([0, 0, z], [size, 0.003, 0.008], brushed, 2)
        break
      }
      case 'number':
        print(tag, [0, 0, 0], 2.56, 1.28, [0.046, 0.109, 0.142])
        break
      case 'arrow':
        print(tag, [0, 0, 0], 1.96, 0.98)
        break
      case 'depth':
        print(tag, [0, 0, 0], 0.72, 0.36, [0.022, 0.046, 0.064], true)
        break
      case 'ring': {
        box([0, 0.29, 0.024], [0.143, 0.174, 0.096], brushed, 2, 0.012)
        box([0, 0.261, 0.086], [0.066, 0.055, 0.15], steel, 2, 0.009)
        add(new T.TorusGeometry(0.316, 0.082, 19, 80), [0, 0, 0.124], orange, 7)
        for (let i = 0; i < 4; i++) {
          const a = pi * 0.25 + (i * pi) / 2
          add(new T.TorusGeometry(0.316, 0.0865, 20, 18, 0.33), [0, 0, 0.124], enamel, 7, [0, 0, a - 0.165])
          const ropePath: V[] = []
          for (let j = 0; j <= 20; j++) {
            let f = j / 20,
              t = a + (f * pi) / 2,
              sag = Math.sin(pi * f),
              radius = 0.394 + 0.041 * sag
            ropePath.push([radius * Math.cos(t), radius * Math.sin(t) - 0.053 * sag, 0.126 + 0.03 * sag])
          }
          tube(ropePath, 0.009, rope, 0, 21, 7)
        }
        tube(
          [
            [-0.245, -0.282, 0.085],
            [-0.23, -0.47, 0.088],
            [-0.175, -0.82, 0.053],
            [-0.053, -0.965, 0.052],
            [0.048, -0.93, 0.062],
            [0.073, -0.705, 0.049],
            [-0.03, -0.435, 0.067],
            [-0.034, -0.29, 0.07],
          ],
          0.0085,
          rope,
          0,
          32,
          7
        )
        tube(
          [
            [-0.26, -0.245, 0.076],
            [-0.26, -0.48, 0.091],
            [-0.116, -0.735, 0.069],
            [0.064, -0.744, 0.078],
            [0.018, -0.41, 0.07],
            [0.013, -0.28, 0.07],
          ],
          0.008,
          rope,
          0,
          26,
          7
        )
        break
      }
      case 'locker': {
        box([0, 0.938, 0.21], [0.455, 1.87, 0.42], dark)
        box([0, 0.037, 0.202], [0.448, 0.063, 0.42], [0.09, 0.125, 0.127])
        const patina = 0.022 * Math.sin(37 * p[0])
        box(
          [0, 0.966, 0.419],
          [0.444, 1.792, 0.036],
          [0.214 + patina, 0.398 + patina, 0.369 + patina],
          0,
          0.008
        )
        for (const y of [0.16, 1.68])
          for (let i = 0; i < 5; i++) {
            box([0, y + i * 0.027, 0.439], [0.243, 0.011, 0.004], rubber)
            box([0, y + 0.008 + i * 0.027, 0.443], [0.242, 0.006, 0.014], [0.215, 0.384, 0.36])
          }
        box([0.156, 0.91, 0.445], [0.051, 0.163, 0.028], brushed, 2, 0.006)
        cylinder([0.156, 0.955, 0.46], 0.019, 0.016, steel, 1, [pi / 2, 0, 0])
        box([0.156, 0.955, 0.47], [0.003, 0.019, 0.002], rubber)
        box([0, 1.476, 0.439], [0.112, 0.052, 0.008], enamel)
        print(String(11 + Math.round((p[0] + 2.14) / 0.46)), [0, 1.476, 0.444], 0.072, 0.036)
        break
      }
      case 'shower': {
        // Escutcheons sit flush with the tile, with a short return behind the valve.
        for (const x of [-0.093, 0.093]) {
          cylinder([x, 0.97, -0.648], 0.061, 0.026, brushed, 2, [pi / 2, 0, 0], 0.052, 24)
          cylinder([x, 0.97, -0.607], 0.024, 0.088, steel, 1, [pi / 2, 0, 0])
        }
        for (const y of [1.16, 2.014]) {
          cylinder([0, y, -0.653], 0.039, 0.016, chrome, 1, [pi / 2, 0, 0])
          cylinder([0, y, -0.58], 0.008, 0.15, brushed, 2, [pi / 2, 0, 0])
          cylinder([0, y, -0.503], 0.018, 0.024, steel)
        }
        tube(
          [
            [0, 0.97, -0.652],
            [0, 0.97, -0.534],
            [0, 1.056, -0.503],
            [0, 2.06, -0.503],
            [0, 2.153, -0.482],
            [0, 2.191, -0.426],
            [0, 2.201, -0.19],
            [0, 2.18, -0.112],
            [0, 2.115, -0.085],
          ],
          0.014,
          chrome,
          1,
          30
        )
        box([0, 0.973, -0.571], [0.26, 0.068, 0.053], steel, 2, 0.012)
        for (const x of [-0.093, 0.093]) {
          cylinder([x, 0.97, -0.518], 0.036, 0.082, enamel, 0, [pi / 2, 0, 0])
          cylinder([x, 0.97, -0.473], 0.03, 0.008, brushed, 2, [pi / 2, 0, 0])
          cylinder([x, 0.97, -0.468], 0.016, 0.004, x < 0 ? [0.56, 0.046, 0.038] : [0.068, 0.24, 0.52], 0, [
            pi / 2,
            0,
            0,
          ])
        }
        cylinder([0, 2.089, -0.075], 0.032, 0.063, steel, 1, [-0.25, 0, 0], 0.089, 36)
        cylinder([0, 2.054, -0.068], 0.078, 0.012, brushed, 2, [-0.25, 0, 0], 0.078, 36)
        for (const [radius, count] of [
          [0.019, 8],
          [0.036, 12],
          [0.051, 16],
          [0.066, 20],
        ]) {
          for (let i = 0; i < count; i++) {
            const a = (2 * pi * i) / count,
              x = radius * Math.sin(a),
              z = radius * Math.cos(a)
            cylinder(
              [x, 2.046 + z * Math.sin(0.25), -0.066 + z * Math.cos(0.25)],
              0.00265,
              0.004,
              rubber,
              0,
              [-0.25, 0, 0],
              0.0027,
              7
            )
          }
        }
        // Slotted grate and an inset frame, lit by the floor beneath this bay.
        findSupport(p, [0, 1, 0])
        box([0, 0.001, 0.184], [0.172, 0.002, 0.172], rubber)
        box([0, 0.002, 0.184], [0.16, 0.002, 0.16], brushed, 2)
        for (const x of [-0.032, 0.032]) {
          add(
            new T.PlaneGeometry(0.136, 0.059),
            [x, 0.0034, 0.184],
            brushed,
            5,
            [-pi / 2, 0, pi / 2],
            -1,
            9
          )
        }
        for (const x of [-0.065, 0.065])
          for (const z of [0.119, 0.249]) {
            cylinder([x, 0.0032, z], 0.005, 0.002, steel, 1, undefined, 0.005, 8)
            box([x, 0.0046, z], [0.005, 0.001, 0.001], rubber)
          }
        break
      }
      case 'socket': {
        box([0, 0, 0.006], [0.147, 0.092, 0.012], [0.702, 0.66, 0.512], 0, 0.004)
        for (const x of [-0.034, 0.034]) {
          for (const side of [-1, 1]) box([x + 0.009 * side, 0.008, 0.013], [0.004, 0.016, 0.002], rubber)
          cylinder([x, -0.012, 0.013], 0.004, 0.002, rubber, 0, [pi / 2, 0, 0], 0.004, 8)
        }
        break
      }
      case 'vent': {
        box([0, 0, 0], [1.14, 0.023, 0.54], rubber)
        for (let i = 0; i < 7; i++)
          box([0, -0.006, 0], [1.13 - i * 0.072, 0.018, 0.522 - i * 0.072], [0.321, 0.291, 0.241])
        add(
          new T.PlaneGeometry(1.09, 0.487),
          [0, -0.019, 0],
          [0.211, 0.19, 0.141],
          5,
          [pi / 2, 0, 0],
          -1,
          46
        )
        break
      }
      case 'exit': {
        const ceiling = p[2] < -30.56 ? 2.72 : 2.76
        const gap = ceiling - p[1]
        box([0, (gap + 0.129) / 2, 0], [0.026, gap - 0.129, 0.037], brushed, 2)
        box([0, gap - 0.008, 0], [0.098, 0.018, 0.082], brushed, 2, 0.004)
        box([0, 0, 0], [0.55, 0.28, 0.084], [0.138, 0.16, 0.14], 0, 0.008)
        print('exit', [0, 0, 0.043], 0.508, 0.247, [1.4, 1.84, 1.55], false, true)
        add(
          new T.PlaneGeometry(0.508, 0.247),
          [0, 0, -0.043],
          [0.72, 1.06, 0.79],
          4,
          [0, pi, 0],
          label('exit')
        )
        break
      }
      case 'serviceDoor': {
        box([0, 1.125, 0.018], [1.14, 2.25, 0.064], [0.194, 0.146, 0.065], 0, 0.008)
        box([0, 1.07, 0.052], [1.01, 2.14, 0.012], dark)
        box([0, 1.073, 0.058], [0.994, 2.123, 0.013], [0.383, 0.312, 0.159], 0, 0.004)
        for (const x of [-0.31, 0.31]) box([x, 1.53, 0.066], [0.009, 0.32, 0.009], brushed, 2)
        box([0, 1.53, 0.069], [0.627, 0.293, 0.006], [0.052, 0.049, 0.032], 0)
        box([0.384, 1.036, 0.07], [0.068, 0.24, 0.021], brushed, 2, 0.007)
        tube(
          [
            [0.383, 1.1, 0.075],
            [0.383, 1.1, 0.122],
            [0.36, 1.1, 0.149],
            [0.241, 1.1, 0.15],
          ],
          0.014,
          steel,
          1,
          10
        )
        box([0, 0.141, 0.073], [0.942, 0.204, 0.009], brushed, 2)
        break
      }
    }
  }
  const geometry = new T.BufferGeometry()
  for (const [name, size, arr] of [
    ['position', 3, vs],
    ['normal', 3, ns],
    ['uv', 2, uv],
    ['finish', 1, material],
    ['hue', 3, hue],
    ['lm', 2, lm],
  ] as const)
    geometry.setAttribute(name, new T.Float32BufferAttribute(arr, size))
  geometry.setIndex(tri)
  const mesh = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      uniforms: { ...uniforms, tLabels: { value: labelTex } },
    })
  )
  mesh.layers.enable(1)
  return mesh
}
