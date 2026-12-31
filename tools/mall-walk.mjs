// Continuous run with no viewpoint jumps. A fast operator can leave
// the cinema, reach the phone and exit before the lift finishes its trip.
import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const url = new URL(process.env.TARGET || pathToFileURL(resolve('dist/POOL-03.html')).href)
url.searchParams.set('qa', '1')
url.searchParams.set('scene', 'passage')
const b = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: [
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--enable-unsafe-swiftshader',
    ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
    '--mute-audio',
  ],
})
try {
  for (const fast of [false, true])
    for (const mode of [1, 2, 0]) {
      const p = await b.newPage({ viewport: { width: 640, height: 480 } })
      const errors = []
      p.on('pageerror', (err) => errors.push(err.message))
      await p.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 75000 })
      await p.waitForFunction(() => window.info?.().count > 2, null, { timeout: 75000 })
      let result = await p.evaluate(
        ({ fast, mode }) => {
          tidal.configure(mode)
          const { sin, cos, PI, abs, max, min, atan2, hypot } = Math,
            dt = 1 / 30
          let curr = walker.position(),
            heading = curr.yaw,
            pitch = curr.pitch,
            log = [],
            time = 0
          let near = 100,
            seen = 0,
            last = 0,
            vmax = 0,
            triggers = []
          const clamp = (x, n, m) => max(n, min(m, x))
          const wrap = (x) => atan2(sin(x), cos(x))
          const point = () => [+(curr.x - 106).toFixed(2), +(curr.z + 9).toFixed(2), curr.deck]
          const trace = (s) => {
            const f = tidal.state()
            log.push([
              s,
              Math.round(time),
              point(),
              [+f.x.toFixed(2), +f.z.toFixed(2), f.deck],
              f.transfer,
              f.done,
              f.released,
              f.receiver,
            ])
          }
          function step(a = heading, b = pitch, forward = 0, right = 0) {
            const d = clamp(wrap(a - heading), -dt * 2.81, dt * 2.81),
              l = clamp(b - pitch, -dt * 1.48, dt * 1.48)
            heading += d
            pitch += l
            walker.look(-d / walker.lookScale(), -l / walker.lookScale())
            walker.step(dt, { forward, right, turn: 0, tilt: 0, fast, crouch: false, zoom: false })
            time += dt
            estate.tick(time, dt)
            handoff.tick(time, dt, time, hypot(forward, right) > 0.09)
            tidal.tick(dt)
            if (abs(curr.y - walker.position().y) > 0.071) throw Error('drop')
            curr = walker.position()
            const f = tidal.state()
            if (f.deck === curr.deck) near = min(near, hypot(f.x + 106 - curr.x, f.z - 9 - curr.z))
            const pose = walker.pose(4 / 3),
              cam = engine.camera
            cam.position.set(pose.x, pose.y, pose.z)
            cam.rotation.set(pose.pitch, pose.yaw, pose.roll)
            cam.updateMatrixWorld()
            if (f.visible) seen += dt
            if (f.transfer !== last) triggers.push([Math.round(time), f.transfer])
            last = f.transfer
            vmax = max(vmax, f.velocity)
          }
          function hold(t, a = heading, b = pitch) {
            for (let n = 0; n < t / dt; n++) step(a, b)
          }
          function reach(u, v) {
            let best = 1000,
              held = 0
            for (let i = 0; i < 3200; i++) {
              const x = u + 106 - curr.x,
                z = v - 9 - curr.z,
                d = hypot(x, z)
              if (d < 0.127) return
              if (d < best - 0.005) {
                held = 0
                best = d
              } else held++
              if (held > 110) break
              const a = atan2(-x, -z),
                delta = wrap(a - curr.yaw)
              const m = clamp(1 - abs(delta) * 0.71, 0, 1) * min(1, d / 0.58)
              step(a, -0.107, m * cos(delta), (-m * sin(delta)) / 0.89)
            }
            throw Error('blocked ' + [u, v])
          }
          const go = (...pts) => pts.forEach((pt) => reach(...pt))
          function use(key, a, t, b = -0.21) {
            hold(1.51, a, b)
            trace(key)
            if (!tidal.label().includes(key) || !tidal.act()) throw Error('Missing ' + key)
            hold(t)
          }
          let error = ''
          try {
            go([-35.73, 0], [-35.73, 4], [-20.21, 4])
            hold(7.87, -1.365, 0.086)
            trace('came on')
            go([-17.52, 4], [-17.43, -3.45], [-20.73, -4], [-20.73, -11.44], [-8.8, -11.5], [-8.8, -15.38])
            use('灯箱', 0, 13.22)
            go([-8.8, -11.72], [8.81, -11.72], [8.81, -15.25], [7.37, -15.25], [7.37, -19.43])
            use('唱针', -0.33, 12.91)
            go(
              [7.37, -15.23],
              [8.8, -15.23],
              [8.8, -11.98],
              [-6.26, -11.98],
              [-6.26, -7.62],
              [-4.58, -7.62],
              [-4.58, -4.41],
              [-17.58, -4.41]
            )
            trace('up')
            go([-17.58, -11.54], [19.2, -11.54], [19.2, -8.4], [23.35, -8.4], [22.98, -3.21], [22.98, 0])
            use('放映', -PI / 2, 0.387)
            go([22.98, -5.93], [24.15, -9.36], [26.74, -9.36], [26.74, 0])
            hold(27, -PI / 2, 0.082)
            trace('blackout')
            if (!tidal.state().closing) throw Error('No film')
            go([26.74, 9.36], [19.39, 9.22], [17.84, 8.92], [17.84, 5.29])
            hold(1.3, 1.72, -0.27)
            trace('eastern stair')
            go(
              [4.31, 5.29],
              [4.31, 7.23],
              [0.22, 7.1],
              [-5.624, 7.16],
              [-6.29, 5.71],
              [-5.51, 2.41],
              [-14, 2.28],
              [-18.03, 2.46],
              [-20.34, 4],
              [-28.47, 4],
              [-35.67, 3.681]
            )
            hold(5, PI / 2, 0.138)
            trace('phone')
            if (tidal.state().receiver < 3.72) throw Error('No phone')
            go([-35.67, 0.01], [-45.047, 0.01])
            trace('B1')
          } catch (e) {
            trace('failed')
            error = e.message
          }
          return { error, mode, fast, log, near, seen, triggers, vmax, time, travel: curr.travel }
        },
        { fast, mode }
      )
      assert.deepEqual(errors, [])
      assert.equal(result.error, '', JSON.stringify(result))
      assert.ok(result.travel > 300 && result.travel < 355)
      assert.equal(result.log.at(-1)[0], 'B1')
      assert.ok(result.near > 1.13, 'Operator walked into the float')
      if (mode) {
        assert.ok(
          result.triggers.some(([, phase]) => phase === 5),
          'Lift never ran'
        )
        assert.ok(result.seen > 6 && result.vmax > 2.3, 'No encounter during walk')
      } else assert.equal(result.triggers.length, 0)
      console.log(
        fast ? 'Fast' : 'Normal',
        ['quiet', 'occasional', 'active'][mode],
        Math.round(result.travel),
        'm',
        'screen time',
        Math.round(result.seen),
        's',
        'west phone and return passed'
      )
      await p.close()
    }
} finally {
  await b.close()
}
