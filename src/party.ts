import * as T from 'three'
import { type Kit, pi, black, steel, gold, ink, ivory, wood, red, dirX, dirZ, X, seeded } from './workshop'
import type { Plan, V } from './plan'
const palette = [0xc62f32, 0x007b99, 0xe49d29, 0x41916b, 0xbf3b21, 0xde6977, 0x325dab]
const scarlet = 0xe23432
const tau = pi * 2

export function decorate(k: Kit, item: Plan['sets'][number]) {
  const { kind, size: s } = item
  const { at, rect, bevel, cyl, ring, box, ball, rod, pipe, text, add } = k
  const rand = seeded(7356 + Math.floor(item.p[0] * 317 + item.p[2] * 41))
  const pick = () => palette[Math.floor(rand() * palette.length)]
  function balloon(x: number, y: number, z: number, top: number, color: number) {
    const dx = rand() * 0.27 - 0.135,
      dz = rand() * 0.224 - 0.112
    pipe(
      [
        [x, y, z],
        [x + dx * 0.72, y + (top - y) * 0.35, z + dz * 0.5],
        [x + dx, top - 0.255, z + dz],
      ],
      0.0039,
      ivory,
      10,
      7,
      4
    )
    const body = new T.SphereGeometry(1, 16, 13)
    const p = body.attributes.position
    for (let i = 0; i < p.count; i++) {
      const r = 0.94 + 0.175 * p.getY(i)
      p.setXYZ(i, p.getX(i) * r, p.getY(i), p.getZ(i) * r)
    }
    body.computeVertexNormals()
    add(body, [x + dx, top, z + dz], [0.211, 0.263, 0.211], color, 9)
    cyl([x + dx, top - 0.265, z + dz], 0.006, 0.032, color, 9, X, 0.024, 7)
  }
  function pastry(x: number, y: number, z: number, r: number) {
    cyl([x, y, z], r, 0.038, 0xfcdfc7, 22, X, r * 0.96, 12)
    ball([x, y + 0.047, z], [r * 0.778, 0.043, r * 0.802], 0xffecd8, 22, X, 8)
    ball([x, y + 0.078, z], [r * 0.356, 0.032, r * 0.367], 0xc82026, 22, X, 8)
  }
  function favor(x: number, y: number, z: number) {
    const c = pick()
    cyl([x, y + 0.122, z], 0.003, 0.244, c, 0, X, 0.108, 13)
    ring([x, y + 0.006, z], 0.103, 0.008, 0xefe0bb, 8, dirZ, 14, 5)
    ball([x, y + 0.245, z], [0.026, 0.026, 0.026], 0xfffbea, 8, X, 7)
    for (let j = 0; j < 2; j++)
      cyl([x, y + 0.069 + 0.063 * j, z], 0.077 - 0.027 * j, 0.014, ivory, 0, X, 0.084 - 0.027 * j, 12)
  }
  function place(x: number, z: number) {
    const y = 0.787
    const side = Math.sign(x)
    const c = pick()
    at([x, y, z], rand() * 0.15 - 0.074, () => {
      cyl([0, 0.005, 0], 0.158, 0.011, 0xfffee5, 0, X, 0.132, 18)
      ring([0, 0.016, 0], 0.149, 0.009, c, 0, dirZ, 18, 5)
      cyl([0, 0.014, 0], 0.122, 0.013, 0xbfa791)
      cyl([0, 0.022, 0], 0.121, 0.007, 0xfff5d7)
      if (rand() < 0.327) pastry(0.014, 0.05, -0.008, 0.066)
      const u = -side * 0.156,
        v = 0.203
      if (rand() > 0.124) {
        cyl([u, 0.077, v], 0.052, 0.154, c, 0, X, 0.04, 14)
        cyl([u, 0.154, v], 0.047, 0.003, ivory)
        cyl([u, 0.155, v], 0.044, 0.004, 0x503322)
        cyl([u, 0.105, v], 0.051, 0.029, ivory, 0, X, 0.049, 14)
        rod([u, 0.156, v], [u + 0.021, 0.247, v - 0.01], 0.004, 0xf8dd85)
      } else cyl([u, 0.058, v], 0.051, 0.154, c, 0, dirX, 0.039, 11)
      box([-0.007, 0.003, -0.217], [0.258, 0.007, 0.116], 0xd4d7b6, 8, [0, 0.133, 0])
      box([-0.011, 0.009, -0.212], [0.172, 0.008, 0.016], steel, 1)
      for (let j = 0; j < 3; j++) box([-0.102, 0.01, -0.231 + 0.013 * j], [0.033, 0.006, 0.007], steel, 1)
    })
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
      const wave = Math.cos(p) + 0.217 * Math.sin(p * 2) + 0.241 * Math.sin(0.311 * p)
      v.setXYZ(i, x, y + hem * Math.sin(p * 0.25) * f * f, depth * (0.36 + 0.64 * f) * (1.74 + wave))
    }
    g.computeVertexNormals()
    add(g, X, [1, 1, 1], color, 21)
    g.dispose()
  }
  switch (kind) {
    case 'chair': {
      const c = pick()
      for (let x of [-0.181, 0.181])
        for (let z of [-0.168, 0.168]) {
          rod([x * 1.139, 0.017, z * 1.184], [x, 0.447, z], 0.0145, steel, 1)
          cyl([x * 1.139, 0.018, z * 1.184], 0.021, 0.036, black, 6, X, 0.021, 7)
        }
      bevel([0, 0.438, 0], [0.441, 0.066, 0.43], c, 0, 0.024)
      for (let x of [-0.18, 0.18]) rod([x, 0.44, -0.169], [x, 0.823, -0.231], 0.018, steel, 1)
      bevel([0, 0.758, -0.202], [0.444, 0.196, 0.043], c, 0, 0.019, [-0.133, 0, 0])
      for (let x of [-0.179, 0.179]) cyl([x, 0.759, -0.171], 0.012, 0.014, steel, 1, dirZ, 0.012, 7)
      if (rand() < 0.149) balloon(0.18, 0.77, -0.179, 1.996 + rand() * 0.832, pick())
      break
    }
    case 'partyTable': {
      const half = s / 2
      for (const a of [-1, 1]) {
        at([a * 0.76, 0.436, 0], (a * pi) / 2, () => cloth(s, 0.684, 0xf1d8bb, 37, 0.023, 0.011))
        at([0, 0.436, a * half], a === 1 ? 0 : pi, () => cloth(1.55, 0.684, 0xf1d8bb, 9, 0.023, 0.011))
      }
      bevel([0, 0.765, 0], [1.566, 0.039, s + 0.094], 0xfff1ce, 8, 0.013)
      for (let t of [-0.179, 0.179]) box([t, 0.786, 0], [0.036, 0.004, s], red, 8)
      for (let i = 0; i < 7; i++)
        for (let side of [-1, 1]) place(side * (0.478 + rand() * 0.063), (i - 3) * 0.99 + rand() * 0.062)
      for (let i = 0; i < 4; i++) {
        favor(rand() * 0.134, 0.789, -3.146 + 1.83 * i)
        if (i % 2 === 0) balloon(0.016, 0.785, -2.674 + 1.94 * i, 2.059 + rand() * 0.554, scarlet)
      }
      for (let i = 0; i < 125; i++)
        box([(rand() - 0.5) * 1.364, 0.789, (rand() - 0.5) * s], [0.027, 0.003, 0.012], pick(), 0, [
          0,
          rand() * pi,
          0,
        ])
      break
    }
    case 'cake': {
      bevel([0, -0.154, 0], [1.182, 0.051, 1.182], 0xf2c9a1, 8)
      for (let i = 0; i < 4; i++)
        at([0, -0.488, 0], i * pi * 0.5, () =>
          at([0, 0, 0.553], 0, () => cloth(1.148, 0.638, 0xc33746, 7, 0.027, 0.016))
        )
      cyl([0, -0.107, 0], 0.408, 0.025, gold, 14, X, 0.388, 42)
      cyl([0, -0.042, 0], 0.344, 0.122, 0xfad3b7, 22, X, 0.354, 42)
      cyl([0, 0.081, 0], 0.241, 0.144, 0xf8d8af, 22, X, 0.251, 41)
      for (const [r, y, n] of [
        [0.35, -0.083, 29],
        [0.334, 0.028, 24],
        [0.229, 0.156, 17],
      ]) {
        ring([0, y - 0.013, 0], r, 0.022, 0xd66372, 22, dirZ, 31)
        for (let j = 0; j < n; j++) {
          const a = (j * tau) / n,
            x = Math.cos(a) * r,
            z = Math.sin(a) * r
          ball([x, y, z], [0.034, 0.032, 0.034], 0xffefd8, 22, X, 7)
          if (j % 2 === 0 && y > 0) ball([x, y + 0.029, z], [0.022, 0.027, 0.022], 0xcc2c25, 22, X, 8)
        }
      }
      for (let i = 0; i < 7; i++) {
        const a = (i * tau) / 7,
          x = 0.124 * Math.cos(a),
          z = 0.124 * Math.sin(a)
        cyl([x, 0.229, z], 0.009, 0.139, palette[i], 23, X, 0.009, 9)
        cyl([x, 0.303, z], 0.003, 0.022, black, 0, X, 0.003, 5)
        ball([x, 0.333, z], [0.012, 0.028, 0.012], [6, 2.27, 0.33], 13, X, 8)
      }
      break
    }
    case 'partyPost': {
      for (let i = 0; i < 3; i++) {
        const a = (i * tau) / 3
        balloon(0.592 * Math.cos(a), 0.941, 0.6 * Math.sin(a), 2.32 + i * 0.461, pick())
      }
      break
    }
    case 'dais': {
      for (const a of [-1, 1]) {
        at([a * 3.764, 2.211, 0], 0, () => cloth(3.269, 3.547, 0x911e2b, 19, 0.148, 0.054))
        for (let i = 0; i < 5; i++) {
          const x = (3.079 + 0.29 * i) * a
          balloon(x, 0.55, 0.833 + rand() * 0.72, 2.059 + rand() * 1.324, pick())
        }
        box([a * 4.57, 0.923, 1.77], [0.676, 0.94, 0.653], ink, 6)
        for (const h of [0.756, 1.146]) {
          cyl([a * 4.57, h, 2.107], 0.169, 0.021, 0x4a4749, 1, dirZ)
          cyl([a * 4.57, h, 2.123], 0.142, 0.021, 0x161616, 0, dirZ)
          ball([a * 4.57, h, 2.123], [0.057, 0.057, 0.021], black, 6)
        }
      }
      at([0, 3.613, 0.133], 0, () => cloth(10.863, 0.938, 0x911d2c, 44, 0.128, 0.079))
      rect([0, 2.059, 0.046], 4.892, 2.894, 0x1e5768)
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
      for (let i = 0; i < 29; i++) {
        const a = (i * tau) / 29
        ball(
          [1.969 * Math.cos(a), 2.103 + Math.sin(a) * 1.064, 0.09],
          [0.043, 0.043, 0.022],
          [1.518, 0.571, 0.063],
          5,
          X,
          6
        )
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
      for (let i = 0; i < 4; i++) {
        const x = 0.26 * (i % 2 ? 1 : -1),
          y = 0.2 + (i >> 1) * 0.397
        box([x, y, 0], [0.476, 0.394, 0.521], pick())
        const c = pick()
        box([x, y, 0], [0.052, 0.402, 0.528], c)
        box([x, y, 0], [0.484, 0.407, 0.053], c)
        if (i > 1)
          for (let sign of [-1, 1]) ring([x + sign * 0.056, y + 0.247, 0], 0.062, 0.014, c, 8, X, 11, 5)
      }
      break
    }
  }
}
