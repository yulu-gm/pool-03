import { Joinery, PI, k } from './kit.ts'
import { downlight, ivory } from './structure.ts'
import { UP } from './plan.ts'
import { apparel } from './storelight.ts'
export function rooms(g: Joinery) {
  g.group('food')
  g.flat(-13.2, 13.2, -21, -13, UP, 0xb3977e, k.tile)
  g.flat(-13.2, 13.2, -21, -13, UP + 4.3, ivory, k.ceiling, true)
  g.front(0, UP + 4.775, -13, 26.4, 0.95, 0xb79c83, k.stone)
  g.front(0, UP + 2.15, -21, 26.4, 4.3, 0xbb9578, k.tile)
  for (const s of [-1, 1]) g.wall(s * 13.2, UP + 2.15, -17, 8, 4.3, (-s * PI) / 2, 0xad8069, k.tile)
  for (let i = -3; i <= 3; i++) downlight(g, i * 3.96, UP + 4.3, -15.07, i !== 2, 0.17, 1.579)
  for (let f = 0; f < 2; f++) {
    const y = UP * f,
      H = f ? 4.54 : 4.18
    g.group(f ? 'cinema' : 'department')
    g.flat(22, 38, -13, 13, y, f ? 0x79404a : 0xab9582, f ? k.carpet : k.tile)
    g.flat(22, 38, -13, 13, y + H, f ? 0x53413d : 0xc0b8a6, k.ceiling, true)
    for (const s of [-1, 1]) {
      if (!f && s > 0) {
        for (const side of [-1, 1]) g.wall(30 + side * 5, H * 0.5, 13, 6, H, PI, 0xaa9481, k.render)
        g.wall(30, (H + 3.21) * 0.5, 13, 4, H - 3.21, PI, 0xaa9481, k.render)
      } else g.wall(30, y + H * 0.5, 13 * s, 16, H, s > 0 ? PI : 0, f ? 0x734639 : 0xaa9481, k.render)
      if (f) g.box(32, UP + H * 0.5, s * 10.7, 12, H, 0.182, 0x6b393a, k.cloth)
    }
    g.wall(38, y + H * 0.5, 0, 26, H, -PI / 2, f ? 0x412526 : 0xc1b398, k.wall)
    g.wall(22, y + (H + 3.165) / 2, 0, 26, H - 3.165, PI / 2, f ? 0x6d4241 : 0x928374, k.render)
    if (!f) apparel(g)
    else {
      for (let j = -2; j <= 2; j++) downlight(g, 24.13, y + H, j * 5.24, j % 3 !== 1, 0.18, 1.45, 0xffb778)
      g.box(26, UP + H * 0.5, 0, 0.269, H, 15.7, 0x5a3934, k.cloth)
      for (const s of [-1, 1]) g.box(26, UP + 3.62, s * 9.275, 0.269, 1.84, 2.85, 0x5a3934, k.cloth, 44)
      for (let i = 0; i < 4; i++)
        for (const s of [-1, 1])
          downlight(g, 27.7 + i * 2.9, y + H, 9.43 * s, i % 3 !== 2, 0.106, 0.284, 0xff965d)
      g.place(37.56, y + 2.461, 0, -PI / 2, () => {
        g.box(0, 0, -0.059, 8.72, 3.992, 0.103, 0x312624, k.cloth)
        g.front(0, 0, 0, 8.3, 3.606, 0xcac7b7, k.screen)
      })
    }
  }
}
