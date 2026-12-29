// Compare the *built* site's integer light addresses to the native export.
// Read the HDR result before metering. The final picture can hide a NaN by
// crushing it to black, especially on glass with several material layers.
import { chromium, webkit } from 'playwright-core'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { propLayout } from '../bake/guestLayout.ts'

const site = process.env.TARGET || pathToFileURL(resolve('dist/POOL-03.html')).href + '?qa'
const expected = JSON.parse(readFileSync('assets/guest-light.json', 'utf8'))
const touch = process.argv.includes('--webkit')
const browser = touch
  ? await webkit.launch()
  : await chromium.launch({
      channel: 'chrome',
      args: [
        '--enable-webgl',
        '--ignore-gpu-blocklist',
        '--enable-unsafe-swiftshader',
        '--mute-audio',
        ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
      ],
    })
try {
  const page = await browser.newPage({
    hasTouch: touch,
    isMobile: touch,
    viewport: { width: 800, height: 600 },
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 500)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 600))
  })
  const landing = new URL(site)
  landing.searchParams.set('scene', 'hotel')
  await page.goto(landing.href)
  await page.waitForFunction(() => window.info?.().count > 2, null, { timeout: 75000 })
  assert.equal(await page.inputValue('#picture'), 'clean')
  assert.equal(await page.isChecked('#overlay'), false)
  await page.locator('#start').click()
  await page.waitForFunction(() => document.body.dataset.mode === 'live')
  if (!touch) {
    for (const view of ['clay', 'clean']) {
      await page.keyboard.press('b')
      assert.equal(await page.inputValue('#picture'), view)
      assert.equal(await page.evaluate(() => document.body.dataset.picture), view)
    }
  }
  const layout = await page.evaluate(propLayout, await page.evaluateHandle(() => engine.objects.sections))
  assert.deepEqual(layout, { count: expected.count, signature: expected.signature })
  const result = await page.evaluate(
    ({ touch }) => {
      const r = engine.renderer,
        gl = r.getContext()
      const bind = r.setRenderTarget
      const lights = engine.objects.studio.mat.uniforms.tInn.value.image
      const fb = gl.createFramebuffer()
      const real = gl.getExtension('EXT_color_buffer_float')
      let rt
      r.setRenderTarget = function (target, ...args) {
        if (
          target?.depthTexture &&
          target.width === gl.drawingBufferWidth &&
          target.height === gl.drawingBufferHeight
        )
          rt = target
        return bind.call(r, target, ...args)
      }
      const reads = [],
        levels = {}
      function sample(label) {
        if (!rt) throw Error('No matching depth pass')
        const { width: w, height: h } = rt
        const old = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb)
        gl.framebufferTexture2D(
          gl.READ_FRAMEBUFFER,
          gl.COLOR_ATTACHMENT0,
          gl.TEXTURE_2D,
          r.properties.get(rt.texture).__webglTexture,
          0
        )
        if (gl.checkFramebufferStatus(gl.READ_FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
          throw Error('Cannot attach HDR buffer')
        const pix = real ? new Float32Array(w * h * 4) : new Uint8Array(w * h * 4)
        gl.readPixels(0, 0, w, h, gl.RGBA, real ? gl.FLOAT : gl.UNSIGNED_BYTE, pix)
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, old)
        const failure = gl.getError()
        if (failure) throw Error(label + ' readback error ' + failure)
        let peak = 0,
          lit = 0
        for (let i = 0; i < pix.length; i += 4) {
          const value = Math.max(pix[i], pix[i + 1], pix[i + 2])
          if (!Number.isFinite(pix[i] + pix[i + 1] + pix[i + 2] + pix[i + 3]))
            throw Error(label + ' non-finite pixel at ' + ((i >> 2) % w) + ',' + Math.floor(i / 4 / w))
          if (value > (real ? 0.0003 : 0)) lit++
          peak = Math.max(value, peak)
        }
        if (peak < 0.05 || lit < w * h * 0.86) throw Error(label + ' unlit render')
        reads.push([label, rt.samples, +peak.toFixed(2), lit])
        // Sample the linear scene, before exposure, bloom or tape grain.
        return (fraction) => {
          const x = Math.round(fraction * w),
            y = Math.floor(h * 0.5)
          let sum = 0
          for (let j = -3; j <= 3; j++)
            for (let i = -3; i <= 3; i++) sum += pix[4 * ((y + j) * w + x + i) + 1]
          return +(sum / (49 * (real ? 1 : 255))).toFixed(6)
        }
      }
      try {
        engine.setVideoMode('clean')
        for (const [id, x, y, z, heading, pitch, level] of [
          ['threshold', 15.31, 1.59, 29.014, -3.031, 0.037, 0],
          ['opened blind', 18.832, 1.59, 39.244, -1.512, -0.05, 0],
          ['bridge', 19.22, 9.741, 35.44, 2.406, 0.216, 2],
          ['leaf', 13.808, 1.59, 37.572, 2.267, 0.132, 0],
          ['doorway', 16.32, 1.59, 28.89, 0.375, -0.048, 0],
          ['linen', 21.26, 1.586, 28.74, 0.22, -0.46, 0],
          ['passage', 11.21, 1.59, 28.327, -1.503, -0.029, 0],
          ['sconce', 13.351, 1.586, 27.048, 0.78, 0.451, 0],
          ['ceiling light', 16.73, 1.588, 28.43, 1.404, 1.162, 0],
          ['tea', 14.73, 0.481, 27.035, 0.979, -0.523, 0],
        ]) {
          walker.moveTo(x, z, heading, pitch, level)
          for (const quality of touch ? [1] : [2, 0, 2]) {
            engine.setQuality(quality, 1)
            const frame = [x, y, z, heading, pitch, 0, 61, 0, 0]
            shotFrame(frame, 14, 1.5)
            sample(id + ' ' + quality)
            if ((touch || quality === 0) && ['threshold', 'linen', 'sconce'].includes(id)) {
              for (const preset of ['clay', 'clean']) {
                engine.setVideoMode(preset)
                shotFrame(frame, 14, 1.5)
                sample(id + ' ' + preset)
              }
            }
          }
        }
        // From the 501 sconce, measure the wall above the plate and
        // a line across the ceiling. The former spotlight left a bright
        // plateau followed by an abrupt drop in the middle of that line.
        engine.setQuality(1, 1)
        engine.setVideoMode('clay')
        for (const [key, y, z, pitch] of [
          ['paper', 2.414, 28.39, 0],
          ['ceiling', 1.59, 26.805, Math.PI * 0.5],
        ]) {
          walker.moveTo(12.83, z, 0, pitch, 0)
          shotFrame([12.83, y, z, 0, pitch, 0, 73, 0, 0], 14, 1.5)
          const pixel = sample(key)
          levels[key] = [0.5, 0.57, 0.64, 0.71, 0.78, 0.85, 0.92].map(pixel)
        }
        engine.setVideoMode('clean')
        // A resized, momentarily unused mirror must not bind last frame's
        // depth buffer while walking across the dry bridge. Test walking
        // back to a reflective floor at the same resolution on both GPUs.
        for (const ratio of [0.74, 1]) {
          engine.setQuality(1, ratio)
          for (const [deck, x, y, z, yaw] of [
            [2, 12.047, 9.746, 35.396, -1.523],
            [0, 15.312, 1.586, 30.012, -2.938],
          ]) {
            walker.moveTo(x, z, yaw, 0.04, deck)
            shotFrame([x, y, z, yaw, 0.04, 0, 66, 0, 0], 14, 1.5)
            sample('resize ' + ratio + ' deck ' + deck)
          }
        }
      } finally {
        r.setRenderTarget = bind
        gl.deleteFramebuffer(fb)
      }
      return { frames: reads, levels, size: [lights.width, lights.height], hdr: !!real }
    },
    { touch }
  )
  const { ceiling, paper } = result.levels
  const contrast = (values) => Math.max(...values) / Math.min(...values)
  const drop = Math.max(...ceiling.slice(1).map((v, i) => 1 - v / ceiling[i]))
  // Leave room for 8-bit fallback and slightly different GPU sampling.
  // The old cone reached 3.18:1, losing 46% at a single interval.
  assert.ok(contrast(ceiling) > 1.28 && contrast(ceiling) < 2.6, 'Ceiling spill out of range')
  assert.ok(drop < (result.hdr ? 0.33 : 0.42), 'Hard edge on the ceiling above 501')
  assert.ok(paper[0] > 1.8 * paper[4] && paper[0] > 1.7 * ceiling[0], 'Wall light lost its local falloff')
  assert.deepEqual(result.size, [expected.width, expected.height])
  assert.deepEqual(errors, [])
  console.log(touch ? 'WebKit' : 'Chrome', layout, result)
} finally {
  await browser.close()
}
