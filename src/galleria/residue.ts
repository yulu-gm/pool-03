import { Joinery, k, TAU, PI, random, type V, sin, cos } from './kit.ts'
import { palms, trees, UP, cartons } from './plan.ts'
import { ivory, bronze, coal } from './structure.ts'

// Wind carries small things into the returns and against the tree wells.
function leafFall(g: Joinery) {
  g.group('gleanings')
  const r = random(7012)
  for (const f of [0, 1])
    for (const [x, z] of f ? trees : palms) {
      const n = f ? 15 : 30
      for (let i = 0; i < n; i++) {
        const dir = r() * TAU
        const radius = (f ? 0.754 : 1.104) + r() ** 3 * (f ? 0.82 : 1.03)
        const xx = x + radius * cos(dir),
          zz = z + radius * sin(dir)
        if (f && Math.abs(zz) < 7.57 && Math.abs(xx) < 16.17) continue
        if (
          !f &&
          Math.abs(xx) > 5.35 &&
          Math.abs(xx) < 16 &&
          Math.sign(xx) === Math.sign(zz) &&
          Math.abs(zz) < 7
        )
          continue
        const y = f * UP + 0.002 + r() * 0.003
        const l = 0.051 + r() ** 2 * 0.32,
          b = 0.009 + r() * 0.023
        g.place(xx, y, zz, r() * TAU, () => {
          const tint = [0x665023, 0x584327, 0xa07743, 0x824c2b, 0xb7a46c][i % 5]
          const a: V = [l * 0.56, 0.004, 0],
            p: V = [0, 0, b],
            q: V = [-l * 0.37, 0, -0.003],
            d: V = [-0.03, 0.012, -b]
          const v: V = [-0.021, 0.014 + r() * 0.014, 0]
          g.panel(a, v, q, p, tint, k.cloth)
          g.panel(a, d, q, v, 0x97805b, k.cloth)
        })
      }
    }
}
function paper(g: Joinery) {
  const r = random(5137)
  // Scraps of a handbill bent along the fold. Ticket stubs are a
  // different stock, faded where left in the sunlight.
  for (const [x, y, z, n] of [
    [-19.84, 0, -0.39, 3],
    [-9.33, 0, -12.488, 3],
    [-10.27, 0, -15.64, 2],
    [-17.22, 0, 11.948, 3],
    [17, 0, -2.037, 2],
    [-7.22, 0, 6.04, 2],
    [6.21, 0, 11.76, 3],
    [27.88, 0, 10.74, 5],
    [22.57, 0, -3.02, 3],
    [34, 0, -6.97, 4],
    [21.61, UP, -5.63, 5],
    [24.86, UP, 3.476, 6],
    [28.61, UP, 1.01, 3],
    [32.66, UP, -9.44, 4],
    [-3.4, UP, -13.42, 4],
    [4.818, UP, -16.27, 3],
    [-14.74, UP, 8.38, 2],
  ]) {
    for (let j = 0; j < n; j++) {
      const ticket = x > 19 && y > 4
      const w = ticket ? 0.057 : 0.074 + r() * 0.041,
        d = ticket ? 0.023 : w * 1.431
      const key = ticket ? 'stub' : x > 21 ? 'sale' : r() > 0.46 ? 'lastday' : 'poster1'
      const card = ticket ? g.card(key, 156, 66) : g.card(key, 208, 320)
      const [u, b, v, , , , , t] = card
      const fold = 0.19 + r() * 0.599,
        m = u * (1 - fold) + v * fold
      const a = w * (2 * fold - 1)
      const lift = ticket ? 0.002 : 0.004 + 0.021 * r()
      const tint = r() > 0.5 ? 0xecdebb : 0xbcad8a
      g.place(x + r() * 0.747 - 0.392, y + 0.0021 + j * 0.0014, z + r() * 0.709 - 0.35, r() * TAU, () => {
        const p: V = [a, lift, d],
          q: V = [a, lift * 0.74, -d]
        g.panel([-w, 0, d], p, q, [-w, 0.002, -d], tint, k.ink, undefined, [u, b, m, b, m, t, u, t])
        g.panel(p, [w, 0.001, d], [w, 0, -d], q, tint, k.ink, undefined, [m, b, v, b, v, t, m, t])
      })
    }
  }
}
function packageRoom(g: Joinery) {
  g.group('racks')
  const r = random(293)
  for (const [x, z] of cartons) {
    for (let i = -1; i <= 1; i++) {
      const n = 1 + Math.floor(r() * 3)
      for (let j = 0; j < n; j++) {
        const col = [0x957250, 0xb49064, 0x826448][Math.floor(r() * 3)]
        g.place(x + i * 0.628, 0.002 + j * 0.42, z, r() * 0.12 - 0.06 + (z > 0 ? PI : 0), () => {
          g.box(0, 0.209, 0, 0.596, 0.418, 0.493, col, k.paint)
          g.box(0, 0.211, 0, 0.066, 0.425, 0.499, 0x997344, k.enamel)
          for (const a of [-1, 1]) {
            g.box(0, 0.384, 0.248 * a, 0.573, 0.059, 0.005, 0xb38d57, k.enamel)
            g.box(-0.182, 0.212, 0.248 * a, 0.082, 0.157, 0.004, 0xd8cb99, k.paint)
          }
          g.sign('carton', 0.129, 0.197, 0.249, 0.198, 0.134, 220, 144)
        })
      }
    }
  }
  for (const s of [-1, 1])
    g.place(30, 0, s * 12.977, s > 0 ? PI : 0, () => {
      if (s > 0) for (const end of [-1, 1]) g.box(5.003 * end, 0.097, 0, 5.91, 0.194, 0.073, bronze, k.wood)
      else g.box(0, 0.097, 0, 15.917, 0.194, 0.073, bronze, k.wood)
      // Rail holes and an uneven line where the mirror assemblies were.
      for (let i = -3; i <= 3; i++) {
        if (s > 0 && Math.abs(i) < 2) continue
        const x = i * 2.028
        g.box(x, 1.565, 0.023, 2.015, 2.115, 0.05, i === 0 || i === 3 ? 0xb59e83 : 0xa78c71, k.render)
        for (const q of [-1, 1]) {
          g.box(x + 0.925 * q, 1.562, 0.066, 0.037, 2.101, 0.042, 0x81684e, k.steel)
          for (let j = 0; j < 5; j++)
            g.front(x + 0.925 * q, 0.74 + j * 0.404, 0.088, 0.016, 0.032, coal, k.rubber)
          if (i % 2) {
            g.box(x + 0.923 * q, 1.955, 0.131, 0.029, 0.035, 0.164, bronze, k.steel)
            g.rod([x + 0.923 * q, 1.722, 0.077], [x + 0.923 * q, 1.956, 0.199], 0.011, bronze, k.steel)
          }
        }
        if (i % 2)
          g.rod([x - 0.982, 1.975, 0.185], [x + 0.982, 1.975, 0.185], 0.023, bronze, k.brass, 8, 0.023, true)
      }
    })
}
function service(g: Joinery) {
  g.group('entry')
  // Expansion joints and chipped bumper rails in the dogleg.
  for (const s of [-1, 1])
    for (const [x0, x1, z] of [
      [-41.83, s < 0 ? -33.33 : -37.08, 1.586 * s],
      [s < 0 ? -33.74 : -33.26, -30.06, 4 + 1.586 * s],
      [-28.344, -25.4, 4 + 1.586 * s],
    ]) {
      const l = x1 - x0
      g.place((x1 + x0) * 0.5, 0, z, s < 0 ? 0 : PI, () => {
        g.box(0, 0.893, 0.019, l, 0.112, 0.057, 0x5b5748, k.rubber)
        g.box(0, 0.9555, 0.012, l, 0.013, 0.049, 0x928068, k.steel)
        for (let i = 1; i <= l; i++)
          g.rod(
            [i - l / 2 - 0.36, 0.892, 0.047],
            [i - l / 2 - 0.36, 0.892, 0.051],
            0.014,
            bronze,
            k.steel,
            7,
            0.014,
            true
          )
      })
    }
  g.place(-37.733, 0, -1.592, 0, () => {
    for (const x of [-0.253, 0.166]) g.rod([x, 1.876, 0.056], [x, 2.68, 0.056], 0.022, 0x736b55, k.steel)
    g.box(0, 1.602, 0.065, 0.677, 0.912, 0.144, 0x665c4b, k.steel)
    g.box(0, 1.604, 0.158, 0.62, 0.864, 0.056, 0x8b8774, k.enamel)
    for (let i = 0; i < 6; i++) g.front(0, 1.28 + i * 0.031, 0.189, 0.44, 0.009, coal, k.rubber)
    g.box(-0.226, 1.628, 0.202, 0.058, 0.168, 0.042, bronze, k.steel)
    g.front(0.095, 1.945, 0.19, 0.191, 0.068, ivory, k.enamel)
  })
}
export function residue(g: Joinery) {
  g.detail(4, () => {
    leafFall(g)
    paper(g)
    packageRoom(g)
    service(g)
  })
}
