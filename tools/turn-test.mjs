// A bad relative delta must never become a new world-space heading.
// Test both sides of the event / frame boundary, then exercise the built app.
import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { mouseLook } from '../src/mouse.ts'

const radians = 0.00204
function series() {
  const mouse = mouseLook()
  let x = 0,
    y = 0,
    peak = 0
  function apply(dt = 1 / 60, k = radians) {
    mouse.apply(dt, k, (a, b) => {
      x += a
      y += b
      peak = Math.max(peak, Math.hypot(a, b) * k)
    })
  }
  return { mouse, apply, report: () => ({ x, y, peak }) }
}
const near = (a, b, tolerance = 0.000001) => assert(Math.abs(a - b) < tolerance, a + ' should be near ' + b)
for (const fps of [24, 30, 60, 90, 120, 144, 240]) {
  for (const hz of [125, 500, 1000]) {
    const { mouse, apply, report } = series()
    const n = hz * 0.8
    // 180 degrees of continuous input, with a spurious displacement
    // halfway through and a smaller, isolated off-axis spike.
    let i = 0
    for (let frame = 1; frame <= fps; frame++) {
      while (i < n && i * fps < frame * hz) {
        const t = (i * 1000) / hz
        if (i === n * 0.5) mouse.sample(731, -440, t)
        if (i === n * 0.75) mouse.sample(0, 132, t)
        mouse.sample(Math.PI / (n * radians), 0, t)
        i++
      }
      apply(1 / fps)
    }
    near(report().x * radians, Math.PI)
    near(report().y, 0)
  }
}
for (const fps of [24, 30, 60, 90, 120, 144]) {
  const { mouse, apply, report } = series()
  const n = fps / 2
  for (let frame = 0; frame < n; frame++) {
    mouse.sample(-Math.PI / (n * radians), 0, (1000 * frame) / fps)
    apply(1 / fps)
  }
  for (let i = 0; i < 6; i++) apply(1 / fps)
  console.log('Fast half turn at', fps, 'Hz', ((-report().x * radians * 180) / Math.PI).toFixed(2), 'degrees')
  // One frame may be held for confirmation at low refresh rates.
  near(-report().x * radians, Math.PI, 0.001)
}
{
  const { mouse, report, apply } = series()
  for (const d of [NaN, Infinity, 370, 729, -729, 1480, 8320]) mouse.sample(d, 0, 5)
  mouse.sample(0, 176, 12)
  apply()
  mouse.sample(1, 1, 105)
  apply()
  near(report().x, 1)
  near(report().y, 1)
  mouse.reset()
  // A confirmed batch, followed by a mixed batch with an isolated warp.
  const parts = (values) => values.map((movementX, i) => ({ movementX, movementY: 0, timeStamp: 201 + i }))
  mouse.observe({ timeStamp: 213, getCoalescedEvents: () => parts([14, 16, 14, 15, 14, 15]) })
  mouse.locked({ timeStamp: 213, movementX: 88, movementY: 0 })
  apply()
  near(report().x, 89)
  mouse.observe({ timeStamp: 224, getCoalescedEvents: () => parts([2, 732, 6]) })
  mouse.locked({ timeStamp: 224, movementX: 740, movementY: 0 })
  apply()
  near(report().x, 97)
  for (let i = 0; i < 90; i++) mouse.sample(9, 0, 230 + i)
  apply(0.094, 2.2 * radians)
  assert(report().peak <= 0.26601)
  mouse.reset()
  const prior = report().x
  apply()
  near(report().x, prior)
}
if (process.argv.includes('--input-only')) process.exit(0)
const apple = process.argv.includes('--webkit')
const browser = apple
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
  for (const drag of apple ? [true] : [false, true]) {
    const page = await browser.newPage({
      viewport: { width: 960, height: 720 },
      deviceScaleFactor: 1,
      offline: true,
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    if (drag)
      await page.addInitScript(() => {
        HTMLCanvasElement.prototype.requestPointerLock = undefined
      })
    await page.goto(pathToFileURL(resolve('dist/POOL-03.html')).href + '?qa&scene=threshold')
    await page.waitForFunction(() => window.info?.().count > 3, null, { timeout: 65000 })
    await page.locator('#start').click()
    await page.waitForFunction(
      (d) => info().mode === 'live' && (d ? document.body.classList.contains('dragging') : info().locked),
      drag
    )
    const pos = () => page.evaluate(() => info().pos)
    const wait = () => page.waitForTimeout(330)
    const send = async (data) =>
      page.evaluate(([mx, my, cx, cy, buttons]) => {
        engine.renderer.domElement.dispatchEvent(
          new MouseEvent('mousemove', {
            movementX: mx,
            movementY: my,
            clientX: cx,
            clientY: cy,
            buttons,
            bubbles: true,
          })
        )
      }, data)
    await wait()
    const from = await pos()
    if (drag) {
      await page.mouse.move(140, 206)
      await page.mouse.down()
      await page.mouse.move(206, 227, { steps: 8 })
      // Ignore the spurious OS movement field, keep the two client pixels.
      await send([730, -440, 208, 227, 1])
      await page.mouse.up()
      await wait()
      const to = await pos()
      near(from.yaw - to.yaw, 68 * radians, 0.001)
      near(from.pitch - to.pitch, 21 * radians, 0.001)
      for (const order of [
        ['left', 'right'],
        ['right', 'left'],
      ]) {
        for (const button of order) await page.mouse.down({ button })
        for (const button of order) await page.mouse.up({ button })
        await page.mouse.move(order[0] === 'left' ? 720 : 240, 313, { steps: 9 })
        await wait()
        near((await pos()).yaw, to.yaw, 0.0003)
        near(await page.evaluate(() => walker.zoomLevel()), 1, 0.02)
      }
      await page.evaluate(() => {
        walker.moveTo(0.685, 14.33, 0.071, -0.26)
        estate.reset()
        residents.reset()
      })
      await wait()
      await page.keyboard.press('x')
      await page.waitForFunction(() => handoff.framing() && handoff.report().prompt.includes('取出'))
      const held = await pos()
      await page.keyboard.down('e')
      await page.mouse.move(110, 431)
      await page.mouse.down()
      await page.mouse.move(721, 388, { steps: 22 })
      await page.mouse.up()
      await page.keyboard.up('e')
      await page.keyboard.down('w')
      await page.waitForTimeout(152)
      await page.keyboard.up('w')
      await page.waitForFunction(() => !handoff.framing())
      await wait()
      const away = await pos()
      near(away.yaw, held.yaw)
      near(away.pitch, held.pitch)
      console.log('Drag, overlapping buttons, locker close-up and walk-away passed')
    } else {
      for (const [x, y] of [
        [5, -1],
        [730, -440],
        [3, 0],
        [-585, 852],
        [6, 0],
        [0, 118],
        [4, -1],
      ])
        await send([x, y, 480, 360, 0])
      await wait()
      const to = await pos()
      near(from.yaw - to.yaw, 18 * radians, 0.0003)
      near(from.pitch - to.pitch, -2 * radians, 0.0003)
      // One trusted mouse packet from the original click to the far corner.
      await page.mouse.move(99, 108)
      await wait()
      near((await pos()).yaw, to.yaw, 0.0003)
      await page.mouse.move(206, 135, { steps: 14 })
      await wait()
      const turn = await pos()
      near(to.yaw - turn.yaw, 107 * radians, 0.001)
      near(to.pitch - turn.pitch, 27 * radians, 0.001)
      await page.mouse.down({ button: 'right' })
      await page.waitForFunction(() => walker.zoomLevel() > 1.5)
      await page.mouse.up({ button: 'right' })
      await page.waitForFunction(() => walker.zoomLevel() < 1.02)
      await page.keyboard.press('Escape')
      await page.waitForFunction(() => info().mode === 'paused')
      await page.locator('#resume').click()
      await wait()
      near((await pos()).yaw, turn.yaw, 0.0003)
      console.log('Pointer lock, recenter, small corrections, zoom and resume passed')
    }
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  await browser.close()
}
