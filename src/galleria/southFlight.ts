import { Joinery, k, PI, type V } from './kit.ts'
import { escalators } from './escalators.ts'
import { invert, top, toe, spindle, throat } from './marketPlan.ts'

const bone = 0xccc8b9,
  chrome = 0xa7aba5,
  dark = 0x333637,
  steel = 0x686966
const head = 3.554,
  lip = 23.513,
  apron = 26.258,
  low = -1.053

// Daylight enters from the old south entrance through a dropped opal
// canopy. The ceiling downstand conceals the bank from the lower landing.
function skylight(g: Joinery) {
  g.flat(-throat, throat, 13, lip, head, bone, k.ceiling, true)
  for (const x of [-1.89, 1.89]) {
    g.box(x, head - 0.319, 16.22, 0.179, 0.552, 6.438, 0xd6d2c2, k.paint, 47)
    g.box(x, head - 0.604, 16.22, 0.181, 0.034, 6.441, steel, k.steel, 47)
  }
  // A bank of opal panes behind the suspended metal grid.
  const pitch = 0.869
  for (let i = 0; i < 5; i++) {
    const z = 13.594 + i * pitch
    for (const d of [-1, 1]) {
      const x = d * 0.875
      g.flat(
        x - 0.862,
        x + 0.862,
        z - 0.429,
        z + 0.429,
        3.389,
        i === 3 ? 0xcccfbf : 0xd2e8eb,
        k.bulb,
        true,
        4.63,
      )
      g.lamp(x, 3.325, z, i === 3 ? 0xffeec6 : 0xe4f3fc, 2.22, 0.807, -3)
    }
    g.box(0, 3.346, z - 0.435, 3.572, 0.072, 0.055, 0x9ea29b, k.steel)
  }
  g.box(0, 3.346, 13.594 + 4.5 * pitch, 3.572, 0.072, 0.055, 0x94988b, k.steel)
  // Individual lengths between the transverse rails avoid crossing caps.
  for (let j = 0; j < 5; j++)
    for (const x of [-1.769, 0, 1.769])
      g.box(x, 3.347, 13.594 + j * pitch, 0.046, 0.068, pitch - 0.055, chrome, k.steel, 51)
  g.front(0, (head + 3.21) * 0.5, 13, throat * 2, head - 3.21, 0x978d75, k.enamel)
  g.box(0, 3.185, 13.084, 3.985, 0.126, 0.184, 0x837462, k.steel)
  g.box(0, 2.881, 13.227, 3.863, 0.526, 0.129, 0x5b4b38, k.steel)
  g.sign('whitecap', 0, 2.881, 13.298, 3.768, 0.458, 622, 82)
  for (const s of [-1, 1]) {
    // A glazed frame marks the dogleg into the anchor store.
    g.box(s * 1.936, 1.562, 13.081, 0.128, 3.124, 0.194, steel, k.steel, 15)
    g.box(s * 1.959, 1.557, 12.975, 0.074, 3.114, 0.031, chrome, k.steel, 15)
    g.box(s * 1.417, 1.348, 13.037, 0.9, 2.696, 0.043, 0x869d9a, k.glass, 3)
    g.box(s * 0.963, 1.342, 13.04, 0.051, 2.684, 0.105, steel, k.steel, 15)
    g.sign('whitecapCard', s * 1.431, 1.656, 13.069, 0.731, 1.056, 160, 235, k.ink)
    for (const y of [0.093, 0.917])
      g.box(s * 1.44, y, 13.037, 0.915, y > 0.5 ? 0.039 : 0.186, 0.072, steel, k.steel)
  }
}

function cheek(g: Joinery, s: number) {
  const x = throat * s
  g.wall(x, (head + invert) * 0.5, (13 + lip) * 0.5, lip - 13, head - invert, (-s * PI) / 2, bone, k.render)
  g.wall(
    x,
    (low + invert) * 0.5,
    (lip + apron) * 0.5,
    apron - lip,
    low - invert,
    (-s * PI) / 2,
    0x585650,
    k.render,
  )
  // The polished apron is divided into separate sheets below a painted
  // plaster return. One extra rail hides the inside of the stair truss.
  g.detail(12, () => {
    for (let j = 0; j < 7; j++) {
      const a = top + (j * (toe - top)) / 7,
        b = top + ((j + 1) * (toe - top)) / 7
      const p = (z: number, h: number): V => [x - s * 0.021, h - (z - top) * 0.5, z]
      const u = s < 0 ? b : a,
        v = s < 0 ? a : b
      if (s < 0) g.panel(p(u, -0.13), p(v, -0.13), p(v, 1.613), p(u, 1.613), 0x716855, k.strike)
      for (const h of [0.113, 1.61]) g.rod(p(a, h), p(b, h), h > 1 ? 0.024 : 0.045, chrome, k.steel, 7)
      g.box(x - s * 0.031, 0.749 - (b - top) * 0.5, b, 0.031, 1.704, 0.039, dark, k.steel)
    }
  })
  const len = apron - toe
  g.place(x - s * 0.024, invert, (apron + toe) * 0.5, (-s * PI) / 2, () => {
    for (const d of [-1, 1]) {
      if (s < 0) g.front(d * len * 0.25, 1.448, 0, len * 0.5 - 0.012, 2.886, 0x373434, k.strike)
      g.box(d * (len * 0.5 - 0.014), 1.467, 0.01, 0.035, 2.93, 0.032, 0x59534d, k.steel, 15)
    }
    g.box(0, 0.061, 0.017, len - 0.061, 0.122, 0.038, chrome, k.strike, 31)
    g.box(0, 2.458, 0.021, len - 0.07, 0.157, 0.057, 0x373b38, k.steel)
    if (s > 0) g.sign('rise', 0, 2.458, 0.053, 1.663, 0.128, 350, 32, k.neon, 0xefe2c5, 0.814)
    else g.sign('fireBreak', 0.421, 1.54, 0.021, 0.282, 0.341, 116, 132, k.ink)
  })
}

// Polished return on the street side. Both flights remain accessible on
// foot. The shuttered plenum and the slab are separate opaque shells.
export function southFlight(g: Joinery) {
  g.group('eastRise')
  g.place(spindle, 0, 0, 0, () => {
    g.flat(-throat, throat, 13, top, 0, 0xbab5a3, k.terrazzo)
    escalators(g)
    skylight(g)
    // The two lower ledges intentionally line up with the shopping
    // street. This leaves an unobstructed two-storey slot over the rise.
    g.wall(0, (head + low) * 0.5, lip, 2 * throat, head - low, PI, 0x76736b, k.formwork)
    g.flat(-throat, throat, lip, apron, low, 0x494b4a, k.render, true)
    // A low-output recessed lamp lights the comb plates. The down-only
    // photometric disk cannot paint a bright streak on its own housing.
    g.lamp(-0.228, low - 0.112, 25.013, 0xc4c7bb, 0.218, 0.37, 1)
    g.box(-0.228, low - 0.029, 25.013, 0.279, 0.058, 0.281, dark, k.steel, 47)
    g.flat(-0.333, -0.123, 24.914, 25.112, low - 0.062, 0x918569, k.bulb, true, 0.334)
    for (const s of [-1, 1]) {
      cheek(g, s)
      const h = invert + 3.448
      g.box(
        s * 2.077,
        (invert + h) * 0.5,
        (22.8 + apron) * 0.5,
        0.154,
        h - invert,
        apron - 22.8,
        0x6b6b5c,
        k.formwork,
        s < 0 ? 5 : 9,
      )
      g.box(s * 2.085, invert + 0.069, (22.8 + apron) * 0.5, 0.18, 0.138, apron - 22.788, steel, k.strike, 31)
      for (let j = 0; j < 3; j++)
        g.box(s * 1.561, low - 0.041, lip + 0.465 + 0.911 * j, 0.752, 0.082, 0.901, 0x3c3f3d, k.steel, 47)
      g.box(s * 1.526, low - 0.088, lip + 0.46, 0.426, 0.099, 0.611, 0x726552, k.steel, 47)
      g.front(s * 1.526, low - 0.094, lip + 0.77, 0.26, 0.036, 0x272722, k.rubber)
    }
    g.front(0, (low + invert + 3.448) / 2, apron, 4, invert + 3.448 - low, 0x46423c, k.enamel)
    g.box(0, low + 0.023, apron + 0.021, 4, 0.044, 0.07, 0x666155, k.steel)
    g.box(0, low + 0.143, apron + 0.027, 3.856, 0.157, 0.081, 0x393736, k.enamel)
    g.sign('anchor', 0, low + 0.148, apron + 0.069, 3.692, 0.124, 611, 38, k.neon, 0x998567, 0.571)
    g.group('riseGlass')
    const x = throat - 0.024
    g.detail(12, () => {
      for (let j = 0; j < 7; j++) {
        const a = top + (j * (toe - top)) / 7,
          b = top + ((j + 1) * (toe - top)) / 7
        const p = (z: number, h: number): V => [x, h - (z - top) * 0.5, z]
        g.panel(p(a, -0.13), p(b, -0.13), p(b, 1.613), p(a, 1.613), 0x343837, k.glaze)
      }
      const len = apron - toe
      for (const s of [-1, 1])
        g.wall(
          x,
          invert + 1.448,
          (toe + apron) * 0.5 + s * len * 0.25,
          len * 0.5 - 0.012,
          2.886,
          -PI / 2,
          0x363938,
          k.glaze,
        )
    })
  })
}
