// Measure the delivered render at the equipment-room threshold, along
// the relay aisle, on the loading ramp and at the B1 return wall.
import { chromium, webkit } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const apple = process.argv.includes('--webkit')
const url = process.env.TARGET || pathToFileURL(resolve('dist/POOL-03.html')).href + '?qa'
const out = process.env.BUCKET || 'checks/surfaces-' + (apple ? 'webkit' : 'chrome')
mkdirSync(out, { recursive: true })
const browser = apple
  ? await webkit.launch()
  : await chromium.launch({
      channel: 'chrome',
      headless: true,
      args: [
        '--mute-audio',
        '--ignore-gpu-blocklist',
        '--enable-webgl',
        ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
      ],
    })
try {
  const errors = []
  for (const width of [1120, 640]) {
    const height = width * 0.75
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
    page.on('pageerror', (e) => errors.push(e.message.slice(0, 500)))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 400))
    })
    await page.goto(url)
    await page.waitForFunction(() => window.info?.().count > 2, null, { timeout: 55000 })
    const { stats, frames } = await page.evaluate(
      ({ w, h }) => {
        const { engine, walker, shotFrame } = window
        const screen = engine.renderer.domElement
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const g = canvas.getContext('2d', { willReadFrequently: true })
        engine.setQuality(w > 800 ? 2 : 0, 1)
        engine.setVideoMode('tape')
        const frames = {}
        let t = 10.123
        function shoot(p, name, dt = 10) {
          const [x, y, z, yaw, pitch, angle = 66, lamp = 0] = p
          if (dt > 1) walker.moveTo(x, z, yaw, pitch, y > 8 ? 2 : y > 4 ? 1 : 0)
          shotFrame([x, y, z, yaw, pitch, 0, angle, 0, lamp], t, dt)
          t += 1 / 30
          g.drawImage(screen, 0, 0, w, h)
          if (name) frames[name] = canvas.toDataURL('image/jpeg', 0.95).split(',')[1]
          const a = g.getImageData(0, 0, w, h).data
          return (x, y, c = 1) => a[(Math.floor(x) + Math.floor(y) * w) * 4 + c]
        }
        const avg = (v) => v.reduce((a, b) => a + b, 0) / v.length
        function box(a, x, y, sx, sy) {
          let sum = 0,
            count = 0
          for (let i = Math.round(x * w); i < Math.round((x + sx) * w); i++)
            for (let j = Math.round(y * h); j < Math.round((y + sy) * h); j++) {
              sum += a(i, j)
              count++
            }
          return sum / count
        }
        const stats = { width: w, threshold: [], doors: [], seam: [], fuzz: [] }
        // A bright reflected diffuser used to move as two square spots on
        // matte VCT. Compare bright tiles against neighbours in the same row.
        for (let i = 0; i < 9; i++) {
          const s = (i - 4) / 4
          const a = shoot(
            [50.503 + s * 0.026, 5.66, 0.801 + 0.177 * s, 3.115 + 0.01 * s, -0.2 + 0.013 * s],
            i === 4 ? 'lino' : '',
            i ? 1 / 30 : 10
          )
          let peak = 0
          for (let y = 0.567; y < 0.772; y += 0.016)
            for (let x = 0.292; x < 0.756; x += 0.013) {
              const mid = box(a, x, y, 0.018, 0.019)
              const side = Math.max(box(a, x - 0.066, y, 0.018, 0.019), box(a, x + 0.066, y, 0.018, 0.019))
              peak = Math.max(peak, mid - side)
            }
          stats.threshold.push(+peak.toFixed(2))
        }
        // Check both banks including the panel next to the cross aisle.
        // A probe inside a sealed steel case used to turn the faces black.
        const cab = shoot([36.24, 5.676, 12.46, -1.573, 0.007], 'panels')
        stats.doors = [0.174, 0.271, 0.367, 0.615, 0.705, 0.806].map(
          (x) => +box(cab, x, 0.566, 0.041, 0.11).toFixed(2)
        )
        stats.tray = Array.from(
          { length: 16 },
          (_, i) => +box(cab, 0.341 + 0.019 * i, 0.256, 0.018, 0.014).toFixed(2)
        )
        // Follow the dark patch leads in the second cabinet during a
        // small pan. MSAA used to extrapolate the lightmap outside thin
        // triangles, leaving a dotted arc whenever the lens moved.
        const leads = []
        for (let i = 0; i < 9; i++) {
          const s = (i - 4) / 4
          const a = shoot(
            [52.17 + 0.047 * s, 5.667, 7.35 + 0.034 * s, 2.222 + 0.01 * s, -0.175 + 0.004 * s],
            i === 4 ? 'leads' : '',
            i ? 1 / 30 : 10
          )
          let specks = 0,
            pilot = 0
          for (let y = Math.round(0.342 * h); y < 0.538 * h; y++)
            for (let x = Math.round(0.628 * w); x < 0.695 * w; x++) if (a(x, y) > 164) specks++
          // A working pilot on the first rack must stay luminous.
          for (let y = Math.round(0.196 * h); y < 0.26 * h; y++)
            for (let x = Math.round(0.338 * w); x < 0.389 * w; x++) pilot = Math.max(pilot, a(x, y))
          leads.push([specks, pilot])
        }
        stats.leads = leads
        engine.setVideoMode('clean')
        // At normal incidence, 1/2.14 m was the period of the peeling paint.
        // High-pass the colour ratio to reject the camera lamp's falloff.
        const d = 43.505 - 39.23
        const period = h / (2 * Math.tan((54 * Math.PI) / 360) * d * 2.14)
        const wall = shoot([39.23, 0.764, -16.085, -Math.PI / 2, 0, 54, 1], 'paint')
        const ratio = (x, y) => (wall(x, y, 0) + 17) / (wall(x, y) + 17)
        const r = Math.round(period * 0.164)
        const sample = (x, y) => ratio(x, y) - 0.5 * (ratio(x - r, y) + ratio(x + r, y))
        let peak = -1
        for (let lag = Math.round(period * 0.92); lag <= Math.ceil(period * 1.08); lag++) {
          let u = 0,
            v = 0,
            c = 0
          for (let j = Math.round(0.448 * h); j < 0.585 * h; j += 2)
            for (let i = Math.round(0.16 * w); i < 0.84 * w - lag; i += 2) {
              const a = sample(i, j),
                b = sample(i + lag, j)
              u += a * a
              v += b * b
              c += a * b
            }
          peak = Math.max(peak, c / Math.sqrt(u * v))
        }
        stats.paint = +peak.toFixed(3)
        // A stepped approach to the real gap between the seal and sill.
        // Sample its centre in world space, independently of the DV raster.
        for (let i = 0; i <= 10; i++) {
          const x = 58.511 + i * 0.053
          const pitch = Math.atan2(0.064 - 1.583, 62 - x)
          const a = shoot([x, 1.583, -15.64, -Math.PI / 2, pitch], i === 4 ? 'gap' : '')
          stats.seam.push(+box(a, 0.22, 0.496, 0.56, 0.008).toFixed(2))
        }
        const silk = []
        engine.objects.group.traverse((mesh) => {
          if (mesh.geometry?.attributes.strand) silk.push(mesh)
        })
        stats.strands = silk.reduce((n, m) => n + m.geometry.index.count / 6, 0)
        // Compare an identical exposure with only the strands masked. The
        // camera lamp may catch dust but there must be no opaque masking card.
        const p = [56.756, 4.354, -12.435, -0.976, -0.417, 48, 1]
        const full = shoot(p, 'threads')
        for (const mesh of silk) mesh.material.visible = false
        t -= 1 / 30
        const bare = shoot(p)
        for (const mesh of silk) mesh.material.visible = true
        let changes = 0,
          bright = 0
        for (let y = Math.round(h * 0.237); y < h * 0.711; y++)
          for (let x = Math.round(0.11 * w); x < 0.786 * w; x++) {
            const delta = Math.abs(full(x, y) - bare(x, y))
            if (delta > 3) changes++
            if (delta > 66) bright++
          }
        stats.fuzz = [changes, bright]
        // The edges of the opposite window bays once broke through the
        // landing. Move across the lining to catch coverage-dependent flicker.
        const scan = (pixel, x1, y1, x2, y2, condition) => {
          let count = 0
          for (let y = Math.ceil(y1 * h); y < y2 * h; y++)
            for (let x = Math.ceil(x1 * w); x < x2 * w; x++) if (condition(pixel(x, y))) count++
          return count
        }
        stats.lining = []
        for (const offset of [-0.09, 0, 0.09]) {
          const a = shoot(
            [16.85 + offset, 9.792, 28.05, Math.PI + offset * 0.31, -0.058, 65],
            offset ? '' : 'lining'
          )
          stats.lining.push(scan(a, 0.11, 0.067, 0.88, 0.534, (v) => v < 60))
        }
        // Read the painted digits separately from their brass perimeter.
        stats.numerals = []
        for (const [i, x] of [14.56, 20.951, 25.7, 31.91].entries()) {
          const a = shoot([x, 9.767, 28.17, Math.PI, 0, 65], String(701 + i))
          stats.numerals.push(scan(a, 0.462, 0.462, 0.538, 0.503, (v) => v > 146))
        }
        stats.rail = []
        for (const dz of [-0.12, 0, 0.12]) {
          const a = shoot([7.404, 1.128, -40.449 + dz, -1.028, -0.107, 59], dz ? '' : 'steps')
          // The two ceiling lights are above this crop. Count clipping
          // on the tube, its distant return and the slivers of wet tile.
          stats.rail.push(scan(a, 0.07, 0.268, 0.905, 0.962, (v) => v > 214))
        }
        stats.error = engine.renderer.getContext().getError()
        return { stats, frames }
      },
      { w: width, h: height }
    )
    for (const [name, data] of Object.entries(frames))
      writeFileSync(out + '/' + name + '-' + width + '.jpg', Buffer.from(data, 'base64'))
    writeFileSync(out + '/stats-' + width + '.json', JSON.stringify(stats, null, 2))
    console.log(width, JSON.stringify(stats))
    assert.deepEqual(errors, [])
    assert.equal(stats.error, 0)
    assert.ok(Math.max(...stats.threshold) < 31, 'Lamp-shaped white VCT reflections')
    assert.ok(Math.min(...stats.doors) > 39, 'Underlit cabinet front')
    assert.ok(Math.max(...stats.doors) - Math.min(...stats.doors) < 48, 'Cabinet edge leak')
    assert.ok(Math.max(...stats.tray) - Math.min(...stats.tray) < 62, 'Single point on upper tray')
    assert.ok(Math.max(...stats.leads.map(([n]) => n)) < 9, 'Bright beads on insulated PBX leads')
    assert.ok(Math.min(...stats.leads.map(([, value]) => value)) > 175, 'PBX pilot lost its light')
    assert.ok(Math.abs(stats.paint) < 0.25, 'Repeating paint')
    assert.ok(Math.min(...stats.seam) > 99, 'Blocked daylight under B1')
    assert.ok(Math.max(...stats.seam) - Math.min(...stats.seam) < 38, 'Flashing shutter gap')
    assert.ok(stats.strands >= 1000 && stats.strands < 60000, 'Silk geometry')
    assert.ok(
      stats.fuzz[0] > width * width * 0.001 &&
        stats.fuzz[0] < width * width * 0.009 &&
        stats.fuzz[1] < stats.fuzz[0] * 0.015,
      'Web coverage'
    )
    assert.ok(Math.max(...stats.lining) < width * 0.02, 'Atrium window visible through plaster')
    assert.ok(Math.min(...stats.numerals) > width * width * 0.000021, 'Lost service door numerals')
    assert.ok(Math.max(...stats.rail) < width * 0.05, 'False highlights on stair rail or dry treads')
    await page.close()
  }
} finally {
  await browser.close()
}
