import { Joinery, PI, k } from './kit.ts'
import { UP, BAY, stallWidth, displayDepth, tenantOpen, shops } from './plan.ts'
import { curvedBay } from './returns.ts'
import { canopy, lightbox } from './fascia.ts'
import { hatch, roller, vacant } from './shuttered.ts'
import { ivory, gold, shell, bronze, teal, coal, downlight } from './structure.ts'

const shopColours = [
  0x7c4437, 0x3f5b56, 0xc09d81, 0x734638, 0xb3b9aa, 0x543b35, 0x456363, 0xb69271, 0x5e353d, 0x888379,
  0x475753, 0x265750, 0x9c4838, 0xa36333, 0x4f7383, 0x684736, 0xb9877c, 0xc4b599, 0x5f3e37, 0x365455,
]
export const fronts = shops.flat()
const pane = 0x678f89
function mullion(g: Joinery, x: number, z: number, h = 3.415, c = bronze) {
  g.box(x, h * 0.5, z, 0.072, h, 0.128, c, k.steel, 15)
  g.box(x, h * 0.5, z + 0.071, 0.031, h, 0.019, gold, k.brass, 15)
}
function shop(g: Joinery, code: number, f: number, open: boolean) {
  const h = f ? 5.25 : 4.67,
    a = BAY / 2,
    H = 3.318
  const stripped = [0, 2, 5, 9, 14, 15, 17, 19].includes(code)
  const partition = [5, 10, 16, 19].includes(code)
  const tint = stripped ? (code % 2 ? 0xb6b1a7 : 0x999790) : shopColours[code],
    wood = !stripped && (code % 5 === 0 || code === 7)
  const frame = code % 3 === 0 ? 0x383637 : code % 3 === 1 ? 0x807e73 : 0x524d49
  const trim = wood ? k.wood : stripped ? k.render : k.enamel
  // Adjustable downlights set back from the lease line. Some are still
  // pointed at empty windows or at the hoarding where the shop used to be.
  const wash: Record<number, number> = {
    0: 0.359,
    2: -0.937,
    5: 2.514,
    7: 1.627,
    10: 1.097,
    14: -1.123,
    17: -0.758,
    18: -2.653,
  }
  const cool = code === 2 || code === 10 || code === 18
  downlight(
    g,
    wash[code] ?? 0,
    h,
    1.284,
    code in wash,
    0.091,
    cool ? 6.142 : 6.921,
    cool ? 0xc3dcdf : 0xffca8e,
    true
  )
  const depth = open ? 8 : 1.73
  const back = open ? 0xa9aa8e : 0x3f3d39
  g.flat(
    -a,
    a,
    -depth,
    0,
    0,
    open ? (code === 8 ? 0x654757 : 0xb1876e) : 0x534d4b,
    code === 8 || code === 3 ? k.carpet : k.tile
  )
  g.flat(-a, a, -depth, 0, H, ivory, k.ceiling, true)
  g.front(0, H / 2, -depth, BAY, H, back, k.paint)
  for (const s of [-1, 1]) {
    g.wall(s * (a - 0.015), H / 2, -depth * 0.5, depth, H, (-s * PI) / 2, 0xbfb59e, k.render)
    // The food pavilion has no adjacent shop jamb to close the return.
    const end = (code === 10 && s === 1) || (code === 14 && s === -1)
    g.box(
      s * (a - 0.11),
      h / 2,
      0,
      end ? 0.237 : 0.22,
      h,
      end ? 0.403 : 0.395,
      shell,
      k.render,
      end ? 15 : s < 0 ? 11 : 7
    )
    g.box(s * (a - 0.11), 0.195, 0, 0.218, 0.39, 0.41, bronze, k.tile, 31)
  }
  const raised = code === 1 || code === 3
  g.box(0, (h + H) / 2, -0.023, BAY - 0.418, h - H, 0.379, tint, trim, 15)
  g.box(0, H - 0.058, 0, BAY - 0.44, 0.121, 0.395, frame, k.brass)
  g.box(0, H + 0.048, 0.18, BAY - 0.45, 0.033, 0.068, gold, k.brass)
  g.box(0, h - 0.1, 0.184, BAY - 0.422, 0.131, 0.104, bronze, k.brass)
  g.box(0, H - 0.26, -0.158, BAY - 0.446, 0.41, 0.144, 0x4b4944, k.shutter)
  const width = code === 1 ? 6.67 : code === 8 ? 5.43 : code % 3 === 1 ? 6.12 : 5.417
  const y = H + (h - H) * 0.48
  const height = code === 1 ? 0.947 : code === 8 ? 1.04 : 0.806
  if (!stripped) {
    g.box(0, y, 0.263, width + 0.084, height + 0.08, 0.217, frame, k.steel)
    g.sign(
      'logo' + code,
      0,
      y,
      0.379,
      width,
      height,
      720,
      122,
      raised ? k.neon : k.ink,
      0xffffff,
      raised ? 0.126 : 1
    )
  } else {
    // The outlines left by the old cabinet, fixing holes and severed feeder.
    g.front(0, y, 0.173, width - 0.061, height - 0.078, code % 2 ? 0xc5c1b3 : 0xa4a29c, k.render)
    for (const j of [-1, 1])
      for (const k0 of [-2, 0, 2]) g.front(k0, y + j * 0.277, 0.18, 0.025, 0.026, 0x4d4b45, k.rubber)
    const x = (code % 4) - 2
    g.rod([x, y + 0.071, 0.168], [x + 0.057, y - 0.086, 0.301], 0.011, coal, k.rubber)
    g.rod([x + 0.057, y - 0.086, 0.301], [x + 0.104, y - 0.329, 0.299], 0.011, coal, k.rubber)
  }
  if (code === 4 || code === 18) {
    curvedBay(g, code)
    for (const s of [-1, 1])
      downlight(
        g,
        2.739 * s,
        H - 0.006,
        code === 4 ? -0.422 : -0.157,
        (code === 4 && s > 0) || (code === 18 && s < 0),
        0.088,
        code === 4 ? 1.928 : 2.367,
        code === 4 ? 0xfedfb1 : 0xc9ded6,
      )
    if (code === 18) {
      // A single low display tube still catches the dark faces of the CRTs.
      g.box(2.734, 2.764, -0.127, 1.492, 0.061, 0.119, bronze, k.steel)
      g.flat(2.038, 3.43, -0.171, -0.088, 2.728, 0xffe7b2, k.bulb, true, 0.959)
      g.lamp(2.734, 2.695, -0.118, 0xffe8bb, 1.531, 0.677, -1)
    }
    return
  }
  if (partition) {
    // A drywalled lease line left after the stock room was cleared.
    const span = BAY - 0.418
    for (let j = 0; j < 7; j++) {
      const u = (span / 7) * (j - 3)
      g.box(u, H * 0.5, 0.071, span / 7 - 0.004, H, 0.124, j === code % 7 ? 0xb6b1a6 : 0xc6c2b6, k.render, 15)
    }
    hatch(g, code, span)
    if (code !== 10) g.sign('lease', code % 2 ? 2.133 : -2.17, 1.714, 0.143, 0.869, 0.592, 310, 218)
    return
  }
  const gap = stallWidth * 0.5
  for (const s of [-1, 1]) {
    const x = ((gap + a - 0.218) * s) / 2,
      l = a - 0.218 - gap
    g.box(x, 0.106, 0, l, 0.212, 0.218, 0x443b36, k.tile, 31)
    g.box(x, 0.231, 0.032, l + 0.013, 0.058, 0.182, frame, k.brass)
    g.front(x, 1.652, 0, l, 2.782, pane, k.glass)
    g.box(x, 2.746, 0.022, l, 0.073, 0.126, frame, k.steel)
    // A recessed kickboard meets the carpet. Keep the same extent on the
    // open side as the shop collider, including the return into the room.
    g.box(x, 0.11, -0.66, l - 0.105, 0.22, 1.126, 0x423e39, k.rubber, 15)
    g.box(x, 0.219, -0.66, l - 0.042, 0.022, 1.208, bronze, k.brass)
    g.box(
      x,
      0.349,
      -0.66,
      l,
      0.244,
      displayDepth - 0.035,
      code % 2 ? 0x736453 : 0xb59772,
      wood ? k.wood : k.render
    )
    g.box(x, 0.488, -0.661, l + 0.002, 0.042, 1.246, code % 2 ? 0x8c7e66 : 0xbcaa8c, k.stone)
    g.box(x, 0.465, -1.284, l - 0.015, 0.014, 0.011, bronze, k.brass)
    for (const delta of [-1, 1])
      g.box(x + delta * l * 0.265, 0.348, -1.286, 0.008, 0.234, 0.008, 0x564735, k.wood)
    mullion(g, s * gap, 0, H, frame)
    mullion(g, x, 0, 3.124, frame)
    if (!open) {
      g.box(x, 1.71, -1.404, l, 2.366, 0.044, 0x615749, k.wood)
      if (stripped) {
        vacant(g, x, code, s)
        if (s > 0 && code === 0) g.sign('lease', x - 0.679, 1.467, 0.023, 0.973, 0.681, 310, 218)
      } else if (s === 1 || code % 2 === 0) {
        g.box(x, 1.513, -0.783, 1.22, 1.92, 0.081, bronze, k.wood)
        for (const d of [-1, 1]) g.box(x + d * 0.421, 0.532, -0.783, 0.136, 0.057, 0.329, frame, k.steel)
        g.sign('poster' + ((code * 7 + (s === 1 ? 3 : 0)) % 11), x, 1.513, -0.728, 1.164, 1.842, 208, 320)
      } else {
        for (let j = 0; j < 3; j++) {
          const v = x + (j - 1) * 0.76
          g.box(v, 0.508 + 0.18 * (j + 1), -0.591, 0.62, 0.36 * (j + 1), 0.65, 0x807466, k.wood)
          g.box(v, 0.528 + 0.36 * (j + 1), -0.591, 0.643, 0.044, 0.673, 0xb19779, k.enamel)
        }
      }
      if (!stripped && code % 3 !== 1) g.front(x, 1.664, 0.092, l, 2.81, 0x605a52, k.grille)
    } else {
      // The shopkeepers left a few framed samples in the light boxes.
      g.box(x, 1.525, -0.75, 1.01, 1.63, 0.063, frame, k.brass)
      g.box(x, 1.533, -0.788, 0.948, 1.565, 0.018, 0x545044, k.steel)
      for (const u of [-1, 1]) {
        const leg = x + u * 0.342
        g.box(leg, 0.524, -0.733, 0.127, 0.03, 0.405, 0x65594b, k.steel)
        g.box(leg, 0.637, -0.75, 0.032, 0.231, 0.032, 0x98907c, k.steel)
        for (const y of [0.799, 2.256]) g.box(x + 0.435 * u, y, -0.799, 0.018, 0.018, 0.01, bronze, k.steel)
        g.rod([leg, 0.536, -0.855], [leg, 0.737, -0.773], 0.01, frame, k.steel)
      }
      if (code === 8) {
        g.place(x, 1.107, -0.804, PI, () => g.sign('register', 0, 0, 0, 0.186, 0.076, 156, 64))
        for (let i = -4; i <= 4; i++) g.box(x + i * 0.047, 2.096, -0.798, 0.028, 0.029, 0.009, coal, k.rubber)
      }
      g.sign(
        'poster' + (code === 1 ? (s === 1 ? 0 : 4) : code === 3 ? (s === 1 ? 2 : 3) : s === 1 ? 8 : 5),
        x,
        1.525,
        -0.715,
        0.958,
        1.581,
        208,
        320,
        code === 8 ? k.neon : k.ink,
        0xffffff,
        code === 8 ? 0.6 : 1
      )
    }
    const pilot = (code === 0 && s < 0) || (code === 6 && s > 0) || (code === 7 && s < 0)
    const live = (open && code !== 8 && s > 0) || pilot
    const color = code === 0 || code === 1 ? 0xcceef1 : code === 7 ? 0xd2e0cd : 0xffd4a1
    downlight(g, x, H - 0.004, open ? -0.398 : -0.239, live, 0.099, pilot ? 1.183 : 0.518, color)
  }
  if (!open) {
    g.front(0, 1.525, -0.062, stallWidth, 3.05, code % 2 === 0 ? 0x6c6b64 : 0x4a4844, k.shutter)
    roller(g, code, frame)
  } else {
    g.box(0, 0.009, 0, stallWidth, 0.018, 0.367, frame, k.steel, 31)
    for (const v of [-2.86, -6.84])
      for (const u of [-2.48, 0, 2.48]) {
        const on = code === 8 ? u === 0 : code === 3 ? u < 1 : v === -2.86 || u > 1
        const color = code === 8 ? 0x739bac : code === 3 ? 0xffcf9c : 0xccedf2
        g.box(u, H - 0.079, v, 1.25, 0.151, 0.35, 0x9e9d8c, k.steel)
        g.flat(
          u - 0.579,
          u + 0.579,
          v - 0.144,
          v + 0.144,
          H - 0.158,
          on ? color : 0xada99e,
          on ? k.bulb : k.enamel,
          true,
          on ? 4.75 : 1
        )
        if (on) g.lamp(u, H - 0.185, v, color, code === 8 ? 0.54 : 2.19, 0.291)
      }
  }
}
function west(g: Joinery, f: number) {
  const h = f ? 5.25 : 4.67
  g.place(-22, f * UP, 0, PI / 2, () => {
    if (!f) {
      g.front(-9.3, h / 2, 0, 7.4, h, 0xbeb7a9, k.render)
      g.front(-4, (h + 2.68) / 2, 0, 3.2, h - 2.68, shell, k.stone)
      for (const i of [-1, 1]) {
        const x = -4 + 1.72 * i
        g.box(x, 1.406, 0.06, 0.24, 2.812, 0.12, teal, k.enamel)
        g.box(x - i * 0.096, 1.36, 0.13, 0.044, 2.72, 0.028, gold, k.brass, 31)
      }
      g.box(-4, 2.893, 0.124, 4.03, 0.528, 0.24, bronze, k.brass)
      g.sign('parkway', -4, 2.893, 0.25, 3.958, 0.47, 768, 86, k.neon, 0xffffff, 0.331)
      for (const x of [-9.03, 6.12, 10.24]) {
        g.box(x, 1.878, 0.063, 2.42, 3.15, 0.126, 0x92704d, k.brass)
        g.sign('poster' + (x < 0 ? (x < -2 ? 10 : 4) : x < 6 ? 6 : 2), x, 1.878, 0.132, 2.31, 3.04, 208, 320)
      }
    } else {
      g.box(-6.943, 2.62, 0.078, 10.48, 2.703, 0.158, teal, k.steel)
      g.sign('mural', -6.943, 2.62, 0.163, 10.358, 2.517, 1400, 340, k.ink)
      for (const s of [-1, 1]) g.box(-6.943, 2.62 + s * 1.331, 0.164, 10.58, 0.083, 0.091, gold, k.brass)
      for (const x of [6.32, 10.02]) {
        g.box(x, 1.963, 0.073, 2.3, 3.34, 0.146, 0x92704d, k.brass)
        g.sign('poster' + (x > 8 ? 4 : 8), x, 1.963, 0.152, 2.18, 3.23, 208, 320)
      }
    }
    for (const x of [-12.62, 12.62, -1.31])
      if (Math.abs(x) > 2 || !f) g.box(x, h / 2, 0.126, 0.361, h, 0.288, tintWest, k.stone)
  })
}
const tintWest = 0xb3ae9d
function anchor(g: Joinery, f: number) {
  const h = f ? 5.25 : 4.67,
    clr = f ? 0x663d37 : 0x9b9386
  g.place(22, UP * f, 0, -PI / 2, () => {
    const L = f ? 12.8 : 10
    g.front(0, (h + 3.165) / 2, 0, 26, h - 3.165, clr, f ? k.enamel : k.wood)
    g.box(0, 1.586, -0.078, L, 3.172, 0.242, clr, k.stone, 31)
    g.box(0, 1.684, 0.119, L - 0.42, 2.62, 0.17, f ? bronze : 0x624738, k.wood)
    for (let i = -1; i <= 1; i++) {
      const x = i * (f ? 3.8 : 3.11)
      g.box(x, 1.682, 0.236, 1.62, 2.42, 0.072, gold, k.brass)
      lightbox(g, x, !!f)
      g.sign(
        f ? 'film' + (i + 1) : 'poster' + (i < 0 ? 7 : i + 5),
        x,
        1.68,
        0.278,
        1.53,
        2.32,
        304,
        464,
        f ? k.neon : k.ink,
        0xffffff,
        f ? 0.124 : 1
      )
    }
    for (const s of [-1, 1]) {
      g.box(11.67 * s, 1.586, -0.076, 2.66, 3.172, 0.26, 0x877c72, k.render, 31)
      for (const x of [L * 0.5 - 0.13, 10.468]) g.box(x * s, 1.6, 0.097, 0.257, 3.2, 0.422, gold, k.brass, 31)
      g.box(s * (5.17 + L / 4), 0.008, 0, 10.34 - L / 2, 0.016, 0.34, gold, k.brass, 31)
    }
    g.box(0, 3.393, 0.386, 24.72, 0.421, 1.266, clr, k.enamel)
    g.box(0, 3.19, 0.442, 24.82, 0.067, 1.385, gold, k.brass)
    g.box(0, 4.101, 0.69, 11.28, 1.12, 0.546, bronze, k.brass)
    g.sign(
      f ? 'cinema' : 'goods',
      0,
      4.101,
      0.974,
      11.17,
      1.04,
      1100,
      116,
      f ? k.neon : k.ink,
      0xffffff,
      f ? 0.201 : 1
    )
    canopy(g, !!f, L)
  })
}
export function shopfronts(g: Joinery) {
  for (let f = 0; f < 2; f++) {
    for (const s of [-1, 1]) {
      for (let j = -2; j <= 2; j++) {
        if (f && s < 0 && Math.abs(j) < 2) continue
        g.group('front' + f + '_' + s + '_' + j)
        g.place(BAY * j, f * UP, 13 * s, s < 0 ? 0 : PI, () =>
          shop(g, 10 * f + (s < 0 ? 0 : 5) + j + 2, f, tenantOpen(f, s, j))
        )
      }
    }
    g.group('west')
    west(g, f)
    g.group('east')
    anchor(g, f)
  }
}
