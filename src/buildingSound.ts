import type { Ear, EmitterPosition } from './acoustics.ts'
import { SEA, type Plan } from './plan.ts'
import type { soundPaths } from './soundPath.ts'
import { airCycle } from './airCycle.ts'
import { upperLights } from './architecture.ts'
import { PUMP } from './annex.ts'
import { ductHangers } from './levels.ts'
import { inService } from './archive.ts'
import { fade } from './transfer.ts'
import { contactNoise } from './contactNoise.ts'
import { wallHeights } from './beads.ts'

const { sin, PI, min, sqrt, abs, exp } = Math
type Plant = 'blower' | 'circulator' | 'ballast' | 'riser' | 'return'

// The original room recordings already carry most of the 60/120 Hz
// mains. Add the nearby *moving parts*, including the blade-pass ripple,
// flex of the covers and air turbulence, rather than a second room bed.
function texture(ac: BaseAudioContext, part: Plant) {
  const hz = 16000
  const n = { blower: 61920, circulator: 70400, ballast: 40000, riser: 52000, return: 77824 }[part]
  const clip = ac.createBuffer(1, n, hz)
  const signal = clip.getChannelData(0)
  let seed = n,
    bass = 0,
    mid = 0,
    high = 0
  // Wrap filtered noise into itself. Shaft angles, slip and mechanical
  // ripple use whole revolutions over the buffer and need no crossfade.
  const overlap = 1472
  for (let i = -overlap; i < n; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    const v = seed / 2147483648 - 1
    bass += 0.033 * (v - bass)
    mid += 0.192 * (v - mid)
    high += 0.63 * (v - high)
    const u = (i * 2 * PI) / n
    const flex = 0.121 * sin(3 * u) + 0.076 * sin(7 * u)
    const rumble = mid - bass
    const hiss = high - mid
    let sample: number
    if (part === 'blower') {
      const shaft = 82 * u + flex
      const turbulence = 1.34 * rumble + 0.158 * hiss
      sample =
        (0.94 + 0.18 * sin(shaft) + 0.089 * sin(shaft * 7)) * turbulence +
        0.073 * sin(shaft * 7 + 0.32) +
        0.034 * sin(shaft * 14) +
        0.56 * bass
    } else if (part === 'circulator') {
      const shaft = 129 * u + 0.83 * flex
      const vane = shaft * 6
      sample =
        0.173 * sin(vane) +
        0.062 * sin(vane * 2 + 0.41) +
        0.116 * sin(shaft * 2) +
        0.65 * bass +
        (0.913 + 0.28 * sin(vane) + 0.143 * sin(shaft)) * (rumble + 0.153 * hiss)
    } else if (part === 'return') {
      // A low, aerated rush with irregular pockets of air breaking at the grates.
      const pocket = Math.max(0, 0.54 * sin(5 * u) + 0.33 * sin(13 * u) + 0.18 * sin(23 * u))
      sample = (1 + 0.236 * sin(2 * u) + 0.627 * pocket) * rumble + (0.377 + 0.861 * pocket * pocket) * hiss
    } else if (part === 'riser') {
      const shaft = 95 * u + 0.31 * flex
      sample = 0.14 * sin(shaft * 2) + 0.18 * sin(shaft * 5 + 0.89) + 0.082 * sin(shaft * 9) + 1.76 * bass
    } else {
      // Loose sheet metal on the transformer. The rough edge is only
      // audible at the peak of each half-cycle of the winding current.
      const winding = 300 * u
      const knock = Math.max(0, sin(winding + 0.4))
      sample =
        0.112 * sin(winding * 2) +
        0.079 * sin(winding * 3 + 0.81) +
        0.055 * sin(winding * 4) +
        0.081 * sin(winding * 6 + 1.66) +
        (0.19 + knock * knock) * (0.32 * rumble + 0.21 * hiss)
    }
    if (i < 0) signal[n + i] = sample
    else if (i >= n - overlap) {
      const a = ((n - i) * PI) / (2 * overlap)
      const k = sin(a)
      signal[i] += k * k * (sample - signal[i])
    } else signal[i] = sample
  }
  let energy = 0
  for (let i = 0; i < n; i++) energy += signal[i] * signal[i]
  const scale = 0.103 * sqrt(n / energy)
  for (let i = 0; i < n; i++) signal[i] *= scale
  return clip
}

// The actuator strikes its limit stop and the hollow damper rebounds.
// This click can only happen on a cycle boundary near a real register.
function damper(ac: BaseAudioContext) {
  const rate = 16000
  const clip = ac.createBuffer(1, rate * 0.255, rate)
  const out = clip.getChannelData(0)
  let seed = 48212
  for (const [at, size] of [
    [0, 1],
    [0.008, 0.35],
    [0.023, 0.47],
    [0.087, 0.72],
    [0.102, 0.44],
    [0.147, 0.17],
  ]) {
    let low = 0,
      high = 0
    const start = Math.round(at * rate)
    for (let i = start; i < out.length; i++) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      const t = (i - start) / rate,
        a = t * 2 * PI
      const noise = seed / 2147483648 - 1
      high += 0.676 * (noise - high)
      low += 0.117 * (noise - low)
      const rattle = (high - low) * 0.786 * exp(-113 * t) + low * 0.92 * exp(-41 * t)
      const flex = (0.186 * sin(a * 139) + 0.109 * sin(a * 383) + 0.068 * sin(a * 617)) * exp(-58 * t)
      out[i] += size * (rattle + flex)
    }
  }
  return clip
}

type Fixture = EmitterPosition & { weight: number; switched: boolean; transmission: number }

export function buildingSound(
  ac: BaseAudioContext,
  bus: AudioNode,
  wet: AudioNode,
  plan: Plan,
  paths: ReturnType<typeof soundPaths>
) {
  function voice(part: Plant) {
    const motor = ac.createBufferSource(),
      low = ac.createBiquadFilter()
    const gain = ac.createGain(),
      pan = ac.createStereoPanner()
    low.type = 'lowpass'
    low.Q.value = 0.39
    gain.gain.value = 0
    motor.buffer = texture(ac, part)
    motor.loop = true
    motor.connect(low)
    low.connect(gain)
    gain.connect(pan)
    pan.connect(bus)
    // Transmission through concrete does not excite the listener's
    // room the way free air leaking through the stair door does.
    if (part !== 'riser') pan.connect(wet)
    motor.start()
    return (level: number, direction: number, cutoff: number, rate: number) => {
      const t = ac.currentTime
      const slew = part === 'ballast' ? 0.047 : 0.134
      gain.gain.setTargetAtTime(level, t, slew)
      pan.pan.setTargetAtTime(direction, t, 0.076)
      low.frequency.setTargetAtTime(cutoff, t, slew)
      motor.playbackRate.setTargetAtTime(rate, t, 0.182)
    }
  }
  const blower = voice('blower'),
    pump = voice('circulator'),
    wash = voice('return'),
    riser = voice('riser'),
    hum = voice('ballast')
  const click = damper(ac),
    seat = contactNoise(ac, 'check')
  function strike(
    clip: AudioBuffer,
    power: number,
    bearing: number,
    rate: number,
    delay = 0,
    cutoff = 11000
  ) {
    if (power < 0.002) return
    const source = ac.createBufferSource(),
      level = ac.createGain(),
      pan = ac.createStereoPanner(),
      low = ac.createBiquadFilter()
    source.buffer = clip
    source.playbackRate.value = rate
    pan.pan.value = bearing
    low.frequency.value = cutoff
    low.Q.value = 0.47
    level.gain.value = power
    source.connect(low).connect(level).connect(pan)
    pan.connect(bus)
    pan.connect(wet)
    source.start(ac.currentTime + delay)
    source.onended = () => {
      source.disconnect()
      low.disconnect()
      level.disconnect()
      pan.disconnect()
    }
  }
  let damperOpen: boolean | undefined
  // A clear point at the lip of the pump housing on the service side.
  const origin = { x: PUMP[0] + 0.83, z: PUMP[2] - 0.004, y: 0.86, deck: 0 }
  const vents: Fixture[] = [],
    lights: Fixture[] = [],
    bends: Fixture[] = [],
    returns: Fixture[] = []
  function fixture(x: number, y: number, z: number, weight: number, deck = 0, transmission = 1) {
    // The walker reports slab level, so convert overhead equipment
    // heights to a difference relative to the camera microphone.
    return { x, y: y - 1.566, z, deck, weight, transmission, switched: inService(x, z) }
  }
  for (const { kind, p, tag } of [...plan.prop, ...plan.sets]) {
    if (kind === 'drain') returns.push(fixture(...p, 1))
    if (kind === 'elbows') {
      const [sx, sz] = tag.split(',').map(Number)
      bends.push(fixture(p[0] + sx * 0.53, wallHeights[1], p[2] + sz * 0.53, 1))
    }
    if (kind === 'vent' || kind === 'return-air') vents.push(fixture(...p, kind === 'vent' ? 1 : 0.81))
    // Folded duct skin radiates at the hangers, with much less treble than an open grille.
    if (kind === 'duct')
      for (const [i, z] of ductHangers.entries()) {
        if (i % 3 === 1) vents.push(fixture(p[0], p[1], z, 0.369, 0, 0.09))
      }
    if (kind === 'batten' || kind === 'light-pan') lights.push(fixture(...p, 0.783))
  }
  // Water passes through the two low arches between 01 and its flooded offices.
  for (const z of [-44.33, -35.58]) returns.push(fixture(5.66, SEA, z, 0.79))
  for (const { p, c, sz } of plan.lamps) {
    if (c[0] > 1.47 * c[1] || sz[1] > 1.6 || (sz[0] > 1.4 && sz[1] > 1)) continue
    const tired = fade(12, 2, c[1])
    lights.push(fixture(...p, 0.488 + 0.882 * tired))
  }
  for (const { x, y, z, color } of upperLights())
    if (color[0] < 1.47 * color[1]) lights.push(fixture(x, y, z, 0.591, y > 9 ? 2 : 1))

  // Blend neighbouring sources by acoustic energy. The stereo image
  // must not jump when two grilles trade places as the nearest one.
  function field(ear: Ear, items: Fixture[], radius: number, power: number, now: number) {
    let energy = 0,
      side = 0,
      clarity = 0
    for (const item of items) {
      if (item.deck !== (ear.deck || 0)) continue
      const dx = ear.x - item.x,
        dz = ear.z - item.z
      if (dx * dx + dz * dz >= radius * radius) continue
      const { pan, open, path, ahead } = paths.trace(ear, item)
      const level =
        (item.weight * (item.switched ? power : 1) * open * fade(radius, 1, path)) / (1 + 0.086 * path * path)
      // Failing strip above the parked bays. Same intermittent contact
      // window and location as failingTube in the surface shader.
      const strike = abs(item.x - 47.32) < 0.1 && abs(item.z + 8.96) < 0.1 && (now * 0.164) % 1 > 0.905
      const e = level * level * (strike ? 3.76 : 1)
      energy += e
      side += e * pan
      clarity += item.transmission * e * open * (0.84 + 0.16 * ahead)
    }
    const scale = 1 / (energy + 0.001)
    return { level: min(1.31, sqrt(energy)), pan: 0.879 * side * scale, clarity: clarity * scale }
  }
  let air = 0,
    ballast = 1,
    structure = 0,
    vent = 0,
    lamp = 0,
    pressure = 0,
    rpm = 1,
    pipe = 1,
    flow = 1,
    last = -1,
    running = false,
    strokes = 0,
    washLevel = 0
  let machine: ReturnType<typeof paths.trace> | undefined
  function at(ear: Ear, now: number, speed = 1, power = 0, lift = 0, quiet = false) {
    const cycle = airCycle(now)
    air = cycle.air
    ballast = cycle.ballast
    const trim = (quiet ? 0.291 : 1) * (1 - 0.861 * lift)
    if (air > 0 || vent > 0 || cycle.open !== damperOpen) {
      const draft = field(ear, vents, 10.8, power, now)
      vent = 0.139 * trim * draft.level * air
      blower(vent, draft.pan, 463 + 3160 * draft.clarity * air, 0.392 + 0.617 * sqrt(air))
      if (damperOpen !== undefined && cycle.open !== damperOpen && draft.level > 0.068) {
        strike(
          click,
          trim * draft.level * draft.clarity * (cycle.open ? 0.101 : 0.064),
          draft.pan,
          cycle.open ? 0.934 : 0.728
        )
      }
      damperOpen = cycle.open
    }
    const tube = field(ear, lights, 6.35, power, now)
    lamp =
      0.073 *
      trim *
      tube.level *
      (0.88 + 0.09 * sin(3.166 * now) + 0.04 * sin(15.13 * now) + 17 * (1 - ballast))
    hum(lamp, tube.pan, 642 + 3120 * tube.clarity, 1 + 0.00061 * sin(0.71 * now))

    machine = paths.trace(ear, origin)
    const { d, open, path, pan, ahead } = machine
    // The shaft follows P-02, not the nearby steam shutoff. A two-stage
    // hydraulic lag lets the far returns run on after the motor coasts down.
    rpm = Math.max(0, min(1, speed))
    const dt = last < 0 ? -1 : now - last
    last = now
    if (dt < 0 || dt > 2.5) {
      pipe = flow = rpm
      running = rpm > 0.5
    } else {
      pipe += (rpm - pipe) * (1 - exp(-2.54 * dt))
      flow += (pipe - flow) * (1 - exp(-0.923 * dt))
      // Hysteresis avoids repeated knocks at a marginal operating point.
      if (running ? rpm < 0.39 : rpm > 0.63) {
        running = !running
        strokes++
        const line = field(ear, bends, 17, 1, now)
        const force = trim * (running ? 0.417 : 0.526)
        const direct = (open * fade(22, 7, path)) / (1 + 0.147 * path)
        strike(seat, force * direct, pan, running ? 1.12 : 0.918, path / 343, 341 + 3610 * open * open)
        // The return line takes up the impulse after the check disc moves.
        // It radiates through the local bend, even out of sight of the pump.
        strike(
          seat,
          force * min(0.81, line.level * 1.136),
          line.pan,
          running ? 0.857 : 0.711,
          running ? 0.27 : 0.187,
          278 + 613 * line.clarity
        )
      }
    }
    const drain = field(ear, returns, 12, 1, now)
    washLevel = 0.174 * trim * flow * drain.level
    wash(washLevel, drain.pan, 393 + 2870 * drain.clarity, 0.648 + 0.339 * flow)
    const load = trim * rpm * (0.935 + 0.05 * sin(0.84 * now) + 0.026 * sin(2.39 * now))
    const rate = 0.128 + rpm * (0.87 + 0.0037 * sin(0.914 * now))
    structure = (0.133 * load * fade(26, 6, d)) / (1 + 0.071 * d)
    riser(structure, 0.083 * pan, 253 - 4 * min(23, d), rate)
    // The last bend is the audible source. The floor slab carries
    // vibration even when the route through the air is completely shut.
    pressure =
      ((0.327 + 0.088 * fade(4, 13, path)) * load * open * fade(41, 17, path)) /
      (1 + 0.084 * path + 0.0013 * path * path)
    pump(
      pressure,
      pan * 0.917,
      186 + (4420 * open * open * (0.884 + 0.116 * ahead)) / (1 + 0.083 * path),
      rate
    )
    return flow
  }
  return {
    at,
    status: () => ({ air, ballast, vent, lamp, machine, pressure, structure, rpm, flow, washLevel, strokes }),
  }
}
