import { bunting, tableBalloons, stageBalloons, postBalloon, chairBalloon, remains } from './streamers'
import { skirt } from './upholstery'
import { loudspeaker, marquee, gifts } from './stage'
import { place, chair } from './banquet'
import { birthdayCake } from './bakery'
import * as T from 'three'
import { type Kit, pi, steel, ink, red, dirZ, X, seeded } from './workshop'
import type { Plan, V } from './plan'
const palette = [0xc62f32, 0x007b99, 0xe49d29, 0x41916b, 0xbf3b21, 0xde6977, 0x325dab]
const tau = pi * 2

export function decorate(k: Kit, item: Plan['sets'][number]) {
  const { kind, size: s } = item
  const { at, rect, bevel, cyl, ring, box, ball, rod, text, add } = k
  const rand = seeded(7356 + Math.floor(item.p[0] * 317 + item.p[2] * 41))
  const pick = () => palette[Math.floor(rand() * palette.length)]
  function favor(x: number, y: number, z: number) {
    // Folded paper hats. The two satin stripes follow the taper exactly,
    // including the overlap at the rear, so their edges never flash through.
    const c = new T.Color(pick()).lerp(new T.Color(0xc9ae84), 0.065).getHex()
    const r = (y: number) => 0.108 - (0.105 * y) / 0.244
    at([x, y, z], 0.27 + Math.sin(x * 134 + z * 5) * 1.721, () => {
      cyl([0, 0.122, 0], 0.003, 0.244, c, 29, X, 0.108, 24)
      ring([0, 0.004, 0], 0.106, 0.0038, 0xd0b590, 8, dirZ, 24, 5)
      for (const h of [0.068, 0.131]) {
        k.lathe(
          X,
          [
            [r(h - 0.006) + 0.0013, h - 0.006],
            [r(h + 0.006) + 0.0013, h + 0.006],
          ],
          0xe6d4ac,
          8,
          X,
          24
        )
      }
      rod([0, 0.003, -0.108], [0, 0.233, -0.009], 0.0018, 0x956c56, 29, 0.001, 5)
      // A few cut-paper tassels and the elastic left slack on the linen.
      ball([0, 0.245, 0], [0.017, 0.019, 0.018], 0xe2d4b7, 8, X, 8)
      for (let j = 0; j < 11; j++) {
        const a = j * 2.4,
          t = 0.016 + 0.012 * Math.cos(0.31 * j)
        rod(
          [0, 0.241, 0],
          [0.026 * Math.sin(a), 0.238 + t, 0.026 * Math.cos(a)],
          0.0052,
          j % 3 ? 0xdfcdaf : 0xb88c5e,
          8,
          0.0028,
          5
        )
      }
      k.pipe(
        [
          [-0.102, 0.011, 0.023],
          [-0.117, 0.003, 0.09],
          [-0.048, 0.002, 0.144],
          [0.073, 0.002, 0.128],
          [0.123, 0.002, 0.073],
          [0.104, 0.009, 0.023],
        ],
        0.00139,
        0xad8d66,
        8,
        18,
        4
      )
      k.shade([0, 0.00073, 0], 0.241, 0.239, 0.021, 0.385, [-pi / 2, 0, 0], 1)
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
    // The edge of the stage is reachable. A separate reverse winding
    // preserves the folds and the shading of the darker lining.
    if (height > 1) {
      const back = g.clone(),
        ix = back.index!
      for (let i = 0; i < ix.count; i += 3) {
        let a = ix.getX(i)
        ix.setX(i, ix.getX(i + 1))
        ix.setX(i + 1, a)
      }
      back.computeVertexNormals()
      add(back, X, [1, 1, 1], 0x5a1420, 21)
      back.dispose()
    }
    g.dispose()
  }
  switch (kind) {
    case 'chair': {
      const c = pick()
      chair(k, c)
      chairBalloon(k, item.p[0], item.p[2])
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
          place(
            k,
            side * (0.457 + rand() * 0.073),
            (i - 3) * 0.99 + rand() * 0.149 - 0.078,
            pick(),
            rand,
            (item.p[0] > 0 && side < 0 && i === 2) || (item.p[0] < 0 && side > 0 && i === 4)
          )
      for (let i = 0; i < 4; i++) {
        favor(rand() * 0.134, 0.78494, -3.146 + 1.83 * i)
      }
      tableBalloons(k, item.p[0] < 0)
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
      postBalloon(k, item.p[0])
      break
    }
    case 'dais': {
      for (const z of [0.163, 1.586]) {
        box([0, 3.997, z], [10.886, 0.111, 0.074], 0x352927, 7)
        box([0, 3.984, z + 0.037], [10.873, 0.039, 0.026], 0x44312d, 1)
        for (const x of [-5.3, -2.744, 0, 2.744, 5.3]) {
          rod([x, 3.998, z], [x, 4.166, z], 0.014, steel, 1)
          box([x, 4.157, z], [0.114, 0.046, 0.129], 0x342e26, 1)
        }
        for (let j = -15; j <= 15; j++) {
          if (z > 1 && Math.abs(j) < 6) continue
          const x = 0.351 * j
          box([x, 3.97, z - 0.021], [0.023, 0.054, 0.296], 0x382728, 7)
        }
      }
      // Two portable timber steps hook over the west return of the dais.
      at([5.455, 0, 1.62], pi / 2, () => {
        for (let i = 0; i < 2; i++) {
          const z = (1.5 - i) * 0.282,
            h = 0.151 * (i + 1)
          box([0, h * 0.5, z], [0.772, h, 0.281], 0x5f3220, 33)
          box([0, h - 0.008, z], [0.805, 0.016, 0.282], 0x734521, 2)
          box([0, h + 0.002, z + 0.116], [0.81, 0.005, 0.048], 0x786f5e, 1)
          for (const x of [-0.361, 0, 0.361]) cyl([x, h + 0.006, z + 0.116], 0.005, 0.004, ink, 7)
        }
        box([0, 0.443, -0.029], [0.807, 0.024, 0.049], 0x8a7959, 1)
      })
      for (const a of [-1, 1]) {
        at([a * 3.764, 2.211, 0], 0, () => cloth(3.269, 3.547, 0x911e2b, 19, 0.148, 0.054))
        at([a * 3.246, 2.204, 1.44], 0, () => cloth(2.674, 3.511, 0x6e1722, 15, 0.069, 0.028))
        at([a * 3.768, 2.225, 1.563], 0, () => cloth(1.626, 3.512, 0x881724, 11, 0.052, 0.017))
        stageBalloons(k, a)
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
      bunting(k)
      remains(k)
      for (let i = 0; i < 348; i++) {
        const x = rand() * 16.86 - 8.503,
          z = rand() * 14.3 - 7.04
        rect([x, 0.003, z], 0.019 + rand() * 0.04, 0.019, pick(), 0, [-pi / 2, 0, rand() * pi])
      }
      break
    }
    case 'gifts': {
      gifts(k, pick, rand)
      break
    }
  }
}
