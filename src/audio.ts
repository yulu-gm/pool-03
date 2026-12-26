import ambience from '../assets/pool.mp3?inline'
import ballast from '../assets/office.mp3?inline'
import drips from '../assets/droplets.mp3?inline'
import steps from '../assets/steps.mp3?inline'
import servo from '../assets/servo.mp3?inline'
import type { FootContact } from './simulation'
import { clamp } from './simulation'

function unit() {
  let state = 2022591
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
}
const rand = unit()
function impulse(ctx: BaseAudioContext) {
  const duration = 3.45,
    rate = ctx.sampleRate,
    n = Math.round(duration * rate)
  const buffer = ctx.createBuffer(2, n, rate)
  for (let side = 0; side < 2; side++) {
    const samples = buffer.getChannelData(side)
    let slow = 0
    for (let i = Math.round(rate * 0.012); i < n; i++) {
      const t = i / rate,
        a = 2 * rand() - 1
      slow += 0.206 * (a - slow)
      samples[i] = (slow + a * 0.285) * Math.exp(-t * 2.27) * Math.min(1, (t - 0.012) * 16)
    }
    for (const time of [0.013, 0.023, 0.052, 0.071, 0.095, 0.16, 0.207, 0.319]) {
      samples[Math.round((time + 0.0037 * rand()) * rate)] =
        2.3 * (rand() > 0.5 ? -1 : 1) * Math.exp(-time * 6)
    }
  }
  return buffer
}
function bytes(url: string) {
  if (!url.startsWith('data:')) return fetch(url).then(r => r.arrayBuffer())
  const s = atob(url.slice(url.indexOf(',') + 1))
  const raw = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) raw[i] = s.charCodeAt(i)
  return Promise.resolve(raw.buffer)
}
// Crossfade a stable part of the measured motor whir to remove the loop seam.
// The lever contact stays separate, since its duration is independent of speed.
function motorBed(ac: BaseAudioContext, sample: AudioBuffer) {
  const rate = sample.sampleRate
  const from = Math.round(rate * 0.13),
    length = Math.round(rate * 0.282),
    cross = Math.round(0.026 * rate)
  const output = ac.createBuffer(1, length, rate)
  const values = output.getChannelData(0),
    src = sample.getChannelData(0)
  for (let i = 0; i < length; i++) {
    const k = clamp(i / cross, 0, 1)
    values[i] = src[from + i] * k + src[from + length + Math.min(cross, i)] * (1 - k)
  }
  return output
}
export function soundStage() {
  let ctx: AudioContext | null = null,
    boot: Promise<void> | undefined
  let indoor: GainNode,
    outdoor: GainNode,
    bus: GainNode,
    echo: ConvolverNode,
    wetSend: GainNode,
    record: MediaStreamAudioDestinationNode
  let stepsBank: AudioBuffer | undefined,
    drops: AudioBuffer | undefined,
    enabled = true,
    volume = 0.83,
    wet = 1,
    water = 0,
    moving = false
  let heardDry = -1,
    heardWet = -1
  let whir: AudioBufferSourceNode | undefined,
    drive: GainNode,
    shuttle: AudioBuffer | undefined,
    motorSpeed = 0
  const reach = (p: AudioParam, v: number, t = 0.11) => p.setTargetAtTime(v, ctx!.currentTime, t)
  function update() {
    if (!ctx || !bus) return
    reach(bus.gain, enabled && moving ? volume : 0, 0.048)
    reach(indoor.gain, 0.35 * Math.sqrt(Math.max(0, 1 - wet)) + 0.014)
    reach(outdoor.gain, (0.704 + 0.166 * water) * Math.sqrt(wet) + 0.014)
    reach(wetSend.gain, 0.042 + 0.69 * wet, 0.23)
  }
  async function load(ac: AudioContext) {
    bus = ac.createGain()
    bus.gain.value = 0
    const limiter = ac.createDynamicsCompressor()
    limiter.threshold.value = -9
    limiter.ratio.value = 5
    limiter.knee.value = 9
    limiter.attack.value = 0.006
    limiter.release.value = 0.21
    bus.connect(limiter)
    limiter.connect(ac.destination)
    record = ac.createMediaStreamDestination()
    limiter.connect(record)
    indoor = ac.createGain()
    outdoor = ac.createGain()
    indoor.gain.value = outdoor.gain.value = 0
    indoor.connect(bus)
    outdoor.connect(bus)
    wetSend = ac.createGain()
    echo = ac.createConvolver()
    echo.buffer = impulse(ac)
    wetSend.connect(echo)
    echo.connect(bus)
    const decoded = await Promise.all(
      [ambience, ballast, steps, drips, servo].map(async url => ac.decodeAudioData(await bytes(url)))
    )
    stepsBank = decoded[2]
    drops = decoded[3]
    shuttle = decoded[4]
    whir = ac.createBufferSource()
    whir.buffer = motorBed(ac, shuttle)
    whir.loop = true
    drive = ac.createGain()
    drive.gain.value = 0
    whir.connect(drive)
    drive.connect(bus)
    whir.start()
    for (const [i, dest] of [outdoor, indoor].entries()) {
      const loop = ac.createBufferSource()
      loop.buffer = decoded[i]
      loop.loop = true
      loop.connect(dest)
      loop.start()
    }
    update()
  }
  async function activate() {
    moving = true
    if (!ctx) {
      ctx = new AudioContext({ latencyHint: 'interactive', sampleRate: 48000 })
      boot = load(ctx)
    }
    if (ctx.state !== 'running') await ctx.resume()
    await boot
    update()
  }
  function motor(speed: number) {
    if (!ctx || !whir || !shuttle || !drive) return
    const rpm = clamp(Math.abs(speed) / 2.25, 0, 1)
    const command = rpm < 0.026 ? 0 : Math.sign(speed) * rpm
    if (command === motorSpeed || (command && Math.abs(command - motorSpeed) < 0.018)) return
    if (!motorSpeed && command && moving && enabled) {
      const rocker = ctx.createBufferSource(),
        gain = ctx.createGain()
      rocker.buffer = shuttle
      rocker.playbackRate.value = command > 0 ? 1.01 : 0.91
      gain.gain.value = 0.353
      rocker.connect(gain)
      gain.connect(bus)
      rocker.start(ctx.currentTime, 0, 0.068)
      rocker.onended = () => {
        rocker.disconnect()
        gain.disconnect()
      }
    }
    motorSpeed = command
    reach(drive.gain, command ? 0.068 * Math.pow(rpm, 0.63) : 0, command ? 0.024 : 0.032)
    reach(whir.playbackRate, (command > 0 ? 1.06 : 0.927) * (0.716 + 0.284 * rpm), 0.036)
  }
  function step(e: FootContact) {
    if (!ctx || !stepsBank || !moving || !enabled || ctx.state !== 'running') return
    const splash = e.water > 0
    let idx = splash ? 6 + Math.floor(rand() * 10) : Math.floor(rand() * 6)
    if (splash && idx === heardWet) idx = 6 + ((idx - 5) % 10)
    if (!splash && idx === heardDry) idx = (idx + 1) % 6
    if (splash) heardWet = idx
    else heardDry = idx
    const foot = ctx.createBufferSource()
    foot.buffer = stepsBank
    foot.playbackRate.value =
      (splash ? 0.94 : e.office ? 0.742 : 0.87) * (0.946 + 0.12 * rand()) * (1 + 0.034 * (e.pace - 1.6))
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value =
      (splash ? 5960 + 1420 * e.water : e.office ? 1250 : 5160) * (1 + e.side * 0.045)
    filter.Q.value = 0.35
    const level = ctx.createGain()
    level.gain.value =
      (splash ? 0.483 + 0.106 * e.water : e.office ? 0.426 : 0.51) *
      (0.946 + 0.13 * rand()) *
      (0.63 + 0.37 * e.impulse)
    const pan = ctx.createStereoPanner()
    pan.pan.value = e.side * (0.113 + 0.06 * rand())
    foot.connect(filter)
    filter.connect(level)
    level.connect(pan)
    pan.connect(bus)
    pan.connect(wetSend)
    foot.start(ctx.currentTime, idx * 0.75 + 0.008, splash ? 0.665 : 0.504)
    foot.onended = () => {
      foot.disconnect()
      filter.disconnect()
      pan.disconnect()
      level.disconnect()
    }
  }
  function drip(stereo: number, distance: number, variant: number) {
    if (!ctx || !drops || !enabled || !moving || ctx.state !== 'running') return
    const cap = ctx.createBufferSource()
    cap.buffer = drops
    cap.playbackRate.value = (0.69 + 0.25 * rand()) * (variant === 2 ? 0.84 : 1)
    const band = ctx.createBiquadFilter()
    band.type = 'lowpass'
    band.frequency.value = 5800 / (1 + distance * 0.081)
    const gain = ctx.createGain()
    gain.gain.value = 0.211 / (1 + 0.246 * distance)
    const pan = ctx.createStereoPanner()
    pan.pan.value = clamp(stereo, -0.83, 0.83)
    cap.connect(band)
    band.connect(gain)
    gain.connect(pan)
    pan.connect(bus)
    pan.connect(wetSend)
    cap.start(ctx.currentTime, variant * 0.25 + 0.02, 0.199)
    cap.onended = () => {
      cap.disconnect()
      band.disconnect()
      gain.disconnect()
      pan.disconnect()
    }
  }
  function mix(place: number, level: number) {
    if (Math.abs(wet - place) + Math.abs(water - level) < 0.003) return
    wet = clamp(place, 0, 1)
    water = level
    update()
  }
  function pause() {
    motor(0)
    moving = false
    update()
    window.setTimeout(() => {
      if (!moving && ctx?.state === 'running') void ctx.suspend()
    }, 330)
  }
  return {
    activate,
    pause,
    mix,
    step,
    drip,
    motor,
    set: (state: boolean, gain: number) => {
      enabled = state
      volume = gain
      update()
    },
    recordingTrack: () => record?.stream.getAudioTracks()[0],
    status: () => ({ state: ctx?.state, ready: !!stepsBank, wet, water, enabled, volume, motorSpeed }),
  }
}
