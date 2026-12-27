import { blade, hallPlate, lightBox } from './wayfinding'
import { cornerMains, wallMains, ceilingRuns, suspension } from './pipeworks'
import { chock, cone, pier, roller, ductwork } from './parking'
import { panicDoor } from './doors'
import { circulation, cabinet, feedGauge, shutOff } from './machinery'
import { type Kit, steel, black } from './workshop'
import type { Plan } from './plan'

export function services(k: Kit, item: Plan['sets'][number]) {
  const { kind, size: s, tag } = item
  const { box } = k
  switch (kind) {
    case 'batten': {
      suspension(k, item)
      const len = 1.585
      box([0, 0.053, 0], [len, 0.1, 0.228], steel, 1)
      for (const a of [-1, 1]) {
        box([0.76 * a, -0.009, 0], [0.038, 0.09, 0.205], 0xc3bfa6, 1)
        box([0, -0.015, a * 0.096], [len, 0.057, 0.012], 0x675e4b, 1)
      }
      break
    }
    case 'pier':
      pier(k, tag)
      break
    case 'stop':
      chock(k)
      break
    case 'cone':
      cone(k)
      break
    case 'duct':
      ductwork(k, s, item.p[0])
      break
    case 'way':
      blade(k, item)
      break
    case 'shutter':
      roller(k)
      break
    case 'plaque':
      hallPlate(k, item)
      break
    case 'elbows':
      cornerMains(k, item)
      break
    case 'pipes':
      wallMains(k, item)
      if (tag === 'feed') feedGauge(k, item.p[0] + item.p[2])
      break
    case 'overhead':
      ceilingRuns(k, item)
      break
    case 'pump':
      circulation(k)
      break
    case 'panel':
      cabinet(k)
      break
    case 'valve':
      shutOff(k)
      break
    case 'exitBox':
      lightBox(k, false)
      break
    case 'fire': {
      for (let a of [-1, 1]) {
        box([1.092 * s * a, 1.217, 0.042], [0.115, 2.437, 0.102], 0x6f554b, 1)
        box([1.035 * s * a, 1.176, -0.157], [0.042, 2.345, 0.339], black, 1)
      }
      box([0, 2.418, 0.042], [2.259 * s, 0.122, 0.102], 0x523835, 1)
      break
    }
    case 'endDoor':
      panicDoor(k, 2, '')
      break
    case 'redDoor':
      panicDoor(k, 1, tag)
      break
  }
}
