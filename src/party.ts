import { skirt } from './upholstery'
import { loudspeaker, marquee, gifts } from './stage'
import { place, chair } from './banquet'
import { birthdayCake } from './bakery'
import * as T from 'three'
import { type Kit, pi, steel, gold, ink, ivory, red, dirZ, X, seeded } from './workshop'
import type { Plan, V } from './plan'
const palette = [0xc62f32, 0x007b99, 0xe49d29, 0x41916b, 0xbf3b21, 0xde6977, 0x325dab]
const scarlet = 0xe23432
const tau = pi * 2

export function decorate(k: Kit, item: Plan['sets'][number]) {
  const { kind, size: s } = item
  const { at, rect, bevel, cyl, ring, box, ball, rod, pipe, text, add } = k
  const rand = seeded(7356 + Math.floor(item.p[0] * 317 + item.p[2] * 41))
  const pick = () => palette[Math.floor(rand() * palette.length)]
  function balloon(x: number, y: number, z: number, top: number, color: number, cx = x, cz = z) {
    const dx = rand() * 0.27 - 0.135,
      dz = rand() * 0.224 - 0.112
    const ex = cx + dx,
      ez = cz + dz
    pipe(
      [
        [x, y, z],
        [x + (ex - x) * 0.369, y + (top - y) * 0.35, z + (ez - z) * 0.336],
        [ex, top - 0.255, ez],
      ],
      0.00216,
      ivory,
      10,
      9,
      5
    )
    const body = new T.SphereGeometry(1, 16, 13)
    const p = body.attributes.position
    for (let i = 0; i < p.count; i++) {
      const r = 0.94 + 0.175 * p.getY(i)
      p.setXYZ(i, p.getX(i) * r, p.getY(i), p.getZ(i) * r)
    }
    body.computeVertexNormals()
    add(body, [ex, top, ez], [0.211, 0.263, 0.211], color, 9)
    body.dispose()
    cyl([ex, top - 0.269, ez], 0.009, 0.037, color, 9, X, 0.021, 9)
    ball([ex, top - 0.261, ez], [0.016, 0.014, 0.017], color, 9, X, 8)
    ring([ex, top - 0.285, ez], 0.019, 0.003, color, 9, dirZ, 8, 5)
  }
  function weight(x: number, y: number, z: number) {
    k.lathe(
      [x, y, z],
      [
        [0, 0],
        [0.043, 0],
        [0.046, 0.006],
        [0.042, 0.018],
        [0.025, 0.029],
        [0.015, 0.031],
        [0, 0.032],
      ],
      gold,
      46,
      X,
      15
    )
    k.ring([x, y + 0.036, z], 0.01, 0.0024, 0x50362a, 14, X, 13, 4)
    k.shade([x, y + 0.00038, z], 0.097, 0.097, 0.031, 0.732, [-pi / 2, 0, 0], 1)
  }
  function favor(x: number, y: number, z: number) {
    const c = pick()
    cyl([x, y + 0.122, z], 0.003, 0.244, c, 0, X, 0.108, 13)
    ring([x, y + 0.006, z], 0.103, 0.008, 0xefe0bb, 8, dirZ, 14, 5)
    ball([x, y + 0.245, z], [0.026, 0.026, 0.026], 0xfffbea, 8, X, 7)
    for (let j = 0; j < 2; j++)
      cyl([x, y + 0.069 + 0.063 * j, z], 0.077 - 0.027 * j, 0.014, ivory, 0, X, 0.084 - 0.027 * j, 12)
  }
  // Pleated cloth drapes, with a scalloped lower edge, wrap the two tables.
  function cloth(span: number, height: number, color: number, folds: number, depth: number, hem = 0.035) {
    const g = new T.PlaneGeometry(span, height, folds * 7, 6)
    const v = g.attributes.position
    for (let i = 0; i < v.count; i++) {
      const x = v.getX(i),
        y = v.getY(i),
        p = (x * tau * folds) / span
      const f = 0.5 - y / height
      const phase =
        p +
        0.284 * Math.sin(0.287 * p) +
        0.32 * Math.sin(0.176 * p + f) +
        0.153 * Math.cos(f * 6.17 + p * 0.39)
      const wave =
        (Math.cos(phase) + 0.217 * Math.sin(phase * 2) + 0.241 * Math.sin(0.311 * p)) *
        (1 + 0.216 * Math.sin(0.53 * p + f))
      v.setXYZ(i, x, y + hem * Math.sin(p * 0.25) * f * f, depth * (0.36 + 0.64 * f) * (1.74 + wave))
    }
    g.computeVertexNormals()
    add(g, X, [1, 1, 1], color, 21)
    g.dispose()
  }
  switch (kind) {
    case 'chair': {
      const c = pick()
      chair(k, c)
      if (rand() < 0.149) balloon(0.18, 0.823, -0.217, 1.996 + rand() * 0.832, pick())
      break
    }
    case 'partyTable': {
      skirt(k, 0.76, s / 2, 0.763, 0, 0xf1d8bb)
      bevel([0, 0.765, 0], [1.566, 0.039, s + 0.094], 0xfff1ce, 8, 0.013)
      k.receive([0, 0.7849, 0], 1.528, s + 0.057, [-pi / 2, 0, 0], 145, 0.952, 0.367)
      for (const side of [-1, 1])
        for (let t of [0.141, 0.176, 0.213])
          box([side * t, 0.78494, 0], [t === 0.176 ? 0.04 : 0.006, 0.0009, s + 0.04], red, 8)
      for (let i = 0; i < 7; i++)
        for (let side of [-1, 1])
          place(k, side * (0.485 + rand() * 0.037), (i - 3) * 0.99 + rand() * 0.062, pick(), rand)
      for (let i = 0; i < 4; i++) {
        favor(rand() * 0.134, 0.78494, -3.146 + 1.83 * i)
        if (i % 2 === 0) {
          const z = -2.674 + 1.94 * i
          weight(0.016, 0.785, z)
          balloon(0.016, 0.829, z, 2.059 + rand() * 0.554, scarlet)
        }
      }
      for (let i = 0; i < 125; i++)
        box([(rand() - 0.5) * 1.364, 0.78542, (rand() - 0.5) * s], [0.027, 0.0007, 0.012], pick(), 0, [
          0,
          rand() * pi,
          0,
        ])
      break
    }
    case 'cake': {
      bevel([0, -0.154, 0], [1.182, 0.051, 1.182], 0xf2c9a1, 8)
      skirt(k, 0.56, 0.56, -0.157, -item.p[1], 0xc33746)
      birthdayCake(k, rand)
      break
    }
    case 'partyPost': {
      for (let i = 0; i < 3; i++) {
        const a = (i * tau) / 3
        const x = 0.592 * Math.cos(a),
          z = 0.6 * Math.sin(a),
          f = 0.282 / Math.max(Math.abs(x), Math.abs(z))
        const px = x * f,
          pz = z * f
        at([px, 0.941, pz], i === 0 ? pi * 0.5 : i === 1 ? 0 : pi, () => {
          box([0, 0, -0.002], [0.035, 0.097, 0.011], 0xceae7c, 29, [0, 0, 0.121])
          ring([0, 0.013, 0.008], 0.012, 0.003, 0xa58051, 14, [0, pi / 2, 0], 11, 4)
          cyl([0, 0.016, 0.004], 0.006, 0.014, steel, 1, dirZ, 0.006, 8)
        })
        balloon(px + 0.012 * Math.cos(a), 0.961, pz + 0.012 * Math.sin(a), 2.32 + i * 0.461, pick(), x, z)
      }
      break
    }
    case 'dais': {
      for (const a of [-1, 1]) {
        at([a * 3.764, 2.211, 0], 0, () => cloth(3.269, 3.547, 0x911e2b, 19, 0.148, 0.054))
        at([a * 3.246, 2.204, 1.44], 0, () => cloth(2.674, 3.511, 0x6e1722, 15, 0.069, 0.028))
        at([a * 3.768, 2.225, 1.563], 0, () => cloth(1.626, 3.512, 0x881724, 11, 0.052, 0.017))
        for (let i = 0; i < 5; i++) {
          const x = (3.272 + 0.259 * i) * a
          const z = i > 2 ? 0.436 + rand() * 0.683 : 1.821 + rand() * 0.209
          weight(x, 0.453, z)
          balloon(x, 0.497, z, 2.059 + rand() * 1.324, pick())
        }
        loudspeaker(k, a)
      }
      at([0, 3.613, 0.133], 0, () => cloth(10.863, 0.938, 0x911d2c, 44, 0.128, 0.079))
      marquee(k)
      for (const [j, word] of ['HAPPY', 'BIRTHDAY'].entries()) {
        for (let i = 0; i < word.length; i++) {
          const x = (i - (word.length - 1) / 2) * 0.49
          const y = 2.643 - 0.772 * j - 0.127 * x * x
          const rotate: V = [0, 0, -x * 0.169 + 0.11 * (rand() - 0.5)]
          text(word[i], [x + 0.021, y - 0.03, 0.071], 0.46, 0.691, ink, 3, 'sans-serif', rotate)
          text(
            word[i],
            [x, y, 0.08],
            0.46,
            0.691,
            [0xffcf68, 0x68d6ff, 0xff8d88, 0x99dc8f, 0xffb64b][(i + j) % 5],
            4,
            'sans-serif',
            rotate
          )
        }
      }
      at([0, 0.258, 2.32], 0, () => cloth(10.891, 0.43, 0x982832, 51, 0.042, 0.011))
      break
    }
    case 'party': {
      for (let j = 0; j < 5; j++) {
        const z = -6.976 + j * 3.146,
          slant = j % 2 ? 1.643 : -1.267
        const point = (f: number): V => [
          -9.984 + 19.416 * f,
          3.974 - 0.673 * Math.sin(f * 2 * pi) ** 2,
          z + slant * (f - 0.5),
        ]
        pipe(
          Array.from({ length: 38 }, (_, i) => point(i / 37)),
          0.0061,
          ivory,
          8,
          57,
          5
        )
        for (let i = 0; i < 31; i++) {
          const f = (i + 0.5) / 31,
            p = point(f)
          const a = point(f - 0.013),
            b = point(f + 0.013),
            d: V = [p[0] + 0.044, p[1] - 0.53, p[2] + 0.076 * rand()]
          const geom = new T.BufferGeometry()
          geom.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...d, ...b, ...a, ...d], 3))
          geom.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1, 1, 0, 0, 0, 0.5, 1], 2))
          geom.computeVertexNormals()
          add(geom, X, [1, 1, 1], palette[(i + j * 4) % 7], 8)
          geom.dispose()
        }
        for (const f of [0.25, 0.75]) {
          const p = point(f)
          rod(p, [p[0], 4.18, p[2]], 0.004, ivory)
        }
      }
      for (let i = 0; i < 348; i++) {
        const x = rand() * 16.86 - 8.503,
          z = rand() * 14.3 - 7.04
        rect([x, 0.003, z], 0.019 + rand() * 0.04, 0.019, pick(), 0, [-pi / 2, 0, rand() * pi])
      }
      // A few stray balloons press into the suspended ceiling.
      for (let i = 0; i < 6; i++) {
        const x = -9 + rand() * 17.68,
          z = rand() * 12 - 6
        balloon(x, 2.833, z, 3.906, pick())
      }
      break
    }
    case 'gifts': {
      gifts(k, pick, rand)
      break
    }
  }
}
