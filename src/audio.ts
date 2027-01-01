import { floorSound, type MallFoley } from './galleria/sound'
import airshaft from '../assets/plant.mp3?inline'
import carpeted from '../assets/clock.mp3?inline'
import shore from '../assets/sea.mp3?inline'
import trolley from '../assets/casters.mp3?inline'
import noises from '../assets/calls.mp3?inline'
import times from './calls.json'
import { surroundings, fade } from './transfer'
import { measureRooms, type Ear, type Footing } from './acoustics'
import { soundPaths } from './soundPath'
import { contactSound, roomTone } from './roomTone'
import { beadSites, impact } from './beads'
import { buildingSound } from './buildingSound'
import { contactNoise } from './contactNoise'
import { freshAsset } from './retry'
import type { Plan } from './plan'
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
function bytes(url: string, priority: RequestPriority = 'auto') {
  if (!url.startsWith('data:'))
    return fetch(url, { priority }).then((r) => {
      if (!r.ok) throw Error('Sound unavailable')
      return r.arrayBuffer()
    })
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
export type Cue = keyof typeof times | 'step' | 'splash'
export type Effect = (
  clip: Cue,
  x: number,
  z: number,
  gain?: number,
  rate?: number,
  offset?: number,
  length?: number,
  source?: 'tv' | 'lcd' | 'ear' | 'bell'
) => void
type Emitter = {
  y: number
  deck: number
  x: number
  z: number
  power: number
  pan: StereoPannerNode
  gain: GainNode
  filter: BiquadFilterNode
  src: AudioBufferSourceNode
  speaker?: BiquadFilterNode
  unit?: 'tv' | 'lcd' | 'ear' | 'bell' | 'guest'
}
export function soundStage(plan: Plan) {
  // A link preload and a later fetch can transfer the same MP3 twice
  // in WebKit. Hand off the pending request itself. Inline builds do no
  // extra work, and the audio graph is still created on a user gesture.
  const queued = new Map<string, Promise<ArrayBuffer | null>>()
  for (const url of [ambience, steps, drips, servo]) {
    if (!url.startsWith('data:'))
      queued.set(
        url,
        bytes(url, 'low').catch(() => null)
      )
  }
  let mall: ReturnType<typeof floorSound> | undefined
  const rooms = measureRooms(plan)
  const leaks = beadSites(plan)
  let hits = 0
  // The sound heard in the passage has already crossed the locked door.
  const room509 = plan.sets.find((s) => s.kind === 'guestDoor' && s.tag === '509')?.p
  let paths: ReturnType<typeof soundPaths>,
    reflections: ReturnType<typeof roomTone>,
    building: ReturnType<typeof buildingSound>,
    lastContact: Footing | undefined,
    past = -1,
    occupied = 0,
    nextCall = 18.73,
    rang = 0,
    quiet = false
  let room: ReturnType<typeof rooms.sample> | undefined

  let ctx: AudioContext | null = null,
    boot: Promise<void> | undefined
  let indoor: GainNode,
    outdoor: GainNode,
    bus: GainNode,
    wetSend: GainNode,
    record: MediaStreamAudioDestinationNode | undefined
  let stepsBank: AudioBuffer | undefined,
    castor: AudioBuffer | undefined,
    drops: AudioBuffer | undefined,
    enabled = true,
    volume = 0.83,
    wet = 1,
    returnFlow = 1,
    water = 0,
    moving = false
  let heardDry = -1,
    heardWet = -1,
    ready = false,
    unavailable = 0,
    loaded = 0
  let listener: Ear = { x: 0, z: 0, yaw: 0 },
    industrial = 0,
    hotel = 0,
    ocean = 0,
    ride = 0
  let fan: GainNode, hall: GainNode, sea: GainNode, calls: AudioBuffer | undefined
  const emitters = new Set<Emitter>()
  let offHook = false,
    closed = false
  let lastSpatial = -5,
    lastZone = -5,
    vapour: Emitter | undefined
  function locate(e: Emitter, immediate = false) {
    const route = paths.trace(listener, e)
    const { d, ahead, open, direct } = route
    const length = d + 0.63 * (route.path - d) * (direct || open > 0 ? 1 : 0)
    const transmission = direct ? 1 : 0.19 + 0.685 * open
    const distance = 1 + 0.103 * length + 0.0085 * length * length
    const power = (e.power * transmission * (1 - fade(18, 29, length))) / distance
    const top = direct ? 9870 : 788 + 3380 * open * open
    const cutoff =
      (top * (e.unit === 'guest' ? 0.17 : 1) * (ahead < 0 ? 1 + 0.473 * ahead : 1)) / (1 + 0.061 * d)
    const set = (p: AudioParam, n: number) => {
      if (immediate) p.value = n
      else reach(p, n, 0.067)
    }
    set(e.pan.pan, e.unit === 'ear' ? -0.28 : clamp(route.pan * 0.917, -0.959, 0.959))
    set(e.gain.gain, e.unit === 'ear' ? e.power : power)
    set(
      e.filter.frequency,
      e.unit === 'ear' ? 2810 : Math.min(cutoff, e.unit === 'tv' ? 5160 : e.unit === 'lcd' ? 3910 : 12000)
    )
  }
  function emit(
    clip: Cue | 'scuff',
    x: number,
    z: number,
    gain = 0.5,
    rate = 1,
    offset = 0,
    length = 0,
    source: boolean | 'tv' | 'lcd' | 'ear' | 'bell' | 'guest' = false
  ) {
    const loop = source === true,
      unit = typeof source === 'string' ? source : undefined
    const isStep = clip === 'step' || clip === 'splash'
    if (!ctx || (!moving && !loop)) return
    const wheel = clip === 'scuff'
    const bank = wheel ? castor : isStep ? stepsBank : calls
    if (!bank) return
    const src = ctx.createBufferSource(),
      level = ctx.createGain(),
      pan = ctx.createStereoPanner(),
      filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.Q.value = 0.28
    // The sound on the reel comes through a small mono speaker before
    // it reaches the listener, at the position of the playback device.
    const speaker = unit && unit !== 'bell' && unit !== 'guest' ? ctx.createBiquadFilter() : undefined
    if (speaker) {
      speaker.type = 'highpass'
      speaker.frequency.value = unit === 'ear' ? 472 : unit === 'lcd' ? 421 : 254
      speaker.Q.value = unit === 'lcd' ? 1.67 : 1.173
      speaker.connect(filter)
    }
    const entry = speaker || filter
    const e = {
      x,
      z,
      y: loop || unit === 'guest' ? 0 : (listener.y || 0) - (wheel ? 1.523 : 0),
      deck: loop || unit === 'guest' ? 0 : listener.deck || 0,
      src,
      pan,
      gain: level,
      filter,
      power: gain,
      speaker,
      unit,
    }
    src.buffer = bank
    src.playbackRate.value = rate
    src.connect(entry)
    filter.connect(level)
    level.connect(pan)
    pan.connect(bus)
    if (unit !== 'ear') pan.connect(wetSend)
    const [start, duration] = isStep
      ? [(clip === 'step' ? Math.floor(rand() * 6) : 6 + Math.floor(rand() * 10)) * 0.75 + 0.01, 0.67]
      : wheel
        ? [0, bank.duration]
        : times[clip]
    const at = start + offset,
      count = length || Math.max(0.01, duration - offset)
    locate(e, true)
    emitters.add(e)
    if (loop) {
      src.loop = true
      src.loopStart = at
      src.loopEnd = at + count
      src.start(0, at)
    } else {
      src.start(ctx.currentTime, at, count)
      if (length) {
        const fade = ctx.createGain()
        src.disconnect()
        src.connect(fade)
        fade.connect(entry)
        const t = ctx.currentTime
        fade.gain.setValueAtTime(0.0, t)
        fade.gain.linearRampToValueAtTime(1, t + 0.012)
        fade.gain.setValueAtTime(1, t + Math.max(0.02, count / rate - 0.047))
        fade.gain.linearRampToValueAtTime(0, t + count / rate)
      }
    }
    src.onended = () => {
      src.disconnect()
      level.disconnect()
      pan.disconnect()
      speaker?.disconnect()
      filter.disconnect()
      emitters.delete(e)
    }
    return e
  }
  function scuff(x: number, z: number) {
    if (ctx?.state !== 'running' || !moving || !enabled || closed || offHook) return
    // The investigation may keep incidental sounds down while a phone
    // call is pending, even when the chair is still free to move.
    emit('scuff', x, z, quiet ? 0.416 : 0.699)
  }
  function incidental(dt: number) {
    if (!room509 || !moving || !enabled || quiet || closed || offHook || !calls || listener.deck) return
    const [x, , z] = room509
    if (listener.z < 26.3 || Math.hypot(listener.x - x, listener.z - z) > 14.7) return
    occupied += dt
    if (occupied < nextCall) return
    if (Array.from(emitters).some((e) => e.unit)) return
    // A single, curtailed ring inside a guest room. Never use the lobby
    // phone, never advance the case, never overlap an interview or a reel.
    const rate = 0.826 + 0.086 * rand()
    emit('phone', x, z + 0.19, 0.263, rate, 0.042, rang % 2 ? 0.774 : 1.613, 'guest')
    nextCall = occupied + 91 + rand() * 74
    rang++
  }
  function at(
    pos: Ear & { water?: number },
    steam: number,
    lift: number,
    now: number,
    power: number,
    pump = 1
  ) {
    listener = pos
    if (!ctx || !building) return
    const t = ctx.currentTime
    const dt = past < 0 ? 0 : clamp(now - past, 0, 0.1)
    past = now
    incidental(dt)
    // Catch each physical impact once, even with an uneven render cadence.
    if (!pos.deck && dt && !quiet)
      for (const site of leaks) {
        const { age } = impact(site, now)
        if (age + 1e-8 >= dt || Math.hypot(pos.x - site.x, pos.z - site.z) > 10.5) continue
        const leak = paths.trace(pos, site)
        if (leak.open < 0.38) continue
        drip(leak.pan, leak.path + 0.51, hits++ % 4, leak.direct ? 0.73 : 0.31)
      }
    if (t - lastSpatial > 0.042) {
      lastSpatial = t
      for (const e of emitters) {
        if (e === vapour) {
          const level = steam > 0.001 && Math.hypot(pos.x - e.x, pos.z - e.z) < 30 ? steam * 0.34 : 0
          if (level === 0 && e.power === 0) continue
          e.power = level
        }
        locate(e)
      }
      const flow = building.at(pos, now, pump, power, lift, quiet || offHook)
      if (Math.abs(flow - returnFlow) > 0.002) {
        returnFlow = flow
        if (wet > 0) mixPool()
      }
    }
    if (t - lastZone < 0.086) return
    lastZone = t
    room = rooms.sample(pos, pos.water ?? water)
    reflections.tune(room, lift)
    const { factory, hotel: lodge, salt } = surroundings(pos.x, (pos.y || 0) + 1.587, pos.z)
    if (
      Math.abs(factory - industrial) +
        Math.abs(lodge - hotel) +
        Math.abs(ocean - salt) +
        Math.abs(ride - lift) >
      0.002
    ) {
      industrial = factory
      hotel = lodge
      ocean = salt
      ride = lift
      update()
    }
  }
  function silenceDeck(only?: 'ear' | 'bell' | 'guest') {
    if (!ctx) return
    const t = ctx.currentTime
    for (const e of emitters)
      if (e.unit && (!only || e.unit === only)) {
        e.power = 0
        e.gain.gain.setTargetAtTime(0, t, 0.015)
        e.src.stop(t + 0.085)
      }
  }
  function stopCues() {
    for (const e of emitters) if (e !== vapour) e.src.stop()
  }
  let whir: AudioBufferSourceNode | undefined,
    drive: GainNode,
    shuttle: AudioBuffer | undefined,
    motorSpeed = 0
  const reach = (p: AudioParam, v: number, t = 0.11) => p.setTargetAtTime(v, ctx!.currentTime, t)
  function mixPool() {
    // Residual drips, footfalls and the remote saltwater basin do not
    // stop with the circulation pump. Only lose the constant wash.
    const wash = 1 - 0.328 * wet * (1 - ocean) * (1 - ride) * (1 - returnFlow)
    reach(
      outdoor.gain,
      ((0.704 + 0.166 * water) * Math.sqrt(wet) + 0.014) * (1 - 0.742 * ocean) * (1 - 0.77 * ride) * wash
    )
  }
  function update() {
    if (!ctx || !bus) return
    reach(bus.gain, enabled && moving && !closed ? volume : 0, 0.048)
    const other = Math.max(industrial, hotel, ocean)
    reach(indoor.gain, (0.312 * Math.sqrt(Math.max(0, 1 - wet)) + 0.014) * (1 - 0.92 * other))
    mixPool()
    if (fan) {
      reach(fan.gain, 0.415 * industrial + 0.636 * ride, 0.241)
      reach(hall.gain, (offHook ? 0.045 : 0.298) * hotel, 0.18)
      reach(sea.gain, 0.584 * ocean * (1 - 0.896 * ride), 0.25)
    }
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
    // Playback may be available on a device that disallows capture.
    try {
      record = ac.createMediaStreamDestination()
      limiter.connect(record)
    } catch {
      record = undefined
    }
    indoor = ac.createGain()
    outdoor = ac.createGain()
    indoor.gain.value = outdoor.gain.value = 0
    indoor.connect(bus)
    outdoor.connect(bus)
    paths = soundPaths(plan)
    reflections = roomTone(ac, bus)
    wetSend = reflections.input
    mall = floorSound(ac, bus, wetSend)
    building = buildingSound(ac, bus, wetSend, plan, paths)
    // Keep synthesis out of the frame that starts the in-camera encounter.
    castor = contactNoise(ac, 'castor')
    fan = ac.createGain()
    hall = ac.createGain()
    sea = ac.createGain()
    for (const g of [fan, hall, sea]) {
      g.gain.value = 0
      g.connect(bus)
    }
    update()
    // Keep the same mix bus and recording track throughout startup. A slow
    // sea loop must not silence the pool, the footfalls or a recording.
    const loop = (dest: GainNode) => (clip: AudioBuffer) => {
      const src = ac.createBufferSource()
      const fade = ac.createGain()
      const t = ac.currentTime
      fade.gain.setValueAtTime(0, t)
      fade.gain.linearRampToValueAtTime(1, t + 0.106)
      src.buffer = clip
      src.loop = true
      src.connect(fade)
      fade.connect(dest)
      src.start()
    }
    const connect = async (url: string, install: (clip: AudioBuffer) => void) => {
      const decode = async (path: string) => {
        const pending = queued.get(path)
        queued.delete(path)
        const data = await (pending || bytes(path))
        if (!data) throw Error('Sound unavailable')
        return ac.decodeAudioData(data)
      }
      let clip: AudioBuffer
      try {
        clip = await decode(url)
      } catch (error) {
        if (url.startsWith('data:')) throw error
        clip = await decode(await freshAsset(url, 1, 211))
      }
      install(clip)
      loaded++
    }
    const results = await Promise.allSettled([
      connect(ambience, loop(outdoor)),
      connect(ballast, loop(indoor)),
      connect(steps, (b) => {
        stepsBank = b
      }),
      connect(drips, (b) => {
        drops = b
      }),
      connect(servo, (b) => {
        const motor = motorBed(ac, b)
        shuttle = b
        whir = ac.createBufferSource()
        whir.buffer = motor
        whir.loop = true
        drive = ac.createGain()
        drive.gain.value = 0
        whir.connect(drive)
        drive.connect(bus)
        whir.start()
      }),
      connect(airshaft, loop(fan)),
      connect(carpeted, loop(hall)),
      connect(shore, loop(sea)),
      connect(trolley, (b) => mall?.install(b)),
      connect(noises, (b) => {
        calls = b
        vapour = emit('steam', 40.29, 17.73, 0, 0.78, 0.3, 4.68, true)
      }),
    ])
    unavailable = results.filter((r) => r.status === 'rejected').length
    if (!loaded) throw Error('Audio sources unavailable')
    ready = true
    update()
  }
  async function activate() {
    moving = true
    if (!ctx) {
      try {
        ctx = new AudioContext({ latencyHint: 'interactive', sampleRate: 48000 })
      } catch {
        moving = false
        unavailable = 9
        return
      }
      unavailable = 0
      boot = load(ctx)
    }
    if (ctx.state !== 'running') {
      try {
        await ctx.resume()
      } catch {
        moving = false
        update()
        await boot?.catch(() => {})
        return
      }
    }
    await boot
    update()
  }
  function motor(speed: number) {
    if (!ctx || !whir || !shuttle || !drive) return
    const rpm = clamp(Math.abs(speed) / 2.25, 0, 1)
    const command = rpm < 0.026 ? 0 : Math.sign(speed) * rpm
    if (command === motorSpeed || (command && Math.abs(command - motorSpeed) < 0.018)) return
    // The latching finger switch, spindle and end of travel are mechanically
    // distinct. A change of direction loads the gears but is not a new press.
    const released = !!motorSpeed && !command
    if (((!motorSpeed && command) || released) && moving && enabled) {
      const rocker = ctx.createBufferSource(),
        gain = ctx.createGain()
      rocker.buffer = shuttle
      rocker.playbackRate.value = released ? 0.92 : command > 0 ? 1.01 : 0.91
      const now = ctx.currentTime
      const peak = released ? 0.164 : 0.353
      gain.gain.setValueAtTime(0.0, now)
      gain.gain.linearRampToValueAtTime(peak, now + 0.002)
      gain.gain.setValueAtTime(peak, now + (released ? 0.021 : 0.046))
      gain.gain.linearRampToValueAtTime(0, now + (released ? 0.062 : 0.069))
      rocker.connect(gain)
      gain.connect(bus)
      rocker.start(now, released ? 0.431 : 0, 0.082)
      rocker.onended = () => {
        rocker.disconnect()
        gain.disconnect()
      }
    }
    const reversal = motorSpeed * command < 0
    motorSpeed = command
    reach(drive.gain, command ? (reversal ? 0.029 : 0.072) * Math.pow(rpm, 0.63) : 0, command ? 0.024 : 0.032)
    const load = 0.718 + 0.282 * rpm
    reach(whir.playbackRate, command ? (command > 0 ? 1.06 : 0.927) * load : 0.49, command ? 0.036 : 0.058)
  }
  function step(e: FootContact) {
    if (!ctx || !stepsBank || !moving || !enabled || ctx.state !== 'running') return
    const splash = e.water > 0
    let idx = splash ? 6 + Math.floor(rand() * 10) : Math.floor(rand() * 6)
    if (splash && idx === heardWet) idx = 6 + ((idx - 5) % 10)
    if (!splash && idx === heardDry) idx = (idx + 1) % 6
    if (splash) heardWet = idx
    else heardDry = idx
    const hit = rooms.sample({ x: e.x, z: e.z, y: e.floor, deck: e.deck, yaw: e.heading }, e.water)
    lastContact = hit.foot
    contactSound(ctx, bus, reflections, stepsBank, idx, hit.foot, hit, e, rand)
  }
  function drip(stereo: number, distance: number, variant: number, strength = 1) {
    if (!ctx || !drops || !enabled || !moving || ctx.state !== 'running') return
    const cap = ctx.createBufferSource()
    cap.buffer = drops
    cap.playbackRate.value = (0.69 + 0.25 * rand()) * (variant === 2 ? 0.84 : 1)
    const band = ctx.createBiquadFilter()
    band.type = 'lowpass'
    band.frequency.value = 5800 / (1 + distance * 0.081)
    const gain = ctx.createGain()
    gain.gain.value = (0.211 * strength) / (1 + 0.246 * distance)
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
    scuff,
    drip,
    motor,
    mall: (f: MallFoley) => mall?.(listener, f),
    at,
    emit,
    stopCues,
    silenceDeck,
    monitor: (receiver: boolean, stop: boolean, hold = false) => {
      if (hold && !quiet) silenceDeck('guest')
      quiet = hold
      if (receiver === offHook && closed === stop) return
      offHook = receiver
      closed = stop
      update()
    },
    set: (state: boolean, gain: number) => {
      enabled = state
      volume = gain
      update()
    },
    sample: () => ({ bank: calls, level: enabled ? volume : 0 }),
    recordingTrack: () => record?.stream?.getAudioTracks()[0],
    status: () => ({
      state: ctx?.state,
      ready,
      loaded,
      unavailable,
      wet,
      water,
      enabled,
      volume,
      motorSpeed,
      offHook,
      closed,
      acoustics: { room, lastContact, rang, hits, quiet, plant: building?.status() },
      signals: Array.from(emitters)
        .map((e) => e.unit)
        .filter((s) => s && s !== 'guest'),
    }),
  }
}
