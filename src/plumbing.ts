import * as T from 'three'
import { type Plan, type V } from './plan'
import { type Kit, up, X, steel, black, ink, pi, dirZ } from './workshop'
import { graphic, circle, type, line, stain } from './print'
import { screw } from './hardware'

const tau = pi * 2
const nickel = 0xadb8b8
function button(hot: boolean) {
  return graphic('tap' + hot, 84, 84, (g, w, h) => {
    circle(g, hot ? '#b32719' : '#1c5488', 42, 42, 41)
    type(g, hot ? 'H' : 'C', 42, 37, 48, '#f3e9dc')
    type(g, hot ? 'HOT' : 'COLD', 42, 63, 11, '#f3e9dc')
    stain(g, w, h, 0.142)
  })
}
const mixer = graphic('mixer', 142, 62, (g) => {
  type(g, 'SERIES  04', 71, 21, 20, '#293e43')
  type(g, 'THERMOSTATIC', 71, 43, 14, '#293e43')
  line(g, '#3e5657', 2, 5, 31, 137, 31)
})
function shower(k: Kit, first: boolean) {
  const { box, pipe, cyl, shell, ring, at, shade } = k
  const mounting = -0.6594
  k.receive([0, 1.48, mounting], 1.722, 1.878, X, 139, 0.855, 0.475, 0.209)
  for (const dir of [-1, 1]) {
    at([dir * 0.093, 0.97, -0.466], 0, () => {
      ring([0, 0, -0.172], 0.054, 0.004, black, 6, X, 19, 4)
      ring([0, 0, -0.084], 0.038, 0.006, 0x414f53, 7, X, 18, 5)
      ring([0, 0, -0.013], 0.0348, 0.0037, nickel, 1, X, 26, 6)
      for (let i = 0; i < 19; i++) {
        const a = (i * tau) / 19
        box([0.036 * Math.cos(a), 0.036 * Math.sin(a), -0.048], [0.00343, 0.00472, 0.055], 0xbfc4ba, 26, [
          0,
          0,
          a,
        ])
      }
      ring([0, 0, 0.0007], 0.0175, 0.0028, 0xd9d7bd, 1, X, 20, 6)
      k.print(button(dir < 0), [0, 0, 0.0012], 0.0313, 0.0313, [0, 0, 0.088 * dir])
      for (let i = -3; i < 4; i++) {
        const a = i * 0.393
        box(
          [0.024 * Math.sin(a), 0.024 * Math.cos(a), -0.0024],
          [0.0016, i === 0 ? 0.008 : 0.004, 0.001],
          ink,
          6,
          [0, 0, -a]
        )
      }
    })
  }
  const socket = 0x717e7b
  k.shell(
    [-0.204, 1.056, mounting],
    [
      [0.132, 0.062, 0.004, 0],
      [0.129, 0.06, 0.004, 0.004],
    ],
    0xb4b59d,
    52,
    X,
    2
  )
  k.print(mixer, [-0.204, 1.056, mounting + 0.0043], 0.104, 0.047)
  for (const x of [-0.261, -0.147]) screw(k, [x, 1.056, mounting + 0.0042], 0.0036, nickel)
  cyl([0, 1.064, -0.504], 0.022, 0.032, socket, 1)
  ring([0, 1.078, -0.504], 0.021, 0.0027, nickel, 1, up, 18, 5)
  cyl([0, 2.119, -0.086], 0.024, 0.022, socket, 1, [-0.247, 0, 0], 0.021, 8)
  const face: V = [pi * 0.5 - 0.25, 0, 0]
  at([0, 2.046, -0.066], face, () => {
    ring([0, 0, -0.009], 0.084, 0.0047, 0xb3b7b4, 1, X, 36, 6)
    ring([0, 0, -0.002], 0.0735, 0.0024, socket, 7, X, 36, 5)
    screw(k, [0, 0, -0.0008], 0.007, nickel, X, true)
    for (const [r, n] of [
      [0.019, 8],
      [0.036, 12],
      [0.051, 16],
      [0.066, 20],
    ]) {
      for (let j = 0; j < n; j++) {
        const a = (j * tau) / n
        ring([r * Math.sin(a), r * Math.cos(a), -0.00017], 0.00304, 0.00094, 0x838b80, 7, X, 7, 3)
      }
    }
  })
  for (const y of [1.16, 2.014]) {
    for (const side of [-1, 1]) screw(k, [side * 0.026, y, -0.645], 0.0045, nickel)
    ring([0, y, -0.65], 0.04, 0.0029, 0x586262, 6, X, 21, 4)
  }
  // A wall hung wire tray. The rim of the enamel soap rests inside it.
  at([0.471, 1.185, -0.66], 0, () => {
    for (const x of [-0.079, 0.079]) {
      shell(
        [x, 0.045, 0],
        [
          [0.045, 0.084, 0.011, -0.001],
          [0.043, 0.078, 0.009, 0.008],
        ],
        nickel,
        52,
        X,
        2
      )
      for (const y of [0.016, 0.074]) screw(k, [x, y, 0.008], 0.0047, steel, X, true)
      k.rod([x, 0.041, 0], [x, 0.041, 0.024], 0.007, nickel, 1)
    }
    for (const y of [0, 0.041]) {
      pipe(
        [
          [-0.079, y, 0.019],
          [-0.114, y, 0.021],
          [-0.128, y, 0.047],
          [-0.129, y, 0.124],
          [-0.112, y, 0.145],
          [0.111, y, 0.145],
          [0.129, y, 0.124],
          [0.129, y, 0.043],
          [0.114, y, 0.019],
          [0.079, y, 0.019],
          [-0.079, y, 0.019],
        ],
        0.005,
        nickel,
        1,
        36,
        6
      )
    }
    for (let j = -5; j <= 5; j++)
      at([j * 0.021, 0, 0], 0, () => {
        pipe(
          [
            [0, 0.042, 0.02],
            [0, 0.007, 0.021],
            [0, 0, 0.044],
            [0, 0, 0.119],
            [0, 0.009, 0.144],
            [0, 0.041, 0.145],
          ],
          0.0026,
          nickel,
          1,
          10,
          5
        )
      })
    if (first) {
      at([-0.029, 0.003, 0.078], -0.153, () => {
        shell(
          X,
          [
            [0.098, 0.055, 0.025, 0],
            [0.116, 0.066, 0.031, 0.008],
            [0.112, 0.064, 0.031, 0.022],
            [0.089, 0.047, 0.022, 0.03],
          ],
          0xd9c697,
          17,
          up,
          5
        )
        k.print(
          graphic('soap', 128, 57, (g, w, h) => {
            type(g, 'SAVON', w * 0.5, h * 0.5, 31, '#a9926b', 112, 'bold serif')
          }),
          [0, 0.0305, 0],
          0.072,
          0.033,
          up
        )
      })
    }
  })
  // Give the drain a pressed lip and a sealing joint at the tile cut.
  for (const side of [-1, 1]) {
    box([side * 0.082, 0.0028, 0.184], [0.003, 0.002, 0.167], steel, 1)
    box([0, 0.0028, 0.184 + side * 0.082], [0.167, 0.002, 0.003], steel, 1)
  }
  shade([0, 0.00067, 0.184], 0.164, 0.164, 0.021, 0.536, up, 0.02)
}

function letterArc(angle: number, span: number, s: number) {
  const g = new T.PlaneGeometry(1, 1, 31, 8)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i),
      v = p.getY(i)
    const a = angle - u * span
    const r = (0.316 + 0.0831 * Math.sin(v * 0.781)) * s
    p.setXYZ(i, Math.cos(a) * r, Math.sin(a) * r, s * (0.124 + 0.0831 * Math.cos(v * 0.781)))
  }
  g.computeVertexNormals()
  return g
}
function buoy(k: Kit, o: Plan['prop'][number]) {
  const s = o.size,
    code = o.p[2] > 12 ? '04' : o.p[2] < -30 ? '01' : o.p[2] < -9 ? '02' : '03'
  const { at, ring, box, pipe } = k
  const geom = letterArc(pi / 2, 0.915, s)
  const seal = graphic('ring-' + code, 368, 74, (g, w, h) => {
    type(g, 'P O O L    •    ' + code, w / 2, 36, 51, '#302c26', 327, 'bold sans-serif')
    stain(g, w, h, 0.332)
    g.globalCompositeOperation = 'destination-out'
    for (let i = 1; i <= 70; i++)
      line(
        g,
        '#ffffff',
        0.36 + (i % 3),
        (i * 437) % w,
        (i * 913) % h,
        ((i * 437) % w) + 6.3,
        ((i * 913) % h) - 3.1
      )
  })
  k.wrap(seal, geom, X, [1, 1, 1])
  geom.dispose()
  // Retaining straps, crimped loops and bolted stainless hooks.
  for (let i = 0; i < 4; i++) {
    const a = pi * 0.25 + (i * pi) / 2
    at(X, [0, 0, a - pi * 0.5], () => {
      box([0, 0.399 * s, 0.124 * s], [0.059 * s, 0.006, 0.041 * s], 0xdad2b8, 8)
      for (const b of [-1, 1]) {
        ring(
          [0.025 * b * s, 0.397 * s, 0.124 * s],
          0.013 * s,
          0.0038 * s,
          0xa89b72,
          8,
          [0, pi * 0.5, 0],
          11,
          5
        )
        const arc = new T.TorusGeometry(0.316 * s, 0.087 * s, 13, 2, 0.007)
        k.add(arc, [0, 0, 0.124 * s], [1, 1, 1], 0xaa9d87, 8, [0, 0, pi * 0.5 + b * 0.154])
        arc.dispose()
      }
    })
  }
  for (const x of [-0.051, 0.051]) screw(k, [x * s, 0.222 * s, 0.073 * s], 0.009, steel, X, true)
  pipe(
    [
      [0, 0.237 * s, 0.05 * s],
      [0, 0.206 * s, 0.106 * s],
      [0, 0.201 * s, 0.148 * s],
      [0, 0.22 * s, 0.203 * s],
      [0, 0.265 * s, 0.215 * s],
    ],
    0.013 * s,
    nickel,
    1,
    16,
    9
  )
  k.cyl([0, 0.26 * s, 0.214 * s], 0.015 * s, 0.042 * s, 0x344143, 6)
}

export const wetProps = ['shower', 'ring', 'exit', 'clerestory']
export function plumbing(k: Kit, o: Plan['prop'][number]) {
  const { box } = k
  if (o.kind === 'shower') shower(k, o.p[2] < 20)
  if (o.kind === 'ring') buoy(k, o)
  if (o.kind === 'exit') {
    for (const side of [-1, 1])
      k.at(X, side === 1 ? 0 : pi, () => {
        for (const x of [-0.262, 0.262])
          for (const y of [-0.126, 0.126]) screw(k, [x, y, 0.042], 0.0052, steel)
        box([0, 0.126, 0.043], [0.511, 0.007, 0.004], 0xa3a89b, 26)
        box([0, -0.126, 0.043], [0.511, 0.007, 0.004], 0x333e39, 26)
        k.cyl([0.23, -0.132, 0.048], 0.0048, 0.004, [0.029, 0.458, 0.114], 5, dirZ, 0.0048, 8)
      })
    k.pipe(
      [
        [0, 0.146, 0],
        [-0.043, 0.191, 0.004],
        [-0.016, 0.309, -0.01],
        [0, 0.357, -0.008],
      ],
      0.0053,
      black,
      6,
      9,
      5
    )
  }
  if (o.kind === 'clerestory') {
    for (const x of [-1, 1])
      for (const y of [1.92, 4.38])
        for (const dx of [-0.919, 0.919])
          box([x + dx, y, 0.091], [0.012, y < 2 ? 3.71 : 0.824, 0.03], 0x444643, 6)
    for (const x of [-1.91, -1, 0, 1, 1.91]) screw(k, [x, 0.042, 0.094], 0.011)
  }
}
