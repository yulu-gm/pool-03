// Visit every handover point with the same capsule and yaw motor as
// normal play. No checkpoints, coordinate jumps or direct stage changes.
// Render sparsely away from close-ups. Separate real-time story tests
// exercise input, sound, reloads, HUD, downloads and touch.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { itinerary } from '../src/walksheet.ts'
import { mkdirSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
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
})
try {
  for (const quick of [false, true]) {
    const dir = (process.env.BUCKET || 'checks/itinerary') + (quick ? '-fast' : '')
    mkdirSync(dir, { recursive: true })
    const save = (k, v) => writeFileSync(dir + '/' + k + '.jpg', Buffer.from(v, 'base64'))
    const p = await browser.newPage({ viewport: { width: 824, height: 618 } })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message.slice(0, 300)))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 300))
    })
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 })
    await p.waitForFunction(() => window.info?.().count > 2)
    const walk = await p.evaluate(
      ({ paths, quick }) => {
        const { PI, cos, sin, hypot, abs, atan2, min, max } = Math
        let t = 1.91,
          dt = 1 / 30,
          lastDraw = -5
        let current = walker.position()
        let pitch = current.pitch,
          heading = current.yaw
        const a0 = heading,
          start = t
        let moments = {},
          screen = ''
        const seen = {},
          named = [],
          flags = []
        const angle = (a) => atan2(sin(a), cos(a))
        const clamp = (n, a, b) => min(b, max(a, n))
        function step(forward = 0, right = 0, aim = heading, tilt = pitch) {
          const yaw = clamp(angle(aim - heading), -2.369 * dt, 2.369 * dt)
          const up = clamp(tilt - pitch, -1.282 * dt, 1.282 * dt)
          walker.look(-yaw / 0.00204, -up / 0.00204)
          heading += yaw
          pitch += up
          t += dt
          walker.step(dt, { forward, right, turn: 0, tilt: 0, fast: quick, crouch: false, zoom: false })
          estate.tick(t, dt)
          handoff.tick(t, dt, t - start, Math.hypot(forward, right) > 0.09)
          residents.tick(t, dt, 0, estate.events)
          current = walker.position()
          const live = handoff.view(walker.pose(4 / 3), 4 / 3)
          const arr = [
            live.x,
            live.y + estate.offset(),
            live.z,
            live.yaw,
            live.pitch,
            live.roll,
            live.fov,
            current.wet,
            0,
          ]
          const cam = engine.camera
          cam.position.set(...arr.slice(0, 3))
          cam.rotation.set(live.pitch, live.yaw, live.roll)
          cam.updateMatrixWorld()
          const spot = residents.subject(cam),
            stamp = residents.state().region + '-' + spot
          handoff.witness(spot)
          if (spot >= 0) {
            const v = (seen[stamp] ??= { first: t, last: t, held: 0, samples: 0 })
            v.held += dt
            v.last = t
            if (v.samples < 3 && t - v.first > v.samples * 1.7 + 0.18) {
              screen = stamp + '-' + v.samples
              v.samples++
            }
          }
          if (
            t - lastDraw >
              (handoff.report().stage === 4 && current.zone === '00 号池'
                ? 0.073
                : handoff.report().looking || handoff.report().detail
                  ? 0.184
                  : 0.94) ||
            screen
          ) {
            const d = t - lastDraw
            shotFrame(arr, t, d)
            handoff.expose(min(0.094, d))
            lastDraw = t
            if (screen) {
              moments[screen] = engine.renderer.domElement.toDataURL('image/jpeg', 0.925).split(',')[1]
              screen = ''
            }
          }
        }
        function wait(s, angle = heading, tilt = pitch) {
          for (let i = 0; i < s / dt; i++) step(0, 0, angle, tilt)
        }
        function reach(x, z) {
          let best = 999,
            hold = 0
          for (let t = 0; t < 3200; t++) {
            const dx = x - current.x,
              dz = z - current.z,
              d = hypot(dx, dz)
            if (d < 0.166) return
            if (d < best - 0.005) {
              hold = 0
              best = d
            } else hold++
            if (hold > 150) break
            const aim = atan2(-dx, -dz),
              delta = angle(aim - current.yaw)
            const move = clamp(1 - abs(delta) * 0.714, 0.0, 1) * min(1, d / 0.53)
            step(move * cos(delta), (-move * sin(delta)) / 0.89, aim, -0.111)
          }
          throw Error('blocked on walk to ' + x + ' ' + z)
        }
        function go(i) {
          const path = paths[i]
          for (const [x, z] of path) reach(x, z)
          named.push([i, current.x.toFixed(2), current.z.toFixed(2), current.zone, t.toFixed(2)])
        }
        function record(key) {
          screen = key
          step()
        }
        function interact(text) {
          if (!handoff.label().includes(text)) throw Error(text + ' missed, found ' + handoff.label())
          flags.push([text, t.toFixed(2)])
          handoff.act()
          step()
        }
        try {
          wait(1.53, a0 + PI, -0.104)
          record('sign')
          go(0)
          wait(0.96, 0, -0.324)
          record('locker')
          interact('拉开')
          wait(0.897)
          record('tag')
          wait(1.68)
          record('video')
          interact('取出')
          wait(1.62)
          record('slip')
          go(1)
          wait(0.88, 0, 0.031)
          record('gate')
          interact('升起')
          wait(3.15)
          go(2)
          wait(0.48, 0, -0.161)
          record('switch')
          interact('接通')
          wait(0.92)
          go(3)
          wait(0.65, 0, -0.045)
          record('table')
          interact('回放 17')
          wait(1.36)
          record('old-telephone')
          wait(6.682)
          record('old-pillar')
          wait(10.542)
          record('old-bell')
          wait(6.66)
          record('crt')
          interact('离开电视')
          wait(0.95)
          go(4)
          wait(1.41, PI / 2, -0.114)
          record('desk')
          interact('按响')
          wait(5.91)
          record('desk-key')
          interact('接听')
          wait(4.163)
          record('phone')
          wait(4.43)
          interact('值班簿')
          wait(1.34)
          record('paper')
          wait(4.242)
          reach(...paths[5][1])
          wait(1.03, -PI / 2, -0.086)
          record('hall')
          interact('呼叫')
          wait(2.193)
          reach(...paths[5][2])
          wait(0.436)
          interact('前往 00')
          wait(7.31)
          go(6)
          wait(0.46, PI / 2, -0.056)
          record('view')
          wait(1.63, -PI / 2, 0.329)
          record('turn')
          interact('对照')
          wait(1.362)
          record('clock')
          wait(1.62)
          go(7)
          wait(0.815, 1.335, -0.256)
          record('tripod')
          interact('回放机内')
          wait(7.22)
          record('lcd')
          wait(3.24)
          record('backwash')
          wait(3.64)
          record('brass')
          wait(7.14)
          record('lost')
          if (handoff.report().stage !== 6) throw Error('Original did not play')
          interact('放下')
          wait(2.47)
          record('original')
          wait(2.133)
          wait(2.171, -PI + 0.32, -0.467)
          record('again')
          wait(1.263, -PI + 0.32, -0.417)
          record('reprise')
          go(8)
          wait(1.142, 2.32, -0.767)
          record('caught')
          interact('取下')
          wait(2.66)
          record('badge')
          wait(3.879)
          for (const c of paths[9].slice(0, -1)) reach(...c)
          wait(0.734, -PI / 2, -0.118)
          interact('呼叫')
          wait(2.193)
          reach(...paths[9][4])
          wait(0.463)
          interact('返回 05')
          wait(7.31)
          go(10)
          wait(0.981, 1.57, -0.216)
          record('return')
          interact('交还')
          wait(1.161)
          record('live')
          wait(2.718)
          wait(1.18)
          record('returning')
          wait(4.374)
          record('stamp')
          wait(2.18)
          record('receipt')
          wait(4.577)
          record('blue')
          wait(4.173)
          record('empty')
          if (handoff.report().stage !== 8) throw Error('Ending failed')
        } catch (e) {
          record('fault')
          return { fault: e.message, h: handoff.report(), p: current, flags, seen, named, moments }
        }
        return { flags, seen, named, moments, h: handoff.report(), p: current }
      },
      { paths: itinerary, quick }
    )
    for (const [k, v] of Object.entries(walk.moments)) save(k, v)
    delete walk.moments
    writeFileSync(dir + '/report.json', JSON.stringify(walk, null, 2))
    if (walk.fault) throw Error(walk.fault)
    assert.equal(walk.h.stage, 8)
    assert.equal(walk.h.evidence, 16)
    assert.ok(walk.p.travel > 315 && walk.p.travel < 354)
    assert.ok(walk.seen['hotel-3'].held > 1)
    assert.ok(walk.flags.length === 18)
    assert.deepEqual(errors, [])
    console.log(
      quick ? 'Brisk walk' : 'Normal walk',
      walk.p.travel.toFixed(1) + ' m',
      walk.flags.length,
      'interactions',
      walk.h.evidence,
      'photographs',
      Object.keys(walk.seen)
    )
    await p.close()
  }
} finally {
  await browser.close()
}
