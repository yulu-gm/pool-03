import { type Ear, type Footing, type Return } from '../acoustics.ts'
import { CX, CZ, UP, stairAt, recordBells, liftZ } from './plan.ts'
import { fade } from '../transfer.ts'
import { random, TAU } from './kit.ts'
import { obscured } from './route.ts'

const { sin, cos, exp, min, max, hypot, abs } = Math
export function mallRoom(p: Ear) {
  const x = p.x - CX,
    z = p.z - CZ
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
  const height = court ? (p.deck ? 5.25 : 10.45) : arrival ? 2.68 : shop ? 3.32 : 4.54
  const rt60 = cinema ? 0.642 : arrival ? 0.924 : shop ? 0.743 : court ? 2.846 : 1.732
  const brightness = cinema ? 0.34 : shop ? 0.52 : 0.73
  const returns: Return[] = []
  const reach = (d: number, pan: number) => {
    d = max(1.78, d)
    returns.push({
      seconds: (d - 1.43) / 343,
      pan,
      level: (cinema ? 0.168 : 0.607) / d,
      cutoff: (5900 * brightness) / (1 + 0.031 * d),
    })
  }
  reach(2 * height - 1.44, 0)
  for (const s of [-1, 1]) {
    reach(hypot(1.4, court ? 2 * (13 - z * s) : s < 0 ? width * 0.86 : width * 1.09), -sin(p.yaw) * s * 0.81)
    if (court) reach(hypot(1.4, 2 * (22 - x * s)), cos(p.yaw) * s * 0.81)
  }
  return {
    foot,
    volume: width * length * height,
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
  let brown = 0,
    pink = 0,
    fast = 0
  const noise = () => rng() * 2 - 1
  const tyre = buffer(4.533, (t) => {
    const w = noise()
    brown += 0.021 * (w - brown)
    pink += 0.133 * (w - pink)
    fast += 0.34 * (w - fast)
    const tread = 0.83 + 0.127 * sin(TAU * 3.31 * t) + 0.047 * sin(TAU * 9.71 * t)
    const grain =
      0.18 * fast + 0.43 * pink + 0.91 * brown + 0.029 * sin(TAU * t * 72.1 + 2.1 * sin(7 * t) + 0.67 * pink)
    return grain * tread * (1 - exp(-t * 72)) * (1 - exp(-(4.533 - t) * 67))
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
  const strained = buffer(0.83, (t) => {
    const a = TAU * (306 * t + 34 * sin(4.74 * t) + 0.17 * sin(61 * t))
    const stick = 0.492 + 0.508 * sin(t * 83 + sin(t * 9.61) * 3.57)
    return (
      (0.18 * sin(a) + 0.048 * sin(2.02 * a) + 0.044 * noise()) *
      stick *
      Math.pow(sin((t / 0.83) * Math.PI), 2)
    )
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
  let index = -1,
    braking = false,
    swivel = 0,
    radio = false,
    moving = false,
    quiet = false,
    previous = -1
  return (p: Ear, f: MallFoley) => {
    const x = p.x - CX,
      z = p.z - CZ,
      y = (p.y || 0) + 1.54
    if (x < -34 || !f.awake) {
      if (!quiet) {
        target(cast.gain.gain, 0)
        target(movie.gain.gain, 0)
        target(freight.gain.gain, 0)
        gate = 0
        target(wheels.g.gain, 0)
        target(projector.g.gain, 0)
        for (const channel of cabinets) target(channel.gain.gain, 0)
        for (const disc of discs) target(disc.g.gain, 0)
        index = -1
        vinyl = previous = -1
        moving = braking = radio = false
      }
      quiet = true
      return
    }
    quiet = false
    const fadeIn = fade(-34, -23, x)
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
    target(wheels.g.gain, min(0.694, 0.132 * v + Math.sqrt(v) * 0.194), 0.047)
    target(wheels.src.playbackRate, 0.422 + v * 0.312, 0.031)
    const n = Math.floor(f.distance / (Math.PI * 0.248))
    if (index !== -1 && n > index && v > 0.069) {
      cast.play(axle, 0.165 + min(0.54, v * 0.177), 0.79 + rng() * 0.176)
      if (n % 4 === 1) cast.play(strained, 0.287, 0.74 + 0.091 * rng())
    }
    if (v > 0.126 && !moving) {
      cast.play(axle, 0.359, 0.51)
      cast.play(strained, 0.273, 0.587)
    }
    moving = v > 0.126
    if (f.brake > 0 && !braking) {
      cast.play(axle, 0.663, 0.712)
      cast.play(bell, 0.241, 0.834)
    }
    braking = f.brake > 0
    index = n
    if (Math.abs(f.turn) > 1.02 && ac.currentTime > swivel) {
      swivel = ac.currentTime + 1.87
      cast.play(strained, 0.16, 0.46 + 0.166 * rng())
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
}
