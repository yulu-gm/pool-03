import * as T from 'three'
import { workShoe } from './oilhide'
import { bundle, rounded } from './meshpack'
import type { V } from './plan'

// Parts of the photographer are rigid in their own local coordinates.
// The cloth and tackle share one indexed mesh, including the lens.
// Positions run from shoulder to wrist, hip to shoe, with camera -Z
// pointing through the glass. Keep the two sets of five joints adjacent.
export const torso = 0,
  head = 1,
  cameraRig = 2,
  left = 3,
  right = 8
export const joints = 13
export function fieldCoat(mobile: boolean) {
  const xyz: number[] = [],
    normals: number[] = [],
    rgb: number[] = [],
    parts: number[] = [],
    uv: number[] = [],
    faces: number[] = []
  const count = mobile ? 10 : 14
  const point = new T.Vector3(),
    n = new T.Vector3(),
    color = new T.Color()
  const matrix = new T.Matrix4(),
    normal = new T.Matrix3()
  const zero: V = [0, 0, 0]
  let bone = torso
  const add = (g: T.BufferGeometry, tint: number, kind: number, p: V = zero, turn: V = zero) => {
    const start = xyz.length / 3
    matrix.makeRotationFromEuler(new T.Euler(...turn)).setPosition(...p)
    normal.getNormalMatrix(matrix)
    color.setHex(tint)
    const a = g.attributes
    for (let i = 0; i < a.position.count; i++) {
      point.fromBufferAttribute(a.position, i).applyMatrix4(matrix)
      n.fromBufferAttribute(a.normal, i).applyMatrix3(normal)
      xyz.push(point.x, point.y, point.z)
      normals.push(n.x, n.y, n.z)
      rgb.push(color.r, color.g, color.b)
      // Four low bits select the joint. The high bits select the finish.
      parts.push(kind * 16 + bone)
      uv.push(a.uv?.getX(i) ?? 0, a.uv?.getY(i) ?? 0)
    }
    if (g.index) for (const i of g.index.array) faces.push(start + i)
    else for (let i = 0; i < a.position.count; i++) faces.push(start + i)
    g.dispose()
  }
  function oval(p: V, d: V, tint: number, kind = 0, turn: V = zero) {
    add(new T.SphereGeometry(1, count, 7).scale(...d), tint, kind, p, turn)
  }
  function box(p: V, d: V, tint: number, kind = 5, radius = 0, turn: V = zero) {
    add(radius ? rounded(d, radius) : new T.BoxGeometry(...d), tint, kind, p, turn)
  }
  // Noncircular, gathered rings. The radii are metric. Y is the
  // fraction of the segment except on the head and camera.
  function cloth(bands: V[], tint: number, kind: number, phase: number, sides = count) {
    const g = new T.BufferGeometry(),
      v: number[] = [],
      indices: number[] = []
    if (kind === 2) sides += mobile ? 5 : 11
    for (const [i, [y, w, d]] of bands.entries()) {
      for (let j = 0; j < sides; j++) {
        const a = (j * 2 * Math.PI) / sides
        const ripple = 0.037 * Math.sin(5 * a + 3 * y + phase) + 0.053 * Math.cos(3 * a - 5 * y + phase)
        const rippleY = 0.019 * Math.cos(2 * a + 7 * y + phase) + 0.01 * Math.sin(5 * a - 9 * y)
        const compression =
          kind === 2
            ? Math.cos(4.76 * a + phase + y * 8.51) * 0.027 +
              0.056 * Math.cos(y * 31.31 + 2.26 * Math.cos(a + phase)) * (0.317 + 0.683 * y)
            : 0
        v.push(
          w * (1 + ripple + compression) * Math.sin(a),
          y + rippleY + 0.53 * compression,
          d * (1 + ripple + compression) * Math.cos(a)
        )
        if (i) {
          const f = (i - 1) * sides + j,
            t = (i - 1) * sides + ((j + 1) % sides)
          indices.push(f, t, f + sides, t, t + sides, f + sides)
        }
      }
    }
    const end = (bands.length - 1) * sides
    for (let j = 1; j < sides - 1; j++) indices.push(0, j + 1, j, end, end + j, end + j + 1)
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
    g.setIndex(indices)
    g.computeVertexNormals()
    add(g, tint, kind)
  }
  const twill = 0x62747f,
    trim = 0x344955,
    denim = 0x434b52,
    cuff = 0x28363d
  const charcoal = 0x242b2e,
    rubber = 0x171c1e,
    steel = 0x717e80,
    hide = 0x47382b
  // A lined windbreaker over the belt, with a short funnel neck.
  cloth(
    [
      [-0.24, 0.152, 0.111],
      [-0.21, 0.197, 0.135],
      [-0.14, 0.198, 0.133],
      [-0.117, 0.183, 0.129],
      [-0.079, 0.21, 0.151],
      [0.027, 0.224, 0.153],
      [0.095, 0.212, 0.145],
      [0.188, 0.201, 0.139],
      [0.24, 0.205, 0.14],
      [0.292, 0.193, 0.134],
      [0.484, 0.195, 0.136],
      [0.69, 0.221, 0.151],
      [0.818, 0.222, 0.147],
      [0.939, 0.239, 0.135],
      [1.041, 0.23, 0.125],
      [1.125, 0.174, 0.111],
      [1.16, 0.118, 0.091],
      [1.235, 0.119, 0.114],
      [1.294, 0.121, 0.114],
      [1.311, 0.084, 0.08],
    ],
    twill,
    1,
    1.76,
    count + 8
  )
  oval([0, 1.284, 0], [0.093, 0.246, 0.089], 0x2b3030)
  // A soft canvas camera pouch on the left hip. The webbing is shaded
  // on the shell itself so it follows each fold without hovering.
  box([-0.185, 0.037, -0.034], [0.143, 0.355, 0.226], 0x3c3d35, 0, 0.024)
  box([-0.183, 0.088, -0.144], [0.129, 0.163, 0.021], hide, 0, 0.009)
  box([-0.185, 0.026, -0.159], [0.031, 0.066, 0.013], 0x766143, 6)
  for (const sign of [-1, 1]) {
    const side = sign < 0 ? left : right
    bone = side
    cloth(
      [
        [-0.211, 0.021, 0.024],
        [-0.146, 0.062, 0.057],
        [0.009, 0.087, 0.089],
        [0.081, 0.087, 0.087],
        [0.302, 0.073, 0.077],
        [0.489, 0.066, 0.071],
        [0.544, 0.073, 0.073],
        [0.611, 0.064, 0.069],
        [0.754, 0.069, 0.072],
        [0.803, 0.063, 0.061],
        [0.868, 0.074, 0.071],
        [0.926, 0.067, 0.064],
        [1.062, 0.06, 0.057],
        [1.151, 0.041, 0.041],
        [1.21, 0.01, 0.01],
      ],
      twill,
      2,
      sign * 0.91
    )
    bone = side + 1
    cloth(
      [
        [-0.191, 0.018, 0.025],
        [-0.106, 0.051, 0.052],
        [0.024, 0.063, 0.068],
        [0.133, 0.065, 0.068],
        [0.216, 0.059, 0.059],
        [0.27, 0.067, 0.071],
        [0.351, 0.055, 0.061],
        [0.488, 0.055, 0.059],
        [0.527, 0.048, 0.051],
        [0.596, 0.061, 0.06],
        [0.666, 0.049, 0.049],
        [0.702, 0.058, 0.056],
        [0.766, 0.052, 0.05],
        [0.816, 0.039, 0.041],
        [0.86, 0.041, 0.043],
      ],
      twill,
      2,
      sign * 2.57
    )
    cloth(
      [
        [0.805, 0.039, 0.041],
        [0.828, 0.046, 0.046],
        [0.878, 0.044, 0.043],
        [0.966, 0.042, 0.041],
        [0.99, 0.034, 0.032],
      ],
      cuff,
      0,
      sign
    )
    bone = side + 2
    cloth(
      [
        [-0.12, 0.041, 0.038],
        [-0.039, 0.096, 0.126],
        [0.131, 0.109, 0.122],
        [0.238, 0.102, 0.11],
        [0.291, 0.098, 0.108],
        [0.419, 0.093, 0.108],
        [0.536, 0.09, 0.097],
        [0.603, 0.084, 0.09],
        [0.636, 0.085, 0.093],
        [0.706, 0.087, 0.1],
        [0.752, 0.083, 0.088],
        [0.804, 0.086, 0.09],
        [0.847, 0.078, 0.081],
        [0.914, 0.081, 0.086],
        [0.966, 0.075, 0.08],
        [1.084, 0.068, 0.065],
        [1.133, 0.032, 0.049],
      ],
      denim,
      2,
      sign * 1.911
    )
    bone = side + 3
    cloth(
      [
        [-0.145, 0.016, 0.032],
        [-0.084, 0.072, 0.069],
        [0.077, 0.076, 0.083],
        [0.119, 0.066, 0.074],
        [0.206, 0.074, 0.086],
        [0.376, 0.074, 0.076],
        [0.56, 0.06, 0.068],
        [0.73, 0.061, 0.066],
        [0.838, 0.066, 0.064],
        [0.873, 0.058, 0.052],
        [0.922, 0.068, 0.072],
        [1.05, 0.065, 0.069],
        [1.072, 0.053, 0.055],
      ],
      denim,
      2,
      sign * 0.51
    )
    bone = side + 4
    workShoe(add, sign, count)
  }

  bone = head
  // The brow is shaded by the low peak and the rubber eyecup. A nape,
  // ears and a high collar are all that can be seen in profile.
  oval([0, 0.002, 0.014], [0.094, 0.121, 0.11], 0x392b23)
  oval([0, -0.044, -0.027], [0.085, 0.09, 0.086], 0x563e30)
  for (const sign of [-1, 1]) oval([sign * 0.087, -0.019, 0.004], [0.014, 0.028, 0.02], 0x785442, 4)
  oval([0, 0.056, 0.016], [0.102, 0.081, 0.119], 0x303939)
  oval([0, 0.037, -0.094], [0.096, 0.012, 0.089], 0x273030, 0, [-0.163, 0, 0])
  oval([0, 0.135, 0.023], [0.012, 0.006, 0.012], 0x252c2e)

  bone = cameraRig
  function barrel(p: V, radius: number, length: number, tint: number, kind = 5) {
    add(new T.CylinderGeometry(radius, radius, length, count + 6), tint, kind, p, [-Math.PI / 2, 0, 0])
  }
  // A late-nineties tape transport, lens hood, eyepiece and top handle.
  box([0.004, -0.003, 0.144], [0.136, 0.121, 0.169], 0x343a40, 5, 0.011)
  box([0.014, -0.007, 0.229], [0.091, 0.104, 0.047], charcoal, 5, 0.006)
  box([-0.066, -0.004, 0.137], [0.019, 0.102, 0.153], 0x535d61, 5, 0.005)
  box([-0.078, -0.002, 0.136], [0.006, 0.077, 0.124], charcoal)
  box([-0.063, -0.012, 0.061], [0.012, 0.057, 0.005], steel, 6)
  box([-0.055, 0.028, 0.05], [0.023, 0.026, 0.024], 0x25292b, 5, 0.004)
  box([0.056, -0.008, 0.14], [0.047, 0.107, 0.131], rubber, 5, 0.012)
  box([-0.022, 0.071, 0.134], [0.036, 0.022, 0.17], 0x353e42, 5, 0.006)
  for (const z of [0.071, 0.189]) box([-0.022, 0.058, z], [0.031, 0.033, 0.019], charcoal)
  barrel([-0.012, 0.013, 0.244], 0.026, 0.056, rubber)
  barrel([-0.012, 0.013, 0.275], 0.034, 0.018, rubber)
  barrel([0.051, 0.055, 0.078], 0.02, 0.109, 0x333638)
  oval([0.051, 0.055, 0.023], [0.023, 0.021, 0.031], rubber, 0)
  barrel([0, 0, 0.062], 0.047, 0.092, charcoal)
  barrel([0, 0, 0.038], 0.052, 0.031, 0x1b2124)
  barrel([0, 0, 0.019], 0.053, 0.009, steel, 6)
  barrel([0, 0, 0.01], 0.055, 0.012, rubber)
  barrel([0, 0, 0], 0.051, 0.011, 0x131b26, 7)
  box([-0.052, 0.033, 0.054], [0.012, 0.008, 0.015], 0xc58735, 8)
  // Support the lens from below with the left hand. The right fingers
  // wrap over the transport beneath a padded retaining strap.
  const skin = 0xb2896d
  oval([-0.043, -0.069, 0.081], [0.056, 0.024, 0.046], skin, 4, [0, 0.29, 0.14])
  oval([-0.082, -0.086, 0.115], [0.037, 0.036, 0.047], skin, 4, [-0.69, -0.29, 0.04])
  oval([-0.066, -0.025, 0.089], [0.018, 0.042, 0.019], skin, 4, [0.35, 0, -0.282])
  oval([0.088, -0.009, 0.152], [0.028, 0.057, 0.057], skin, 4, [0.14, 0.07, 0])
  oval([0.101, -0.051, 0.191], [0.034, 0.045, 0.036], skin, 4, [-0.52, 0.014, -0.172])
  for (let i = 0; i < 4; i++) {
    const x = 0.029 - 0.003 * i
    oval(
      [x, -0.055, 0.031 + i * 0.017],
      [0.034, 0.01, 0.0091],
      i % 2 ? skin : 0xb98869,
      4,
      [0, 0.136, -0.462]
    )
    oval([0.077, 0.024 - 0.017 * i, 0.073 + 0.004 * i], [0.022, 0.0087, 0.024], skin, 4, [0, 0.281, -0.133])
  }
  box([0.11, -0.003, 0.144], [0.01, 0.049, 0.118], rubber, 0, 0.004, [0.097, 0.061, 0.078])
  box([0.116, -0.004, 0.151], [0.007, 0.039, 0.086], trim, 0, 0.003, [0.097, 0.061, 0.078])
  return bundle(xyz, normals, rgb, parts, uv, faces)
}
