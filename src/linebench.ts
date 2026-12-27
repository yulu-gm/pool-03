// The three DC movements share their paper scale. Each needle and its
// counterweight are separate, so oblique views have the right parallax.
import * as T from 'three'
import { type Kit, type Studio, X, dirZ, pi, up, steel, ivory } from './workshop'
import { crystal } from './instruments'
import { graphic, fill, border, line, type, stain, burgundy, ink } from './print'
import { STOREY } from './towers'

const charcoal = 0x20221f,
  brass = 0x987839
const angles = [-0.26, 0.09, -0.477]
const scale = graphic('ammeter-80', 304, 184, (g, w, h) => {
  fill(g, '#dddbc8', 0, 0, w, h)
  // The card is recessed under a black liner with a shadow at the top.
  const shadow = g.createLinearGradient(0, 0, 0, 56)
  shadow.addColorStop(0, '#211b13b3')
  shadow.addColorStop(0.33, '#60533a30')
  shadow.addColorStop(1, '#7c5f3b00')
  g.fillStyle = shadow
  g.fillRect(0, 0, w, 56)
  for (let i = -20; i <= 20; i++) {
    const a = i * 0.0342,
      major = !(i % 5)
    const r = major ? 122 : 135,
      color = i >= 15 ? burgundy : ink
    line(
      g,
      color,
      major ? 2.95 : 1.56,
      152 + 146 * Math.sin(a),
      165 - 146 * Math.cos(a),
      152 + r * Math.sin(a),
      165 - r * Math.cos(a)
    )
    if (!(i % 10))
      type(
        g,
        String((i + 20) * 2),
        152 + 108 * Math.sin(a),
        165 - 108 * Math.cos(a),
        15,
        color,
        24,
        'bold monospace'
      )
  }
  type(g, 'mA', 152, 94, 23, ink, 62, 'bold serif')
  type(g, 'DC   1.5', 152, 115, 11, '#605940', 68, 'bold monospace')
  type(g, 'M–80', 48, 153, 12, '#5a5542', 49, 'bold monospace')
  border(g, '#372f26', 1, 1, w - 2, h - 2, 4)
  stain(g, w, h, 0.138)
})
const labels = ['L–00', 'L–05', 'AUX'].map((name, i) =>
  graphic('meter-circuit-' + i, 55, 20, (g, w, h) => {
    fill(g, '#dddbc8', 0, 0, w, h)
    type(g, name, w * 0.5, h * 0.5, 16, ink, w - 3, 'bold monospace')
  })
)
const indexes = ['ZERO', 'RANGE'].map((name, i) =>
  graphic('line-range-' + i, 122, 108, (g, w, h) => {
    fill(g, '#9e9a88', 0, 0, w, h)
    for (let j = -6; j <= 6; j++) {
      const a = j * 0.329
      const major = !(j % 3)
      line(
        g,
        ink,
        major ? 2.3 : 1.2,
        61 + 43 * Math.sin(a),
        55 - 43 * Math.cos(a),
        61 + (major ? 35 : 39) * Math.sin(a),
        55 - (major ? 35 : 39) * Math.cos(a)
      )
      if (major)
        type(
          g,
          (i ? ['×.1', '×1', '×2', '×5', '×10'] : ['−', '', '0', '', '+'])[2 + j / 3],
          61 + 52 * Math.sin(a),
          55 - 52 * Math.cos(a),
          10,
          ink,
          17,
          'bold monospace'
        )
    }
    fill(g, '#262922', 34, 87, 54, 16)
    type(g, name, 61, 95, 12, '#eadfc4', 48, 'bold monospace')
    stain(g, w, h, 0.16)
  })
)
const poles = graphic('test-points', 84, 26, (g, w, h) => {
  fill(g, '#373932', 0, 0, w, h)
  type(g, '+   DC   –', 42, 13, 15, '#dfd3b9', 76, 'bold monospace')
})

export function movement(k: Kit, index: number, w: number, h: number, large = false) {
  const a = angles[index],
    { print, rod, cyl } = k
  print(scale, X, w, h, X, large ? 0xf9f5e9 : 0xd5cfbf)
  print(labels[index], [w * 0.285, -h * 0.334, 0.0004], w * 0.19, h * 0.108, X, large ? 0xf9f5e9 : 0xd5cfbf)
  const y = h * (0.5 - 165 / 184),
    depth = large ? 0.006 : 0.003
  const tipX = w * (144 / 304) * Math.sin(a),
    tipY = y + h * (144 / 184) * Math.cos(a)
  const rad = w * 0.006
  rod([0, y, depth], [tipX, tipY, depth], rad, 0x8b231c, 27, rad * 0.45, 6)
  cyl([0, y, depth], w * 0.042, depth * 1.6, charcoal, 27, dirZ, w * 0.044, 14)
  cyl([0, y, depth * 1.95], w * 0.021, depth * 0.48, brass, 1, dirZ, w * 0.023, 12)
  if (large) {
    rod([0.004, y - 0.005, 0.001], [tipX + 0.004, tipY - 0.005, 0.001], rad, 0x8d8570, 29, rad * 0.53, 5)
    k.rect([0, y, depth * 2.24], 0.011, 0.002, charcoal, 6, [0, 0, a - 0.41])
  }
}

function knob(k: Kit, index: number, angle: number) {
  const { box, cyl, print, rect } = k
  print(indexes[index], X, 0.174, 0.154)
  cyl([0, -0.001, 0.006], 0.044, 0.011, 0x403d35, 6, dirZ, 0.048, 28)
  cyl([0, -0.001, 0.013], 0.042, 0.006, 0x95866c, 1, dirZ, 0.044, 24)
  cyl([0, -0.001, 0.033], 0.036, 0.041, charcoal, 27, dirZ, 0.039, 32)
  for (let j = 0; j < 18; j++) {
    const a = (pi * j) / 9 + angle
    box([0.0376 * Math.sin(a), -0.001 + 0.0376 * Math.cos(a), 0.034], [0.0055, 0.0047, 0.032], 0x34342f, 27, [
      0,
      0,
      -a,
    ])
  }
  cyl([0, -0.001, 0.054], 0.033, 0.005, 0x252623, 27, dirZ, 0.035, 30)
  cyl([0, -0.001, 0.057], 0.023, 0.003, 0x827f6b, 1, dirZ, 0.024, 24)
  cyl([0, -0.001, 0.059], 0.019, 0.0017, 0xaca894, 1, dirZ, 0.02, 24)
  rect([0.033 * Math.sin(angle), -0.001 + 0.033 * Math.cos(angle), 0.057], 0.005, 0.018, ivory, 29, [
    0,
    0,
    -angle,
  ])
  cyl(
    [0.012 * Math.sin(angle), -0.001 + 0.012 * Math.cos(angle), 0.0603],
    0.0026,
    0.0013,
    charcoal,
    6,
    dirZ,
    0.003,
    8
  )
}
const origin = 44.057
const faceZ = 0.319
const instrumentX = [-2.186, -1.567, -0.948]
const centreY = 1.392
export function monitors(k: Kit) {
  const { at, bevel, box, rect, cyl, pipe, shade } = k
  for (const [i, x] of instrumentX.entries()) {
    k.receive([x, 1.25, 0.2801], 0.541, 0.68, X, 159, 0.766, 0.112)
    at([x, 0, 0], 0, () => {
      // Rubber feet contact the bench at .8735 m.
      for (const s of [-1, 1])
        for (const t of [-1, 1]) {
          cyl([s * 0.228, 0.886, -0.088 + t * 0.253], 0.029, 0.025, charcoal, 6, X, 0.028, 10)
          shade([s * 0.228, 0.8741, -0.088 + t * 0.253], 0.069, 0.067, 0.017, 0.64, up, 1)
        }
      bevel([0, 1.251, -0.102], [0.592, 0.711, 0.644], i === 1 ? 0x607166 : 0x586761, 26, 0.018)
      box([0, 1.251, 0.223], [0.556, 0.674, 0.029], charcoal, 6)
      bevel([0, 1.25, 0.253], [0.544, 0.658, 0.053], 0x9e9987, 26, 0.008)
      bevel([0, centreY, 0.299], [0.468, 0.296, 0.039], 0x252620, 27, 0.01)
      // Metal lips catch the light in front of the transparent cover.
      for (const s of [-1, 1]) {
        box([0, centreY + s * 0.131, 0.325], [0.445, 0.014, 0.019], 0x292a27, 27)
        box([s * 0.216, centreY, 0.325], [0.013, 0.253, 0.019], 0x292a27, 27)
        box([0, centreY + s * 0.141, 0.321], [0.454, 0.003, 0.007], 0x837d69, 1)
        for (const t of [-1, 1]) {
          cyl([s * 0.244, 1.25 + t * 0.299, 0.282], 0.008, 0.008, steel, 1, dirZ, 0.009, 12)
          rect([s * 0.244, 1.25 + t * 0.299, 0.2864], 0.011, 0.0021, charcoal, 6, [0, 0, (t + i * s) * 0.71])
        }
      }
      at([0, centreY, faceZ], 0, () => movement(k, i, 0.422, 0.252, true))
      box([0, 1.208, 0.2803], [0.112, 0.046, 0.0022], 0x6c6959, 1)
      for (const s of [-1, 1]) {
        const dx = s * 0.153
        at([dx, 1.096, 0.2809], 0, () =>
          knob(k, s === 1 ? 1 : 0, s < 0 ? 0.174 - 0.111 * i : [-0.987, 0, 0.987][i])
        )
        const b = s * 0.034
        const color = s < 0 ? 0x95291a : 0x1d201d
        cyl([b, 1.057, 0.29], 0.024, 0.021, 0x34332a, 6, dirZ, 0.025, 16)
        cyl([b, 1.057, 0.311], 0.018, 0.027, color, 27, dirZ, 0.018, 12)
        cyl([b, 1.057, 0.326], 0.021, 0.011, color, 27, dirZ, 0.02, 12)
        cyl([b, 1.057, 0.334], 0.011, 0.008, brass, 1, dirZ, 0.013, 12)
        cyl([b, 1.057, 0.338], 0.006, 0.003, 0x151816, 6, dirZ, 0.007, 10)
      }
      k.print(poles, [0, 1.111, 0.281], 0.104, 0.031)
      for (let v = 0; v < 14; v++) rect([-0.208 + v * 0.032, 1.607, -0.213], 0.013, 0.184, charcoal, 6, up)
      shade([0, 0.875, -0.089], 0.599, 0.662, 0.062, 0.21, up)
      // Recess below the feet and reinforce the cable entry from the rear chase.
      cyl([0, 1.396, -0.423], 0.02, 0.036, charcoal, 6, dirZ, 0.023, 8)
    })
    if (i) {
      const b = x - 0.034,
        a = x - 0.585,
        tint = i === 1 ? 0x302f2b : 0xa6532d
      for (const u of [a, b]) {
        cyl([u, 1.057, 0.344], 0.007, 0.028, steel, 1, dirZ, 0.008, 10)
        cyl([u, 1.057, 0.367], 0.012, 0.031, tint, 6, dirZ, 0.013, 12)
        for (let h = 0; h < 3; h++)
          cyl(
            [u, 1.057, 0.382 + h * 0.005],
            0.0105 - h * 0.0008,
            0.003,
            tint,
            6,
            dirZ,
            0.0115 - h * 0.0008,
            10
          )
      }
      // One lead drapes over the lip, the other rests on the laminate.
      const sag = i === 1 ? 0.865 : 0.8807,
        d = i === 1 ? 0.494 : 0.442
      if (i === 2) shade([a + 0.307, 0.8744, 0.441], 0.181, 0.027, 0.011, 0.32, up)
      pipe(
        [
          [a, 1.057, 0.389],
          [a + 0.004, 1.05, 0.412],
          [a + 0.056, 0.954, d],
          [a + 0.213, sag + 0.006, d],
          [a + 0.315, sag, d],
          [b - 0.103, 0.922, d - 0.012],
          [b - 0.009, 1.032, 0.424],
          [b, 1.057, 0.389],
        ],
        0.0062,
        tint,
        6,
        29,
        7
      )
    }
  }
}

export function meterWindows(studio: Studio, group: T.Group) {
  // Reuse the existing instrument glass shader on three quads in one draw.
  const sample = crystal(studio.mat.uniforms)(new T.Matrix4(), X, 1)
  const p: number[] = [],
    uv: number[] = [],
    ix: number[] = []
  for (const x of instrumentX) {
    const start = p.length / 3
    for (const dy of [-1, 1])
      for (const dx of [-1, 1]) {
        p.push(x + dx * 0.2104, centreY + dy * 0.1246, 0.334)
        uv.push((dx + 1) * 0.5, (dy + 1) * 0.5)
      }
    ix.push(start, start + 1, start + 2, start + 1, start + 3, start + 2)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(ix)
  sample.geometry.dispose()
  const windows = new T.Mesh(g, sample.material)
  windows.position.set(origin, STOREY, 21.61)
  windows.rotation.y = pi
  group.add(windows)
}
