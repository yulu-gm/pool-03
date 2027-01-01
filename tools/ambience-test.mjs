// Mix the *packaged* application through the browser audio graph. The
// playback clock is stepped without sleeping, the nodes are real Web Audio.
import { chromium, webkit } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const mobile = process.argv.includes('--mobile')
const browser = mobile
  ? await webkit.launch()
  : await chromium.launch({
      channel: 'chrome',
      headless: true,
      args: [
        '--enable-webgl',
        '--mute-audio',
        '--ignore-gpu-blocklist',
        ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
      ],
    })
const errors = []
try {
  const page = await browser.newPage({
    viewport: { width: 720, height: 540 },
    hasTouch: mobile,
    isMobile: mobile,
    offline: true,
  })
  page.on('console', (s) => {
    if (s.type() === 'error') errors.push(s.text().slice(-480))
  })
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    window.cursor = 0
    window.AudioContext = class extends OfflineAudioContext {
      constructor() {
        super(2, 48000 * 60, 48000)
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
  })
  await page.goto(pathToFileURL(resolve('dist/POOL-03.html')).href + '?qa')
  await page.waitForFunction(() => window.info?.().count > 2, null, { timeout: 60000 })
  const { audio, observations, peak, stereo, levels } = await page.evaluate(async () => {
    const stage = window.audioStage
    shotFrame([13.88, 1.59, 27.14, -2.837, 0.118, 0, 66, 0, 0], 0, 1 / 30)
    await stage.activate()
    const observations = {}
    const stops = [
      [0, 42.44, 21.99, 0, 'pipe'],
      [6, 21, -4.6, 0, 'office'],
      [15, 37.46, 27.9, 2, 'high'],
      [18, 40.2, 31.44, 2, 'stairs'],
      [21, 40.2, 31.44, 0, 'low'],
      [24, 42.47, 23, 0, 'motor'],
      [27, 17.2, 27.9, 0, 'phone'],
      [51, 15.3, 35.47, 0, 'court'],
      [54, 18.24, 35.41, 2, 'deck'],
      [57, -1.1, 2.4, 0, 'water'],
    ]
    for (let j = 0; j < 60 * 30; j++) {
      const t = j / 30
      window.cursor = t
      const [start, x, z, deck, name] = stops.findLast((row) => row[0] <= t)
      const water = name === 'water' ? 1 : 0
      const yaw = 0.697 * Math.cos(t * 0.784),
        y = 4.08 * deck
      const ear = { x, y, z, deck, yaw, water }
      stage.monitor(false, false, t >= 27 && t < 29.7)
      if (j === 49 * 30) stage.set(false, 0.83)
      if (j === 51 * 30) stage.set(true, 0.83)
      stage.at(ear, 1, 0, t, 0)
      stage.mix(water, water)
      if (t >= 51 && j % 15 === 0)
        stage.step({ x, z, deck, floor: y, water, heading: yaw, side: j % 2 ? 1 : -1, impulse: 1, pace: 1.4 })
      if (j % 30 === 0) observations[t] = { name, ...stage.status().acoustics }
    }
    const audio = stage.status()
    const mix = await window.tape.startRendering(),
      l = mix.getChannelData(0),
      r = mix.getChannelData(1)
    let peak = 0,
      stereo = 0,
      sum = 0
    const levels = []
    for (let j = 0; j < l.length; j++) {
      peak = Math.max(peak, Math.abs(l[j]), Math.abs(r[j]))
      stereo += (l[j] - r[j]) ** 2
      sum += (l[j] ** 2 + r[j] ** 2) * 0.5
      if (j % 48000 === 47999) {
        levels.push(10 * Math.log10(1e-16 + sum / 48000))
        sum = 0
      }
    }
    return { audio, observations, peak, stereo: Math.sqrt(stereo / l.length), levels }
  })
  const s = observations
  assert.deepEqual(errors, [])
  assert.equal(audio.loaded, 10)
  assert.equal(audio.unavailable, 0)
  assert.ok(s[4].hits >= 1)
  assert.ok(s[7].plant.vent < 0.005 && s[14].plant.vent > 0.025)
  assert.ok(s[16].plant.structure > 0.002 && s[16].plant.pressure < s[19].plant.pressure)
  assert.ok(s[19].plant.pressure < s[22].plant.pressure && s[22].plant.pressure < s[25].plant.pressure)
  assert.ok(s[22].plant.machine.pan < -0.45)
  assert.equal(s[47].rang, 0)
  assert.equal(s[49].rang, 1)
  assert.equal(s[52].lastContact, 'stone')
  assert.equal(s[55].lastContact, 'metal')
  assert.equal(s[58].lastContact, 'water')
  assert.ok(levels[50] < -85 && levels[52] > -58)
  assert.ok(peak > 0.055 && peak < 0.99 && stereo > 0.001)
  console.log(
    'Stereo field',
    stereo.toFixed(4),
    'peak',
    peak.toFixed(3),
    'pipe impacts',
    s[4].hits,
    'guest rings',
    audio.acoustics.rang
  )
  for (const i of [4, 7, 14, 16, 19, 22, 25, 48, 50, 52, 55, 58]) {
    console.log(
      s[i].name,
      i + 's',
      levels[i].toFixed(1),
      'dBFS',
      s[i].room.foot,
      s[i].room.rt60.toFixed(2) + 's'
    )
  }
} finally {
  await browser.close()
}
