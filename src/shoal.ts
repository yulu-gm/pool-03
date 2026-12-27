import * as T from 'three'
import { type Studio, pi, X, seeded } from './workshop'
import { limbs, segment, vec, tau } from './puppet'
import { wet, cornea } from './organic'
import type { V } from './plan'
const { sin, cos, min, max, abs, atan2, pow } = Math

// Travel in metres, not a periodic angle. The body samples successive
// points along this same track, so the tail cannot clip across a turn.
function channel(depth: number, points: [number, number][]) {
  const track = new T.CatmullRomCurve3(
    points.map(([x, z]) => vec(x, 0, z)),
    true,
    'centripetal'
  )
  track.arcLengthDivisions = 768
  const length = track.getLength()
  const at = (u: number, target: T.Vector3) => track.getPointAt((((u / length) % 1) + 1) % 1, target)
  const a = new T.Vector3(),
    b = new T.Vector3(),
    p = new T.Vector3()
  return {
    depth,
    length,
    at,
    sample(u: number) {
      at(u, p)
      at(u - 0.112, a)
      at(u + 0.112, b)
      return { x: p.x, z: p.z, yaw: atan2(b.x - a.x, b.z - a.z) }
    },
  }
}
const cistern = channel(0.65, [
  [-2.11, -25.086],
  [-1.871, -22.836],
  [-2.166, -20.741],
  [-2.69, -18.255],
  [-4.185, -17.718],
  [-5.856, -18.921],
  [-6.082, -21.492],
  [-5.772, -24.916],
  [-4.371, -26.156],
])
const moon = channel(0.83, [
  [26.013, -50.614],
  [27.344, -48.19],
  [27.336, -45.907],
  [26.468, -42.328],
  [27.306, -38.276],
  [26.129, -35.39],
  [24.37, -37.591],
  [24.317, -40.18],
  [24.879, -44.281],
  [24.053, -48.19],
  [24.83, -50.593],
])
const lobby = channel(0.85, [
  [-3.517, -3.117],
  [-0.962, -3.874],
  [2.491, -2.979],
  [3.757, -0.71],
  [2.986, 2.449],
  [0.628, 3.471],
  [-2.688, 3.314],
  [-4.861, 0.842],
])
export const poolRoute = (z: number) => (z < -30 ? moon : z < -11 ? cistern : lobby)

// The foremost vertebra is an articulated flat head. The chin stays close
// to the surface. A second, compliant membrane joins the dorsal spines.
export function swimmer(studio: Studio) {
  const root = new T.Group(),
    cords = limbs(root, studio, 886, 11)
  const charcoal = 0x253334,
    silver = 0x697468,
    brown = 0x464735
  const random = seeded(8423)
  const head = segment(studio, root, X, (k) => {
    k.ball([0, -0.006, 0.042], [0.195, 0.105, 0.217], charcoal, wet, [0.041, 0, -0.023], 28)
    k.ball([0, 0.019, 0.181], [0.181, 0.072, 0.19], 0x384239, wet, [0.143, 0, -0.012], 26)
    k.ball([0, -0.025, 0.175], [0.181, 0.052, 0.186], 0x121c1b, wet, [0.197, 0, 0.016], 23)
    k.ball([0, -0.064, 0.153], [0.179, 0.049, 0.186], silver, wet, [0.16, 0, 0], 23)
    const lip: V[] = []
    for (let i = 0; i <= 20; i++) {
      const a = (i / 20 - 0.5) * pi,
        x = 0.169 * sin(a)
      lip.push([x, -0.021 - 0.027 * cos(a), 0.15 + 0.213 * cos(a)])
    }
    k.pipe(lip, 0.011, 0x4a493d, wet, 24, 7)
    for (const s of [-1, 1]) {
      k.ball([s * 0.139, 0.054, 0.196], [0.049, 0.033, 0.073], 0x262821, wet, [0.13, 0.043 * s, 0], 19)
      k.ball(
        [s * 0.169, 0.065, 0.219],
        [0.028, 0.022, 0.028],
        0x695735,
        cornea,
        [0.17, 0.423 * s, 0.13 * s],
        22
      )
      k.ball([s * 0.178, 0.072, 0.23], [0.022, 0.018, 0.022], 0x101714, cornea, X, 17)
      k.ball([s * 0.069, 0.035, 0.31], [0.024, 0.021, 0.024], brown, wet)
      k.ball([s * 0.068, 0.049, 0.324], [0.012, 0.009, 0.011], 0x171614, wet)
      for (let j = 0; j < 4; j++) {
        const z = 0.11 - j * 0.044
        k.pipe(
          [
            [s * 0.134, 0.057, z + 0.024],
            [s * 0.189, 0.036, z],
            [s * 0.191, -0.014, z - 0.027],
            [s * 0.169, -0.052, z - 0.01],
            [s * 0.11, -0.096, z + 0.03],
          ],
          0.012,
          0x333a32,
          wet,
          15,
          7
        )
        k.pipe(
          [
            [s * 0.153, 0.051, z + 0.023],
            [s * 0.192, 0.017, z + 0.011],
            [s * 0.191, -0.018, z - 0.019],
            [s * 0.142, -0.081, z + 0.014],
          ],
          0.005,
          0x7c7870,
          wet,
          10,
          5
        )
      }
    }
    for (let i = 0; i < 69; i++) {
      const x = (random() - 0.5) * 0.225,
        z = (random() - 0.5) * 0.267
      const y = 0.096 - 0.021 * ((x * x) / 0.013 + (z * z) / 0.027)
      const r = 0.002 + 0.009 * random()
      k.ball([x, y, z + 0.074], [r, 0.006, r * 1.214], i % 2 ? brown : 0x4f5446, wet, X, 7)
    }
  })
  const segments = 39,
    around = 23,
    width = around + 1
  const g = new T.BufferGeometry()
  const n = segments * width
  const position = new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage)
  const normal = new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage)
  const pigment = new T.BufferAttribute(new Float32Array(n * 3), 3)
  const uv = new T.BufferAttribute(new Float32Array(n * 2), 2)
  const idx: number[] = [],
    sections = Array.from({ length: segments }, (_, i) => {
      const t = i / (segments - 1)
      const w = 0.188 * pow(1 - t, 0.726) * (0.943 + 0.317 * sin(t * 5.648)) + 0.001
      const h = 0.109 * pow(1 - t, 0.582) * (0.966 + 0.36 * sin(t * 4.826)) + 0.003
      return { p: new T.Vector3(), right: new T.Vector3(), w, h, t }
    })
  for (let i = 0; i < segments; i++)
    for (let j = 0; j <= around; j++) {
      const b = i * width + j,
        v = cos((tau * j) / around)
      const light = 0.913 + random() * 0.161
      const c = new T.Color(0x26342f).lerp(new T.Color(0x747967), T.MathUtils.smoothstep(-v, -0.072, 0.763))
      if (abs(v) < 0.17) c.lerp(new T.Color(0x77704b), 0.395 + random() * 0.121)
      if (i > 8 && i % 4 < 2 && v > 0.28) c.multiplyScalar(0.61)
      pigment.setXYZ(b, c.r * light, c.g * light, c.b * light)
      uv.setXY(b, j / around, i * 0.054)
      if (i && j) {
        const a = b - width
        idx.push(a - 1, a, b, b, b - 1, a - 1)
      }
    }
  g.setAttribute('position', position)
  g.setAttribute('normal', normal)
  g.setAttribute('coating', new T.BufferAttribute(new Float32Array(n).fill(wet), 1))
  g.setAttribute('pigment', pigment)
  g.setAttribute('uv', uv)
  g.setIndex(idx)
  const mesh = new T.Mesh(g, studio.mat)
  mesh.frustumCulled = false
  root.add(mesh)
  const fore = new T.Vector3(),
    trans = new T.Vector3(),
    start = new T.Vector3()
  const prints = sections
    .filter((_, i) => i > 2 && i < 34 && i % 5 === 0)
    .map((q) => ({ point: q.p, height: 0, radius: 2.04 * q.w + 0.044 }))
  root.userData.prints = prints
  function animate(t: number, travel: number, lift: number, phase: number, speed: number) {
    const track = poolRoute(root.position.z)
    const w = phase || t * 3.37
    const side = cos(root.rotation.y),
      along = sin(root.rotation.y)
    const depth = track.depth
    track.at(travel, start)
    for (const { p, t: u } of sections) {
      track.at(travel - 2.031 * u, p).sub(start)
      const x = side * p.x - along * p.z,
        z = along * p.x + side * p.z
      const shift = (0.023 + 0.294 * u * u) * sin(w - 8.385 * u)
      const y = 0.011 * cos(w * 0.764 - 7.163 * u) - lift * (0.161 * u + 0.045 * sin(pi * u))
      p.set(x + shift, max(y, -depth + 0.157 - root.position.y), z)
    }
    head.position.copy(sections[0].p)
    head.rotation.set(-0.105 * lift + 0.024 * sin(w), 0.122 * cos(w), 0.064 * sin(t * 2.386))
    cords.start()
    const tips = []
    for (const [i, q] of sections.entries()) {
      const { t: u, p, w: a, h, right } = q
      const prev = sections[max(0, i - 1)],
        next = sections[min(segments - 1, i + 1)]
      fore.subVectors(prev.p, next.p).normalize()
      right.set(fore.z, 0, -fore.x).normalize()
      for (let j = 0; j <= around; j++) {
        const index = i * width + j,
          theta = (tau * j) / around
        const v = sin(theta),
          k = cos(theta),
          stripe = 1 + 0.013 * sin(7 * theta + u * 12) + 0.015 * sin(u * 64)
        position.setXYZ(
          index,
          p.x + right.x * a * v * stripe,
          p.y + h * k * stripe,
          p.z + right.z * a * v * stripe
        )
        trans
          .copy(right)
          .multiplyScalar((v * h) / a)
          .addScaledVector(fore, (next.w - prev.w) * 8)
        trans.y += k
        trans.normalize()
        normal.setXYZ(index, trans.x, trans.y, trans.z)
      }
      if (i < 34) {
        // A continuous, low, asymmetric ridge with a few worn notches.
        const base = p.clone().add(vec(0, h * 0.65, 0))
        const f = Math.max(0, sin((pi * i) / 33))
        const top = base.clone().addScaledVector(fore, -0.058 * f)
        top.y += h * 0.289 + (0.051 + 0.064 * sin((pi * i) / 19) + 0.014 * sin(i * 2.57)) * f
        top.addScaledVector(right, 0.008 * sin(w - u * 8.6))
        tips.push({ top, base })
        if (i > 0 && i % 3 === 0) {
          cords.chain([base, base.clone().lerp(top, 0.637), top], [0.017, 0.009, 0.0018], 0x2e3932, wet, 0.51)
        }
      }
    }
    for (let j = 1; j <= 7; j++) {
      const band = tips.map(({ base, top }) => base.clone().lerp(top, j / 7))
      cords.chain(band, 0.0185 - 0.0018 * j, j === 7 ? 0x434a40 : 0x304037, wet, 0.641)
    }
    for (const o of prints) o.height = o.point.y
    for (const s of [-1, 1]) {
      // Articulated fins and lateral barbels trail the advancing head.
      for (let i = 0; i < 12; i++) {
        const u = i / 11
        const q = sections[3 + Math.floor(i * 0.35)],
          p = q.p.clone().addScaledVector(q.right, s * 0.139)
        const radius = 0.279 * (1 - 0.726 * u)
        const end = p.clone().addScaledVector(q.right, s * radius)
        end.y += -0.039 + 0.071 * sin(w - 2.37 * u) * (0.286 + speed * 0.263)
        end.z -= 0.163 + 0.251 * u
        const half = p.clone().lerp(end, 0.536)
        half.y += 0.039
        cords.chain([p, half, end], [0.026, 0.019, 0.003], i % 3 ? 0x465341 : silver, wet, 1.721)
      }
      for (let i = 0; i < 5; i++) {
        const knots = []
        for (let j = 0; j <= 12; j++) {
          const u = j / 12
          const p = vec(s * (0.091 + 0.016 * i), -0.012, 0.326 - 0.021 * i)
            .applyQuaternion(head.quaternion)
            .add(head.position)
          const f = 0.23 + 0.038 * i
          const end = sections[3 + i].p
          knots.push(
            p
              .lerp(end, u)
              .add(
                vec(
                  s * (f * u + 0.191 * sin(2.816 * u)),
                  0.012 + sin(u * 7 - w + i) * u * 0.047 - u * 0.019,
                  -0.167 * u
                )
              )
          )
        }
        cords.chain(knots, 0.0048 - i * 0.00045, i % 3 ? 0x787460 : charcoal, wet)
      }
    }
    cords.end()
    position.needsUpdate = true
    normal.needsUpdate = true
  }
  return { root, animate }
}
