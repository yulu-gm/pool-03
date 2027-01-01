import type { BufferAttribute, Group, Mesh } from 'three'
import { cos, sin, k, TAU, type Joinery, type V } from '../../../galleria/kit.ts'
import { byId } from '../plan.ts'
import { black, garnet } from './millwork.ts'
import { booth, spindle, platter } from './records.ts'
import { dials } from './displays.ts'
import { easel, exposure } from './photo.ts'

type Part = (tag: string, draw: (g: Joinery) => void) => Group
type Cue = { discSpin: number; printsFlash: number; clockStopped: boolean }

// Each dial has its own setting. All three hands share a quartz stepper.
// Only the in-plane coordinates change, so all ten clocks fit in one draw.
function clockwork(part: Part) {
  const hands = dials.flatMap(({id, s, x, y, z}) => {
    const setting = (11 + id) * 3600 + (10 + Math.floor(id * 1.37)) * 60 + (32 + id * 5) % 60
    return [43200, 3600, 60].map((period, i) => {
      const w = [0.016, 0.012, 0.004][i], len = [0.211, 0.308, 0.334][i]
      const corners = [[-w, -0.045], [w, -0.045], [w * 0.45, len], [-w * 0.45, len]]
      return { corners, setting, period, s, x: x - s * (0.267 + i * 0.009), y, z }
    })
  })
  const dial = part('shop:quartz', g => {
    for (const h of hands) {
      const a = TAU * h.setting / h.period
      function point(i: number): V {
        const [u, v] = h.corners[i]
        return [h.x, h.y + v * cos(a) - u * sin(a), h.z + h.s * (u * cos(a) + v * sin(a))]
      }
      g.panel(point(0), point(1), point(2), point(3), h.period === 60 ? garnet : black, k.enamel)
    }
  })
  dial.position.set(byId.watch.x, 0, byId.watch.z)
  let running = 0, last = 0
  return (dt: number) => {
    running += dt
    const tick = Math.floor(running + 1e-8)
    if (tick === last) return
    const mesh = dial.children[0] as Mesh
    if (!mesh) return
    if (!last && mesh.geometry.boundingSphere) mesh.geometry.boundingSphere.radius += 0.34
    const position = mesh.geometry.attributes.position
    let vertex = 0
    for (const h of hands) {
      const a = TAU * (h.setting + tick) / h.period, c = cos(a), b = sin(a)
      for (const [u, v] of h.corners) {
        position.setXYZ(vertex++, h.x, h.y + v * c - u * b, h.z + h.s * (u * c + v * b))
      }
    }
    position.needsUpdate = true
    last = tick
  }
}

// Only the contact print, indicator and lens brighten at the shutter cue.
// Keep their cold intensities to prevent repeated flashes accumulating.
function printer(part: Part) {
  const lamp = part('shop:exposure', exposure)
  lamp.position.set(byId.lab.x + easel.x, easel.y, byId.lab.z + easel.z)
  let cold: Float32Array | undefined, previous = 0
  return (flash: number) => {
    if (flash === previous) return
    const mesh = lamp.children[0] as Mesh
    if (!mesh) return
    const paper = mesh.geometry.attributes.paper as BufferAttribute
    cold ??= new Float32Array(paper.array)
    for (let i = 0; i < paper.count; i++) {
      const j = i * 4
      const amount = 1 + flash * (cold[j + 3] === k.neon ? 1.38 : 5.4)
      paper.setXYZ(i, cold[j] * amount, cold[j + 1] * amount, cold[j + 2] * amount)
    }
    paper.needsUpdate = true
    previous = flash
  }
}

export function stationMotion(part: Part) {
  const tick = clockwork(part), light = printer(part)
  const record = part('shop:platter', platter)
  const x = spindle.x + booth.deckX, z = spindle.z
  const c = cos(booth.yaw), s = sin(booth.yaw)
  record.position.set(byId.disc.x + booth.x + x * c + z * s, booth.y, byId.disc.z + booth.z + z * c - x * s)
  record.rotation.y = booth.yaw
  return (dt: number, { discSpin, printsFlash, clockStopped }: Cue) => {
    // Clockwise as seen from above. A 33 1/3 rpm turn takes 1.8 seconds.
    if (discSpin > 0 && dt > 0) record.rotation.y = (record.rotation.y - dt * discSpin * TAU / 1.8) % TAU
    if (!clockStopped && dt > 0) tick(dt)
    light(printsFlash)
  }
}
