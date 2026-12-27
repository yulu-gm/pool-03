// Hinge, actor's grip, the two cameras and the walker all use this angle.
export const hingeX = 0.41,
  hingeZ = 12.94
export const leafAngle = (u: number) => 0.368 + 1.167 * u

const { sin, cos, min, max, hypot, sqrt } = Math
// Horizontal section of the capsule against the moving panel. Include the
// lock case, pull and key bow. A capsule can't fit behind the open leaf at
// its hinge, so project the excess sideways at the fixed cabinet face.
export function clearLeaf(x: number, z: number, angle: number): [number, number] | null {
  if (x < 0.07 || x > 1.18 || z < 12.963 || z > 13.72) return null
  const c = cos(angle),
    s = sin(angle)
  const along = max(0, min(0.427, (x - hingeX) * c + (z - hingeZ) * s))
  const centreX = hingeX + along * c,
    centreZ = hingeZ + along * s
  const dx = x - centreX,
    dz = z - centreZ
  const d = hypot(dx, dz),
    radius = 0.215 + 0.077
  if (d >= radius - 1e-7) return null
  let px = centreX + radius * (d > 0.0001 ? dx / d : -s)
  let pz = centreZ + radius * (d > 0.0001 ? dz / d : c)
  if (pz < 13.187) {
    pz = 13.187
    px = centreX + (dx > 0 ? 1 : -1) * sqrt(max(0, radius * radius - (pz - centreZ) ** 2))
  }
  return [px, pz]
}
