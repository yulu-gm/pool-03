import { MathUtils, type Group, type Vector3 } from 'three'
import { CONTROL } from './annex'
import type { V } from './plan'
import { type Kit, type Studio, dirZ, pi, X } from './workshop'

export const instruments = [-0.257, 0, 0.257]
export const buttonY = 1.075,
  pilotY = 1.283
// Installed at +90 degrees. Local X travels north and the stems move east.
const target = (i: number, depth: number): V => [
  CONTROL[0] + depth,
  CONTROL[1] + buttonY,
  CONTROL[2] - instruments[i],
]
export const START_PUMP = target(0, 0.305)
export const STOP_PUMP = target(1, 0.302)

function plunger(k: Kit, start: boolean) {
  const paint = start ? 0x377c5f : 0x933725
  k.cyl([0, 0, -0.031], 0.024, 0.034, start ? 0x214b38 : 0x642419, 27, dirZ, 0.025, 24)
  k.lathe(
    X,
    start
      ? [
          [0.025, -0.024],
          [0.031, -0.021],
          [0.033, -0.016],
          [0.033, -0.006],
          [0.031, -0.003],
          [0.027, -0.001],
          [0.022, -0.001],
          [0, 0],
        ]
      : [
          [0.022, -0.027],
          [0.04, -0.025],
          [0.045, -0.021],
          [0.045, -0.008],
          [0.04, -0.003],
          [0.023, -0.001],
          [0, 0],
        ],
    paint,
    27,
    dirZ,
    30
  )
  // The edges are darker than the rubbed centre. The inset legends
  // still carry a little ivory enamel in the bottom of the stamp.
  k.ring([0, 0, -0.0012], start ? 0.024 : 0.027, 0.00123, start ? 0x2d4836 : 0x6f261a, 27, X, 26, 5)
  if (start) k.rect([0, 0, 0.0006], 0.0033, 0.017, 0xc8c1a1, 6)
  else k.ring([0, 0, 0.0003], 0.009, 0.00138, 0xc8b593, 6, X, 22, 5)
}

function pilots(studio: Studio) {
  const k = studio.kit()
  // Rounded, coloured glass. The pressed prisms stay with the fixed
  // bezel. Only the glow behind them follows the contactor.
  for (const x of instruments)
    k.lathe(
      [x, pilotY, 0.279],
      [
        [0.035, 0.0018],
        [0.034, 0.005],
        [0.032, 0.0076],
        [0.029, 0.0105],
        [0.026, 0.0127],
        [0.022, 0.0149],
        [0.017, 0.0166],
        [0.011, 0.018],
        [0.006, 0.0187],
        [0, 0.019],
      ],
      0x663918,
      5,
      dirZ,
      28
    )
  const mesh = k.finish()
  const { position, coating, pigment } = mesh.geometry.attributes
  const perLens = position.count / 3
  const gain = new Float32Array(perLens)
  for (let i = 0; i < perLens; i++) {
    const r2 = ((position.getX(i) - instruments[0]) ** 2 + (position.getY(i) - pilotY) ** 2) / 0.035 ** 2
    gain[i] = 0.047 + 0.21 * (1 - r2) + 0.73 * Math.exp(-5.6 * r2)
  }
  // Skip buffer uploads once the filaments have warmed through. Cold
  // lenses still reflect a torch beam without emitting any light.
  const last = [-1, -1, -1]
  function set(index: number, level: number) {
    level = Math.round(level * 64) / 64
    if (last[index] === level) return
    const on = level > 0,
      wasOn = last[index] > 0
    if (last[index] < 0 || on !== wasOn) {
      for (let i = index * perLens; i < (index + 1) * perLens; i++) coating.setX(i, on ? 5 : 27)
      coating.needsUpdate = true
    }
    last[index] = level
    for (let i = 0; i < perLens; i++) {
      const f = gain[i],
        v = level * f
      if (on)
        pigment.setXYZ(
          index * perLens + i,
          0.024 + 1.41 * v,
          0.006 + 0.398 * v + 0.117 * v * v,
          0.0007 + 0.029 * v + 0.071 * v * v
        )
      else pigment.setXYZ(index * perLens + i, 0.056 + 0.025 * f, 0.013 + 0.009 * f, 0.0023 + 0.0029 * f)
    }
    pigment.needsUpdate = true
  }
  return { mesh, set }
}

// One bank on the same unswitched 230 V bus as the voltmeter. Steam
// pressure is measured on the neighbouring line and cannot drive these.
export function pumpStarter(studio: Studio, group: Group) {
  const buttons = [START_PUMP, STOP_PUMP].map((point, i) => {
    const k = studio.kit()
    plunger(k, i === 0)
    const cap = k.finish()
    cap.position.set(...point)
    cap.rotation.y = pi / 2
    group.add(cap)
    return cap
  })
  const lamps = pilots(studio)
  lamps.mesh.rotation.y = pi / 2
  lamps.mesh.position.set(...CONTROL)
  group.add(lamps.mesh)
  // A spring returns the cap even when the auxiliary relay remains
  // latched. Resetting or seeking the recording must not fire a button.
  const tapped = [-Infinity, -Infinity]
  let last: boolean | undefined,
    clock = -Infinity
  const { smoothstep } = MathUtils
  function update(speed: number, requested: boolean, now: number, eye: Vector3) {
    const visible = eye.x > 32 && eye.x < 61 && eye.z > 1 && eye.z < 30 && eye.y < 3.46
    buttons[0].visible = buttons[1].visible = lamps.mesh.visible = visible
    if (last === undefined || now < clock || now - clock > 0.9) tapped.fill(-Infinity)
    else if (requested !== last) tapped[requested ? 0 : 1] = now
    last = requested
    clock = now
    if (!visible) return
    for (let i = 0; i < 2; i++) {
      const age = now - tapped[i]
      const stroke = smoothstep(age, 0, 0.049) * (1 - smoothstep(age, 0.114, 0.222))
      buttons[i].position.x = (i ? STOP_PUMP[0] : START_PUMP[0]) - stroke * (i ? 0.0095 : 0.0105)
    }
    const age = now - tapped[requested ? 0 : 1]
    const pull = smoothstep(age, 0.036, 0.144)
    const coil = requested ? pull : 1 - pull
    lamps.set(0, coil * (0.861 + 0.139 * speed))
    // The starter releases before the impeller finishes coasting.
    lamps.set(1, (1 - coil) * (1 - smoothstep(speed, 0.014, 0.098)) * 0.87)
    lamps.set(2, 0.69 + 0.16 * (1 - coil * (1 - speed)))
  }
  return { update, buttons }
}
