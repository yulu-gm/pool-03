import * as T from 'three'
import { CX, CZ } from './plan'
import { paperMotion } from './parade/motion'
import type { procession } from './float'

// The long shutter can catch a moving shadow under the trusses. Keep the
// roof depth separate so only the float is redrawn when the wheels turn.
function depthMap(size: number, span: number) {
  const target = new T.WebGLRenderTarget(size, size, { format: T.RedFormat })
  const depth = (target.depthTexture = new T.DepthTexture(size, size))
  depth.compareFunction = T.LessEqualCompare
  depth.minFilter = depth.magFilter = T.LinearFilter
  const lens = new T.OrthographicCamera(-span, span, span, -span, 0.031, 61)
  return { target, depth, lens, matrix: new T.Matrix4() }
}
export function sunOcclusion(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  model: T.Group,
  castModel: ReturnType<typeof procession>,
  mobile: boolean,
) {
  const { base: actor, crown, hinges, drape } = castModel
  const vault = depthMap(mobile ? 1024 : 2048, 23),
    cast = depthMap(mobile ? 384 : 640, 3.58)
  const sun = new T.Vector3(0.408, 1, -0.488).normalize()
  const block = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { drape: { value: drape.offset } },
    vertexShader: `attribute vec4 paper;
    ${paperMotion}
    void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(lag(position,uv,paper.w),1.);
      if(abs(paper.w-18.)<.4 || abs(paper.w-10.)<.4 || abs(paper.w-31.)<.4)
        gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader: 'void main(){gl_FragColor=vec4(1.);}',
  })
  const position = new T.Vector3()
  function capture(map: typeof cast, x: number, y: number, z: number) {
    const old = renderer.getRenderTarget(),
      override = scene.overrideMaterial
    const cam = map.lens
    position.set(CX + x, y, CZ + z)
    cam.position.copy(position).addScaledVector(sun, 30)
    cam.lookAt(position)
    cam.updateMatrixWorld()
    map.matrix.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    scene.overrideMaterial = block
    renderer.setRenderTarget(map.target)
    renderer.render(scene, cam)
    renderer.setRenderTarget(old)
    scene.overrideMaterial = override
  }
  const uniforms = {
    tVault: { value: vault.depth },
    tParade: { value: cast.depth },
    vaultVP: { value: vault.matrix },
    paradeVP: { value: cast.matrix },
  }
  function roof() {
    const show = actor.visible
    actor.visible = false
    capture(vault, 0, 5, 0)
    actor.visible = show
  }
  roof()
  let lastX = -111,
    lastZ = -100,
    lastY = -4,
    lastA = -34
  const lastDrape = new T.Vector4(0, 0, 0, 0)
  const lastPose = new T.Vector4(),
    pose = new T.Vector4()
  function update(force = false) {
    const a = actor.rotation.y
    pose.set(crown.rotation.x * 4, crown.rotation.z * 4, hinges[0].rotation.z, hinges[1].rotation.z)
    const { x, y, z } = actor.position
    const { x: u, y: v, z: w, w: r } = drape.offset
    if (
      !force &&
      Math.abs(u - lastDrape.x) +
        Math.abs(v - lastDrape.y) +
        Math.abs(w - lastDrape.z) +
        Math.abs(r - lastDrape.w) <
        0.012 &&
      Math.abs(x - lastX) + Math.abs(z - lastZ) + Math.abs(y - lastY) + Math.abs(a - lastA) < 0.008 &&
      Math.abs(pose.x - lastPose.x) +
        Math.abs(pose.y - lastPose.y) +
        Math.abs(pose.z - lastPose.z) +
        Math.abs(pose.w - lastPose.w) <
        0.007
    )
      return
    const old = model.visible
    model.visible = false
    capture(cast, x, y + 2.25, z)
    model.visible = old
    lastX = x
    lastZ = z
    lastY = y
    lastA = a
    lastPose.copy(pose)
    lastDrape.copy(drape.offset)
  }
  update()
  return { uniforms, update, roof }
}
