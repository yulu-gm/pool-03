import * as T from 'three'
import { storage } from './stacks'
import { playback } from './playback'
import { GATE, SILL, TRANSFER } from './archive'
import { makeCast } from './cast'
import { behindWall } from './batches'
import { mistJet } from './steam'
import { type Plan } from './plan'
import { atelier, type Uniforms } from './workshop'
import { services, valveWheel } from './services'
import { atrium } from './atrium'
import { decorate } from './party'
import { hotel, leaf } from './hotel'
import { LOBBY, MOON, VALVE } from './annex'

export function scenery(plan: Plan, u: Uniforms) {
  const studio = atelier(u)
  const vapor = mistJet(u)
  const group = new T.Group()
  group.add(vapor)
  const batches = new Map<string, Plan['sets']>()
  for (const o of plan.sets) {
    const [x, , z] = o.p
    const key = [Math.floor(x / 8), Math.floor(z / 8), z < -30.6 ? 1 : 0].join(',')
    if (!batches.has(key)) batches.set(key, [])
    batches.get(key)!.push(o)
  }
  const sections: T.Mesh[] = []
  for (const objects of batches.values()) {
    const k = studio.kit()
    for (const item of objects)
      k.at(item.p, item.r, () => {
        services(k, item)
        hotel(k, item)
        decorate(k, item)
        atrium(k, item)
        storage(k, item)
      })
    const section = k.finish()
    if (!section.geometry.index?.count) continue
    section.geometry.computeBoundingBox()
    sections.push(section)
    group.add(section)
  }
  const reader = playback(u)
  const shutterKit = studio.kit()
  shutterKit.box([0, 1.263, 0], [2.904, 2.522, 0.086], 0x808783, 19)
  shutterKit.box([0, 0.052, 0.002], [2.912, 0.104, 0.137], 0x303331, 6)
  for (const sign of [-1, 1])
    shutterKit.text('06', [0, 1.328, 0.047 * sign], 0.881, 0.612, 0xecd9a9, 24, 'sans-serif', [
      0,
      sign === 1 ? 0 : Math.PI,
      0,
    ])
  const shutter = shutterKit.finish()
  shutter.position.set(GATE, 0, SILL)
  const switchKit = studio.kit()
  for (const side of [-1, 1])
    switchKit.rod([side * 0.127, 0, 0], [side * 0.127, -0.137, 0.081], 0.026, 0x7b827e, 1)
  switchKit.rod([-0.172, -0.137, 0.081], [0.172, -0.137, 0.081], 0.036, 0xad2716, 6)
  const lever = switchKit.finish()
  lever.position.set(GATE, TRANSFER[1] - 0.105, TRANSFER[2] + 0.376)
  group.add(shutter, lever, reader.screen)
  function archive(raised: number, power: number) {
    shutter.position.y = raised * 2.544
    lever.rotation.x = -power * 1.973
    u.blackout.value = 1 - power
  }
  archive(0, 0)
  const wheelKit = studio.kit()
  valveWheel(wheelKit, [0, 0, 0.118], 0.262)
  const wheel = wheelKit.finish()
  wheel.position.set(...VALVE)
  wheel.rotation.order = 'YXZ'
  wheel.rotation.y = Math.PI / 2
  group.add(wheel)
  const leaves = [LOBBY, MOON].flatMap((z) =>
    [-1, 1].map((sign) => {
      const k = studio.kit()
      leaf(k, sign)
      const mesh = k.finish()
      mesh.rotation.y = -Math.PI / 2
      mesh.position.set(32.78, 0, z + 0.431 * sign)
      group.add(mesh)
      return { mesh, z, sign }
    })
  )
  function tick(now: number, eye: T.Vector3) {
    const moon = eye.x > 21 && eye.x < 36.4 && eye.z < -30.5
    reader.screen.visible = !moon && eye.x > 36 && eye.z < -30
    shutter.visible = lever.visible = !moon && eye.z < 7
    for (const obj of sections) {
      const b = obj.geometry.boundingBox!
      const midnight = b.max.z < -30.5 && b.max.x < 36.48
      obj.visible = midnight === moon && b.distanceToPoint(eye) < 76 && !behindWall(plan, b, eye)
    }
    vapor.visible = u.steam.value > 0.001 && eye.x > 32 && eye.x < 56.7 && eye.z < 26.16 && eye.z > 5.16
    wheel.visible = eye.x > 26 && eye.z > 1 && eye.z < 30
  }
  function control(floor: number, door: number, steam: number, valve: number, candles: number) {
    for (const { mesh, z, sign } of leaves) {
      mesh.position.z = z + sign * (0.432 + (z === floor ? door * 0.911 : 0))
    }
    wheel.rotation.z = valve * 5.815
    u.steam.value = steam
    u.candle.value = candles
  }
  const cast = makeCast(studio, group, u.contacts.value)
  function emergency(amount: number, progress: number) {
    u.emergency.value = amount
    u.corridor.value = progress
  }
  function windowShade(offset: number, y: number, density: number) {
    u.warden.value.set(offset, y, density)
  }
  return { group, tick, studio, wheel, leaves, control, cast, emergency, windowShade, reader, archive }
}
