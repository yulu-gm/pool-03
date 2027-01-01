import { Joinery, PI, TAU, k, cos, sin, random, type V } from '../../../galleria/kit.ts'
import { rivet } from '../concourse/hardware.ts'
import { mains, outlet } from './outlets.ts'
import {
  art,
  label,
  line,
  bay,
  counter,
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
  type Fit,
} from './millwork.ts'

const covers = [0xbb985e, 0x819da0, 0xe0cdaf, 0xa45638, 0x4c4a51, 0xa89a74, 0x627d73, 0xd4b3a4]

function cans(g: Joinery) {
  g.box(0, 0.009, 0, 0.241, 0.018, 0.233, black, k.rubber, 15)
  g.box(0, 0.022, 0, 0.238, 0.008, 0.23, 0x514e4a, k.enamel, 31)
  g.rod([0, 0.026, -0.059], [0, 0.049, -0.059], 0.033, grey, k.steel, 12, 0.019, true)
  g.rod([0, 0.046, -0.059], [0, 0.412, -0.059], 0.012, steel, k.steel, 9)
  g.rod([0, 0.396, -0.059], [0, 0.415, -0.059], 0.018, bronze, k.brass, 10, 0.022, true)
  // Keep the wood below the headband. The curved foam saddle follows the
  // same angular divisions as the lining so their contact stays continuous.
  g.box(0, 0.424, 0.006, 0.091, 0.022, 0.169, 0x6e4f37, k.wood)
  for (const x of [-0.024, 0.024]) {
    g.rod([x, 0.434, -0.054], [x, 0.436, -0.054], 0.004, steel, k.steel, 7, 0.004, true)
    g.flat(x - 0.003, x + 0.003, -0.0546, -0.0534, 0.4363, belt)
  }
  const band: V[] = []
  for (let i = 0; i <= 20; i++) {
    const a = ((i - 10) * PI) / 20
    band.push([0.128 * sin(a), 0.327 + 0.127 * cos(a), 0.05])
  }
  for (const e of sides)
    line(
      g,
      band.map(([x, y, z]) => [x, y, z + e * 0.022]),
      0.004,
      steel,
      k.steel,
      5
    )
  for (let i = 1; i < band.length; i++) {
    const [x, y, z] = band[i - 1],
      [u, v] = band[i]
    if (i >= 9 && i <= 12) {
      g.panel(
        [x, y - 0.006, 0.086],
        [u, v - 0.006, 0.086],
        [u, v - 0.006, 0.014],
        [x, y - 0.006, 0.014],
        grey,
        k.rubber
      )
      for (const s of sides) {
        const a = s > 0 ? x : u,
          b = s > 0 ? u : x,
          ya = s > 0 ? y : v,
          yb = s > 0 ? v : y,
          lip = 0.05 + 0.036 * s
        g.panel([a, 0.435, lip], [b, 0.435, lip], [b, yb - 0.006, lip], [a, ya - 0.006, lip], belt, k.rubber)
      }
    }
    for (const s of sides) {
      const q = z + 0.027 * s
      const edge: V[] = [
        [x, y - 0.006, q],
        [u, v - 0.006, q],
        [u, v, q],
        [x, y, q],
      ]
      if (s < 0) edge.reverse()
      g.panel(edge[0], edge[1], edge[2], edge[3], i % 7 ? 0x463a30 : 0x705749, k.rubber)
    }
    g.panel([x, y, z + 0.027], [u, v, z + 0.027], [u, v, z - 0.027], [x, y, z - 0.027], belt, k.rubber)
    g.panel(
      [x, y - 0.006, z - 0.027],
      [u, v - 0.006, z - 0.027],
      [u, v - 0.006, z + 0.027],
      [x, y - 0.006, z + 0.027],
      black,
      k.rubber
    )
  }
  for (const s of sides) {
    const [end, top] = band[10 + s * 2]
    const thickness = top - 0.006 - 0.435
    g.wall(end, 0.435 + thickness / 2, 0.05, 0.072, thickness, (s * PI) / 2, belt, k.rubber)
    g.box(0.128 * s, 0.311, 0.05, 0.024, 0.07, 0.049, black, k.enamel)
    g.box(0.128 * s, 0.318, 0.075, 0.018, 0.048, 0.003, 0x625951, k.steel)
    for (const y of [0.301, 0.334]) {
      g.rod([0.128 * s, y, 0.076], [0.128 * s, y, 0.078], 0.004, steel, k.steel, 7, 0.004, true)
      g.front(0.128 * s, y, 0.0785, 0.005, 0.0015, black)
    }
    g.rod([0.125 * s, 0.305, 0.05], [0.129 * s, 0.243, 0.05], 0.007, steel, k.steel, 6)
    // Circumaural pads with a rolled lip over the fabric driver grille.
    const ear = (i: number, x: number, r: number): V => [
      s * x,
      0.223 + r * cos((i * TAU) / 16),
      0.05 + r * sin((i * TAU) / 16),
    ]
    const profile = [
      [0.094, 0.032],
      [0.077, 0.038],
      [0.075, 0.05],
      [0.082, 0.061],
      [0.105, 0.065],
    ]
    for (let j = 1; j < profile.length; j++)
      for (let i = 0; i < 16; i++) {
        const [x, r] = profile[j - 1],
          [u, t] = profile[j],
          q = i - s
        g.panel(
          ear(i, x, r),
          ear(i, u, t),
          ear(q, u, t),
          ear(q, x, r),
          j === 2 && i % 7 === 0 ? 0x493d35 : 0x2e2926,
          k.rubber
        )
      }
    g.rod([0.094 * s, 0.223, 0.05], [0.106 * s, 0.223, 0.05], 0.033, 0x171819, k.cloth, 16, 0.034, true)
    g.rod([0.105 * s, 0.223, 0.05], [0.142 * s, 0.223, 0.05], 0.064, belt, k.enamel, 14, 0.037, true, true)
    g.rod([0.142 * s, 0.223, 0.05], [0.146 * s, 0.223, 0.05], 0.033, steel, k.steel, 12, 0.03, true)
    g.rod([0.146 * s, 0.223, 0.05], [0.149 * s, 0.223, 0.05], 0.026, black, k.rubber, 12, 0.024, true)
    g.place(0.149 * s, 0.223, 0.05, (s * PI) / 2, () => art(g, 'ear', 0, 0, 0.0009, 0.032, 0.019, 60, 36))
  }
  // Flexible lead descends to a coiled section, then a knurled plug on the turntable.
  g.rod([0.118, 0.174, 0.054], [0.126, 0.149, 0.069], 0.008, belt, k.rubber, 8, 0.004, true)
  const cable: V[] = [[0.126, 0.149, 0.069]]
  function bend(b: V, c: V, d: V) {
    const a = cable[cable.length - 1]
    for (let j = 1; j <= 9; j++) {
      const t = j / 9,
        q = 1 - t
      const axis = (i: number) =>
        q * q * q * a[i] + 3 * q * q * t * b[i] + 3 * q * t * t * c[i] + t * t * t * d[i]
      cable.push([axis(0), axis(1), axis(2)])
    }
  }
  bend([0.145, 0.085, 0.104], [0.17, 0.003, 0.137], [0.13, 0.003, 0.188])
  bend([0.11, 0.003, 0.214], [0.063, 0.003, 0.214], [0.058, 0.003, 0.242])
  for (let j = 1; j <= 130; j++) {
    const a = (j * TAU) / 10
    cable.push([0.058 - j * 0.0021, 0.016 - 0.013 * cos(a), 0.242 + 0.013 * sin(a)])
  }
  bend([-0.22, 0.003, 0.272], [-0.242, 0.003, 0.307], [-0.266, 0.021, 0.318])
  bend([-0.288, 0.038, 0.328], [-0.294, 0.095, 0.341], [-0.294, 0.095, 0.298])
  line(g, cable, 0.0026, black, k.rubber, 5)
  g.rod([-0.294, 0.095, 0.247], [-0.294, 0.095, 0.278], 0.008, brass, k.brass, 9, 0.009, true)
  g.rod([-0.294, 0.095, 0.277], [-0.294, 0.095, 0.299], 0.008, black, k.rubber, 9, 0.0035, true)
}

export const booth = { x: -4.326, y: 0.911, z: 0.08, yaw: PI / 2, deckX: -0.15 }
export const spindle = { x: -0.068, z: 0.009 }

// Moving parts use the same axis as the baked mounting and bearing.
export function platter(g: Joinery) {
  // Cut tracks share edges with the lead-in and silent bands. Separate
  // very thin overlays sparkle when the camera is level with the platter.
  g.lathe(0, 0, [[0.161, 0.153], [0.164, 0.153]], 0x171716, k.vinyl, 64)
  let edge = 0.153
  for (const [inner, tone] of [
    [0.148, 0x30312e], [0.123, 0x1b1c1b], [0.12, 0x30302d], [0.103, 0x1e1e1b],
    [0.1, 0x31322e], [0.082, 0x1c1c1b], [0.079, 0x30312e], [0.059, 0x1f201d], [0.051, 0x282a26],
  ]) {
    g.lathe(0, 0, [[0.164, edge], [0.164, inner]], tone, k.vinyl, 64)
    edge = inner
  }
  g.rod([0, 0.163, 0], [0, 0.165, 0], 0.052, 0xddc592, k.cloth, 36, 0.052, true)
  label(g, 'groove', 0, 0.1657, 0, 0.072, 0.072, 128, 128)
  // At 33 1/3 rpm, 108 rim marks pass the strobe each 1.8 seconds.
  for (let i = 0; i < 108; i++)
    g.wall(0.1736 * sin(TAU * i / 108), 0.149, 0.1736 * cos(TAU * i / 108),
      0.004, 0.004, TAU * i / 108, chalk, k.enamel)
}

function deck(g: Joinery) {
  for (const s of sides)
    for (const t of sides)
      g.rod([s * 0.242, 0, t * 0.184], [s * 0.242, 0.036, t * 0.184], 0.032, black, k.rubber, 9, 0.034)
  g.box(0, 0.067, 0, 0.609, 0.077, 0.482, walnut, k.wood)
  g.box(0, 0.109, 0, 0.616, 0.014, 0.49, bronze, k.brass)
  g.box(0, 0.125, 0, 0.608, 0.019, 0.484, 0x777269, k.enamel)
  g.box(0, 0.138, 0, 0.593, 0.009, 0.47, 0x9f9b8c, k.enamel, 31)
  g.box(0.124, 0.077, 0.242, 0.334, 0.064, 0.012, grey, k.steel)
  art(g, 'turntable', -0.136, 0.069, 0.242, 0.214, 0.049, 236, 56)
  for (let j = 0; j < 3; j++) {
    const x = 0.014 + j * 0.118
    g.rod([x, 0.076, 0.245], [x, 0.076, 0.268], 0.024, black, k.rubber, 12, 0.024, true)
    g.rod([x, 0.076, 0.266], [x, 0.076, 0.276], 0.021, steel, k.steel, 14, 0.019, true)
    g.front(x + 0.006, 0.086, 0.277, 0.003, 0.012, black, k.enamel)
  }
  g.front(-0.27, 0.069, 0.243, 0.014, 0.014, 0xdf3216, k.bulb, 0.67)
  // Turned aluminium rim and black mat retain their static shadow.
  const { x, z } = spindle
  g.lathe(
    x,
    z,
    [
      [0.133, 0.168],
      [0.144, 0.173],
      [0.154, 0.173],
      [0.158, 0.166],
      [0.158, 0.005],
    ],
    steel,
    k.steel,
    42
  )
  g.rod([x, 0.157, z], [x, 0.161, z], 0.161, black, k.rubber, 48, 0.159, true)
  g.card('shops:groove', 128, 128)
  g.rod([x, 0.161, z], [x, 0.177, z], 0.0035, steel, k.steel, 8, 0.0035, true)
  g.rod([0.159, 0.136, -0.152], [0.159, 0.191, -0.152], 0.039, belt, k.enamel, 16, 0.036, true)
  g.rod([0.159, 0.174, -0.152], [0.159, 0.217, -0.152], 0.021, steel, k.steel, 12, 0.023, true)
  g.rod([0.159, 0.205, -0.152], [0.174, 0.209, -0.208], 0.023, grey, k.steel, 14, 0.027, true)
  line(
    g,
    [
      [0.159, 0.205, -0.152],
      [0.143, 0.205, -0.031],
      [0.116, 0.207, 0.052],
      [0.053, 0.204, 0.079],
    ],
    0.0058,
    steel,
    k.steel,
    9
  )
  // Locking collar, finger lift and the separate stylus insert below the shell.
  g.rod([0.082, 0.205, 0.066], [0.068, 0.204, 0.073], 0.0085, belt, k.enamel, 8, 0.008, true)
  g.place(0.047, 0.199, 0.084, 0.394, () => {
    g.box(0, 0.005, 0, 0.05, 0.009, 0.027, belt, k.enamel)
    g.box(-0.006, -0.005, 0, 0.034, 0.011, 0.023, 0x9a311c, k.enamel)
    g.box(-0.012, -0.013, 0, 0.018, 0.006, 0.018, buff, k.enamel)
    g.rod([-0.011, -0.016, 0], [-0.017, -0.035, 0], 0.0016, brass, k.steel, 6)
    g.box(0.007, 0.01, 0.02, 0.005, 0.003, 0.026, steel, k.steel)
    for (const s of sides) g.flat(-0.008, -0.004, 0.006 * s - 0.002, 0.006 * s + 0.002, 0.0099, steel, k.steel)
  })
  g.rod([0.164, 0.142, -0.032], [0.164, 0.19, -0.032], 0.006, grey, k.steel, 8)
  g.box(0.164, 0.191, -0.032, 0.019, 0.006, 0.019, belt, k.rubber)
  for (const s of sides) g.box(0.164 + s * 0.009, 0.199, -0.032, 0.003, 0.019, 0.011, belt, k.rubber)
  for (let j = 0; j < 4; j++)
    g.box(-0.276, 0.144, 0.105 + j * 0.033, 0.033, 0.012, 0.024, j ? belt : garnet, k.enamel)
  g.box(0.231, 0.145, 0.015, 0.023, 0.009, 0.262, grey, k.steel)
  g.flat(0.228, 0.234, -0.114, 0.14, 0.15, black, k.rubber)
  g.box(0.231, 0.157, 0.059, 0.054, 0.02, 0.021, black, k.enamel)
  g.flat(0.206, 0.256, 0.058, 0.06, 0.1676, chalk, k.enamel)
  for (let j = 0; j < 4; j++) {
    const z = 0.105 + j * 0.033
    g.flat(-0.285, -0.267, z - 0.001, z + 0.001, 0.1506, chalk, k.enamel)
    g.flat(-0.29, -0.286, z + 0.007, z + 0.009, 0.1506, 0x84786a, k.enamel)
  }
  // Scuffing stays local to the slider and the two screws holding the plate.
  const wear = random(225)
  for (let j = 0; j < 16; j++) {
    const x = 0.237 + 0.006 * wear(),
      z = 0.064 - 0.036 * wear()
    g.flat(x, x + 0.0005, z, z + 0.032 * wear(), 0.1502, 0xb6ab96, k.steel)
  }
  for (const x of [-0.279, 0.272]) {
    g.rod([x, 0.142, -0.206], [x, 0.144, -0.206], 0.006, steel, k.steel, 8, 0.005, true)
    g.flat(x - 0.003, x + 0.003, -0.2067, -0.2053, 0.1444, black)
  }
  for (let j = 0; j <= 16; j++)
    g.flat(0.248, j % 4 ? 0.259 : 0.268, j * 0.016 - 0.114, j * 0.016 - 0.112, 0.144, belt, k.enamel)
}

export function listening(f: Fit) {
  const { g } = f
  const {x, y, z, yaw, deckX} = booth
  counter(f, x, z, 0.713, 1.522, y, walnut, brass, 0xab9474)
  g.place(x, y, z, yaw, () => {
    f.solid('turntable', deckX, 0, 0.616, 0.506, 0.22)
    f.solid('phones', 0.42, 0, 0.315, 0.326, 0.46)
    f.solid('lightbox', 0, -0.303, 1.266, 0.065, 0.873, 0.591)
    g.place(deckX, 0, 0, 0, () => deck(g))
    g.place(0.42, 0, 0, 0, () => cans(g))
    // The back plate is carried by two uprights bolted to the rear of the cabinet.
    for (const s of sides) g.box(0.54 * s, 0.425, -0.326, 0.028, 0.85, 0.031, bronze, k.steel)
    g.box(0, 0.733, -0.303, 1.266, 0.279, 0.065, belt, k.enamel)
    art(g, 'audition', 0, 0.732, -0.267, 1.208, 0.221, 496, 96, 0.62)
    g.flat(-0.526, 0.526, -0.298, -0.259, 0.594, 0xffe0b2, k.bulb, true, 1.63)
    g.lamp(0, 0.559, -0.239, 0xffdaa9, 0.132, 0.079)
    const wall = -.574
    const [lower,upper] = outlet(g,-.406,.347,wall,true)
    mains(g, [lower,[-.41,.211,-.535],[-.405,.126,-.515],[-.392,.074,-.482],
      [-.376,.053,-.431],[-.355,.056,-.374],[-.337,.076,-.301],[-.336,.076,-.258]])
    g.rod([-.336,.076,-.24],[-.336,.076,-.266],.012,black,k.rubber,8,.006,true)
    mains(g, [upper,[-.42,.287,-.512],[-.453,.251,-.509],[-.498,.253,-.485],[-.544,.294,-.425],
      [-.56,.329,-.355],[-.561,.355,-.324],[-.561,.559,-.324]])
    g.rod([-.561,.596,-.324],[-.561,.551,-.324],.01,belt,k.rubber,7,.006,true)
    for (const v of [.357,.516]) g.box(-.553,v,-.326,.033,.01,.036,grey,k.steel)
    for (const t of sides) {
      g.box(t*.54,.019,-.326,.089,.038,.049,bronze,k.steel)
      for (const p of sides) rivet(g,t*.54+p*.032,.018,-.301,.004)
    }
    // Listening card with a pocketed copy of the sleeve. Spare hanger
    // and two old screw holes above it follow the previous display rail.
    g.place(1.233,.753,wall,0,()=>{
      g.box(0,0,.018,.527,.729,.038,walnut,k.wood)
      g.box(0,0,.038,.492,.694,.009,0x353334,k.laminate)
      g.box(0,.026,.06,.321,.324,.028,belt,k.cloth)
      art(g,'sleeve17',0,.026,.076,.317,.32,152,152)
      art(g,'spinning',0,.266,.044,.428,.1,240,56)
      art(g,'selection',0,-.232,.044,.426,.114,272,72)
      g.box(0,-.142,.064,.392,.018,.062,bronze,k.brass)
      g.box(0,-.126,.095,.392,.036,.007,brass,k.brass)
      for (const t of sides) {
        rivet(g,t*.228,.321,.043,.004)
        g.front(t*.203,.493,.001,.015,.019,0x836e52,k.cement)
        g.front(t*.203,.493,.002,.007,.007,black,k.cement)
      }
      g.box(0,.46,.005,.471,.022,.011,0x8e816a,k.steel)
    })
  })
}

function bins(g: Joinery, seed: number) {
  const r = random(49 + seed * 73)
  for (const s of sides) {
    g.box(1.281 * s, 0.927, 0, 0.045, 0.24, 1.012, walnut, k.wood)
    g.box(1.281 * s, 1.048, 0, 0.044, 0.014, 1.016, brass, k.brass)
    g.box(0, 0.87, 0.473 * s, 2.536, 0.134, 0.047, walnut, k.wood)
    g.box(0, 0.934, 0.473 * s, 2.555, 0.012, 0.049, brass, k.brass)
  }
  for (let j = -2; j <= 2; j++) g.box(j * 0.408, 0.895, 0, 0.017, 0.176, 0.913, 0x775541, k.wood)
  for (let j = 0; j < 6; j++) {
    const x = (j - 2.5) * 0.408
    const n = (j + seed*2) % 9 === 3 ? 4 : 11 + Math.floor(r() * 19)
    const div = -.372 + .215 * r(), tab = x + [.089,0,-.081][(j+seed)%3]
    const index = (seed*6+j)%8
    const divTop = 1.148 + r()*.034
    const slope = .064 + .196 * r(), jacket = .0022 + .0029 * r()
    const fan = .059 + .134*r()
    const tone = [buff,0xbda87b,0xb09c76,0xc6b899][index%4]
    g.box(x,(.814+divTop)/2,div,.346,divTop-.814,.012,tone,k.laminate)
    g.box(tab,divTop+.021,div,.146,.049,.013,0xd3be8c,k.enamel)
    for (const side of sides) g.place(x,divTop,div,side === 1 ? 0 : PI,()=>{
      art(g,'index'+j,(tab-x)*side,.021,.008,.131,.038,108,32)
      if (side === -1) {
        art(g,'division'+index,.044,-.078,.0074,.203,.062,148,44)
        g.front(-.013,-.035,.007,.28,.007,[0x912f27,0x3f635a,0x94704c,0x383435][seed],k.laminate)
        if(index%3===2) g.front(-.065,-.113,.0074,.072,.01,0xab9461,k.cloth)
      }
    })
    let rear = div+.006, tilt = 0, height=.37
    for (let i = 0; i < n; i++) {
      const front = i === n - 1,
        u = x + (r() - 0.5) * 0.016
      // Jackets lean against each other at the upper edge. Offset the
      // footprint by the tilt difference at the shorter of the two covers.
      const h = 0.312 + r() * 0.01,
        a = slope + (fan*i)/(n-1) + (front&&index%3===1?.162:0),
        z = rear+jacket+(a-tilt)*Math.min(height,h)+.00025,
        col = covers[Math.floor(8 * r())]
      rear=z+jacket
      tilt=a
      height=h
      const p = (s: number, v: number, d: number): V => [u + 0.158 * s, 0.815 + v * h, z - v * h * a + d*jacket]
      g.panel(
        p(-1, 0, 1),
        p(1, 0, 1),
        p(1, 1, 1),
        p(-1, 1, 1),
        front ? 0xffffff : col,
        front ? k.print : k.cloth,
        undefined,
        front ? g.card('shops:sleeve' + (((seed * 6 + j) * 7) % 24), 152, 152) : undefined
      )
      g.panel(p(1, 0, -1), p(-1, 0, -1), p(-1, 1, -1), p(1, 1, -1), col, k.cloth)
      g.panel(p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1), col, k.cloth)
      for (const s of sides) g.panel(p(s, 0, s), p(s, 0, -s), p(s, 1, -s), p(s, 1, s), col, k.cloth)
    }
  }
}

export function records(f: Fit) {
  const { g } = f
  let idx = 0
  for (const x of [-2.686, 2.43]) {
    bay(
      f,
      x,
      -3.53,
      3.45,
      2.165,
      4,
      (tier, y) => {
        for (let i = 0; i < 8; i++) {
          const id = idx + i + tier * 8
          if (id % 7 === 5 || id === 9) continue
          g.place((i - 3.5) * 0.411, y, -0.036, 0.031 * sin(i + tier), () => {
            g.box(0, 0.16, 0, 0.326, 0.32, 0.029, covers[id % 8], k.cloth)
            art(g, 'sleeve' + ((id * 11 + 3) % 24), 0, 0.16, 0.0158, 0.318, 0.315, 152, 152)
            g.box(0, 0.037, 0.052, 0.25, 0.022, 0.017, brass, k.brass)
          })
        }
      },
      walnut
    )
    for (const z of [-1.302, 1.718]) {
      counter(f, x, z, 2.61, 1.01, 0.814, walnut, brass, 0x6d5039)
      f.solid('vinyl', x, z, 2.61, 1.01, 1.23, 0.814)
      g.place(x, 0, z, 0, () => bins(g, idx))
      art(g, 'vinyl' + idx, x, 0.503, z + 0.485, 1.28, 0.242, 256, 48)
      idx++
    }
  }
}
