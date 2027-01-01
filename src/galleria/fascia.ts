import { Joinery, TAU, cos, k, sin, type V } from './kit.ts'
import { bronze, downlight, gold } from './structure.ts'

const alloy = 0x837768,
  maroon = 0x62342c,
  charcoal = 0x363230

// Show-card boxes were retrofitted over the dark veneer. The bronze
// return is deep enough to catch light and occlude the edge of the glass.
export function lightbox(g: Joinery, x: number, cinema: boolean) {
  g.place(x, 1.68, 0.27, 0, () => {
    g.detail(5, () => {
      for (const d of [-1, 1]) {
        g.box(d * 0.792, 0, 0.014, 0.06, 2.446, 0.065, alloy, k.brass)
        g.box(d * 0.767, 0, 0.044, 0.012, 2.426, 0.016, bronze, k.steel)
        g.box(0, d * 1.186, 0.014, 1.53, 0.068, 0.061, alloy, k.brass)
        for (const v of [-1, 1]) {
          g.box(v * 0.804, d * 1.093, 0.049, 0.015, 0.029, 0.012, gold, k.steel)
        }
      }
      g.front(0, 0, 0.025, 1.536, 2.319, 0x676258, k.glass)
      g.box(0, -1.219, 0.029, 1.663, 0.037, 0.131, charcoal, k.steel)
    })
  })
  const cool = cinema && x < -1
  downlight(
    g,
    x,
    3.156,
    0.829,
    cinema ? x < 1 : x !== 0,
    0.089,
    cinema ? 0.561 : 0.854,
    cool ? 0xd3f1f4 : cinema ? 0xffc577 : 0xffe3b4
  )
}

// These bulbs have a recessed ferrule and a shallow cap. Model the cap
// in the light line so a dead run changes shape as well as brightness.
function bulb(g: Joinery, x: number, lit: boolean, i: number) {
  const y = 3.407
  const even = i % 2 === 0
  const ring = (j: number): V => {
    const a = (TAU * j) / 7
    return [x + 0.042 * cos(a), y + 0.042 * sin(a), 1.057]
  }
  const tip: V = [x, y, 1.097]
  const gain = lit ? 1.937 + 0.426 * cos(i * 4.77) : 1
  const tint = lit ? (even ? 0xffd38a : 0xffca78) : even ? 0x937f6c : 0x827865
  const normal = (p: V): V => [(p[0] - x) * 21.8, (p[1] - y) * 21.8, 0.403]
  for (let j = 0; j < 7; j++) {
    const a = ring(j),
      b = ring(j + 1)
    g.panel([a[0], a[1], 1.014], [b[0], b[1], 1.014], b, a, 0x5b5141, k.brass)
    const ns: V[] | undefined = lit ? undefined : [[0, 0, 1], normal(a), normal(b), normal(b)]
    g.panel(tip, a, b, b, tint, lit ? k.bulb : k.enamel, ns, undefined, gain)
  }
}
export function canopy(g: Joinery, cinema: boolean, width: number) {
  for (const side of [-1, 1]) {
    const x = side * (5.17 + width / 4)
    downlight(g, x, 3.156, 0.39, side > 0, 0.127, 1.781, cinema ? 0xffbb75 : 0xc8dee3)
    g.box(side * (width / 2 - 0.281), 1.689, 0.212, 0.043, 2.933, 0.039, gold, k.brass)
    g.box(side * 5.634, 4.103, 0.963, 0.047, 1.063, 0.078, alloy, k.brass)
  }
  g.box(0, 0.119, 0.099, width - 0.479, 0.239, 0.132, charcoal, k.tile, 31)
  for (const y of [0.364, 2.99]) g.box(0, y, 0.196, width - 0.479, 0.043, 0.069, gold, k.brass)
  g.box(0, 3.593, 1.061, 24.75, 0.044, 0.126, alloy, k.brass)
  if (cinema) {
    g.box(0, 3.404, 1.015, 24.588, 0.344, 0.017, maroon, k.enamel)
    g.detail(2, () => {
      const circuits = [
        [-49, -45],
        [-31, -16],
        [-8, -1],
        [12, 23],
        [44, 48],
      ]
      for (let i = -57; i <= 57; i++) {
        const on = circuits.some(([a, b]) => i >= a && i <= b) && i !== -28 && i !== 21
        bulb(g, i * 0.204, on, i)
      }
      for (const [a, b] of circuits)
        g.lamp((a + b) * 0.102, 3.405, 1.136, 0xffaa4e, 0.062, (b - a + 1) * 0.102, -2)
    })
  } else {
    // A concealed wash survives above the centre of the department store.
    g.box(0, 3.645, 1.101, 11.297, 0.076, 0.037, charcoal, k.steel)
    g.lamp(-1.856, 3.659, 1.055, 0xf9e0a9, 0.123, 3.698, -2)
    g.lamp(4.748, 3.659, 1.055, 0xcedee2, 0.072, 0.792, -2)
    g.box(0, 3.398, 1.036, 24.679, 0.048, 0.042, bronze, k.steel)
  }
}
