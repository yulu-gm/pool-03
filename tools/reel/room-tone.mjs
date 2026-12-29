// Run the game's Web Audio graph in lockstep with the 3D trace.
// Use an offline clock so render time cannot stretch a step or a decay.
export function prepare(frames) {
  window.cursor = 0
  window.AudioContext = class extends OfflineAudioContext {
    constructor() {
      super(2, frames, 48000)
      window.tape = this
    }
    get currentTime() {
      return window.cursor
    }
    get state() {
      return 'running'
    }
    createMediaStreamDestination() {
      return this.createGain()
    }
  }
}
export async function bounce(data) {
  const { trace, events, cues } = data
  shotFrame([15, 1.5, 28, -1.57, 0, 0, 66, 0, 0], 2, 1 / 30)
  const stage = window.audioStage
  await stage.activate()
  const calls = [
    ...trace.map((q) => ({ ...q, type: 'mix' })),
    ...events.map((q) => ({ ...q, type: 'step' })),
    ...cues.map((q) => ({ ...q, type: 'emit' })),
  ].sort((a, b) => a.t - b.t)
  for (const c of calls) {
    window.cursor = c.t
    if (c.type === 'step') stage.step(c)
    if (c.type === 'emit')
      c.args[0] === 'mute'
        ? stage.silenceDeck(c.args[1])
        : c.args[0] === 'castor'
          ? stage.scuff(...c.args.slice(1))
          : stage.emit(...c.args)
    if (c.type === 'mix') {
      stage.monitor(!!c.receiver, false, c.quiet || false)
      stage.at(c, c.steam, c.ride, c.t, c.power || 0, c.speed ?? 1)
      stage.mix(c.wet, c.water)
      stage.motor(c.motor || 0)
    }
  }
  const ready = stage.status()
  const buf = await window.tape.startRendering()
  const l = buf.getChannelData(0),
    r = buf.getChannelData(1)
  let peak = 0,
    sum = 0,
    stereo = 0
  const data32 = new Float32Array(l.length * 2)
  for (let i = 0; i < l.length; i++) {
    const gain = Math.min(1, (l.length - 1 - i) / 48000 / 0.32, i / 48000 / 0.09)
    data32[2 * i] = l[i] * gain
    data32[2 * i + 1] = r[i] * gain
    peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]))
    stereo += (l[i] - r[i]) ** 2
    sum += 0.5 * (l[i] * l[i] + r[i] * r[i])
  }
  window.samples = new Uint8Array(data32.buffer)
  return {
    length: buf.length,
    rate: buf.sampleRate,
    peak,
    rms: Math.sqrt(sum / l.length),
    stereo: Math.sqrt(stereo / l.length),
    loaded: ready.loaded,
    unavailable: ready.unavailable,
  }
}

export function readPCM(start) {
  let text = ''
  for (let i = start; i < Math.min(start + 1024 * 1024, window.samples.length); i += 32768)
    text += String.fromCharCode(...window.samples.subarray(i, i + 32768))
  return btoa(text)
}
