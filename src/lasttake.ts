import * as T from 'three'
import { type Studio, X, pi, seeded } from './workshop'
import { skin, twill, rubber } from './organic'
import { between, segment, shell, tripod, vec } from './puppet'
import { swimmer, poolRoute } from './shoal'
import { identity } from './receiver'
import { SEA } from './plan'
import { catchAt, rail, tapes, rollOver } from './incident'

const { min, max, sin, cos, abs } = Math
const ease = (a: number, b: number, v: number) => T.MathUtils.smoothstep(v, a, b)
const chalk = 0xd8d3b1,
  navy = 0x394853,
  canvas = 0xb8ac8c,
  seam = 0x84775e

// A cutaway in the B1 dub: the right hand makes contact with the moving
// plunger. The same red cuff is visible on the parking and pool tapes.
export function clerkBell(studio: Studio, scene: T.Scene) {
  const k = studio.kit()
  const tone = 0xbd8868,
    pale = 0xd6a180
  const { ball, pipe, rod, cyl } = k
  ball([0.124, 0.055, 0.013], [0.062, 0.023, 0.049], tone, skin, [0.06, 0, 0.068], 22)
  ball([0.132, 0.044, -0.018], [0.048, 0.023, 0.025], tone, skin)
  // Long finger and index on the brass, two partly flexed alongside.
  for (let j = 0; j < 4; j++) {
    const z = (j - 0.5) * 0.021
    const offset = [0.006, 0, 0.014, 0.036][j]
    const raised = j < 2 ? 0 : j === 2 ? 0.006 : 0.014
    const tip: [number, number, number] = [offset, 0.009 + raised, z]
    const pad: [number, number, number] = [0.018 + offset, 0.019 + raised, z]
    const mid: [number, number, number] = [0.044 + offset * 0.82, 0.039 + raised, z + 0.001]
    const base: [number, number, number] = [0.077 + offset * 0.44, 0.052, z + 0.003]
    const r = 0.0114 - 0.00083 * Math.abs(j - 1)
    pipe([tip, pad, mid, base, [0.116, 0.057, z]], r, tone, skin, 16, 10)
    ball(base, [r * 1.36, r * 1.24, r * 1.12], tone, skin, X, 10)
    ball(mid, [r * 1.08, r * 1.08, r * 1.08], tone, skin, X, 9)
    ball(tip, [r, r * 0.87, r], tone, skin, X, 11)
    ball([tip[0] + 0.003, tip[1] + 0.01, z], [0.008, 0.002, 0.006], pale, skin, [0, 0, 0.36], 10)
    rod([base[0], 0.063, z], [0.154, 0.076, 0.65 * z], 0.0031, 0xc58e6b, skin, 0.0021, 5)
  }
  pipe(
    [
      [0.148, 0.046, -0.012],
      [0.116, 0.041, -0.04],
      [0.092, 0.02, -0.061],
      [0.068, 0.018, -0.063],
    ],
    0.0143,
    tone,
    skin,
    13,
    10
  )
  ball([0.068, 0.018, -0.063], [0.015, 0.014, 0.014], tone, skin, X, 12)
  rod([0.145, 0.056, 0.01], [0.247, 0.061, 0.021], 0.031, tone, skin, 0.042, 18)
  rod([0.179, 0.057, 0.015], [0.752, -0.096, 0.094], 0.049, canvas, twill, 0.101, 22)
  for (let i of [0, 0.018, 0.063, 0.108, 0.174]) {
    const h = 0.057 - i * 0.22
    cyl(
      [0.19 + i, h, 0.017 + i * 0.127],
      0.052 + i * 0.084,
      0.018,
      seam,
      twill,
      [0, -0.126, 1.329],
      0.051 + i * 0.094,
      20
    )
  }
  const ring: [number, number, number] = [0, -0.136, 1.319]
  cyl([0.296, 0.026, 0.032], 0.067, 0.095, 0xb2210b, twill, ring, 0.063, 24)
  for (let x of [0.274, 0.296])
    cyl(
      [x, 0.027 - (x - 0.296) * 0.24, 0.032 + (x - 0.296) * 0.142],
      0.068,
      0.008,
      0xfbe3b2,
      twill,
      ring,
      0.068,
      24
    )
  pipe(
    [
      [0.299, -0.026, 0.061],
      [0.312, -0.054, 0.077],
      [0.356, -0.098, 0.051],
    ],
    0.008,
    0x932210,
    twill,
    9,
    5
  )
  const wrist = k.finish()
  wrist.scale.z = -1
  wrist.visible = false
  scene.add(wrist)
  return (t: number, cap: number) => {
    wrist.visible = t > -0.67 && t < 1.09
    if (!wrist.visible) return
    const lean = 1 - ease(-0.61, -0.032, t) + ease(0.287, 1.012, t)
    const touch = ease(-0.172, -0.021, t) * (1 - ease(0.204, 0.339, t))
    wrist.position.set(
      23.56 + 0.846 * lean,
      cap + 0.165 + 0.069 * (1 - touch) + 0.093 * sin(lean * pi) - 0.154 * lean,
      35.39 - 0.461 * lean
    )
    wrist.rotation.set(-0.034 - 0.16 * lean, 0.622 + 0.212 * lean, 0.063 - 0.21 * lean, 'YXZ')
  }
}

// Last sweep of the night camera. In the present, the same animal takes
// the same turn. Shift only the head of the spline, well clear of the steps.
export function crossing(t: number) {
  const channel = poolRoute(-43)
  const d = channel.length - 3.37 + t * 1.72
  const p = channel.sample(d)
  const rise = ease(0.42, 1.23, t) * (1 - ease(3.39, 4.66, t))
  const arc = ease(0.35, 2.4, t) * (1 - ease(2.49, 4.41, t))
  return {
    d,
    x: p.x + 0.26 * arc,
    z: p.z - 1.068 * arc,
    y: SEA - 0.424 + 0.42 * rise,
    yaw: p.yaw + 0.31 * sin(t * 1.36) * arc,
    rise,
  }
}
// The surveillance surface is only drawn into the small tape frame.
// Local rings, specular streaks and the wake use the same coordinates
// as the taped swimmer and the actual brass hook.
function salt(group: T.Group) {
  const age = { value: 0 },
    fin = { value: new T.Vector3() }
  const mirror = new T.WebGLRenderTarget(304, 228)
  const reflected = new T.PerspectiveCamera(),
    target = new T.Vector3(),
    mv = new T.Matrix4()
  const mat = new T.ShaderMaterial({
    uniforms: { age, fin, tFrame: { value: mirror.texture }, refVP: { value: mv } },
    transparent: true,
    depthWrite: false,
    vertexShader:
      'varying vec3 W; void main(){W=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}',
    fragmentShader: `varying vec3 W;uniform float age;uniform vec3 fin;
  uniform sampler2D tFrame;uniform mat4 refVP;
  float hash(vec2 k){return fract(sin(dot(k,vec2(134.41,384.27)))*42574.134);}
  float pool(vec2 v){
    vec2 f=fract(v),i=floor(v);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y)-.5;
  }
  float rings(vec2 p,float a){
    // A falling shoulder displaces an elongated body of water. Phase
    // also depends on the existing chop. Only a broken rim reflects.
    vec2 q=mat2(.913,.408,-.408,.913)*p;
    q.y*=mix(.687,.914,smoothstep(.0,2.89,a));
    vec2 axis=q/max(.037,length(q));
    float amp=pool(axis*2.76+q*.42)+.36*pool(q*5.06+axis*1.72);
    float r=length(q)+.123*amp;
    float x=r-a*(.971+.081*axis.y);
    float v=sin(32.*x+2.48*cos(4.47*x)+.48*amp);
    return v*exp(-6.41*abs(x))*(.751+.446*amp)*smoothstep(.0,.238,a)*(1.-smoothstep(1.12,3.92,a));
  }
  void main(){
   vec2 p=W.xz;
   vec2 d=p-vec2(25.878,-52.32);
   vec2 uv=p*vec2(3.,6.2);
   float h=pool(uv+vec2(age*.6,age*.374))+.48*pool(uv*3.57+vec2(-.191,1.53)*age);
   float a=age-6.79;
   float ring=rings(d,a)+.746*rings(d+vec2(.23,-.47),a-.347)+.42*rings(d+vec2(-.417,.19),a-.795);
   ring+=.291*rings(vec2(d.x,-d.y-1.89),a-.19);
   float splash=exp(-1.55*length(d))*smoothstep(.0,.11,a)*(1.-smoothstep(.31,1.56,a));
   float wake=fin.z*exp(-1.74*length(p-fin.xy));
   float x=pool(vec2(3.*p.x,14.*p.y)-age*.58)+.47*pool(p*vec2(22.,47.)+age*2.);
   vec2 normal=normalize(d+vec2(.007,.012));
   float ripple=ring*(.94+.33*h)+splash*(1.86*x-1.21*h)+wake*.32;
   vec4 proj=refVP*vec4(W,1.);
   vec2 pt=.5+.5*proj.xy/proj.w+vec2(h*.023,x*.044)+normal*ripple*.115;
   float fresnel=pow(1.-abs(normalize(cameraPosition-W).y),3.);
   vec3 bounce=texture2D(tFrame,clamp(pt,.002,.998)).rgb;
   float streak=exp(-abs(p.x-27.7+.146*(p.y+52.)+.431*h)*3.);
   float crest=smoothstep(.24,.647,abs(h*2.1*x)+.474*abs(ring)+.271*wake+.246*splash+.073*abs(h));
   vec3 tone=vec3(.0035,.019,.026)+vec3(.011,.029,.031)*h+vec3(.053,.074,.087)*streak*(.21+crest);
   tone=mix(tone,bounce*.69,.174+fresnel*.636+.089*abs(ripple));
   float broken=smoothstep(.21,.68,.29+.62*pool(p*vec2(15.37,24.11)+vec2(age*.577,-age*.361))+.385*h);
   tone+=vec3(.163,.211,.269)*crest*(.035+.24*wake+.136*abs(ring)+(.249+broken*.667)*splash+.127*streak);
   float glint=crest*.51;
   gl_FragColor=vec4(tone,clamp(.889+.091*glint+.049*splash,.42,.94));
  }`,
  })
  const water = new T.Mesh(new T.PlaneGeometry(8.38, 22.38), mat)
  water.rotation.x = -pi / 2
  water.position.set(26.42, SEA, -43.32)
  group.add(water)
  const drops = new T.BufferGeometry()
  const points = new T.BufferAttribute(new Float32Array(112 * 3), 3)
  drops.setAttribute('position', points)
  const scatter = new T.Points(
    drops,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying float shine;
        void main(){
          vec4 v=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*v;
          float seed=fract(float(gl_VertexID)*.61803399);
          shine=.27+.56*seed;
          gl_PointSize=clamp((1.52+10.6*seed*seed)/max(.3,-v.z),1.21,5.);
        }`,
      fragmentShader: `varying float shine;
        void main(){
          vec2 a=(gl_PointCoord-.5)*vec2(1.37,1.);
          float w=1.-smoothstep(.081,.496,length(a));
          gl_FragColor=vec4(vec3(.586,.751,.787)*(.48+.45*shine),w*shine);
        }`,
    })
  )
  scatter.frustumCulled = false
  scatter.renderOrder = 4
  group.add(scatter)
  function reflect(renderer: T.WebGLRenderer, scene: T.Scene, film: T.PerspectiveCamera, mode: T.IUniform) {
    const old = mode.value
    const { x, y, z } = film.position
    reflected.position.set(x, 2 * SEA - y, z)
    reflected.up.set(0, 1, 0).applyQuaternion(film.quaternion)
    reflected.up.y *= -1
    film.getWorldDirection(target)
    target.y *= -1
    reflected.lookAt(target.add(reflected.position))
    reflected.projectionMatrix.copy(film.projectionMatrix)
    reflected.updateMatrixWorld()
    mv.multiplyMatrices(reflected.projectionMatrix, reflected.matrixWorldInverse)
    water.visible = false
    mode.value = 1
    try {
      renderer.setRenderTarget(mirror)
      renderer.render(scene, reflected)
    } finally {
      water.visible = true
      mode.value = old
    }
  }
  function tick(t: number, p: ReturnType<typeof crossing>) {
    age.value = t
    fin.value.set(p.x, p.z, p.rise)
    const rnd = seeded(4017)
    for (let i = 0; i < points.count; i++) {
      const x = t - 6.765 - 0.53 * rnd()
      const a = 2 * pi * rnd(),
        v = 0.365 + 1.327 * rnd()
      const y = x * (1.357 + 1.96 * rnd()) - 4.9 * x * x
      points.setXYZ(
        i,
        25.864 + cos(a) * (0.165 + v * x),
        y > 0 ? SEA + y : -10,
        -52.263 + sin(a) * (0.165 + v * x)
      )
    }
    points.needsUpdate = true
    scatter.visible = t > 6.6 && t < 8.05
  }
  return {
    tick,
    reflect,
    enabled: (state: boolean) => {
      water.visible = state
      scatter.visible = false
    },
  }
}
// The same coat crosses the garage tape and the silvered cabinet. A five-riser cycle
// plants the shoes on the same 415 mm treads used by the walking capsule.
export function original(scene: T.Scene, studio: Studio) {
  const group = new T.Group()
  scene.add(group)
  group.visible = false
  const witness = new T.Group()
  group.add(witness)
  const surface = salt(group)
  const shape = swimmer(studio)
  group.add(shape.root)
  const jacket = segment(studio, witness, X, (k) => {
    shell(
      k,
      [
        [-0.148, 0.2, 0.146],
        [-0.12, 0.214, 0.164],
        [-0.076, 0.225, 0.154],
        [0.009, 0.199, 0.148],
        [0.033, 0.198, 0.146],
        [0.111, 0.219, 0.151],
        [0.264, 0.203, 0.134],
        [0.351, 0.236, 0.146],
        [0.41, 0.213, 0.119],
        [0.46, 0.153, 0.105],
        [0.493, 0.086, 0.081],
      ],
      canvas,
      twill,
      0.031,
      28
    )
    shell(
      k,
      [
        [0.277, 0.219, 0.151],
        [0.328, 0.238, 0.155],
      ],
      chalk,
      twill,
      0.021
    )
    shell(
      k,
      [
        [0.441, 0.131, 0.108],
        [0.531, 0.119, 0.098],
      ],
      seam,
      twill,
      0.015
    )
    shell(
      k,
      [
        [-0.03, 0.212, 0.157],
        [0.022, 0.21, 0.153],
      ],
      0x48392b,
      rubber,
      0.006
    )
    for (const s of [-1, 1]) {
      k.bevel([s * 0.135, 0.109, -0.119], [0.103, 0.128, 0.021], 0xa69570, twill, 0.006, [0, -s * 0.39, 0])
      k.rod([s * 0.18, 0.17, -0.09], [s * 0.052, 0.185, -0.16], 0.004, seam, twill)
    }
    k.bevel([0.154, 0.013, -0.119], [0.078, 0.145, 0.063], 0x353435, rubber, 0.012)
    k.rod([0.17, 0.031, -0.119], [0.154, 0.245, -0.131], 0.005, 0x101410, rubber)
    k.bevel([0, 0.205, -0.148], [0.212, 0.089, 0.012], navy, twill, 0.004)
    k.text('041', [0, 0.203, -0.156], 0.161, 0.066, chalk, 3, 'monospace', [0, pi, 0])
  })
  const head = segment(studio, jacket, [0, 0.49, 0.012], (k) => {
    k.cyl([0, 0.017, 0], 0.075, 0.139, 0x996947, skin)
    k.ball([0, 0.127, 0.025], [0.092, 0.123, 0.111], 0xbc9066, skin, [-0.097, 0, 0], 24)
    k.ball([0, 0.167, 0.006], [0.104, 0.098, 0.116], 0x252224, 68, X, 24)
    k.ball([0, 0.124, -0.029], [0.096, 0.085, 0.081], 0x2c241d, 68)
    k.ball([0, 0.102, 0.131], [0.022, 0.025, 0.023], 0xb48469, skin)
    for (const s of [-1, 1]) {
      k.ball([s * 0.092, 0.114, 0.016], [0.018, 0.032, 0.02], 0xb18366, skin)
      k.ball([s * 0.096, 0.117, 0.016], [0.014, 0.02, 0.012], 0x9d6555, skin)
      k.rod([s * 0.079, 0.138, 0.067], [s * 0.078, 0.126, 0.121], 0.004, 0x28261f, 1)
    }
    for (let i = 0; i < 17; i++) {
      const a = (i / 16) * 2.67 - 1.34
      k.rod(
        [sin(a) * 0.089, 0.158, -0.109 * cos(a)],
        [sin(a) * 0.079, 0.061 + 0.015 * sin(i * 38), -0.084 * cos(a)],
        0.005,
        i % 3 ? 0x302927 : 0x574e43,
        68
      )
    }
  })
  const badge = segment(studio, witness, X, identity)
  const body = [-1, 1].map((s) => {
    const thigh = segment(studio, witness, X, (k) => {
      shell(
        k,
        [
          [-0.463, 0.074, 0.088],
          [-0.381, 0.081, 0.089],
          [-0.31, 0.08, 0.083],
          [-0.119, 0.107, 0.109],
          [0.017, 0.093, 0.094],
          [0.049, 0.084, 0.094],
        ],
        navy,
        twill,
        0.029
      )
      k.ball([0, -0.426, 0], [0.074, 0.071, 0.089], navy, twill)
    })
    const shin = segment(studio, witness, X, (k) =>
      shell(
        k,
        [
          [-0.449, 0.071, 0.069],
          [-0.371, 0.082, 0.083],
          [-0.337, 0.078, 0.073],
          [-0.238, 0.071, 0.093],
          [-0.171, 0.083, 0.09],
          [0, 0.078, 0.081],
        ],
        navy,
        twill,
        0.034
      )
    )
    const shoe = segment(studio, witness, X, (k) => {
      k.ball([0, 0.003, 0.043], [0.071, 0.063, 0.134], 0x382e24, rubber)
      k.bevel([0, -0.049, 0.038], [0.129, 0.034, 0.267], 0x201c19, rubber, 0.014)
    })
    const arm = segment(studio, witness, X, (k) => {
      shell(
        k,
        [
          [-0.348, 0.071, 0.074],
          [-0.274, 0.075, 0.073],
          [-0.124, 0.083, 0.094],
          [0.009, 0.091, 0.092],
          [0.061, 0.064, 0.075],
        ],
        canvas,
        twill,
        0.024
      )
      k.ball([0, 0, 0], [0.09, 0.098, 0.104], canvas, twill)
      k.ball([0, -0.314, 0], [0.073, 0.076, 0.079], seam, twill)
      for (const j of [0, 0.053]) k.cyl([0, -0.144 + j, 0], 0.092, 0.036, chalk, twill)
    })
    const fore = segment(studio, witness, X, (k) => {
      shell(
        k,
        [
          [-0.26, 0.052, 0.056],
          [-0.221, 0.061, 0.069],
          [-0.199, 0.062, 0.064],
          [-0.143, 0.072, 0.076],
          [0.018, 0.075, 0.078],
        ],
        canvas,
        twill,
        0.039
      )
      if (s < 0) {
        k.cyl([0, -0.245, 0], 0.069, 0.108, 0xb1250c, twill)
        for (const j of [0, 0.022]) k.cyl([0, -0.282 + j, 0], 0.071, 0.012, 0xfce2ac, twill)
        k.rod([0, -0.267, 0], [-0.047, -0.339, -0.036], 0.012, 0xdc3021, twill)
      }
    })
    const hand = segment(studio, witness, X, (k) => {
      k.ball([0, -0.043, 0], [0.039, 0.069, 0.057], 0xb4845f, skin)
      for (let j = 0; j < 4; j++) {
        k.rod(
          [0.003, -0.062, -0.032 + 0.019 * j],
          [0.016 * s, -0.126, -0.027 + 0.021 * j],
          0.012,
          0xc1936e,
          skin
        )
        k.rod(
          [0.016 * s, -0.126, -0.027 + 0.021 * j],
          [-0.021 * s, -0.135, -0.029 + 0.021 * j],
          0.011,
          0xb48358,
          skin
        )
      }
      k.rod([-0.016 * s, -0.024, 0.031], [-0.033 * s, -0.079, 0.065], 0.018, 0xd59971, skin)
    })
    return { s, thigh, shin, shoe, arm, fore, hand }
  })
  const v = vec(0, 0, 0),
    a = v.clone(),
    b = v.clone(),
    joint = v.clone(),
    axis = v.clone()
  // The garage recorder establishes the armband before the tripod shot.
  // Keep the loaded foot planted through its whole stance phase. The other
  // shoe passes it and sets down one stride farther along the same aisle.
  function corridor(t: number) {
    group.visible = witness.visible = badge.visible = true
    shape.root.visible = false
    surface.enabled(false)
    const u = (t - 0.176) / 0.548
    const z = -8.437 + 0.661 * u
    const x = 44.86 + 0.046 * sin(pi * u + 0.36)
    const hip = 0.918 - 0.028 * cos(2 * pi * u)
    const listen = ease(3.27, 3.891, t) * (1 - ease(4.583, 5.217, t))
    jacket.position.set(x, hip, z)
    jacket.rotation.set(
      0.087 - 0.023 * cos(2 * pi * u),
      0.147 * cos(pi * u) - 0.278 * listen,
      0.047 * sin(pi * u),
      'YXZ'
    )
    head.rotation.set(
      0.089 + 0.037 * cos(2 * pi * u - 0.62),
      0.136 * cos(pi * u + 0.731) - 0.941 * listen,
      0.027 * sin(pi * u) + 0.053 * listen
    )
    for (const { s, thigh, shin, shoe, arm, fore, hand } of body) {
      const foot = u - (s > 0 ? 1 : 0)
      const overlap = foot - 2 * Math.floor(foot / 2)
      const progress = ease(1.013, 1.999, overlap)
      const lift = Math.sin(pi * progress)
      a.set(x + 0.089 * s, hip, z)
      b.set(44.86 + 0.116 * s, 0.067 + 0.126 * lift, z + 0.661 * (0.504 + 2 * progress - overlap))
      tripod(a, b, 0.442, 0.438, axis.set(0.14 * s, 0.17, 1), joint)
      between(thigh, a, joint, 0.433)
      between(shin, joint, b, 0.417)
      shoe.position.copy(b)
      shoe.rotation.set(0.526 * lift * (1 - progress * 1.74), 0.089 * s, 0.028 * s)
      a.set(0.205 * s, 0.376, 0)
        .applyQuaternion(jacket.quaternion)
        .add(jacket.position)
      b.set(
        x + s * (0.292 + 0.072 * listen),
        hip - 0.161 + 0.027 * cos(2 * pi * u + 0.473),
        z + 0.087 + s * 0.228 * cos(pi * u - 0.173)
      )
      tripod(a, b, 0.308, 0.293, axis.set(0.47 * s, -0.293, -1), joint)
      between(arm, a, joint, 0.317)
      between(fore, joint, b, 0.28)
      hand.position.copy(b)
      hand.rotation.set(-0.021 - s * 0.257 * cos(pi * u), 0.079 * s, 0.073 * s)
      if (s < 0) {
        badge.rotation.set(
          0.21 * sin(pi * u - 0.128),
          0.243 + 0.251 * sin(pi * u),
          0.16 * cos(2 * pi * u),
          'YXZ'
        )
        badge.position.set(b.x - 0.041, b.y - 0.083, b.z - 0.027)
      }
    }
    return { x, z }
  }
  function play(t: number, show: boolean) {
    surface.enabled(true)
    const swim = crossing(t - 2.939)
    group.visible = true
    shape.root.visible = show && t > 2.2 && t < 9.41
    if (shape.root.visible) {
      shape.root.position.set(swim.x, swim.y, swim.z)
      shape.root.rotation.y = swim.yaw
      shape.animate(t, swim.d, swim.rise, 3.61 * t, 1.72)
    }
    surface.tick(t, show ? swim : { ...swim, rise: 0 })
    witness.visible = t < 7.913
    if (!witness.visible) return
    const work = T.MathUtils.clamp((t - 0.14) / 0.673, 0, 5.992)
    const foot = (s: number) => {
      const phase = s < 0 ? work : work - 1
      const n = Math.max(0, Math.floor(phase / 2))
      const u = ease(0.13, 0.98, phase - n * 2)
      const k = s < 0 ? Math.max(-0.13, 2 * n - 1) : 2 * n
      const d = k + (Math.min(5, 2 * n + (s < 0 ? 1 : 2)) - k) * u
      return vec(
        25.91 + 0.109 * s + 0.289 * (1 - ease(0.02, 3.4, d)),
        0.071 - 0.166 * min(5, max(0, d)) + 0.146 * sin(pi * u),
        -54.676 + 0.415 * d
      )
    }
    const left = foot(-1),
      right = foot(1)
    const dip = ease(3.78, 5.89, t)
    const catchHold = ease(5.91, 6.14, t)
    const tumble = ease(6.37, 7.18, t)
    const under = ease(6.88, 7.71, t)
    const x = (left.x + right.x) / 2 - 0.065 * dip + 0.051 * cos(work * pi) - 0.096 * tumble
    const z = (left.z + right.z) / 2 + 0.244 * dip + 0.573 * tumble + 0.32 * under
    const y =
      min(left.y, right.y) +
      0.786 +
      0.049 * abs(cos(work * pi)) -
      0.202 * dip -
      0.265 * tumble -
      0.438 * under
    jacket.position.set(x, y, z)
    jacket.rotation.set(
      0.136 + 0.399 * dip - 0.148 * catchHold + 1.153 * tumble,
      0.121 * sin(work * pi) - 0.179 * dip,
      0.039 * cos(pi * work) + 0.137 * dip + 0.316 * tumble,
      'YXZ'
    )
    // Lift the chin and turn toward the wake while calling down the steps.
    const address = t - (tapes.reach.at - rollOver),
      reassure = t - (tapes.rescue.at - rollOver)
    const raised = ease(-0.16, 0.14, address) * (1 - ease(1.89, 2.36, address))
    const inhale = ease(-0.21, 0.07, reassure) * (1 - ease(0.32, 0.67, reassure))
    jacket.rotation.x -= 0.026 * inhale
    head.rotation.set(
      0.09 + 0.225 * dip - 0.219 * catchHold - 0.116 * raised - 0.078 * inhale,
      -0.32 + 0.416 * sin(t * 1.681) - 0.132 * raised,
      0.042 + 0.103 * dip
    )
    for (const { s, thigh, shin, shoe, arm, fore, hand } of body) {
      a.set(x + 0.089 * s, y, z)
      b.copy(s < 0 ? left : right)
      b.z += 0.27 * tumble + 0.64 * under
      b.y += 0.171 * tumble * (s < 0 ? 1 : 0.39)
      tripod(a, b, 0.432, 0.417, axis.set(0.12 * s, 0.11, 1), joint)
      between(thigh, a, joint, 0.43)
      between(shin, joint, b, 0.418)
      shoe.position.copy(b)
      shoe.rotation.set(0.82 * tumble, 0.064 * s, 0.076 * s)
      a.set(0.205 * s, 0.376, 0)
        .applyQuaternion(jacket.quaternion)
        .add(jacket.position)
      b.set(x + 0.284 * s, y - 0.214, z - 0.171 * s * sin(pi * work))
      const slip = ease(catchAt + 0.56, catchAt + 1.08, t)
      if (s < 0) {
        const reach = ease(0.64, 1.81, t)
        const touch = ease(4.54, 6.075, t)
        const rap = (u: number) => Math.exp(-((u - 0.113) ** 2) / 0.00193)
        v.set(
          rail[0] + 0.029 + 0.086 * (1 - reach),
          0.96 - 0.515 * ease(0.73, 4.18, t) - 0.061 * touch + 0.068 * rap(t - catchAt),
          -54.73 + 0.415 * min(4.69, work) + 0.093 * touch
        )
        v.y -= 0.264 * slip
        b.lerp(v, reach).lerp(vec(x - 0.23, -0.289, z + 0.446), ease(6.982, 7.263, t))
        badge.position.copy(b).add(vec(-0.047, -0.064, -0.022))
        badge.rotation.set(0.176 * sin(t * 4.22), 0.531 + 0.341 * sin(4.23 * t), 0.121 * sin(5.91 * t), 'YXZ')
        badge.visible = t < 6.998
      } else {
        b.lerp(vec(x + 0.377, y + 0.14, z + 0.521), dip).lerp(
          vec(x + 0.46, 0.044 - 0.395 * ease(7.11, 7.6, t), z + 0.53),
          tumble
        )
      }
      tripod(a, b, 0.326, 0.282, axis.set(0.391 * s, -0.613, -1), joint)
      between(arm, a, joint, 0.317)
      between(fore, joint, b, 0.28)
      hand.position.copy(b)
      hand.rotation.set(-0.241 - 0.476 * tumble, 0.117 * s, -0.187 * s)
    }
  }
  return {
    play,
    corridor,
    // The forward pass never sees this visitor. Keep their stride,
    // brief turn of the head and jacket consistent with the garage dub.
    passing(t: number) {
      const {x,z}=corridor(t + .361)
      group.position.set(12.183 - 44.86,0,5.944+8.437 - .185*.661/.548)
      return {x:x+group.position.x,z:z+group.position.z}
    },
    reflect: surface.reflect,
    hide() {
      group.position.set(0,0,0)
      group.visible = false
    },
  }
}
