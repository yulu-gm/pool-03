import * as T from 'three'

const clip = new T.Vector4(),
  plane = new T.Plane(),
  far = new T.Vector4()
// Replace the near clip with the silvering. Used on both horizontal and
// vertical surfaces so geometry behind the backing can't hide the room.
export function mirrorNear(camera: T.PerspectiveCamera, x: number, y: number, z: number, w: number) {
  plane.setComponents(x, y, z, w).applyMatrix4(camera.matrixWorldInverse)
  const m = camera.projectionMatrix.elements
  clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant)
  far.set((Math.sign(clip.x) + m[8]) / m[0], (Math.sign(clip.y) + m[9]) / m[5], -1, (1 + m[10]) / m[14])
  const dot = clip.dot(far)
  if (dot <= 1e-5) return false
  clip.multiplyScalar(2 / dot)
  m[2] = clip.x
  m[6] = clip.y
  m[10] = clip.z + 1
  m[14] = clip.w
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  return true
}
