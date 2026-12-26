import * as T from 'three'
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
      })
    const section = k.finish()
    if (!section.geometry.index?.count) continue
    section.geometry.computeBoundingBox()
    sections.push(section)
    group.add(section)
  }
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
    const moon = eye.x > 21 && eye.z < -30.5
    for (const obj of sections) {
      const b = obj.geometry.boundingBox!
      const midnight = b.max.z < -30.5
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
  return { group, tick, studio, wheel, leaves, control, cast, emergency, windowShade }
}
