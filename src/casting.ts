import * as T from 'three'
import type { Kit } from './workshop'
import { X, dirZ } from './workshop'
import { screw } from './hardware'

const brass = 0xbda06b
// Draw the sand-casting pattern in millimetres. An 8 has a smaller
// counter above the waist and a little overshoot at the baseline.
function pattern(eight: boolean) {
  const s = new T.Shape()
  if (eight) {
    s.moveTo(-38, 8)
    s.bezierCurveTo(-71, 25, -87, 47, -87, 78)
    s.bezierCurveTo(-87, 122, -46, 151, 1, 151)
    s.bezierCurveTo(51, 151, 90, 123, 90, 84)
    s.bezierCurveTo(90, 51, 68, 28, 39, 13)
    s.bezierCurveTo(84, -13, 99, -32, 99, -70)
    s.bezierCurveTo(99, -121, 56, -153, 0, -153)
    s.bezierCurveTo(-57, -153, -99, -124, -99, -76)
    s.bezierCurveTo(-99, -39, -76, -11, -38, 8)
    const top = new T.Path()
    top.moveTo(18, 24)
    top.bezierCurveTo(44, 40, 56, 63, 54, 87)
    top.bezierCurveTo(52, 119, 30, 133, 1, 133)
    top.bezierCurveTo(-28, 133, -48, 114, -48, 92)
    top.bezierCurveTo(-48, 66, -26, 49, 18, 24)
    const lower = new T.Path()
    lower.moveTo(-17, -5)
    lower.bezierCurveTo(-48, -24, -61, -46, -61, -75)
    lower.bezierCurveTo(-61, -113, -35, -134, 0, -134)
    lower.bezierCurveTo(33, -134, 58, -117, 58, -86)
    lower.bezierCurveTo(58, -49, 22, -27, -17, -5)
    s.holes.push(top, lower)
  } else {
    s.moveTo(-73, -146)
    s.lineTo(-73, -133)
    s.bezierCurveTo(-23, -130, -19, -126, -19, -103)
    s.lineTo(-19, 85)
    s.bezierCurveTo(-19, 103, -29, 104, -49, 98)
    s.lineTo(-76, 90)
    s.lineTo(-79, 104)
    s.lineTo(18, 149)
    s.lineTo(29, 149)
    s.lineTo(29, -103)
    s.bezierCurveTo(29, -127, 36, -130, 77, -133)
    s.lineTo(77, -146)
    s.closePath()
  }
  const g = new T.ExtrudeGeometry(s, {
    depth: 17,
    bevelEnabled: true,
    bevelOffset: 0,
    bevelThickness: 3.4,
    bevelSize: 3.4,
    bevelSegments: 2,
    curveSegments: 10,
  })
  g.scale(0.001, 0.001, 0.001)
  return g
}
export function numberBoard(k: Kit) {
  const { shell, cyl, box, add } = k
  // Four stand-offs keep the cast back free of damp masonry.
  for (const x of [-0.521, 0.521])
    for (const y of [-0.221, 0.221]) {
      cyl([x, y, 0.017], 0.026, 0.046, 0x585242, 146, dirZ, 0.024, 14)
      cyl([x, y, 0.004], 0.037, 0.009, 0x30312a, 146, dirZ, 0.031, 14)
      screw(k, [x, y, 0.072], 0.0137, 0xa3865d)
    }
  shell(
    [0, 0, 0.029],
    [
      [1.224, 0.624, 0.032, 0],
      [1.233, 0.636, 0.034, 0.008],
      [1.225, 0.628, 0.03, 0.019],
      [1.217, 0.621, 0.027, 0.024],
    ],
    0x504533,
    149,
    X,
    4
  )
  shell(
    [0, 0, 0.051],
    [
      [1.191, 0.593, 0.026, 0],
      [1.184, 0.58, 0.024, 0.012],
      [1.163, 0.561, 0.019, 0.021],
    ],
    0x23312e,
    150,
    X,
    5
  )
  // A double raised fillet catches the light just above the black enamel.
  for (const [w, h, l, z] of [
    [1.193, 0.592, 0.016, 0.065],
    [1.122, 0.521, 0.005, 0.074],
  ]) {
    shell(
      [0, 0, z],
      [
        [w, h, 0.021, 0],
        [w - 0.003, h - 0.003, 0.019, 0.007],
        [w - l, h - l, 0.016, 0.008],
        [w - l - 0.005, h - l - 0.005, 0.014, -0.009],
      ],
      brass,
      149,
      X,
      5,
      false
    )
  }
  const one = pattern(false),
    eight = pattern(true)
  for (const [i, x] of [-0.276, -0.021, 0.244].entries()) {
    for (const y of [-0.089, 0.087]) {
      const dx = i === 0 ? 0.006 : y > 0 ? -0.065 : -0.076
      cyl([x + dx, y, 0.081], 0.006, 0.024, 0x5d5033, 146, dirZ, 0.007, 9)
    }
    add(i === 0 ? one : eight, [x, 0.003, 0.089], [1, 1, 1], 0xd3b275, 149, [0, 0, [0.004, -0.007, 0.006][i]])
  }
  one.dispose()
  eight.dispose()
  for (const s of [-1, 1])
    box([0.472 * s, 0.0, 0.072], [0.037, 0.037, 0.008], brass, 149, [0, 0, Math.PI * 0.25])
}

// The atrium side of the passage has an air return above each opening.
// Its face and insects screen sit in the depth of the stone lintel.
export function courtReturn(k: Kit) {
  const { box, bevel } = k
  const base = -0.416
  for (const s of [-1, 1]) {
    box([s * 0.935, 1.241, base], [0.021, 2.34, 0.021], 0x857553, 149)
    box([s * 0.925, 0.169, base - 0.002], [0.12, 0.302, 0.027], 0x706247, 149)
    bevel([s * 0.931, 0.035, base], [0.143, 0.069, 0.062], 0x535244, 146, 0.007)
    for (const y of [0.064, 0.292, 1.327, 2.166])
      screw(k, [s * 0.946, y, base - 0.017], 0.006, 0x897657, [0, Math.PI, 0])
  }
  bevel([0, 2.563, base + 0.015], [2.071, 0.052, 0.121], 0x938771, 143, 0.008)
  box([0, 2.604, base + 0.025], [2.124, 0.034, 0.139], 0xbcb298, 143)
  box([0, 2.826, -0.351], [1.478, 0.269, 0.045], 0x383d36, 146)
  box([0, 2.826, -0.376], [1.387, 0.212, 0.009], 0x161e1a, 6)
  for (const a of [-1, 1]) {
    box([0, 2.826 + a * 0.119, -0.393], [1.469, 0.024, 0.043], 0x625c4d, 146)
    box([a * 0.715, 2.826, -0.393], [0.037, 0.214, 0.039], 0x746e5d, 146)
    for (const t of [-1, 1])
      screw(k, [a * 0.715, 2.826 + t * 0.084, -0.414], 0.006, 0x838071, [0, Math.PI, 0])
  }
  for (let j = 0; j < 7; j++)
    box([0, 2.826 + (j - 3) * 0.029, -0.398], [1.409, 0.009, 0.036], 0x4d5247, 146, [-0.47, 0, 0])
  for (const s of [-1, 0, 1]) box([s * 0.447, 2.826, -0.413], [0.014, 0.211, 0.019], 0x706555, 146)
}
