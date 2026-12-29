// Verify the actual unfiltered output. Hold time and lighting still, then
// omit one drawing pass to isolate subpixel highlights from the scenery.
import { chromium, webkit } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const mobile = process.argv.includes('--mobile')
const folder = 'checks/' + (mobile ? 'air-touch' : 'air')
mkdirSync(folder, { recursive: true })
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
try {
  const page = await browser.newPage({
    viewport: { width: 800, height: 600 },
    deviceScaleFactor: 1,
    hasTouch: mobile,
    isMobile: mobile,
    offline: true,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(-400))
  })
  await page.goto(pathToFileURL(resolve('dist/POOL-03.html')).href + '?qa&scene=threshold')
  await page.waitForFunction(() => window.info?.().count > 3, null, { timeout: 45000 })
  const { samples, panes, frames, glError } = await page.evaluate((touch) => {
    const { engine, walker, estate, residents, shotFrame } = window
    engine.setQuality(touch ? 1 : 2, 1)
    engine.setVideoMode('clean')
    estate.reset()
    residents.configure(0)
    const renderer = engine.renderer,
      draw = renderer.render
    const sheet = document.createElement('canvas')
    const w = (sheet.width = renderer.domElement.width),
      h = (sheet.height = renderer.domElement.height)
    const ctx = sheet.getContext('2d', { willReadFrequently: true })
    const samples = {},
      panes = {},
      frames = {}
    let lint, beads, stain
    renderer.render = function (scene, view) {
      if (!lint && scene.isScene)
        scene.traverse((o) => {
          if (o.isPoints && o.geometry.getAttribute('seed')) lint = o
          if (!o.isInstancedMesh || !o.geometry.getAttribute('data')) return
          if (o.geometry.type === 'SphereGeometry') beads = o
          if (o.geometry.type === 'PlaneGeometry') stain = o
        })
      return draw.call(this, scene, view)
    }
    function take(pose, t, step = 1) {
      shotFrame(pose, t, step)
      ctx.drawImage(renderer.domElement, 0, 0)
      return ctx.getImageData(0, 0, w, h).data
    }
    function save(key) {
      frames[key] = sheet.toDataURL('image/jpeg', 0.953).split(',')[1]
    }
    for (const [key, x, y, z, yaw, pitch, fov, light, t] of [
      ['court', 15.35, 1.587, 31.8, -2.817, 0.097, 66, 0, 12.81],
      ['flash', 17.1, 1.587, 28.01, -1.619, -0.078, 66, 1, 28.32],
      ['dark', 17.1, 1.587, 28.01, -1.619, -0.078, 66, 0, 28.32],
      ['pipe', 42.71, 1.59, 20.16, -1.055, 1.14, 38, 0.14, 1.986],
      ['drop', 42.88, 1.59, 20.46, -0.457, 0.563, 32, 1, 2.34],
      ['splash', 42.84, 1.58, 20.49, -0.491, -1.178, 32, 0.73, 2.799],
    ]) {
      walker.moveTo(x, z, yaw, pitch)
      const pose = [x, y, z, yaw, pitch, 0, fov, 0, light]
      take(pose, t)
      take(pose, t)
      const ref = take(pose, t)
      save(key)
      if (x > 33) stain.visible = beads.visible = false
      else lint.visible = false
      const blank = take(pose, t)
      lint.visible = stain.visible = beads.visible = true
      let pixels = 0,
        peak = 0
      for (let i = 0; i < ref.length; i += 4) {
        const diff = Math.max(
          Math.abs(ref[i] - blank[i]),
          Math.abs(ref[i + 1] - blank[i + 1]),
          Math.abs(ref[i + 2] - blank[i + 2])
        )
        pixels += Number(diff >= 5)
        peak = Math.max(peak, diff)
      }
      samples[key] = { pixels, peak }
    }
    renderer.render = draw
    lint.visible = false
    // The two active windows must move, but the backlit story window
    // cannot suggest a phantom occupant through accidentally moving cloth.
    for (const [key, x, y, z, yaw, pitch] of [
      ['east', 16.33, 1.587, 35.81, -2.2524, 0.5314],
      ['bridge', 14.25, 9.747, 35.5, 1.851, 0.3561],
      ['witness', 15.45, 9.747, 35.45, 2.893, 0.2837],
    ]) {
      walker.moveTo(x, z, yaw, pitch, y > 6 ? 2 : 0)
      const pose = [x, y, z, yaw, pitch, 0, 22.6, 0, 0]
      take(pose, 12.91, 2)
      const size = w * h
      const low = new Uint8Array(size).fill(255),
        high = new Uint8Array(size)
      for (let i = 0; i < 16; i++) {
        const data = take(pose, 13 + 0.25 * i, 0.25)
        if (i === 0 || i === 6) save(key + i)
        for (let p = 0; p < size; p++) {
          const g = data[p * 4 + 1]
          low[p] = Math.min(low[p], g)
          high[p] = Math.max(high[p], g)
        }
      }
      let changed = 0,
        area = 0
      for (let i = Math.ceil(h * 0.36); i < h * 0.74; i++)
        for (let j = Math.ceil(w * 0.35); j < w * 0.65; j++) {
          const p = i * w + j
          changed += Number(high[p] - low[p] > 6)
          area++
        }
      panes[key] = changed / area
    }
    lint.visible = true
    return { samples, panes, frames, glError: renderer.getContext().getError() }
  }, mobile)
  for (const [key, image] of Object.entries(frames))
    writeFileSync(folder + '/' + key + '.jpg', Buffer.from(image, 'base64'))
  console.log({ samples, panes })
  assert.deepEqual(errors, [])
  assert.equal(glError, 0)
  assert(samples.court.pixels > 5 && samples.court.pixels < 800)
  assert(samples.flash.pixels > samples.dark.pixels && samples.flash.peak > samples.dark.peak + 13)
  assert(samples.pipe.pixels > 36 && samples.drop.pixels > 22 && samples.splash.pixels > 900)
  assert(panes.east > 0.035 && panes.bridge > 0.035 && panes.witness < 0.014)
} finally {
  await browser.close()
}
