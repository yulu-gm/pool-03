import * as T from 'three'
import { mirrorNear } from '../reflectPlane'
import { CX, CZ } from './plan'
import { spindle, throat, top, invert } from './marketPlan'

// A box probe can't project the nearby handrail: its mirrored
// steps meet the real ones at the wrong angle. The black shop glass on
// the right looks through a second camera clipped exactly at its backing.
// It has its own material sharing the program and the floor sampler slot.
export const silvering = (
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  solid: T.ShaderMaterial,
  mobile: boolean,
  type: T.TextureDataType,
) => {
  const x = CX + spindle + throat - 0.024
  const bounds = new T.Box3(
    new T.Vector3(x - 0.012, invert, CZ + top),
    new T.Vector3(x + 0.012, 1.615, CZ + 26.26),
  )
  const size = mobile ? 240 : 416
  const target = new T.WebGLRenderTarget(size, size, {
    type,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const lens = new T.PerspectiveCamera(),
    at = new T.Vector3()
  const vertical = {
    tMirror: { value: target.texture },
    mirrorVP: { value: new T.Matrix4() },
    floorMirror: { value: 0 },
  }
  const lacquer = new T.ShaderMaterial({
    uniforms: vertical,
    vertexShader: solid.vertexShader,
    fragmentShader: solid.fragmentShader,
    toneMapped: false,
  })
  function bind() {
    lacquer.uniforms = { ...solid.uniforms, ...vertical }
  }
  function reflect(eye: T.PerspectiveCamera, frustum: T.Frustum) {
    vertical.floorMirror.value = 0
    const e = eye.position
    if (
      !scene.visible ||
      e.y > 3.2 ||
      e.x < CX + 23 ||
      e.x >= x - 0.04 ||
      e.z < CZ + 8 ||
      !frustum.intersectsBox(bounds)
    )
      return
    const power = T.MathUtils.smoothstep(e.z - CZ, 8, 12.9) * T.MathUtils.smoothstep(e.x - CX, 23, 26.9)
    if (power < 0.005) return
    lens.position.set(2 * x - e.x, e.y, e.z)
    eye.getWorldDirection(at)
    at.x *= -1
    lens.up.set(0, 1, 0).applyQuaternion(eye.quaternion)
    lens.up.x *= -1
    lens.lookAt(at.add(lens.position))
    lens.projectionMatrix.copy(eye.projectionMatrix)
    lens.updateMatrixWorld()
    if (!mirrorNear(lens, -1, 0, 0, x - 0.004)) return
    vertical.mirrorVP.value.multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse)
    // Layer 3 contains only the objects actually visible in this panel.
    // The glass itself stays on layer 0, avoiding GPU feedback.
    lens.layers.set(3)
    const old = renderer.getRenderTarget()
    const floor = solid.uniforms.floorMirror
    const weight = floor.value
    try {
      floor.value = 0
      renderer.setRenderTarget(target)
      renderer.render(scene, lens)
      vertical.floorMirror.value = power
    } finally {
      renderer.setRenderTarget(old)
      floor.value = weight
    }
  }
  return { lacquer, bind, reflect }
}
