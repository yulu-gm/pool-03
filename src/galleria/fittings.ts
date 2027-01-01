import { Joinery, type V, TAU, sin, cos, k, unit, sub, cross } from './kit.ts'

// A section is the half-width, half-depth and centre of one horizontal
// slice. A taper can vary around the section to model seams and folds.
// The unwrapped height stays attached to the garment even as the form leans.
type Ring = [y: number, w: number, d: number, x?: number, z?: number]
type Shape = (y: number, a: number, x: number, z: number) => V
const porcelain = 0xe8edef,
  rubber = 0x292821,
  brass = 0xb29867
function shell(g: Joinery, rows: Ring[], colour: number, m: number, n = 12, shape?: Shape, style = 0) {
  const at = (j: number, a: number): V => {
    const [y, w, d, X = 0, Z = 0] = rows[j]
    const x = X + sin(a) * w,
      z = Z + cos(a) * d
    return shape ? shape(y, a, x, z) : [x, y, z]
  }
  const last = rows.length - 1
  const bands = rows.map((_, j) =>
    Array.from({ length: n }, (_, i) => {
      const a = (TAU * i) / n
      const left = at(j, a - 0.037),
        right = at(j, a + 0.037)
      const bottom = at(Math.max(0, j - 1), a),
        top = at(Math.min(j + 1, last), a)
      return { v: at(j, a), n: unit(cross(sub(right, left), sub(top, bottom))) }
    }),
  )
  const light: number[][] = []
  for (let j = 1; j <= last; j++)
    for (let i = 0; i < n; i++) {
      const p = (i + 1) % n,
        a = bands[j - 1][i],
        b = bands[j - 1][p],
        c = bands[j][p],
        d = bands[j][i]
      const u = style * 2 + i / n,
        v = style * 2 + (i + 1) / n,
        r = rows[j - 1][0],
        s = rows[j][0]
      g.panel(a.v, b.v, c.v, d.v, colour, m, [a.n, b.n, c.n, d.n], [u, r, v, r, v, s, u, s])
      // Both sides of a smooth vertex read the same hemisphere sample.
      // Otherwise a thin, lit shell shows a checkerboard of unrelated rays.
      const tex = g.q.light,
        base = (j - 1) * n
      let t = tex.length - 8
      for (const index of [base + i, base + p, base + n + p, base + n + i]) {
        const uv = (light[index] ??= [tex[t], tex[t + 1]])
        tex[t++] = uv[0]
        tex[t++] = uv[1]
      }
    }
}
function bust(g: Joinery, turn: number, tall: boolean) {
  // The display heads are hollow castings. A flattened cheek plane and
  // a small chin break the silhouette without giving either a face.
  const skull: Ring[] = [
    [1.511, 0.002, 0.003, 0, 0.063],
    [1.514, 0.021, 0.028, 0, 0.06],
    [1.523, 0.037, 0.043, 0, 0.049],
    [1.538, 0.051, 0.067, 0, 0.031],
    [1.557, 0.064, 0.082, 0, 0.017],
    [1.582, 0.074, 0.091, 0, 0.008],
    [1.61, 0.079, 0.098, 0, 0.003],
    [1.633, 0.082, 0.101, 0, 0],
    [1.666, 0.083, 0.102, 0, -0.002],
    [1.694, 0.079, 0.098, 0, -0.006],
    [1.718, 0.07, 0.084, 0, -0.009],
    [1.737, 0.052, 0.062, 0, -0.011],
    [1.748, 0.029, 0.034, 0, -0.011],
    [1.751, 0.0002, 0.0003, 0, -0.013],
  ]
  const sign = tall ? 1 : -1
  g.place(0, 0, 0.022, turn, () => {
    shell(
      g,
      skull,
      porcelain,
      k.resin,
      24,
      (y, a, x, z) => {
        const face = Math.max(0, cos(a))
        const front = Math.exp(-((y - 1.59) ** 2) * 303)
        const nose = 0.0028 * face ** 24 * front
        const cheek = 0.006 * Math.sin(2 * a) ** 2 * front * face
        return [
          x + 0.034 * sign * (y - 1.582),
          y - 0.067 * sign * x,
          z + nose + cheek - (y - 1.604) * (tall ? 0.036 : -0.043),
        ]
      },
      1,
    )
  })
}

function hand(g: Joinery, x: number, z: number, s: number, angle: number) {
  g.place(x, 0, z, angle, () => {
    shell(
      g,
      [
        [0.727, 0.013, 0.029, 0.003 * s, 0.015],
        [0.742, 0.019, 0.041, 0, 0.016],
        [0.758, 0.021, 0.043, 0, 0.009],
        [0.779, 0.02, 0.039, 0, 0.006],
        [0.805, 0.016, 0.025],
        [0.823, 0.017, 0.023],
      ],
      porcelain,
      k.resin,
      12,
    )
    for (let i = 0; i < 4; i++) {
      const v = (1.5 - i) * 0.0177 + 0.016
      const y = [0.666, 0.655, 0.661, 0.676][i],
        curl = 0.016 + i * 0.0019
      shell(
        g,
        [
          [y, 0.002, 0.004, -s * curl, v + 0.004],
          [y + 0.009, 0.006, 0.007, -s * curl * 0.89, v + 0.004],
          [0.695, 0.0077, 0.008, -s * curl * 0.377, v + 0.004],
          [0.721, 0.0084, 0.009, s * 0.002, v + 0.003],
          [0.741, 0.009, 0.009, s * 0.003, v - 0.002],
        ],
        porcelain,
        k.resin,
        7,
      )
    }
    shell(
      g,
      [
        [0.705, 0.004, 0.006, -s * 0.029, 0.061],
        [0.717, 0.009, 0.011, -s * 0.03, 0.059],
        [0.742, 0.011, 0.013, -s * 0.023, 0.055],
        [0.763, 0.013, 0.016, -s * 0.016, 0.037],
        [0.794, 0.009, 0.013, -s * 0.007, 0.014],
      ],
      porcelain,
      k.resin,
      8,
    )
  })
}

function arm(g: Joinery, s: number, tall: boolean) {
  // Shoulder sockets are set at different heights. The elbow stays clear
  // of the waist, and the hand nearest the skirt hangs a little forward.
  const bent = s > 0 !== tall,
    drop = s * (tall ? -0.011 : 0.008)
  const wrist = s * (bent ? (tall ? 0.204 : 0.218) : tall ? 0.246 : 0.244)
  const forward = bent ? (tall ? 0.121 : 0.21) : 0.046
  const ex = s * (bent ? 0.219 : tall ? 0.229 : 0.223),
    ez = bent ? (tall ? -0.034 : 0.027) : -0.039
  const sx = s * (tall ? 0.156 : 0.151)
  const u = (t: number) => wrist + (ex - wrist) * t
  const v = (t: number) => forward + (ez - forward) * t
  const back = (t: number) => ex + (sx - ex) * t
  const arm: Ring[] = [
    [0.81, 0.0167, 0.024, wrist, forward],
    [0.824, 0.019, 0.025, wrist, forward],
    [0.839, 0.02, 0.026, u(0.046), v(0.047)],
    [0.88, 0.024, 0.029, u(0.178), v(0.196)],
    [0.924, 0.029, 0.034, u(0.36), v(0.371)],
    [0.976, 0.036, 0.041, u(0.585), v(0.561)],
    [1.018, 0.041, 0.045, u(0.767), v(0.731)],
    [1.048, 0.04, 0.044, u(0.878), v(0.853)],
    [1.082, 0.036, 0.041, u(0.966), v(0.971)],
    [1.106, 0.034, 0.04, ex, ez - 0.003],
    [1.126, 0.034, 0.039, back(0.044), ez - 0.008],
    [1.154, 0.036, 0.041, back(0.119), ez - 0.009],
    [1.221, 0.044, 0.049, back(0.32), 0.78 * ez - 0.006],
    [1.276, 0.042, 0.051, back(0.51), 0.507 * ez - 0.006],
    [1.315 + drop, 0.043, 0.053, back(0.667), 0.247 * ez - 0.005],
    [1.351 + drop, 0.047, 0.059, back(0.822), -0.009],
    [1.381 + drop, 0.05, 0.063, sx, -0.006],
    [1.409 + drop, 0.046, 0.059, sx - s * 0.012, -0.004],
    [1.428 + drop, 0.035, 0.046, sx - s * 0.026, -0.004],
    [1.436 + drop, 0.018, 0.029, sx - s * 0.041, -0.003],
  ]
  shell(g, arm, porcelain, k.resin, 14, undefined, 3)
  hand(g, wrist, forward, s, bent ? -0.467 * s : 0.503 * s)
}

// The sole and the lower casting follow the same mould. Relieve the
// curvature above the heel counter as the instep merges into the ankle.
function arch(s: number, x: number, y: number, z: number, weight = 1): V {
  const h = Math.max(0, Math.min(1, (0.119 - z) * 8.63))
  const lift = 0.048 * h * h * (3 - 2 * h)
  const pinch = Math.exp(-((z - 0.025) ** 2) * 381) * 0.137
  return [x + (s * 0.025 * Math.max(0, z) - pinch * x) * weight, y + lift * weight, z]
}
function shoe(g: Joinery, tall: boolean, s: number, loaded: boolean) {
  const leather = tall ? 0xc4baa6 : 0xa78b74,
    sole = 0x443c32
  shell(
    g,
    [
      [0.0004, 0.04, 0.126, 0, 0.067],
      [0.003, 0.045, 0.131, 0, 0.067],
      [0.009, 0.044, 0.13, 0, 0.067],
      [0.011, 0.043, 0.13, 0, 0.067],
      [0.013, 0.043, 0.13, 0, 0.067],
      [0.023, 0.045, 0.129, 0, 0.066],
      [0.034, 0.045, 0.125, 0, 0.063],
      [0.043, 0.044, 0.119, 0, 0.058],
      [0.049, 0.044, 0.106, 0, 0.046],
      [0.054, 0.043, 0.09, 0, 0.028],
      [0.055, 0.042, 0.075, 0, 0.014],
      [0.056, 0.04, 0.067, 0, 0.007],
      [0.06, 0.038, 0.063, 0, 0.005],
      [0.061, 0.035, 0.061, 0, 0.005],
      [0.056, 0.034, 0.059, 0, 0.005],
      [0.046, 0.032, 0.057, 0, 0.005],
    ],
    leather,
    k.garment,
    20,
    (y, _, x, z) => arch(s, x, y, z),
    3,
  )
  shell(
    g,
    [
      [0.0004, 0.019, 0.021, 0, -0.034],
      [0.006, 0.019, 0.021, 0, -0.034],
      [0.012, 0.017, 0.019, 0, -0.034],
      [0.042, 0.021, 0.022, 0, -0.032],
      [0.058, 0.027, 0.026, 0, -0.03],
    ],
    sole,
    k.garment,
    12,
    undefined,
    4,
  )
  if (loaded) {
    g.rod([0, 0.006, -0.078], [0, 0.227, -0.067], 0.0078, 0x807667, k.steel, 8)
    g.rod([0, 0.218, -0.068], [0, 0.223, -0.02], 0.0082, 0x807667, k.steel, 8)
    g.rod([0, 0.0004, -0.08], [0, 0.014, -0.079], 0.015, 0x878375, k.steel, 8, 0.013, true)
  }
}

function leg(g: Joinery, s: number, tall: boolean) {
  const loaded = s === (tall ? 1 : -1)
  const x = s * (loaded ? 0.068 : 0.117),
    z = loaded ? -0.054 : 0.027
  const knee = s * (loaded ? 0.072 : 0.065),
    kneez = loaded ? -0.029 : tall ? 0.062 : 0.075
  const hip = s * (loaded ? 0.102 : 0.057),
    V = tall ? 0.046 : 0
  const r = s * (loaded ? 0.114 : 0.225)
  g.place(x, 0, z, r, () => shoe(g, tall, s, loaded))
  const u = (t: number) => x + (knee - x) * t
  const v = (t: number) => z + (kneez - z) * t
  shell(
    g,
    [
      [0.047, 0.029, 0.052, x, z + 0.005],
      [0.057, 0.032, 0.056, x, z + 0.005],
      [0.064, 0.032, 0.055, x, z + 0.006],
      [0.075, 0.032, 0.053, x, z + 0.008],
      [0.091, 0.031, 0.048, x, z + 0.009],
      [0.105, 0.03, 0.043, x, z + 0.011],
      [0.121, 0.03, 0.041, x, z + 0.008],
      [0.138, 0.027, 0.039, x, z + 0.005],
      [0.166, 0.027, 0.037, x, z + 0.005],
      [0.202, 0.03, 0.039, u(0.146), v(0.146)],
      [0.253 + V * 0.18, 0.037, 0.047, u(0.304), v(0.304) - 0.01],
      [0.31 + V * 0.41, 0.048, 0.058, u(0.498), v(0.492) - 0.02],
      [0.358 + V * 0.55, 0.054, 0.065, u(0.63), v(0.617) - 0.024],
      [0.398 + V * 0.67, 0.053, 0.062, u(0.78), v(0.741) - 0.017],
      [0.435 + V * 0.78, 0.048, 0.055, u(0.89), v(0.854) - 0.008],
      [0.465 + V * 0.85, 0.046, 0.051, u(0.957), v(0.944)],
      [0.49 + V * 0.94, 0.048, 0.053, knee, kneez + 0.009],
      [0.509 + V, 0.05, 0.056, knee, kneez + 0.012],
      [0.535 + V, 0.052, 0.057, knee, kneez + 0.007],
      [0.583 + V, 0.061, 0.068, knee * 0.68 + hip * 0.32, kneez * 0.824],
      [0.638 + V, 0.074, 0.077, knee * 0.47 + hip * 0.53, kneez * 0.55],
      [0.716 + V, 0.079, 0.083, hip, kneez * 0.36],
    ],
    porcelain,
    k.resin,
    16,
    (y, a, X, Z) => {
      if (y > 0.16) return [X, y, Z + 0.003 * Math.cos(2 * a) * Math.exp(-((y - 0.51 - V) ** 2) * 742)]
      const t = Math.max(0, Math.min(1, (0.16 - y) * 10.5)),
        w = t * t * (3 - 2 * t)
      const [dx, Y, dz] = arch(s, X - x, y, Z - z, w)
      return [x + dx * cos(r * w) + dz * sin(r * w), Y, z + dz * cos(r * w) - dx * sin(r * w)]
    },
    2,
  )
}

function outfit(g: Joinery, tall: boolean) {
  const shift = tall ? 0.037 : -0.026
  const low: Ring[] = tall
    ? [
        [0.581, 0.183, 0.146, 0.008, 0.012],
        [0.59, 0.184, 0.146, 0.008, 0.012],
        [0.629, 0.186, 0.144, 0.01, 0.011],
        [0.702, 0.188, 0.139, 0.019, 0.006],
        [0.778, 0.185, 0.124, 0.032],
        [0.851, 0.177, 0.116, 0.036],
      ]
    : [
        [0.549, 0.234, 0.18, -0.008],
        [0.557, 0.234, 0.18, -0.008],
        [0.623, 0.226, 0.167, -0.013],
        [0.697, 0.207, 0.157, -0.018],
        [0.77, 0.191, 0.141, -0.023],
        [0.853, 0.182, 0.122, -0.027],
      ]
  const body: Ring[] = [
    ...low,
    [0.897, 0.171, 0.114, shift, -0.004],
    [0.958, 0.146, 0.104, shift * 0.931, -0.006],
    [1.007, 0.129, 0.095, shift * 0.808, -0.004],
    [1.043, 0.12, 0.089, shift * 0.716, -0.003],
    [1.086, 0.115, 0.088, shift * 0.609],
    [1.129, 0.119, 0.092, shift * 0.416],
    [1.179, 0.132, 0.101, shift * 0.24, 0.003],
    [1.217, 0.143, 0.11, shift * 0.12, 0.01],
    [1.258, 0.151, 0.115, 0, 0.019],
    [1.282, 0.153, 0.113, 0, 0.021],
    [1.305, 0.153, 0.11, 0, 0.018],
    [1.338, 0.15, 0.101, 0, 0.012],
    [1.367, 0.149, 0.091, 0, 0.006],
    [1.398, 0.161, 0.082, 0, 0.002],
    [1.415, 0.151, 0.076],
    [1.432, 0.126, 0.067],
    [1.441, 0.095, 0.062],
    [1.449, 0.073, 0.056, 0, 0.001],
    [1.457, 0.056, 0.051, 0, 0.003],
    [1.468, 0.048, 0.047, 0, 0.005],
    [1.488, 0.043, 0.044, 0, 0.006],
    [1.518, 0.044, 0.045, 0, 0.008],
    [1.536, 0.047, 0.048, 0, 0.011],
    [1.565, 0.052, 0.054, 0, 0.016],
    [1.593, 0.056, 0.06, 0, 0.021],
  ]
  const hem = low[0][0]
  const weave: Shape = (y, a, x, z) => {
    const lower = Math.max(0, Math.min(1, (1.036 - y) * 2.252))
    const chest = Math.exp(-((y - 1.275) ** 2) * 375) * Math.max(0, cos(a))
    const dart = 0.006 * Math.exp(-((Math.abs(sin(a)) - 0.406) ** 2) * 44) * chest
    const fold =
      lower *
      (tall ? 0.007 : 0.013) *
      (sin(8 * a + 1.24 * y) + 0.58 * cos(11 * a - 1.18 * y) + 0.35 * sin(15 * a + 6.21 * y))
    const waist = Math.exp(-((y - 1.003) ** 2) * 101)
    const bias = tall ? 0.0032 * Math.exp(-((y - 0.96) ** 2) * 83) * sin(68 * y + 4 * sin(a)) : 0
    const pleat =
      fold +
      bias +
      0.003 * waist * (sin(10 * a - 31 * y) + 0.51 * cos(11 * a + 28 * y)) +
      (y < 1.34 ? 0.0013 * sin(a * 6 + 16 * y) : 0)
    const tilt =
      Math.min(1, Math.max(0, (y - 1.292) * 8), Math.max(0, (1.466 - y) * 20)) * x * (tall ? -0.069 : 0.054)
    const lifted = 0.011 * Math.max(0, 1 - (y - hem) * 7.3) * (sin(a - 0.31) + 0.26 * sin(a * 3.0 + 1.2))
    return [x + sin(a) * pleat, y + tilt + lifted, z + cos(a) * pleat + dart]
  }
  shell(g, body, tall ? 0xa4bbbf : 0xddd5bf, k.garment, 36, weave, tall ? 1 : 0)
  if (!tall) {
    shell(
      g,
      [
        [1.009, 0.121, 0.086, -0.022, -0.003],
        [1.009, 0.135, 0.103, -0.022, -0.003],
        [1.013, 0.137, 0.104, -0.022, -0.003],
        [1.045, 0.13, 0.098, -0.02, -0.003],
        [1.05, 0.128, 0.097, -0.02, -0.003],
        [1.05, 0.115, 0.081, -0.02, -0.003],
      ],
      0x654134,
      k.garment,
      28,
      undefined,
      2,
    )
    g.place(-0.021, 1.03, 0.1, 0, () => {
      for (const s of [-1, 1]) {
        g.box(0, s * 0.015, 0, 0.046, 0.004, 0.007, brass, k.brass)
        g.box(s * 0.021, 0, 0, 0.004, 0.026, 0.007, brass, k.brass, 15)
      }
      g.rod([-0.021, 0, 0.003], [0.022, 0, 0.004], 0.0014, brass, k.brass, 6)
    })
  }
}

type Lip = [y: number, w: number, d: number, colour: number]
function plaque(g: Joinery, levels: Lip[], cut: number, uv: number) {
  // Fold the return in several steps, stopping just short of the top.
  // UV bands on the edge and lid are independent of the surface normal.
  const rim = ([y, w, d]: Lip): V[] => [
    [-w + cut, y, d],
    [w - cut, y, d],
    [w, y, d - cut],
    [w, y, -d + cut],
    [w - cut, y, -d],
    [-w + cut, y, -d],
    [-w, y, -d + cut],
    [-w, y, d - cut],
  ]
  const side = (verts: [V, V, V, V], colour: number) => {
    g.panel(
      ...verts,
      colour,
      k.garment,
      undefined,
      verts.flatMap(([x, y, z]) => [(uv === 20 ? 29 : 32) + 0.46 * x + 0.52 * z, y]),
    )
  }
  let last = rim(levels[0])
  for (const level of levels.slice(1)) {
    const points = rim(level)
    for (let j = 0; j < 8; j++) {
      const next = (j + 1) % 8
      if (j === 6 && uv === 20) {
        // The brass strip has peeled away on the aisle side. Split the
        // profile at the dent, keeping the front and top watertight.
        const edge = (p: V[], t: number, depth: number): V => {
          const [x, y, z] = p[j]
          const gap = y > 0.14 && y < 0.174 ? depth * (1 - Math.abs(y - 0.16) * 27) : 0
          return [x + gap, y, z + (p[next][2] - z) * t]
        }
        let a = last[j],
          d = points[j]
        for (const [t, depth] of [
          [0.112, 0],
          [0.122, 0.012],
          [0.131, 0.004],
          [0.147, 0.015],
          [0.169, 0.008],
          [0.178, 0],
          [1, 0],
        ]) {
          const b = edge(last, t, depth),
            c = edge(points, t, depth)
          side([a, b, c, d], depth > 0.003 && level[0] > 0.144 ? 0x6e5238 : level[3])
          a = b
          d = c
        }
      } else side([last[j], last[next], points[next], points[j]], level[3])
    }
    last = points
  }
  for (const indices of [
    [0, 1, 4, 5],
    [1, 2, 3, 4],
    [5, 6, 7, 0],
  ]) {
    const [a, b, c, d] = indices.map((i) => last[i])
    g.panel(
      a,
      b,
      c,
      d,
      levels[levels.length - 1][3],
      k.garment,
      undefined,
      [a, b, c, d].flatMap(([x, , z]) => [uv + x, z]),
    )
  }
}

const ledge = 0.174,
  pad = 0.013
function stand(g: Joinery) {
  const veneer = 0x747164,
    edge = 0x8a8170
  g.box(0, 0.032, 0, 1.89, 0.064, 1.89, rubber, k.enamel, 15)
  g.detail(22, () =>
    plaque(
      g,
      [
        [0.059, 0.978, 0.978, rubber],
        [0.067, 0.989, 0.989, 0x625c4e],
        [0.124, 0.989, 0.989, 0x554f47],
        [0.13, 0.987, 0.987, 0x736b5b],
        [0.133, 0.982, 0.982, 0x443e33],
        [0.14, 0.982, 0.982, rubber],
        [0.145, 0.997, 0.997, edge],
        [0.151, 0.999, 0.999, 0x97886a],
        [0.167, 0.999, 0.999, 0x675f57],
        [0.172, 0.997, 0.997, edge],
        [ledge, 0.992, 0.992, veneer],
      ],
      0.022,
      20,
    ),
  )
}

// The pair stands on the same 2 m square island as the old planter.
// Offset the two supports so that the seat behind reads as a separate
// silhouette along the west approach. Keep the pad origins, rotations and
// heel offsets in sync with the local contact masks in courtFinish.
export function mannequins(g: Joinery) {
  g.group('forms')
  // A surviving track head under the overhang grazes the shoulders.
  g.place(-1.517, 4.666, 2.086, 0, () => {
    g.box(0, -0.018, 0, 1.074, 0.042, 0.072, 0x3f3d38, k.steel, 47)
    g.box(0, -0.048, 0, 0.112, 0.081, 0.091, 0x49463e, k.enamel)
    const holder: V = [0, -0.081, 0],
      end: V = [0.04, -0.171, -0.044]
    g.rod(holder, end, 0.051, 0x6a675e, k.steel, 10, 0.069, true)
    g.rod(end, [0.043, -0.177, -0.047], 0.057, 0xbacac4, k.bulb, 10, 0.057, true)
    g.lamp(0.048, -0.219, -0.063, 0xd9e7ed, 4.74, 0.164, 1)
  })
  stand(g)
  for (const tall of [false, true]) {
    const dir = tall ? -2.023 : -2.314
    g.place(tall ? -0.329 : 0.554, ledge, tall ? 0.26 : -0.744, 0, () => {
      g.detail(36, () => {
        plaque(
          g,
          [
            [0.0002, 0.283, 0.242, 0x434240],
            [0.01, 0.283, 0.242, 0x5b5c56],
            [0.012, 0.282, 0.241, 0x9b9076],
            [pad, 0.279, 0.238, 0x545753],
          ],
          0.011,
          tall ? 26 : 23,
        )
        for (const s of [-1, 1]) {
          g.rod(
            [s * 0.244, pad, -s * 0.203],
            [s * 0.244, pad + 0.0019, -s * 0.203],
            0.008,
            0x837869,
            k.steel,
            8,
            0.006,
            true,
          )
        }
      })
      g.place(tall ? 0.014 : 0.041, pad, tall ? 0.046 : 0.014, dir, () =>
        g.detail(3, () => {
          for (const s of [-1, 1]) leg(g, s, tall)
          g.place(0, tall ? 0.046 : 0, 0, 0, () => {
            for (const s of [-1, 1]) arm(g, s, tall)
            outfit(g, tall)
            bust(g, tall ? -0.154 : 0.239, tall)
          })
        }),
      )
    })
  }
}
