// Fault paths have a different fixture from the continuous route. Bring the old
// six-frame save into the real player, interrupt a reel, then replay a call.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { mkdirSync, writeFileSync } from 'node:fs'
const url = process.env.TARGET || pathToFileURL(resolve('dist/POOL-03.html')).href + '?qa'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: [
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--enable-unsafe-swiftshader',
    ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
  ],
  ...(process.env.BROWSER_PROXY ? { proxy: { server: process.env.BROWSER_PROXY } } : {}),
})
try {
  const p = await browser.newPage({ viewport: { width: 800, height: 600 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 250)))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 250))
  })
  await p.addInitScript(() => {
    const v1 = 'pool03.nightshift.1'
    if (localStorage.getItem(v1)) return
    const jpg = document.createElement('canvas').toDataURL('image/jpeg')
    localStorage.setItem(
      v1,
      JSON.stringify({
        stage: 6,
        version: 1,
        open: true,
        power: true,
        arrived: true,
        trail: [[0, 0.8, 14.3, 1, 0, 0, 0, 1, 0, 0, 0, 0.818, 1.52, 14.3, -0.21, 0, 1, 1]],
        stills: [null, ...Array.from({ length: 6 }, (_, i) => ({ stamp: '00:00:1' + (i + 1), jpg }))],
      })
    )
  })
  const ready = () =>
    p.waitForFunction(() => window.handoff && window.info?.().count > 2, null, { timeout: 45000 })
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 75000 })
  await ready()
  assert.deepEqual(
    await p.evaluate(() => {
      const { stage, stills, line } = handoff.current()
      return [
        stage,
        line,
        stills[6],
        stills[11]?.stamp,
        handoff.report().evidence,
        estate.report().raised,
        estate.report().on,
      ]
    }),
    [5, 2, null, '00:00:16', 6, 1, true]
  )
  const run = await p.evaluate(() => {
    let t = 2
    const dt = 1 / 30
    function wait(s, moving = false) {
      for (let i = 0; i < s / dt; i++) {
        t += dt
        estate.tick(t, dt)
        handoff.tick(t, dt, t, moving)
        residents.tick(t, dt, 0, estate.events)
        const v = handoff.view(walker.pose(4 / 3), 4 / 3)
        if (i % 6 === 0 || i + 1 >= s / dt) {
          shotFrame(
            [v.x, v.y + estate.offset(), v.z, v.yaw, v.pitch, v.roll, v.fov, walker.position().wet, 0],
            t,
            dt
          )
          handoff.expose(dt)
        }
      }
    }
    function move(...args) {
      handoff.interrupt()
      walker.moveTo(...args)
      estate.reset()
      residents.reset()
      wait(0.42)
    }
    function use(action) {
      if (handoff.label() !== action)
        throw Error(
          'Expected ' + action + ', got ' + handoff.label() + ' ' + JSON.stringify(handoff.report())
        )
      handoff.act()
    }
    move(24.637, -54.127, 0.352, -0.083)
    use('回放机内录像')
    wait(2.06)
    const running = engine.review.state().started > 0
    wait(0.72, true)
    const stopped = [handoff.report().stage, engine.review.state().started, handoff.report().looking]
    // Isolate the V02 corroboration and dropped handsets without overwriting
    // the previous-version fixture stored in its own slot.
    const s = handoff.current()
    s.stage = 3
    s.line = 0
    move(41.1, 17.73, Math.PI / 2, -0.17)
    use('关闭蒸汽阀')
    wait(2.53)
    move(41, 18.504, Math.PI / 2, -0.16)
    use('查看检修牌')
    wait(1.61)
    const service = [s.steam, !!(s.seen & 128)]
    move(25.07, 35.48, 1.512, -0.118)
    use('按响前台铃')
    wait(5.56)
    use('接听总机电话')
    wait(2.48)
    wait(1.33, true)
    const hungUp = [s.line, engine.objects.casework.state().offHook]
    use('接听总机电话')
    wait(8.38)
    use('翻看值班簿')
    wait(0.32)
    wait(1.16, true)
    const blurred = [s.stage, s.line]
    use('翻看值班簿')
    wait(1.4)
    const read = s.stage
    handoff.reset()
    const home = walker.position().zone
    wait(1.59)
    const fresh = estate.report()
    return {
      running,
      stopped,
      service,
      hungUp,
      blurred,
      read,
      home,
      clean: [fresh.steam, fresh.raised, fresh.on, fresh.reader.current, handoff.report().lifting > 0.9],
    }
  })
  console.log(run)
  assert.deepEqual(run, {
    running: true,
    stopped: [5, -1, false],
    service: [true, true],
    hungUp: [1, 0],
    blurred: [3, 2],
    read: 4,
    home: '03 号池',
    clean: [1, 0, false, -1, true],
  })
  await p.reload({ waitUntil: 'domcontentloaded' })
  await ready()
  assert.deepEqual(await p.evaluate(() => [handoff.report().stage, handoff.report().evidence]), [0, 0])
  // Simulate closing the tab at the moment the tripod reaches tape end.
  // The hand must finish ejecting 04 before the tag can be collected.
  const setStage = async (n) => {
    await p.evaluate((stage) => {
      const f = handoff.current()
      Object.assign(f, { stage, masterTaken: false, line: 2, power: true, open: true, arrived: true })
      localStorage.setItem('pool03.nightshift.2', JSON.stringify(f))
    }, n)
    await p.reload({ waitUntil: 'domcontentloaded' })
    await ready()
  }
  await setStage(6)
  const take = await p.evaluate(() => {
    let time = 33
    const run = (duration) => {
      for (let i = 0; i < duration * 30; i++) {
        time += 1 / 30
        estate.tick(time, 1 / 30)
        handoff.tick(time, 1 / 30, time, false)
        const v = handoff.view(walker.pose(4 / 3), 4 / 3)
        if (i % 4 === 0) {
          shotFrame([v.x, v.y, v.z, v.yaw, v.pitch, v.roll, v.fov, walker.position().wet, 0], time, 1 / 30)
        }
        handoff.expose(1 / 30)
      }
    }
    const move = (...target) => {
      handoff.interrupt()
      walker.moveTo(...target)
      estate.reset()
      run(0.46)
    }
    const tag = [26.435, -53.527, 2.232, -0.83]
    move(...tag)
    const early = handoff.label()
    const start = () => {
      move(...handoff.approach())
      const prompt = handoff.label()
      handoff.act()
      return prompt
    }
    const first = start()
    run(1.154)
    move(...tag)
    const during = [handoff.report().masterTaken, handoff.label()]
    const second = start()
    run(2.87)
    const completed = [handoff.report().masterTaken, !!handoff.current().stills[16]]
    const photo = engine.renderer.domElement.toDataURL('image/jpeg', 0.957)
    move(...tag)
    return { early, first, during, second, completed, photo, late: handoff.label() }
  })
  if (process.env.BUCKET) {
    mkdirSync(process.env.BUCKET, { recursive: true })
    writeFileSync(
      resolve(process.env.BUCKET, 'cassette.jpg'),
      Buffer.from(take.photo.split(',')[1], 'base64')
    )
  }
  assert.notEqual(take.early, '取下红绳铜牌')
  assert.equal(take.first, '取出 04 机原带')
  assert.equal(take.during[0], false)
  assert.notEqual(take.during[1], '取下红绳铜牌')
  assert.equal(take.second, take.first)
  assert.deepEqual(take.completed, [true, true])
  assert.equal(take.late, '取下红绳铜牌')
  await p.reload({ waitUntil: 'domcontentloaded' })
  await ready()
  assert.equal(await p.evaluate(() => handoff.report().masterTaken), true)
  await setStage(8)
  const repeat = await p.evaluate(() => {
    handoff.interrupt()
    walker.moveTo(24.776, 36.278, 1.706, -0.26)
    estate.reset()
    const prompt = handoff.label()
    handoff.act()
    let stamp = 0
    for (let i = 0; i < 327; i++) {
      estate.tick(20 + i / 30, 1 / 30)
      handoff.tick(20 + i / 30, 1 / 30, i / 30, false)
      stamp = Math.max(stamp, handoff.report().stamp)
    }
    const s = handoff.report()
    return [prompt, s.stage, s.masterTaken, s.detail, stamp]
  })
  assert.deepEqual(repeat, ['复看签收回执', 8, true, null, 0])
  console.log('Interrupted eject, safe return, durable master, and closed-line receipt replay passed')
  assert.deepEqual(errors, [])
  console.log('Save migration, interrupted playback, V02, phone, book and fresh dispatch passed')
} finally {
  await browser.close()
}
