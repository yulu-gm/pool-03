import { Joinery, PI, k, unit, type V } from '../../../galleria/kit.ts'
import { cable } from '../concourse/hardware.ts'
import { listeningWall, scoreWall } from './equipment.ts'
import {
  art,
  label,
  counter,
  register,
  sides,
  steel,
  bronze,
  brass,
  walnut,
  belt,
  grey,
  buff,
  chalk,
  black,
  garnet,
  sea,
  type Fit,
} from './millwork.ts'

function CRT(g: Joinery, width: number, key: string, brightness: number, tilt = 0) {
  // A crowned 4:3 tube recessed inside a bevel. Angle changes the normal and
  // the reveal depth together, so an idle tube reflects the opposite machines.
  const nx = 8,
    ny = 6,
    a = width / 2,
    b = width * 0.375
  const uv = key ? g.card('shops:' + key, 256, 192) : undefined
  const points: Array<{ p: V; n: V; map: number[]; edge: V }> = []
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const u = i / nx,
        v = j / ny,
        x = 2 * u - 1,
        y = 2 * v - 1
      const p: V = [
        a * x * (1 - 0.052 * y * y),
        b * y * (1 - 0.06 * x * x),
        width * (0.058 - 0.032 * x * x - 0.026 * y * y) - tilt * b * y,
      ]
      const edge: V = [(a + 0.032) * x, (b + 0.033) * y, 0.029 - tilt * b * y]
      const n = unit([0.128 * x, tilt + 0.139 * y, 1])
      const map = uv ? [uv[0] + (uv[2] - uv[0]) * u, uv[1] + (uv[7] - uv[1]) * v] : [u, v]
      points.push({ p, n, map, edge })
    }
  const border = (i: number, j: number) => {
    const l = points[i],
      r = points[j]
    g.panel(l.p, r.p, r.edge, l.edge, 0x262629, k.rubber)
  }
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const t = i + (nx + 1) * j
      const l = points[t],
        r = points[t + 1],
        p = points[t + nx + 2],
        q = points[t + nx + 1]
      g.panel(
        l.p,
        r.p,
        p.p,
        q.p,
        key ? 0xffffff : 0x384042,
        key ? k.neon : k.mirror,
        [l.n, r.n, p.n, q.n],
        [...l.map, ...r.map, ...p.map, ...q.map],
        key ? brightness : 1
      )
      if (j === 0) border(t + 1, t)
      if (i === 0) border(t, t + nx + 1)
      if (j === ny - 1) border(t + nx + 1, t + nx + 2)
      if (i === nx - 1) border(t + nx + 2, t + 1)
    }
}

function coinDoor(g: Joinery) {
  g.box(0, 0.52, 0.466, 0.326, 0.379, 0.034, belt, k.steel)
  g.box(0, 0.52, 0.485, 0.296, 0.341, 0.019, 0x171a1e, k.enamel)
  for (const s of sides) {
    const x = s * 0.08
    g.box(x, 0.572, 0.503, 0.09, 0.142, 0.043, grey, k.enamel)
    g.box(x, 0.592, 0.526, 0.067, 0.071, 0.023, garnet, k.enamel)
    art(g, 'token', x, 0.592, 0.54, 0.06, 0.051, 72, 64)
    g.box(x, 0.534, 0.53, 0.062, 0.009, 0.009, black, k.rubber, 1)
    g.box(x, 0.427, 0.503, 0.076, 0.084, 0.025, steel, k.steel)
    g.box(x, 0.427, 0.516, 0.061, 0.065, 0.012, black, k.rubber, 1)
    for (const t of sides) g.front(s * 0.153, 0.52 + t * 0.175, 0.485, 0.009, 0.009, steel, k.steel)
  }
  g.rod([0, 0.608, 0.491], [0, 0.608, 0.509], 0.012, steel, k.steel, 9, 0.013, true)
}

const cabinets = [0x772925, 0x34606d, 0x414063]
const decals = [0xb47147, 0x87997f, 0xb6744e]
// Sets arrived in batches. The two conversions kept their original housings
// and got new game boards, control sheets and marquees.
const boards = [0,0,1,2,2, 1,1,0,0,2, 1,2,2,0,2, 0,2,1,1,0]

// Only 22 mm between the back and the edge of the cabinet base. The
// service plate is flush, and a short length of flex runs down to a floor
// gland, clear of the route from the token locker to the service corridor.
function servicePanel(g:Joinery,n:number) {
  const trim=n%5===0 ? 0x88775e : 0x615e54
  g.place(0,0,-.4925,PI,()=>{
    g.box(0,1.287,.003,.717,.858,.012,belt,k.rubber,61)
    g.box(0,1.287,.01,.689,.829,.009,trim,k.laminate,61)
    for(const x of [-.171,.171]){
      for(let j=0;j<8;j++){
        const y=1.447+.024*j
        g.front(x,y,.0155,.252,.014,0x191819,k.rubber)
        g.front(x,y+.008,.0164,.257,.003,0xaba28b,k.enamel)
      }
      for(const y of [.898,1.672])g.front(1.84*x,y,.016,.013,.013,steel,k.steel)
    }
    g.box(0,.949,.015,.091,.043,.009,grey,k.steel)
    g.rod([0,.949,.018],[0,.949,.022],.015,brass,k.brass,8,.014,true)
    g.front(0,.949,.0229,.004,.017,black,k.rubber)
    g.sign('rear:'+n%4,-.169,1.112,.016,.208,.132,192,120,k.print)
    g.box(0,.482,.002,.681,.543,.009,0x413934,k.laminate,61)
    g.front(0,.481,.008,.655,.517,0x6a604d,k.laminate)
    for(const s of sides)for(const t of sides)
      g.front(s*.308,.481+t*.241,.009,.012,.012,steel,k.steel)
    const x=.158+n%3*.026
    g.box(x,.321,.011,.117,.079,.008,grey,k.enamel)
    g.front(x,.322,.016,.075,.041,black,k.rubber)
    g.box(x,.285,.016,.034,.053,.011,belt,k.rubber)
    const cord:V[]=[[x,.288,.015],[x+.015,.218,.015],[x+.008,.157,.015],[x-.035,.079,.014],[x-.061,.012,.014]]
    for(let j=1;j<cord.length;j++)g.rod(cord[j-1],cord[j],.006,0x242323,k.rubber,6)
    g.box(x-.061,.009,-.006,.094,.018,.051,grey,k.steel)
    g.box(0,1.878,.02,.717,.166,.007,0x625e54,k.steel,61)
    for(let j=-10;j<=10;j++)g.front(j*.031,1.878,.0245,.016,.102,0x282527,k.rubber)
  })
}
function game(g: Joinery, n: number) {
  const id = boards[n],
    live = n % 4 === 1 || n === 10 || n === 14,
    converted = n === 6 || n === 16,
    tint = converted ? 0x423834 : cabinets[id]
  g.box(0, 0.041, 0, 0.741, 0.082, 0.876, belt, k.rubber, 15)
  g.box(0, 0.471, -0.018, 0.782, 0.788, 0.949, tint, k.wood)
  g.box(0, 0.131, 0.465, 0.771, 0.045, 0.033, grey, k.steel)
  g.box(0, 0.909, 0.104, 0.82, 0.109, 0.854, 0x312f34, k.enamel)
  g.box(0, 0.89, 0.537, 0.823, 0.026, 0.032, belt, k.rubber)
  g.box(0, 1.297, -0.222, 0.781, 0.924, 0.539, 0x25232a, k.wood)
  g.box(0, 1.363, 0.05, 0.73, 0.629, 0.073, black, k.rubber)
  for (const s of sides) {
    g.box(s * 0.39, 1.355, -0.092, 0.047, 0.824, 0.813, tint, k.wood)
    g.box(s * 0.391, 1.357, 0.319, 0.043, 0.812, 0.019, decals[id], k.laminate)
    g.box(s * 0.392, 0.481, 0.459, 0.026, 0.763, 0.014, belt, k.rubber)
    g.place(s * 0.414, 1.347, -0.11, (s * PI) / 2, () => art(g, 'cab' + id, 0, 0, 0.002, 0.652, 0.691, 176, 184))
  }
  g.place(0, 1.36, 0.167, 0, () => CRT(g, 0.632, live ? 'game' + id : '', 0.62, 0.214))
  // Moulded cheek above and below the tube, flush to the bevel.
  for (const side of sides) {
    const a = side < 0 ? -0.368 : 0.348,
      b = side < 0 ? -0.348 : 0.368
    g.panel([a, 1.09, 0.24672], [b, 1.09, 0.24672], [b, 1.63, 0.14528], [a, 1.63, 0.14528], belt, k.rubber)
  }
  g.panel([-0.37, 0.958, 0.325], [0.37, 0.958, 0.325], [0.37, 1.09, 0.247], [-0.37, 1.09, 0.247], black, k.enamel)
  g.panel([-0.37, 1.63, 0.145], [0.37, 1.63, 0.145], [0.37, 1.751, 0.351], [-0.37, 1.751, 0.351], belt, k.rubber)
  g.box(0, 1.886, -0.021, 0.837, 0.285, 0.981, converted ? 0x676054 : tint, k.enamel)
  servicePanel(g,n)
  art(g, 'arcade' + id, 0, 1.884, 0.472, 0.78, 0.206, 344, 92, live ? 0.72 : 0)
  for (const y of [1.763, 2.001]) g.box(0, y, 0.473, 0.841, 0.029, 0.039, belt, k.rubber)
  g.box(0, 1.684, 0.386, 0.756, 0.14, 0.021, grey, k.steel)
  for (let j = 0; j < 6; j++)
    for (const s of sides) g.front(0.214 * s, 1.637 + j * 0.019, 0.399, 0.246, 0.009, black, k.rubber)
  if (live) g.lamp(0, 1.612, 0.483, [0xffbb75, 0x87ebda, 0xaa9def][id], 0.136, 0.114, 0)
  coinDoor(g)
  label(g, 'deck' + id, 0, 0.966, 0.396, 0.718, 0.231, 224, 72)
  for (const s of sides) {
    const x = s * 0.177 - 0.084
    g.rod([x, 0.966, 0.402], [x, 0.979, 0.402], 0.044, black, k.rubber, 11, 0.036, true)
    g.rod([x, 0.979, 0.402], [x, 1.055, 0.402], 0.009, steel, k.steel)
    g.lathe(
      x,
      0.402,
      [
        [1.022, 0.009],
        [1.031, 0.024],
        [1.053, 0.032],
        [1.074, 0.024],
        [1.082, 0.001],
      ],
      converted || (s === 1 && (n === 1 || n === 10)) ? black : garnet,
      k.enamel,
      9
    )
    for (let j = 0; j < 3; j++) {
      const a = x + 0.084 + j * 0.069
      g.rod([a, 0.965, 0.4], [a, 0.977, 0.4], 0.029, black, k.rubber, 9, 0.028, true)
      g.rod([a, 0.978, 0.4], [a, 0.988, 0.4], 0.024, [garnet, brass, sea][j], k.enamel, 10, 0.019, true)
    }
  }
}

export function arcade(f: Fit, row: number) {
  const { g } = f,
    s = row < 2 ? -1 : 1,
    start = row % 2 ? 1.86 : -5.84
  if (row===0) scoreWall(f)
  for (let j = 0; j < 5; j++) {
    const x = start + j * 0.976,
      z = s * 1.922
    f.solid('cabinet', x, z + 0.021 * s, 0.84, 1.071, 2.027)
    g.place(x, 0, z, s > 0 ? 0 : PI, () => g.detail(4, () => game(g, row * 5 + j)))
  }
  if (row === 3)
    g.place(7.198, 0, 0.37, -PI / 2, () => {
      counter(f, 0, 0, 3.11, 1.28, 1, 0x674634, bronze, buff)
      register(f, 0.525, 1, 0, PI)
      g.rod([.806,1,.054],[.806,1.007,.054],.021,grey,k.steel,10,.021,true)
      cable(g,[[.211+.525,1.119,.1],[.767,1.113,.099],[.791,1.088,.106],
        [.807,1.049,.097],[.806,1.006,.054]],.004,black,k.rubber,5)
      art(g, 'change', 0, 0.587, 0.619, 1.429, 0.382, 344, 92)
      for (let i = 0; i < 3; i++) {
        const x = -0.473 - i * 0.28
        g.box(x, 1.039, 0.266, 0.253, 0.078, 0.38, grey, k.enamel, 31)
        g.flat(x - 0.111, x + 0.111, 0.091, 0.441, 1.081, black, k.rubber)
        for (let j = 0; j < 4; j++) g.box(x, 1.091, 0.144 + 0.073 * j, 0.175, 0.022, 0.035, brass, k.brass, 31)
      }
    })
}

function television(g: Joinery, id: number) {
  const live = id === 1 || id === 5 || id === 9
  const shade = [0x796756, 0x734f39, 0x4c4840, walnut, 0x52443a][id % 5]
  g.box(0, 0.031, 0, 1.242, 0.062, 0.91, black, k.rubber, 15)
  g.box(0, 0.55, 0, 1.312, 1.007, 0.97, shade, k.wood)
  // Vented service panel behind the tube and a routed handhold in each side.
  for (const s of sides)
    g.place(s * 0.656, 0.55, 0, (s * PI) / 2, () => {
      const trim = id % 3 === 1 ? bronze : grey
      g.front(0, 0.472, 0.001, 0.968, 0.006, trim, k.steel)
      g.front(0, -0.45, 0.001, 0.968, 0.009, trim, k.steel)
      g.front(0.347 * s, 0, 0.001, 0.005, 0.92, belt, k.rubber)
      for (let j = 0; j < 11; j++) {
        const x = s * (0.365 + 0.009 * j)
        g.front(x, 0.229, 0.001, 0.005, 0.322, belt, k.rubber)
        g.front(x, -0.291, 0.001, 0.005, 0.124, belt, k.rubber)
      }
      g.box(0, 0.286, 0.003, 0.274, 0.083, 0.012, trim, k.enamel, 61)
      g.front(0, 0.286, 0.01, 0.238, 0.049, black, k.rubber)
      g.box(0, 0.31, 0.011, 0.245, 0.009, 0.009, belt, k.rubber, 61)
      for (const q of sides)
        for (const p of sides) g.front(0.451 * q, p * 0.411, 0.001, 0.009, 0.009, steel, k.steel)
    })
  g.box(0, 0.567, 0.487, 1.261, 0.916, 0.043, black, k.rubber)
  g.box(-0.085, 0.567, 0.507, 1.065, 0.851, 0.034, grey, k.enamel)
  g.place(-0.083, 0.567, 0.529, 0, () => CRT(g, 0.977, live ? 'raster' + (id % 3) : '', 0.36))
  g.box(0.534, 0.537, 0.519, 0.162, 0.776, 0.031, shade, k.wood)
  for (const y of [0.671, 0.84]) {
    g.rod([0.535, y, 0.534], [0.535, y, 0.565], 0.062, belt, k.rubber, 18, 0.064, true)
    g.rod([0.535, y, 0.56], [0.535, y, 0.593], 0.052, steel, k.steel, 16, 0.042, true)
    g.front(0.544, y + 0.026, 0.595, 0.007, 0.03, belt, k.enamel)
  }
  for (let j = 0; j < 14; j++) g.front(0.534, 0.201 + j * 0.024, 0.536, 0.122, 0.013, black, k.rubber)
  g.front(0.528, 0.57, 0.538, 0.032, 0.014, live ? 0xce3a29 : 0x431815, live ? k.bulb : k.rubber)
  art(g, 'receiver', -0.084, 0.107, 0.512, 0.309, 0.047, 172, 32)
  // Rear inspection door, pressed-in vent banks and coaxial terminal.
  g.place(0, 0, 0, PI, () => {
    g.box(0, 0.548, 0.486, 1.146, 0.874, 0.035, grey, k.rubber)
    g.box(0, 0.573, 0.515, 0.561, 0.473, 0.047, belt, k.rubber)
    for (const s of sides)
      for (let i = 0; i < 21; i++) g.front(s * 0.421, 0.319 + i * 0.025, 0.506, 0.175, 0.008, black, k.enamel)
    art(g, 'caution', 0, 0.424, 0.54, 0.35, 0.154, 128, 64)
    g.rod([-0.27, 0.241, 0.5], [-0.27, 0.241, 0.521], 0.022, brass, k.brass, 8, 0.016, true)
    // The plinth has 124 mm of clear top behind the service panel. Take
    // both cables down through the grommet, never across the circulation.
    g.box(.277,.204,.508,.098,.065,.013,black,k.rubber,61)
    g.front(.277,.204,.515,.066,.035,grey,k.enamel)
    if (live) {
      g.rod([.126,.001,.593],[.126,.009,.593],.04,belt,k.rubber,12,.04,true)
      g.rod([-.27,.241,.519],[-.27,.241,.549],.013,steel,k.stainless,8,.012,true)
      g.rod([.277,.204,.512],[.277,.204,.551],.014,belt,k.rubber,8,.01,true)
      cable(g,[[-.27,.241,.546],[-.27,.241,.559],[-.253,.215,.577],[-.204,.157,.591],
        [-.097,.105,.604],[.026,.083,.607],[.085,.062,.604],[.11,.031,.602],
        [.112,.007,.601]],.005,0xc0b8ab,k.rubber,6)
      cable(g,[[.277,.204,.549],[.277,.2,.561],[.26,.18,.575],[.243,.139,.583],
        [.209,.114,.585],[.158,.096,.585],[.137,.065,.584],[.136,.007,.584]],
        .006,black,k.rubber,6)
    } else {
      for (const s of sides) g.front(.277+s*.016,.204,.517,.006,.018,black,k.rubber)
    }
  })
  if (live) g.lamp(-0.079, 0.557, 0.621, 0x9dcdd8, 0.092, 0.169, 0)
}

export function electrical(f: Fit, side: number) {
  const { g } = f
  if(side<0)listeningWall(f)
  let id = side < 0 ? 0 : 6
  for (const z of [-1.71, 1.71]) {
    const x = side * 3.62
    counter(f, x, z, 4.442, 1.324, 0.47, 0x65584d, steel, 0x968b75)
    for (let j = -1; j <= 1; j++) {
      const a = x + j * 1.459
      f.solid('console', a, z + 0.022, 1.312, 1.107, 1.524, 0.47)
      g.place(a, 0.47, z, 0, () => television(g, id++))
      art(g, 'tvprice' + (id % 3), a, 0.295, z + 0.64, 0.572, 0.141, 216, 54)
    }
  }
  for (let i = 0; i < 4; i++) {
    const z = -2.02 + i * 1.22,
      x = side * 8.342
    const tint = [0xb9b9a8, 0xd4c8a8, 0x90a193, 0xb9aea0][(i + (side > 0 ? 1 : 0)) % 4]
    g.place(x, 0, z, (-side * PI) / 2, () => {
      f.solid('cooler', 0, 0.033, 1.086, 1.104, 1.945)
      g.box(0, 0.066, 0, 1.033, 0.132, 0.984, belt, k.rubber, 15)
      g.box(0, 1.027, 0, 1.085, 1.806, 1.022, tint, k.enamel)
      g.box(0, 1.022, 0.518, 1.065, 1.792, 0.021, grey, k.rubber)
      for (const [y, h] of [
        [0.742, 1.214],
        [1.647, 0.552],
      ]) {
        g.box(0, y, 0.543, 1.066, h, 0.051, tint, k.enamel)
        g.box(-0.42, y + 0.09, 0.58, 0.048, h * 0.72, 0.051, steel, k.steel)
        g.box(-0.42, y + 0.09, 0.606, 0.034, h * 0.71, 0.026, belt, k.rubber)
        g.box(0.486, y + h / 2, 0.524, 0.073, 0.021, 0.063, grey, k.steel)
      }
      g.box(0, 1.358, 0.552, 1.074, 0.017, 0.036, steel, k.steel)
      art(g, 'cooler', 0.219, 1.803, 0.571, 0.321, 0.072, 144, 32)
      if (i % 2) art(g, 'energy', 0.191, 1.125, 0.572, 0.193, 0.243, 88, 112)
      for (let n = 0; n < 11; n++) g.front(-0.403 + n * 0.08, 0.071, 0.495, 0.056, 0.061, black, k.enamel)
    })
  }
}
