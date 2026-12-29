// Step the real shader clock, without changing game time or the live input loop.
// This also catches stale focus / exposure after a splice or resolution change.
import { chromium, webkit } from 'playwright-core'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const mobile = process.argv.includes('--mobile')
const limited = process.argv.includes('--rgba8')
const dir = 'checks/' + (mobile ? 'optics-touch' : limited ? 'optics-limited' : 'optics')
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
  if (limited)
    await page.addInitScript(() => {
      // Lose the floating-point extension, but keep the real GPU and shaders.
      const gl = WebGL2RenderingContext.prototype
      const ext = gl.getExtension,
        list = gl.getSupportedExtensions
      gl.getExtension = function (name) {
        return name === 'EXT_color_buffer_float' ? null : ext.call(this, name)
      }
      gl.getSupportedExtensions = function () {
        return list.call(this).filter((k) => k !== 'EXT_color_buffer_float')
      }
    })
  await page.goto(pathToFileURL(resolve('dist/POOL-03.html')).href + '?qa&scene=threshold')
  await page.waitForFunction(() => window.info?.().count > 3, null, { timeout: 32000 })
  const { samples, pictures, gl, endPosition } = await page.evaluate(
    ({ touch, limited }) => {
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
      engine.setQuality(limited ? 0 : touch ? 1 : 2, limited ? 0.74 : 1)
      // Follow the public entrance using the same forward movement and collision
      // as the keyboard. Starting inside the jamb could mask an aperture fault.
      const control = { forward: 1, right: 0, turn: 0, tilt: 0, fast: false, crouch: false, zoom: false }
      run(
        'walk',
        (i) => {
          if (i) walker.step(1 / 30, control)
          const p = walker.pose(4 / 3)
          return [p.x, p.y, p.z, p.yaw, p.pitch, p.roll, p.fov, 0, 0]
        },
        84,
        [0, 48, 52, 70, 83]
      )
      const endPosition = walker.position()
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
      if (limited) {
        engine.setQuality(0, 0.74)
        start(near)
        run('highRate', far, 233, [0, 47, 232], 144)
      }
      start(plant)
      run('plume', plant, 21, [0, 20], 12)
      run(
        'clear',
        (i) => [Math.max(35, 40.16 - i * 0.32), 1.57, 17.98, 0.265, -0.086, 0, 63, 0, 0],
        36,
        [],
        12
      )
      engine.setVideoMode('clean')
      start(sunny)
      run('reference', sunny, 2, [1])
      const context = engine.renderer.getContext()
      return { samples, pictures, gl: context.getError(), endPosition }
    },
    { touch: mobile, limited }
  )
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
  const peak = Math.max(...samples.walk.map((f) => f.mean))
  assert.equal(endPosition.zone, '188 中庭')
  assert.ok(first('walk').exposure > 1.76 * end('walk').exposure)
  assert.ok(peak > end('walk').mean + 9, 'Walking through the doorway no longer reveals the sun')
  assert.ok(first('walk').gain > 0.9 && end('walk').gain < 0.14)
  if (limited) {
    const f = end('highRate')
    assert.ok(Math.abs(f.focus - f.subject) < 0.05)
    assert.ok(Math.abs(Math.log2(f.exposure) - f.requested) < 0.046)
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
