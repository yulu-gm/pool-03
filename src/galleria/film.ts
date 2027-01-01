import * as T from 'three'
import { axle } from './parade/shroud'
import { bridle } from './parade/clearance'
import { CX, CZ, photoDesk, returnRun } from './plan'
import type { Joinery } from './kit'
import type { procession } from './float'
import type { sunOcclusion } from './shadow'

type Uniforms = Record<string, T.IUniform>
export const reelDuration = 24.52
export const reelLight = (g: Joinery) => {
  function title(id: string, width = 672, height = 290) {
    const [x, b, r, , , y] = g.card(id, width, height)
    return { value: new T.Vector4(x, y, r - x, b - y) }
  }
  return {
    tProof: { value: null as T.Texture | null },
    tFilm: { value: null as T.Texture | null },
    develop: { value: new T.Vector4(0, -1, 0, 0) },
    firstCard: title('leader'),
    lastCard: title('endLeader'),
    badgeCard: title('workshop', 276, 96),
  }
}
// Both 35 mm strips and the short film are exposed in the actual building.
// A proxy lens, not the player's camera, holds the historical framing.
// Only the film gate advances at 12 Hz. The DV and the walk remain live.
export function booth(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  actor: ReturnType<typeof procession>,
  shadow: ReturnType<typeof sunOcclusion>,
  uniforms: Uniforms,
  mobile: boolean,
  type: T.TextureDataType,
) {
  const w = mobile ? 208 : 320,
    h = Math.floor(w * 0.678)
  const contact = new T.WebGLRenderTarget(3 * w, h, { type })
  const film = new T.WebGLRenderTarget(mobile ? 392 : 602, mobile ? 170 : 262, { type })
  const lens = new T.PerspectiveCamera(52, 1, 0.067, 83)
  const focus = new T.Vector3()
  const { base, crown } = actor
  let proofs = false,
    frame = -1
  const transform = new T.Vector3()
  const angle = new T.Euler(),
    tilt = new T.Euler()
  const curl = new T.Vector4(),
    lastDrape = new T.Vector4()
  // Exposing a historical frame must not change the live machine.
  const fittings = [...actor.castors, ...actor.tyres, ...actor.pendants]
  const prior = fittings.map(() => new T.Euler())
  const routeDistance: number[] = [0]
  for (let i = 1; i < returnRun.length; i++) {
    const [x, z] = returnRun[i - 1],
      [u, v] = returnRun[i]
    routeDistance.push(routeDistance[i - 1] + Math.hypot(x - u, z - v))
  }
  function expose(stills: boolean, age: number) {
    const dest = stills ? contact : film
    const time = uniforms.time.value,
      flash = uniforms.flash.value,
      mirror = uniforms.floorMirror.value
    const target = renderer.getRenderTarget()
    const gate = uniforms.develop.value as T.Vector4
    const modelLamp = base.visible
    transform.copy(base.position)
    angle.copy(base.rotation)
    tilt.copy(crown.rotation)
    const [high, low] = actor.tension
    lastDrape.copy(actor.drape.offset)
    actor.drape.offset.set(0, 0, 0, 0)
    fittings.forEach((part, i) => {
      prior[i].copy(part.rotation)
      part.rotation.set(0, 0, 0)
    })
    curl.copy(uniforms.tide.value)
    const source = stills ? uniforms.tProof : uniforms.tFilm
    source.value = null
    gate.w = 1
    uniforms.flash.value = uniforms.floorMirror.value = 0
    base.visible = true
    crown.rotation.set(0, 0, 0)
    const take = (x: number, z: number, yaw: number, eye: number[], to: number[], fov: number) => {
      base.position.set(x, 0.001, z)
      base.rotation.y = yaw
      actor.close(...bridle(x, z, yaw, 0))
      actor.contact()
      uniforms.tide.value.set(x, z, yaw, 1)
      shadow.update()
      lens.position.set(CX + eye[0], eye[1], CZ + eye[2])
      focus.set(CX + to[0], to[1], CZ + to[2])
      lens.aspect = stills ? w / h : 2.3
      lens.fov = fov
      lens.updateProjectionMatrix()
      lens.lookAt(focus)
      renderer.setRenderTarget(dest)
      renderer.render(scene, lens)
    }
    try {
      if (stills) {
        dest.scissorTest = true
        for (let i = 0; i < 3; i++) {
          dest.viewport.set(i * w, 0, w, h)
          dest.scissor.copy(dest.viewport)
          for (const tyre of actor.tyres) tyre.rotation.x = (i * Math.hypot(4.29, 1.377)) / axle
          take(-5.1 - i * 4.29, 0.175 + i * 1.377, -1.248, [-17.33, 1.52, 4.01], [-6.44, 2.16, 0.47], 47)
        }
        dest.scissorTest = false
      } else {
        const f = (a: number, b: number) => Math.max(0, Math.min(1, (age - a) / (b - a)))
        const roll = (i: number, t: number, yaw: number, eye: number[], to: number[], fov: number) => {
          const [x, z] = returnRun[i],
            [X, Z] = returnRun[i + 1]
          const heading = Math.atan2(X - x, Z - z)
          const distance = routeDistance[i] + t * (routeDistance[i + 1] - routeDistance[i])
          for (const mount of actor.castors) mount.rotation.y = heading - yaw
          for (const tyre of actor.tyres) tyre.rotation.x = distance / axle
          crown.rotation.set(
            0.00126 * Math.sin(distance / axle),
            0,
            0.0014 * Math.sin((2 * distance) / axle + 0.314),
          )
          take(x + t * (X - x), z + t * (Z - z), yaw, eye, to, fov)
        }
        if (age < 8.119) {
          const q = f(4.32, 8.15)
          roll(0, q, -Math.PI / 2 - q * 0.86, [-3.981, 6.91, 7.523], [7.35, 2.19, -2.15], 33)
        } else if (age < 13.13) {
          const q = f(8.19, 13.11)
          roll(1, q, -1.575, [0.83, 1.427, -10.639], [0.38, 2.29, -4.25], 48)
        } else {
          const q = f(13.8, 19.81)
          roll(
            4,
            0.852 * q * q * (1.677 - 0.677 * q),
            -1.268,
            [-17.293, 1.541, 4.011],
            [-6.51, 2.465, 0.593],
            42,
          )
        }
      }
      source.value = dest.texture
    } finally {
      renderer.setRenderTarget(target)
      gate.w = 0
      uniforms.time.value = time
      uniforms.flash.value = flash
      uniforms.floorMirror.value = mirror
      base.position.copy(transform)
      base.rotation.copy(angle)
      crown.rotation.copy(tilt)
      actor.close(high, low)
      actor.drape.offset.copy(lastDrape)
      fittings.forEach((part, i) => part.rotation.copy(prior[i]))
      actor.contact()
      base.visible = modelLamp
      uniforms.tide.value.copy(curl)
      shadow.update(true)
    }
  }
  function advance(p: T.Vector3) {
    const { x: on, y: age } = uniforms.develop.value
    // The slides have density even without the backlight. Expose the
    // contact sheet only once, as the player approaches the lab.
    if (!proofs && (on || (p.y < 4 && p.z < CZ - 12.5 && Math.abs(p.x - CX - photoDesk[0]) < 4.7))) {
      expose(true, 0)
      proofs = true
    }
    if (age < 0) {
      frame = -1
      return
    }
    if (p.x < CX + 20 || p.y < 5.2) return
    const now = Math.floor(age * 12)
    if (now !== frame && age >= 3.017 && age < 20.14) {
      expose(false, now / 12)
      frame = now
    }
  }
  return {
    advance,
    invalidate() {
      proofs = false
      frame = -1
    },
    set: (light: boolean, age: number, queued: boolean) =>
      uniforms.develop.value.set(+light, age, +queued, 0),
  }
}
