import { axle as wheelRadius, wheelX, wheelZ, trail } from './parade/shroud.ts'
import { type Ear, type Footing, type Return } from '../acoustics.ts'
import { CX, CZ, UP, stairAt, recordBells, liftZ, roofHeight } from './plan.ts'
import {
  below,
  subStair,
  marketLevel,
  alley,
  invert,
  east,
  west,
  north,
  south,
  shafts,
  spindle,
  throat,
} from './marketPlan.ts'
import { fade } from '../transfer.ts'
import { random, TAU } from './kit.ts'
import { obscured } from './route.ts'

const { sin, cos, exp, min, max, hypot, abs } = Math
// A heel in the tiled dogleg receives short, asymmetric returns from
// both walls. Stepping out past the final jamb opens up a 66 m street.
// Only the nearest end returns early enough to be a separate reflection.
function lowerRoom(p: Ear, x: number, z: number) {
  const inWell = abs(x - spindle) < throat && z < 26.258
  const inStreet = !inWell && x >= west && z > north
  const turning = !inStreet && !inWell && z >= 27.4
  const foot: Footing = subStair(x, z)?.metal ? 'metal' : 'stone'
  const width = inStreet ? east - west : inWell ? 2 * throat : turning ? 5.12 : 3.2
  const length = inStreet ? south - north : inWell ? 13.258 : turning ? 3.2 : 25
  const ground = marketLevel(x, z)
  const height = inStreet
    ? 3.448
    : inWell
      ? (z > 23.513 ? -1.053 : 3.554) - ground
      : (z < 12 ? 2.68 : z < 17.6 ? 0.95 : -0.414) - ground
  const rt60 = inStreet ? 1.917 : inWell ? 1.492 : 1.174
  const brightness = inWell ? 0.706 : inStreet ? 0.812 : 0.769
  const returns: Return[] = []
  const echo = (d: number, pan: number, level: number) => {
    const path = max(1.798, d)
    if (path > 49) return
    returns.push({
      seconds: (path - 1.412) / 343,
      pan,
      level: level / path,
      cutoff: (6120 * brightness) / (1 + 0.037 * path),
    })
  }
  echo(2 * height - 1.42, 0, 0.542)
  for (const s of [-1, 1]) {
    const dx = inStreet
      ? s > 0
        ? east - x
        : x - west
      : width / 2 - s * (x - (inWell ? spindle : turning ? -34.04 : -35))
    echo(hypot(1.414, 2 * dx), 0.782 * s * cos(p.yaw), 0.622)
    if (inStreet || turning) {
      const dz = length * 0.5 - (inStreet ? 0.329 : 0) - s * (z - alley)
      echo(hypot(1.414, 2 * dz), -0.793 * s * sin(p.yaw), 0.613)
    }
  }
  return {
    foot,
    volume: width * length * height,
    width,
    length,
    height,
    rt60,
    wetLevel: inStreet ? 0.497 : 0.357,
    brightness,
    open: inStreet ? 0.57 : 0.19,
    returns,
  }
}
export function mallRoom(p: Ear) {
  const x = p.x - CX,
    z = p.z - CZ
  if (!p.deck && below(x, z)) return lowerRoom(p, x, z)
  const shop = abs(z) > 13 && x < 22
  const arrival = x < -22
  const cinema = x >= 22 && !!p.deck
  const bank = stairAt(p.x, p.z)
  const court = !(arrival || shop || x >= 22)
  const foot: Footing =
    bank?.side === -1
      ? 'metal'
      : cinema || (shop && z > 13)
        ? 'carpet'
        : arrival
          ? 'slab'
          : court
            ? 'stone'
            : 'tile'
  const width = court ? 44 : arrival ? 3.2 : shop ? 8.8 : 16
  const length = court ? 26 : arrival ? 8 : shop ? 8 : 24
  // A clap in the light well reaches a different ceiling than one
  // behind the balcony edge. Crossfade its first return at the parapet.
  const radius = hypot(max(0, abs(x) - 11.8), max(0, abs(z) - 3.15))
  const opening = court ? fade(4.81, 2.84, radius) : 0
  const soffit = p.deck ? 5.25 : 4.67
  const height = court
    ? soffit + opening * (roofHeight - (p.y || 0) - soffit)
    : arrival
      ? 2.68
      : shop
        ? 3.32
        : 4.54
  const rt60 = cinema ? 0.642 : arrival ? 0.924 : shop ? 0.743 : court ? 2.846 : 1.732
  const brightness = cinema ? 0.34 : shop ? 0.52 : 0.73
  const returns: Return[] = []
  const reach = (d: number, pan: number, weight = 1) => {
    d = max(1.78, d)
    returns.push({
      seconds: (d - 1.43) / 343,
      pan,
      level: (weight * (cinema ? 0.168 : 0.607)) / d,
      cutoff: (5900 * brightness) / (1 + 0.031 * d),
    })
  }
  if (court) {
    if (opening < 1) reach(2 * soffit - 1.44, 0, 1 - opening)
    if (opening > 0) reach(2 * (roofHeight - (p.y || 0)) - 1.44, 0, opening)
  } else reach(2 * height - 1.44, 0)
  for (const s of [-1, 1]) {
    reach(hypot(1.4, court ? 2 * (13 - z * s) : s < 0 ? width * 0.86 : width * 1.09), -sin(p.yaw) * s * 0.81)
    if (court) reach(hypot(1.4, 2 * (22 - x * s)), cos(p.yaw) * s * 0.81)
  }
  return {
    foot,
    volume: court ? width * length * 10.45 + 30.5 * 13.38 * (roofHeight - 10.45) : width * length * height,
    width,
    length,
    height,
    rt60,
    wetLevel: court ? 0.64 : 0.34,
    brightness,
    open: court ? 0.8 : 0.23,
    returns,
  }
}

export type MallFoley = {
  x: number
  z: number
  distance: number
  angle: number
  swivel?: number
  spin?: number
  velocity: number
  turn: number
  brake: number
  film: number
  record: number
  awake: boolean
  height: number
  transfer: number
  door: number
}
// Every impact is scheduled from wheel travel. A nick in the rubber
// repeats once per revolution. The fork has its own shorter, higher ring.
export function floorSound(ac: AudioContext, bus: GainNode, room: AudioNode) {
  const rng = random(5632)
  const rate = 24000
  const buffer = (t: number, fn: (s: number, i: number) => number) => {
    const a = ac.createBuffer(1, Math.ceil(rate * t), rate),
      v = a.getChannelData(0)
    for (let i = 0; i < v.length; i++) v[i] = fn(i / rate, i)
    return a
  }
  const noise = () => rng() * 2 - 1
  // White noise on a hard floor sounds like escaping air. Drive pairs
  // of damped resonators in the rubber and frame with the same grit.
  function mode(hz: number, decay: number) {
    const r = exp(-1 / (rate * decay))
    const w = (TAU * hz) / rate,
      a = 2 * r * cos(w),
      b = r * r
    const level = 2 * sin(w) * Math.sqrt(1 - r)
    let p = 0,
      q = 0
    return (force: number) => {
      const v = level * force + a * p - b * q
      q = p
      p = v
      return v
    }
  }
  const rumble = mode(66, 0.016),
    chatter = mode(143, 0.007),
    rim = mode(322, 0.0061),
    bearingRace = mode(628, 0.0024)
  let slow = 0,
    grit = 0,
    rough = 0
  const tyre = buffer(4.533, (t) => {
    const w = noise()
    slow += 0.0017 * (w - slow)
    grit += 0.109 * (w - grit)
    rough = rough * 0.954 + (rng() > 0.998 ? 0.468 + 0.891 * rng() : 0)
    const force = w * (1 + rough + min(0.5, 16 * abs(slow)))
    const load = 0.81 + 0.09 * sin(TAU * 3.31 * t) + 0.067 * sin(TAU * 5.43 * t)
    const grain =
      0.077 * rumble(force) +
      0.074 * chatter(force) +
      0.043 * rim(force) +
      0.017 * bearingRace(force) +
      0.095 * grit
    return grain * load * (1 - exp(-t * 72)) * (1 - exp(-(4.533 - t) * 67))
  })
  // The loaded front caster dips at a grout joint, then strikes the far
  // edge. The second wheel arrives on a slightly different line.
  const joint = buffer(0.103, (t) => {
    const a = TAU * t,
      h = Math.max(0, t - 0.0129)
    return (
      0.328 * exp(-71 * t) * sin(176 * a) +
      0.163 * exp(-182 * t) * noise() +
      0.21 * exp(-86 * h) * sin(TAU * h * 242) +
      0.151 * exp(-109 * h) * sin(TAU * h * 658)
    )
  })
  // Backlash in the yoke. The heavy, low impact precedes the loose
  // steel pieces inside the fork and the quieter return of the stop.
  const recoil = buffer(0.48, (t) => {
    const hit = (at: number, hz: number, fall: number) => {
      const u = max(0, t - at),
        w = u * TAU
      return (
        (1 - exp(-u * 1561)) * exp(-u * fall) * (sin(w * hz) + 0.59 * sin(w * hz * 1.893) + 0.26 * noise())
      )
    }
    return (
      0.395 * hit(0, 86, 27) +
      0.148 * hit(0.015, 257, 47) +
      0.092 * hit(0.029, 972, 48) +
      0.08 * hit(0.037, 1662, 37) +
      0.17 * hit(0.094, 159, 31) +
      0.061 * hit(0.101, 757, 35) +
      0.052 * hit(0.15, 488, 45)
    )
  })
  const axle = buffer(0.34, (t) => {
    const h = t * TAU
    return (
      0.333 * exp(-24 * t) * sin(h * (121 + 28 * exp(-49 * t))) +
      0.17 * exp(-48 * t) * sin(h * 317) +
      0.277 * exp(-98 * t) * noise() +
      0.069 * exp(-19 * t) * sin(h * 763) +
      0.036 * exp(-12 * t) * sin(h * 1028)
    )
  })
  let phase = 0,
    slip = 0,
    strain = 0
  const drag = mode(1829, 0.0035)
  const strained = buffer(0.462, (t) => {
    const w = noise()
    slip += 0.025 * (w - slip)
    strain += 0.003 * (w - strain)
    const bend = 0.69 + 0.22 * sin(33 * t) + 0.11 * sin(91.32 * t)
    const load = min(1, max(0.047, 0.43 + 6.18 * strain + 0.36 * sin(60 * t + 24 * strain)))
    phase += (TAU * (870 + 429 * bend + 1379 * slip + 1200 * strain)) / rate
    const edge = 0.211 * sin(phase) + 0.064 * sin(2.014 * phase) + 0.213 * drag(w)
    return (edge * load * load + 0.064 * w) * bend * sin((t / 0.462) * Math.PI) ** 2
  })
  const bell = buffer(1.91, (t) => {
    const a = t * TAU
    return (
      0.102 * exp(-2.76 * t) * sin(1196 * a) +
      0.114 * exp(-5.24 * t) * sin(1187 * a) +
      0.114 * exp(-2.01 * t) * sin(477 * a) +
      0.064 * exp(-9.83 * t) * sin(1692 * a) +
      0.179 * exp(-68 * t) * noise()
    )
  })
  // The reduction gear winds up against its load. The gate rattles on
  // five uneven rollers, then the magnetic stop falls into its recess.
  const winch = buffer(4.573, (t) => {
    const f = t / 4.573,
      v = f * (1 - f) * 4,
      a = TAU * (t * 58 + 1.62 * v)
    const rub = sin(23 * t + 0.32 * sin(6 * t))
    return (
      v *
      (0.187 * sin(a) +
        0.091 * sin(2 * a) +
        0.025 * sin(5 * a + 0.41 * rub) +
        0.073 * noise() * (0.76 + 0.24 * rub))
    )
  })
  const rail = buffer(1.28, (t) => {
    const f = min(1, t / 1.235),
      v = sin(f * Math.PI)
    const u = (f * f * (3 - 2 * f) * 5.213) % 1
    const rattling = 0.32 * exp(-16 * u) * noise() + 0.076 * sin(49 * t + u) + 0.154 * noise()
    return v * rattling + (0.55 * noise() + 0.183 * sin(TAU * t * 91)) * exp(-71 * abs(t - 1.214))
  })
  const mechanism = buffer(2, (t) => {
    const u = (t * 18) % 1
    return 0.167 * exp(-14 * u) * (noise() + sin(TAU * 6.7 * u)) + 0.054 * noise() + 0.048 * sin(TAU * t * 90)
  })
  // One full turn at 33 1/3 rpm. The scratch is in the same groove on
  // each revolution. The two speakers play an operations cue, no music.
  const surface = buffer(1.8, (t) => {
    const groove = exp(-390 * Math.abs(t - 0.385))
    const crackle = rng() > 0.997 ? noise() * 0.104 : 0
    return (
      (0.013 * noise() +
        0.007 * sin(60 * TAU * t) +
        crackle +
        groove * (0.26 * noise() + 0.152 * sin(213 * TAU * t))) *
      (1 - exp(-t * 52)) *
      (1 - exp(-(1.8 - t) * 52))
    )
  })
  const send = ac.createGain()
  send.gain.value = 0.516
  send.connect(room)
  const target = (p: AudioParam, n: number, d = 0.068) => p.setTargetAtTime(n, ac.currentTime, d)
  function source() {
    const pan = ac.createStereoPanner(),
      filter = ac.createBiquadFilter(),
      gain = ac.createGain()
    filter.type = 'lowpass'
    filter.Q.value = 0.51
    filter.connect(gain)
    gain.connect(pan)
    pan.connect(bus)
    pan.connect(send)
    gain.gain.value = 0
    function place(dx: number, dz: number, y: number, yaw: number, level: number, hidden: boolean) {
      const d = hypot(dx, dz, y)
      const angle = (dx * cos(yaw) - dz * sin(yaw)) / max(1, d)
      const front = -(dx * sin(yaw) + dz * cos(yaw)) / max(1, d)
      target(pan.pan, angle * 0.866)
      target(filter.frequency, ((hidden ? 972 : 7740) * (front < 0 ? 1 + 0.43 * front : 1)) / (1 + 0.052 * d))
      target(gain.gain, (level * (hidden ? 0.376 : 1)) / (1 + 0.089 * d + 0.0029 * d * d))
    }
    function play(buffer: AudioBuffer, value: number, speed = 1, loop = false) {
      const g = ac.createGain(),
        src = ac.createBufferSource()
      src.buffer = buffer
      src.loop = loop
      src.playbackRate.value = speed
      g.gain.value = value
      src.connect(g)
      g.connect(filter)
      src.start()
      src.onended = () => {
        src.disconnect()
        g.disconnect()
      }
      return { src, g }
    }
    return { place, play, gain }
  }
  const cast = source(),
    movie = source(),
    freight = source()
  const cabinets = [source(), source()]
  const discs = cabinets.map((c) => c.play(surface, 0, 1, true))
  let vinyl = -1,
    gate = 0
  const wheels = cast.play(tyre, 0, 1, true),
    projector = movie.play(mechanism, 0, 1, true)
  let index = NaN,
    cellX = NaN,
    cellZ = NaN,
    braking = false,
    swivel = 0,
    radio = false,
    moving = false,
    quiet = false,
    previous = -1
  // Cut the three transients out of one close-mic take. Only the
  // rolling middle loops. The two guard regions overlap with equal
  // power, so a change in playback speed cannot expose a tape splice.
  function mount(clip: AudioBuffer) {
    const sr = clip.sampleRate,
      data = clip.getChannelData(0)
    function cut(from: number, to: number, loop = false) {
      const start = Math.round(from * sr)
      const len = Math.round((to - from) * sr)
      const edge = Math.round((loop ? 0.109 : 0.008) * sr)
      const sample = ac.createBuffer(1, len, sr)
      const pcm = sample.getChannelData(0)
      pcm.set(data.subarray(start, start + len))
      for (let i = 0; i < edge; i++) {
        const t = (i + 0.5) / edge
        if (loop) pcm[i] = pcm[i] * sin((t * TAU) / 4) + data[start + len + i] * cos((t * TAU) / 4)
        else {
          pcm[i] *= t
          pcm[len - 1 - i] *= t
        }
      }
      return sample
    }
    return {
      roll: cast.play(cut(1.627, 5.929, true), 0, 1, true),
      catch: cut(0.375, 0.829),
      swivel: cut(0.939, 1.574),
      stop: cut(6.178, 7.42),
    }
  }
  let cart: ReturnType<typeof mount> | undefined
  function install(clip: AudioBuffer) {
    if (!cart && clip.duration > 7.44) cart = mount(clip)
  }
  // Separate fixed sources in the two worn lamps, and the low-pressure
  // exhaust behind the eastern bulkhead. Build them only on entering
  // this branch. Independent loop lengths keep the buzz out of unison.
  function oldBallasts() {
    const make = random(38462)
    const transformer = (period: number) => {
      let buzz = 0
      return buffer(period, (t) => {
        const a = TAU * t * 120
        buzz = buzz * 0.78 + (make() - 0.5) * 0.22
        const loose = 0.974 + 0.054 * sin((TAU * t * 5) / period) + 0.032 * sin((TAU * t * 17) / period)
        const rattle = max(0, abs(sin(a * 0.5)) - 0.809)
        return (
          (0.079 * sin(a) + 0.038 * sin(a * 2 + 0.22) + 0.017 * sin(a * 6 + 0.62) + rattle * buzz * 1.39) *
          loose
        )
      })
    }
    let slow = 0,
      fast = 0
    const vent = buffer(3.6, (t) => {
      const n = make() - 0.5
      slow += 0.038 * (n - slow)
      fast += 0.149 * (n - fast)
      const shaft = (TAU * t * 157) / 3.6
      return (
        (slow * 0.73 + (fast - slow) * 0.382 + 0.029 * sin(shaft * 2) + 0.011 * sin(shaft * 7 + 0.17)) *
        (0.831 + 0.087 * sin((TAU * t) / 3.6) + 0.062 * cos(shaft))
      )
    })
    return [
      { x: shafts[4], z: alley, y: invert + 2.934, level: 0.139, wave: transformer(2.675) },
      { x: shafts[11], z: alley, y: invert + 2.934, level: 0.114, wave: transformer(3.125) },
      { x: east - 0.21, z: alley - 2.14, y: invert + 2.47, level: 0.173, wave: vent },
    ].map(({ wave, ...point }) => {
      const voice = source()
      voice.play(wave, 1, 1, true)
      return { ...point, voice }
    })
  }
  let ballasts: ReturnType<typeof oldBallasts> | undefined
  let audible = false
  const tick = (p: Ear, f: MallFoley) => {
    const x = p.x - CX,
      z = p.z - CZ,
      y = (p.y || 0) + 1.54
    const under = !p.deck && below(x, z)
    const leak = under ? (x < west ? fade(23.36, 28.81, z) : fade(17.46, 25.78, z)) : 0
    if (leak > 0.001) {
      ballasts ??= oldBallasts()
      audible = true
      for (const a of ballasts) {
        const d = hypot(a.x - x, a.z - z)
        const close = a.level * leak * fade(24.67, 4.9, d)
        a.voice.place(a.x - x, a.z - z, a.y - y, p.yaw, close, x < west || z < 25.84)
      }
    } else if (audible && ballasts) {
      audible = false
      for (const a of ballasts) target(a.voice.gain.gain, 0)
    }
    if (x < -34 || !f.awake || (under && (x < 27.87 || z > 21.744))) {
      if (!quiet) {
        target(cast.gain.gain, 0)
        target(movie.gain.gain, 0)
        target(freight.gain.gain, 0)
        gate = 0
        target(wheels.g.gain, 0)
        if (cart) target(cart.roll.g.gain, 0)
        target(projector.g.gain, 0)
        for (const channel of cabinets) target(channel.gain.gain, 0)
        for (const disc of discs) target(disc.g.gain, 0)
        index = cellX = cellZ = NaN
        vinyl = previous = -1
        moving = braking = radio = false
      }
      quiet = true
      return
    }
    quiet = false
    const fadeIn = fade(-34, -23, x) * (under ? fade(21.735, 13.25, z) : 1)
    const v = f.velocity
    const hidden = obscured(x, y, z, f.x, f.height + 0.249, f.z) || (f.x < -22 && f.door < 0.38)
    cast.place(f.x - x, f.z - z, f.height + 0.274 - y, p.yaw, fadeIn, hidden)
    if (f.transfer || gate) {
      freight.place(-22.22 - x, liftZ - z, f.height + 2.98 - y, p.yaw, fadeIn, abs(y - f.height - 1.7) > 4.9)
      if (f.transfer !== gate) {
        if (f.transfer === 5) freight.play(winch, 1.228)
        if (f.transfer === 6) freight.play(bell, 0.514, 1.327)
        if ([2, 4, 6, 8].includes(f.transfer)) freight.play(rail, 0.847)
        if (gate === 4 || gate === 8) freight.play(axle, 1.186, 0.621)
      }
      gate = f.transfer
    }
    const weight = min(0.7, 0.132 * v + Math.sqrt(v) * 0.194)
    // The steelwork keeps its resonant frequencies while the wheels
    // accelerate. Most of the change in tempo comes from discrete hits.
    target(wheels.g.gain, weight * (cart ? 0.38 : 0.8), 0.047)
    target(wheels.src.playbackRate, 0.922 + v * 0.052, 0.031)
    if (cart) {
      target(cart.roll.g.gain, weight * 1.731, 0.049)
      target(cart.roll.src.playbackRate, 0.691 + v * 0.162, 0.044)
    }
    const n = Math.floor((f.spin ?? f.distance / wheelRadius) / TAU)
    if (Number.isFinite(index) && n !== index && v > 0.069) {
      cast.play(axle, (0.072 + min(0.176, v * 0.089)) * (0.76 + 0.36 * rng()), 0.65 + rng() * 0.168)
    }
    // Same offset and pitch as the mall terrazzo grid. Work in world
    // space after the fork has swivelled under the turning chassis.
    const angle = f.angle,
      bearing = angle + (f.swivel ?? 0)
    const x0 = f.x + wheelX * cos(angle) + wheelZ * sin(angle) - trail * sin(bearing)
    const z0 = f.z + wheelZ * cos(angle) - wheelX * sin(angle) - trail * cos(bearing)
    const tx = Math.round(x0 / 0.305),
      tz = Math.round(z0 / 0.305)
    if (v > 0.166 && abs(x0) < 21.84 && !f.transfer && (abs(tx - cellX) === 1 || abs(tz - cellZ) === 1)) {
      const worn = 0.5 + 0.5 * sin(9.467 * tx + 67.73 * tz)
      cast.play(joint, (0.055 + 0.058 * v) * (0.31 + 0.74 * worn), 0.739 + 0.403 * rng())
    }
    cellX = tx
    cellZ = tz
    if (v > 0.126 && !moving) {
      if (cart) cast.play(cart.catch, 1.76, 0.779 + 0.21 * rng())
      else cast.play(recoil, 0.36, 1.12 + 0.089 * rng())
      if (!cart) cast.play(strained, 0.196, 0.664 + 0.219 * rng())
    }
    moving = v > 0.126
    if (f.brake > 0 && !braking) {
      cast.play(recoil, cart ? 0.291 : 0.516, 0.788 + 0.073 * rng())
      if (cart) cast.play(cart.stop, 1.433, 0.86 + 0.216 * rng())
      else cast.play(strained, 0.21, 1.25 + 0.376 * rng())
    }
    braking = f.brake > 0
    index = n
    if (abs(f.turn) > 1.02 && ac.currentTime > swivel) {
      swivel = ac.currentTime + 1.87
      if (cart) cast.play(cart.swivel, 1.534, 0.63 + 0.288 * rng())
      else cast.play(strained, 0.236, 0.923 + 0.194 * rng())
    }
    const running = f.film >= 0 && f.film < 24.5
    if (running || radio) {
      movie.place(26.32 - x, -z, UP + 3.03 - y, p.yaw, fadeIn, !p.deck || x < 25.76)
      if (radio !== running) movie.play(axle, 0.623, running ? 1.43 : 1.18)
      for (const cue of [6.753, 12.18, 18.83])
        if (previous < cue && f.film >= cue) movie.play(bell, 1.317, 0.862)
      target(projector.g.gain, running ? 0.617 : 0, 0.134)
      target(projector.src.playbackRate, 0.966 + 0.015 * sin(3.5 * f.film), 0.067)
    }
    if (f.record >= 0 || vinyl >= 0) {
      for (const [i, channel] of cabinets.entries()) {
        const u = 8.8 + (i ? 3.42 : -3.42)
        channel.place(u - x, -20.15 - z, 1.64 - y, p.yaw, fadeIn * 0.814, !!p.deck || z > -12.95)
        const down = f.record > 0.522 && f.record < 11.74
        if (down && vinyl < 0.522) channel.play(axle, 0.255, 1.69)
        if (!down && vinyl >= 0.522 && vinyl < 11.74) channel.play(axle, 0.296, 1.114)
        target(discs[i].g.gain, down ? 0.864 : 0, 0.044)
        for (const cue of recordBells)
          if (vinyl < cue && f.record >= cue) channel.play(bell, 0.394, 0.862 + 0.0014 * i)
      }
    }
    vinyl = f.record
    previous = f.film
    radio = running
  }
  return Object.assign(tick, { install })
}
