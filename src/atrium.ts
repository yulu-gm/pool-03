import { lantern } from './lantern'
import { railHardware, landingLight } from './landings'
import { transomPlate } from './rosette'
import { threshold } from './millwork'
import { rainLeader } from './rainLeader'
import { numberBoard } from './casting'

import { courtHardware } from './courtHardware'
import { windows } from './fenestration'
import { palms } from './palms'
import { gardenBed, bench } from './garden'
import { type Kit, pi, black, steel, ivory, wood, dirZ, X, seeded } from './workshop'
import type { Plan } from './plan'

const cap = 0x92968e,
  frame = 0x3f4846,
  rail = 0x1d3a3b
export function atrium(k: Kit, o: Plan['sets'][number]) {
  const { kind, size: s, tag } = o
  const { rect, cyl, box, rod, text } = k
  const rand = seeded(Math.floor(o.p[0] * 247 + o.p[1] * 18364 + o.p[2] * 481))
  switch (kind) {
    case 'passDoor': {
      if (tag === '188') threshold(k)
      for (const a of [-1, 1]) {
        box([0.928 * a, 1.2175, 0.021], [0.107, 2.433, 0.096], wood, 2)
        box([0.909 * a, 1.202, -0.164], [0.082, 2.396, 0.336], 0x665748, 89)
      }
      box([0, 2.4905, 0.026], [2.083, 0.113, 0.134], wood, 2)
      if (tag === '188') transomPlate(k)
      else {
        box([0, 2.699, 0.053], [0.916, 0.252, 0.129], 0x323023, 14)
        text('STAIR B', [0, 2.699, 0.121], 0.647, 0.198, 0xffdc9b, 4, 'serif')
      }
      break
    }
    case 'motel':
      windows(k, o)
      break
    case 'sill': {
      const [, y, z] = o.p
      const north = z === 29.94
      const flank = !north && z !== 40.7
      // The east and west courses run through. Butt the returns to
      // their front edges, stopping at both door jambs on the ground.
      if (flank && !y) rainLeader(k, o.p[0], s)
      const run = (height: number, h: number, d: number, color: number, finish = 143) => {
        const extent = s / 2 - (flank ? 0 : d)
        const part = (a: number, b: number) => box([(a + b) / 2, height, d / 2], [b - a, h, d], color, finish)
        if (!flank && !y) {
          const door = north ? 15.38 - o.p[0] : o.p[0] - 19.06
          part(-extent, door - 0.986)
          part(door + 0.986, extent)
        } else if (north && Math.abs(y - 9.63) < 0.01) part(-2.906, 2.906)
        else part(-extent, extent)
      }
      if (!y) {
        run(0.061, 0.117, 0.072, 0x2f453d)
        run(0.141, 0.041, 0.061, 0x465a4d)
        run(0.179, 0.036, 0.039, 0x23332c)
        run(0.719, 0.051, 0.031, 0x345548)
        run(0.754, 0.019, 0.024, 0x566457)
        run(0.775, 0.022, 0.013, 0x2b3833)
      } else {
        run(0.184, 0.133, 0.132, 0xaaa899)
        run(0.253, 0.029, 0.1765, 0xb0ab95)
        run(0.284, 0.022, 0.151, 0xc3b99f)
        run(0.108, 0.018, 0.115, 0x79786b)
        run(0.08, 0.037, 0.082, 0x74756b)
        run(0.046, 0.027, 0.048, 0x838374)
      }
      break
    }
    case 'hotel-seal': {
      if (o.p[0] === 12.7) {
        // Left behind when one of the enamel plates was removed.
        for (const dx of [-0.627, 0.627])
          for (const dy of [-0.283, 0.283]) cyl([dx, dy, 0.007], 0.011, 0.022, black, 7, dirZ, 0.013, 8)
        break
      }
      numberBoard(k)
      break
    }
    case 'atrium':
      lantern(k)
      break
    case 'court-base':
      courtHardware(k)
      break
    case 'green':
      gardenBed(k, o.p[0] + o.p[2])
      palms(k, o.p)
      break
    case 'bench':
      bench(k, o.p[0] < 15.45)
      break
    case 'stair-run': {
      // Local +Z follows the upward run, +X points towards the central void.
      railHardware(k)
      const rise = 2.04
      const railAt = (z: number) => 1.066 + ((rise + 0.11) * (z + 0.156)) / 5.624
      for (let i = 0; i <= 12; i++) {
        const t = 0.44 * i,
          floor = Math.min(12, i + 1) * 0.17
        // Base plates lie on the treads at +63 mm. The upper cut of
        // every baluster follows the sloped handrail, not the next tread.
        for (let j = 0; j < (i === 12 ? 1 : 3); j++) {
          const z = t + 0.063 + (j * 0.44) / 3
          const lo = floor + (j ? -0.004 : i < 12 ? 0.012 : -0.007),
            hi = railAt(z)
          const w = j ? 0.017 : 0.033
          box([-0.037, (lo + hi) / 2, z], [w, hi - lo, w], rail, 26)
        }
      }
      for (let x of [-0.037, -3.063]) {
        rod([x, 1.066, -0.156], [x, rise + 1.176, 5.468], 0.042, rail, 1, 0.042, 9)
      }
      rod([-0.037, 0.239, 0.063], [-0.037, rise + 0.239, 5.343], 0.023, 0x323739, 1)
      for (let i = 0; i <= 8; i++) box([i * 0.169, 0.54, -0.035], [0.032, 1.084, 0.032], rail, 1)
      box([0.678, 1.073, -0.038], [1.433, 0.071, 0.077], rail, 1)
      break
    }
    case 'stair-wall': {
      landingLight(k)
      text('0' + (5 + (((Number(tag) % 3) + 3) % 3)), [0, 1.824, 0.013], 1.176, 0.826, 0x233837, 24)
      break
    }
    case 'stair-lobby': {
      box([0, 2.979, -1.038], [1.48, 0.091, 0.528], frame, 1)
      for (const x of [-0.524, 0.524]) {
        rod([x, 3.019, -1.038], [x, 3.9, -1.038], 0.009, steel, 1)
        cyl([x, 3.876, -1.038], 0.044, 0.042, frame, 1)
      }
      box([1.475, 2.723, 0.06], [0.076, 0.284, 0.649], frame, 1)
      rect([1.514, 2.729, 0.06], 0.608, 0.237, [0.026, 0.419, 0.211], 5, [0, pi / 2, 0])
      text('EXIT', [1.518, 2.724, 0.06], 0.436, 0.177, ivory, 4, 'sans-serif', [0, pi / 2, 0])
      break
    }
  }
}
