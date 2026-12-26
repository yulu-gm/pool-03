import * as T from 'three'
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
  camera.position.set(51.147, 2.903, -55.293)
  camera.lookAt(47.069, 1.226, -49.94)
  camera.updateMatrixWorld()
  const { reader, cast } = objects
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
    const elapsed = Math.max(0, now - since) % 23.7
    const progress = T.MathUtils.smoothstep(elapsed, 2.32, 8.32)
    const opacity =
      T.MathUtils.smoothstep(elapsed, 2.28, 3.29) * (1 - T.MathUtils.smoothstep(elapsed, 14.36, 15.56))
    const step = Math.sin(Math.PI * progress)
    const x = 45.691 + progress * 1.748,
      z = -44.6 - progress * 4.607
    const offset = Math.hypot(p.x - x, p.z - z)
    const fade = opacity * T.MathUtils.smoothstep(offset, 0.7, 1.121)
    guest = visitors && fade > 0.002
    // Only archive props lie in the monitoring frustum. No pass can ever
    // sample the target currently being drawn, even in a floor reflection.
    const previous = renderer.getRenderTarget()
    reader.screen.visible = false
    try {
      if (guest)
        cast.show(
          0,
          [x, 0, z],
          2.791 + 0.271 * progress,
          now,
          progress * 16.05,
          0.62 * step,
          0.21 + 0.29 * progress,
          -0.26,
          fade
        )
      u.contacts.value[1].set(p.x, p.floor, p.z, 0.411)
      renderer.setRenderTarget(rt)
      renderer.render(scene, camera)
      body.monitor(renderer, viewer, camera, p)
      last = now
      frameCount++
    } finally {
      renderer.setRenderTarget(previous)
      if (guest) cast.clear()
      u.contacts.value[1].set(0, -400, 0, 0)
      reader.screen.visible = true
    }
  }
  return {
    update,
    state: () => ({
      frames: frameCount,
      guest: reader.monitor().live && guest,
      active: reader.monitor().live,
    }),
  }
}
