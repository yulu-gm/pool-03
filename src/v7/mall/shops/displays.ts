import { Joinery, PI, TAU, k, cos, sin, random, type V } from '../../../galleria/kit.ts'
import { rivet } from '../concourse/hardware.ts'
import { mains, outlet } from './outlets.ts'
import { optician, wrapping } from './shopfitting.ts'
import {
  art,
  label,
  line,
  bay,
  counter,
  register,
  sides,
  showcase,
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

function spectacle(g: Joinery, model: number) {
  // Flatten a continuous acetate strip at the bridge. The oblique temple
  // tips stop at the velvet backing, independently of the two lens tints.
  const tint = [0x442e21, 0x1f2728, 0x975b31, 0x733331, 0x88735a, 0xa68a53][model % 6]
  const metal = model % 3 === 2,
    frame = metal ? k.brass : k.enamel
  const flat = (t: number) => Math.sign(t) * Math.pow(Math.abs(t), metal ? 1 : 0.74)
  for (const s of sides) {
    const a = (i: number): V => {
      const t = (i * TAU) / 12
      return [
        s * 0.036 + 0.031 * flat(cos(t)),
        0.027 + 0.021 * flat(sin(t)),
        0.002 * sin(t) - 0.003 * cos(t) ** 2,
      ]
    }
    for (let i = 0; i < 12; i++) {
      const p = a(i),
        q = a(i + 1)
      g.rod(p, q, metal ? 0.0014 : 0.0024, tint, frame, 5)
      g.panel([s * 0.036, 0.027, 0.001], p, q, q, model % 5 ? 0xc5d3cc : 0x5c4638, k.glass)
    }
    g.box(s * 0.066, 0.036, -0.004, 0.011, 0.008, 0.012, brass, k.brass)
    line(
      g,
      [
        [s * 0.067, 0.036, -0.006],
        [s * 0.068, 0.035, -0.089],
        [s * 0.063, 0.026, -0.119],
        [s * 0.059, 0.006, -0.146],
      ],
      0.0031,
      tint,
      frame,
      6
    )
  }
  line(
    g,
    [
      [-0.012, 0.041, 0],
      [0, 0.044, 0.001],
      [0.012, 0.041, 0],
    ],
    0.0025,
    tint,
    frame,
    5
  )
}

export function optical(f: Fit) {
  const { g } = f
  optician(f)
  counter(f, 1.86, -2.42, 2.64, 0.94, 1.046, 0x587175, steel, chalk)
  register(f, 2.438, 1.046, -2.42, PI)
  for (const s of sides) {
    showcase(f, s * 2.189, 1.01, 2.114, 0.768, 0.681, 0.39, () => {
      for (let i = 0; i < 6; i++) {
        const x = (i - 2.5) * 0.296
        const y = i % 3 === 0 ? 0.149 : 0.081
        g.box(x, y / 2, 0.083, 0.043, y, 0.054, grey, k.steel)
        g.box(x, y, 0.076, 0.213, 0.032, 0.219, buff, k.cloth)
        g.place(x, y + 0.016, 0.146, 0, () => spectacle(g, i + (s > 0 ? 2 : 0)))
        label(g, 'amount' + (i % 3), x, 0.005, 0.279, 0.096, 0.043, 72, 32)
        g.box(x, 0.036, -0.175, 0.186, 0.064, 0.082, i % 2 ? belt : sea, k.laminate)
        g.box(x, 0.069, -0.175, 0.177, 0.014, 0.078, i % 2 ? grey : 0x52746b, k.laminate, 31)
      }
    })
  }
  g.place(3.655, 0, -0.78, -PI / 2, () => {
    f.solid('lenses', 0, 0, 2.18, 0.45, 1.94, 0.684)
    for (const q of sides) g.box(0.914 * q, 1.259, -0.211, 0.034, 1.33, 0.059, steel, k.steel)
    for (let i = 0; i < 5; i++) {
      const y = 0.695 + i * 0.269
      g.box(0, y, 0, 2.18, 0.056, 0.45, 0xbba782, k.laminate)
      for (const q of sides)
        g.rod([0.914 * q, y - 0.104, -0.205], [0.914 * q, y - 0.026, 0.096], 0.011, steel, k.steel, 6)
      for (let j = 0; j < 12; j++) {
        const x = (j - 5.5) * 0.152
        if ((i + j * 2) % 11 === 0) continue
        const h = 0.106 + 0.032 * ((i + j) % 3)
        g.box(x, y + 0.029 + h / 2, 0.03, 0.111, h, 0.139, (i + j) % 2 ? buff : 0x8daead, k.cloth, 31)
        art(g, 'care', x, y + 0.029 + h / 2, 0.101, 0.093, h * 0.71, 72, 96)
      }
    }
  })
  g.place(-3.872, 1.761, 0.083, PI / 2, () => {
    g.box(0, 0, 0, 0.901, 1.346, 0.051, black, k.steel)
    art(g, 'vision', 0, 0, 0.027, 0.863, 1.296, 288, 432, 0.43)
    g.lamp(0, 0, 0.075, 0xdff1ff, 0.085, 0.13, 0)
    const wall = -.028
    for (const t of sides) {
      g.box(.369*t,0,wall+.002,.048,1.305,.005,steel,k.steel)
      for (const p of sides) rivet(g,t*.44,p*.655,.026,.0044)
    }
    // Side switch and line cord with a loose service loop above the dado.
    g.box(.469,-.516,.001,.044,.098,.046,grey,k.enamel)
    g.box(.47,-.516,.027,.023,.053,.013,black,k.rubber)
    g.front(.47,-.526,.035,.014,.015,0xb74c34,k.bulb,.58)
    g.rod([.468,-.565,0],[.468,-.603,0],.01,belt,k.rubber,8,.005,true)
    const [plug] = outlet(g,.803,-.53,wall)
    mains(g, [[.468,-.599,0],[.468,-.721,.004],[.489,-.808,.009],[.53,-.872,.015],
      [.591,-.904,.019],[.656,-.911,.021],[.711,-.895,.024],[.748,-.867,.022],
      [.784,-.811,.017],[.799,-.742,.01],plug])
    // Occluder paddles are returned to a steel rack after each test.
    g.box(1.246,-.133,wall+.012,.387,.062,.025,steel,k.steel)
    for (const t of sides) {
      rivet(g,1.246+t*.167,-.133,-.002,.004)
      const u=1.246+t*.088
      g.rod([u,-.132,-.009],[u,-.132,.047],.006,brass,k.brass,7,.008,true)
      g.rod([u,-.132,.046],[u,-.12,.046],.007,bronze,k.brass,7,.006,true)
      const col=t>0 ? black : buff
      g.box(u,-.231,.018,.028,.229,.009,col,k.laminate)
      g.rod([u,-.369,.012],[u,-.369,.025],.066,col,k.laminate,22,.064,true)
      if (t < 0) for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
        if (i*i+j*j<7) g.front(u+i*.015,-.369+j*.015,.0257,.004,.004,black,k.rubber)
      }
    }
  })
  // An optician's tabletop pupillometer, mounted over two sliding sight tubes.
  g.place(1.102, 1.046, -2.338, 0, () => {
    g.box(0, 0.041, 0, 0.382, 0.082, 0.336, grey, k.rubber, 31)
    g.rod([0, 0.076, 0], [0, 0.284, 0], 0.067, buff, k.enamel, 14, 0.046)
    g.box(0, 0.294, 0, 0.362, 0.196, 0.271, buff, k.enamel)
    for (const s of sides) {
      const x = s * 0.078
      g.rod([x, 0.303, 0.124], [x, 0.303, 0.172], 0.061, grey, k.enamel, 16, 0.056, true)
      g.rod([x, 0.303, 0.173], [x, 0.303, 0.189], 0.048, belt, k.rubber, 14, 0.051, true)
      g.rod([x, 0.303, 0.188], [x, 0.303, 0.19], 0.035, 0x425b57, k.mirror, 16, 0.031, true)
      g.rod([s * 0.17, 0.281, -0.023], [s * 0.223, 0.281, -0.023], 0.036, black, k.rubber, 12, 0.034, true)
    }
  })
}

function present(g: Joinery, x: number, y: number, z: number, size: number, tall: number, seed: number) {
  const wrap = [0x747547, 0x9b4c35, 0xb69956, 0xb98374, 0x497575, 0xd9c398][seed % 6]
  const ribbon = [0xd3be8a, 0x842728, 0x617a5a][seed % 3],
    wi = size * 0.134,
    d = size * 1.055
  g.place(x, y, z, 0, () => {
    g.box(0, tall / 2, 0, size, tall, d, wrap, k.cloth, 31)
    g.box(0, tall - size * 0.049, 0, size + 0.012, size * 0.104, d + 0.012, wrap, k.laminate)
    for (const s of sides) {
      g.box(0, tall * 0.503, s * (d / 2 + 0.006), wi, tall + 0.003, 0.006, ribbon, k.cloth, 15)
      g.box(s * (size / 2 + 0.006), tall * 0.503, 0, 0.006, tall + 0.003, wi, ribbon, k.cloth, 15)
      const p = (j: number, q: number): V => {
        const t = (j * TAU) / 10
        return [
          s * size * (0.013 + 0.13 * (1 - cos(t))),
          tall + 0.011 + size * (0.087 + 0.079 * sin(t) - 0.039 * cos(t)),
          q * wi * 0.34,
        ]
      }
      for (let j = 0; j < 10; j++) {
        const a = p(j, -1),
          b = p(j, 1),
          c = p(j + 1, 1),
          e = p(j + 1, -1)
        g.panel(a, b, c, e, ribbon, k.cloth)
        g.panel(e, c, b, a, ribbon, k.cloth)
      }
    }
    g.flat(-size * 0.51, size * 0.51, -wi / 2, wi / 2, tall + 0.005, ribbon, k.cloth)
    g.flat(-wi / 2, wi / 2, -d * 0.51, d * 0.51, tall + 0.007, ribbon, k.cloth)
    g.box(0, tall + 0.031, 0, wi * 0.72, 0.052, wi * 0.72, ribbon, k.cloth, 31)
    art(g, 'gift', size * 0.225, tall * 0.624, d / 2 + 0.001, 0.32 * size, 0.193 * size, 128, 76)
  })
}

export function gifts(f: Fit) {
  const { g } = f
  wrapping(f)
  for (const s of sides) {
    const x = s * 2.307
    counter(f, x, 0.53, 2.216, 1.264, 0.768, walnut, brass, chalk)
    for (let i = -1; i <= 1; i++) {
      const id = i + 1 + (s > 0 ? 3 : 0)
      const u = x + i * 0.618,
        v = 0.53 + [0.129, -0.17, 0.071, 0.105, -0.104, 0.158][id]
      const h = [0.42, 0.684, 0.266, 0.342, 0.773, 0.444][id],
        size = [0.455, 0.519, 0.386, 0.387, 0.513, 0.441][id]
      g.place(u, 0.768, v, [0.15, -0.053, -0.227, -0.145, 0.041, 0.158][id], () => {
        present(g, 0, 0, 0, size, h, id)
        label(g, 'amount' + (id % 3), 0, 0.001, size * 0.53 + 0.067, 0.101, 0.046, 72, 32)
      })
      f.solid('gift', u, v, size + 0.066, size * 1.055 + 0.066, 0.79 + h + size * 0.17, 0.768)
    }
  }
  bay(
    f,
    -2.227,
    -3.503,
    3.45,
    2.03,
    4,
    (tier, y) => {
      for (let j = 0; j < 8; j++) {
        const x = (j - 3.5) * 0.397
        if ((tier + j) % 7 === 0) continue
        if ((tier + 2 * j) % 3 === 0) present(g, x, y, 0.011, 0.267, 0.249, j + tier)
        else {
          // Tin souvenirs. Each lid is spun over a printed sleeve.
          const h = 0.171 + 0.057 * ((tier + j) % 3)
          g.rod([x, y, 0.014], [x, y + h, 0.014], 0.113, (j + tier) % 2 ? sea : garnet, k.enamel, 12, 0.113)
          g.rod([x, y + h, 0.014], [x, y + h + 0.023, 0.014], 0.117, brass, k.brass, 12, 0.117, true)
          g.rod([x, y + 0.002, 0.014], [x, y + 0.014, 0.014], 0.117, bronze, k.brass, 12, 0.117)
          art(g, 'gift', x, y + h * 0.54, 0.127, 0.105, 0.066, 128, 76)
        }
      }
    },
    0x627b6c
  )
  counter(f, -1.69, -1.788, 3.083, 0.697, 1)
  register(f, -2.59, 1, -1.76, PI)
  const r = random(98)
  for (let i = 0; i < 2; i++)
    g.place(-0.719, 1 + i * 0.012, -1.73, (r() - 0.5) * 0.24, () => {
      g.box(0, 0.006, 0, 0.34, 0.012, 0.43, buff, k.cloth, 31)
      label(g, 'docket', 0, 0.013, 0, 0.302, 0.394, 120, 152)
    })
}

// Both banks use the same mounting dimensions for the fixed cases,
// their colliders and the moving quartz movements.
export const dials = sides.flatMap((s) => Array.from({length: 5}, (_, i) => ({
  id: i + (s > 0 ? 5 : 0), s, x: s * 3.55, y: 1.949, z: -1.66 + i * 1.21, yaw: -s * PI / 2,
})))

function clock(g: Joinery, id: number) {
  g.rod([0, 0, -0.012], [0, 0, 0.214], 0.416, id % 2 ? walnut : 0x433e36, k.wood, 32, 0.427, true)
  g.rod([0, 0, 0.206], [0, 0, 0.242], 0.434, brass, k.brass, 36, 0.437, true)
  g.rod([0, 0, 0.24], [0, 0, 0.252], 0.421, belt, k.enamel, 36, 0.415, true)
  // One chart avoids radial irradiance seams around the spindle.
  g.detail(42, () => g.sign('shops:clock' + (id % 2), 0, 0, 0.253, 0.796, 0.796, 232, 232, k.print))
  g.rod([0, 0, 0.252], [0, 0, 0.294], 0.026, brass, k.brass, 10, 0.021, true)
  g.rod([0, 0, 0.296], [0, 0, 0.307], 0.415, 0xb5c7c7, k.glass, 32, 0.41, true)
}

function watch(g: Joinery, style: number) {
  const strap = [walnut, belt, bronze, black, 0x663932][style % 5]
  const velvet = [0x3f4940, 0xbca582, 0x723932, buff][Math.floor(style / 3) % 4]
  g.box(0, 0.024, 0, 0.19, 0.04, 0.202, velvet, k.cloth, 31)
  g.box(0, 0.057, 0, 0.159, 0.032, 0.176, style % 4 === 0 ? 0x978673 : chalk, k.cloth, 31)
  g.box(0, 0.075, 0, 0.026, 0.009, 0.178, strap, k.rubber)
  for (const s of sides) g.box(0, 0.056, 0.089 * s, 0.027, 0.049, 0.009, strap, k.rubber)
  g.rod([0, 0.078, 0], [0, 0.093, 0], 0.029, style % 3 ? steel : brass, k.steel, 12, 0.028, true)
  g.rod([0, 0.092, 0], [0, 0.095, 0], 0.024, style % 2 ? belt : chalk, k.enamel, 12, 0.023, true)
  g.place(0, 0, 0, 0.317 * style, () => g.flat(-0.001, 0.001, -0.019, 0.002, 0.0955, style % 2 ? chalk : black))
  g.flat(-0.013, 0.003, -0.001, 0.001, 0.096, garnet)
}

export function watches(f: Fit) {
  const { g } = f
  for (const s of sides) {
    g.place(s * 2.18, 0, 0.713, (-s * PI) / 2, () => {
      showcase(f, 0, 0, 4.631, 1.028, 0.705, 0.365, () => {
        for (let i = 0; i < 11; i++)
          for (const t of sides) {
            if ((i + t + 5) % 7 === 0) continue
            const x = (i - 5) * 0.39
            const style = i + (s > 0 ? 3 : 0) + (t > 0 ? 1 : 0)
            const lift = t > 0 ? 0 : style % 3 === 0 ? 0.112 : 0.068
            g.place(
              x + 0.019 * sin(style * 12),
              0,
              0.145 * t + 0.016 * cos(style * 7),
              0.133 * sin(style * 43),
              () => {
                if (lift)
                  g.box(0, 0.004 + lift / 2, 0, 0.169, lift, 0.185, style % 3 ? 0x605748 : bronze, k.laminate, 15)
                g.place(0, lift, 0, 0, () => watch(g, style))
              }
            )
            if (t > 0) label(g, 'amount' + (i % 3), x, 0.005, 0.326, 0.111, 0.049, 72, 32)
          }
      })
    })
    for (const {id, s: side, x, y, z, yaw} of dials) {
      if (side !== s) continue
      f.solid('clock', s * 3.393, z, 0.327, 0.877, 2.392, 1.502)
      g.place(x, y, z, yaw, () => clock(g, id))
    }
  }
  counter(f, 2.21, -3.71, 1.79, 0.997, 1)
  register(f, 2.25, 1, -3.72, PI)
}
