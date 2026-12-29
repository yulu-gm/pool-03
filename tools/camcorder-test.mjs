// Step the real shader clock, without changing game time or the live input loop.
// This also catches stale focus / exposure after a splice or resolution change.
import { chromium, webkit } from 'playwright-core'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const mobile = process.argv.includes('--mobile')
const dir = 'checks/' + (mobile ? 'optics-touch' : 'optics')
mkdirSync(dir, { recursive: true })
const browser = mobile
  ? await webkit.launch()
  : await chromium.launch({
      channel: 'chrome',
      args: [
        '--mute-audio',
        '--enable-webgl',
        '--ignore-gpu-blocklist',
        ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
      ],
    })
const errors = []
try {
  const page = await browser.newPage({
    viewport: { width: 800, height: 600 },
    deviceScaleFactor: 1,
    isMobile: mobile,
    hasTouch: mobile,
    offline: true,
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(-440))
  })
  await page.goto(pathToFileURL(resolve('dist/POOL-03.html')).href + '?qa')
  await page.waitForFunction(() => window.info?.().count > 3, null, { timeout: 32000 })
  const { samples, pictures, gl } = await page.evaluate((touch) => {
    const { engine, shotFrame, walker } = window
    const frame = engine.renderer.domElement
    const small = document.createElement('canvas')
    small.width = 100
    small.height = 75
    const ctx = small.getContext('2d', { willReadFrequently: true })
    const samples = {},
      pictures = {}
    let time = 3
    function run(name, view, n, keys = [], fps = 30) {
      const rows = (samples[name] = [])
      const delta = 1 / fps
      for (let i = 0; i < n; i++) {
        const mark = typeof view === 'function' ? view(i) : view
        time += delta
        shotFrame(mark, time, delta)
        const state = engine.instrument()
        ctx.drawImage(frame, 0, 0, 100, 75)
        const p = ctx.getImageData(0, 0, 100, 75).data
        let high = 0,
          sum = 0,
          sq = 0
        for (let j = 1; j < p.length; j += 4) {
          sum += p[j]
          sq += p[j] * p[j]
          high += +(p[j] >= 245)
        }
        rows.push({
          ...state,
          mean: sum / 7500,
          white: high / 7500,
          dev: Math.sqrt(sq / 7500 - (sum / 7500) ** 2),
        })
        if (keys.includes(i)) pictures[name + i] = frame.toDataURL('image/jpeg', 0.968).split(',')[1]
      }
    }
    const start = (mark) => {
      walker.moveTo(mark[0], mark[2], mark[3], mark[4])
      engine.clearWaves()
      shotFrame(mark, time, 0.033)
    }
    const hotel = [15.28, 1.596, 29.38, 0.06, -0.138, 0, 66, 0, 0]
    const sunny = [15.28, 1.596, 29.38, -3.144, 0.081, 0, 66, 0, 0]
    engine.setVideoMode('tape')
    engine.setQuality(touch ? 1 : 2, 1)
    start(hotel)
    run('room', hotel, 2, [1])
    run('iris', sunny, 42, [0, 4, 8, 16, 41])
    run('dark', hotel, 63, [0, 13, 62])
    // Fit a second run at a different sample rate, then check a resize in mid-response.
    start(hotel)
    run('alternate', sunny, 9, [], 60)
    engine.setQuality(touch ? 0 : 1, 0.814)
    run('resize', sunny, 5, [], 60)
    engine.setQuality(touch ? 1 : 2, 1)
    const near = [13.351, 1.59, 27.048, 0.78, 0.451, 0, 31, 0, 0]
    const far = [13.351, 1.59, 27.048, -1.51, -0.037, 0, 31, 0, 0]
    start(far)
    run('far', far, 2, [1])
    run('near', near, 27, [0, 4, 11, 26])
    run('refocus', far, 32, [0, 8, 31])
    const plant = [40.16, 1.57, 17.98, 0.265, -0.086, 0, 63, 0, 0]
    start(plant)
    run('plume', plant, 21, [0, 20], 12)
    run('clear', (i) => [Math.max(35, 40.16 - i * 0.32), 1.57, 17.98, 0.265, -0.086, 0, 63, 0, 0], 36, [], 12)
    engine.setVideoMode('clean')
    start(sunny)
    run('reference', sunny, 2, [1])
    const context = engine.renderer.getContext()
    return { samples, pictures, gl: context.getError() }
  }, mobile)
  for (const [id, img] of Object.entries(pictures))
    writeFileSync(dir + '/' + id + '.jpg', Buffer.from(img, 'base64'))
  writeFileSync(dir + '/trace.json', JSON.stringify(samples))
  assert.deepEqual(errors, [])
  assert.equal(gl, 0)
  const first = (name) => samples[name][0],
    end = (name) => samples[name].at(-1)
  for (const key of Object.keys(samples)) {
    const s = samples[key]
    console.log(
      key,
      ...['exposure', 'mean', 'focus', 'gain', 'dew'].map(
        (k) => s[0][k].toFixed(3) + ' → ' + s.at(-1)[k].toFixed(3)
      )
    )
    for (const entry of s) assert(Object.values(entry).every(Number.isFinite))
  }
  assert.ok(first('iris').exposure > 1.75 * end('iris').exposure, 'Bright doorway lost the dark-room reading')
  assert.ok(first('iris').mean > end('iris').mean + 18, 'No recovery of overexposed highlights')
  assert.ok(first('iris').white > end('iris').white + 0.048)
  assert.ok(Math.abs(end('room').exposure - end('dark').exposure) < 0.16)
  assert.ok(Math.abs(end('alternate').exposure - first('resize').exposure) < 0.48, 'Resize reset the iris')
  assert.ok(Math.abs(samples.iris[4].exposure - first('resize').exposure) < 0.22)
  for (const take of ['near', 'refocus']) {
    assert.ok(Math.abs(first(take).focus - first(take).subject) > 0.64)
    assert.ok(Math.abs(end(take).focus - end(take).subject) < 0.08)
  }
  assert.ok(end('plume').dew > 0.47 && end('clear').dew < end('plume').dew * 0.63)
  assert.ok(end('reference').dew === 0)
} finally {
  await browser.close()
}
