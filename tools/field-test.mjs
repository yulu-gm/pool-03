// Kinematic checks in a real engine build, including the cropped water
// volume and WORLD-space contact patches rather than a thumbnail diff.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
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
const tests = [
  ['stacks', 0, [26.92, 11.74, -0.028, -0.06], 17],
  ['pillar', 1, [38.22, -2.684, -0.852, -0.047], 15, null, [6, 7]],
  ['pipes', 2, [41.52, 17.47, -0.39, -0.36], 13, 'hiss', [5.21, 5.772]],
  ['reception', 3, [25.19, 35.61, 1.458, -0.082], 16, 'ring'],
  ['party', 4, [-0.39, 35.515, 3.085, -0.01], 23.5, 'extinguish'],
  ['atrium', 5, [-4.8, -13.46, -0.132, -0.07], 26, null, [5.8, 7.47], 0.65],
  ['moon', 5, [31.686, -43.57, 1.531, -0.19], 35, null, [7.1, 7.916], 0.83],
  ['pool', 5, [-0.73, 8.975, 0.079, -0.31], 28, null, [7.88, 9.817], 0.85],
]
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 760, height: 570 } })
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 280)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 280))
  })
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.info && info().count >= 3)
  for (const test of tests.filter((t) => !process.env.CASE || process.env.CASE === t[0])) {
    const stats = await page.evaluate(([name, index, start, duration, event, lamp, depth]) => {
      walker.moveTo(...start)
      estate.reset()
      residents.configure(name === 'pool' ? 2 : 1)
      residents.reset()
      engine.clearWaves()
      const boot = 13,
        step = 1 / 36
      const events = {
        ring: -50,
        hiss: -50,
        extinguish: -50,
        steam: 1,
        ride: 0,
        arrival: -50,
        night: name === 'moon',
        candles: 1,
      }
      if (event) events[event] = boot
      if (event === 'hiss') events.steam = 0
      if (event === 'extinguish') events.candles = 0
      const root = engine.objects.cast.figures[index].root
      let frames = 0,
        visible = 0,
        low = 100,
        high = -100,
        slip = 0,
        held = 0,
        turn = 0,
        jump = 0,
        tie = 0,
        key = 0,
        land = 0,
        ground = 100,
        wet = 0,
        escape = 0
      let prev = null,
        contact = [],
        first
      const inside = (x, z, y) => {
        if (y > -0.108) return true
        if (name === 'moon')
          return (
            x >= 22.807 &&
            x <= 30.62 &&
            z >= -54.52 &&
            z <= -32.12 &&
            !((x < 23.88 || x > 28.96) && Math.abs(z + 43.32) < 1.64) &&
            !(x >= 25.28 && x <= 28.56 && (z < -52.445 || z > -34.195)) &&
            !(
              x >= 28.471 &&
              x <= 29.612 &&
              [-50.904, -45.848, -40.792, -35.736].some((v) => Math.abs(v - z) < 0.592)
            )
          )
        if (name === 'atrium')
          return (
            x > -8 &&
            x < 1 &&
            z > -27.6 &&
            z < -15.1 &&
            !(x > -5 && x < -2 && z > -16.7) &&
            !(
              (Math.abs(x + 0.56) < 0.55 || Math.abs(x + 7.43) < 0.55) &&
              (Math.abs(z + 25.48) < 0.55 || Math.abs(z + 18.85) < 0.55)
            )
          )
        return (
          x >= -6.4 &&
          x <= 5.8 &&
          z >= -6.4 &&
          z <= 6.5 &&
          !(x > -2.65 && x < 0.35 && z > 4.6) &&
          !(x > 1.3 && x < 3.45 && z < -4.5)
        )
      }
      for (let j = 0; j < duration / step; j++) {
        const time = j * step
        const light = lamp && time > lamp[0] && time < lamp[1] ? 1 : 0
        residents.tick(boot + time, j ? step : 0, light, events)
        if (!root.visible) {
          prev = null
          contact = []
          continue
        }
        frames++
        if (residents.state().visible.includes(index)) visible++
        if (root.userData.step >= 0) land++
        root.updateMatrixWorld(true)
        if (prev) {
          const q = root.rotation.y - prev.yaw
          turn = Math.max(turn, Math.abs(Math.atan2(Math.sin(q), Math.cos(q))))
          jump = Math.max(jump, root.position.distanceTo(prev.p))
        }
        prev = { p: root.position.clone(), yaw: root.rotation.y }
        if (index < 4)
          for (const [i, { point, height }] of (root.userData.prints || []).entries()) {
            if (point.y > height + 0.00001) {
              contact[i] = null
              continue
            }
            const p = point.clone().applyMatrix4(root.matrixWorld)
            if (contact[i]) {
              slip = Math.max(slip, contact[i].distanceTo(p))
              held++
            } else contact[i] = p
          }
        if (index === 3 && time > 5.95 && time < 8.8) {
          key = Math.max(key, root.userData.key.y - 0.154)
        }
        if (index === 4) {
          const { gas, last } = root.userData.ties
          gas.forEach((o, i) => {
            tie = Math.max(tie, o.position.distanceTo(last[i]))
          })
        }
        // Sample the deformed mesh, excluding unused dynamic buffers.
        if (j % 3 === 0) {
          let floor = 100
          root.traverseVisible((o) => {
            if (!o.isMesh) return
            const { geometry: g } = o,
              p = g.attributes.position,
              e = o.matrixWorld.elements,
              ix = g.index
            const count = Math.min(ix?.count || p.count, g.drawRange.count)
            let n = p.count
            if (ix && count < ix.count)
              n = 1 + Math.max(ix.getX(count - 1), ix.getX(count - 2), ix.getX(count - 3))
            for (let i = 0; i < n; i++) {
              const a = p.getX(i),
                b = p.getY(i),
                c = p.getZ(i)
              const y = e[1] * a + e[5] * b + e[9] * c + e[13]
              floor = Math.min(y, floor)
              high = Math.max(y, high)
              if (depth && i % 3 === 0) {
                const x = e[0] * a + e[4] * b + e[8] * c + e[12],
                  z = e[2] * a + e[6] * b + e[10] * c + e[14]
                if (!inside(x, z, y)) {
                  first ??= { x, z, y, time }
                  escape++
                }
                wet++
              }
            }
          })
          low = Math.min(low, floor)
          ground = Math.max(ground === 100 ? -100 : ground, floor)
        }
      }
      return {
        frames,
        visible,
        held,
        slip,
        turn,
        jump,
        tie,
        land,
        key,
        low,
        high,
        ground,
        escape,
        wet,
        first,
      }
    }, test)
    console.log(
      test[0],
      JSON.stringify(stats, (_, v) => (typeof v === 'number' ? +v.toFixed(6) : v))
    )
    assert.ok(stats.frames > 70 && stats.visible > 24, 'Missing encounter or exposure')
    assert.ok(stats.turn < 0.203 && stats.jump < 0.152, 'Discontinuous motion')
    assert.ok(stats.slip < 0.001 && stats.tie < 0.0003, 'Anchor slipped')
    if (test[1] < 4) {
      assert.ok(stats.held > 100, 'Insufficient ground samples')
      assert.ok(stats.low >= -0.0007 && stats.ground < 0.006, 'Check foot height')
    }
    if (test[1] === 3) assert.ok(stats.key > 1.187, 'Key hidden by desk')
    if (test[1] === 5) {
      assert.ok(stats.low > -test[6] && stats.high > -0.115, 'Check swimmer depth')
      assert.equal(stats.escape, 0, 'Swimmer intersects an obstacle')
    }
  }
  // Follow the physical leaf, including aborted zooms right in front of the lock.
  const clearance = await page.evaluate(() => {
    const door = engine.objects.evidence.door,
      local = door.position.clone()
    let nearest = 1,
      count = 0
    for (const [x, z] of [
      [0.72, 13.178],
      [0.835, 13.178],
      [-0.57, 13.214],
      [-1.35, 13.568],
      [1.74, 13.31],
      [0.717, 14.14],
    ]) {
      for (const exit of [0, 0.55, 1.04, 1.314, 1.511, 1.795, 2.104]) {
        handoff.reset()
        estate.reset()
        walker.moveTo(x, z, Math.atan2(x - 0.62, z - 12.84), -0.31)
        handoff.tick(0, 1 / 48, 0, false)
        if (!handoff.label().includes('拉开')) throw Error('Cabinet out of reach')
        handoff.act()
        for (let i = 1; i <= 183; i++) {
          const t = i / 48,
            abort = exit > 0 && t > exit && t < exit + 0.2
          if (i === 112) handoff.act()
          handoff.tick(t, 1 / 48, t, abort)
          const pose = handoff.view(walker.pose(4 / 3), 4 / 3)
          door.updateMatrixWorld(true)
          door.worldToLocal(local.set(pose.x, pose.y, pose.z))
          const dist = Math.hypot(
            Math.max(-local.x, local.x - 0.43, 0),
            Math.max(-local.z - 0.093, local.z - 0.019, 0)
          )
          nearest = Math.min(nearest, dist)
          count++
        }
      }
    }
    return { nearest, count }
  })
  console.log('Locker clearance', clearance)
  assert.ok(clearance.nearest > 0.065, 'Lens crossed the steel door or its hardware')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
