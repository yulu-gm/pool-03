import { closedCounter, cooler, eastBulkhead, elbow } from './marketDetails.ts'
import { k, PI, Joinery } from './kit.ts'
import { alley, east, halfPier, invert, moduleWidth, north, shafts, pier, south, west } from './marketPlan.ts'
import { stripLight } from './tube.ts'
import { westStairs, wallAd } from './marketAccess.ts'
import { southFlight } from './southFlight.ts'

const H = 3.448
const concrete = 0x938e7b,
  dark = 0x373936,
  lining = 0xb5b49e,
  zinc = 0x88867b,
  oxide = 0x62473a

// The shutter recesses sit behind a continuous row of tiled returns.
// Direction and nominal bay width are shared by both sides of the street.
function shutters(g: Joinery, s: number, i: number) {
  const half = moduleWidth * 0.5,
    x = shafts[i] + half
  const tint = [0x6c6d61, 0x5e726a, 0x726951, 0x65615f, 0x5c685d, 0x686966][(i * 17 + s * 2 + 6) % 6]
  const old = (i * 3 + (s > 0 ? 3 : 0)) % 7
  g.place(x, 0, s < 0 ? north : south, s > 0 ? PI : 0, () => {
    const gap = old === 2 ? 0.176 : old === 0 ? 0.044 : 0.009
    g.detail(9, () => {
      g.box(0, 2.894, 0.104, moduleWidth, 0.817, 0.324, tint, k.formwork, 51)
      g.box(0, 2.47, 0.138, moduleWidth, 0.031, 0.297, zinc, k.steel, 3)
      const mesh = old === 5 || (old === 1 && s > 0)
      if (mesh) closedCounter(g, i, s)
      else {
        g.box(0, 1.27 + 0.5 * gap, 0.064, 3.816, 2.54 - gap, 0.051, tint, k.shutter, 15)
        g.box(0, gap + 0.033, 0.075, 3.813, 0.066, 0.073, 0x424845, k.steel, 45)
        g.front(0, gap + 0.035, 0.113, 0.173, 0.033, 0x807661, k.steel)
      }
      g.box(0, 0.022, 0.398, 3.797, 0.044, 0.322, 0x858570, k.terrazzo, 31)
      for (const a of [-1, 1]) {
        g.box(a * (half - 0.078), 1.226, 0.134, 0.156, 2.452, 0.298, lining, k.subwayTile, 15)
        g.box(a * (half - 0.173), 1.22, 0.104, 0.041, 2.44, 0.137, 0x53514a, k.steel, 15)
        if (!mesh) g.box(a * 1.619, 0.168 + gap, 0.127, 0.044, 0.126, 0.043, 0x3a3937, k.steel)
      }
      if (old !== 6) {
        g.box(0, 2.876, 0.301, 3.791, 0.55, 0.112, old < 2 ? 0x444244 : 0x596058, k.steel, 61)
        if (old !== 5)
          g.sign(
            'kiosk' + ((i * 5 + (s > 0 ? 2 : 0)) % 14),
            0,
            2.868,
            0.361,
            3.711,
            0.469,
            392,
            56,
            k.ink,
            0xddd4bb,
          )
        else {
          g.sign('shopGhost', 0, 2.878, 0.36, 3.72, 0.477, 438, 58, k.ink, 0xd2caac)
          for (const j of [-4, -1, 2, 3]) {
            g.box(j * 0.377, 2.905, 0.367, 0.017, 0.164, 0.024, 0x786859, k.steel, 61)
            g.front(j * 0.377, 2.949, 0.381, 0.004, 0.008, 0x392d27, k.rubber)
          }
        }
      }
      if (old === 2 || old === 4)
        g.sign('closedMarket', s * 0.908, 1.524, 0.096, 0.387, 0.28, 182, 128, k.ink)
    })
    const u = (i % 3 === 1 ? 0.87 : -0.81) * s
    // A surface riser into the shop behind the locked grille.
    if (old < 4) {
      g.box(u, 3.199, 0.251, 0.134, 0.094, 0.126, 0x71756e, k.steel)
      g.rod([u, 3.183, 0.264], [u, H, 0.264], 0.016, 0x676657, k.steel)
    }
  })
}

function column(g: Joinery, x: number, s: number, i: number) {
  const z = alley + s * pier
  g.place(x, 0, z, 0, () => {
    g.detail(16, () => {
      // Folded corner strips on the older four-sided tiled piers.
      const h = halfPier,
        cut = 0.015
      for (let j = 0; j < 4; j++)
        g.place(0, 0, 0, (j * PI) / 2, () => {
          g.front(0, 1.551, h, 2 * (h - cut), 2.91, 0xb4b7a4, k.pier)
          g.panel(
            [h - cut, 0.096, h],
            [h, 0.096, h - cut],
            [h, 3.006, h - cut],
            [h - cut, 3.006, h],
            0x898b7f,
            k.strike,
          )
        })
      g.box(0, 0.048, 0, 0.586, 0.096, 0.586, 0x726c5f, k.terrazzo, 31)
      g.box(0, 3.032, 0, 0.633, 0.052, 0.637, concrete, k.formwork, 47)
    })
    if ((i + (s < 0 ? 2 : 0)) % 6 === 2) {
      // Just the torn corner of an advertising frame on a few columns.
      g.place(-0.291, 1.666, 0, -PI / 2, () => {
        g.box(0, 0, 0.013, 0.43, 0.599, 0.027, tint(i), k.steel, 61)
        g.sign('poster' + ((2 * i + 3) % 11), 0, 0, 0.029, 0.398, 0.549, 208, 320, k.ink, 0xb4b496)
        for (const a of [-1, 1]) g.box(0, a * 0.285, 0.03, 0.413, 0.015, 0.007, 0x726859, k.steel, 61)
      })
    }
    if ((i + (s > 0 ? 4 : 0)) % 5 === 0) {
      g.rod([0.242, 0.018, s * 0.321], [0.242, 3.052, s * 0.321], 0.021, zinc, k.steel, 8)
      for (const y of [0.29, 2.502]) g.box(0.242, y, s * 0.319, 0.076, 0.028, 0.069, 0x5d6058, k.steel)
      g.box(0.216, 1.179, s * 0.34, 0.162, 0.247, 0.108, 0x736f60, k.enamel)
      g.wall(0.216, 1.189, s * 0.396, 0.106, 0.119, s < 0 ? PI : 0, 0x464843, k.rubber)
    }
  })
}
const tint = (i: number) => (i % 2 ? 0x736559 : 0x556056)

function headers(g: Joinery) {
  for (const [i, x] of shafts.entries()) {
    for (const s of [-1, 1]) column(g, x, s, i)
    // A support every bay, plus a shallow cast-in-place edge to each
    // side aisle. An actual recess keeps the strip sides in shadow.
    g.detail(9, () => {
      g.box(x, H - 0.195, alley, 0.486, 0.39, south - north, concrete, k.formwork, 47)
      for (const s of [-1, 1]) {
        const z = alley + s * pier
        if (i + 1 < shafts.length)
          g.box(
            x + moduleWidth / 2,
            H - 0.136,
            z,
            moduleWidth - 0.486,
            0.272,
            0.373,
            concrete,
            k.formwork,
            35,
          )
      }
    })
    const duct = alley + 1.446
    g.box(x, 2.789, duct, 0.066, 0.041, 0.832, 0x59564c, k.steel)
    for (const z of [duct - 0.371, duct + 0.371]) {
      g.rod([x, 2.75, z], [x, 3.063, z], 0.011, dark, k.steel, 6)
      g.box(x, 2.754, z, 0.042, 0.023, 0.045, zinc, k.steel)
    }
  }
  for (const [i, z] of [1.189, 1.382, 1.596, -1.732].entries()) {
    const r = [0.091, 0.046, 0.062, 0.041][i],
      t = alley + z,
      y = 2.809 + r
    g.rod(
      [west + 0.413, y, t],
      [east - 0.388, y, t],
      r,
      i === 2 ? 0x815744 : 0x62655b,
      k.steel,
      9,
      r,
      false,
      true,
    )
    for (const [x, d] of [
      [west + 0.413, -1],
      [east - 0.388, 1],
    ]) {
      elbow(g, x, y, t, r, d, H)
      const xe = x + d * 0.24
      g.rod([xe, H - 0.034, t], [xe, H - 0.002, t], r + 0.035, oxide, k.steel, 9, r + 0.035, true)
    }
    if (z < 0)
      for (const x of shafts) {
        g.rod([x, y, t], [x, 3.057, t], 0.014, 0x65564c, k.steel, 7)
        g.box(x, 2.788, t, 0.033, 0.039, 0.135, 0x716a61, k.steel)
      }
    for (let j = 0; j < shafts.length; j += 2) {
      const x = shafts[j] + (i === 1 ? 0.522 : 0.669)
      g.rod([x, y, t], [x + 0.075, y, t], r + 0.013, oxide, k.steel, 9, r + 0.013, true)
    }
  }
}

function ballast(g: Joinery) {
  for (let i = 0; i <= shafts.length; i++) {
    const x = shafts[0] + moduleWidth * (i - 0.5)
    const warm = i === 9
    const broken = i === 4 || i === 11
    // Every fitting has a distinct pair of end caps. One replacement
    // tube came from a warmer batch. The side aisles share fewer lamps.
    if (i === 0) stripLight(g, x - 0.134, H, alley, true, 0.737, 0x82d9cc, false, true)
    if (i < shafts.length)
      stripLight(
        g,
        shafts[i],
        H - 0.39,
        alley,
        true,
        broken ? 0.469 : 0.867,
        warm ? 0xb6c7b0 : 0x83d9cb,
        broken,
        i < 6,
      )
    for (const s of [-1, 1]) {
      if (s < 0 && i === 14) continue
      const on = (i + (s > 0 ? 2 : 0)) % 3 !== 1 && i < 14
      stripLight(
        g,
        x,
        H,
        alley + 4.062 * s,
        false,
        on ? 0.524 : 0,
        i % 5 === 3 ? 0xaddccc : 0x81cabc,
        i % 3 === 0,
        false,
      )
      const a = x + s * 0.035,
        b = i === 0 ? x + s * 0.967 : x + s * (moduleWidth * 0.5 - 0.259)
      g.rod([a, H - 0.012, alley], [b, H - 0.012, alley], 0.011, 0x716d5f, k.steel, 7)
      if (i > 0 || s > 0) g.box((a + b) * 0.5, H - 0.015, alley, 0.035, 0.03, 0.071, zinc, k.steel, 47)
    }
    if (i < shafts.length) {
      const u = shafts[i]
      for (const s of [-1, 1]) {
        g.rod([u + s * 0.253, 3.049, alley], [u + s * 0.253, H - 0.011, alley], 0.011, 0x646457, k.steel, 7)
        g.box(u + s * 0.255, 3.16, alley, 0.029, 0.036, 0.062, greyClip, k.steel)
      }
      g.rod([u - 0.25, 3.046, alley], [u + 0.25, 3.046, alley], 0.011, 0x5c5a51, k.steel)
    }
  }
}
const greyClip = 0x606259

function street(g: Joinery) {
  g.group('market')
  g.place(0, invert, 0, 0, () => {
    for (const [a, b, c] of [
      [west, 28, north],
      [28, 32, 23.7],
      [32, east, north],
    ]) {
      g.detail(16, () => g.flat(a, b, c, south, 0, 0x898a7e, k.terrazzo))
      g.detail(10, () => g.flat(a, b, c, south, H, concrete, k.formwork, true))
    }
    g.wall(west, H * 0.5, (north + 27.4) * 0.5, 27.4 - north, H, PI / 2, lining, k.subwayTile)
    g.wall(west, H * 0.5, (south + 30.6) * 0.5, south - 30.6, H, PI / 2, lining, k.subwayTile)
    g.wall(
      west,
      H + (-0.414 - invert - H) / 2,
      alley,
      3.2,
      -0.414 - invert - H,
      -PI / 2,
      concrete,
      k.formwork,
    )
    g.wall(east, H * 0.5, alley, south - north, H, -PI / 2, 0x988d73, k.subwayTile)
    g.front((west + 28) * 0.5, H * 0.5, north, 28 - west, H, lining, k.subwayTile)
    g.front((east + 32) * 0.5, H * 0.5, north, east - 32, H, lining, k.subwayTile)
    g.wall((west + east) * 0.5, H * 0.5, south, east - west, H, PI, lining, k.subwayTile)
    g.detail(6, () => {
      headers(g)
      ballast(g)
      eastBulkhead(g)
      cooler(g)
      stripLight(g, east - 2.216, H, alley, true, 0.496, 0x82c4bd, true, true)
      for (let j = 0; j < shafts.length - 1; j++) for (const s of [-1, 1]) shutters(g, s, j)
      for (const [x, z, angle, ad] of [
        [-29.942, north + 0.002, 0, 0],
        [26.602, north + 0.002, 0, 1],
        [east - 0.002, 26.118, -PI / 2, 2],
        [east - 0.002, 31.42, -PI / 2, 3],
      ])
        g.place(x, 1.49, z, angle, () =>
          wallAd(g, ['marketShoes', 'marketMobile', 'marketFilm', 'marketShoes'][ad], 1.811, 1.351),
        )
    })
  })
}
export function market(g: Joinery) {
  westStairs(g)
  street(g)
  southFlight(g)
}
