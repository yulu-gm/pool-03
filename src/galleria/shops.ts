import * as T from 'three'
import { CX, CZ, UP } from './plan'

// The arcade and record store have their own sources of light. In
// particular a dark CRT should reflect the opposite bank of cabinets.
// Keep only the nearest room on the texture units for the current frame.
export function shopProbes(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  rig: T.Group,
  uniforms: Record<string, T.IUniform>,
  mobile: boolean,
  type: T.TextureDataType
) {
  const at = new T.Vector3(),
    half = new T.Vector3()
  const map = { value: null as T.Texture | null }
  Object.assign(uniforms, { shopAt: { value: at }, shopHalf: { value: half }, tShop: map })
  const rooms = [
    [-8.8, 1.659, -17, 4.4, 1.659, 4],
    [8.8, 1.659, -17, 4.4, 1.659, 4],
    [8.8, 1.659, 17, 4.4, 1.659, 4],
    [30, 2.09, 0, 8, 2.09, 13],
    [30, -0.624, 19.816, 2.02, 3.93, 6.818],
    [24, UP + 2.27, 0, 2, 2.27, 13],
    [32, UP + 2.27, 0, 6, 2.27, 10.61],
    [0, UP + 2.15, -17, 13.2, 2.15, 4],
  ].map(([x, y, z, w, h, d]) => ({
    centre: new T.Vector3(x, y, z),
    radius: new T.Vector3(w, h, d),
    probe: null as T.WebGLCubeRenderTarget | null,
  }))
  type Room = (typeof rooms)[number]
  let active: Room | undefined
  const local = new T.Vector3()
  function capture(room: Room) {
    const probe = (room.probe = new T.WebGLCubeRenderTarget(mobile ? 64 : 128, {
      type,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
    }))
    const lens = new T.CubeCamera(0.064, 34, probe)
    lens.position.copy(room.centre)
    // Keep the lens clear of vinyl bins, the ticket booth and pinball.
    if (room.centre.z === 17 || room.centre.x === 8.8) lens.position.x -= 1.364
    if (room.centre.x === 24) lens.position.z = 4.29
    lens.position.x += CX
    lens.position.z += CZ
    const show = rig.visible,
      lamp = uniforms.flash.value,
      floor = uniforms.floorMirror.value
    const state = uniforms.develop.value.clone()
    try {
      rig.visible = false
      uniforms.develop.value.set(0, -1, 0, 0)
      uniforms.flash.value = uniforms.floorMirror.value = 0
      uniforms.probeBake.value = 1
      map.value = null
      lens.update(renderer, scene)
    } finally {
      rig.visible = show
      uniforms.develop.value.copy(state)
      uniforms.probeBake.value = 0
      uniforms.flash.value = lamp
      uniforms.floorMirror.value = floor
    }
  }
  function select(p: T.Vector3) {
    local.set(p.x - CX, p.y, p.z - CZ)
    let chosen: Room | undefined,
      dist = 5.5
    for (const room of rooms) {
      const a = room.centre,
        h = room.radius
      if (Math.abs(local.y - a.y) > h.y + 0.295) continue
      const d = Math.max(Math.abs(local.x - a.x) - h.x, Math.abs(local.z - a.z) - h.z)
      if (d < dist) {
        chosen = room
        dist = d
      }
    }
    if (active === chosen) return
    active = chosen
    if (!chosen) {
      half.setScalar(0)
      map.value = null
      return
    }
    if (!chosen.probe) capture(chosen)
    at.copy(chosen.centre)
    half.copy(chosen.radius)
    map.value = chosen.probe!.texture
  }
  return Object.assign(select, {
    invalidate() {
      active = undefined
      half.setScalar(0)
      map.value = null
      for (const room of rooms) room.probe = null
    },
  })
}
