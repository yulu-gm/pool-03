// The existing fabric and latex materials do the lighting. Thin decorations
// need a second winding so both aisles see the correct normal and dyed face.
import * as T from 'three'
import { type Kit, pi, X, up, steel, dirZ, seeded } from './workshop'
import type { V } from './plan'

const { sin, cos } = Math
const hues = [0xad3133, 0x25657c, 0xd5943b, 0x427754, 0xb94931, 0xc35e65, 0x37578d]
const tint = (c: number, fade: number, exposure = 1) =>
  new T.Color(c).lerp(new T.Color(0xcca77b), fade).multiplyScalar(exposure).getHex()

function sheet(k: Kit, v: number[], indices: number[], front: number, back: number, material: number) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  g.setAttribute('uv', new T.BufferAttribute(new Float32Array((v.length / 3) * 2), 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  k.add(g, X, [1, 1, 1], front, material)
  const ix = g.index!,
    n = g.getAttribute('normal')
  for (let i = 0; i < ix.count; i += 3) {
    const a = ix.getX(i)
    ix.setX(i, ix.getX(i + 1))
    ix.setX(i + 1, a)
  }
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i))
  k.add(g, X, [1, 1, 1], back, material)
  g.dispose()
}

function quad(ix: number[], a: number, b: number) {
  ix.push(a, a + 1, b, a + 1, b + 1, b)
}

export function bunting(k: Kit) {
  const rand = seeded(19682)
  for (let row = 0; row < 5; row++) {
    const slant = row % 2 ? 1.643 : -1.267,
      z = -6.976 + row * 3.146
    const sag = 0.43 + row * 0.046
    // Two lightly loaded spans. Each sleeve follows the actual cord,
    // even where the cord changes pitch at the centre hanger.
    function point(t: number): V {
      const f = t <= 0.5 ? t * 2 : (t - 0.5) * 2
      return [-9.953 + 19.361 * t, 3.958 - sag * 4 * f * (1 - f) - 0.072 * t, z + slant * (t - 0.5)]
    }
    for (const t of [0, 0.5]) {
      k.pipe(
        Array.from({ length: 19 }, (_, i) => point(t + i / 36)),
        0.0062,
        0xb6a987,
        8,
        29,
        5
      )
    }
    for (const t of [0, 0.5, 1]) {
      const [x, y, z0] = point(t),
        s = t === 0 ? -1 : 1
      if (t === 0.5) {
        k.cyl([x, 4.161, z0], 0.027, 0.042, steel, 1)
        k.rod([x, y + 0.016, z0], [x, 4.15, z0], 0.0054, steel, 1)
      } else {
        k.box([x + s * 0.044, y, z0], [0.018, 0.084, 0.056], 0x918777, 1)
        k.rod([x + s * 0.019, y, z0], [x + s * 0.041, y, z0], 0.0064, steel, 1)
      }
      k.ring([x, y, z0], 0.019, 0.0034, 0x938c78, 1, X, 12, 5)
      k.ball([x, y, z0], [0.013, 0.009, 0.009], 0x977f60, 8, X, 6)
    }
    for (let i = 0; i < 31; i++) {
      // Worn-out or missing pennants leave gaps. The centre point is
      // deliberately narrow so a fold never bridges the hanger itself.
      if ((row === 1 && (i === 19 || i === 20)) || (row === 3 && i === 7) || (row === 2 && i === 15)) continue
      const centre = (i + 0.5 + (rand() - 0.5) * 0.116) / 31
      const halfWidth = (0.0107 + rand() * 0.0029) * (i === 15 ? 0.82 : 1)
      const torn = (row === 0 && i === 13) || (row === 3 && i === 27)
      const length = torn ? 0.247 : 0.424 + rand() * 0.121
      const folds = 3 + Math.floor(rand() * 3)
      const count = folds * 3 + 1
      const twist = (rand() - 0.5) * 0.273,
        lean = (rand() - 0.5) * 0.132
      const roll = (rand() - 0.5) * 0.187,
        phase = rand() * pi
      const curl = (rand() < 0.5 ? -1 : 1) * (0.01 + 0.029 * rand())
      const edge = rand() > 0.5 ? 1 : -1
      const depth = 0.011 + 0.019 * rand()
      const v: number[] = [],
        ix: number[] = []
      // The neck wraps the twine. Below the seam the folds fan out,
      // gather again at the tip, then turn up on one damp edge.
      for (const [layer, h] of [0, 0.037, 0.348, 0.716, 0.926].entries()) {
        for (let j = 0; j <= count; j++) {
          const u = (2 * j) / count - 1,
            w = u * (1 - h)
          const [x, y, d] = point(centre + w * halfWidth)
          const flap = sin((u + 0.19 * h) * pi * folds + phase + 0.5 * h)
          const crease = flap * depth * (0.064 + sin(pi * h) * 0.894)
          const lip = Math.max(0, (u * edge - 0.64) / 0.36) ** 2 * curl * Math.min(1, 4 * h)
          const sweep = twist * h * (0.42 + 0.58 * h)
          const droop = 0.016 * sin((u + 1) * pi * 0.5) * sin(pi * h)
          v.push(
            x + lean * h * h + 0.147 * w * twist * h,
            y + (layer === 0 ? 0.005 : 0) - h * length - droop + Math.abs(lip) * 0.45,
            d + sweep + crease + lip + 0.117 * w * h * sin(phase) + roll * Math.max(0, h - 0.716)
          )
          if (j < count && layer > 0) quad(ix, (layer - 1) * (count + 1) + j, layer * (count + 1) + j)
        }
      }
      const [x, y, d] = point(centre),
        end = v.length / 3
      v.push(x + lean, y - length + 0.012 + Math.abs(roll) * 0.19, d + twist + roll * 0.414)
      for (let j = end - count - 1; j < end - 1; j++) ix.push(j, j + 1, end)
      const col = hues[(i + row * 4) % 7],
        damp = rand() < 0.146
      const color = tint(col, damp ? 0.145 + rand() * 0.12 : 0.011 + rand() * 0.066, 0.787 + rand() * 0.249)
      sheet(k, v, ix, color, tint(color, 0.014, 0.69 + rand() * 0.15), 8)
    }
  }
}

const champagne = 0xd6ba85,
  ivory = 0xe3d5ba,
  rose = 0xb54740,
  cornflower = 0x406a95,
  teal = 0x38816e
function ribbon(k: Kit, nodes: V[], color: number, twists: number, steps = 29, w = 0.0076) {
  // A shallow centre crease catches the fluorescents on alternate edges.
  // Tangents follow the curve so the width stays constant as the foil twists.
  const path = new T.CatmullRomCurve3(nodes.map((p) => new T.Vector3(...p)))
  const frame = path.computeFrenetFrames(steps, false)
  const vertices: number[] = [],
    ix: number[] = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps,
      p = path.getPointAt(t)
    const a = twists * t + 0.634 * sin(t * 6.814) + nodes[0][0] * 3.1
    const n = frame.normals[i],
      b = frame.binormals[i]
    const across = n.clone().multiplyScalar(cos(a)).addScaledVector(b, sin(a))
    const normal = b.clone().multiplyScalar(cos(a)).addScaledVector(n, -sin(a))
    for (const s of [-1, 0, 1]) {
      const q = p
        .clone()
        .addScaledVector(across, s * w * 0.5)
        .addScaledVector(normal, s ? 0 : 0.00096)
      vertices.push(q.x, q.y, q.z)
    }
    if (i) {
      quad(ix, i * 3 - 3, i * 3)
      quad(ix, i * 3 - 2, i * 3 + 1)
    }
  }
  // Material 9 shares the latex sway, so neither end slips as the air moves.
  sheet(k, vertices, ix, color, tint(color, 0.021, 0.86), 9)
}

// Welding the UV seam prevents a vertical streak in the latex highlight.
// Each pole is one physical point, although SphereGeometry duplicates it.
function smoothSkin(body: T.SphereGeometry) {
  body.computeVertexNormals()
  const n = body.getAttribute('normal')
  const { widthSegments: w, heightSegments: h } = body.parameters
  for (let row = 0; row <= h; row++) {
    const first = row * (w + 1),
      step = row === 0 || row === h ? 1 : w
    const a = new T.Vector3(),
      b = new T.Vector3()
    for (let j = first; j <= first + w; j += step) a.add(b.fromBufferAttribute(n, j))
    a.normalize()
    for (let j = first; j <= first + w; j += step) n.setXYZ(j, a.x, a.y, a.z)
  }
}
const inflated = new T.SphereGeometry(1, 23, 15)
const rubber = inflated.getAttribute('position')
for (let i = 0; i < rubber.count; i++) {
  const h = rubber.getY(i),
    x = rubber.getX(i),
    z = rubber.getZ(i)
  const r = 0.931 + 0.179 * h - 0.065 * Math.pow(Math.max(0, -h), 3)
  rubber.setXYZ(i, x * r + 0.022 * (1 - h * h), h, z * r)
}
smoothSkin(inflated)

function balloon(
  k: Kit,
  from: V,
  tie: V,
  scale: number,
  color: number,
  foil: number,
  phase: number,
  collar = false
) {
  const [x, y, z] = from
  const [dx, dy, dz] = [tie[0] - x, tie[1] - y, tie[2] - z]
  const wave = 0.034 + 0.016 * cos(phase)
  const mid = (f: number): V => [
    x + dx * f + sin(f * pi) * wave * sin(phase + 2 * f),
    y + dy * f - 0.032 * sin(f * pi),
    z + dz * f + sin(f * pi) * wave * cos(phase + f),
  ]
  const lead: V = collar ? [x + 0.064, y + 0.098, z - 0.034] : mid(0.15)
  ribbon(
    k,
    [from, lead, mid(0.38), mid(0.69), mid(0.91), tie],
    foil,
    phase % 2 > 1 ? 4.8 : -3.14,
    collar ? 44 : 31
  )
  k.at(tie, [0.21 * dz, 0, -0.21 * dx], () => {
    k.add(inflated, [0, 0.235 * scale, 0], [0.197 * scale, 0.222 * scale, 0.191 * scale], color, 9)
    k.cyl([0, 0.013, 0], 0.024, 0.022, color, 9, X, 0.009, 10)
    k.ball(X, [0.013, 0.012, 0.011], color, 9, X, 8)
    k.cyl([0, -0.013, 0], 0.006, 0.021, color, 9, X, 0.016, 9)
    k.ring([0, -0.023, 0], 0.014, 0.0026, color, 9, up, 10, 4)
    k.ring([0, -0.004, 0], 0.011, 0.0027, foil, 9, up, 11, 4)
    const points: V[] = []
    for (let i = 0; i <= 15; i++) {
      const t = i / 15,
        h = t * 9.3,
        r = 0.019 * t + 0.011
      points.push([r * cos(h), -0.004 - 0.138 * t, r * sin(h)])
    }
    ribbon(k, points, foil, -2.373, 20, 0.0065)
  })
}

function foot(k: Kit, x: number, y: number, z: number): V {
  k.lathe(
    [x, y, z],
    [
      [0, 0],
      [0.047, 0],
      [0.049, 0.005],
      [0.047, 0.019],
      [0.032, 0.028],
      [0.018, 0.03],
      [0, 0.03],
    ],
    0x9a7952,
    46,
    X,
    16
  )
  k.cyl([x, y + 0.028, z], 0.017, 0.011, 0x765737, 14, X, 0.019, 10)
  k.ring([x, y + 0.039, z], 0.012, 0.0031, 0x745c39, 14, X, 13, 5)
  k.shade([x, y + 0.00051, z], 0.105, 0.104, 0.027, 0.71, up, 1)
  const pin: V = [x, y + 0.05, z]
  k.ball(pin, [0.009, 0.007, 0.007], champagne, 9, X, 7)
  ribbon(
    k,
    [
      pin,
      [x - 0.029, y + 0.035, z + 0.01],
      [x - 0.065, y + 0.005, z + 0.019],
      [x - 0.095, y + 0.004, z + 0.011],
      [x - 0.11, y + 0.008, z + 0.036],
    ],
    champagne,
    2.913,
    14
  )
  return pin
}

export function stageBalloons(k: Kit, sign: number) {
  const a = foot(k, 3.645 * sign, 0.453, 2.093)
  balloon(k, a, [3.789 * sign, 2.575, 2.116], 0.965, sign > 0 ? rose : cornflower, champagne, 1.92)
  balloon(k, a, [3.46 * sign, 2.219, 2.036], 0.838, sign > 0 ? cornflower : 0xb9644a, ivory, 4.116)
  if (sign > 0) balloon(k, a, [3.919, 1.759, 2.156], 0.899, teal, champagne, 5.821)
}
export function tableBalloons(k: Kit, west: boolean) {
  if (west) {
    const pin = foot(k, 0.042, 0.785, -2.674)
    balloon(k, pin, [0.219, 1.961, -2.778], 1.034, rose, champagne, 2.416)
    balloon(k, pin, [-0.109, 1.667, -2.529], 0.922, 0x438875, ivory, 1.013)
  } else {
    const pin = foot(k, 0.015, 0.785, 1.204)
    balloon(k, pin, [-0.091, 2.008, 1.421], 0.93, 0xbf633b, ivory, 5.873)
  }
}
export function chairBalloon(k: Kit, x: number, z: number) {
  const west = x < 0 && x > -4 && z < 32.04,
    east = x > 2.4 && x < 3.13 && z > 38
  if (!west && !east) return
  // Tie to the 29 mm rear tube *below* the backrest, then route the
  // ribbon around its outer edge. The knot is on the aisle side.
  const y = 0.589,
    d = -0.162 - ((y - 0.389) * 0.074) / 0.423
  const a: V = [0.199, y, d]
  for (let j = 0; j < 2; j++)
    k.ring([0.181, y + j * 0.006, d - j * 0.001], 0.016, 0.003, ivory, 9, [-1.744, 0, 0], 12, 4)
  k.ball(a, [0.008, 0.009, 0.01], ivory, 9, X, 8)
  balloon(
    k,
    a,
    [0.384, west ? 1.901 : 1.835, -0.327],
    west ? 0.969 : 0.932,
    west ? 0xc5873d : teal,
    ivory,
    west ? 4.03 : 2.481,
    true
  )
  ribbon(
    k,
    [
      a,
      [0.222, 0.571, d - 0.005],
      [0.227, 0.507, d + 0.023],
      [0.199, 0.483, d + 0.031],
      [0.188, 0.447, d + 0.048],
    ],
    ivory,
    5.2,
    18
  )
}

export function postBalloon(k: Kit, x: number) {
  if (x > 4 && x < 5) return
  const side = x > 0 ? -1 : 1
  k.at([side * 0.275, 0, 0], (side * pi) / 2, () => {
    k.box([0, 0.986, 0.003], [0.042, 0.097, 0.006], 0x8b7258, 14)
    for (const y of [0.956, 1.016]) k.cyl([0, y, 0.007], 0.005, 0.004, steel, 1, dirZ, 0.005, 6)
    k.rod([0, 0.988, 0.006], [0, 0.988, 0.026], 0.004, steel, 1)
    k.ring([0, 0.988, 0.037], 0.012, 0.0029, 0x99774c, 14, [0, pi / 2, 0], 11, 4)
    const a: V = [0, 0.998, 0.038],
      foil = x < -5 ? 0x975441 : 0xb18d54
    k.ball(a, [0.007, 0.006, 0.006], foil, 9, X, 7)
    balloon(
      k,
      a,
      [x < -5 ? 0.23 : -0.126, x > 0 ? 2.122 : 2.027, 0.424],
      0.979,
      x > 0 ? 0xb44938 : x < -5 ? cornflower : teal,
      foil,
      x > 0 ? 1.147 : 5.179
    )
  })
}

// Slow leak: the weight of the remaining air pushes the bottom against
// the floor. The knot lies on its side and a short foil tail curls back.
function slack(k: Kit, position: V, angle: number, c: number, h: number) {
  k.at(position, angle, () => {
    const body = new T.SphereGeometry(1, 23, 15)
    const q = body.getAttribute('position')
    for (let i = 0; i < q.count; i++) {
      const t = q.getY(i),
        a = Math.atan2(q.getZ(i), q.getX(i))
      const gather = (1 - t) ** 3 * 0.125
      const r = (1 + 0.167 * t) * (1 + 0.24 * gather * sin(a * 9 + t) + 0.053 * sin(a * 6 + 2 * t))
      const dy = -q.getX(i) * h * r + 0.042 * t + 0.067
      const y = 0.00012 + Math.max(0, dy) * (1 - 0.214 * gather)
      q.setXYZ(i, 0.18 * t, y, 0.137 * q.getZ(i) * r + 0.019 * t ** 2)
    }
    smoothSkin(body)
    k.add(body, X, [1, 1, 1], c, 9)
    body.dispose()
    k.shade([0.007, 0.00058, 0.003], 0.347, 0.244, 0.048, 0.58, up, 0.91)
    k.shade([0.004, 0.00077, 0.001], 0.289, 0.211, 0.029, 0.69, up, 0.97)
    k.ball([-0.182, 0.018, 0.019], [0.014, 0.012, 0.017], c, 9, X, 8)
    k.rod([-0.182, 0.018, 0.019], [-0.212, 0.015, 0.023], 0.007, c, 9, 0.015, 9)
    k.ring([-0.21, 0.015, 0.023], 0.013, 0.0021, c, 9, [0, pi / 2, 0], 11, 4)
    ribbon(
      k,
      [
        [-0.191, 0.019, 0.019],
        [-0.22, 0.012, 0.048],
        [-0.28, 0.005, 0.057],
        [-0.312, 0.01, 0.017],
        [-0.286, 0.006, -0.019],
        [-0.253, 0.005, -0.037],
        [-0.249, 0.009, -0.078],
      ],
      champagne,
      6.391,
      24
    )
  })
}
export function remains(k: Kit) {
  slack(k, [-3.724, 0, -0.39], -1.01, 0x9f3933, 0.104)
  slack(k, [4.194, 0, 3.893], 0.918, 0x437174, 0.088)
}
