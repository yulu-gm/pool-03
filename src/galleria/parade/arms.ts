import * as T from 'three'
import { type V, type Joinery, k, TAU, plus, sub, scale, unit, cross, sin, cos, random } from '../kit.ts'
import { type Ring, sweep, skin, wire, cubic, arc, bell, sat } from './paper.ts'

// Arms hang on a pair of bent rods, one set lower and further forward.
// Each has a stop at the elbow. Drawing the cord rotates the whole spar
// (including the wire fingers) inwards to get through the service lift.
const hinge = (s: number): V => [s * 0.851, 2.191, s < 0 ? 0.117 : 0.075]
const rake = (s: number) => (s < 0 ? 0.398 : 0.829)
// Loose black fabric pinned over a thin frame. The inside of the bend
// gathers into oblique creases. The unsupported lower edge falls past
// the elbow, and the wrist has a small puckered, double-turned hem.
function broadcloth(side: number, forearm: boolean) {
  return (angle: number, along: number): [number, number] => {
    const a = angle * side,
      t = along,
      face = cos(a)
    const bias = 0.82 * side + 1.7 * t + 0.4 * sin(a + 5 * t)
    const warp = 0.052 * sin(6 * a + bias) + 0.031 * cos(11 * a - bias) + 0.035 * sin(3 * a - bias)
    const seam = Math.pow(0.5 + 0.5 * cos(a - 0.72 - 0.37 * t), 88)
    const draw = (forearm ? -1 : 1) * sin(a + 0.21 * side)
    const crease = t + 0.088 * draw + 0.054 * sin(2 * a + 0.31 * side + 3.8 * t)
    const gathers =
      (0.81 + 0.39 * draw) *
      (0.138 * bell((crease - 0.219) / 0.069) -
        0.145 * bell((crease - 0.302) / 0.036) +
        0.091 * bell((crease - 0.361) / 0.054) -
        0.081 * bell((crease - 0.426) / 0.047))
    const dart = 0.111 * bell((crease + 0.133 * face - 0.648) / 0.072)
    const fullness = forearm ? 0.109 * arc(t) * (1 - draw) : -0.018
    const cuff = forearm ? sat((t - 0.834) * 8.76) : 0
    const tuck = 0.048 * sin(2 * a + side * 0.67) + 0.011 * cos(5 * a - 0.66 * side)
    const fold =
      1 + (0.48 + 0.52 * arc(t)) * warp + 0.054 * seam + (gathers + fullness - dart) * sat(8 * t) * (1 - cuff)
    return [fold, 0.019 * face * arc(t) + cuff * tuck]
  }
}
export function shoulders(g: Joinery) {
  for (const s of [-1, 1]) {
    const [x, y, z] = hinge(s)
    sweep(
      g,
      [
        [x, y - 0.151, z, 0.064, 0.085],
        [x, y - 0.103, z, 0.143, 0.133],
        [x, y + 0.009, z, 0.173, 0.172],
        [x - 0.016 * s, 2.352, z - 0.012, 0.191, 0.175],
        [x - 0.025 * s, 2.426, z - 0.025, 0.177, 0.177],
        [x - 0.033 * s, 2.491, z - 0.031, 0.17, 0.167],
        [x - 0.036 * s, 2.554, z - 0.038, 0.166, 0.159],
        [x - 0.039 * s, 2.621, z - 0.049, 0.168, 0.166],
        [x - 0.041 * s, 2.705, z - 0.057, 0.159, 0.173],
        [x - 0.044 * s, 2.805, z - 0.064, 0.151, 0.182],
        [x - 0.049 * s, 2.905, z - 0.076, 0.167, 0.197],
        [x - 0.05 * s, 3.004, z - 0.09, 0.169, 0.22],
        [x - 0.05 * s, 3.081, z - 0.098, 0.176, 0.237],
        [x - 0.074 * s, 3.265, z - 0.122, 0.185, 0.26],
        [x - 0.117 * s, 3.485, z - 0.152, 0.221, 0.279],
        [s * 0.706, 3.543, -0.054, 0.224, 0.277],
        [s * 0.682, 3.607, -0.037, 0.205, 0.262],
        [s * 0.64, 3.648, 0.0, 0.166, 0.204],
        [s * 0.61, 3.662, 0, 0.114, 0.118],
        [s * 0.59, 3.671, 0, 0.022],
      ],
      0x1b191b,
      k.sail,
      35,
      broadcloth(s, false),
    )
    // The slender supports under the loose sleeves disappear into
    // the drape, not the floor. Only one is readily visible head-on.
    wire(
      g,
      [
        [x, y - 0.099, z - 0.029],
        [s * 0.677, 1.631, 0.012],
        [s * 0.449, 1.232, 0.004],
      ],
      0.012,
      0x222023,
      k.steel,
    )
  }
}

function armature(s: number) {
  const a = rake(s),
    length = s < 0 ? 1.177 : 0.976
  // x is transverse in the plane of the palm. Both palms curl towards
  // the operator. The distal joints are not five identical straight rods.
  function palm(x: number, t: number, z: number): V {
    return [s * (t * sin(a) + x * cos(a)), t * cos(a) - x * sin(a), z + 0.157 * t + 0.047 * t * t]
  }
  const ring = (t: number, x: number, z: number, w: number, d: number): Ring => [...palm(x, t, z), w, d]
  function sleeve(g: Joinery) {
    sweep(
      g,
      [
        ring(-0.088, -0.03, 0, 0.116, 0.112),
        ring(0.02, 0.013, 0, 0.187, 0.177),
        ring(0.099, 0.031, -0.008, 0.194, 0.188),
        ring(0.149, 0.035, -0.01, 0.199, 0.189),
        ring(0.203, 0.038, -0.011, 0.203, 0.196),
        ring(0.257, 0.046, -0.012, 0.205, 0.2),
        ring(0.317, 0.048, -0.011, 0.204, 0.195),
        ring(0.371, 0.053, -0.009, 0.201, 0.184),
        ring(0.424, 0.051, -0.012, 0.203, 0.18),
        ring(0.486, 0.055, -0.017, 0.201, 0.177),
        ring(0.553, 0.05, -0.024, 0.197, 0.176),
        ring(0.619, 0.045, -0.03, 0.19, 0.169),
        ring(0.697, 0.041, -0.036, 0.188, 0.167),
        ring(0.76, 0.037, -0.033, 0.191, 0.165),
        ring(0.813, 0.031, -0.029, 0.202, 0.171),
        ...(s < 0 ? [ring(0.892, 0.032, -0.021, 0.205, 0.176), ring(0.976, 0.029, -0.019, 0.21, 0.173)] : []),
        ring(length - 0.115, 0.027, -0.014, 0.218, 0.161),
        ring(length - 0.073, 0.022, 0, 0.239, 0.172),
        ring(length - 0.056, 0.021, 0, 0.229, 0.159),
        ring(length - 0.046, 0.022, 0, 0.242, 0.177),
        ring(length + 0.002, 0.019, 0, 0.253, 0.18),
        ring(length + 0.009, 0.019, 0, 0.248, 0.176),
        ring(length + 0.018, 0.018, 0, 0.256, 0.18),
        ring(length + 0.039, 0.015, 0, 0.258, 0.18),
        ring(length + 0.053, 0.012, 0, 0.252, 0.175),
        ring(length + 0.058, 0.012, 0, 0.241, 0.167),
        ring(length + 0.047, 0.012, 0, 0.228, 0.157),
        ring(length - 0.045, 0.014, 0, 0.185, 0.113),
        ring(length - 0.073, 0.014, 0, 0.139, 0.084),
      ],
      0x201e20,
      k.sail,
      43,
      broadcloth(s, true),
      [cos(a), -s * sin(a), 0],
      5,
    )
  }
  return { sleeve, socket: palm(0, length + 0.048, 0) }
}

function spray(g: Joinery, s: number) {
  const r = random(s < 0 ? 41761 : 535471)
  // Both wire palms have set at an angle to the sewn cuff. One is
  // turned out sharply, knuckles edge-on to the camera, the other is
  // rolled back. The thumb and the little finger are at different depths.
  const bent = s < 0 ? 1.392 : 1.51
  const twist = s < 0 ? -0.58 : 0.23,
    lift = s < 0 ? 0.186 : 0.17
  function hand(x: number, y: number, z: number): V {
    const u = x * cos(twist) - z * sin(twist)
    const h = z * cos(twist) + x * sin(twist)
    const v = y * cos(lift) - h * sin(lift)
    return [s * (v * sin(bent) + u * cos(bent)), v * cos(bent) - u * sin(bent), h * cos(lift) + y * sin(lift)]
  }
  const moss = 0x748546
  const mesh = 0x90896c
  const buds = [
    0xcc421c, 0xae252b, 0x913345, 0xda6972, 0xd19592, 0xaa4968, 0x922735, 0xd68e25, 0xcca52d, 0xdbbd56,
    0xe1ca77, 0xcdccb6, 0xd6d3ba, 0xebe1c3, 0x8f8251, 0x694670, 0x697fa2, 0x404d77, 0x657339,
  ]
  function floret(p: V, out: V, size: number) {
    // Stagger the rings of a blossom and rumple the paper edges.
    const shade = buds[Math.floor(r() * buds.length)],
      a = r() * TAU
    const n = unit(plus(out, [r() - 0.5, r() - 0.5, r() - 0.5]))
    const right = unit(cross(n, [0, 1, 0])),
      up = unit(cross(n, right))
    function radial(t: number, d: number, lift: number): V {
      return plus(
        p,
        scale(plus(scale(n, lift), plus(scale(right, d * cos(t + a)), scale(up, d * sin(t + a)))), size),
      )
    }
    const count = 5 + Math.floor(3 * r()),
      curl = 0.22 + 0.435 * r()
    // Two folds per petal. The silk carries a darker vein along the
    // fold, fading into a shrunken ochre heart.
    skin(
      g,
      count * 2,
      2,
      (u, v) => {
        const seam = Math.round(u * count * 2) % 2
        const wide = 0.819 + 0.13 * sin(7 * a + TAU * u * 3) + 0.087 * cos(a + TAU * u * 5)
        const lip = seam ? 0.98 : 0.732
        const d = (0.016 + v * lip) * wide
        const h = 0.26 + v * curl - 0.18 * arc(v) + 0.152 * sin(a + TAU * u * 3) + 0.198 * seam * v
        return radial(TAU * u + 0.38 * v, d, h)
      },
      shade,
      k.flower,
      (_, u, v) => [u * count, v],
      true,
      true,
    )
    // Staggered florets and small seed heads break the net outline.
    if (r() < 0.648) {
      const tip = radial(0.21, 0.877, 0.412)
      const col = buds[Math.floor(r() * buds.length)]
      for (let i = 0; i < 4; i++) {
        const t = (i * TAU) / 4
        const q = (w: number, l: number, b: number) => plus(tip, sub(radial(t + w, l, b), p))
        g.panel(
          tip,
          q(-0.719, 0.424, 0.283),
          q(0.022, 0.471, 0.504),
          q(0.738, 0.411, 0.251),
          col,
          k.flower,
          undefined,
          [0, 0, 0, 1, 0.5, 1, 1, 0.61],
        )
      }
    }
    if (r() < 0.394) {
      const dir = radial(0.56, 1.317, -0.31)
      g.panel(
        radial(0, 0.1, -0.173),
        radial(0.32, 0.932, -0.14),
        dir,
        radial(0.764, 0.838, -0.19),
        0x65702d,
        k.flower,
      )
    }
  }
  // Pull a coarse net over the thumb, four fingers and the heel. It
  // shows through in the irregular gaps between the dried florets.
  function net(
    curve: (t: number) => V,
    rad: (v: number) => number,
    along: number,
    around: number,
    amount: number,
    flat = 1,
  ) {
    const table = Array.from({ length: along + 1 }, (_, i) => curve(i / along))
    const tangent = (t: number) => unit(sub(curve(t + 0.006), curve(t - 0.006)))
    const angle = (v: number, theta: number) => {
      const n = tangent(v),
        x = unit(cross(n, [0, 0, 1])),
        z = unit(cross(x, n))
      return plus(scale(x, sin(theta)), scale(z, cos(theta) * flat))
    }
    const surface = (u: number, v: number, lift: number) => {
      const b = TAU * u + 0.1 * sin(6 * v)
      const w = rad(v) * (1 + 0.057 * sin(3 * b + 6 * v) + 0.061 * sin(b * 5 - 4 * v))
      return plus(curve(v), scale(angle(v, b), lift * w))
    }
    skin(
      g,
      around,
      along,
      (u, v) => surface(u, v, 0.798),
      moss,
      k.flower,
      (_, u, v) => [u, -1 - v],
    )
    const length = Math.hypot(...sub(table[along], table[0]))
    const cells = Math.round((TAU * rad(0.32)) / 0.029)
    skin(
      g,
      around,
      along,
      (u, v) => surface(u, v, 1),
      mesh,
      k.chickenWire,
      (_, u, v) => [u * cells, (v * length) / 0.026],
    )
    for (let i = 0; i < amount; i++) {
      const u = (i * 0.61803398875 + 0.16 * r()) % 1,
        v = (i + 0.84 * r()) / amount
      if (flat < 1 && v < 0.253) continue
      const n = angle(v, u * TAU + 0.1 * sin(6 * v))
      const base = surface(u, v, 0.908 + r() * 0.153)
      // Keep cut petals and their foil backing away from the cuff.
      // The wire heel itself continues down inside the sleeve.
      const distance = s * base[0] * sin(rake(s)) + base[1] * cos(rake(s))
      if (distance < 0.079 && Math.hypot(base[0], base[1], base[2]) < 0.327) continue
      floret(base, n, (0.023 + 0.031 * r()) * (flat < 1 ? 1.154 : 1))
      if (i % 3 === 0) {
        const edge = unit(cross(n, tangent(v)))
        const leaf = plus(base, scale(n, 0.021))
        const top = plus(leaf, scale(plus(tangent(v), scale(n, r() * 0.57)), 0.041))
        g.panel(
          base,
          plus(leaf, scale(edge, -0.017)),
          top,
          plus(leaf, scale(edge, 0.013)),
          i % 2 === 0 ? 0x647037 : 0x404725,
          k.flower,
        )
      }
    }
  }
  net(
    (v) => hand(-0.008 - 0.015 * sin(v * 3), -0.095 + 0.47 * v, 0.013 * v),
    (v) => 0.081 + 0.147 * arc(0.046 + v * 0.858) - 0.056 * v ** 6,
    10,
    17,
    103,
    0.599,
  )
  // Each line gives the knuckle, middle and distal bends and the tip.
  // The little finger on the lower hand hangs below the other three.
  const digits: V[][] = [
    [
      [-0.143, 0.085, 0.018],
      [-0.272, 0.119, 0.076],
      [-0.386, 0.221, 0.121],
      [-0.433, 0.353, 0.148],
    ],
    [
      [-0.126, 0.252, 0.014],
      [-0.224, 0.454, 0.054],
      [-0.316, 0.73, 0.14],
      [-0.389, 0.749, 0.325],
    ],
    [
      [-0.044, 0.286, 0.044],
      [-0.086, 0.509, 0.046],
      [-0.071, 0.766, 0.144],
      [-0.105, 0.858, 0.292],
    ],
    [
      [0.063, 0.26, 0.021],
      [0.108, 0.521, 0.014],
      [0.127, 0.714, 0.153],
      [0.197, 0.741, 0.329],
    ],
    [
      [0.133, 0.204, 0.019],
      [0.256, 0.331, 0.048],
      [0.341, 0.587, 0.083],
      [0.4, 0.591, 0.226],
    ],
  ]
  digits.forEach((row, i) => {
    const t = row.map(([x, y, z]) => {
      const lower = s > 0
      const flex = lower && i > 1 ? (y - 0.26) * 0.09 : 0.0
      return hand(
        (x + flex) * 0.927,
        y * (lower ? 0.839 : 0.876),
        z * (lower ? 0.786 : 0.825) + 0.095 * y * y,
      )
    })
    net(
      (v) => cubic(t[0], t[1], t[2], t[3], v),
      (v) => (i === 0 ? 0.074 : 0.062) * (1 - 0.176 * v - 0.779 * v ** 13),
      8,
      9,
      i === 0 ? 23 : 35,
    )
  })
}

export function forearms(add: (name: string, draw: (g: Joinery) => void) => T.Group, crown: T.Group) {
  const wrists: T.Group[] = []
  const hinges = [-1, 1].map((s) => {
    const { sleeve, socket } = armature(s)
    const arm = add(s < 0 ? 'high-sleeve' : 'low-sleeve', sleeve)
    const palm = add(s < 0 ? 'high-palm' : 'low-palm', (g) => spray(g, s))
    palm.position.set(...socket)
    arm.add(palm)
    wrists.push(palm)
    arm.position.set(...hinge(s))
    crown.add(arm)
    return arm
  })
  const tension: [number, number] = [0, 0]
  function close(value: number, other = value) {
    tension[0] = value
    tension[1] = other
    // Stops at both elbows pull the hoops just clear of the shoulders.
    // When folded, the shorter hand turns on edge beside the mask.
    hinges[0].rotation.set(0.107 * value, 0, -0.402 * value)
    hinges[1].rotation.set(0.181 * other, 0, 0.826 * other)
    wrists[0].rotation.set(-0.294 * value, -0.25 * value, -1.034 * value)
    wrists[1].rotation.set(0.338 * other, 0.736 * other, 0.723 * other)
  }
  return { hinges, wrists, close, tension }
}
