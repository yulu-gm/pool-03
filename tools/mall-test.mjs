// Continuity at B1 and the mall's secondary story. The long navigation
// circuit lives in routes.mjs, so these tests also exercise real UI input.
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { chromium, webkit } from 'playwright-core'
import { parade, routeFree } from '../src/galleria/route.ts'
import { mallMapX, mallMapY, hitMall, mallMarks } from '../src/galleria/map.ts'
import { CX, CZ, mallShots, closingTake, floorTake, levelAt } from '../src/galleria/plan.ts'

const mobile = process.argv.includes('--mobile')
const safari = process.argv.includes('--webkit')
const out = process.env.PROOFS
const route = [
  [-17.4, 3.88],
  [-8, -15],
  [-12, -9],
  [-20, -10],
  [-21, 8],
  [0, 8],
  [15, 4],
  [13, -11],
  [21, 10],
  [-3.46, -7],
  [26, 1],
  [8.8, 14],
  [0, -11],
  [-4.9, 5.21],
  [18.1, -1],
]
for (const [x, z] of route) {
  const path = parade(),
    s = path.state
  path.call(48)
  for (let i = 0; i < 2520; i++) {
    const [a, b] = [s.x, s.z]
    path.tick(0.025, i < 1200 ? x : 16, i < 1200 ? 1.58 : 5.9, i < 1200 ? z : 0, i >= 1200, 1, i >= 1200)
    assert.ok(routeFree(a, b, s.x, s.z), 'Path intersects building')
    assert.ok(Math.hypot(a - s.x, b - s.z) <= 0.025 * 3.46, 'Float popped')
  }
  assert.ok(s.done, 'Could not follow the west parade route from ' + [x, z])
}
if (!mobile && !safari) {
  for (let i = 0; i < 127; i++) {
    const run = parade(),
      s = run.state
    run.call(33)
    const x = 22 * Math.sin(i * 5.61),
      z = 17 * Math.cos(i * 1.413)
    const dt = [0.013, 0.021, 0.037, 0.05][i % 4]
    for (let j = 0; j < 22 / dt; j++) run.tick(dt, x, 1.58, z, false, 1, false)
    run.summon()
    for (let j = 0; j < 50 / dt; j++) {
      const a = s.x,
        b = s.z
      run.tick(dt, 16, 6.5, 0, true, 1, true, j * dt < 9)
      assert.ok(routeFree(a, b, s.x, s.z), 'Obstructed closing run')
      if (s.done) break
    }
    assert.ok(s.done, 'Missed west exit after a call from ' + [x, z])
  }
}
const url = new URL(process.env.TARGET || pathToFileURL(resolve('dist/POOL-03.html')).href)
url.searchParams.set('qa', '1')
url.searchParams.set('scene', 'passage')
const browser = await (safari ? webkit : chromium).launch(
  safari
    ? { headless: true }
    : {
        channel: 'chrome',
        headless: true,
        args: [
          ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
          '--ignore-gpu-blocklist',
          '--enable-webgl',
          '--enable-unsafe-swiftshader',
          '--mute-audio',
        ],
      },
)
const errors = []
let p
try {
  const size = mobile ? { width: 390, height: 844 } : { width: 1024, height: 768 }
  p = await browser.newPage({ viewport: size, deviceScaleFactor: 1, hasTouch: mobile, isMobile: mobile })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(0, 650))
      console.log(errors.at(-1))
    }
  })
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message, e.stack?.slice(0, 490))
  })
  const snap = async (name) =>
    out &&
    p.screenshot({
      path: resolve(out, (mobile ? 'mobile-' : safari ? 'webkit-' : 'desktop-') + name + '.jpg'),
      quality: 93,
    })
  const wait = (cb, timeout = 15000) => p.waitForFunction(cb, null, { timeout })
  const moveTo = (pose) => p.evaluate((a) => window.walker.moveTo(...a), pose)
  const at = (x, z, yaw, pitch = 0, f = 0) => moveTo([CX + x, CZ + z, yaw, pitch, f])
  const click = (loc) => (mobile ? loc.tap() : loc.click())
  const use = async () => (mobile ? click(p.locator('#use')) : p.keyboard.press('x'))
  const choose = async (id, val) =>
    p.evaluate(
      ([id, v]) => {
        const s = document.getElementById(id)
        s.value = v
        s.dispatchEvent(new Event('change'))
      },
      [id, val],
    )
  await p.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 95000 })
  await wait(() => window.info?.().count > 2, 66000)
  assert.equal(await p.locator('#picture').inputValue(), 'tape')
  assert.equal(await p.locator('#steady').inputValue(), '2')
  await snap('intro')
  // Inspect the surface, not the HUD. The rear of the arcade used to
  // fall outside the garage visibility volume, even with valid collision.
  const survey = await p.evaluate(
    (poses) => {
      const test = document.createElement('canvas')
      test.width = 60
      test.height = 45
      const c = test.getContext('2d', { willReadFrequently: true })
      return poses.map(([x, z, yaw, pitch, floor]) => {
        const pose = [x, 1.58 + floor, z, yaw, pitch, 0, 66, 0, 0]
        for (let i = 0; i < 4; i++) shotFrame(pose, 12 + i * 0.1, 0.1)
        c.drawImage(engine.renderer.domElement, 0, 0, 60, 45)
        const px = c.getImageData(0, 0, 60, 45).data
        let sum = 0,
          peak = 0
        for (let i = 0; i < px.length; i += 4) {
          const l = px[i] * 0.26 + px[i + 1] * 0.59 + px[i + 2] * 0.15
          sum += l
          peak = Math.max(l, peak)
        }
        return [
          x,
          z,
          engine.mall.scene.visible,
          engine.renderer.info.render.triangles,
          Math.round(sum / 2700),
          Math.round(peak),
        ]
      })
    },
    [
      ...mallShots,
      closingTake.camera,
      [CX + 6.97, CZ + 15.37, 1.63, -0.212, 0],
      [CX + 7.18, CZ + 19.12, 0.754, -0.162, 0],
      [CX + 7.292, CZ - 19.3, -0.39, -0.29, 0],
      [CX - 7.98, CZ - 18.98, -0.46, -0.02, 0],
      [CX + 35.57, CZ + 10.68, 1.276, 0.021, 0],
      [CX + 8.18, CZ - 17.07, 2.84, -0.037, 1],
      [CX + 26.8, CZ, -1.57, 0.05, 1],
      [CX - 34.97, CZ + 1.44, Math.PI, 0, 0],
    ].map(([x, z, yaw, pitch, f]) => [x, z, yaw, pitch, levelAt(x, z, f)]),
  )
  await p.evaluate(() => resumeFrames())
  for (const point of survey)
    assert.ok(point[2] && point[3] > 900 && point[4] > 5 && point[5] > 38, 'Blank room at ' + point)
  console.log(survey.length, 'lit camera positions')
  await p.waitForTimeout(220)
  if (mobile) await p.touchscreen.tap(184, 414)
  else await p.mouse.click(380, 358)
  await wait(() => info().mode === 'live')
  if (mobile && !safari) {
    const c = await p.context().newCDPSession(p)
    const finger = (type, touchPoints) => c.send('Input.dispatchTouchEvent', { type, touchPoints })
    await finger('touchStart', [{ id: 1, x: 77, y: 643 }])
    await finger('touchMove', [{ id: 1, x: 77, y: 567 }])
    await wait(() => walker.position().x > 63)
    await finger('touchEnd', [])
  } else {
    await p.keyboard.down('w')
    await wait(() => walker.position().x > 63)
    await p.keyboard.up('w')
  }
  assert.equal(await p.evaluate(() => walker.position().zone), 'B1 · 商场联络道')
  await wait(() => tidal.state().arrival === 0)
  await at(-20.11, 3.984, -1.337, 0.045)
  await wait(() => tidal.state().arrival > 0.24)
  await snap('dark')
  await wait(() => tidal.state().arrival > 2.345)
  await snap('east-on')
  await wait(() => tidal.state().arrival > 7.71)
  await snap('lamps')
  await p.keyboard.press('Tab')
  await wait(() => document.getElementById('journal').open)
  const tabs = p.locator('#deck-tabs button')
  assert.equal(await tabs.nth(3).getAttribute('aria-pressed'), 'true')
  assert.ok(
    await p.evaluate(
      () =>
        document.getElementById('journal').scrollWidth <= document.getElementById('journal').clientWidth + 2,
    ),
  )
  await snap('map')
  const map = p.locator('#blueprint')
  for (const [x, z, f, name, n] of mallMarks)
    assert.equal(hitMall(mallMapX(CX + x), mallMapY(CZ + z, f)), n, 'Unreachable bookmark ' + name)
  const jumpTo = async (stop) => {
    const [x, z, f] = mallMarks.find((a) => a[4] === stop)
    const box = await map.boundingBox()
    const position = { x: (mallMapX(CX + x) * box.width) / 918, y: (mallMapY(CZ + z, f) * box.height) / 1260 }
    if (mobile) await map.tap({ position })
    else await map.click({ position })
    const entry = mallShots[stop - 28]
    await p.waitForFunction(
      ([x, z]) => info().mode === 'live' && Math.hypot(info().pos.x - x, info().pos.z - z) < 0.04,
      entry,
      { timeout: 9000 },
    )
    await wait(() => info().pos.water === 0 && Math.abs(info().pose.y - info().pos.y - 1.587) < 0.13)
  }
  for (const stop of [37, 38, 39]) {
    await jumpTo(stop)
    await p.waitForTimeout(483)
    await snap(['market', 'escalator', 'mannequins'][stop - 37])
    if (stop === 37) {
      await at(-32.42, 29.28, -0.012, 0.214)
      await wait(() => document.getElementById('subtitle').textContent.includes('便携电话'))
      await at(-32.42, 29.22, Math.PI, 0.16)
      await wait(() => !document.getElementById('subtitle').textContent.includes('便携电话'))
    }
    await p.keyboard.press('Tab')
    await wait(() => document.getElementById('journal').open)
  }
  await jumpTo(31)
  await wait(() => info().mode === 'live' && info().pos.zone === '潮汐广场 · 冲印店')
  const photo = await p.evaluate(() => info().pos)
  assert.ok(Math.hypot(photo.x - mallShots[3][0], photo.z - mallShots[3][1]) < 0.03, 'Map missed photo desk')
  await wait(() => tidal.label() === '打开看样灯箱')
  const stage = await p.evaluate(() => handoff.current().stage)
  await at(-4.366, -1.938, -Math.PI / 2, 0.073)
  await wait(() => tidal.framed())
  await wait(() => JSON.parse(localStorage.getItem('pool03.reel.2') || '{}')?.supplement?.location === 28)
  const storage = await p.evaluate(
    () => JSON.parse(localStorage.getItem('pool03.reel.2')).entries.filter(Boolean).length,
  )
  assert.equal(storage, 0, 'Supplement used a main-story slot')
  // Direct entry to the contact sheet and the ticket booth must frame
  // each switch closely enough to operate without a corrective step.
  await moveTo(mallShots[3])
  await wait(() => tidal.label() === '打开看样灯箱')
  await use()
  await wait(() => tidal.state().proof && document.getElementById('subtitle').textContent.includes('默瑟'))
  await snap('proof')
  await wait(() => document.getElementById('subtitle').textContent.includes('冲印于 7 月 16 日'))
  await snap('receipt')
  await choose('subtitles', 'off')
  await wait(() => document.getElementById('subtitle').hidden)
  await choose('subtitles', 'all')
  await at(-12, -1.74, -1.62, 0.108)
  await wait(() => tidal.state().distance > 1.2)
  await snap('hall')
  const move = await p.evaluate(() => tidal.state())
  await choose('residents', '0')
  await wait(() => !engine.mall.actor.base.visible)
  await p.waitForTimeout(340)
  assert.equal(await p.evaluate(() => tidal.state().mode), 0)
  await at(7.33, -19.36, -0.31, -0.279)
  await wait(() => tidal.label() === '放下唱针')
  await use()
  await wait(() => tidal.state().record > 1.1)
  await snap('disc')
  await wait(() => tidal.state().record > 8.238 && tidal.state().outage > 0.948)
  await snap('fault')
  await use()
  await wait(() => tidal.state().record < 0 && tidal.state().outage < 0.004)
  await choose('residents', '1')
  await moveTo(mallShots[2])
  await wait(() => tidal.label() === '启动放映机')
  await snap('switch')
  await use()
  await wait(() => tidal.state().queued)
  await at(26.778, 0, -Math.PI / 2, 0.02, 1)
  await wait(() => tidal.state().film > 0.65)
  await snap('card')
  await wait(() => tidal.state().film > 5.11)
  await snap('reel')
  const f = await p.evaluate(() => [performance.now(), info().count])
  await wait(() => tidal.state().film > 9.6, 38000)
  const fps = await p.evaluate(
    ([ms, n]) => Math.round((1000 * (info().count - n)) / (performance.now() - ms)),
    f,
  )
  await wait(() => tidal.state().closing, 45000)
  await snap('end')
  await wait(() => tidal.state().film < 0 && tidal.state().outage > 0.99)
  assert.equal(await p.evaluate(() => tidal.state().released), false)
  await at(16.58, -0.44, 1.415, -0.364, 1)
  await wait(() => tidal.state().released && tidal.state().velocity > 0.2)
  await snap('crossing')
  await wait(() => tidal.state().done, 48000)
  await at(-21.18, 4, -1.572, 0.235)
  await wait(() => tidal.state().velocity < 0.012)
  await p.waitForTimeout(620)
  await snap('return')
  await at(-23.96, 4, Math.PI, 0)
  await wait(() => document.getElementById('subtitle').textContent.includes('净高'))
  await snap('door')
  await at(-28.68, 3.9, Math.PI / 2)
  await wait(() => tidal.state().receiver >= 1.624)
  await at(-35.52, 3.56, Math.PI / 2, 0.095)
  await wait(() => tidal.state().receiver > 1.82)
  await wait(() => document.getElementById('subtitle').textContent.includes('已拆线'))
  await snap('phone')
  await wait(() => tidal.state().receiver > 3.71)
  assert.ok(await p.evaluate(() => audioStage.status().signals.includes('lcd')), 'Return line did not sound')
  await at(-44.81, 0, Math.PI / 2)
  await wait(() => !tidal.state().proof && !tidal.state().closing)
  assert.equal(await p.evaluate(() => handoff.current().stage), stage)
  // The shareable take starts paused, then the figure rolls on its
  // own wheels. The camera belongs to the user throughout the shot.
  for (const scene of ['giant', 'lastcall', 'blackout']) {
    url.searchParams.set('scene', scene)
    await p.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 95000 })
    await wait(() => window.info?.().count > 4, 66000)
    assert.equal(await p.locator('#picture').inputValue(), 'tape')
    if (mobile) await p.touchscreen.tap(184, 414)
    else await p.mouse.click(380, 358)
    await wait(() => info().mode === 'live')
    if (scene === 'lastcall' || scene === 'giant') {
      const entry = scene === 'lastcall' ? closingTake.camera : floorTake.camera
      await wait(() => tidal.state().distance > 3.2, 30000)
      await wait(() => tidal.state().distance > 7.42 && tidal.state().velocity < 0.001, 22000)
      const [float, operator] = await p.evaluate(() => [tidal.state(), walker.position()])
      assert.equal(float.deck, entry[4])
      assert.equal(operator.deck, entry[4])
      assert.ok(operator.travel < 0.01 && Math.abs(operator.yaw - entry[2]) < 0.03)
      assert.ok(!float.closing && float.height === entry[4] * 5.2 && float.distance < 10.31)
      const [wheels, offset] = await p.evaluate(() => {
        const { tyres, drape } = engine.mall.actor
        return [tyres.map((w) => w.rotation.x), drape.offset.toArray()]
      })
      assert.ok(
        wheels.every((n) => Number.isFinite(n) && Math.abs(n) > 55),
        'Castors did not roll',
      )
      assert.ok(
        offset.every((n) => Number.isFinite(n) && Math.abs(n) < 0.045),
        'Unstable paper motion',
      )
    } else {
      await wait(() => tidal.state().outage > 0.997)
      assert.equal(await p.evaluate(() => tidal.state().closing), false)
    }
    await snap(scene)
  }
  assert.deepEqual(errors, [])
  console.log(
    'Pass',
    mobile ? 'touch' : safari ? 'WebKit' : 'desktop',
    'film fps',
    fps,
    'first travel',
    move.distance.toFixed(2),
    'm, archive and return verified',
  )
} catch (e) {
  if (p) {
    console.error(
      await p.evaluate(() => ({
        p: window.info?.().pos,
        mode: window.info?.().mode,
        s: window.tidal?.state(),
        label: window.tidal?.label(),
        sub: document.getElementById('subtitle')?.textContent,
      })),
    )
    if (out) await p.screenshot({ path: resolve(out, 'failed' + (mobile ? 'm' : '') + '.jpg') })
  }
  throw e
} finally {
  await browser.close()
}
