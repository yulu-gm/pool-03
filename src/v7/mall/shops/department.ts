import { Joinery, PI, TAU, k, cos, sin, unit, sub, cross, random, type V } from '../../../galleria/kit.ts'
import {
  art,
  belt,
  black,
  brass,
  bronze,
  buff,
  chalk,
  grey,
  line,
  sides,
  steel,
  walnut,
  type Fit,
} from './millwork.ts'

// Each ring reuses the same point objects on either side of a smooth join.
// Give that vertex a single hemisphere sample too, as in V6's display forms.
// Distinct objects remain independent across a crease or another garment.
export function smoothPanels(g: Joinery, colour: number, kind: number) {
  const samples = new Map<V, [number, number]>()
  return (a: V, b: V, c: V, d: V, normals: V[]) => {
    g.panel(a, b, c, d, colour, kind, normals)
    const xy = g.q.light
    let u = xy.length - 8
    for (const p of [a, b, c, d]) {
      const uv = samples.get(p)
      if (uv) {
        xy[u] = uv[0]
        xy[u + 1] = uv[1]
      } else samples.set(p, [xy[u], xy[u + 1]])
      u += 2
    }
    if (c === d) g.q.ix.length -= 3
  }
}

// Horizontal patterns in metres, ordered from hem to neck. Shared normals keep
// the same shoulder smooth over a join between differently sized rings.
type Pattern = [y: number, width: number, depth: number, offset?: number, lean?: number]
function loft(
  g: Joinery,
  rows: Pattern[],
  count: number,
  colour: number,
  kind: number,
  tailor?: (p: V, t: number, level: number) => V
) {
  const rings = rows.map(([y, w, d, offset = 0, lean = 0], j) =>
    Array.from({ length: count }, (_, i) => {
      const t = (TAU * i) / count
      const p: V = [offset + w * sin(t), y, lean + d * cos(t)]
      return tailor ? tailor(p, t, j) : p
    })
  )
  const normals = rings.map((ring, j) =>
    ring.map((_, i) =>
      unit(
        cross(
          sub(ring[(i + 1) % count], ring[(i + count - 1) % count]),
          sub(rings[Math.min(rows.length - 1, j + 1)][i], rings[Math.max(0, j - 1)][i])
        )
      )
    )
  )
  const panel = smoothPanels(g, colour, kind)
  for (let j = 1; j < rings.length; j++)
    for (let i = 0; i < count; i++) {
      const a = rings[j - 1],
        b = rings[j],
        u = normals[j - 1],
        v = normals[j],
        r = (i + 1) % count
      panel(a[i], a[r], b[r], b[i], [u[i], u[r], v[r], v[i]])
    }
  return rings
}

// A display form has its own heel clamp. Position the origin on the finished plinth.
export function mannequin(g: Joinery, tall: boolean) {
  const white = 0xdedad0,
    sole = 0x342f2b,
    silk = tall ? 0x9db4b0 : 0xd5c29f
  const lift = tall ? 0.059 : 0,
    sway = tall ? 0.018 : -0.021
  g.detail(4, () => {
    for (const s of sides) {
      const loaded = s > 0 === tall
      const x = loaded ? s * 0.071 : s * 0.13,
        z = loaded ? -0.032 : 0.044
      const kneeX = s * 0.078 + sway,
        kneeZ = loaded ? 0.018 : 0.074
      g.place(x, 0, z, s * 0.14, () => {
        loft(
          g,
          [
            [0, 0.04, 0.126, 0, 0.065],
            [0.014, 0.046, 0.131, 0, 0.066],
            [0.02, 0.046, 0.131, 0, 0.066],
          ],
          12,
          sole,
          k.rubber
        )
        loft(
          g,
          [
            [0.019, 0.046, 0.131, 0, 0.066],
            [0.047, 0.047, 0.13, 0, 0.066],
            [0.071, 0.045, 0.103, 0, 0.044],
            [0.083, 0.039, 0.066, 0, 0.013],
            [0.084, 0.012, 0.02, 0, 0.006],
          ],
          12,
          0x947b6a,
          k.garment
        )
        if (loaded) {
          line(
            g,
            [
              [0, 0.003, -0.077],
              [0, 0.182, -0.073],
              [0, 0.188, -0.027],
            ],
            0.0072,
            steel,
            k.steel
          )
          g.rod([0, 0, -0.08], [0, 0.014, -0.08], 0.016, grey, k.steel, 8, 0.013, true)
        }
      })
      loft(
        g,
        [
          [0.048, 0.03, 0.055, x, z + 0.011],
          [0.112, 0.03, 0.044, x, z],
          [0.163, 0.026, 0.035, x, z],
          [0.249, 0.034, 0.042, 0.76 * x + 0.24 * kneeX, z - 0.006],
          [0.358, 0.052, 0.058, (x + kneeX) / 2, z * 0.5 - 0.008],
          [0.412, 0.054, 0.058, kneeX * 0.77 + x * 0.23, kneeZ * 0.6 - 0.013],
          [0.473, 0.044, 0.05, kneeX, kneeZ],
          [0.508, 0.048, 0.05, kneeX, kneeZ + 0.009],
          [0.562, 0.06, 0.068, kneeX, kneeZ * 0.91],
          [0.734, 0.076, 0.082, 0.079 * s + sway, 0.012],
          [0.846, 0.08, 0.084, 0.074 * s + sway, 0],
        ],
        12,
        white,
        k.resin
      )
    }
    g.place(0, lift, 0, 0, () => {
      const skew = tall ? 0.66 : 0.56
      loft(
        g,
        [
          [skew, 0.215, 0.164, sway, 0.025],
          [skew + 0.009, 0.222, 0.166, sway, 0.025],
          [0.764, 0.195, 0.14, sway, 0.009],
          [0.883, 0.176, 0.125, sway],
          [0.96, 0.144, 0.103, sway],
          [1.049, 0.123, 0.094, sway * 0.78],
          [1.113, 0.119, 0.092, sway * 0.51],
          [1.22, 0.144, 0.104, 0, 0.009],
          [1.28, 0.156, 0.115, 0, 0.013],
          [1.322, 0.153, 0.099, 0, 0.013],
          [1.391, 0.181, 0.087],
          [1.412, 0.169, 0.073],
          [1.431, 0.106, 0.065],
          [1.448, 0.053, 0.051],
          [1.451, 0.041, 0.044],
        ],
        24,
        silk,
        k.garment,
        ([x, y, z], t) => {
          const pleat = Math.max(0, 1.007 - y) * 0.03 * (sin(7 * t - y * 4) + 0.38 * cos(10 * t + y * 2))
          return [x + sin(t) * pleat, y + (y < 0.75 ? 0.008 * sin(t) : 0), z + cos(t) * pleat]
        }
      )
      loft(
        g,
        [
          [1.414, 0.052, 0.051],
          [1.467, 0.047, 0.048],
          [1.517, 0.042, 0.049, 0, 0.011],
          [1.56, 0.047, 0.051, 0, 0.012],
        ],
        14,
        white,
        k.resin
      )
      g.place(0, 0, 0.016, tall ? -0.37 : 0.207, () => {
        loft(
          g,
          [
            [1.499, 0.002, 0.004, 0, 0.059],
            [1.505, 0.027, 0.043, 0, 0.052],
            [1.536, 0.055, 0.075, 0, 0.026],
            [1.569, 0.071, 0.091, 0, 0.014],
            [1.606, 0.08, 0.099],
            [1.645, 0.081, 0.1, 0, -0.002],
            [1.686, 0.074, 0.089, 0, -0.006],
            [1.722, 0.054, 0.067, 0, -0.013],
            [1.741, 0.031, 0.038, 0, -0.014],
            [1.747, 0.001, 0.001, 0, -0.014],
          ],
          18,
          white,
          k.resin,
          ([x, y, z], t) => {
            const nose = 0.005 * Math.max(0, cos(t)) ** 16 * Math.exp(-((y - 1.59) ** 2) * 800)
            return [x + 0.037 * (y - 1.5), y + 0.06 * x, z + nose]
          }
        )
      })
      const waist = sway * 0.82
      loft(
        g,
        [
          [1.005, 0.13, 0.093, waist],
          [1.006, 0.143, 0.104, waist],
          [1.057, 0.13, 0.099, waist],
          [1.058, 0.122, 0.088, waist],
        ],
        18,
        tall ? belt : walnut,
        k.garment
      )
      for (const s of sides) {
        g.box(waist, 1.03 + s * 0.016, 0.105, 0.06, 0.004, 0.007, brass, k.brass)
        g.box(waist + 0.028 * s, 1.03, 0.105, 0.004, 0.03, 0.007, brass, k.brass)
        const bent = s > 0 === tall
        const ex = s * 0.231,
          wx = s * (bent ? 0.195 : 0.245),
          wz = bent ? 0.197 : 0.064
        loft(
          g,
          [
            [0.803, 0.018, 0.023, wx, wz],
            [0.833, 0.024, 0.027, wx, wz],
            [0.934, 0.033, 0.039, (ex + wx) * 0.5, wz * 0.56],
            [1.011, 0.039, 0.044, ex, wz * 0.31],
            [1.097, 0.033, 0.038, ex, 0.006],
            [1.159, 0.043, 0.045, ex * 0.961, 0.002],
            [1.279, 0.049, 0.052, 0.211 * s, 0],
            [1.364, 0.055, 0.058, 0.188 * s, 0],
            [1.402, 0.042, 0.042, 0.171 * s, 0],
            [1.416, 0.015, 0.02, 0.154 * s, 0],
          ],
          12,
          white,
          k.resin
        )
        g.place(wx, 0, wz, 0.31 * s, () => {
          loft(
            g,
            [
              [0.725, 0.012, 0.03],
              [0.738, 0.019, 0.037],
              [0.771, 0.021, 0.041],
              [0.809, 0.017, 0.021],
            ],
            9,
            white,
            k.resin
          )
          for (let j = 0; j < 4; j++) {
            const dz = 0.017 * j - 0.024,
              y = [0.678, 0.653, 0.649, 0.661][j]
            loft(
              g,
              [
                [y, 0.002, 0.002, -0.023 * s, dz],
                [y + 0.011, 0.006, 0.007, -0.02 * s, dz],
                [0.702, 0.008, 0.008, -0.008 * s, dz],
                [0.741, 0.008, 0.008, -0.004 * s, dz],
              ],
              6,
              white,
              k.resin
            )
          }
          loft(
            g,
            [
              [0.704, 0.005, 0.004, -0.028 * s, 0.048],
              [0.716, 0.011, 0.01, -0.027 * s, 0.049],
              [0.752, 0.012, 0.014, -0.019 * s, 0.045],
              [0.779, 0.01, 0.014, -0.009 * s, 0.025],
            ],
            7,
            white,
            k.resin
          )
        })
      }
    })
  })
}

const dyes = [0xc8b190, 0xbfb694, 0x884437, 0x707475, 0x76867b, 0x485e61, 0x343640, 0xd8d4ba]
function blouse(g: Joinery, index: number, sale: boolean, empty: boolean) {
  // Curved hook wraps the hanging rail. The back remains visible through the
  // empty hangers and the sleeve pattern is narrower than the 330 mm pitch.
  const tip: V[] = [[0, 1.491, 0]]
  for (let j = 0; j <= 6; j++) {
    const a = -0.41 + (4.28 * j) / 6
    tip.push([0.037 * sin(a), 1.633 - 0.037 * cos(a), 0])
  }
  line(g, tip, 0.0046, steel, k.steel, 5)
  line(
    g,
    [
      [-0.213, 1.397, 0],
      [0, 1.528, 0],
      [0.213, 1.397, 0],
    ],
    0.011,
    walnut,
    k.wood
  )
  if (empty) {
    g.rod([-0.212, 1.397, 0], [0.212, 1.397, 0], 0.006, walnut, k.wood, 6)
    return
  }
  const cloth = dyes[index % dyes.length],
    hem = 0.433 + 0.054 * (index % 5)
  const weave = index % 3 ? k.twill : k.cloth,
    deep = 0.039 + 0.004 * (index % 4)
  const rows = loft(
    g,
    [
      [hem, 0.239, deep],
      [hem + 0.02, 0.238, deep],
      [0.921, 0.219, deep - 0.011],
      [1.269, 0.236, deep - 0.002],
      [1.391, 0.227, deep],
      [1.466, 0.167, deep],
      [1.531, 0.073, 0.035],
    ],
    12,
    cloth,
    weave,
    ([x, y, z], a, j) => {
      const folds = 0.013 * sin(a * 4 + index * 0.92 + 2.1 * y) * Math.max(0, 1.45 - y)
      return [x + (1.5 - y) * 0.006 * sin(index + y), y + (j < 2 ? 0.012 * cos(a * 3 + index) : 0), z + folds]
    }
  )
  const neck = rows.at(-1)!
  for (let i = 0; i < neck.length; i++) {
    const a = neck[i],
      b = neck[(i + 1) % neck.length]
    g.panel(a, [0, 1.463, 0], b, b, grey, k.cloth)
  }
  loft(
    g,
    [
      [1.472, 0.102, 0.056],
      [1.546, 0.076, 0.041],
      [1.56, 0.07, 0.034],
      [1.538, 0.063, 0.026],
    ],
    10,
    cloth,
    k.cloth
  )
  for (const s of sides) {
    const low = index % 4 === 1 ? 1.087 : 0.792
    loft(
      g,
      [
        [low, 0.037, 0.032, s * 0.257],
        [low + 0.034, 0.04, 0.042, s * 0.257],
        [1.302, 0.051, 0.049, s * 0.244],
        [1.401, 0.042, 0.043, s * 0.206],
        [1.449, 0.022, 0.019, s * 0.169],
      ],
      7,
      cloth,
      weave
    )
    const flap: V[] = [
      [s * 0.005, 1.508, 0.043],
      [s * 0.078, 1.536, 0.042],
      [s * 0.099, 1.452, 0.062],
      [s * 0.042, 1.475, 0.061],
    ]
    if (s > 0) flap.reverse()
    g.panel(flap[0], flap[1], flap[2], flap[3], cloth, k.cloth)
  }
  for (let i = 1; i < rows.length; i++) {
    const u = rows[i - 1][0],
      v = rows[i][0]
    g.panel(
      [u[0] - 0.009, u[1], u[2] + 0.005],
      [u[0] + 0.009, u[1], u[2] + 0.005],
      [v[0] + 0.009, v[1], v[2] + 0.005],
      [v[0] - 0.009, v[1], v[2] + 0.005],
      cloth,
      k.cloth
    )
    if (i > 1) g.front(u[0], u[1], u[2] + 0.006, 0.008, 0.009, chalk, k.enamel)
  }
  if (sale) {
    line(
      g,
      [
        [0.055, 1.472, 0.058],
        [0.085, 1.386, 0.081],
      ],
      0.0017,
      buff,
      k.cloth,
      4
    )
    art(g, 'ticket', 0.088, 1.347, 0.081, 0.057, 0.085, 64, 96)
    g.front(0.088, 1.347, 0.08, -0.057, 0.085, buff, k.cloth)
  }
}

// A bank has up to 36 individually cut garments. Let a chase on the
// floor above continue between racks without splitting the draw call.
export function* rails(f: Fit) {
  const { g,room } = f
  for (const [bank,z] of [-9.49, -4.18, 4.18, 9.49].entries()) {
    g.group('shop:store')
    const r = random(981 + bank)
    for (const side of sides)
      for (const a of z < 0 ? [4.99] : [2.36, 4.99]) {
        g.place(room.x, 0, room.z, 0, () => g.detail(4, () => {
          const x = side * a
          // The whitebox display plinth occupies the final 60 cm of the west
          // rack. Stop the base before the plinth rather than crossing the legs.
          const short = bank === 1 && side < 0,
            length = short ? 2.675 : 3.325
          const number = short ? 7 : 9,
            mid = z - (short ? 0.325 : 0)
          f.solid('rail', x, mid, 0.882, length, 1.659)
          g.place(x, 0, mid, 0, () => {
            g.box(0, 0.046, 0, 0.799, 0.092, length - 0.073, black, k.rubber, 15)
            g.box(0, 0.126, 0, 0.877, 0.074, length, 0xa49479, k.stone)
            g.box(0, 0.173, 0, 0.882, 0.02, length - 0.005, bronze, k.brass, 31)
            for (const e of sides) {
              const zEnd = e * (length / 2 - 0.117)
              g.box(0, 0.224, zEnd, 0.184, 0.085, 0.14, grey, k.steel)
              g.rod([0, 0.248, zEnd], [0, 1.629, zEnd], 0.028, steel, k.steel, 8)
              g.box(0, 1.601, zEnd, 0.078, 0.085, 0.061, brass, k.brass)
            }
            g.rod(
              [0, 1.63, -length / 2 + 0.064],
              [0, 1.63, length / 2 - 0.064],
              0.026,
              steel,
              k.steel,
              10,
              0.026,
              true
            )
            for (let j = 0; j < number; j++) {
              const seed = 132 * bank + 37 * j + Math.round(a * 10) + (side > 0 ? 3 : 0)
              g.place(
                0,
                0,
                (j - (number - 1) / 2) * 0.33 + (r() - 0.5) * 0.024,
                (j < number / 2 ? PI : 0) + (r() - 0.5) * 0.115,
                () => blouse(g, seed, j === 0 || j === number - 1, r() < 0.135)
              )
            }
          })
        }))
        yield
      }
  }
}

export function island(f: Fit) {
  const { g } = f
  outfitter(f)
  const x = -5.94,
    z = -2.51
  f.solid('dais', x, z, 2.17, 1.214, 0.258)
  g.box(x, 0.05, z, 2.072, 0.1, 1.132, belt, k.rubber, 15)
  g.box(x, 0.15, z, 2.135, 0.127, 1.174, walnut, k.wood)
  g.box(x, 0.218, z, 2.17, 0.023, 1.214, brass, k.brass)
  g.box(x, 0.244, z, 2.163, 0.028, 1.209, 0xb4a38d, k.stone, 31)
  for (const i of [0, 1]) {
    const u = -6.397 + i * 0.947
    f.solid('figure', u, z, 0.526, 0.462, i ? 2.085 : 2.028, 0.258)
    g.place(u, 0.258, z, i ? -0.32 : 0.235, () => {
      g.box(0, 0.008, 0, 0.52, 0.016, 0.472, grey, k.steel, 31)
      g.place(0, 0.016, 0, 0, () => mannequin(g, i === 1))
    })
  }
}

// Fold at the wall rather than a second row of free-standing rails.
// Short curved hems and ribbing keep the folded ends from reading as boxes.
function knit(g:Joinery, colour:number, stripe:boolean, top:boolean) {
  const h=.063,r=h/2,z=.112
  g.box(0,r,(z-.13)/2,.362,h,z+.13,colour,k.garment,14)
  g.flat(-.181,.181,-.13,z,h,colour,k.garment)
  const p=(s:number,t:number):V=>[s*(.181-.006*sin(t)),r+r*cos(t),z+r*sin(t)]
  const n=(t:number):V=>[0,cos(t),sin(t)]
  for(let j=0;j<5;j++) {
    const a=j*PI/5, b=(j+1)*PI/5
    g.panel(p(1,a),p(-1,a),p(-1,b),p(1,b),colour,k.garment,[n(a),n(a),n(b),n(b)])
    for (const s of sides) {
      const u=p(s,s>0?a:b),v=p(s,s>0?b:a)
      g.panel([s*.181,r,z],u,v,v,colour,k.garment)
    }
  }
  if(stripe)g.front(0,h-.016,.143,.346,.003,0xd9c3a6,k.cloth)
  if(!top)return
  // The folded collar and placket only protrude on the top shirt.
  g.flat(-.017,.017,-.075,.111,h+.002,colour,k.garment)
  for(const t of [-.009,.054,.102]) g.flat(-.005,.005,t-.005,t+.005,h+.003,buff,k.enamel)
  g.box(0,h+.016,-.101,.146,.032,.026,colour,k.cloth,31)
  for(const s of sides) {
    const pts:V[]=[[.011*s,h+.032,-.094],[.071*s,h+.032,-.094],
      [.094*s,h+.002,.009],[.03*s,h+.014,-.04]]
    if(s>0)pts.reverse()
    g.panel(pts[0],pts[1],pts[2],pts[3],colour,k.garment)
    g.panel(pts[3],pts[2],pts[1],pts[0],colour,k.garment)
  }
}

function outfitter(f:Fit) {
  const {g,room}=f
  // One matching ad to the east cross-passage. A shallow wall cabinet
  // with a pair of fluorescent tubes and a clip rail for the print.
  g.place(room.w/2-.1,2.011,4.285,-PI/2,()=>{
    f.solid('window',0,.089,1.675,.178,1.368,-1.368)
    g.box(0,0,.041,2.579,2.707,.082,0x634536,k.wood,61)
    for(const s of sides) {
      for(let i=0;i<6;i++)g.box(s*(.88+i*.07),0,.093,.042,2.697,.032,0x8c6749,k.wood,61)
      g.box(0,1.36*s,.071,2.612,.041,.142,bronze,k.brass)
      g.box(.812*s,0,.119,.038,2.685,.078,brass,k.brass)
    }
    g.box(0,0,.119,1.567,2.645,.091,0x3f3932,k.enamel,61)
    art(g,'poster2',0,0,.166,1.432,2.57,232,416,.37)
    for(const s of sides){
      g.box(0,1.304*s,.165,1.514,.032,.022,brass,k.brass,61)
      g.box(.73*s,0,.165,.026,2.599,.022,bronze,k.brass,61)
    }
    g.lamp(0,-.12,.224,0xffddbd,.178,.165,0)
  })
  // The south wall has a 150 mm interior return. Shelving sits between
  // the square piers clear of the path behind the last clothing bank.
  g.place(0,0,room.d/2-.15,PI,()=>{
    f.solid('knitwear',0,.224,8.108,.448,2.844,.813)
    g.box(0,1.828,.041,8.102,2.024,.082,0x725541,k.wood,61)
    for(let i=0;i<15;i++)g.front(0,.911+.101*i,.084,8.067,.016,0x47332d,k.wood)
    g.box(0,2.585,.233,8.092,.521,.432,0x325464,k.enamel)
    art(g,'linen',0,2.585,.452,3.119,.398,312,40)
    for (const t of sides)g.box(0,2.585+t*.23,.449,8.083,.035,.026,brass,k.brass,49)
    for(const s of sides) {
      g.place(s*2.544,0,0,0,()=>{
        const r=random(1629+s)
        for(const t of sides){
          g.box(1.467*t,1.57,.234,.059,1.508,.395,0x946947,k.wood,15)
          g.box(1.467*t,1.577,.429,.048,1.489,.019,brass,k.brass)
        }
        for(let j=0;j<3;j++) {
          const y=.889+.478*j
          g.box(0,y-.026,.258,2.883,.052,.378,0xd7c8b3,k.laminate)
          g.box(0,y-.026,.448,2.877,.045,.012,bronze,k.brass,61)
          for(let i=0;i<6;i++) {
            const x=(i-2.5)*.467
            const count=Math.floor(r()*5.3)
            if (count===0) continue
            const colour=[0x87735b,0x384a44,0xc3bba3,0x714335,0x303842,0x9f875d][(i+j+(s>0?3:0))%6]
            for(let k=0;k<count;k++)
              g.place(x+(r()-.5)*.038,y+k*.063,.265+(r()-.5)*.021,(r()-.5)*.13,()=>knit(g,colour,i%3===0,k===count-1))
            if ((i+j)%3===0) art(g,'amount'+j,x,y-.026,.456,.09,.04,72,32)
          }
        }
        g.box(0,2.303,.359,1.274,.05,.116,steel,k.steel)
        g.flat(-.587,.587,.319,.401,2.277,0xffecd5,k.bulb,true,1.37)
        g.lamp(0,2.249,.365,0xffe3be,.217,.491,-2)
      })
    }
    // Ties hang on the stepped pegs between the two banks of shelves.
    const silk=[0x714037,0x564342,0x375654,0x94664b,0x33414c]
    for(let i=0;i<13;i++) {
      const x=.148*(i-6), y=2.121-.046*Math.abs(i-6)
      g.rod([x,y,.08],[x,y,.202],.011,brass,k.brass,7,.011,true)
      if(i===3||i===10)continue
      const colour=silk[i%5]
      const bottom=y-.733-.007*(i%4)
      g.box(x,y,.155,.046,.037,.046,colour,k.cloth)
      g.panel([x-.049,bottom+.057,.194],[x+.049,bottom+.057,.194],[x+.023,y,.176],[x-.023,y,.176],colour,k.cloth)
      g.panel([x,bottom,.191],[x+.049,bottom+.057,.194],[x-.049,bottom+.057,.194],[x-.049,bottom+.057,.194],colour,k.cloth)
      if(i%3===0)for (let j=0;j<6;j++) {
        const a=bottom+.116+j*.066, z=.194+j*-.0016
        g.panel([x-.031,a,z],[x+.031,a+.02,z],[x+.031,a+.028,z],[x-.031,a+.008,z],0xd0ac72,k.cloth)
      }
    }
  })
}
