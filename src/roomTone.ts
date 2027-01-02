import type { AcousticRoom, Footing } from './acoustics.ts'

// Only the diffuse part of the field is convolved. Resolve the much earlier
// specular returns from the actual walls at each contact, on their own clock.
const { PI, exp, sqrt, sin, min, max, round } = Math

function field(ac: BaseAudioContext, rt: number, onset: number) {
  const rate = ac.sampleRate
  const n = Math.ceil((rt + onset) * rate)
  const tail = ac.createBuffer(2, n, rate)
  let k = round(rt * 123459)
  for (let c = 0; c < 2; c++) {
    const out = tail.getChannelData(c)
    let energy = 0,
      low = 0,
      mid = 0
    const start = round((onset + c * 0.0011) * rate)
    const lowRate = 1 - exp((-2 * PI * 1275) / rate),
      midRate = 1 - exp((-2 * PI * 5680) / rate)
    const decay = exp(-6.907755 / (rate * rt))
    const airLoss = exp(-4.6 / (rate * rt))
    let envelope = 1,
      shelf = 1
    for (let i = start; i < n; i++) {
      k = (Math.imul(1664525, k) + 1013904223) >>> 0
      const v = k / 2147483648 - 1
      low += lowRate * (v - low)
      mid += midRate * (v - mid)
      const onsetGain = min(1, (i - start) / (rate * onset * 0.9))
      const sample = envelope * onsetGain * (low + shelf * (mid - low + 0.11 * (v - mid)))
      out[i] = sample
      energy += sample * sample
      envelope *= decay
      shelf *= airLoss
    }
    // Set energy explicitly. Browser convolver normalization otherwise
    // boosts longer responses merely because more samples were allocated.
    const scale = 0.407 / sqrt(energy)
    for (let i = start; i < n; i++) out[i] *= scale
  }
  return tail
}
// Live callers can schedule the three expensive impulse installations
// separately. Existing callers and offline renders are synchronous.
export function roomTone(ac: BaseAudioContext, bus: AudioNode, schedule?: (install: () => void) => void) {
  const input = ac.createGain(),
    bass = ac.createBiquadFilter(),
    air = ac.createBiquadFilter()
  bass.type = 'highpass'
  bass.frequency.value = 93
  bass.Q.value = 0.49
  air.type = 'lowpass'
  air.Q.value = 0.4
  input.connect(bass)
  bass.connect(air)
  const spans = [0.32, 1.27, 3.52]
  const sends = spans.map((rt, i) => {
    const echo = ac.createConvolver()
    echo.normalize = false
    const install = () => { echo.buffer = field(ac, rt, [0.011, 0.021, 0.039][i]) }
    if (schedule) schedule(install)
    else install()
    const send = ac.createGain()
    send.gain.value = 0
    air.connect(send)
    send.connect(echo)
    echo.connect(bus)
    return send.gain
  })
  let first = true
  function tune(room: AcousticRoom, cabin = 0) {
    const t = ac.currentTime
    const brighter = room.brightness * (1 - 0.27 * cabin)
    const rt = (1 - cabin) * room.rt60 + cabin * 0.43
    const i = rt < spans[1] ? 0 : 1
    const fraction = min(1, max(0, (rt - spans[i]) / (spans[i + 1] - spans[i])))
    const level = room.wetLevel * (1 - 0.34 * cabin)
    const smooth = (p: AudioParam, target: number) => {
      if (first) p.setValueAtTime(target, t)
      else p.setTargetAtTime(target, t, 0.158)
    }
    smooth(air.frequency, 1120 + brighter * 7100)
    // Change only what goes INTO the rooms. A previous space is still
    // ringing behind the operator as they step into the next one.
    for (let j = 0; j < sends.length; j++) {
      const weight = j === i ? 1 - fraction : j === i + 1 ? fraction : 0
      smooth(sends[j], level * sin((weight * PI) / 2))
    }
    first = false
  }
  return { input, tune, sole: soleNoise(ac) }
}

// The same shoe excites the slab differently under each foot. Two
// short heel/toe impulses drive inharmonic, damped plate modes. On woven
// finishes redistribute that energy into the drag of the rubber on pile.
function soleNoise(ac: BaseAudioContext) {
  const rate = 22050,
    n = Math.floor(0.45 * rate)
  const modes = [
    [93, 0.136, 0.048],
    [126, 0.078, 0.065],
    [169, 0.137, 0.051],
    [215, 0.056, 0.031],
    [291, 0.077, 0.035],
    [417, 0.119, 0.018],
    [637, 0.063, 0.018],
    [769, 0.099, 0.012],
    [1162, 0.071, 0.013],
    [1374, 0.033, 0.015],
    [1927, 0.063, 0.008],
    [2937, 0.035, 0.006],
  ]
  function strike(kind: 'metal' | 'pile' | 'solid', side: number) {
    const buffer = ac.createBuffer(1, n, rate),
      out = buffer.getChannelData(0)
    let seed = 1636493 + side * 593,
      low = 0,
      mid = 0,
      last = 0
    const noise = () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      return seed / 2147483648 - 1
    }
    const toe = 0.082 + side * 0.009
    for (let i = 0; i < n; i++) {
      const t = i / rate,
        v = noise()
      low += 0.048 * (v - low)
      mid += 0.238 * (v - mid)
      const drag = exp(-Math.pow((t - 0.103) / 0.084, 2))
      const press = exp(-t * 26) + 0.72 * exp(-Math.max(0, t - toe) * 35) * +(t > toe)
      const friction =
        kind === 'pile'
          ? (0.158 * (mid - low) + 0.028 * (v - mid)) * drag * (0.76 + 0.24 * sin(t * 152 + last))
          : 0
      out[i] = (friction + (kind === 'pile' ? 0.92 : 1.21) * low * press) * min(t * 257, 1)
      last = low
    }
    if (kind === 'metal') {
      for (const [hz, seconds, amplitude] of modes) {
        const decay = exp(-1 / (rate * seconds))
        const coeff = 2 * decay * Math.cos((2 * PI * hz) / rate)
        for (const at of [0, toe]) {
          const level = amplitude * (0.79 + 0.41 * noise()) * (at ? 0.77 : 1)
          let a = 0,
            b = sin((2 * PI * hz) / rate) * level
          for (let i = round(rate * at); i < n; i++) {
            const y = coeff * a - decay * decay * b
            out[i] += y
            b = a
            a = y
          }
        }
      }
    }
    for (let i = n - 289; i < n; i++) out[i] *= (n - i - 1) / 289
    return buffer
  }
  const pair = (kind: Parameters<typeof strike>[0]) => [strike(kind, 1), strike(kind, -1)]
  return { metal: pair('metal'), pile: pair('pile'), solid: pair('solid') }
}

// Pitch, midband level, sole contact bandwidth and substrate resonance.
// A hollow bridge deck couples a heel strike into a small range of modes.
const profiles: Record<Footing, number[]> = {
  runner: [0.767, 0.419, 1310, 159, 1.8],
  carpet: [0.738, 0.405, 1090, 142, 1.6],
  stone: [0.94, 0.537, 6010, 308, 1.2],
  slab: [0.89, 0.503, 4240, 210, 1.3],
  tile: [0.961, 0.519, 5660, 382, 1.5],
  wood: [0.817, 0.501, 3220, 182, 4.1],
  metal: [0.878, 0.509, 4910, 243, 2.1],
  vinyl: [0.848, 0.482, 3020, 287, 2.3],
  water: [0.941, 0.483, 5960, 187, 0],
}

export function contactSound(
  ac: BaseAudioContext,
  bus: AudioNode,
  room: ReturnType<typeof roomTone>,
  bank: AudioBuffer,
  index: number,
  kind: Footing,
  field: AcousticRoom,
  e: { side: number; impulse: number; pace: number; water: number },
  rand: () => number
) {
  const [pitch, gain, tone, hz, boost] = profiles[kind]
  const rate = pitch * (0.946 + 0.12 * rand()) * (1 + 0.034 * (e.pace - 1.6))
  const level = (gain + 0.106 * e.water) * (0.946 + 0.13 * rand()) * (0.63 + 0.37 * e.impulse)
  const cutoff = (tone + 1420 * e.water) * (1 + e.side * 0.045)
  const time = ac.currentTime
  // Scheduling copies of the very same strike keeps them phase-locked
  // and lets each node clean itself up after its own delayed tail.
  function arrive(seconds: number, pan: number, power: number, top: number, direct = false) {
    const source = ac.createBufferSource(),
      filter = ac.createBiquadFilter(),
      amp = ac.createGain(),
      side = ac.createStereoPanner()
    source.buffer = bank
    source.playbackRate.value = rate
    filter.type = 'lowpass'
    filter.Q.value = 0.43
    filter.frequency.value = min(cutoff, top)
    amp.gain.value = level * power
    side.pan.value = pan
    let resonance: BiquadFilterNode | undefined
    if (direct && boost > 0) {
      resonance = ac.createBiquadFilter()
      resonance.type = 'peaking'
      resonance.frequency.value = hz * (1 + 0.016 * e.side)
      resonance.Q.value = kind === 'metal' ? 5.1 : 1.81
      resonance.gain.value = boost
      source.connect(resonance)
      resonance.connect(filter)
    } else source.connect(filter)
    filter.connect(amp)
    amp.connect(side)
    side.connect(bus)
    if (direct) {
      side.connect(room.input)
      if (kind !== 'water') {
        const pad = ac.createBufferSource(),
          padGain = ac.createGain()
        const pile = kind === 'runner' || kind === 'carpet'
        const material = kind === 'metal' ? 'metal' : pile ? 'pile' : 'solid'
        pad.buffer = room.sole[material][+(e.side < 0)]
        pad.playbackRate.value = kind === 'metal' ? 1 + 0.006 * (rand() - 0.5) : 0.968 + 0.116 * rand()
        padGain.gain.value = level * (kind === 'metal' ? 1.035 : pile ? 0.92 : 0.55)
        pad.connect(padGain)
        padGain.connect(side)
        pad.start(time + 0.013 + 0.012 * rand())
        pad.onended = () => {
          pad.disconnect()
          padGain.disconnect()
        }
      }
    }
    source.start(time + seconds, index * 0.75 + 0.008, kind === 'water' ? 0.665 : 0.504)
    source.onended = () => {
      source.disconnect()
      resonance?.disconnect()
      filter.disconnect()
      amp.disconnect()
      side.disconnect()
    }
  }
  arrive(0, e.side * (0.113 + 0.06 * rand()), 1, cutoff, true)
  for (const path of field.returns) arrive(path.seconds, path.pan, path.level, path.cutoff)
}
