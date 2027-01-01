// Render the real Web Audio graph at a deterministic pace. Keep the
// return bus separate so that reflections do not skew the panning tests.
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { build } from 'esbuild'
import assert from 'node:assert/strict'

const bundle = await build({
  entryPoints: ['src/galleria/sound.ts'],
  bundle: true,
  write: false,
  platform: 'browser',
  globalName: 'foley',
})
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] })
try {
  const page = await b.newPage()
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  const take = await page.evaluate(async (sample) => {
    let clock = 0
    const sampleRate = 24000
    class Desk extends OfflineAudioContext {
      get currentTime() {
        return clock
      }
      createBufferSource() {
        const n = super.createBufferSource()
        const start = n.start.bind(n)
        n.start = (when = 0, ...args) => start(Math.max(when, clock), ...args)
        return n
      }
    }
    const ac = new Desk(2, 60 * sampleRate, sampleRate)
    const direct = ac.createGain(),
      reverb = ac.createGain()
    direct.connect(ac.destination)
    const tick = foley.floorSound(ac, direct, reverb)
    const foleyTape = Uint8Array.from(atob(sample), (c) => c.charCodeAt(0))
    tick.install(await ac.decodeAudioData(foleyTape.buffer))
    const signals = {
      x: 0,
      z: -4.42,
      velocity: 0,
      angle: 0,
      turn: 0,
      brake: 0,
      film: -1,
      record: -1,
      awake: true,
      height: 0,
      distance: 0,
      door: 0,
      transfer: 0,
    }
    const ear = { x: 106, z: -13.42, y: 0, deck: 0, yaw: 0 }
    // A pass from left to right, stop, then a pass behind a concrete
    // slab. Follow it with the record, projector and west freight lift.
    for (let j = 0; j < 51 * 30; j++) {
      const t = (clock = j / 30)
      if (t < 9) {
        signals.x = t < 3 ? -4 : 4
        if (t >= 6) {
          ear.deck = 1
          ear.y = 5.2
          ear.x = 119
          ear.z = -19.55
          signals.x = 17
          signals.z = -10.55
        }
        signals.velocity = 2.126
        signals.distance += signals.velocity / 30
      } else {
        signals.velocity = 0
        signals.brake = t < 9.25 ? 0.2 : 0
        if (t < 21) {
          ear.x = 114.8
          ear.z = -28
          ear.y = ear.deck = 0
          signals.record = t - 9
        } else if (t < 46) {
          ear.x = 133.04
          ear.y = 5.2
          ear.deck = 1
          ear.z = -9
          signals.record = -1
          signals.film = t - 21
        } else {
          ear.x = 86
          ear.z = -10.51
          signals.film = -1
          signals.transfer = t < 47 ? 2 : t < 49 ? 5 : 6
          signals.height = t < 47 ? 0 : Math.min(5.2, (t - 47) * 2.6)
        }
      }
      if (t >= 50) signals.awake = false
      tick(ear, signals)
    }
    // Park under the blown ballast at the fifth bay with the
    // exhibition off. Turn in place, then leave the underground branch.
    for (let i = 0; i < 9 * 30; i++) {
      clock = 51 + i / 30
      Object.assign(ear, {
        deck: 0,
        y: clock < 57 ? -4.4 : 0,
        x: clock < 57 ? 106 - 9.378 : 76,
        z: clock < 57 ? 20 : -5,
        yaw: clock < 54 ? 0 : Math.PI,
      })
      tick(ear, signals)
    }
    const mix = await ac.startRendering()
    let peak = 0
    function energy(from, to, ch) {
      const wave = mix.getChannelData(ch)
      let sum = 0
      for (let i = Math.floor(from * sampleRate); i < Math.floor(to * sampleRate); i++) {
        peak = Math.max(peak, Math.abs(wave[i]))
        sum += wave[i] ** 2
      }
      return 10 * Math.log10(1e-16 + sum / ((to - from) * sampleRate))
    }
    function rms(a, b) {
      return [energy(a, b, 0), energy(a, b, 1)].map((v) => +v.toFixed(2))
    }
    const left = rms(0.36, 2.94),
      right = rms(3.36, 5.94),
      below = rms(6.36, 8.94)
    const bells = [10.743, 13.624, 16.914, 27.753, 33.18, 39.83].map((t) => [
      rms(t - 0.36, t - 0.04),
      rms(t + 0.035, t + 0.34),
    ])
    const elevator = rms(46.13, 49.55),
      mute = rms(50.74, 50.97)
    const complete = rms(0, 51)
    return {
      left,
      right,
      below,
      bells,
      elevator,
      mute,
      complete,
      peak,
      marketL: rms(51.39, 53.71),
      marketR: rms(54.39, 56.74),
      exit: rms(58, 59.92),
    }
  }, readFileSync('assets/casters.mp3').toString('base64'))
  console.log(JSON.stringify(take))
  assert.ok(take.left[0] - take.left[1] > 5 && take.right[1] - take.right[0] > 5)
  assert.ok(Math.max(...take.below) < Math.max(...take.right) - 6)
  for (const [before, ring] of take.bells) assert.ok(Math.max(...ring) > Math.max(...before) + 3)
  assert.ok(Math.max(...take.elevator) > -57)
  assert.ok(Math.max(...take.mute) < -80)
  assert.ok(take.peak < 0.995)
  assert.ok(take.marketL[0] - take.marketL[1] > 4 && take.marketR[1] - take.marketR[0] > 4)
  assert.ok(take.marketL[0] > -60 && take.marketL[0] < -33)
  assert.ok(Math.max(...take.exit) < -85)
} finally {
  await b.close()
}
