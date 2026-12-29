// Regression for displaced light panels in the ceiling. Test the real bundled
// render path, including temporal history, on a fixed view and a sudden tilt.
import { chromium, webkit } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const isWebkit = process.argv.includes('--webkit')
const base = 'checks/' + (isWebkit ? 'webkit' : 'chrome') + '-lights'
mkdirSync(base, { recursive: true })
const browser = isWebkit
  ? await webkit.launch({ headless: true })
  : await chromium.launch({
      channel: 'chrome',
      headless: true,
      args: [
        '--mute-audio',
        '--enable-webgl',
        '--ignore-gpu-blocklist',
        ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
      ],
    })
const path = process.env.HTML || 'dist/POOL-03.html'
const errors = []
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 960 }, offline: true })
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 650))
  })
  await p.goto(pathToFileURL(resolve(path)).href + '?qa')
  await p.waitForFunction(() => window.info?.().count > 3, null, { timeout: 23000 })
  const results = []
  for (const mode of ['dv', 'tape', 'clean']) {
    const { stats, images } = await p.evaluate((mode) => {
      const { engine, shotFrame, walker } = window
      const scene = engine.renderer.domElement
      engine.setVideoMode(mode)
      engine.setQuality(2, 1)
      const c = document.createElement('canvas')
      const w = (c.width = 1280),
        h = (c.height = 960)
      const ctx = c.getContext('2d', { willReadFrequently: true })
      const images = {}
      const read = (v, t, dt, key) => {
        shotFrame(v, t, dt)
        ctx.drawImage(scene, 0, 0, w, h)
        if (key) images[key] = c.toDataURL('image/jpeg', 0.965).split(',')[1]
        return ctx.getImageData(0, 0, w, h).data
      }
      function mean(pix, y, n) {
        let sum = 0
        for (let j = y; j < y + n; j++) for (let x = 784; x < 896; x++) sum += pix[4 * (j * w + x) + 1]
        return sum / (112 * n)
      }
      const face = [26.89, 1.58, 11.72, -0.061, -0.061, 0, 66, 0, 0]
      walker.moveTo(face[0], face[2], face[3], face[4])
      const locked = read(face, 12, 10, 'office')
      // With the DV lens disabled the centre of this troffer moves
      // from row 209 to row 233. Also check that the old position is dark.
      const clean = mode === 'clean'
      const peak = mean(locked, clean ? 226 : 202, 15)
      if (clean && mean(locked, 202, 15) > 128) throw Error('Residual light at the DV position')
      const shoulder = (mean(locked, 94, 6) + mean(locked, 131, 9)) * 0.5
      const distant = mean(locked, 107, 12) - shoulder
      const near = mean(locked, 176, 8)
      const stats = { mode, peak, distant, near, tests: [] }
      for (const [name, frame] of [
        ['dry', face],
        ['flood', [16.17201, 1.06153, -32.88399, 0.30978, -0.08404, -0.02077, 66, 0.7, 0]],
      ]) {
        const previous = frame.slice()
        previous[4] -= 0.106
        const a = read(previous, 15, 10)
        const moving = read(frame, 15 + 1 / 60, 1 / 60, name + 'Tilt')
        const b = read(frame, 15 + 1 / 60, 0, name)
        let count = 0,
          sum = 0,
          pos = 0
        for (let y = 22; y < 372; y++)
          for (let x = 16; x < w - 16; x++) {
            const i = (x + y * w) * 4 + 1
            if (a[i] < 244 || b[i] > 133 || b[i + 4 * 13 * w] > 159 || b[i - 4 * 13 * w] > 159) continue
            const diff = moving[i] - b[i]
            count++
            sum += diff
            pos += Math.max(0, diff)
          }
        stats.tests.push({ name, samples: count, excess: sum / count, positive: pos / count })
      }
      if (mode === 'dv') {
        // Approach BAY 06 at DV resolution. The curled lips of the shutter
        // previously broke into dotted white arcs as they crossed scanlines.
        // Sample the unlettered lower half separately from the painted 06.
        const spread = []
        engine.objects.archive(0, 0)
        for (const [i, offset] of [-0.17, 0, 0.19].entries()) {
          const bay = [46.8931 + offset * 0.1, 1.5727, -22.9992 + offset, -0.0829, 0.1619, 0, 66, 0, 0]
          walker.moveTo(bay[0], bay[2], bay[3], bay[4])
          const raw = read(bay, 18 + i, 0.81, 'curtain' + i)
          const light = []
          for (let y = 687; y < 758; y++) for (let x = 478; x < 719; x++) light.push(raw[4 * (y * w + x) + 1])
          light.sort((a, b) => a - b)
          const median = light[Math.floor(light.length * 0.5)]
          spread.push([median, light[Math.floor(light.length * 0.995)] - median])
        }
        stats.curtain = spread
        engine.objects.archive(1, 1)
      }
      return { stats, images }
    }, mode)
    for (const [n, img] of Object.entries(images))
      writeFileSync(base + '/' + mode + '-' + n + '.jpg', Buffer.from(img, 'base64'))
    results.push(stats)
    console.log(JSON.stringify(stats))
  }
  assert.deepEqual(errors, [])
  for (const r of results) {
    for (const [median, spread] of r.curtain ?? []) {
      assert.ok(median > 25 && median < 115, 'Shutter out of frame or unlit')
      assert.ok(spread < 50, 'Specular aliasing on shutter slats')
    }
    assert.ok(r.peak > 215, 'Light source should remain lit')
    assert.ok(r.distant < 4.5, 'A second light should not appear above the panel')
    for (const q of r.tests) {
      assert.ok(q.samples > 240, 'The prior lamp position must be in view')
      assert.ok(q.excess < 4.5 && q.positive < 6, 'A bright lamp from the previous field remains visible')
    }
  }
} finally {
  await browser.close()
}
