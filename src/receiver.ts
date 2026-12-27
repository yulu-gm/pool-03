import * as T from 'three'
import { switchboard } from './switchboard'
import { workingHand } from './grip'
import { cord, handset, memo } from './reservations'
import { deskPhone, pulse, rail, sense, book } from './incident'
import { paper } from './carbon'
import { type Kit, type Studio, pi, X, up, steel, dirZ, dirX } from './workshop'
import { graphic, line, type as ink, fill, border, stain } from './print'
import { screw } from './hardware'
import { segment } from './puppet'
import { tape, duplicate, unit, unitAngle } from './deposition'

const plate = graphic('id041', 309, 206, (g, w, h) => {
  const gold = '#d6b06a',
    black = '#312619'
  fill(g, gold, 0, 0, w, h)
  border(g, black, 6, 6, w - 12, h - 12, 2.9)
  border(g, black, 11, 11, w - 22, h - 22, 1.2)
  ink(g, 'PORT ALDER, OR', 154, 29, 20, black, 236, 'bold serif')
  line(g, black, 1, 19, 46, 288, 46)
  ink(g, '041', 90, 100, 76, '#79211c', 133, 'bold monospace')
  ink(g, 'DANIEL', 219, 81, 25, black, 125, 'bold serif')
  ink(g, 'MERCER', 219, 118, 29, black, 125, 'bold serif')
  line(g, black, 2, 21, 148, 284, 148)
  ink(g, 'RETURN TO DESK 05', 154, 171, 25, black, 230, 'bold serif')
  stain(g, w, h, 0.29)
  for (let i = 0; i < 51; i++) {
    let x = (i * 279) % w,
      y = (i * 109) % h
    line(g, '#47351f55', (i % 2) + 1, x, y, x + 5 + (i % 11), y - 1 + (i % 3))
  }
  for (const [x, y] of [
    [244, 55],
    [263, 51],
    [277, 54],
  ]) {
    const r = y > 53 ? 21 : 119
    line(g, '#46301dd9', 3, x, y, x - 5, y + 11, x - 14, y + r)
    line(g, '#ffeead', 2, x + 3, y, x - 2, y + 11, x - 11, y + r)
  }
})
const screwEye = 0x976538
export function identity(k: Kit) {
  k.bevel([0, -0.054, 0], [0.116, 0.084, 0.004], 0x926539, 14, 0.002)
  for (const side of [0, pi]) {
    k.at([0, 0, 0], side, () => {
      k.print(plate, [0, -0.056, 0.00212], 0.111, 0.074, X, 0xf6dba9)
      k.ring([0, -0.013, 0.0024], 0.0056, 0.0013, screwEye, 14, X, 17)
      k.cyl([0, -0.013, 0.00231], 0.0049, 0.0004, 0x341813, 1, dirZ)
      for (const x of [-0.046, 0.046]) k.ball([x, -0.017, 0.0024], [0.002, 0.002, 0.0009], steel, 1, X, 8)
      for (const [x, y] of [
        [0.048, -0.055],
        [0.041, -0.026],
        [0.031, -0.025],
      ]) {
        k.rod([x, y, 0.0024], [x - 0.003, y - 0.005, 0.0026], 0.00053, 0xffe2a3, 14)
      }
    })
  }
  k.ring([0, -0.006, 0], 0.008, 0.0011, 0xb09d6f, 1, [0, pi / 2, 0], 24, 6)
}
const miniLabel = graphic('tape04', 369, 106, (g, w, h) => {
  fill(g, '#f4edd6', 0, 0, w, h)
  fill(g, '#aa3720', 0, 0, 77, h)
  ink(g, '04', 39, 54, 55, '#fff2d9', 68, 'bold monospace')
  ink(g, 'North steps   /   Jul 17', 220, 32, 34, '#2a3440', 255, 'pen:dan')
  line(g, '#373c44', 1, 87, 54, 355, 54)
  ink(g, 'D. Mercer   •   Master', 219, 78, 36, '#1c3850', 234, 'bold serif')
  stain(g, w, h, 0.16)
})
function mini(k: Kit) {
  const black = 0x25282a
  k.bevel(X, [0.079, 0.056, 0.012], black, 27, 0.0017)
  k.bevel([0, 0.021, 0.0001], [0.0792, 0.014, 0.0126], 0x464c4d, 27, 0.00067)
  k.bevel([-0.0338, 0.022, 0.0067], [0.005, 0.007, 0.001], 0xab311e, 11, 0.0005)
  k.bevel([0, 0.0054, 0.00592], [0.0368, 0.014, 0.0011], 0x161a1b, 27, 0.0012)
  for (const s of [-1, 1]) {
    // The take-up pack is fuller. Leave the other spool nearly bare.
    const cx = 0.01035 * s,
      cy = 0.00535 + (s > 0 ? 0.00022 : -0.00016)
    const radius = s > 0 ? 0.00647 : 0.00447
    k.cyl([cx, cy, 0.0066], radius, 0.00041, 0x432b20, 6, dirZ, radius, 32)
    k.ring([cx, cy, 0.00682], radius - 0.00025, 0.00025, 0x514133, 27, X, 26, 4)
    k.cyl([cx, cy, 0.00686], 0.00351, 0.00023, 0xa69f87, 27, dirZ, 0.00356, 24)
    k.cyl([cx, cy, 0.00703], 0.00262, 0.00016, 0x2a2521, 6, dirZ, 0.00269, 18)
    for (let i = 0; i < 6; i++) {
      const a = (i * pi) / 3 + s * 0.32
      k.box(
        [cx + 0.00221 * Math.sin(a), cy + 0.00221 * Math.cos(a), 0.00724],
        [0.00074, 0.00092, 0.00026],
        0xb7ae8e,
        27,
        [0, 0, -a]
      )
    }
    k.ring([cx, cy, 0.00717], 0.00141, 0.00027, 0x6e6752, 1, X, 18, 4)
    k.cyl([cx, cy, 0.00729], 0.00093, 0.00021, 0x171615, 6, dirZ)
    for (let i = 0; i < 10; i++)
      k.rod(
        [s * 0.021, 0.0111 - i * 0.0014, 0.0061],
        [s * 0.035, 0.0111 - i * 0.0014, 0.0061],
        0.00032,
        0x474849,
        27
      )
    for (const y of [0.017, -0.025]) screw(k, [s * 0.036, y, 0.0061], 0.00138, steel)
  }
  for (const v of [-1, 1])
    k.box([0, 0.00539 + v * 0.00643, 0.00711], [0.03391, 0.00032, 0.00026], v > 0 ? 0x514f4a : 0x1b1917, 6)
  k.print(miniLabel, [0, -0.0142, 0.00619], 0.067, 0.019)
}
const rust = 0xa72f1b
function braid(k: Kit) {
  for (const s of [-1, 1]) {
    k.pipe(
      [
        [0, 0, 0.003 * s],
        [0.004 * s, 0.039, -0.002],
        [s * 0.009, 0.108, -0.015],
        [s * 0.007, 0.176, -0.017],
        [0.013 * s, 0.209, -0.035],
        [0.002, 0.213, -0.074],
        [-0.014, 0.182, -0.088],
        [-0.023, 0.146, -0.063],
      ],
      0.0051,
      rust,
      8,
      32,
      7
    )
    k.pipe(
      [
        [0.001, 0.003, 0.005],
        [0.005 * s, 0.04, 0.002],
        [0.009 * s, 0.11, -0.011],
        [0.007 * s, 0.176, -0.012],
        [0.012 * s, 0.205, -0.03],
      ],
      0.001,
      0xf57038,
      8,
      20,
      5
    )
  }
  for (let j = 0; j < 10; j++)
    k.rod(
      [-0.01, 0.012 + 0.002 * j, 0.001],
      [0.009, 0.012 + 0.002 * j, 0.002],
      0.0015,
      j % 4 ? 0x931d12 : 0xcb5326,
      8
    )
  for (const y of [0.057, 0.066]) k.cyl([0, y, -0.006], 0.0114, 0.006, 0xe9dbc1, 8, X, 0.012, 12)
  for (let i = 0; i < 17; i++)
    k.rod(
      [-0.023, 0.147, -0.062],
      [-0.023 + 0.014 * Math.cos(7 * i), 0.136 - 0.002 * i, -0.059 + 0.006 * Math.sin(5 * i)],
      0.00057,
      i % 2 ? rust : 0x842019,
      8
    )
}
const label = graphic('listening-grille', 245, 98, (g, w, h) => {
  fill(g, '#ecd7b3', 0, 0, w, h)
  border(g, '#582620', 3, 3, w - 6, h - 6, 1.7)
  ink(g, '00   EMERGENCY', w / 2, 29, 33, '#7c1e17', 211, 'bold serif')
  ink(g, 'AUTO MIC  /  DESK 05', w / 2, 69, 19, '#381e15', 215)
  stain(g, w, h, 0.21)
})
function relay(k: Kit) {
  k.shade([0.004, -0.009, -0.0291], 0.388, 0.549, 0.043, 0.536)
  k.bevel([0, 0, -0.005], [0.303, 0.471, 0.052], 0x433e34, 1, 0.004)
  k.bevel([0, 0, 0.053], [0.342, 0.505, 0.095], 0x242221, 1, 0.011)
  k.bevel([0, 0, 0.107], [0.332, 0.495, 0.042], 0x8c3123, 26, 0.014)
  k.print(label, [0, -0.141, 0.129], 0.281, 0.116)
  k.cyl([0, 0.077, 0.126], 0.112, 0.009, 0x3b332c, 1, dirZ, 0.11, 36)
  k.ring([0, 0.077, 0.132], 0.109, 0.006, 0xb0986e, 14, X, 36, 6)
  for (let j = -7; j <= 7; j++) {
    const w = 0.19 * Math.sqrt(1 - (j / 7.68) ** 2)
    k.bevel([0, 0.077 + 0.012 * j, 0.134], [w, 0.006, 0.009], 0xae9172, 1, 0.002)
  }
  for (const s of [-1, 1]) {
    for (const y of [-0.22, 0.222]) screw(k, [0.138 * s, y, 0.131], 0.008, steel)
    k.cyl([s * 0.067, 0.273, 0.047], 0.016, 0.049, steel, 1)
    k.cyl([s * 0.067, 2.234, 0.047], 0.011, 3.97, 0x9f9b8a, 7)
    for (const y of [0.631, 1.82, 3.07]) {
      k.cyl([s * 0.067, y, 0.047], 0.015, 0.037, 0x513f2e, 1)
      k.box([s * 0.067, y, 0.011], [0.032, 0.024, 0.087], 0x665844, 7)
      k.box([s * 0.067, y, -0.024], [0.066, 0.032, 0.012], 0x514538, 7)
    }
  }
  k.bevel([0, 4.253, 0.026], [0.25, 0.142, 0.116], 0x444b48, 7, 0.009)
  k.bevel([0, 4.253, 0.084], [0.258, 0.151, 0.016], 0x75786f, 26, 0.005)
  for (const s of [-1, 1]) {
    k.cyl([s * 0.067, 4.171, 0.047], 0.023, 0.033, steel, 7, X, 0.023, 6)
    for (const d of [-1, 1]) screw(k, [s * 0.103, 4.253 + 0.051 * d, 0.093], 0.006, steel)
  }
  k.ring([0, 0.212, 0.137], 0.014, 0.004, 0x5d5248, 1)
}
const { sin, cos, min, max } = Math
const fade = (a: number, b: number, t: number) => T.MathUtils.smoothstep(t, a, b)
export function exhibits(studio: Studio, room: T.Group) {
  const group = new T.Group()
  room.add(group)
  const patch = switchboard(studio, group)
  const slipKit = studio.kit()
  slipKit.print(memo, X, 0.186, 0.219, up)
  const deskNote = slipKit.finish()
  deskNote.position.set(23.44 + 0.106, 1.13037, 35.32 - 0.958)
  deskNote.rotation.y = pi / 2 + 0.151
  group.add(deskNote)
  const phone = new T.Group()
  phone.position.set(...deskPhone)
  phone.rotation.y = pi / 2 - 0.31
  group.add(phone)
  // Gatehouse copy and a spare. Close to the camera but still a world
  // object, so the outside edge of the paper casts across the glove.
  const dispatch = new T.Group()
  group.add(dispatch)
  const order = paper('dispatch', 0.314, 0.201)
  dispatch.add(order.mesh)
  order.mesh.material.uniforms.light.value = 0.47
  const spare = duplicate(studio.kit())
  dispatch.add(spare)
  const bow = segment(studio, dispatch, [0.111, 0.04, 0.006], (k) => {
    k.ring([0, -0.006, 0], 0.009, 0.002, 0xb28937, 14)
    k.bevel([0.01, 0.009, 0], [0.01, 0.027, 0.003], 0xb3925a, 14, 0.001, [0, 0, -0.6])
    k.rod([0.008, 0.003, 0.002], [0.018, 0.018, 0.002], 0.0006, 0xe2c886, 14)
    for (let j = 0; j < 3; j++)
      k.bevel([0.016 + j * 0.003, 0.016 + j * 0.002, 0], [0.005, 0.006, 0.0028], 0x907446, 14, 0.0005)
    k.pipe(
      [
        [0.007, -0.004, 0],
        [0.009, 0.027, 0],
        [0.014, 0.042, -0.002],
        [0.016, 0.071, -0.002],
        [0.014, 0.076, -0.012],
        [0.004, 0.071, -0.013],
        [0.001, 0.037, -0.013],
      ],
      0.00142,
      steel,
      1,
      26,
      8
    )
  })
  let raise = 0,
    swivel = 0
  function orderPose(camera: T.PerspectiveCamera, t: number) {
    dispatch.visible = raise > 0
    if (!dispatch.visible) return
    const lower = 1 - raise
    dispatch.position.set(
      -0.009 - 0.09 * lower + 0.004 * sin(t * 2.618),
      0.0044 - 0.486 * lower + 0.003 * sin(3.416 * t),
      -0.468 + 0.13 * lower
    )
    dispatch.position.applyQuaternion(camera.quaternion).add(camera.position)
    dispatch.rotation.set(
      -0.047 - 0.616 * lower + 0.016 * sin(t * 2.693),
      -0.071 + 0.241 * lower + 0.012 * cos(3.536 * t),
      0.034 - 0.35 * lower + 0.017 * cos(t * 2.71),
      'YXZ'
    )
    dispatch.quaternion.premultiply(camera.quaternion)
    spare.position.copy(bow.position)
    spare.position.z += 0.004
    spare.rotation.set(
      -0.034,
      0.051,
      -0.069 + 0.079 * sin(4.733 * t) * Math.exp(-0.553 * swivel) + 0.542 * lower
    )
  }
  const receiver = segment(studio, phone, X, handset),
    wire = segment(studio, phone, X, cord)
  wire.frustumCulled = false
  const points = wire.geometry.getAttribute('position'),
    rest = points.clone()
  const anchor = new T.Vector3(-0.157, 0.213, -0.066),
    delta = anchor.clone()
  let last = -1
  const slip = paper('issue', 0.254, 0.162)
  slip.mesh.position.set(0.57, 1.178, 12.705)
  slip.mesh.rotation.set(-0.127, -0.086, -0.052)
  group.add(slip.mesh)
  const pin = segment(studio, group, [0.587, 1.263, 12.704], (k) => {
    k.bevel([0, 0, 0.001], [0.033, 0.016, 0.008], 0x34352f, 1, 0.002)
    k.pipe(
      [
        [-0.012, 0.005, 0.004],
        [-0.009, 0.021, 0.004],
        [0.009, 0.021, 0.004],
        [0.012, 0.005, 0.004],
      ],
      0.001,
      steel,
      1
    )
    k.pipe(
      [
        [0, 0.005, 0],
        [-0.01, 0.116, 0.003],
        [0.019, 0.221, 0.004],
        [0.024, 0.24, 0.011],
        [0.016, 0.232, 0.029],
      ],
      0.00094,
      0x917251,
      14
    )
  })
  const service = new T.Group()
  service.position.set(39.782, 1.375, 18.504)
  service.rotation.set(-0.026, pi / 2, -0.053, 'YXZ')
  group.add(service)
  const tag = paper('service', 0.318, 0.204)
  tag.mesh.material.uniforms.light.value = 0.137
  service.add(tag.mesh)
  segment(studio, service, X, (k) => {
    k.bevel(X, [0.327, 0.213, 0.005], 0x715635, 29, 0.003)
    for (const s of [-1, 1]) {
      k.cyl([s * 0.115, 0.087, 0.002], 0.009, 0.017, 0x8d6b34, 14, dirZ)
      k.ring([s * 0.115, 0.087, 0.011], 0.0074, 0.0015, steel, 1)
      k.pipe(
        [
          [s * 0.115, 0.086, 0.012],
          [s * 0.115, 0.119, 0.016],
          [s * 0.115, 0.161, -0.013],
          [s * 0.115, 0.18, -0.031],
          [s * 0.115, 0.159, -0.216],
          [s * 0.115, 0.071, -0.383],
        ],
        0.002,
        0x564c38,
        7
      )
    }
  })
  tag.mesh.position.z = 0.005
  const amp = new T.Group()
  amp.position.set(...sense)
  amp.rotation.y = -pi / 2
  group.add(amp)
  segment(studio, amp, X, relay)
  const led = segment(studio, amp, [0, 0.212, 0.136], (k) =>
    k.ball(X, [0.012, 0.012, 0.007], [3, 0.105, 0.003], 5)
  )
  const bay = new T.Group()
  bay.position.set(...unit)
  bay.rotation.y = unitAngle
  group.add(bay)
  segment(studio, bay, [0.105, 1.184, 0.036], (k) => {
    k.bevel(X, [0.139, 0.076, 0.141], 0x353638, 27, 0.006)
    k.bevel([0, 0, 0.071], [0.104, 0.064, 0.005], 0x16191b, 27, 0.0014)
    k.bevel([0, 0.017, 0.074], [0.092, 0.022, 0.001], 0x111215, 28, 0.0005)
    k.bevel([0, -0.019, 0.074], [0.082, 0.014, 0.004], 0x4c4b4c, 27, 0.001)
    k.text('EJECT   ▲', [0.001, -0.019, 0.0763], 0.051, 0.009, 0xbdbea5, 3)
    for (const x of [-0.06, 0.06]) for (const y of [-0.027, 0.027]) screw(k, [x, y, 0.071], 0.0022, steel)
  })
  const tray = segment(studio, bay, [0.105, 1.201, 0.016], mini)
  const chain = new T.Group()
  group.add(chain)
  const red = segment(studio, chain, X, braid)
  const brass = segment(studio, chain, X, identity)
  // Return the originals to the left-hand leaf. Their shadows are attached
  // to the counter, and their weights crease the top copy of the report.
  const sack = new T.Group()
  sack.position.set(...book)
  sack.rotation.y = pi / 2 + 0.079
  group.add(sack)
  const receipt = paper('return', 0.399, 0.256)
  receipt.mesh.rotation.x = -pi / 2
  receipt.mesh.position.set(0.089, 0.034, 0.001)
  sack.add(receipt.mesh)
  segment(studio, sack, [0.089, 0.023, 0.001], (k) => {
    k.bevel(X, [0.412, 0.009, 0.271], 0xbfaf86, 29, 0.003)
    k.bevel([-0.003, 0.006, 0.002], [0.402, 0.003, 0.261], 0xebdfb9, 29, 0.001)
    k.bevel([0.15, 0.008, 0.003], [0.07, 0.006, 0.003], 0x899079, 1, 0.001)
  })
  segment(studio, sack, [-0.216, 0.019, 0.001], (k) => {
    k.shade([0, 0.003, 0], 0.259, 0.298, 0.043, 0.84, up, 0.52)
    k.bevel(X, [0.201, 0.012, 0.26], 0x9a793d, 29, 0.005)
    k.bevel([0, 0.008, 0], [0.197, 0.005, 0.257], 0xc19657, 29, 0.003)
    k.bevel([0, 0.01, 0.074], [0.194, 0.003, 0.109], 0xd7a566, 29, 0.001)
    k.rod([-0.096, 0.011, 0.031], [0.096, 0.011, 0.031], 0.0016, 0x775535, 29)
    k.shade([0, 0.011, -0.027], 0.213, 0.119, 0.024, 0.67, up, 0.31)
    k.shade([0, 0.012, 0.08], 0.14, 0.114, 0.013, 0.61, up, 0.29)
  })
  const returned = segment(studio, sack, [-0.216, 0.04, -0.028], tape)
  returned.rotation.y = -0.088
  const item = segment(studio, sack, [-0.213, 0.044, 0.03], (k) => {
    identity(k)
    braid(k)
  })
  item.rotation.set(-pi / 2, 0.026, -0.19)
  const savedCopy = segment(studio, sack, [-0.263, 0.067, -0.031], mini)
  savedCopy.rotation.set(-pi / 2, 0.023, 0.054)
  const sign = segment(studio, sack, [0.22, 0.04, 0.077], (k) => {
    k.bevel([0, 0.019, 0], [0.092, 0.034, 0.051], 0x41241a, 2, 0.006)
    k.bevel([0, 0.002, 0], [0.09, 0.005, 0.049], 0x482b28, 6, 0.001)
    k.cyl([0, 0.071, 0], 0.019, 0.078, 0x612e18, 2, X, 0.01)
    k.ball([0, 0.114, 0], [0.032, 0.027, 0.032], 0x732e18, 2)
  })
  const glove = workingHand(studio)
  const left = glove.root
  let gesture = '',
    pressure = 0
  function grasp() {
    left.visible = !!gesture && gesture !== 'service' && !playing
    if (!left.visible) return
    let parent: T.Object3D
    if (gesture === 'dispatch') {
      parent = dispatch
      left.position.set(-0.198, -0.036, -0.004)
      left.rotation.set(-0.026, -1.48, -1.292, 'YXZ')
      glove.grip(0.578)
    } else if (gesture === 'cassette') {
      parent = tray
      const f = 1 - fade(0.811, 1.336, caught)
      left.position.set(-0.088 - 0.341 * f, 0.009, 0.001 + 0.178 * f)
      left.rotation.set(-0.092, -1.461, -1.302, 'YXZ')
      glove.grip(0.473)
    } else if (gesture === 'phone') {
      parent = receiver
      const f = 1 - fade(0.012, 0.612, pressure) * fade(0.459, 1.184, caught)
      left.position.set(-0.008 - 0.512 * f, 0.232 + 0.134 * f, -0.083 + 0.371 * f)
      left.rotation.set(
        0.179 - 0.226 * f,
        -0.742 - 0.193 * offHook + 0.127 * f,
        0.032 + offHook * 0.61,
        'YXZ'
      )
      glove.grip(0.846 * (1 - f), f)
    } else if (gesture === 'tag') {
      parent = chain
      const q = 1 - fade(0.197, 0.724, pressure)
      left.position.set(0.004 - 0.429 * q, 0.039 + 0.071 * q, -0.006 + 0.297 * q)
      left.rotation.set(-0.256, -1.022, 1.398, 'YXZ')
      glove.grip(1.09 * (1 - q), q)
    } else if (gesture === 'receipt' && caught > 1.468 && caught < 3.279) {
      parent = patch.unit
      const rest = 1 - fade(1.473, 2.215, caught) + fade(2.754, 3.271, caught)
      const handle = fade(2.39, 2.612, caught)
      left.position.set(0.049 - 0.284 * rest, 0.132 + 0.105 * rest, 0.059 * handle - 0.027 + 0.291 * rest)
      left.rotation.set(0.026 - 0.327 * rest, -0.457 - 0.094 * handle, 0.164, 'YXZ')
      glove.grip(0.676 * (1 - rest), rest)
    } else if (done > 0 && done < 1.408) {
      parent = sack
      const q = fade(0.584, 1.379, done)
      left.position.set(-0.213 - 0.215 * q, 0.069 + 0.102 * q, 0.036 + 0.471 * q)
      left.rotation.set(-0.224, -0.421 - 0.421 * q, 0.076, 'YXZ')
      glove.grip(0.04, 0.331)
    } else if (sign.visible) {
      parent = sign
      left.position.set(0.006, 0.106, -0.003)
      left.rotation.set(-0.22, -0.664, 1.497, 'YXZ')
      glove.grip(0.849)
    } else {
      left.visible = false
      return
    }
    if (left.parent !== parent) parent.add(left)
  }
  let offHook = 0,
    ring = 0,
    light = 0,
    trace = 0,
    caught = 0,
    done = 0,
    stamped = -1,
    playing = false,
    hasTag = true
  const touch = (u: number) => {
    if (last === u) return
    last = u
    const hand = receiver
    // The receiver is brought up past the left edge of the lens. The elastic
    // cord lifts from the desk progressively, with the far end pinned down.
    hand.position.set(-0.176 * u, 0.365 * u + 0.072 * sin(pi * u), 0.231 * u)
    hand.rotation.set(0.41 * u, 0.416 * u, -1.18 * u, 'YXZ')
    hand.position
      .add(new T.Vector3(0, 0.217, -0.079))
      .sub(new T.Vector3(0, 0.217, -0.079).applyQuaternion(hand.quaternion))
    delta.copy(anchor).applyQuaternion(hand.quaternion).add(hand.position).sub(anchor)
    for (let i = 0; i < points.count; i++) {
      const f = i / (points.count - 1)
      const v = 1 - fade(0.012, 0.308 + 0.48 * u, f)
      const sag = 0.064 * u * sin(pi * v)
      points.setXYZ(
        i,
        rest.getX(i) + delta.x * v - sag * 0.173,
        rest.getY(i) + max(0, delta.y * v - sag),
        rest.getZ(i) + delta.z * v
      )
    }
    points.needsUpdate = true
  }
  function tick(now: number, eye: T.Vector3) {
    const lobby = eye.z > 21 && eye.x < 46 && eye.y < 5
    deskNote.visible = lobby && !playing
    service.visible = eye.z > 4 && eye.z < 27 && eye.x > 38.73 && eye.x < 55
    if (service.visible) service.rotation.z = -0.053 + 0.0039 * sin(3.164 * now) + 0.00126 * sin(34 * now)
    patch.unit.visible = phone.visible = lobby
    patch.control(
      gesture === 'receipt' ? fade(2.39, 2.612, caught) : done > 0 ? 1 : 0,
      ring * (0.5 + 0.5 * sin(17 * now))
    )
    if (lobby) touch(offHook + ring * 0.0019 * sin(116 * now))
    slip.mesh.visible = pin.visible = eye.z > 4 && eye.z < 22 && Math.abs(eye.x) < 10
    const moon = eye.x > 21 && eye.x < 36.4 && eye.z < -30.5
    bay.visible = moon
    tray.visible = gesture === 'cassette' && pressure > 0.197
    if (tray.visible) {
      const eject = fade(0.501, 1.121, caught)
      const take = fade(1.268, 2.061, caught)
      const leave = take * (1 - fade(0.447, 1, pressure))
      tray.position.set(
        0.105 + 0.014 * take - 0.317 * leave,
        1.201 - 0.022 * take - 0.087 * leave + 0.00152 * take * sin(4 * now),
        0.079 + 0.083 * eject + 0.179 * take + 0.11 * leave
      )
      tray.rotation.set(
        -pi / 2 + 1.172 * take,
        -0.042 * take,
        0.109 * take + 0.018 * sin(4 * now) * take,
        'YXZ'
      )
    }
    amp.visible = moon
    led.visible = moon && light > 0.14
    led.scale.setScalar(0.74 + light * 0.61)
    chain.visible = moon && hasTag
    if (chain.visible) {
      const y = trace
      const lower = gesture === 'tag' && caught > 1.61 ? 1 - fade(0.509, 1, pressure) : 0
      chain.position.set(
        rail[0] + 0.059 + 0.163 * y + 0.199 * lower,
        0.123 + 0.317 * y - 0.188 * lower,
        rail[2] - 0.096 + 0.015 * y + 0.576 * lower
      )
      chain.rotation.set(-0.122 - 0.394 * y, 1.68 + 0.027 * y, -0.093 + 0.128 * y, 'YXZ')
      red.scale.y = 1 - 0.517 * y
      brass.rotation.y = 0.041 * sin(now * 1.96) + 0.49 * sin(9 * caught) * Math.exp(-1.4 * caught)
      brass.rotation.z = 0.024 * sin(3.1 * now) + 0.068 * sin(21 * caught) * Math.exp(-2 * caught)
    }
    sack.visible = lobby && done > 0
    if (sack.visible) {
      const q = 1 - fade(0, 0.72, done)
      sack.position.set(book[0] + 0.489 * q, book[1] + 0.035 * q, book[2] + 0.092 * q)
      sack.rotation.y = pi / 2 + 0.079 + 0.21 * q
      const drop = 1 - fade(0.539, 0.896, done)
      item.position.y =
        0.038 +
        0.011 * drop +
        0.004 * sin(19 * done) * Math.exp(-9 * max(0, done - 0.79)) * (drop < 0.09 ? 1 : 0)
      item.scale.y = 0.894
      returned.position.y = 0.043 + 0.005 * drop
      savedCopy.position.y = returned.position.y + 0.0216
      sign.visible = stamped >= 0 && stamped < 1.22
      if (sign.visible) {
        const y = 1 - fade(0.22, 0.58, stamped) + fade(0.7, 1.18, stamped)
        sign.position.y = 0.035 + 0.191 * y
        sign.position.x = 0.205 + 0.071 * y
        sign.position.z = 0.077 + 0.371 * y
        sign.rotation.z = 0.362 * y
      }
      receipt.accept(stamped >= 0.566)
    }
    grasp()
  }
  return {
    tick,
    orderPose,
    dispatch: (amount: number, age: number) => {
      raise = amount
      swivel = age
      if (raise > 0) gesture = 'dispatch'
      else if (gesture === 'dispatch') gesture = ''
    },
    update(
      lift: number,
      tremor: number,
      current: number,
      pick: number,
      age: number,
      held: boolean,
      deposit: number,
      seal: number,
      act = '',
      grip = 0
    ) {
      gesture = act
      pressure = grip
      offHook = lift
      ring = tremor
      light = current
      trace = pick
      caught = max(age, 0)
      hasTag = held
      done = deposit
      stamped = seal
    },
    archival(on: boolean, call = 0, beat = 0, lost = false) {
      playing = on
      deskNote.visible = !on && phone.visible
      if (on) {
        left.visible = false
        touch(call)
        patch.control(0, 0)
        sack.visible = false
        chain.visible = lost
        led.visible = pulse(beat) > 0.03
      } else touch(offHook)
    },
    state: () => ({ offHook, ring, light, trace, hasTag, done, stamped, playing }),
  }
}
