import * as T from 'three'
import { BIRTHDAY } from './annex'
import { type Kit, type Uniforms, pi, dirZ, X, up, gold, black, seeded } from './workshop'
import { type V } from './plan'
import { graphic, circle } from './print'

const tau = 2 * pi
const cream = 0xfff4df,
  blush = 0xe08383
const colors = [0x46b28c, 0xfe8275, 0x55addd, 0xe5b231, 0xcb3d50, 0x5cbc81, 0xe47c9d]

function petals(profile: [number, number][], teeth: number, twist: number, relief: number, divisions = 2) {
  const g = new T.LatheGeometry(
    profile.map((v) => new T.Vector2(...v)),
    teeth * divisions
  )
  const p = g.attributes.position
  for (let j = 0; j < p.count; j++) {
    const row = j % profile.length,
      a = (Math.floor(j / profile.length) * tau) / (teeth * divisions)
    const y = p.getY(j),
      r = profile[row][0] * (1 + relief * Math.cos(teeth * a))
    const angle = a + twist * y
    p.setXYZ(j, r * Math.sin(angle) + 0.16 * y * y * Math.min(1, twist), y, r * Math.cos(angle))
  }
  g.computeVertexNormals()
  return g
}
const dollop = petals(
  [
    [0.15, 0],
    [0.76, 0.058],
    [0.92, 0.298],
    [0.826, 0.58],
    [0.499, 0.867],
    [0.192, 1.054],
    [0.002, 1.226],
  ],
  7,
  0.938,
  0.168
)
const cupcake = petals(
  [
    [0.55, 0],
    [0.76, 0.027],
    [0.986, 0.821],
    [0.956, 0.823],
    [0.735, 0.078],
  ],
  23,
  0,
  0.043
)
const berry = new T.SphereGeometry(1, 14, 10)
{
  const p = berry.attributes.position
  for (let j = 0; j < p.count; j++) {
    const f = p.getY(j),
      r = 0.849 - 0.346 * f
    p.setXYZ(j, p.getX(j) * r + 0.093 * f * f, f, p.getZ(j) * r)
  }
  berry.computeVertexNormals()
}

function strawberry(k: Kit, p: V, r: number, rot: number) {
  k.at(p, rot, () => {
    k.add(berry, [0.23 * r, r, 0], [r, 1.22 * r, r * 0.922], 0xd52d28, 53, [0, 0, -0.394])
    for (let j = 0; j < 5; j++) {
      const a = (j * tau) / 5
      k.ball(
        [r * 0.652 * Math.sin(a), r * 0.207, r * 0.652 * Math.cos(a)],
        [0.202 * r, 0.076 * r, 0.597 * r],
        j % 2 ? 0x487030 : 0x66863d,
        34,
        [-0.166, a, 0],
        5
      )
    }
  })
}
export function muffin(k: Kit, y: number, pink: boolean, rotation: number) {
  k.at([0.002, y, 0.001], rotation, () => {
    k.add(cupcake, X, [0.054, 0.061, 0.054], pink ? 0x9d5240 : 0xb8865a, 29)
    k.ball([0, 0.044, 0], [0.051, 0.017, 0.051], pink ? 0x6a2e1d : 0xd59952, 22, X, 12)
    k.add(dollop, [0, 0.047, 0], [0.046, 0.047, 0.046], pink ? 0xedbfae : cream, 22)
    strawberry(k, [0.009, 0.083, 0.001], 0.016, 0.44)
  })
}

const icing = graphic('scallop-paper', 384, 384, (g, w, h) => {
  g.translate(w * 0.5, h * 0.5)
  circle(g, '#f6edd2', 0, 0, 175)
  for (let i = 0; i < 52; i++) {
    g.rotate(tau / 52)
    circle(g, '#f6edd2', 0, 176, 11.8)
    g.globalCompositeOperation = 'destination-out'
    circle(g, 'white', 0, 180, 3.2)
    circle(g, 'white', 9.1, 173.7, 2)
    g.globalCompositeOperation = 'source-over'
  }
})

function ganache(k: Kit, r: number, y: number, c: number, count: number) {
  const cut = 144
  const geo = new T.LatheGeometry(
    [
      [r - 0.011, y - 0.02],
      [r + 0.005, y - 0.022],
      [r + 0.007, y - 0.018],
      [r + 0.007, y - 0.007],
      [r + 0.005, y - 0.0005],
      [r - 0.002, y + 0.003],
      [r - 0.023, y + 0.004],
      [0, y + 0.004],
    ].map((p) => new T.Vector2(...p)),
    cut
  )
  const position = geo.attributes.position
  for (let i = 0; i <= cut; i++) {
    const a = (tau * i) / cut
    const spill =
      (0.027 + 0.011 * Math.sin(7 * a) + 0.009 * Math.sin(5 * a)) *
      Math.pow(0.5 + 0.5 * Math.sin(count * a + 0.42 * Math.sin(a * 8)), 2.9)
    for (let j = 0; j < 7; j++) {
      const m = i * 8 + j
      const irregularity = 0.00163 * Math.cos(13 * a) + 0.00081 * Math.sin(26 * a)
      position.setXYZ(
        m,
        position.getX(m) + irregularity * Math.sin(a),
        position.getY(m) - spill * Math.max(0, 1 - 0.37 * Math.max(0, j - 1)) + 0.0014 * Math.sin(23 * a),
        position.getZ(m) + irregularity * Math.cos(a)
      )
    }
  }
  geo.computeVertexNormals()
  k.add(geo, X, [1, 1, 1], c, 22)
  geo.dispose()
}

const wicks = colors.map((color, i) => {
  const a = (i * tau) / 7 + 0.027 * Math.cos(8 * i),
    d = 0.12 + 0.006 * Math.sin(i * 1.223)
  return { x: d * Math.cos(a), z: d * Math.sin(a), top: 0.292 + 0.012 * Math.sin(3.619 * i), color }
})
export function birthdayCake(k: Kit, rand: () => number) {
  // The foot sits flush with the cloth. The pastry board rests in the rolled lip.
  k.receive([0, -0.1281, 0], 1.157, 1.157, up, 205, 0.912, 0.29)
  k.lathe(
    X,
    [
      [0, -0.128],
      [0.348, -0.128],
      [0.356, -0.123],
      [0.388, -0.118],
      [0.41, -0.103],
      [0.415, -0.095],
      [0.411, -0.092],
      [0.384, -0.104],
      [0, -0.104],
    ],
    gold,
    46,
    X,
    64
  )
  k.ring([0, -0.094, 0], 0.412, 0.004, 0xa36132, 14, dirZ, 64, 5)
  k.print(icing, [0, -0.1032, 0], 0.797, 0.797, up)
  k.shade([0, -0.1027, 0], 0.707, 0.707, 0.035, 0.774, up, 1)
  for (const [r, base, top, n, amount] of [
    [0.329, -0.104, 0.024, 13, 35],
    [0.221, 0.025, 0.155, 10, 24],
  ]) {
    k.lathe(
      X,
      [
        [0.802 * r, base],
        [r - 0.004, base],
        [r, base + 0.006],
        [r - 0.001, base + 0.026],
        [r + 0.001, base + 0.051],
        [r - 0.001, base + 0.118],
        [r, top - 0.003],
        [r - 0.012, top],
        [0, top],
      ],
      0xf6d6b3,
      22,
      X,
      64
    )
    for (let i = 0; i < 2; i++)
      k.lathe(
        X,
        [
          [r + 0.001, base + 0.034 + 0.011 * i],
          [r + 0.002, base + 0.04 + 0.011 * i],
        ],
        i ? 0xf8ead3 : 0xca7774,
        22,
        X,
        64
      )
    ganache(k, r, top, base < 0 ? 0xdc8581 : 0xf0ada5, 17 + n)
    k.ring([0, top + 0.004, 0], r - 0.016, 0.008, blush, 22, dirZ, 64, 6)
    for (let i = 0; i < amount; i++) {
      const a = (i * tau) / amount,
        t = 0.025 + rand() * 0.004
      k.add(
        dollop,
        [(r + 0.003) * Math.sin(a), base - 0.002, (r + 0.003) * Math.cos(a)],
        [0.034, t * 0.884, t * 0.733],
        cream,
        22,
        [0, a, -0.27]
      )
    }
    const row = r - 0.036
    for (let i = 0; i < n * 2; i++) {
      const a = (tau * (i + 0.18 * rand())) / (2 * n),
        x = row * Math.cos(a),
        z = row * Math.sin(a)
      k.shade([x, top + 0.0057, z], 0.055, 0.055, 0.014, 0.553, up, 0.81)
      if (i % 2 === 0)
        strawberry(k, [x, top + 0.001, z], 0.023 + rand() * 0.0047, pi - a + 0.81 * (rand() - 0.5))
      else {
        const radius = 0.03 + rand() * 0.004
        k.add(dollop, [x, top + 0.002, z], [radius, 0.034 + rand() * 0.008, radius], cream, 22, [
          0.114,
          rand() * tau,
          0.127,
        ])
      }
    }
  }
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16
    k.ball(
      [0.068 * Math.cos(a), 0.16, 0.068 * Math.sin(a)],
      [0.006, 0.005, 0.006],
      i % 2 ? gold : cream,
      i % 2 ? 14 : 22,
      X,
      6
    )
  }
  k.add(dollop, [0, 0.16, 0], [0.045, 0.045, 0.045], cream, 22)
  for (const { x, z, top, color } of wicks) {
    const h = top - 0.153
    k.at([x, 0.153, z], rand() * tau, () => {
      k.shade([0, 0.007, 0], 0.03, 0.03, 0.013, 0.68, up, 1)
      k.lathe(
        X,
        [
          [0.008, 0],
          [0.0089, 0.005],
          [0.0089, h - 0.006],
          [0.008, h],
          [0.006, h + 0.001],
          [0.004, h - 0.002],
          [0, h - 0.002],
        ],
        color,
        23,
        X,
        14
      )
      k.ball([0, h - 0.009, 0.007], [0.0029, 0.011, 0.0029], 0xffdbb7, 22, X, 7)
      k.ball([0.007, h - 0.003, 0], [0.0024, 0.005, 0.0024], 0xffdfca, 22, X, 6)
      k.rod([0, h - 0.002, 0], [0.0019, h + 0.015, 0], 0.00161, black, 6, 0.0011, 6)
      k.lathe(
        X,
        [
          [0, h + 0.009],
          [0.005, h + 0.01],
          [0.0081, h + 0.016],
          [0.0071, h + 0.023],
          [0.0039, h + 0.031],
          [0, h + 0.046],
        ],
        [5.063, 1.741, 0.252],
        13,
        X,
        9
      )
    })
  }
}

// A breath first carries the smoke horizontally. Buoyancy bends it upwards.
export function waxSmoke(u: Uniforms) {
  const geo = new T.BufferGeometry(),
    p: number[] = [],
    s: number[] = [],
    rand = seeded(452)
  for (const { x, z, top } of wicks)
    for (let j = 0; j < 36; j++) {
      p.push(BIRTHDAY[0] + x, BIRTHDAY[1] + top + 0.014, BIRTHDAY[2] + z)
      s.push(j / 36, rand(), rand(), x * 34 + z * 19)
    }
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('seed', new T.Float32BufferAttribute(s, 4))
  const age = { value: -10 },
    wind = { value: new T.Vector2() }
  const mat = new T.ShaderMaterial({
    depthWrite: false,
    transparent: true,
    uniforms: { ...u, age, wind },
    vertexShader: /* glsl */ `
   uniform vec2 size,wind;
   uniform float age,candle;
   attribute vec4 seed;
   varying float alpha;
   void main(){
      float t=age-seed.x*.963;
      vec3 p=position;
      float f=clamp(t,0.,2.);
      float wave=seed.w+age*3.-f*6.;
      p.y+=f*(.337+seed.y*.039);
      p.xz+=wind*(1.-exp(-f*1.69))*(.34-seed.x*.32);
      p.xz+=f*(.042*vec2(sin(wave),cos(wave*1.44))+.049*(seed.yz-.5));
      vec4 v=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*v;
      gl_PointSize=clamp((.016+.082*f)*size.y*projectionMatrix[1][1]/max(.2,-2.*v.z),1.,173.);
      alpha=step(0.,t)*(.098-.062*seed.x)*(1.-smoothstep(.12,1.75,f))*(1.-candle);
   }`,
    fragmentShader: /* glsl */ `
   varying float alpha;
   void main(){
      float r=length(gl_PointCoord-.5);
      gl_FragColor=vec4(.43,.422,.4,alpha*(1.-smoothstep(.0,.483,r)));
   }`,
  })
  const plumes = new T.Points(geo, mat)
  plumes.frustumCulled = false
  plumes.visible = false
  let start = -50,
    last = 1
  function tick(now: number, eye: T.Vector3) {
    const c = u.candle.value
    if (c < 0.59 && last >= 0.59) {
      start = now
      wind.value.set(BIRTHDAY[0] - eye.x, BIRTHDAY[2] - eye.z).normalize()
    }
    last = c
    age.value = now - start
    plumes.visible = age.value >= 0 && age.value < 2.76 && c < 0.84 && eye.z > 24 && eye.x < 14
  }
  return { plumes, tick }
}
