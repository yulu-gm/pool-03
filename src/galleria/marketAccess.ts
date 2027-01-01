import { Joinery, type V, k, PI, sin, cos } from './kit.ts'
import { alley, invert, lobby, lowerRuns, riser, west } from './marketPlan.ts'
import { handrail } from './structure.ts'
import { wicket } from './marketDetails.ts'
import { stripLight } from './tube.ts'

const tile = 0xc3bfa8,
  nickel = 0x918f80,
  grey = 0x77756d,
  rubber = 0x343434
const semi = 1.6

export function wallAd(g: Joinery, key: string, w: number, h: number) {
  g.detail(8, () => {
    g.box(0, 0, 0.014, w - 0.006, h - 0.006, 0.028, 0x5d5545, k.steel, 61)
    g.sign(key, 0, 0, 0.032, w - 0.065, h - 0.065, 412, 322, k.ink, 0xe3dfcd)
    for (const s of [-1, 1]) {
      g.box(0, (s * (h - 0.032)) / 2, 0.03, w, 0.032, 0.016, nickel, k.strike, 61)
      g.box((s * (w - 0.032)) / 2, 0, 0.031, 0.032, h - 0.064, 0.017, grey, k.steel, 61)
      for (const t of [-1, 1])
        g.front(s * (w * 0.5 - 0.016), t * (h * 0.5 - 0.049), 0.041, 0.009, 0.009, rubber, k.rubber)
    }
  })
}

// The landing rail returns through a half radius into each post. Keep the
// centreline at a constant height above the front edge of a tread.
function halfRail(g: Joinery, side: number, len: number, drop: number, apron: boolean) {
  const x = side * (semi - 0.162),
    h = 0.907,
    span = 0.266,
    end = len + span
  const foot = (z: number) => -drop * Math.min(1, Math.max(0, z / len))
  const pipe = (a: V, b: V, r = 0.033) => g.rod(a, b, r, nickel, k.steel, 10, r, false, true)
  const points: V[] = [
    [x, h, -span],
    [x, h, -0.083],
    [x, h - 0.012, 0.021],
    [x, h - drop + 0.036, len - 0.062],
    [x, h - drop, len + 0.049],
    [x, h - drop, end],
  ]

  for (const s of [-1, 1]) {
    const u = s < 0 ? -span : end,
      y = h + foot(u),
      radius = 0.084
    const bend: V[] = []
    for (let j = 1; j <= 5; j++) {
      const a = (j * PI) / 10
      const q: V = [x, y - radius + radius * cos(a), u + s * radius * sin(a)]
      bend.push(q)
    }
    bend.push([x, foot(u) + 0.02, u + s * radius])
    if (s < 0) points.unshift(...bend.reverse())
    else points.push(...bend)
    const p = points[s < 0 ? 0 : points.length - 1]
    g.lathe(
      x,
      p[2],
      [
        [foot(u) + 0.001, 0.073],
        [foot(u) + 0.012, 0.074],
        [foot(u) + 0.032, 0.042],
        [foot(u) + 0.045, 0.036],
      ],
      grey,
      k.steel,
      10,
    )
  }
  handrail(g, points, false, k.guide)
  const posts = Math.ceil(len / 0.994)
  for (let j = 1; j < posts; j++) {
    const z = (j * len) / posts
    pipe([x, foot(z) - riser - 0.061, z], [x, h + foot(z) - 0.021, z], 0.022)
    g.rod([x, h + foot(z) - 0.076, z], [x, h + foot(z) - 0.023, z], 0.027, grey, k.steel, 8)
  }
  if (apron) {
    for (let i = 1; i < 11; i++) {
      const z = (len * i) / 11
      g.rod([x, foot(z) + 0.127, z], [x, h + foot(z) - 0.03, z], 0.009, grey, k.steel, 6)
    }
    pipe([x, 0.155, 0], [x, 0.155 - drop, len], 0.021)
  }
  // A pitched tile curb and its cap follow the entire flight.
  const a = side * (semi - 0.05),
    b = side * (semi - 0.24)
  const v = (t: number, y: number, upper: boolean): V => [t, y - (upper ? 0 : drop), upper ? 0 : len]
  const slope = [v(a, 0.145, true), v(b, 0.145, true), v(b, 0.145, false), v(a, 0.145, false)]
  const edge = [v(b, 0.145, true), v(b, -0.194, true), v(b, -0.194, false), v(b, 0.145, false)]
  if (side < 0) {
    slope.reverse()
    edge.reverse()
  }
  g.panel(slope[0], slope[1], slope[2], slope[3], 0x827f72, k.terrazzo)
  g.panel(edge[0], edge[1], edge[2], edge[3], 0xa5a792, k.subwayTile)
  for (const t of [0, 1]) {
    const mid = 0.5 * (a + b)
    g.box(mid, 0.071 - drop * t, t ? len + 0.033 : -0.033, 0.19, 0.142, 0.067, 0x858578, k.terrazzo, 31)
  }
}

function descending(g: Joinery, t: (typeof lowerRuns)[number]) {
  const run = t.end - t.begin,
    d = run / t.steps,
    drop = riser * t.steps
  g.place(t.across ? t.begin : -35, t.y, t.across ? alley : t.begin, t.across ? PI / 2 : 0, () => {
    g.detail(18, () => {
      for (let j = 0; j < t.steps; j++) {
        const y = -riser * (j + 1),
          a = j * d,
          b = (j + 1) * d
        g.front(0, y + riser / 2, a, 2 * semi, riser, 0x807e70, k.terrazzo)
        g.flat(-semi, semi, a, b, y, 0x9d9884, k.terrazzo)
        g.box(0, y + 0.001, b - 0.026, 2.71, 0.012, 0.054, 0x645e4f, k.strike)
        for (const z of [b - 0.033, b - 0.015])
          g.flat(-1.351, 1.351, z - 0.004, z + 0.004, y + 0.0085, rubber, k.rubber)
      }
    })
    g.detail(6, () => {
      for (const s of [-1, 1]) halfRail(g, s, run, drop, t.across)
    })
  })
}

// From the payphone the stairs descend south, then turn onto the axis of
// the market. Each downstand closes the full difference in ceiling height.
export function westStairs(g: Joinery) {
  g.group('underpass')
  const left = -36.6,
    right = -33.4,
    third = alley - semi,
    end = alley + semi
  const landing = -12 * riser
  for (const t of lowerRuns) descending(g, t)
  for (const [a, b, y] of [
    [5.6, 8.28, 0],
    [11.88, 14.3, landing],
    [16.7, end, lobby],
  ])
    g.flat(left, right, a, b, y, 0x929385, k.terrazzo)
  const roof = -0.414
  const concrete = 0x948f81
  for (const [a, b, y] of [
    [5.6, 12, 2.68],
    [12, 17.6, 0.95],
    [17.6, end, roof],
  ])
    g.flat(left, right, a, b, y, concrete, k.formwork, true)
  g.flat(right, west, third, end, roof, concrete, k.formwork, true)
  g.wall(-35, 1.815, 12, 3.2, 1.73, PI, concrete, k.formwork)
  g.wall(-35, (0.95 + roof) / 2, 17.6, 3.2, 0.95 - roof, PI, concrete, k.formwork)
  // Thin joints in the glazed ceramic survive the fall-off along the wall.
  for (const s of [-1, 1]) {
    const z = s < 0 ? end : third
    for (const [a, b, y, h] of [
      [5.6, 12, landing - 0.24, 2.68],
      [12, 17.6, lobby - 0.12, 0.95],
      [17.6, z, lobby - 0.14, roof],
    ])
      g.wall(-35 + s * semi, (y + h) / 2, (a + b) / 2, b - a, h - y, (-s * PI) / 2, tile, k.subwayTile)
    g.box(-35 + s * 1.588, lobby + 0.079, (17.61 + z) / 2, 0.034, 0.158, z - 17.63, grey, k.strike, 31)
    if (s > 0)
      g.wall(
        (right + west) / 2,
        (invert + roof) / 2,
        third,
        west - right,
        roof - invert,
        0,
        tile,
        k.subwayTile,
      )
    else
      g.wall((left + west) / 2, (invert + roof) / 2, end, west - left, roof - invert, PI, tile, k.subwayTile)
    const zz = s < 0 ? 22.153 : 19.62
    g.place(-35 + s * 1.599, lobby + 1.439, zz, (-s * PI) / 2, () =>
      wallAd(g, s < 0 ? 'marketShoes' : 'marketFilm', 1.644, 1.237),
    )
    for (const y of [lobby + 0.878, lobby + 0.971]) {
      const x = -35 + s * 1.544
      g.rod([x, y, 17.89], [x, y, 26.84], 0.024, grey, k.steel, 8, 0.024, true, true)
      for (let j = 0; j < 6; j++)
        g.box(x + s * 0.033, y, 18.053 + j * 1.693, 0.057, 0.032, 0.038, 0x636054, k.steel)
    }
  }
  wicket(g)
  g.place(-32.405, lobby + 1.32, third + 0.002, 0, () => wallAd(g, 'marketMobile', 1.428, 1.087))
  // Switchback wayfinding is on the blind wall, never floating across
  // the principal one-point perspective.
  g.place(-35.324, lobby + 1.562, end - 0.001, PI, () => {
    g.box(0, 0, 0.041, 1.599, 0.485, 0.079, 0x46544c, k.steel, 61)
    g.sign('subway', 0, 0, 0.086, 1.51, 0.414, 542, 158, k.ink)
  })
  g.place(-35, lobby + 1.394, 19.68, 0, () => {
    for (const x of [-1.42, 1.42]) {
      g.rod([x, 1.018, 0], [x, 1.579, 0], 0.012, nickel)
    }
    g.box(0, 0.87, 0, 3.172, 0.299, 0.101, 0x495248, k.steel)
    g.sign('garage', 0, 0.87, 0.054, 3.081, 0.248, 616, 56)
    g.place(0, 0.87, -0.054, PI, () => g.sign('marketway', 0, 0, 0, 3.081, 0.248, 616, 56))
  })
  // Continuous surface conduit crosses the drops in the slab.
  const feed: V[] = [
    [-35, 2.667, 5.68],
    [-35, 2.667, 11.962],
    [-35, 0.935, 11.962],
    [-35, 0.935, 17.562],
    [-35, roof - 0.012, 17.562],
    [-35, roof - 0.012, 30.52],
  ]
  for (let i = 1; i < feed.length; i++) g.rod(feed[i - 1], feed[i], 0.013, 0x666258, k.steel, 7, 0.013, true)
  for (const [i, [z, y, w]] of [
    [7.6, 2.68, 0.91],
    [13.81, 0.95, 0.862],
    [20.71, roof, 0.678],
    [25.742, roof, 0.587],
    [29.426, roof, 0.288],
  ].entries()) {
    stripLight(g, -35, y, z, false, w, i < 2 ? 0xcfebd9 : 0xa0e3d0, i === 2, true)
    for (const u of [-1, 1]) g.box(-35, y - 0.013, z + u * 0.724, 0.059, 0.027, 0.024, nickel, k.steel, 47)
  }
  stripLight(g, -31.866, roof, alley, true, 0.433, 0x8dddd0, false, true)
}
