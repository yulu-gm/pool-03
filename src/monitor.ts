import * as T from 'three'
import { feeds } from './fixtures'
import { route } from './blocking'
import type { scenery } from './scenery'
import type { Operator, createOperator } from './operator'
import type { Uniforms } from './workshop'

// CAM 07 is a virtual camera on the archive's north wall. Its small render
// target is allocated only on the first use. The first-person camera never
// sees the extra figure, nor is this pass eligible for automatic stills.
export function securityMonitor(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  objects: ReturnType<typeof scenery>,
  body: ReturnType<typeof createOperator>,
  u: Uniforms
) {
  const camera = new T.PerspectiveCamera(32.81, 4 / 3, 0.093, 24)
  camera.position.set(...feeds.library.lens)
  camera.lookAt(...feeds.library.target)
  camera.updateMatrixWorld()
  const { reader, cast } = objects
  const track = route(
    0.817,
    [41.956, -45.618],
    [45.737, -45.618],
    [45.878, -48.228],
    [47.226, -48.562],
    [48.618, -48.103],
    [48.781, -45.62],
    [52.193, -45.62]
  )
  let rt: T.WebGLRenderTarget | undefined
  let last = -10,
    frameCount = 0,
    guest = false
  const aim = new T.Vector3(),
    towards = new T.Vector3()
  function update(now: number, viewer: T.PerspectiveCamera, p?: Operator) {
    if (!p || !reader.screen.visible || p.z > -40 || p.z < -51.741 || Math.abs(p.x - 47.16) > 7.4) return
    const { live, since, visitors } = reader.monitor()
    if (!live || (now - last < 0.095 && now >= last && since < last && (!guest || visitors))) return
    viewer.getWorldDirection(aim)
    towards.subVectors(reader.screen.position, viewer.position).normalize()
    if (aim.dot(towards) < 0.42) return
    if (!rt) {
      rt = new T.WebGLRenderTarget(448, 336, { type: T.UnsignedByteType, depthBuffer: true })
      reader.security.value = rt.texture
    }
    const elapsed = Math.max(0, now - since - 1.394)
    const dist = Math.min(elapsed, 4.117) * 1.413 + Math.max(0, elapsed - 6.677) * 1.47
    const pause =
      T.MathUtils.smoothstep(elapsed, 3.852, 4.311) * (1 - T.MathUtils.smoothstep(elapsed, 6.193, 6.853))
    const { x, z, yaw } = track.at(dist)
    // One crossing per playback. Both ends are behind archive stacks.
    const inRoom = visitors && elapsed > 0 && dist < track.length
    guest = inRoom && dist > 3.501 && dist < 9.754
    // Only archive props lie in the monitoring frustum. No pass can ever
    // sample the target currently being drawn, even in a floor reflection.
    const previous = renderer.getRenderTarget()
    reader.screen.visible = false
    try {
      if (inRoom)
        cast.show(
          0,
          [x, 0, z],
          yaw,
          now,
          dist * 4.61,
          0.796 * (1 - pause),
          0.19 + 0.49 * pause,
          0.724 * pause
        )
      u.contacts.value[1].set(p.x, p.floor, p.z, 0.411)
      renderer.setRenderTarget(rt)
      renderer.render(scene, camera)
      body.monitor(renderer, viewer, camera, p)
      last = now
      frameCount++
    } finally {
      renderer.setRenderTarget(previous)
      if (inRoom) cast.clear()
      u.contacts.value[1].set(0, -400, 0, 0)
      reader.screen.visible = true
    }
  }
  return {
    update,
    invalidate: () => { last = -10 },
    state: () => ({
      frames: frameCount,
      guest: reader.monitor().live && guest,
      active: reader.monitor().live,
    }),
  }
}
